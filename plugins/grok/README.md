# Produck for Grok Build

Produck captures the workflows your coding agent completes and saves the ones that work as
reusable journeys.

## Install

Produck needs Git to run the MCP server and hooks; on Windows, Git for Windows.

Run this in your terminal, then approve this computer in the browser tab that opens.

```sh
grok plugin marketplace add tryproduck/produck-plugin
grok plugin install produck@produck-plugin --trust
grok
```

## What this plugin does on your computer

- `runtime/produck-local` downloads the Produck app archive named in `runtime/release.env`,
  checks its SHA-256, installs it under `~/.produck` (or `$PRODUCK_HOME`) and runs a local
  background service that receives this plugin's hook events on `127.0.0.1`.
- `hooks/hooks.json` forwards the session start, each prompt, each tool call and its result and
  the end of each turn to that service.
- `.mcp.json` runs one MCP server, `produck`, on this computer.
- `skills/` holds `save-workflow` and `find-workflow`.
- The local service links `~/.grok/rules/produck-workflows.md` (or `$GROK_HOME/rules/`) to
  its index of your saved workflows, `~/.produck/execution_memory.md`, so every Grok session
  reads it as a rule. Grok loads that rule even while this plugin is disabled.
  `~/.produck/bin/produck uninstall` removes it.
- Rewriting a saved workflow runs `grok -p` under your own Grok login, in a temporary Grok
  home that holds only a link to your sign-in.
- The local service checks for a newer Produck release every 6 hours and updates this plugin
  with `grok plugin marketplace update` and `grok plugin update produck`. To turn this off,
  run `~/.produck/bin/produck updates off`.

Remove everything with `~/.produck/bin/produck uninstall --purge`.
