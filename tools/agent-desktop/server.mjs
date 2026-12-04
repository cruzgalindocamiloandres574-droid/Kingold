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
//   - Comandos sólo de una lista permitida, sin shell, con tiempo límite.
//   - Registro de auditoría append-only en audit-log.jsonl dentro de la raíz.
//
// Uso:
//   node tools/agent-desktop/server.mjs [--root RUTA] [--config RUTA] [--allow-delete]
//
// Configuración opcional (JSON): ~/.agent-desktop.json
//   { "root": "/ruta/escritorio", "allowCommands": ["git", "npm"], "allowDelete": false }
//
// Integración con cualquier IA (ejemplo Claude Desktop / Cursor / genérico MCP):
//   { "mcpServers": { "desktop": { "command": "node",
//       "args": ["/ruta/absoluta/a/tools/agent-desktop/server.mjs", "--root", "/ruta/escritorio"] } } }

import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SERVER_INFO = { name: "noir-desktop-gateway", version: "1.0.0" };
const PROTOCOL_VERSION = "2025-06-18";
const MAX_READ_BYTES = 512 * 1024;
const MAX_WRITE_BYTES = 2 * 1024 * 1024;
const DEFAULT_COMMAND_TIMEOUT_MS = 30000;
const MAX_COMMAND_TIMEOUT_MS = 120000;
const DEFAULT_ALLOW_COMMANDS = [];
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
        allowCommands: Array.isArray(parsed.allowCommands) ? parsed.allowCommands.map(String) : null,
        allowDelete: Boolean(parsed.allowDelete),
      };
    } catch {
      // Sin archivo de configuración se usan los valores por defecto.
    }
  }
  return { root: null, allowCommands: null, allowDelete: false };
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
  // Confina el ancestro existente más cercano (el destino puede no existir aún).
  let probe = target;
  let parentReal = null;
  while (true) {
    const real = await fs.realpath(probe).catch(() => null);
    if (real) {
      parentReal = real;
      break;
    }
    const parent = path.dirname(probe);
    if (parent === probe) break;
    probe = parent;
  }
  if (!parentReal || (parentReal !== rootReal && !parentReal.startsWith(rootReal + path.sep))) {
    throw new Error(`Ruta fuera de la raíz permitida (enlace simbólico): ${relativePath}`);
  }
  return target;
}

export function isCommandAllowed(allowCommands, command, args) {
  const binary = path.basename(String(command || "").trim());
  if (!binary || binary !== String(command || "").trim()) return false;
  if (!Array.isArray(allowCommands) || !allowCommands.includes(binary)) return false;
  if (!Array.isArray(args)) return false;
  for (const arg of args) {
    const value = String(arg);
    if (/[\r\n\0]/.test(value)) return false;
  }
  return true;
}

export class DesktopGateway {
  constructor({ root, allowCommands, allowDelete, onAudit }) {
    this.rootReal = root;
    this.allowCommands = allowCommands;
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
    try {
      await fs.appendFile(path.join(this.rootReal, AUDIT_FILE), JSON.stringify(entry) + "\n", "utf8");
    } catch {
      // La auditoría nunca debe romper la operación solicitada.
    }
  }

