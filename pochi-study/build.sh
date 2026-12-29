#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
if [[ "${KEEP_SET:-0}" != 1 ]]; then
  node prepare.mjs
fi
for theme in day night; do
  node scene.mjs "$theme"
done
npm test
