const sources = [
  {
    title: "Buscando lugar",
    url: "https://archive.org/download/buscandolugar/lookingforaplace2_s.mp4",
    bytes: 100_687_099,
    fallback: "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e5/Buscando_lugar.webm/Buscando_lugar.webm.240p.vp9.webm",
    fallbackBytes: 41_286_664,
  },
  {
    title: "Nuestras maestras",
    url: "https://archive.org/download/nuestras-maestras_201806/nuestras-maestras.mp4",
    bytes: 124_806_792,
    fallback: "https://upload.wikimedia.org/wikipedia/commons/transcoded/c/cb/Nuestras_maestras.webm/Nuestras_maestras.webm.240p.vp9.webm",
    fallbackBytes: 52_091_933,
  },
  {
    title: "Tragedia dorada",
    url: "https://archive.org/download/tragedia-dorada/tragedia-dorada.mp4",
    bytes: 34_263_508,
  },
];

const REQUEST_TIMEOUT_MS = 15_000;
const PROVIDER_DELAY_MS = 1_500;
const stoppedHosts = new Set();
const summary = {
  streamsPlanned: sources.reduce((total, source) => total + 1 + (source.fallback ? 1 : 0), 0),
  attempted: 0,
  verifiedRange: 0,
  inconclusive: 0,
  skippedAfterProviderLimit: 0,
  stopReasons: [],
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function verify(url, expectedBytes, title, variant) {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:") throw new Error(`${title} ${variant}: HTTPS is required`);
  const host = parsed.hostname;
  const expectedType = host === "upload.wikimedia.org" ? "video/webm" : "video/mp4";
  if (host !== "archive.org" && host !== "upload.wikimedia.org") {
    throw new Error(`${title} ${variant}: unsupported source host ${host}`);
  }

  if (stoppedHosts.has(host)) {
    summary.skippedAfterProviderLimit += 1;
    console.warn(JSON.stringify({
      result: "SKIPPED",
      title,
      rendition: variant,
      provider: host,
      reason: "A previous request to this provider was inconclusive; no retries sent.",
    }));
    return;
  }

  summary.attempted += 1;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response;

  try {
    response = await fetch(url, {
      headers: {
        Range: "bytes=0-0",
        "User-Agent": "NOIR-VAULT media smoke test/1.0",
      },
      redirect: "follow",
      signal: controller.signal,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    summary.inconclusive += 1;
    summary.stopReasons.push(`${host}: ${reason}`);
    stoppedHosts.add(host);
    console.warn(JSON.stringify({
      result: "INCONCLUSIVE",
      title,
      rendition: variant,
      provider: host,
      reason,
      retryAttempts: 0,
      stoppedFurtherProbesToProvider: true,
    }));
    return;
  } finally {
    clearTimeout(timeout);
  }

  const status = response.status;
  const contentType = response.headers.get("content-type") || "";
  const contentRange = response.headers.get("content-range") || "";
  const finalHost = new URL(response.url).hostname;
  const retryAfter = response.headers.get("retry-after");
  await response.body?.cancel();

  const transient = status === 200 || status === 408 || status === 429 || status >= 500;
  if (transient) {
    summary.inconclusive += 1;
    summary.stopReasons.push(`${host}: HTTP ${status}`);
    stoppedHosts.add(host);
    console.warn(JSON.stringify({
      result: "INCONCLUSIVE",
      title,
      rendition: variant,
      provider: host,
      httpStatus: status,
      retryAfter,
      retryAttempts: 0,
      stoppedFurtherProbesToProvider: true,
    }));
    return;
  }

  if (status !== 206) {
    throw new Error(`${title} ${variant}: definitive HTTP ${status}; expected 206`);
  }

  const validFinalHost = host === "archive.org"
    ? finalHost === "archive.org" || finalHost.endsWith(".archive.org")
    : finalHost === "upload.wikimedia.org";
  if (!validFinalHost) throw new Error(`${title} ${variant}: unexpected redirect host ${finalHost}`);
  if (!contentType.toLowerCase().includes(expectedType)) {
    throw new Error(`${title} ${variant}: unexpected Content-Type ${contentType || "(missing)"}`);
  }
  const match = contentRange.match(/^bytes 0-0\/(\d+)$/i);
  if (!match || Number(match[1]) !== expectedBytes) {
    throw new Error(`${title} ${variant}: unexpected Content-Range ${contentRange || "(missing)"}`);
  }

  summary.verifiedRange += 1;
  console.log(JSON.stringify({
    result: "VERIFIED_HTTP_RANGE",
    title,
    rendition: variant,
    provider: host,
    httpStatus: status,
    contentType,
    contentRange,
    finalUrl: response.url,
  }));
}

for (const source of sources) {
  await verify(source.url, source.bytes, source.title, "primary");
  if (source.fallback) {
    await verify(source.fallback, source.fallbackBytes, source.title, "fallback");
  }
  await sleep(PROVIDER_DELAY_MS);
}

console.log(JSON.stringify({
  summary: "Ehécatl Cabrera Commons and Archive.org mirror audit complete",
  ...summary,
  retryAttempts: 0,
  note: "HTTP Range checks do not prove sustained playback, audio language, or Android compatibility.",
}));
