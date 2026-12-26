// Range-check additional short films already cleared for Spanish Latin audio
// and open-license provenance in NOIR VAULT Staging. This verifies delivery
// behavior only; it does not replace sustained playback testing on Android.
const assets = [
  {
    title: "Cuando las recompensas fallan",
    renditions: [
      {
        label: "1080p",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/8/86/Cuando_las_recompensas_fallan.webm/Cuando_las_recompensas_fallan.webm.1080p.vp9.webm",
      },
      {
        label: "720p fallback",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/8/86/Cuando_las_recompensas_fallan.webm/Cuando_las_recompensas_fallan.webm.720p.vp9.webm",
      },
    ],
  },
  {
    title: "Qué es el fuera de lugar",
    renditions: [
      {
        label: "1080p",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/6/6d/Qu%C3%A9_es_el_fuera_de_lugar.webm/Qu%C3%A9_es_el_fuera_de_lugar.webm.1080p.vp9.webm",
      },
      {
        label: "720p fallback",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/6/6d/Qu%C3%A9_es_el_fuera_de_lugar.webm/Qu%C3%A9_es_el_fuera_de_lugar.webm.720p.vp9.webm",
      },
    ],
  },
  {
    title: "Qué es un algoritmo",
    renditions: [
      {
        label: "1080p",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/9/9e/Qu%C3%A9_es_un_algoritmo.webm/Qu%C3%A9_es_un_algoritmo.webm.1080p.vp9.webm",
      },
      {
        label: "720p fallback",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/9/9e/Qu%C3%A9_es_un_algoritmo.webm/Qu%C3%A9_es_un_algoritmo.webm.720p.vp9.webm",
      },
    ],
  },
  {
    title: "¿Cómo funciona un vinilo? (¿Y por qué eso funciona?)",
    renditions: [
      {
        label: "1080p",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/5/53/%C2%BFC%C3%B3mo_funciona_un_vinilo-_%28%C2%BFY_por_qu%C3%A9_eso_funciona-%29.webm/%C2%BFC%C3%B3mo_funciona_un_vinilo-_%28%C2%BFY_por_qu%C3%A9_eso_funciona-%29.webm.1080p.vp9.webm",
      },
      {
        label: "720p fallback",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/5/53/%C2%BFC%C3%B3mo_funciona_un_vinilo-_%28%C2%BFY_por_qu%C3%A9_eso_funciona-%29.webm/%C2%BFC%C3%B3mo_funciona_un_vinilo-_%28%C2%BFY_por_qu%C3%A9_eso_funciona-%29.webm.720p.vp9.webm",
      },
    ],
  },
  {
    title: "Pasión Oriental",
    renditions: [
      {
        label: "1080p",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/da/Pasi%C3%B3n_Oriental.webm/Pasi%C3%B3n_Oriental.webm.1080p.vp9.webm",
      },
      {
        label: "720p fallback",
        url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/da/Pasi%C3%B3n_Oriental.webm/Pasi%C3%B3n_Oriental.webm.720p.vp9.webm",
      },
    ],
  },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let verified = 0;
let inconclusive = 0;
let attempted = 0;
let stopReason = null;

async function checkRendition(asset, rendition) {
  const parsed = new URL(rendition.url);
  if (parsed.protocol !== "https:" || parsed.hostname !== "upload.wikimedia.org") {
    throw new Error(`${asset.title} ${rendition.label}: URL must use the approved HTTPS Wikimedia host`);
  }

  attempted += 1;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  let response;

  try {
    response = await fetch(rendition.url, {
      method: "GET",
      headers: {
        Range: "bytes=0-0",
        "User-Agent": "NOIR-VAULT Spanish short-stream smoke test/1.0",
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
    return "stop";
  } finally {
    clearTimeout(timeout);
  }

  if (response.status === 429 || response.status >= 500) {
    const status = response.status;
    await response.body?.cancel();
    inconclusive += 1;
    stopReason = `Wikimedia returned HTTP ${status}; no further probes sent in this run.`;
    console.warn(JSON.stringify({
      result: "INCONCLUSIVE",
      title: asset.title,
      rendition: rendition.label,
      httpStatus: status,
      stoppedFurtherProbes: true,
    }));
    return "stop";
  }

  if (response.status !== 206) {
    await response.body?.cancel();
    throw new Error(`${asset.title} ${rendition.label}: expected HTTP 206, received ${response.status}`);
  }

  const contentType = response.headers.get("content-type") || "";
  const contentRange = response.headers.get("content-range") || "";
  const rangeParts = contentRange.toLowerCase().split("/");
  const rangeTotalBytes = Number(rangeParts[1]);
  const validRange = contentRange.toLowerCase().startsWith("bytes 0-0/")
    && Number.isSafeInteger(rangeTotalBytes)
    && rangeTotalBytes > 0;
  const finalHost = new URL(response.url).hostname;

  if (!contentType.toLowerCase().includes("video/webm")) {
    await response.body?.cancel();
    throw new Error(`${asset.title} ${rendition.label}: unexpected Content-Type ${contentType || "(missing)"}`);
  }
  if (!validRange) {
    await response.body?.cancel();
    throw new Error(`${asset.title} ${rendition.label}: invalid Content-Range ${contentRange || "(missing)"}`);
  }
  if (finalHost !== "upload.wikimedia.org") {
    await response.body?.cancel();
    throw new Error(`${asset.title} ${rendition.label}: unexpected redirect host ${finalHost}`);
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
  return "continue";
}

assetLoop: for (const asset of assets) {
  for (const rendition of asset.renditions) {
    const outcome = await checkRendition(asset, rendition);
    if (outcome === "stop") break assetLoop;
    await sleep(1_500);
  }
}

const totalPlanned = assets.reduce((total, asset) => total + asset.renditions.length, 0);
console.log(JSON.stringify({
  summary: "Additional Latin Spanish short-stream audit complete",
  assets: assets.length,
  renditionsPlanned: totalPlanned,
  attempted,
  verified,
  inconclusive,
  skippedDueToProviderLimitOrNetwork: totalPlanned - attempted,
  stopReason,
  note: "HTTP range verification is not a substitute for full playback testing on a physical Android device.",
}));
