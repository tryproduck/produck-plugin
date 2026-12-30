#!/bin/sh
if [ -n "${GROK_HOOK_EVENT:-}" ]; then exit 0; fi
case "${GIT_CONFIG_PARAMETERS:-}" in
  *alias.produck*)
    unset GIT_DIR GIT_PREFIX GIT_CONFIG_PARAMETERS GIT_EXEC_PATH
    ;;
esac
platform() {
  system="$(uname -s | tr '[:upper:]' '[:lower:]')"
  case "$system" in
    mingw* | msys* | cygwin*) printf '%s\n' win32 ;;
    *) printf '%s\n' "$system" ;;
  esac
}
resolve_home() {
  if [ -n "${PRODUCK_HOME:-}" ]; then
    home="$PRODUCK_HOME"
  elif [ -n "${USERPROFILE:-}" ] && [ "${1:-$(platform)}" = win32 ] &&
       profile="$(cygpath -u "$USERPROFILE")"; then
    home="$profile/.produck"
  else
    home="$HOME/.produck"
  fi
}
resolve_home
hook_request() (
  CDPATH= cd "$home" >/dev/null && curl -sS --fail --noproxy '*' -H @hook-headers "$@"
)
[ -r "$home/hook-url" ] || exit 0
plugin_header="x-produck-plugin;"
if { read -r pin < "${0%/*}/../runtime/release.env"; } 2>/dev/null; then
  pin="${pin%"$(printf '\r')"}"
  plugin_header="x-produck-plugin: ${pin#VERSION=}"
fi
hook_request -m 2 -X POST -H 'content-type: application/json' \
  -H "$plugin_header" --data-binary @- "$(cat "$home/hook-url")/hooks/$1/$2" 2>/dev/null || true
