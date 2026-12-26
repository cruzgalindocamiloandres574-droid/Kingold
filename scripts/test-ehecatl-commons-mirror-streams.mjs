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

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function verify(url, expectedBytes, title, variant, optional = false) {
  let lastTransient = null;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);

    try {
      const response = await fetch(url, {
        headers: {
          Range: "bytes=0-0",
          "User-Agent": "NOIR-VAULT media smoke test/1.0",
        },
        redirect: "follow",
        signal: controller.signal,
      });

      const status = response.status;
      const contentType = response.headers.get("content-type") || "";
      const contentRange = response.headers.get("content-range") || "";
      const retryAfter = Number(response.headers.get("retry-after"));
      await response.body?.cancel();

      if (status === 429 || status >= 500) {
        lastTransient = { status, contentType, contentRange, retryAfter };
        if (attempt < 3) {
          const waitMs = Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.min(retryAfter * 1000, 5_000)
            : attempt * 1_500;
          await sleep(waitMs);
          continue;
        }

        if (optional) {
          console.warn(JSON.stringify({
            result: "INCONCLUSIVE",
            title,
            rendition: variant,
            httpStatus: status,
            retries: attempt,
            note: "El host limitó temporalmente la solicitud; la fuente principal H.264 sigue siendo obligatoria.",
          }));
          return;
        }
        throw new Error(`${title} ${variant}: transient HTTP ${status} after ${attempt} attempts`);
      }

      if (status !== 206) {
        throw new Error(`${title} ${variant}: HTTP ${status}, expected 206`);
      }
      const expectedType = variant === "primary" ? "video/mp4" : "video/webm";
      if (!contentType.toLowerCase().includes(expectedType)) {
        throw new Error(`${title} ${variant}: unexpected Content-Type ${contentType}`);
      }
      const match = contentRange.match(/^bytes 0-0\/(\d+)$/i);
      if (!match || Number(match[1]) !== expectedBytes) {
        throw new Error(`${title} ${variant}: unexpected Content-Range ${contentRange}`);
      }
      console.log(`PASS ${title} ${variant}: ${status} ${contentType} ${contentRange}`);
      return;
    } catch (error) {
      if (optional && attempt === 3 && lastTransient) {
        console.warn(JSON.stringify({
          result: "INCONCLUSIVE",
          title,
          rendition: variant,
          reason: error instanceof Error ? error.message : String(error),
        }));
        return;
      }
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
}

for (const source of sources) {
  await verify(source.url, source.bytes, source.title, "primary");
  if (source.fallback) {
    await verify(source.fallback, source.fallbackBytes, source.title, "fallback", true);
  }
}
