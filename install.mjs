import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir, platform } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { emitKeypressEvents } from "node:readline";
import { parseArgs } from "node:util";

const NEWEST_PLUGIN = [
  ["install", "produck", "--marketplace", "tryproduck/produck-plugin", "--scope", "user"],
  ["marketplace", "update", "produck"],
  ["update", "produck@produck", "--scope", "user"],
];
const USAGE = "Usage: produck-install [--scope global|folder]";
const CHOICES = [
  { scope: "global", label: "Global: every folder on this computer" },
  { scope: "folder", label: "Current folder only, with its subfolders" },
];

function choose(input, output) {
  let selected = 0;
  const draw = () => {
    for (const [index, { label }] of CHOICES.entries())
      output.write(`\x1b[2K${index === selected ? "\x1b[36m❯ " : "  "}${label}\x1b[0m\n`);
  };
  output.write("? Where should Produck capture your coding sessions? (arrows, Enter)\n");
  draw();
  emitKeypressEvents(input);
  input.setRawMode(true);
  input.resume();
  return new Promise((done) => {
    const finish = (scope) => {
      input.off("keypress", press);
      input.setRawMode(false);
      input.pause();
      done(scope);
    };
    const press = (text, key) => {
      if (key.name === "escape" || (key.ctrl && key.name === "c")) return finish(undefined);
      if (key.name === "return" || key.name === "enter") return finish(CHOICES[selected].scope);
      if (key.name === "up" || text === "1") selected = 0;
      else if (key.name === "down" || text === "2") selected = 1;
      else return;
      output.write(`\x1b[${CHOICES.length}A`);
      draw();
    };
    input.on("keypress", press);
  });
}

function projectBins(directory) {
  const parent = dirname(directory);
  const bin = join(directory, "node_modules", ".bin");
  return parent === directory ? [bin] : [bin, ...projectBins(parent)];
}

function withoutProjectBins(env, directory) {
  const skipped = projectBins(directory);
  const keep = (path) => path.split(delimiter).filter((entry) => !skipped.includes(entry));
  return Object.fromEntries(
    Object.entries(env).map(([name, value]) =>
      /^path$/i.test(name) ? [name, keep(value).join(delimiter)] : [name, value],
    ),
  );
}

function runClaude(args, env, directory) {
  const { status, error } = spawnSync("claude", args, {
    env: { ...withoutProjectBins(env, directory), NoDefaultCurrentDirectoryInExePath: "1" },
    stdio: "inherit",
    shell: platform() === "win32",
  });
  return !error && status === 0;
}

function requestedScope(args) {
  const { values } = parseArgs({ args, options: { scope: { type: "string" } } });
  if (values.scope !== undefined && !CHOICES.some(({ scope }) => scope === values.scope))
    throw new Error(USAGE);
  return values.scope;
}

export async function install({ args, directory, env, input, output }) {
  let scope;
  try {
    scope = requestedScope(args);
  } catch {
    output.write(`${USAGE}\n`);
    return 1;
  }
  const folder = realpathSync.native(directory);
  if (scope === undefined && input.isTTY && output.isTTY) {
    output.write(`Current folder: ${folder}\n\n`);
    scope = await choose(input, output);
    if (scope === undefined) {
      output.write("Cancelled. Nothing was installed.\n");
      return 130;
    }
  } else if (scope === undefined) {
    output.write(
      "No terminal to ask in, so the capture setting stays. Pass --scope global or --scope folder to change it.\n",
    );
  }
  const home = resolve(env.PRODUCK_HOME ?? join(homedir(), ".produck"));
  const scopeFile = join(home, "capture-directory");
  output.write("\n");
  if (!NEWEST_PLUGIN.every((args) => runClaude(["plugin", ...args], env, directory))) {
    output.write(
      "The newest plugin was not installed, and the capture setting did not change. Check that `claude` works, then run this again.\n",
    );
    return 1;
  }
  if (scope === "folder") {
    mkdirSync(home, { recursive: true, mode: 0o700 });
    writeFileSync(scopeFile, `${folder}\n`, { mode: 0o600 });
    output.write(`\nProduck will capture only sessions in ${folder}, from your next session.\n`);
  } else if (scope === undefined && existsSync(scopeFile)) {
    const limit = readFileSync(scopeFile, "utf8").trim();
    output.write(`\nProduck still captures only sessions in ${limit}.\n`);
  } else {
    rmSync(scopeFile, { force: true });
    output.write("\nProduck will capture sessions in every folder.\n");
  }
  const where = scope === "folder" ? " in this folder" : "";
  output.write(`\nNext: run \`claude\`${where} and approve this computer in the browser.\n`);
  return 0;
}
