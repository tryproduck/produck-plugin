# Produck for GitHub Copilot CLI

Produck captures the workflows your coding agent completes and saves the ones that work as
reusable journeys.

## Install

Run this in your terminal, then approve this computer in the browser tab that opens.

```sh
copilot plugin marketplace add tryproduck/produck-plugin
copilot plugin install produck@produck
copilot
```

On Windows, Produck needs Git for Windows and PowerShell 7 or later.

## What this plugin does on your computer

- `runtime/produck-local` downloads the Produck app archive named in `runtime/release.env`,
  checks its SHA-256, installs it under `~/.produck` (or `$PRODUCK_HOME`) and runs a local
  background service that receives this plugin's hook events on `127.0.0.1`.
- `hooks/hooks.json` forwards the session start, each prompt, each tool call and its result, the
  end of each turn and the end of each session to that service.
- `.mcp.json` runs one MCP server, `produck`, on this computer.
- `skills/` holds `save-workflow` and `find-workflow`.
- Rewriting a saved workflow runs `copilot` without a terminal under your own GitHub login.
- The local service checks for a newer Produck release every 6 hours and updates this plugin
  with `copilot plugin marketplace update` and `copilot plugin update`. To turn this off, run
  `~/.produck/bin/produck updates off`.

Remove everything with `~/.produck/bin/produck uninstall --purge`.
