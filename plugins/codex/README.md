# Produck

Produck captures the workflows your coding agent completes and saves the ones that work as
reusable journeys. The plugin starts Produck's MCP server (`produck`) for the save dialog,
the link tool and the workflow tools.

## Updates

A local background service checks for a newer Produck release every 6 hours, downloads and
verifies the app, and restarts itself when Produck is quiet. A release that changes no file of
this plugin except its version and app pin leaves the plugin as it is, so newer app builds run
without a new hook review. Codex asks for a review again when the plugin changes.

To turn updates off, run `~/.produck/bin/produck updates off`.

- The local service does not read your earlier coding agent sessions unless you allow it. Choose
  On for "Import prior sessions" in the dashboard's setup card before you link this computer, or
  press "Import last 30 days" later on the page `~/.produck/bin/produck history` opens. It then finds the workflows in those
  sessions and saves them, which uses credits. `~/.produck/bin/produck history-import off` stops it.
