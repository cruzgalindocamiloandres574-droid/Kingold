import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";

import {
  DesktopGateway,
  dispatchTool,
  loadConfig,
  parseArgs,
  resolveWithinRoot,
  startServer,
} from "./server.mjs";

async function makeRoot() {
  return fs.mkdtemp(path.join(os.tmpdir(), "noir-desktop-"));
}

test("parseArgs lee las opciones soportadas", () => {
  const options = parseArgs(["--root", "/tmp/escritorio", "--config", "/tmp/cfg.json", "--allow-delete"]);
  assert.equal(options.root, "/tmp/escritorio");
  assert.equal(options.config, "/tmp/cfg.json");
  assert.equal(options.allowDelete, true);
});

test("resolveWithinRoot rechaza escaparse con .. y rutas absolutas", () => {
  const root = "/tmp/noir-root";
  assert.equal(resolveWithinRoot(root, "carpeta/archivo.txt"), path.resolve(root, "carpeta/archivo.txt"));
  assert.equal(resolveWithinRoot(root, ".", { allowRoot: true }), root);
  assert.throws(() => resolveWithinRoot(root, "../fuera.txt"));
  assert.throws(() => resolveWithinRoot(root, "../../etc/passwd"));
  assert.throws(() => resolveWithinRoot(root, "/etc/passwd"));
  assert.throws(() => resolveWithinRoot(root, "."));
});

test("gateway escribe, lee, busca y lista dentro de la raíz", async () => {
  const root = await makeRoot();
  const gateway = new DesktopGateway({ root });
  await dispatchTool(gateway, "desktop_write", { path: "proyectos/demo/nota.txt", content: "hola noir" });
  const read = await dispatchTool(gateway, "desktop_read", { path: "proyectos/demo/nota.txt" });
  assert.equal(read.content, "hola noir");
  const search = await dispatchTool(gateway, "desktop_search", { query: "NOIR" });
  assert.equal(search.matches.length, 1);
  const list = await dispatchTool(gateway, "desktop_list", { path: "proyectos/demo" });
  assert.deepEqual(list.entries.map((entry) => entry.name), ["nota.txt"]);
  const rootListing = await dispatchTool(gateway, "desktop_list", {});
  assert.equal(rootListing.path, ".");
});

test("gateway bloquea lectura y escritura fuera de la raíz", async () => {
  const root = await makeRoot();
  const gateway = new DesktopGateway({ root });
  await assert.rejects(() => dispatchTool(gateway, "desktop_read", { path: "../../../etc/passwd" }));
  await assert.rejects(() => dispatchTool(gateway, "desktop_write", { path: "/tmp/ataque.txt", content: "x" }));
  await assert.rejects(() => dispatchTool(gateway, "desktop_delete", { path: "nota.txt" }), /Borrado deshabilitado/);
});

test("la raíz no se puede sobrescribir ni borrar", async () => {
  const root = await makeRoot();
  const gateway = new DesktopGateway({ root, allowDelete: true });
  await assert.rejects(() => gateway.remove("."));
  await assert.rejects(() => gateway.write(".", "no sobrescribir raíz"));
});

test("borrado requiere permiso explícito y se limita a la raíz", async () => {
  const root = await makeRoot();
  const gateway = new DesktopGateway({ root, allowDelete: true });
  await gateway.write("temporal.txt", "x");
  await gateway.remove("temporal.txt");
  await assert.rejects(() => gateway.read("temporal.txt"));
});

test("loadConfig lee el archivo opcional y tolera su ausencia", async () => {
  const dir = await makeRoot();
  const configPath = path.join(dir, "cfg.json");
  await fs.writeFile(configPath, JSON.stringify({ root: "/tmp/otro", allowDelete: true }));
  const config = await loadConfig(configPath);
  assert.deepEqual(config, { root: "/tmp/otro", allowDelete: true });
  const empty = await loadConfig(path.join(dir, "no-existe.json"));
  assert.deepEqual(empty, { root: null, allowDelete: false });
});

test("la búsqueda omite enlaces simbólicos hacia fuera de la raíz", async () => {
  const root = await makeRoot();
  const outside = await makeRoot();
  await fs.writeFile(path.join(outside, "private.txt"), "NOIR_SECRET_OUTSIDE_ROOT");
  await fs.symlink(path.join(outside, "private.txt"), path.join(root, "linked-file.txt"));
  await fs.symlink(outside, path.join(root, "linked-directory"), "dir");
  const gateway = new DesktopGateway({ root });
  await assert.rejects(() => gateway.read("linked-file.txt"));
  const result = await gateway.search("NOIR_SECRET_OUTSIDE_ROOT");
  assert.equal(result.matches.length, 0);
  const listing = await gateway.list();
  const link = listing.entries.find((entry) => entry.name === "linked-file.txt");
  assert.equal(link.type, "link");
  assert.equal(link.size, null);
});

test("un enlace simbólico roto no permite crear archivos fuera de la raíz", async () => {
  const root = await makeRoot();
  const outside = await makeRoot();
  const outsideTarget = path.join(outside, "must-not-exist.txt");
  await fs.symlink(outsideTarget, path.join(root, "dangling.txt"));
  const gateway = new DesktopGateway({ root });
  await assert.rejects(() => gateway.write("dangling.txt", "escape"));
  await assert.rejects(() => fs.stat(outsideTarget), { code: "ENOENT" });
});

test("el archivo de auditoría no puede sobrescribirse ni borrarse", async () => {
  const root = await makeRoot();
  const auditPath = path.join(root, "audit-log.jsonl");
  await fs.writeFile(auditPath, '{"keep":true}\n');
  const gateway = new DesktopGateway({ root, allowDelete: true });
  await assert.rejects(() => gateway.write("audit-log.jsonl", ""));
  await assert.rejects(() => gateway.remove("audit-log.jsonl"));
  assert.equal(await fs.readFile(auditPath, "utf8"), '{"keep":true}\n');
});

test("una línea JSON null produce un error de solicitud JSON-RPC", async () => {
  const root = await makeRoot();
  const gateway = new DesktopGateway({ root });
  const stdin = new PassThrough();
  const stdout = new PassThrough();
  const response = new Promise((resolve) => stdout.once("data", (chunk) => resolve(chunk.toString("utf8"))));
  const done = startServer(gateway, { stdin, stdout });
  stdin.end("null\n");
  const [raw] = await Promise.all([response, done]);
  const message = JSON.parse(raw);
  assert.equal(message.error.code, -32600);
  assert.match(message.error.message, /JSON-RPC/);
});

test("la ejecución de procesos está deshabilitada y no se anuncia como herramienta", async () => {
  const root = await makeRoot();
  const gateway = new DesktopGateway({ root });
  assert.equal((await gateway.info()).commandExecution, "disabled");
  const { buildToolDefinitions } = await import("./server.mjs");
  assert.equal(buildToolDefinitions().some((tool) => tool.name === "desktop_command"), false);
  await assert.rejects(() => dispatchTool(gateway, "desktop_command", {}), /Herramienta desconocida/);
});
