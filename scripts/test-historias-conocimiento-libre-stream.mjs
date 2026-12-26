const streams = [
  {
    label: "1080p primary",
    url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4a/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm.1080p.vp9.webm",
    expectedBytes: 295_792_380,
    required: true,
  },
  {
    label: "480p fallback",
    url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4a/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm.480p.vp9.webm",
    expectedBytes: 79_015_170,
    required: false,
  },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function verify(stream) {
  let lastTransient = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);
    try {
      const response = await fetch(stream.url, {
        headers: { Range: "bytes=0-0", "User-Agent": "NOIR-VAULT media smoke test/1.0" },
        redirect: "follow",
        signal: controller.signal,
      });
      const contentType = response.headers.get("content-type") || "";
      const contentRange = response.headers.get("content-range") || "";
      const retryAfter = Number(response.headers.get("retry-after"));
      await response.body?.cancel();

      if (response.status === 429 || response.status >= 500) {
        lastTransient = { status: response.status, contentType, contentRange, retryAfter };
        if (attempt < 3) {
          const waitMs = Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.min(retryAfter * 1000, 5_000)
            : attempt * 1_500;
          await sleep(waitMs);
          continue;
        }
        console.warn(JSON.stringify({
          result: "INCONCLUSIVE",
          title: "Historias de conocimiento libre",
          rendition: stream.label,
          httpStatus: response.status,
          retries: attempt,
          required: stream.required,
        }));
        return;
      }

      if (response.status !== 206) {
        throw new Error(`${stream.label}: HTTP ${response.status}, expected 206`);
      }
      if (!contentType.toLowerCase().includes("video/webm")) {
        throw new Error(`${stream.label}: unexpected Content-Type ${contentType}`);
      }
      const match = contentRange.match(/^bytes 0-0\/(\d+)$/i);
      if (!match || Number(match[1]) !== stream.expectedBytes) {
        throw new Error(`${stream.label}: unexpected Content-Range ${contentRange}`);
      }
      console.log(JSON.stringify({
        result: "VERIFIED",
        title: "Historias de conocimiento libre",
        rendition: stream.label,
        httpStatus: response.status,
        contentType,
        contentRange,
        finalUrl: response.url,
      }));
      return;
    } catch (error) {
      if (attempt === 3 && lastTransient) {
        console.warn(JSON.stringify({
          result: "INCONCLUSIVE",
          title: "Historias de conocimiento libre",
          rendition: stream.label,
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

for (const stream of streams) await verify(stream);
