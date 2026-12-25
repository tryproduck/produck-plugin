#!/bin/sh
home="${PRODUCK_HOME:-$HOME/.produck}"
if [ -n "${GROK_HOOK_EVENT:-}" ]; then exit 0; fi
[ -r "$home/hook-url" ] || exit 0
plugin_header="x-produck-plugin;"
if { read -r pin < "${0%/*}/../runtime/release.env"; } 2>/dev/null; then
  plugin_header="x-produck-plugin: ${pin#VERSION=}"
fi
curl -sS --fail -m 2 -X POST -H @"$home/hook-headers" -H 'content-type: application/json' \
  -H "$plugin_header" --data-binary @- "$(cat "$home/hook-url")/hooks/$1/$2" 2>/dev/null || true
