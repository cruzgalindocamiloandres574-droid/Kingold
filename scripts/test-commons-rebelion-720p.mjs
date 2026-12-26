// Smoke-test representative Wikimedia Commons 1080p/fallback streams.
// The full catalogue inventory is checked against each Commons file page in
// research; this network probe stays intentionally small to respect Commons
// rate limits. HTTP 429/5xx is logged as inconclusive, never as file corruption.
const assets = [
  {
    title: "El Corredor Verde de Cali",
    renditions: [
      {
        label: "1080p featured stream",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/3/38/El_Corredor_Verde_de_Cali.webm/El_Corredor_Verde_de_Cali.webm.1080p.vp9.webm",
      },
      {
        label: "720p fallback",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/3/38/El_Corredor_Verde_de_Cali.webm/El_Corredor_Verde_de_Cali.webm.720p.vp9.webm",
      },
    ],
  },
  {
    title: "La joven tierra",
    renditions: [
      {
        label: "1080p candidate stream",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/5/5e/La_joven_tierra.webm/La_joven_tierra.webm.1080p.vp9.webm",
      },
      {
        label: "720p candidate fallback",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/5/5e/La_joven_tierra.webm/La_joven_tierra.webm.720p.vp9.webm",
      },
    ],
  },
  {
    title: "La rebelión de los estudiantes",
    renditions: [
      {
        label: "1080p",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/La_Rebeli%C3%B3n_de_los_Estudiantes.webm/La_Rebeli%C3%B3n_de_los_Estudiantes.webm.1080p.vp9.webm",
      },
      {
        label: "720p fallback",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/La_Rebeli%C3%B3n_de_los_Estudiantes.webm/La_Rebeli%C3%B3n_de_los_Estudiantes.webm.720p.vp9.webm",
      },
    ],
  },
  {
    title: "Amapola: Los campesinos no son criminales",
    renditions: [
      {
        label: "1080p",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/1/1b/Amapola-_Los_campesinos_no_son_criminales..webm/Amapola-_Los_campesinos_no_son_criminales..webm.1080p.vp9.webm",
      },
      {
        label: "720p fallback",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/1/1b/Amapola-_Los_campesinos_no_son_criminales..webm/Amapola-_Los_campesinos_no_son_criminales..webm.720p.vp9.webm",
      },
    ],
  },
];

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
let verified = 0;
let inconclusive = 0;
let attempted = 0;
let stopReason = null;

assetLoop: for (const asset of assets) {
  for (const rendition of asset.renditions) {
    attempted += 1;
    if (typeof rendition.url !== "string" || !rendition.url.startsWith("https://upload.wikimedia.org/")) {
      throw new Error(`Asset ${asset.title} ${rendition.label} is missing a valid Commons URL`);
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);
    let response;

    try {
      response = await fetch(rendition.url, {
        method: "GET",
        headers: {
          Range: "bytes=0-0",
          "User-Agent": "NOIR-VAULT media smoke test/1.0",
        },
        redirect: "follow",
        signal: controller.signal,
      });
    } catch (error) {
      inconclusive += 1;
      stopReason = error instanceof Error ? error.message : String(error);
      console.warn(JSON.stringify({
        result: "INCONCLUSIVE",
        title: asset.title,
        rendition: rendition.label,
        reason: stopReason,
        stoppedFurtherProbes: true,
      }));
      break assetLoop;
    } finally {
      clearTimeout(timeout);
    }

    if (response.status === 429 || response.status >= 500) {
      const retryAfter = Number(response.headers.get("retry-after"));
      await response.body?.cancel();
      console.warn(JSON.stringify({
        result: "INCONCLUSIVE",
        title: asset.title,
        rendition: rendition.label,
        httpStatus: response.status,
        retryAfterSeconds: Number.isFinite(retryAfter) ? retryAfter : null,
      }));
      inconclusive += 1;
      stopReason = `HTTP ${response.status} from Wikimedia; stopped further probes to respect rate limits.`;
      break assetLoop;
    }

    if (response.status !== 206 && response.status !== 200) {
      await response.body?.cancel();
      throw new Error(`${asset.title} ${rendition.label}: unexpected definitive HTTP status ${response.status}`);
    }

    const contentType = response.headers.get("content-type") || "";
    const contentRange = response.headers.get("content-range");
    if (!contentType.toLowerCase().includes("video/webm")) {
      await response.body?.cancel();
      throw new Error(`${asset.title} ${rendition.label}: unexpected Content-Type ${contentType || "(missing)"}`);
    }
    if (response.status === 206 && !new RegExp("^bytes 0-0/", "i").test(contentRange || "")) {
      await response.body?.cancel();
      throw new Error(`${asset.title} ${rendition.label}: unexpected Content-Range ${contentRange || "(missing)"}`);
    }

    await response.body?.cancel();
    verified += 1;
    console.log(JSON.stringify({
      result: "VERIFIED",
      title: asset.title,
      rendition: rendition.label,
      httpStatus: response.status,
      contentType,
      contentRange,
      finalUrl: response.url,
    }));
    await sleep(1_500);
  }
}

console.log(JSON.stringify({
  summary: "Commons rendition smoke test complete",
  verified,
  inconclusive,
  attempted,
  skippedDueToRateLimit: assets.reduce((total, asset) => total + asset.renditions.length, 0) - attempted,
  stopReason,
}));
