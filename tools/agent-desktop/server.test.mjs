import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import {
  DesktopGateway,
  dispatchTool,
  isCommandAllowed,
  loadConfig,
  parseArgs,
  resolveWithinRoot,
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
