#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
for theme in day night; do
  if [[ "${KEEP_SET:-0}" != 1 ]]; then
    blender -b -t 4 --python-exit-code 1 -P study.py -- "$theme"
  fi
  node scene.mjs "$theme"
done
npm test
