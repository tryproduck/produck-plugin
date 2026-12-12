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
- It talks to `https://agentic.tryproduck.com`: on first use the local service opens a
  page there in your browser, where you approve this computer, and it sends masked workflow
  data there once this computer is linked to your account. The tools of the apps you connect
  to Produck run through it. The local service also downloads a masking model on its first
  start.

## Parts

- `.mcp.json`: one MCP server, `produck`, which runs on this computer.
- `hooks/hooks.json`: a session-start hook, six capture hooks and two display hooks
  (`SubagentStart`, `PostToolBatch`) that forward to the local service. The display hooks
  are answered with a Produck line and never stored.
- `skills/`: `save-workflow` and `find-workflow`.

Remove everything with `~/.produck/bin/produck uninstall --purge`, then uninstall the plugin.
