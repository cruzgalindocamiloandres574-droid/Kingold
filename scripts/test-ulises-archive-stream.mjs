const url = "https://archive.org/download/ulises-largometraje-abel-amador-2012/Ulises_Largometraje_Abel_Amador_2012.mp4";
const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), 20_000);

try {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Range: "bytes=0-0",
      "User-Agent": "NOIR-VAULT media smoke test/1.0",
    },
    redirect: "follow",
    signal: controller.signal,
  });

  if (response.status !== 206) {
    await response.body?.cancel();
    throw new Error(`Ulises feature stream returned HTTP ${response.status}; expected 206 Partial Content`);
  }

  const contentType = response.headers.get("content-type") || "";
  const contentRange = response.headers.get("content-range") || "";
  if (!contentType.toLowerCase().includes("video/mp4")) {
    await response.body?.cancel();
    throw new Error(`Ulises feature stream returned unexpected Content-Type: ${contentType || "(missing)"}`);
  }

  const match = contentRange.match(/^bytes 0-0\/(\d+)$/i);
  if (!match || Number(match[1]) !== 3_888_170_753) {
    await response.body?.cancel();
    throw new Error(`Ulises feature stream returned unexpected Content-Range: ${contentRange || "(missing)"}`);
  }

  await response.body?.cancel();
  console.log(JSON.stringify({
    result: "VERIFIED",
    title: "Ulises",
    creator: "Abel Amador Alcalá",
    license: "CC BY 4.0",
    httpStatus: response.status,
    contentType,
    contentRange,
    fileSizeBytes: Number(match[1]),
    finalUrl: response.url,
  }));
} finally {
  clearTimeout(timeout);
}
