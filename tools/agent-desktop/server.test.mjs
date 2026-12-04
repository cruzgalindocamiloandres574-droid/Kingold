import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";

import {
  DesktopGateway,
  dispatchTool,
  isCommandAllowed,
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
  assert.throws(() => resolveWithinRoot(root, "../fuera.txt"));
  assert.throws(() => resolveWithinRoot(root, "../../etc/passwd"));
  assert.throws(() => resolveWithinRoot(root, "/etc/passwd"));
});

test("isCommandAllowed exige binario de la lista y sin saltos de línea", () => {
  const allow = ["git", "npm"];
  assert.equal(isCommandAllowed(allow, "git", ["status"]), true);
  assert.equal(isCommandAllowed(allow, "npm", ["run", "lint"]), true);
  assert.equal(isCommandAllowed(allow, "rm", ["-rf", "/"]), false);
  assert.equal(isCommandAllowed(allow, "git", ["commit", "-m", "x\nrm -rf /"]), false);
  assert.equal(isCommandAllowed(allow, "/bin/sh", []), false);
});

test("gateway escribe, lee, busca y lista dentro de la cárcel", async () => {
  const root = await makeRoot();
  const gateway = new DesktopGateway({ root, allowCommands: ["ls"] });
  await dispatchTool(gateway, "desktop_write", { path: "proyectos/demo/nota.txt", content: "hola noir" });
  const read = await dispatchTool(gateway, "desktop_read", { path: "proyectos/demo/nota.txt" });
  assert.equal(read.content, "hola noir");
  const search = await dispatchTool(gateway, "desktop_search", { query: "NOIR" });
  assert.equal(search.matches.length, 1);
  const list = await dispatchTool(gateway, "desktop_list", { path: "proyectos/demo" });
  assert.deepEqual(list.entries.map((entry) => entry.name), ["nota.txt"]);
  const info = await dispatchTool(gateway, "desktop_info", {});
  assert.equal(info.root, root);
});

test("gateway bloquea lectura y escritura fuera de la raíz", async () => {
  const root = await makeRoot();
  const gateway = new DesktopGateway({ root, allowCommands: [] });
  await assert.rejects(() => dispatchTool(gateway, "desktop_read", { path: "../../../etc/passwd" }));
  await assert.rejects(() => dispatchTool(gateway, "desktop_write", { path: "/tmp/ataque.txt", content: "x" }));
  await assert.rejects(() => dispatchTool(gateway, "desktop_command", { command: "rm", args: ["-rf", "/"] }));
  await assert.rejects(() => dispatchTool(gateway, "desktop_delete", { path: "nota.txt" }), /Borrado deshabilitado/);
});

test("borrado requiere permitirlo explícitamente y confina la ruta", async () => {
  const root = await makeRoot();
  const gateway = new DesktopGateway({ root, allowCommands: [], allowDelete: true });
  await dispatchTool(gateway, "desktop_write", { path: "temporal.txt", content: "x" });
  await dispatchTool(gateway, "desktop_delete", { path: "temporal.txt" });
  await assert.rejects(() => dispatchTool(gateway, "desktop_read", { path: "temporal.txt" }));
});

test("loadConfig lee el archivo opcional y tolera su ausencia", async () => {
  const dir = await makeRoot();
  const configPath = path.join(dir, "cfg.json");
  await fs.writeFile(configPath, JSON.stringify({ root: "/tmp/otro", allowCommands: ["git"], allowDelete: true }));
  const config = await loadConfig(configPath);
  assert.deepEqual(config, { root: "/tmp/otro", allowCommands: ["git"], allowDelete: true });
  const empty = await loadConfig(path.join(dir, "no-existe.json"));
  assert.deepEqual(empty, { root: null, allowCommands: null, allowDelete: false });
});


test("la raíz se permite solo en operaciones de directorio y comando", async () => {
  const root = await makeRoot();
  const gateway = new DesktopGateway({ root, allowCommands: ["node"], allowDelete: true });
  const listing = await gateway.list();
  assert.equal(listing.path, ".");
  const command = await gateway.runCommand("node", ["-e", "process.stdout.write('ok')"]);
  assert.equal(command.exitCode, 0);
  assert.equal(command.stdout, "ok");
  await assert.rejects(() => gateway.remove("."));
  await assert.rejects(() => gateway.write(".", "no sobrescribir raíz"));
});

test("la búsqueda omite enlaces simbólicos hacia fuera de la raíz", async () => {
  const root = await makeRoot();
  const outside = await makeRoot();
  await fs.writeFile(path.join(outside, "private.txt"), "NOIR_SECRET_OUTSIDE_ROOT");
  await fs.symlink(path.join(outside, "private.txt"), path.join(root, "linked-file.txt"));
  await fs.symlink(outside, path.join(root, "linked-directory"), "dir");
  const gateway = new DesktopGateway({ root, allowCommands: [] });
  const result = await gateway.search("NOIR_SECRET_OUTSIDE_ROOT");
  assert.equal(result.matches.length, 0);
});

test("el timeout mata el grupo de procesos y no deja colgada la llamada", { skip: process.platform === "win32" }, async () => {
  const root = await makeRoot();
  const gateway = new DesktopGateway({ root, allowCommands: ["node"] });
  const child = "require('node:child_process').spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'inherit' }); setInterval(() => {}, 1000);";
  const result = await gateway.runCommand("node", ["-e", child], ".", 1000);
  assert.equal(result.timedOut, true);
});

test("una línea JSON null produce error de solicitud y no rechazo asíncrono", async () => {
  const root = await makeRoot();
  const gateway = new DesktopGateway({ root, allowCommands: [] });
  const stdin = new PassThrough();
  const stdout = new PassThrough();
  const response = new Promise((resolve) => stdout.once("data", (chunk) => resolve(chunk.toString("utf8"))));
  const done = startServer(gateway, { stdin, stdout });
  stdin.end("null\\n");
  const [raw] = await Promise.all([response, done]);
  const message = JSON.parse(raw);
  assert.equal(message.error.code, -32600);
  assert.match(message.error.message, /JSON-RPC/);
});

test("los comandos están deshabilitados cuando no hay allowlist configurada", async () => {
  const root = await makeRoot();
  const gateway = new DesktopGateway({ root, allowCommands: [] });
  await assert.rejects(() => gateway.runCommand("node", ["-e", "process.exit(0)"]), /ninguno/);
});
