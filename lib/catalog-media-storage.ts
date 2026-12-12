export const NOIR_MEDIA_BUCKET = "noir-media";
export const NOIR_MEDIA_MAX_FILE_SIZE = 50 * 1024 * 1024;
const TUS_CHUNK_SIZE = 6 * 1024 * 1024;

export type CatalogMediaKind = "video" | "audio";
export type CatalogMediaFileInfo = {
  name: string;
  size: number;
  type: string;
  lastModified?: number;
};

const MIME_EXTENSIONS: Record<string, { kind: CatalogMediaKind; extensions: readonly string[] }> = {
  "video/mp4": { kind: "video", extensions: [".mp4"] },
  "video/webm": { kind: "video", extensions: [".webm"] },
  "audio/mpeg": { kind: "audio", extensions: [".mp3"] },
  "audio/mp4": { kind: "audio", extensions: [".m4a", ".m4b"] },
  "audio/ogg": { kind: "audio", extensions: [".ogg"] },
  "audio/opus": { kind: "audio", extensions: [".opus"] },
  "audio/wav": { kind: "audio", extensions: [".wav"] },
  "audio/x-wav": { kind: "audio", extensions: [".wav"] },
};

export function validateCatalogMediaFile(file: CatalogMediaFileInfo): {
  ok: true;
  kind: CatalogMediaKind;
} | {
  ok: false;
  error: string;
} {
  if (!file || typeof file.name !== "string" || !file.name.trim()) {
    return { ok: false, error: "Selecciona un archivo válido." };
  }
  if (!Number.isSafeInteger(file.size) || file.size <= 0) {
    return { ok: false, error: "El archivo está vacío o su tamaño no es válido." };
  }
  if (file.size > NOIR_MEDIA_MAX_FILE_SIZE) {
    return { ok: false, error: "El límite actual es 50 MB por archivo." };
  }

  const mime = file.type.trim().toLowerCase();
  const extension = file.name.toLowerCase().match(/\.[a-z0-9]+$/)?.[0] || "";
  const definition = MIME_EXTENSIONS[mime];
  if (!definition || !definition.extensions.includes(extension)) {
    return {
      ok: false,
      error: "Formato no admitido. Usa MP4 o WebM para vídeo y MP3, M4A, M4B, OGG, OPUS o WAV para audio.",
    };
  }

  return { ok: true, kind: definition.kind };
}

export function sanitizeCatalogMediaFileName(fileName: string): string {
  const baseName = fileName.split(/[\\/]/).pop() || "media";
  const normalized = baseName.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  const sanitized = normalized
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(-120);
  return sanitized || "media";
}

export function buildCatalogMediaObjectPath(userId: string, fileName: string, uploadId: string): string {
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidPattern.test(userId) || !uuidPattern.test(uploadId)) {
    throw new Error("No se pudo crear una ruta segura para el archivo.");
  }
  return "catalog/" + userId + "/" + uploadId + "-" + sanitizeCatalogMediaFileName(fileName);
}

type TusUploadProgress = {
  bytesUploaded: number;
  bytesTotal: number;
  percentage: number;
};

type TusUploadOptions = {
  supabaseUrl: string;
  publishableKey: string;
  accessToken: string;
  bucket: string;
  objectPath: string;
  file: File;
  onProgress?: (progress: TusUploadProgress) => void;
};

type TusResponse = {
  status: number;
  responseText: string;
  getHeader(name: string): string | null;
};

class TusRequestError extends Error {
  status: number;
  responseText: string;

  constructor(status: number, responseText: string) {
    super("Storage respondió HTTP " + status + (responseText ? ": " + responseText.slice(0, 180) : "."));
    this.name = "TusRequestError";
    this.status = status;
    this.responseText = responseText;
  }
}

