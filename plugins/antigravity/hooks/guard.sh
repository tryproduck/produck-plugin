#!/bin/sh
[ -z "${PRODUCK_HEADLESS:-}" ] || exit 0
exec sh "$@"
