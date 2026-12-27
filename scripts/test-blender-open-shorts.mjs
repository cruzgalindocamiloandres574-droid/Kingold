// Range-check directly streamed shorts hosted by Blender's official video server
// and the Able Player project. These records already have reviewed open-license
// evidence and Spanish subtitle/caption coverage in NOIR VAULT Staging.
// A 206 response proves partial byte delivery only, never sustained playback.
const assets = [
  {
    title: "BIG BUCK BUNNY",
    url: "https://video.blender.org/download/web-videos/bf1f3fb5-b119-4f9f-9930-8e20e892b898-720.mp4",
    expectedHost: "video.blender.org",
  },
  {
    title: "CHARGE",
    url: "https://video.blender.org/download/web-videos/04da454b-9893-4184-98f3-248d00625efe-1080.mp4",
    expectedHost: "video.blender.org",
  },
  {
    title: "COSMOS LAUNDROMAT: FIRST CYCLE",
    url: "https://video.blender.org/download/web-videos/f507dfdc-e73e-45a4-9778-d758cbe1ce96-720.mp4",
    expectedHost: "video.blender.org",
  },
  {
    title: "ELEPHANTS DREAM",
    url: "https://video.blender.org/object-storage/web_videos/cccc3e60-0291-4ecc-aa56-39b2e2c7d0d5-720.mp4",
    expectedHost: "video.blender.org",
  },
  {
    title: "GLASS HALF",
    url: "https://video.blender.org/download/web-videos/64222c8a-c4c7-4b3b-9850-7fb2078edcf6-1080.mp4",
    expectedHost: "video.blender.org",
  },
  {
    title: "SPRING",
    url: "https://video.blender.org/download/web-videos/3d95fb3d-c866-42c8-9db1-fe82f48ccb95-720.mp4",
    expectedHost: "video.blender.org",
  },
  {
    title: "SPRITE FRIGHT",
    url: "https://video.blender.org/download/web-videos/a69d68a5-a0e0-4a80-9d66-49f093c97aaf-720.mp4",
    expectedHost: "video.blender.org",
  },
  {
    title: "THE DEADLINE",
    url: "https://ableplayer.github.io/ableplayer/media/deadline.mp4",
    expectedHost: "ableplayer.github.io",
  },
];

const REQUEST_TIMEOUT_MS = 15_000;
const PROVIDER_DELAY_MS = 2_000;
const stoppedHosts = new Set();
const summary = {
  assetsPlanned: assets.length,
  attempted: 0,
  verifiedRange: 0,
  inconclusive: 0,
  skippedAfterProviderLimit: 0,
  stopReasons: [],
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function checkAsset(asset) {
  const parsed = new URL(asset.url);
  if (parsed.protocol !== "https:" || parsed.hostname !== asset.expectedHost) {
    throw new Error(`${asset.title}: source must use the approved HTTPS host ${asset.expectedHost}`);
  }

  if (stoppedHosts.has(asset.expectedHost)) {
    summary.skippedAfterProviderLimit += 1;
    console.warn(JSON.stringify({
      result: "SKIPPED",
      title: asset.title,
      provider: asset.expectedHost,
      reason: "A previous request to this provider was inconclusive; no more requests sent.",
    }));
    return;
  }

  summary.attempted += 1;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response;

  try {
    response = await fetch(asset.url, {
      method: "GET",
      headers: {
        Range: "bytes=0-0",
        "User-Agent": "NOIR-VAULT open-short-stream audit/1.0",
      },
      redirect: "follow",
      signal: controller.signal,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    summary.inconclusive += 1;
    summary.stopReasons.push(`${asset.expectedHost}: ${reason}`);
    stoppedHosts.add(asset.expectedHost);
    console.warn(JSON.stringify({
      result: "INCONCLUSIVE",
      title: asset.title,
      provider: asset.expectedHost,
      reason,
      stoppedFurtherProbesToProvider: true,
    }));
    return;
  } finally {
    clearTimeout(timeout);
  }

  const contentType = response.headers.get("content-type") || "";
  const finalUrl = new URL(response.url);
  if (finalUrl.protocol !== "https:" || finalUrl.hostname !== asset.expectedHost) {
    await response.body?.cancel();
    throw new Error(`${asset.title}: unexpected redirect to ${response.url}`);
  }

  if (response.status === 429 || response.status === 408 || response.status >= 500) {
    const status = response.status;
    const retryAfter = response.headers.get("retry-after");
    await response.body?.cancel();
    summary.inconclusive += 1;
    summary.stopReasons.push(`${asset.expectedHost}: HTTP ${status}`);
    stoppedHosts.add(asset.expectedHost);
    console.warn(JSON.stringify({
      result: "INCONCLUSIVE",
      title: asset.title,
      provider: asset.expectedHost,
      httpStatus: status,
      retryAfter,
      stoppedFurtherProbesToProvider: true,
    }));
    return;
  }

  if (response.status === 200) {
    // Some media hosts ignore Range and start a full-file response. Cancel at
    // once rather than download a multi-megabyte film; this is inconclusive.
    await response.body?.cancel();
    summary.inconclusive += 1;
    console.warn(JSON.stringify({
      result: "INCONCLUSIVE",
      title: asset.title,
      provider: asset.expectedHost,
      httpStatus: 200,
      contentType,
      reason: "Provider ignored the byte-range request; the full file was not downloaded.",
    }));
    return;
  }

  if (response.status !== 206) {
    await response.body?.cancel();
    throw new Error(`${asset.title}: expected HTTP 206, received ${response.status}`);
  }
  if (!contentType.toLowerCase().includes("video/mp4")) {
    await response.body?.cancel();
    throw new Error(`${asset.title}: unexpected Content-Type ${contentType || "(missing)"}`);
  }

  const contentRange = response.headers.get("content-range") || "";
  const match = contentRange.match(/^bytes 0-0\/(\d+)$/i);
  const totalBytes = match ? Number(match[1]) : Number.NaN;
  if (!Number.isSafeInteger(totalBytes) || totalBytes <= 0) {
    await response.body?.cancel();
    throw new Error(`${asset.title}: invalid Content-Range ${contentRange || "(missing)"}`);
  }

  await response.body?.cancel();
  summary.verifiedRange += 1;
  console.log(JSON.stringify({
    result: "VERIFIED_HTTP_RANGE",
    title: asset.title,
    provider: asset.expectedHost,
    httpStatus: 206,
    contentType,
    contentRange,
    totalBytes,
    finalUrl: response.url,
  }));
}

for (let index = 0; index < assets.length; index += 1) {
  await checkAsset(assets[index]);
  if (index < assets.length - 1) await sleep(PROVIDER_DELAY_MS);
}

summary.skippedAfterProviderLimit = assets.filter((asset) =>
  stoppedHosts.has(asset.expectedHost)
).length - summary.attempted + assets.filter((asset) =>
  stoppedHosts.has(asset.expectedHost)
).length - assets.filter((asset, index) => {
  // Count only entries skipped after the first inconclusive request per host.
  return stoppedHosts.has(asset.expectedHost)
    && assets.findIndex((candidate) => candidate.expectedHost === asset.expectedHost) < index;
}).length;

console.log(JSON.stringify({
  summary: "Blender Studio and Able Player short-stream range audit complete",
  ...summary,
  note: "HTTP Range verification is not proof of full playback, audio, subtitle synchronization, or Android device compatibility.",
}));