function requestTus(
  method: string,
  url: string,
  headers: Record<string, string>,
  body: Blob | null,
  onProgress?: (loaded: number) => void,
): Promise<TusResponse> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(method, url, true);
    request.timeout = 120000;

    for (const [name, value] of Object.entries(headers)) {
      request.setRequestHeader(name, value);
    }

    if (onProgress && request.upload) {
      request.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(event.loaded);
      };
    }

    request.onload = () => {
      const response: TusResponse = {
        status: request.status,
        responseText: request.responseText || "",
        getHeader: (name: string) => request.getResponseHeader(name),
      };
      if (request.status >= 200 && request.status < 300) {
        resolve(response);
      } else {
        reject(new TusRequestError(request.status, response.responseText));
      }
    };
    request.onerror = () => reject(new Error("Se perdió la conexión durante la carga."));
    request.ontimeout = () => reject(new Error("La carga tardó demasiado. Puedes volver a intentarlo con el mismo archivo."));
    request.onabort = () => reject(new Error("La carga fue interrumpida."));
    request.send(body);
  });
}

function toBase64(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index]);
  }
  return btoa(binary);
}

function getTusEndpoint(supabaseUrl: string): string {
  const base = new URL(supabaseUrl);
  if (base.hostname.endsWith(".supabase.co")) {
    base.hostname = base.hostname.replace(/\.supabase\.co$/i, ".storage.supabase.co");
  }
  base.pathname = "/storage/v1/upload/resumable";
  base.search = "";
  base.hash = "";
  return base.toString();
}

function authHeaders(publishableKey: string, accessToken: string): Record<string, string> {
  return {
    apikey: publishableKey,
    authorization: "Bearer " + accessToken,
    "Tus-Resumable": "1.0.0",
  };
}

export function resolveTrustedTusUploadUrl(value: string, endpoint: string): string {
  let target: URL;
  let base: URL;
  try {
    base = new URL(endpoint);
    target = new URL(value, base);
  } catch {
    throw new Error("Storage devolvió una dirección de carga no válida.");
  }

  const basePath = base.pathname.endsWith("/") ? base.pathname.slice(0, -1) : base.pathname;
  const uploadPathPrefix = basePath + "/";
  if (
    target.origin !== base.origin
    || target.username
    || target.password
    || target.hash
    || !target.pathname.startsWith(uploadPathPrefix)
    || target.pathname.length <= uploadPathPrefix.length
  ) {
    throw new Error("Storage devolvió una dirección de carga fuera del endpoint seguro.");
  }

  return target.toString();
}

function getResumeKey(objectPath: string): string {
  return "noir-vault:tus:" + objectPath;
}

function readResumeUrl(objectPath: string): string | null {
  try {
    return window.localStorage.getItem(getResumeKey(objectPath));
  } catch {
    return null;
  }
}

function saveResumeUrl(objectPath: string, uploadUrl: string): void {
  try {
    window.localStorage.setItem(getResumeKey(objectPath), uploadUrl);
  } catch {
    // Uploads still work when browser storage is unavailable; they just cannot resume after reload.
  }
}

function clearResumeUrl(objectPath: string): void {
  try {
    window.localStorage.removeItem(getResumeKey(objectPath));
  } catch {
    // Ignore storage cleanup failures after a successful upload.
  }
}

async function getTusOffset(
  uploadUrl: string,
  headers: Record<string, string>,
  fileSize: number,
): Promise<number> {
  const response = await requestTus("HEAD", uploadUrl, headers, null);
  const rawOffset = response.getHeader("Upload-Offset");
  const rawLength = response.getHeader("Upload-Length");
  const offset = rawOffset === null ? NaN : Number(rawOffset);
  const length = rawLength === null ? fileSize : Number(rawLength);
  if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(length) || length !== fileSize || offset > fileSize) {
    throw new Error("El proveedor devolvió un punto de reanudación no válido.");
  }
  return offset;
}

