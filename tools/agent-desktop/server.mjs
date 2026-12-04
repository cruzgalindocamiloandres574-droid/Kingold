#!/usr/bin/env node
// NOIR VAULT Agent Desktop Gateway — pasarela MCP (Model Context Protocol) para
// que cualquier asistente de IA pueda trabajar sobre una carpeta del equipo
// (por defecto el Escritorio) con garantías de seguridad:
//
//   - Comunicación por stdio (JSON-RPC 2.0 delimitado por líneas): la IA nunca
//     abre puertos de red; el acceso es local para el cliente MCP que el
//     propietario haya autorizado.
//   - Cárcel de rutas: toda operación queda confinada a la raíz configurada
//     (incluida la resolución de enlaces simbólicos).
//   - La ejecución de procesos externos está deshabilitada hasta contar con un sandbox del sistema operativo.
//   - Registro de auditoría append-only en audit-log.jsonl dentro de la raíz.
//
// Uso:
//   node tools/agent-desktop/server.mjs [--root RUTA] [--config RUTA] [--allow-delete]
//
// Configuración opcional (JSON): ~/.agent-desktop.json
//   { "root": "/ruta/escritorio", "allowDelete": false }
//
// Integración con cualquier IA (ejemplo Claude Desktop / Cursor / genérico MCP):
//   { "mcpServers": { "desktop": { "command": "node",
//       "args": ["/ruta/absoluta/a/tools/agent-desktop/server.mjs", "--root", "/ruta/escritorio"] } } }

import fs from "node:fs/promises";
import { constants as fsConstants } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SERVER_INFO = { name: "noir-desktop-gateway", version: "1.0.0" };
const PROTOCOL_VERSION = "2025-06-18";
const MAX_READ_BYTES = 512 * 1024;
const MAX_WRITE_BYTES = 2 * 1024 * 1024;
const IGNORED_DIRS = new Set([".git", "node_modules", ".next", ".cache", "dist", "build", "out"]);
const AUDIT_FILE = "audit-log.jsonl";

export function parseArgs(argv) {
  const options = { root: null, config: null, allowDelete: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--root" && argv[i + 1]) options.root = argv[++i];
    else if (argv[i] === "--config" && argv[i + 1]) options.config = argv[++i];
    else if (argv[i] === "--allow-delete") options.allowDelete = true;
  }
  return options;
}

export async function loadConfig(configPath) {
  const candidates = configPath ? [configPath] : [path.join(os.homedir(), ".agent-desktop.json")];
  for (const candidate of candidates) {
    try {
      const raw = await fs.readFile(candidate, "utf8");
      const parsed = JSON.parse(raw);
      return {
        root: typeof parsed.root === "string" && parsed.root.trim() ? parsed.root : null,
        allowDelete: Boolean(parsed.allowDelete),
      };
    } catch {
      // Sin archivo de configuración se usan los valores por defecto.
    }
  }
  return { root: null, allowDelete: false };
}

export function resolveWithinRoot(rootReal, relativePath, { allowRoot = false } = {}) {
  if (relativePath !== undefined && relativePath !== null && typeof relativePath !== "string") {
    throw new Error("La ruta debe ser texto.");
  }
  const input = typeof relativePath === "string" && relativePath.length ? relativePath : ".";
  if (path.isAbsolute(input)) {
    throw new Error(`La ruta debe ser relativa a la raíz permitida: ${input}`);
  }
  const target = path.resolve(rootReal, input);
  const rel = path.relative(rootReal, target);
  if (!rel) {
    if (allowRoot) return target;
    throw new Error("La operación no permite usar la raíz completa.");
  }
  if (rel === ".." || rel.startsWith(".." + path.sep) || path.isAbsolute(rel)) {
    throw new Error(`Ruta fuera de la raíz permitida: ${input}`);
  }
  return target;
}

export async function ensureWithinRoot(rootReal, relativePath, options = {}) {
  const target = resolveWithinRoot(rootReal, relativePath, options);
  // Inspect every existing component with lstat: realpath alone treats a
  // dangling symlink like a missing path and would let write follow it later.
  const relative = path.relative(rootReal, target);
  const components = relative ? relative.split(path.sep) : [];
  let current = rootReal;
  for (let index = 0; index < components.length; index += 1) {
    current = path.join(current, components[index]);
    let stat;
    try {
      stat = await fs.lstat(current);
    } catch (error) {
      if (error?.code === "ENOENT") break;
      throw error;
    }
    if (stat.isSymbolicLink()) {
      throw new Error(`No se permiten enlaces simbólicos dentro de la raíz: ${relativePath}`);
    }
    if (index < components.length - 1 && !stat.isDirectory()) {
      throw new Error(`Un componente de la ruta no es un directorio: ${relativePath}`);
    }
  }
  return target;
}

