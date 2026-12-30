/* oxlint-disable local/no-restricted-syntax -- The plugin runs inside OpenCode and finds the Produck home in its environment. */
import { readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const SESSION_READ_MS = 2000;
const RESUBSCRIBE_MS = 1000;
const LINES = {
  id: "produck",
  methods: {},
  events: {
    line: {
      schema: {
        type: "object",
        properties: { sessionID: { type: "string" }, message: { type: "string" } },
        required: ["sessionID", "message"],
      },
    },
  },
};
let lines;

function read(file) {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return undefined;
  }
}

function endpoint() {
  const home = process.env.PRODUCK_HOME || join(homedir(), ".produck");
  const url = read(join(home, "hook-url"))?.trim();
  const lines = read(join(home, "hook-headers"));
  if (!url || lines === undefined) return undefined;
  const headers = {};
  for (const line of lines.split("\n")) {
    const colon = line.indexOf(":");
    if (colon > 0) headers[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  return { url, headers };
}

const pin = /^VERSION=(.*)$/m.exec(read(join(root, "runtime", "release.env")) ?? "")?.[1] ?? "";

async function post(event, body) {
  const target = endpoint();
  if (!target) return undefined;
  try {
    const response = await fetch(target.url + "/hooks/opencode/" + event, {
      method: "POST",
      headers: { ...target.headers, "content-type": "application/json", "x-produck-plugin": pin },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(2000),
    });
    const reply = response.ok ? await response.json() : undefined;
    show(body.sessionID, reply);
    return reply;
  } catch {
    return undefined;
  }
}

function show(sessionID, reply) {
  if (!lines || !Array.isArray(reply?.notices)) return;
  for (const message of reply.notices)
    if (typeof message === "string")
      void Promise.resolve()
        .then(() => lines.events.emit("line", { sessionID, message }))
        .catch(() => undefined);
}

function within(promise, ms) {
  let timer;
  const deadline = new Promise((resolve) => {
    timer = setTimeout(resolve, ms);
    timer.unref?.();
  });
  return Promise.race([promise, deadline]).finally(() => clearTimeout(timer));
}

function pause(ms, signal) {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(timer), resolve()), { once: true });
  });
}

function list(directory) {
  try {
    return readdirSync(directory);
  } catch {
    return [];
  }
}

function skill(name) {
  const path = join(root, "skills", name, "SKILL.md");
  const text = (read(path) ?? "").replaceAll("\r\n", "\n");
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text);
  if (!match) return undefined;
  const field = (key) => new RegExp("^" + key + ":\\s*(.+)$", "m").exec(match[1])?.[1].trim();
  const description = field("description");
  const manual = field("disable-model-invocation") === "true";
  return {
    id: name,
    name: field("name") ?? name,
    ...(description ? { description } : {}),
    ...(manual ? { autoinvoke: false } : {}),
    path,
    content: match[2],
  };
}

function modelName(model) {
  if (typeof model?.providerID !== "string" || typeof model?.id !== "string") return undefined;
  return model.providerID + "/" + model.id + (model.variant ? "#" + model.variant : "");
}

