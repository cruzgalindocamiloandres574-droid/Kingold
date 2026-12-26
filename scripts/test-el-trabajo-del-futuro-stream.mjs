const url = "https://archive.org/download/eltrabajodelfuturo/5to%20corte%20El%20trabajo%20del%20futuro_m%C3%BAsica.mp4";
const expectedSize = 480_590_614;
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

  if (response.status !== 206) {
    await response.body?.cancel();
    throw new Error(`El trabajo del futuro returned HTTP ${response.status}; expected 206 Partial Content`);
  }

  const contentType = response.headers.get("content-type") || "";
  const contentRange = response.headers.get("content-range") || "";
  if (!contentType.toLowerCase().includes("video/mp4")) {
    await response.body?.cancel();
    throw new Error(`Unexpected Content-Type: ${contentType || "(missing)"}`);
  }

  const match = contentRange.match(/^bytes 0-0\/(\d+)$/i);
  if (!match || Number(match[1]) !== expectedSize) {
    await response.body?.cancel();
    throw new Error(`Unexpected Content-Range: ${contentRange || "(missing)"}`);
  }

  await response.body?.cancel();
  console.log(JSON.stringify({
    result: "VERIFIED",
    title: "El trabajo del futuro",
    creator: "Luisa F. González Valencia",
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