export class DesktopGateway {
  constructor({ root, allowDelete, onAudit }) {
    this.rootReal = root;
    this.allowDelete = allowDelete;
    this.onAudit = onAudit || (() => {});
  }

  async audit(tool, args, outcome) {
    const entry = {
      at: new Date().toISOString(),
      tool,
      args,
      outcome,
    };
    this.onAudit(entry);
    const auditPath = path.join(this.rootReal, AUDIT_FILE);
    try {
      const existing = await fs.lstat(auditPath).catch((error) => {
        if (error?.code === "ENOENT") return null;
        throw error;
      });
      if (existing?.isSymbolicLink() || (existing && !existing.isFile())) throw new Error("El archivo de auditoría debe ser un archivo regular, no un enlace o directorio.");
      const noFollow = fsConstants.O_NOFOLLOW || 0;
      const handle = await fs.open(
        auditPath,
        fsConstants.O_WRONLY | fsConstants.O_APPEND | fsConstants.O_CREAT | noFollow,
        0o600,
      );
      try {
        await handle.writeFile(JSON.stringify(entry) + "\n", "utf8");
      } finally {
        await handle.close();
      }
    } catch {
      // La auditoría nunca debe escribir fuera de la raíz ni romper la operación solicitada.
    }
  }
  async list(relativePath = ".") {
    const target = await ensureWithinRoot(this.rootReal, relativePath, { allowRoot: true });
    const dirents = await fs.readdir(target, { withFileTypes: true });
    const entries = [];
    for (const dirent of dirents) {
      const full = path.join(target, dirent.name);
      if (dirent.isSymbolicLink()) {
        entries.push({ name: dirent.name, type: "link", size: null, modified: null });
        continue;
      }
      let size = null;
      let modified = null;
      try {
        const stat = await fs.lstat(full);
        if (stat.isSymbolicLink()) {
          entries.push({ name: dirent.name, type: "link", size: null, modified: null });
          continue;
        }
        size = stat.size;
        modified = stat.mtime.toISOString();
      } catch {
        // Enlaces rotos: se listan sin metadatos.
      }
      entries.push({ name: dirent.name, type: dirent.isDirectory() ? "dir" : "file", size, modified });
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    return { path: path.relative(this.rootReal, target) || ".", entries };
  }

  async read(relativePath, offset = 0, maxLength = MAX_READ_BYTES) {
    const target = await ensureWithinRoot(this.rootReal, relativePath);
    const noFollow = fsConstants.O_NOFOLLOW || 0;
    const handle = await fs.open(target, fsConstants.O_RDONLY | noFollow);
    try {
      const stat = await handle.stat();
      if (!stat.isFile()) throw new Error("La ruta no es un archivo regular.");
      const length = Math.max(1, Math.min(Number(maxLength) || MAX_READ_BYTES, MAX_READ_BYTES));
      const start = Math.max(0, Number(offset) || 0);
      const content = await handle.readFile("utf8");
      return {
        path: relativePath,
        truncated: content.length > start + length,
        size: stat.size,
        content: content.slice(start, start + length),
      };
    } finally {
      await handle.close();
    }
  }
  async write(relativePath, content, createDirs = true) {
    if (typeof content !== "string") throw new Error("content debe ser texto.");
    if (Buffer.byteLength(content, "utf8") > MAX_WRITE_BYTES) {
      throw new Error(`Contenido supera el límite de ${MAX_WRITE_BYTES} bytes.`);
    }
    const target = await ensureWithinRoot(this.rootReal, relativePath);
    if (target === path.join(this.rootReal, AUDIT_FILE)) {
      throw new Error("El archivo de auditoría está protegido y no puede sobrescribirse.");
    }
    if (createDirs) await fs.mkdir(path.dirname(target), { recursive: true });
    await ensureWithinRoot(this.rootReal, relativePath);
    const noFollow = fsConstants.O_NOFOLLOW || 0;
    const handle = await fs.open(target, fsConstants.O_WRONLY | fsConstants.O_CREAT | fsConstants.O_TRUNC | noFollow, 0o600);
    try {
      await handle.writeFile(content, "utf8");
    } finally {
      await handle.close();
    }
    return { path: relativePath, bytes: Buffer.byteLength(content, "utf8"), written: true };
  }

  async remove(relativePath) {
    if (!this.allowDelete) {
      throw new Error("Borrado deshabilitado. Actívalo en ~/.agent-desktop.json ({ \"allowDelete\": true }) o con --allow-delete.");
    }
    const target = await ensureWithinRoot(this.rootReal, relativePath);
    if (target === path.join(this.rootReal, AUDIT_FILE)) {
      throw new Error("El archivo de auditoría está protegido y no puede eliminarse.");
    }
    await fs.rm(target, { recursive: true, force: false });
    return { path: relativePath, deleted: true };
  }

  async search(query, max = 50) {
    const needle = String(query || "").toLowerCase();
    if (!needle) throw new Error("query vacía.");
    const limit = Math.max(1, Math.min(Number(max) || 50, 200));
    const matches = [];
    const walk = async (dir, depth) => {
      if (matches.length >= limit || depth > 8) return;
      let dirents;
      try {
        dirents = await fs.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const dirent of dirents) {
        if (matches.length >= limit) return;
        const full = path.join(dir, dirent.name);
        // Nunca seguir enlaces simbólicos durante la búsqueda: podrían apuntar fuera de la raíz.
        if (dirent.isSymbolicLink()) continue;
        if (dirent.isDirectory()) {
          if (IGNORED_DIRS.has(dirent.name) || dirent.name.startsWith(".")) continue;
          await walk(full, depth + 1);
          continue;
        }
        if (dirent.name.startsWith(".") || dirent.name.endsWith(AUDIT_FILE)) continue;
        try {
          const noFollow = fsConstants.O_NOFOLLOW || 0;
          const handle = await fs.open(full, fsConstants.O_RDONLY | noFollow);
          try {
            const stat = await handle.stat();
            if (!stat.isFile() || stat.size > MAX_READ_BYTES) continue;
            const content = await handle.readFile("utf8");
            const index = content.toLowerCase().indexOf(needle);
            if (index >= 0) {
              const lineStart = content.lastIndexOf("\n", index) + 1;
              const lineEnd = content.indexOf("\n", index);
              matches.push({
                file: path.relative(this.rootReal, full),
                line: content.slice(0, index).split("\n").length,
                excerpt: content.slice(lineStart, lineEnd < 0 ? undefined : lineEnd).slice(0, 200),
              });
            }
          } finally {
            await handle.close();
          }
        } catch {
          // Binarios o ilegibles: se omiten.
        }
      }
    };
    await walk(this.rootReal, 0);
    return { query, matches, truncated: matches.length >= limit };
  }


  info() {
    return {
      server: SERVER_INFO,
      root: this.rootReal,
      platform: `${os.platform()} ${os.release()}`,
      commandExecution: "disabled",
      allowDelete: this.allowDelete,
      limits: {
        maxReadBytes: MAX_READ_BYTES,
        maxWriteBytes: MAX_WRITE_BYTES,
      },
    };
  }
}

export function buildToolDefinitions() {
  return [
    {
      name: "desktop_info",
      description: "Información de la pasarela: raíz permitida, ejecución de procesos deshabilitada y límites.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
    },
    {
      name: "desktop_list",
      description: "Lista el contenido de un directorio dentro de la raíz permitida.",
      inputSchema: {
        type: "object",
        properties: { path: { type: "string", description: "Ruta relativa a la raíz (por defecto la raíz)." } },
        additionalProperties: false,
      },
    },
    {
      name: "desktop_read",
      description: "Lee un archivo de texto (limitado a 512 KB por llamada).",
      inputSchema: {
        type: "object",
        properties: {
          path: { type: "string" },
          offset: { type: "number", description: "Desplazamiento inicial en caracteres." },
          maxLength: { type: "number", description: "Máximo de caracteres a devolver." },
        },
        required: ["path"],
        additionalProperties: false,
      },
    },
    {
      name: "desktop_write",
      description: "Crea o sobrescribe un archivo de texto (límite 2 MB).",
      inputSchema: {
        type: "object",
        properties: {
          path: { type: "string" },
          content: { type: "string" },
          createDirs: { type: "boolean", description: "Crear directorios padres si faltan (por defecto true)." },
        },
        required: ["path", "content"],
        additionalProperties: false,
      },
    },
    {
      name: "desktop_delete",
      description: "Elimina un archivo o carpeta. Deshabilitado salvo configuración explícita.",
      inputSchema: {
        type: "object",
        properties: { path: { type: "string" } },
        required: ["path"],
        additionalProperties: false,
      },
    },
    {
      name: "desktop_search",
      description: "Busca texto (sin distinguir mayúsculas) en archivos de la raíz, ignorando .git y node_modules.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string" },
          max: { type: "number", description: "Máximo de coincidencias (por defecto 50)." },
        },
        required: ["query"],
        additionalProperties: false,
      },
    },

  ];
}