export async function uploadCatalogMediaResumable(options: TusUploadOptions): Promise<void> {
  const { supabaseUrl, publishableKey, accessToken, bucket, objectPath, file, onProgress } = options;
  if (bucket !== NOIR_MEDIA_BUCKET) throw new Error("Bucket de almacenamiento no reconocido.");
  if (!accessToken || !publishableKey) throw new Error("La sesión de administración ha caducado. Inicia sesión otra vez.");
  const validation = validateCatalogMediaFile(file);
  if (!validation.ok) throw new Error(validation.error);

  const endpoint = getTusEndpoint(supabaseUrl);
  const headers = authHeaders(publishableKey, accessToken);
  let uploadUrl = readResumeUrl(objectPath);

  if (uploadUrl) {
    try {
      uploadUrl = resolveTrustedTusUploadUrl(uploadUrl, endpoint);
      await getTusOffset(uploadUrl, headers, file.size);
    } catch {
      clearResumeUrl(objectPath);
      uploadUrl = null;
    }
  }

  if (!uploadUrl) {
    const metadata = [
      "bucketName " + toBase64(bucket),
      "objectName " + toBase64(objectPath),
      "contentType " + toBase64(file.type),
      "cacheControl " + toBase64("3600"),
    ].join(",");
    const created = await requestTus("POST", endpoint, {
      ...headers,
      "Upload-Length": String(file.size),
      "Upload-Metadata": metadata,
    }, null);
    if (created.status !== 201) {
      throw new Error("Storage no confirmó la creación de la carga reanudable.");
    }
    const location = created.getHeader("Location");
    if (!location) throw new Error("Storage no devolvió la dirección de la carga.");
    uploadUrl = resolveTrustedTusUploadUrl(location, endpoint);
    saveResumeUrl(objectPath, uploadUrl);
  }

  let offset = await getTusOffset(uploadUrl, headers, file.size);
  onProgress?.({
    bytesUploaded: offset,
    bytesTotal: file.size,
    percentage: Math.round((offset / file.size) * 100),
  });

  const retryDelays = [0, 3000, 5000, 10000, 20000];
  while (offset < file.size) {
    const end = Math.min(offset + TUS_CHUNK_SIZE, file.size);
    const chunk = file.slice(offset, end);
    let chunkFinished = false;
    let lastError: unknown = null;

    for (let attempt = 0; attempt < retryDelays.length; attempt += 1) {
      if (retryDelays[attempt] > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, retryDelays[attempt]));
      }
      try {
        const response = await requestTus("PATCH", uploadUrl, {
          ...headers,
          "Upload-Offset": String(offset),
          "Content-Type": "application/offset+octet-stream",
        }, chunk, (loaded) => {
          onProgress?.({
            bytesUploaded: Math.min(file.size, offset + loaded),
            bytesTotal: file.size,
            percentage: Math.min(100, Math.round(((offset + loaded) / file.size) * 100)),
          });
        });

        const updatedOffset = Number(response.getHeader("Upload-Offset"));
        if (!Number.isSafeInteger(updatedOffset) || updatedOffset !== end) {
          throw new Error("Storage no confirmó el bloque de datos completo.");
        }
        offset = updatedOffset;
        chunkFinished = true;
        break;
      } catch (error) {
        lastError = error;
        if (error instanceof TusRequestError && error.status >= 400 && error.status < 500 && error.status !== 409) {
          throw error;
        }
        try {
          const confirmedOffset = await getTusOffset(uploadUrl, headers, file.size);
          if (confirmedOffset > offset) {
            offset = confirmedOffset;
            chunkFinished = true;
            break;
          }
        } catch (headError) {
          lastError = headError;
        }
      }
    }

    if (!chunkFinished) {
      throw lastError instanceof Error
        ? lastError
        : new Error("No se pudo completar el bloque de carga.");
    }
  }

  const finalOffset = await getTusOffset(uploadUrl, headers, file.size);
  if (finalOffset !== file.size) throw new Error("Storage aún no confirma el archivo completo.");
  clearResumeUrl(objectPath);
  onProgress?.({ bytesUploaded: file.size, bytesTotal: file.size, percentage: 100 });
}