  async list(relativePath = ".") {
    const target = await ensureWithinRoot(this.rootReal, relativePath, { allowRoot: true });
    const dirents = await fs.readdir(target, { withFileTypes: true });
    const entries = [];
    for (const dirent of dirents) {
      const full = path.join(target, dirent.name);
      let size = null;
      let modified = null;
      try {
        const stat = await fs.stat(full);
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
    const stat = await fs.stat(target);
    if (stat.isDirectory()) throw new Error("La ruta es un directorio; usa desktop_list.");
    const length = Math.max(1, Math.min(Number(maxLength) || MAX_READ_BYTES, MAX_READ_BYTES));
    const start = Math.max(0, Number(offset) || 0);
    const content = await fs.readFile(target, "utf8");
    return {
      path: relativePath,
      truncated: content.length > start + length,
      size: stat.size,
      content: content.slice(start, start + length),
    };
  }

  async write(relativePath, content, createDirs = true) {
    if (typeof content !== "string") throw new Error("content debe ser texto.");
    if (Buffer.byteLength(content, "utf8") > MAX_WRITE_BYTES) {
      throw new Error(`Contenido supera el límite de ${MAX_WRITE_BYTES} bytes.`);
    }
    const target = await ensureWithinRoot(this.rootReal, relativePath);
    if (createDirs) await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, content, "utf8");
    return { path: relativePath, bytes: Buffer.byteLength(content, "utf8"), written: true };
  }

  async remove(relativePath) {
    if (!this.allowDelete) {
      throw new Error("Borrado deshabilitado. Actívalo en ~/.agent-desktop.json ({ \"allowDelete\": true }) o con --allow-delete.");
    }
    const target = await ensureWithinRoot(this.rootReal, relativePath);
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
          const stat = await fs.stat(full);
          if (stat.size > MAX_READ_BYTES) continue;
          const content = await fs.readFile(full, "utf8");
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
        } catch {
          // Binarios o ilegibles: se omiten.
        }
      }
    };
    await walk(this.rootReal, 0);
    return { query, matches, truncated: matches.length >= limit };
  }

  async runCommand(command, args = [], cwd = ".", timeoutMs = DEFAULT_COMMAND_TIMEOUT_MS) {
    if (!isCommandAllowed(this.allowCommands, command, args)) {
      throw new Error(`Comando no permitido: ${command}. Comandos configurados: ${this.allowCommands.join(", ") || "ninguno"}`);
    }
    const workingDir = await ensureWithinRoot(this.rootReal, cwd, { allowRoot: true });
    const timeout = Math.max(1000, Math.min(Number(timeoutMs) || DEFAULT_COMMAND_TIMEOUT_MS, MAX_COMMAND_TIMEOUT_MS));
    const detached = process.platform !== "win32";
    return new Promise((resolve, reject) => {
      const child = spawn(command, args.map(String), {
        cwd: workingDir,
        shell: false,
        detached,
        stdio: ["ignore", "pipe", "pipe"],
      });
      let stdout = "";
      let stderr = "";
      let timedOut = false;
      let settled = false;
      let timer;
      let settleTimer;
      const cleanup = () => {
        clearTimeout(timer);
        clearTimeout(settleTimer);
      };
      const finish = (result) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(result);
      };
      timer = setTimeout(() => {
        timedOut = true;
        try {
          if (detached && child.pid) process.kill(-child.pid, "SIGKILL");
          else child.kill("SIGKILL");
        } catch {
          try { child.kill("SIGKILL"); } catch { /* el proceso pudo terminar */ }
        }
        // Un descendiente que herede stdout/stderr no debe dejar colgada la llamada.
        settleTimer = setTimeout(() => {
          if (settled) return;
          child.stdout.destroy();
          child.stderr.destroy();
          finish({
            command, args, cwd: path.relative(this.rootReal, workingDir) || ".",
            exitCode: null, signal: "SIGKILL", timedOut,
            stdout: stdout.slice(0, MAX_READ_BYTES), stderr: stderr.slice(0, 8192),
          });
        }, 3000);
      }, timeout);
      child.stdout.on("data", (chunk) => {
        if (stdout.length < MAX_READ_BYTES) stdout += chunk.toString("utf8");
      });
      child.stderr.on("data", (chunk) => {
        if (stderr.length < MAX_READ_BYTES) stderr += chunk.toString("utf8");
      });
      child.on("error", (error) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(error);
      });
      child.on("close", (code, signal) => {
        finish({
          command, args, cwd: path.relative(this.rootReal, workingDir) || ".",
          exitCode: code, signal, timedOut,
          stdout: stdout.slice(0, MAX_READ_BYTES), stderr: stderr.slice(0, 8192),
        });
      });
    });
  }

  info() {
    return {
      server: SERVER_INFO,
      root: this.rootReal,
      platform: `${os.platform()} ${os.release()}`,
      allowCommands: this.allowCommands,
      allowDelete: this.allowDelete,
      limits: {
        maxReadBytes: MAX_READ_BYTES,
        maxWriteBytes: MAX_WRITE_BYTES,
        commandTimeoutMs: DEFAULT_COMMAND_TIMEOUT_MS,
      },
    };
  }
}

export function buildToolDefinitions() {
  return [
    {
      name: "desktop_info",
      description: "Información de la pasarela: raíz permitida, plataforma, comandos permitidos y límites.",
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
    {
      name: "desktop_command",
      description: "Ejecuta un comando de la lista permitida (sin shell) dentro de la raíz.",
      inputSchema: {
        type: "object",
        properties: {
          command: { type: "string", description: "Binario permitido, p. ej. git, npm, node." },
          args: { type: "array", items: { type: "string" } },
          cwd: { type: "string", description: "Directorio relativo de trabajo." },
          timeoutMs: { type: "number" },
        },
        required: ["command"],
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
    case "desktop_command":
      return gateway.runCommand(a.command, a.args, a.cwd, a.timeoutMs);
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
    allowCommands: config.allowCommands || DEFAULT_ALLOW_COMMANDS,
    allowDelete: options.allowDelete || config.allowDelete,
  });
  console.error(`[noir-desktop-gateway] raíz: ${rootReal} · comandos: ${gateway.allowCommands.join(", ")}`);
  await startServer(gateway);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((error) => {
    console.error("[noir-desktop-gateway] fallo:", error.message);
    process.exitCode = 1;
  });
}