export async function dispatchTool(gateway, name, args) {
  const a = args || {};
  switch (name) {
    case "desktop_info":
      return gateway.info();
    case "desktop_list":
      return gateway.list(a.path);
    case "desktop_read":
      return gateway.read(a.path, a.offset, a.maxLength);
    case "desktop_write":
      return gateway.write(a.path, a.content, a.createDirs !== false);
    case "desktop_delete":
      return gateway.remove(a.path);
    case "desktop_search":
      return gateway.search(a.query, a.max);
    default:
      throw new Error(`Herramienta desconocida: ${name}`);
  }
}

export async function startServer(gateway, { stdin = process.stdin, stdout = process.stdout } = {}) {
  let buffer = "";
  stdin.setEncoding("utf8");
  const writeMessage = (message) => {
    stdout.write(JSON.stringify(message) + "\n");
  };
  const respond = async (message) => {
    let id = null;
    try {
      if (!message || typeof message !== "object" || Array.isArray(message) ||
          message.jsonrpc !== "2.0" || typeof message.method !== "string") {
        writeMessage({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Solicitud JSON-RPC no válida" } });
        return;
      }
      id = Object.prototype.hasOwnProperty.call(message, "id") ? message.id : null;
      if (id !== null && typeof id !== "string" && typeof id !== "number") {
        writeMessage({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Identificador JSON-RPC no válido" } });
        return;
      }
      const { method, params } = message;
      let result;
      if (method === "initialize") {
        result = {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: { listChanged: false } },
          serverInfo: SERVER_INFO,
        };
      } else if (method === "tools/list") {
        result = { tools: buildToolDefinitions() };
      } else if (method === "tools/call") {
        const name = params?.name;
        const args = params?.arguments || {};
        try {
          const output = await dispatchTool(gateway, name, args);
          await gateway.audit(name, { path: args.path, command: args.command }, "ok");
          result = { content: [{ type: "text", text: JSON.stringify(output, null, 2) }], isError: false };
        } catch (error) {
          await gateway.audit(name, { path: args?.path, command: args?.command }, `error: ${error.message}`);
          result = { content: [{ type: "text", text: error.message }], isError: true };
        }
      } else if (method === "ping") {
        result = {};
      } else if (method.startsWith("notifications/")) {
        return;
      } else {
        writeMessage({ jsonrpc: "2.0", id, error: { code: -32601, message: `Método no encontrado: ${method}` } });
        return;
      }
      writeMessage({ jsonrpc: "2.0", id, result });
    } catch (error) {
      writeMessage({ jsonrpc: "2.0", id, error: { code: -32603, message: error?.message || "Error interno" } });
    }
  };

  stdin.on("data", (chunk) => {
    buffer += chunk;
    let index;
    while ((index = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, index).trim();
      buffer = buffer.slice(index + 1);
      if (!line) continue;
      try {
        void respond(JSON.parse(line)).catch((error) => {
          writeMessage({ jsonrpc: "2.0", id: null, error: { code: -32603, message: error?.message || "Error interno" } });
        });
      } catch {
        writeMessage({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON no válido" } });
      }
    }
  });

  return new Promise((resolve) => {
    stdin.on("end", resolve);
  });
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  const config = await loadConfig(options.config);
  const rootInput = options.root || config.root || path.join(os.homedir(), "Desktop");
  const rootReal = await fs.realpath(path.resolve(rootInput)).catch(async () => {
    await fs.mkdir(path.resolve(rootInput), { recursive: true });
    return fs.realpath(path.resolve(rootInput));
  });
  const gateway = new DesktopGateway({
    root: rootReal,
    allowDelete: options.allowDelete || config.allowDelete,
  });
  console.error(`[noir-desktop-gateway] raíz: ${rootReal} · ejecución de procesos: deshabilitada`);
  await startServer(gateway);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((error) => {
    console.error("[noir-desktop-gateway] fallo:", error.message);
    process.exitCode = 1;
  });
}
