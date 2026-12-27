const streams = [
  {
    label: "1080p primary",
    url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4a/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm.1080p.vp9.webm",
    expectedBytes: 295_792_380,
  },
  {
    label: "480p fallback",
    url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4a/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm.480p.vp9.webm",
    expectedBytes: 79_015_170,
    optional: true,
  },
];

const HOST = "upload.wikimedia.org";
const PROVIDER_DELAY_MS = 1_500;
let attempted = 0;
let verified = 0;
let inconclusive = 0;
let skippedAfterProviderLimit = 0;
let providerStopped = false;
let stopReason = null;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

for (let index = 0; index < streams.length; index += 1) {
  const stream = streams[index];
  if (providerStopped) {
    skippedAfterProviderLimit += 1;
    console.warn(JSON.stringify({
      result: "SKIPPED",
      title: "Historias de conocimiento libre",
      rendition: stream.label,
      reason: "Wikimedia returned a transient limit/error earlier in this run; no retry was sent.",
    }));
    continue;
  }

  const parsed = new URL(stream.url);
  if (parsed.protocol !== "https:" || parsed.hostname !== HOST) {
    throw new Error(`${stream.label}: source must use approved HTTPS Wikimedia host`);
  }

  attempted += 1;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  let response;

  try {
    response = await fetch(stream.url, {
      headers: {
        Range: "bytes=0-0",
        "User-Agent": "NOIR-VAULT media smoke test/1.0",
      },
      redirect: "follow",
      signal: controller.signal,
    });
  } catch (error) {
    inconclusive += 1;
    providerStopped = true;
    stopReason = error instanceof Error ? error.message : String(error);
    console.warn(JSON.stringify({
      result: "INCONCLUSIVE",
      title: "Historias de conocimiento libre",
      rendition: stream.label,
      reason: stopReason,
      retryAttempts: 0,
      stoppedFurtherProbesToProvider: true,
    }));
    continue;
  } finally {
    clearTimeout(timeout);
  }

  const status = response.status;
  const contentType = response.headers.get("content-type") || "";
  const contentRange = response.headers.get("content-range") || "";
  const finalHost = new URL(response.url).hostname;
  const retryAfter = response.headers.get("retry-after");
  await response.body?.cancel();

  if (status === 200 || status === 408 || status === 429 || status >= 500) {
    inconclusive += 1;
    providerStopped = true;
    stopReason = status === 200
      ? "Provider ignored the Range request."
      : `Wikimedia returned HTTP ${status}.`;
    console.warn(JSON.stringify({
      result: "INCONCLUSIVE",
      title: "Historias de conocimiento libre",
      rendition: stream.label,
      httpStatus: status,
      contentType,
      retryAfter,
      retryAttempts: 0,
      stoppedFurtherProbesToProvider: true,
    }));
    continue;
  }

  if (status !== 206) {
    throw new Error(`${stream.label}: definitive HTTP ${status}; expected 206`);
  }
  if (finalHost !== HOST) {
    throw new Error(`${stream.label}: unexpected redirect host ${finalHost}`);
  }
  if (!contentType.toLowerCase().includes("video/webm")) {
    throw new Error(`${stream.label}: unexpected Content-Type ${contentType || "(missing)"}`);
  }
  const match = contentRange.match(/^bytes 0-0\/(\d+)$/i);
  if (!match || Number(match[1]) !== stream.expectedBytes) {
    throw new Error(`${stream.label}: unexpected Content-Range ${contentRange || "(missing)"}`);
  }

  verified += 1;
  console.log(JSON.stringify({
    result: "VERIFIED_HTTP_RANGE",
    title: "Historias de conocimiento libre",
    rendition: stream.label,
    httpStatus: status,
    contentType,
    contentRange,
    finalUrl: response.url,
  }));
  if (index < streams.length - 1) await sleep(PROVIDER_DELAY_MS);
}

console.log(JSON.stringify({
  summary: "Historias de conocimiento libre stream range audit complete",
  attempted,
  verified,
  inconclusive,
  skippedAfterProviderLimit,
  retryAttempts: 0,
  stopReason,
  note: "A single inconclusive Wikimedia response stops further probes; HTTP Range does not prove sustained playback or Android compatibility.",
}));
