# Produck

Produck captures the workflows your coding agent completes and saves the ones that work as
reusable journeys.

## What this plugin does on your computer

- On first use, `runtime/produck-local` downloads the Produck app archive for your platform
  from the `BASE_URL` named in `runtime/release.env`, checks it against the SHA-256 pinned in
  that file and installs it under `~/.produck/app/<version>` (or `$PRODUCK_HOME`).
- It runs a local background service for the current user (a launchd agent on macOS, a systemd
  user unit on Linux) that receives this plugin's hook events on `127.0.0.1` and keeps them in
  `~/.produck`.
- The local service checks for a newer Produck release every 6 hours. It downloads and verifies
  the app, updates this plugin through Claude Code's own command line and restarts itself when
  Produck is quiet. To turn this off, run `~/.produck/bin/produck updates off`, or set
  `DISABLE_UPDATES`, `DISABLE_AUTOUPDATER` or `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` in
  the environment.
- The local service does not read your earlier coding agent sessions unless you allow it. Choose
  On for "Import prior sessions" in the dashboard's setup card before you link this computer, or
  press "Import last 30 days" later on the page `~/.produck/bin/produck history` opens. It then finds the workflows in those
  sessions and saves them, which uses credits. `~/.produck/bin/produck history-import off` stops it.
- It talks to `https://agentic.tryproduck.com`: on first use the local service opens a
  page there in your browser, where you approve this computer, and it sends masked workflow
  data there once this computer is linked to your account. The tools of the apps you connect
  to Produck run through it. The local service also downloads a masking model on its first
  start.
- After a one-time notice at the first session start, the local service sends anonymous
  telemetry to PostHog under a random id, with no IP address and no person profile: its log
  lines, the model, cost and duration of each workflow rewrite, the versions and outcome of each
  plugin update, one label per save-dialog answer with the judge's score, and per task of a
  running session (never a past session read from history) one trace with each tool call's name,
  outcome and duration and the task's prompts.
  Text is masked on this computer first. Text that still holds a credential, and the trace,
  label and text of a task flagged sensitive, are never sent; no tool argument or tool response
  is ever sent. Any one of these turns it off, and it runs only while none does:
  - Telemetry and AI event text in the Settings of your Produck dashboard, for every computer
    linked to your account, within 5 minutes. It also removes the prompt, answer and error text
    from the AI events of the hosted model calls Produck makes for your account, which keep only
    the model, tokens, latency and whether the call failed. Produck still records product usage
    events of its website and dashboard.
  - `PRODUCK_TELEMETRY=0` or `DO_NOT_TRACK=1` in the environment of `produck daemon`.
    It applies when `produck daemon` next runs, which may be only at the next plugin
    update; the Settings switch applies within 5 minutes. This computer keeps the choice when
    the service starts again, even with `PRODUCK_TELEMETRY=1`; to undo it, remove
    `telemetry.enabled` from `~/.produck/config.json`.
  - The deployment your computer is linked to.

## One directory only

With Node 18 or newer, this installs the plugin and asks whether to capture every folder or only
the current one:

```sh
npx github:tryproduck/produck-plugin
```

To choose the current directory without the installer, run this from it before installing the plugin:

```sh
mkdir -p -m 700 ~/.produck && pwd > ~/.produck/capture-directory
```

On Windows, use PowerShell and not Git Bash:

```powershell
New-Item -ItemType Directory -Force $HOME\.produck | Out-Null
Set-Content -Encoding utf8 $HOME\.produck\capture-directory (Get-Location).Path
```

An older Produck plugin does not know this choice. If you already have the plugin, run the installer
above, which also updates it, or update it yourself and start a new session:

```sh
claude plugin marketplace update produck
claude plugin update produck@produck --scope user
```

Once installed, `~/.produck/bin/produck scope <directory>` changes it and
`produck scope off` removes it. It covers subfolders and every coding agent Produck captures:
hook events and prompts from elsewhere are dropped unstored, and history is replayed only from
sessions that started inside. The `produck` MCP tools stay available wherever your agent loads
them.

Installing with `--scope local` from a directory also keeps Claude Code from loading this plugin
elsewhere:

```sh
claude plugin install produck --marketplace tryproduck/produck-plugin --scope local
```

In a git repository the plugin then loads anywhere inside the repository; outside one, only in
sessions started in that exact directory. To remove it, first run
`claude plugin uninstall produck@produck --scope local` there.

## Parts

- `.mcp.json`: one MCP server, `produck`, which runs on this computer.
- `hooks/hooks.json`: a session-start hook, six capture hooks and two display hooks
  (`SubagentStart`, `PostToolBatch`) that forward to the local service. The display hooks
  are answered with a Produck line and never stored.
- `skills/`: `save-workflow` and `find-workflow`.

Remove everything with `~/.produck/bin/produck uninstall --purge`, then uninstall the plugin.
