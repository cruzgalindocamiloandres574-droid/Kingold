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

async function checkRendition(asset, rendition) {
  const parsed = new URL(rendition.url);
  if (parsed.protocol !== "https:" || parsed.hostname !== "upload.wikimedia.org") {
    throw new Error(`${asset.title} ${rendition.label}: URL must use the approved HTTPS Wikimedia host`);
  }

  for (let attempt = 1; attempt <= 3; attempt += 1) {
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
      if (attempt < 3) {
        await sleep(attempt * 1_500);
        continue;
      }
      console.warn(JSON.stringify({
        result: "INCONCLUSIVE",
        title: asset.title,
        rendition: rendition.label,
        reason: error instanceof Error ? error.message : String(error),
      }));
      inconclusive += 1;
      return;
    } finally {
      clearTimeout(timeout);
    }

    if (response.status === 429 || response.status >= 500) {
      const retryAfter = Number(response.headers.get("retry-after"));
      await response.body?.cancel();
      if (attempt < 3) {
        const delay = Number.isFinite(retryAfter) && retryAfter > 0
          ? Math.min(retryAfter * 1_000, 5_000)
          : attempt * 1_500;
        await sleep(delay);
        continue;
      }
      console.warn(JSON.stringify({
        result: "INCONCLUSIVE",
        title: asset.title,
        rendition: rendition.label,
        httpStatus: response.status,
        attempts: attempt,
      }));
      inconclusive += 1;
      return;
    }

    if (response.status !== 206) {
      await response.body?.cancel();
      throw new Error(`${asset.title} ${rendition.label}: expected HTTP 206, received ${response.status}`);
    }

    const contentType = response.headers.get("content-type") || "";
    const contentRange = response.headers.get("content-range") || "";
    const rangeMatch = contentRange.match(/^bytes 0-0\/(\d+)$/i);
    const finalHost = new URL(response.url).hostname;

    if (!contentType.toLowerCase().includes("video/webm")) {
      await response.body?.cancel();
      throw new Error(`${asset.title} ${rendition.label}: unexpected Content-Type ${contentType || "(missing)"}`);
    }
    if (!rangeMatch || Number(rangeMatch[1]) < 1) {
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
    return;
  }
}

for (const asset of assets) {
  for (const rendition of asset.renditions) {
    await checkRendition(asset, rendition);
    await sleep(1_500);
  }
}

console.log(JSON.stringify({
  summary: "Additional Latin Spanish short-stream audit complete",
  assets: assets.length,
  renditions: assets.reduce((total, asset) => total + asset.renditions.length, 0),
  verified,
  inconclusive,
  note: "HTTP range verification is not a substitute for full playback testing on a physical Android device.",
}));
