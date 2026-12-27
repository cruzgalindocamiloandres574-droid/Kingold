#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL must point to the disposable PostgreSQL database used by test:catalog-audio-filter}"
command -v docker >/dev/null 2>&1 || { echo "docker is required for the PostgREST integration test" >&2; exit 1; }
command -v curl >/dev/null 2>&1 || { echo "curl is required for the PostgREST integration test" >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo "node is required for the PostgREST integration test" >&2; exit 1; }

container_name="noir-vault-postgrest-audio-filter-test"
postgrest_image="postgrest/postgrest:v16.6"
base_url="http://127.0.0.1:3000"

cleanup() {
  docker rm --force "$container_name" >/dev/null 2>&1 || true
}
trap cleanup EXIT

# This disposable HTTP test verifies PostgREST filters independently of
# catalogue RLS. RLS behavior is exercised separately by the initial-migration
# test for anon, members and administrators. Use the test service_role here
# so its BYPASSRLS attribute does not hide language-ineligible filter fixtures.
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT ON public.movies TO service_role;
GRANT EXECUTE ON FUNCTION public.has_playable_audio_track(public.movies) TO service_role;
GRANT EXECUTE ON FUNCTION public.has_catalog_language_coverage(public.movies) TO service_role;
GRANT EXECUTE ON FUNCTION public.has_verified_latin_spanish_audio(public.movies) TO service_role;
GRANT EXECUTE ON FUNCTION public.has_spanish_subtitle_track(public.movies) TO service_role;
SQL

cleanup
docker run --detach --rm \
  --name "$container_name" \
  --network host \
  --env "PGRST_DB_URI=$DATABASE_URL" \
  --env "PGRST_DB_SCHEMAS=public" \
  --env "PGRST_DB_ANON_ROLE=service_role" \
  --env "PGRST_SERVER_PORT=3000" \
  --env "PGRST_DB_POOL=1" \
  --env "PGRST_LOG_LEVEL=error" \
  "$postgrest_image" >/dev/null

ready=false
for _ in $(seq 1 45); do
  if curl --silent --show-error --fail \
    "$base_url/movies?select=id&has_playable_audio_track=eq.true&order=id" \
    >/dev/null 2>&1; then
    ready=true
    break
  fi
  sleep 1
done

if [[ "$ready" != true ]]; then
  echo "PostgREST did not become ready with the computed field exposed." >&2
  docker logs "$container_name" >&2 || true
  exit 1
fi

assert_ids() {
  local response="$1"
  local expected="$2"
  local label="$3"

  node -e '
    const rows = JSON.parse(process.argv[1]);
    const actual = rows.map((row) => row.id).join(",");
    const expected = process.argv[2];
    if (actual !== expected) {
      console.error(process.argv[3] + ": expected [" + expected + "], received [" + actual + "]");
      process.exit(1);
    }
  ' "$response" "$expected" "$label"
}

direct_response="$(curl --silent --show-error --fail \
  --get "$base_url/movies" \
  --data-urlencode "select=id" \
  --data-urlencode "has_playable_audio_track=eq.true" \
  --data-urlencode "order=id")"
assert_ids "$direct_response" "1,9,13,16,18" "Direct computed-field filter"

or_response="$(curl --silent --show-error --fail \
  --get "$base_url/movies" \
  --data-urlencode "select=id" \
  --data-urlencode "or=(has_playable_audio_track.eq.true,id.eq.2)" \
  --data-urlencode "order=id")"
assert_ids "$or_response" "1,2,9,13,16,18" "Computed-field filter inside OR"

false_response="$(curl --silent --show-error --fail \
  --get "$base_url/movies" \
  --data-urlencode "select=id" \
  --data-urlencode "has_playable_audio_track=eq.false" \
  --data-urlencode "order=id")"
assert_ids "$false_response" "2,3,4,5,6,8,10,11,12,14,15,17,19,20,21,22,23,24,25" "False computed-field filter"

audio_audio_language_response="$(curl --silent --show-error --fail \
  --get "$base_url/movies" \
  --data-urlencode "select=id" \
  --data-urlencode "has_verified_latin_spanish_audio=eq.true" \
  --data-urlencode "order=id")"
assert_ids "$audio_language_response" "12,13,18,25" "Verified Latin audio computed filter"

language_response="$(curl --silent --show-error --fail \
  --get "$base_url/movies" \
  --data-urlencode "select=id" \
  --data-urlencode "has_catalog_language_coverage=eq.true" \
  --data-urlencode "order=id")"
assert_ids "$language_response" "12,13,14,15,18,20,25" "Latino audio or Spanish subtitle computed filter"

language_or_response="$(curl --silent --show-error --fail \
  --get "$base_url/movies" \
  --data-urlencode "select=id" \
  --data-urlencode "or=(has_catalog_language_coverage.eq.true,id.eq.16)" \
  --data-urlencode "order=id")"
assert_ids "$language_or_response" "12,13,14,15,16,18,20,25" "Language coverage computed-field filter inside OR"

subtitle_response="$(curl --silent --show-error --fail \
  --get "$base_url/movies" \
  --data-urlencode "select=id" \
  --data-urlencode "has_spanish_subtitle_track=eq.true" \
  --data-urlencode "order=id")"
assert_ids "$subtitle_response" "14,15" "Verified complete Spanish subtitle computed-field filter"

echo "PostgREST HTTP computed-field integration tests passed."
