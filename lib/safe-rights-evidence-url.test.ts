import assert from "node:assert/strict";
import test from "node:test";
import {
  hasSafePublicHttpsEvidenceUrls,
  isSafePublicHttpsEvidenceUrl,
} from "./safe-rights-evidence-url.ts";

test("accepts HTTPS evidence on a public DNS hostname", () => {
  assert.equal(isSafePublicHttpsEvidenceUrl("https://rights.example.org/license"), true);
  assert.equal(isSafePublicHttpsEvidenceUrl("https://sub-domain.rights.example.org/path?q=1"), true);
});

test("rejects credentials, explicit ports, local names and literal IP destinations", () => {
  const unsafe = [
    "https://user:pass@rights.example.org/license",
    "https://rights.example.org:8443/license",
    "https://rights.example.org:443/license",
    "https://localhost/license",
    "https://admin.localhost/license",
    "https://service.local/license",
    "https://metadata.internal/license",
    "https://127.0.0.1/license",
    "https://192.168.1.10/license",
    "https://[::1]/license",
    "https://2130706433/license",
    "https://intranet/license",
    "https://-bad.example/license",
    "https://bad-.example/license",
    "https://bad..example/license",
    "http://rights.example.org/license",
    "not-a-url",
  ];

  for (const value of unsafe) {
    assert.equal(isSafePublicHttpsEvidenceUrl(value), false, value);
  }
});

test("rejects unsafe extra evidence even when another evidence URL is valid", () => {
  assert.equal(hasSafePublicHttpsEvidenceUrls(["https://rights.example.org/license"]), true);
  assert.equal(hasSafePublicHttpsEvidenceUrls([
    "https://rights.example.org/license",
    "https://localhost/evidence",
  ]), false);
  assert.equal(hasSafePublicHttpsEvidenceUrls([
    "https://rights.example.org/license",
    "https://rights.example.org:443/evidence",
  ]), false);
  assert.equal(hasSafePublicHttpsEvidenceUrls([null, "", "https://rights.example.org/license"]), true);
  assert.equal(hasSafePublicHttpsEvidenceUrls([]), false);
});

test("rejects overly long evidence URLs", () => {
  assert.equal(isSafePublicHttpsEvidenceUrl("https://rights.example.org/" + "a".repeat(5000)), false);
});
