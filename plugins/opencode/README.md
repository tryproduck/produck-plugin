# Produck for OpenCode

Produck captures the workflows your coding agent completes and saves the ones that work as
reusable journeys.

## Install

Needs OpenCode 2 or later, and on Windows also Git for Windows.

```sh
opencode plugin add "github:tryproduck/produck-plugin#main::path:plugins/opencode"
```

OpenCode installs this folder from the `main` branch. Once the computer is quiet, the Produck service pins
the plugin to the tag of the release it runs, so OpenCode does not move it on its own. The service
moves the plugin to a newer release only as part of its own update, which `produck updates off`
turns off.

## Parts

- `server.js`: an OpenCode plugin. It registers one MCP server, `produck`, which runs on this
  computer through `runtime/produck-local`, and posts the text of each prompt, each tool call,
  tool result and finished turn to the local Produck service on `127.0.0.1`. A subagent's tool
  calls go out under the session that started it. The plugin adds the service's answer to a
  prompt to the instructions of that turn, and keeps the saved-workflow index it receives at the
  first prompt of a session in the instructions for the rest of that session.
- `tui.js`: the plugin's part in OpenCode's terminal, which shows each line the service
  sends for the person (the Produck banner, a finished Produck tool call, a saved journey) as a
  toast. These lines never go to the model.
- `skills/`: `save-workflow` and `find-workflow`, which the plugin adds to each
  session.
- `runtime/`: the launcher that installs and starts the Produck app, as in the other plugins.
