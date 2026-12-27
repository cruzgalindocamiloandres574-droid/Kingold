// Validate the hidden Dora Barrancos candidate's Commons delivery URLs.
// This checks byte-range delivery only. It does not certify audio language or
// sustained playback on an Android device.
const streams = [
  {
    label: "1080p primary",
    url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d3/RAGCYT_-_Dora_Barrancos.webm/RAGCYT_-_Dora_Barrancos.webm.1080p.vp9.webm",
  },
  {
    label: "720p fallback",
    url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d3/RAGCYT_-_Dora_Barrancos.webm/RAGCYT_-_Dora_Barrancos.webm.720p.vp9.webm",
  },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let verified = 0;
let inconclusive = 0;
let attempted = 0;

for (const stream of streams) {
  attempted += 1;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  let response;

  try {
    response = await fetch(stream.url, {
      method: "GET",
      headers: {
        Range: "bytes=0-0",
        "User-Agent": "NOIR-VAULT RAGCYT stream smoke test/1.0",
      },
      redirect: "follow",
      signal: controller.signal,
    });
  } catch (error) {
    inconclusive += 1;
    console.warn(JSON.stringify({
      result: "INCONCLUSIVE",
      title: "RAGCYT – Dora Barrancos",
      rendition: stream.label,
      reason: error instanceof Error ? error.message : String(error),
      stoppedFurtherProbes: true,
    }));
    break;
  } finally {
    clearTimeout(timeout);
  }

  const status = response.status;
  const contentType = response.headers.get("content-type") || "";
  const contentRange = response.headers.get("content-range") || "";
  const finalHost = new URL(response.url).hostname;
  await response.body?.cancel();

  if (status === 429 || status >= 500) {
    inconclusive += 1;
    console.warn(JSON.stringify({
      result: "INCONCLUSIVE",
      title: "RAGCYT – Dora Barrancos",
      rendition: stream.label,
      httpStatus: status,
      stoppedFurtherProbes: true,
    }));
    break;
  }

  if (status !== 206) {
    throw new Error(`${stream.label}: expected HTTP 206, received ${status}`);
  }
  if (!contentType.toLowerCase().includes("video/webm")) {
    throw new Error(`${stream.label}: unexpected Content-Type ${contentType || "(missing)"}`);
  }
  if (!/^bytes 0-0\/[1-9][0-9]*$/i.test(contentRange)) {
    throw new Error(`${stream.label}: invalid Content-Range ${contentRange || "(missing)"}`);
  }
  if (finalHost !== "upload.wikimedia.org") {
    throw new Error(`${stream.label}: unexpected redirect host ${finalHost}`);
  }

  verified += 1;
  console.log(JSON.stringify({
    result: "VERIFIED",
    title: "RAGCYT – Dora Barrancos",
    rendition: stream.label,
    httpStatus: status,
    contentType,
    contentRange,
    finalUrl: response.url,
  }));
  await sleep(1_500);
}

console.log(JSON.stringify({
  summary: "RAGCYT Dora Barrancos stream range audit complete",
  attempted,
  verified,
  inconclusive,
  skippedAfterProviderLimit: streams.length - attempted,
  note: "HTTP Range does not prove audio language, decodability in every device, subtitles, or sustained Android playback.",
}));