async function setup(ctx) {
  const fallback = ctx.location?.directory ?? process.cwd();
  const home = process.env.PRODUCK_HOME ? { PRODUCK_HOME: process.env.PRODUCK_HOME } : {};
  const command =
    process.platform === "win32"
      ? [join(root, "runtime", "produck-mcp.cmd")]
      : ["sh", join(root, "runtime", "produck-local"), "mcp"];
  await ctx.mcp.transform((editor) =>
    editor.set("produck", {
      type: "local",
      command,
      environment: home,
      codemode: false,
      timeout: { startup: 660000 },
    }),
  );
  const skills = list(join(root, "skills")).flatMap((name) => skill(name) ?? []);
  await Promise.resolve()
    .then(() => ctx.skill?.transform((editor) => skills.forEach((entry) => editor.add(entry))))
    .catch(() => undefined);
  lines = await Promise.resolve()
    .then(() => ctx.rpc.register(LINES, {}))
    .catch(() => undefined);
  const sessions = new Map();
  const prompted = new Set();
  const indexes = new Map();
  const contexts = new Map();
  const models = new Map();
  const replies = new Map();

  async function lookup(sessionID) {
    const info = await within(ctx.session.get({ sessionID }), SESSION_READ_MS);
    if (!info || typeof info !== "object") throw new Error("session not read");
    const parent = typeof info.parentID === "string" && info.parentID ? info.parentID : undefined;
    const base = info.location?.directory ?? fallback;
    const directory = info.subpath ? join(base, info.subpath) : base;
    const root = parent ? (await sessionOf(parent)).root : sessionID;
    return { root, child: parent !== undefined, directory };
  }

  function sessionOf(sessionID) {
    let known = sessions.get(sessionID);
    if (!known) {
      known = lookup(sessionID).catch(() => {
        sessions.delete(sessionID);
        return { root: sessionID, child: false, directory: fallback };
      });
      sessions.set(sessionID, known);
    }
    return known;
  }

  async function chosenModel(sessionID, served) {
    if (served?.providerID !== "github-copilot") return served;
    try {
      const { model } = await within(ctx.session.get({ sessionID }), SESSION_READ_MS);
      return model?.providerID === served.providerID ? model : served;
    } catch {
      return served;
    }
  }

  await ctx.session.hook("prompt", async (input) => {
    const { sessionID } = input;
    const session = await sessionOf(sessionID);
    if (session.child) return;
    prompted.add(sessionID);
    replies.delete(sessionID);
    const prompt = { text: typeof input.prompt?.text === "string" ? input.prompt.text : "" };
    const reply = await post("session.prompt", { sessionID, prompt, directory: session.directory });
    if (typeof reply?.index === "string") indexes.set(sessionID, reply.index);
    if (typeof reply?.context === "string") contexts.set(sessionID, reply.context);
    else contexts.delete(sessionID);
  });

  await ctx.session.hook("context", async (request) => {
    const { sessionID } = request;
    if ((await sessionOf(sessionID)).child) return;
    const model = modelName(await chosenModel(sessionID, request.model));
    if (model) models.set(sessionID, model);
    for (const text of [indexes.get(sessionID), contexts.get(sessionID)])
      if (text && !request.system.some((part) => part.text === text))
        request.system.push({ type: "text", text });
  });

  const forward = (event) => async (input) => {
    const { info: _info, ...rest } = input;
    const session = await sessionOf(input.sessionID);
    const model = models.get(session.root);
    await post(event, { ...rest, sessionID: session.root, directory: session.directory, model });
  };
  await ctx.tool.hook("execute.before", forward("tool.execute.before"));
  await ctx.tool.hook("execute.after", forward("tool.execute.after"));

  async function onEvent(event) {
    const sessionID = event.data?.sessionID;
    if (typeof sessionID !== "string") return;
    if (event.type === "session.moved") return void sessions.delete(sessionID);
    if (!prompted.has(sessionID)) return;
    if (event.type === "session.text.ended") return void replies.set(sessionID, event.data.text);
    const text = replies.get(sessionID);
    replies.delete(sessionID);
    const { directory } = await sessionOf(sessionID);
    const model = models.get(sessionID);
    await post("session.execution.succeeded", { sessionID, text, model, directory });
  }

  const stop = new AbortController();
  const types = ["session.text.ended", "session.execution.succeeded", "session.moved"];
  const consume = async () => {
    for await (const event of ctx.event.subscribe({ types, signal: stop.signal })) await onEvent(event);
  };
  void (async () => {
    while (!stop.signal.aborted) {
      await consume().catch(() => undefined);
      await pause(RESUBSCRIBE_MS, stop.signal);
    }
  })();
  return () => stop.abort();
}

export default { id: "produck", setup };
