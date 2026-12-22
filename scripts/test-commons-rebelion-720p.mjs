const assets = [
  {
    title: "La rebelión de los estudiantes",
    base: "https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/La_Rebeli%C3%B3n_de_los_Estudiantes.webm/La_Rebeli%C3%B3n_de_los_Estudiantes.webm",
  },
  {
    title: "Amapola: Los campesinos no son criminales",
    base: "https://upload.wikimedia.org/wikipedia/commons/transcoded/1/1b/Amapola-_Los_campesinos_no_son_criminales..webm/Amapola-_Los_campesinos_no_son_criminales..webm",
  },
  {
    title: "Cuando las recompensas fallan",
    base: "https://upload.wikimedia.org/wikipedia/commons/transcoded/8/86/Cuando_las_recompensas_fallan.webm/Cuando_las_recompensas_fallan.webm",
  },
  {
    title: "El Corredor Verde de Cali",
    base: "https://upload.wikimedia.org/wikipedia/commons/transcoded/3/38/El_Corredor_Verde_de_Cali.webm/El_Corredor_Verde_de_Cali.webm",
  },
  {
    title: "¿Cómo funciona un vinilo? (¿Y por qué eso funciona?)",
    base: "https://upload.wikimedia.org/wikipedia/commons/transcoded/5/53/%C2%BFC%C3%B3mo_funciona_un_vinilo-_%28%C2%BFY_por_qu%C3%A9_eso_funciona-%29.webm/%C2%BFC%C3%B3mo_funciona_un_vinilo-_%28%C2%BfY_por_qu%C3%A9_eso_funciona-%29.webm",
  },
  {
    title: "Qué es el fuera de lugar",
    base: "https://upload.wikimedia.org/wikipedia/commons/transcoded/6/6d/Qu%C3%A9_es_el_fuera_de_lugar.webm/Qu%C3%A9_es_el_fuera_de_lugar.webm",
  },
  {
    title: "Qué es un algoritmo",
    base: "https://upload.wikimedia.org/wikipedia/commons/transcoded/9/9e/Qu%C3%A9_es_un_algoritmo.webm/Qu%C3%A9_es_un_algoritmo.webm",
  },
  {
    title: "Atormentados (2025)",
    base: "https://upload.wikimedia.org/wikipedia/commons/transcoded/a/ac/Renato_Rodriguez_-_Atormentados_%282025%29.ogv/Renato_Rodriguez_-_Atormentados_%282025%29.ogv",
    renditions: ["1080p", "480p"],
  },
  {
    title: "Mosaico criollo (1929)",
    base: "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e1/Mosaico_criollo_-_1929.webm/Mosaico_criollo_-_1929.webm",
    renditions: ["1080p", "720p"],
  },
  {
    title: "Pasión Oriental",
    base: "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/da/Pasi%C3%B3n_Oriental.webm/Pasi%C3%B3n_Oriental.webm",
    renditions: ["1080p", "720p"],
  },
];

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

for (const asset of assets) {
  for (const rendition of asset.renditions || ["1080p", "720p"]) {
    const url = `${asset.base}.${rendition}.vp9.webm`;
    let response;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 25_000);

      try {
        response = await fetch(url, {
          method: "GET",
          headers: {
            Range: "bytes=0-0",
            "User-Agent": "NOIR-VAULT-media-validation/1.0 (catalog stream health check)",
          },
          redirect: "follow",
          signal: controller.signal,
        });
      } catch (error) {
        if (attempt === 4) throw error;
        await sleep(Math.min(15_000, 2_000 * (2 ** attempt)));
        continue;
      } finally {
        clearTimeout(timeout);
      }

      if (response.status === 429 || response.status >= 500) {
        const retryAfter = Number(response.headers.get("retry-after"));
        await response.body?.cancel();
        if (attempt === 4) break;
        const delay = Number.isFinite(retryAfter) && retryAfter > 0
          ? Math.min(20_000, retryAfter * 1_000)
          : Math.min(15_000, 2_000 * (2 ** attempt));
        await sleep(delay);
        continue;
      }
      break;
    }

    if (!response || (response.status !== 206 && response.status !== 200)) {
      throw new Error(`${asset.title} ${rendition}: unavailable after retries (HTTP ${response?.status ?? "no response"})`);
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.toLowerCase().includes("video/webm")) {
      throw new Error(`${asset.title} ${rendition}: unexpected Content-Type ${contentType || "(missing)"}`);
    }

    const contentRange = response.headers.get("content-range");
    if (response.status === 206 && !new RegExp("^bytes 0-0/", "i").test(contentRange || "")) {
      throw new Error(`${asset.title} ${rendition}: unexpected Content-Range ${contentRange || "(missing)"}`);
    }

    await response.body?.cancel();
    console.log(JSON.stringify({
      title: asset.title,
      rendition,
      status: response.status,
      contentType,
      contentRange,
      contentLength: response.headers.get("content-length"),
      finalUrl: response.url,
    }));
    await sleep(1_500);
  }
}
