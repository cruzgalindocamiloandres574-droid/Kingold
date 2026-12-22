const base = "https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/La_Rebeli%C3%B3n_de_los_Estudiantes.webm/La_Rebeli%C3%B3n_de_los_Estudiantes.webm";
const renditions = ["1080p", "720p"];

for (const rendition of renditions) {
  const url = `${base}.${rendition}.vp9.webm`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Range: "bytes=0-0",
        "User-Agent": "NOIR-VAULT-media-validation/1.0",
      },
      redirect: "follow",
      signal: controller.signal,
    });

    if (response.status !== 206 && response.status !== 200) {
      throw new Error(`${rendition}: unexpected HTTP status ${response.status}`);
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.toLowerCase().includes("video/webm")) {
      throw new Error(`${rendition}: unexpected Content-Type ${contentType || "(missing)"}`);
    }

    const contentRange = response.headers.get("content-range");
    if (response.status === 206 && !new RegExp("^bytes 0-0/", "i").test(contentRange || "")) {
      throw new Error(`${rendition}: unexpected Content-Range ${contentRange || "(missing)"}`);
    }

    await response.body?.cancel();
    console.log(JSON.stringify({
      rendition,
      status: response.status,
      contentType,
      contentRange,
      contentLength: response.headers.get("content-length"),
      finalUrl: response.url,
    }));
  } finally {
    clearTimeout(timeout);
  }
}
