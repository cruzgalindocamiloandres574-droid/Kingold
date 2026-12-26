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

async function verify(url, expectedBytes, title, variant) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(url, {
      headers: { Range: "bytes=0-0" },
      redirect: "follow",
      signal: controller.signal,
    });
    const range = response.headers.get("content-range") || "";
    const type = response.headers.get("content-type") || "";
    await response.body?.cancel();

    const match = range.match(/^bytes 0-0\/(\d+)$/i);
    if (response.status !== 206) {
      throw new Error(`${title} ${variant}: HTTP ${response.status}, expected 206`);
    }
    if (!type.toLowerCase().includes(variant === "primary" ? "video/mp4" : "video/webm")) {
      throw new Error(`${title} ${variant}: unexpected Content-Type ${type}`);
    }
    if (!match || Number(match[1]) !== expectedBytes) {
      throw new Error(`${title} ${variant}: unexpected Content-Range ${range}`);
    }
    console.log(`PASS ${title} ${variant}: ${response.status} ${type} ${range}`);
  } finally {
    clearTimeout(timeout);
  }
}

for (const source of sources) {
  await verify(source.url, source.bytes, source.title, "primary");
  if (source.fallback) {
    await verify(source.fallback, source.fallbackBytes, source.title, "fallback");
  }
}
