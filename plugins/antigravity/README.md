# Produck for Antigravity

Produck captures the workflows your coding agent completes and saves the ones that work as
reusable journeys.

## Requirements

Produck needs Git to run the MCP server and hooks; on Windows, Git for Windows.

## What this plugin does on your computer

- On first use, `runtime/produck-local` downloads the Produck app archive pinned in
  `runtime/release.env`, checks its SHA-256 and installs it under `~/.produck/app/<version>`
  (or `$PRODUCK_HOME`). It runs a local background service for the current user that receives
  this plugin's hook events on `127.0.0.1` and keeps them in `~/.produck`.
- Antigravity has no plugin update command, so this plugin does not update itself. Install it
  again to update it.

## Parts

- `plugin.json`, `hooks.json`, `mcp.json`: an Agent Plugins 1.1.0 package.
- `hooks.json`: a session-start hook and four capture hooks (`UserPromptSubmit`,
  `PreToolUse`, `PostToolUse`, `Stop`) that forward to the local service.
- `mcp.json`: one MCP server, `produck`, which runs on this computer;
  `com.google.antigravity/mcp_config.json` gives its tool calls 660 seconds.
- `skills/`: `save-workflow` and `find-workflow`.

Remove everything with `~/.produck/bin/produck uninstall --purge`.
