#!/usr/bin/env bash
# Run from this folder, on a little-endian host, after npm ci.
set -eu
cd "$(dirname "$0")"
N=${JOBS:-4}
[[ "$N" =~ ^[1-9][0-9]?$ ]] || exit 1
"${CXX:-g++}" -O3 -std=c++17 -ffast-math -Wall render.cpp -o felt
if [[ "${KEEP_SET:-0}" != 1 ]]; then
  for theme in day night; do
    blender -b -t 4 --python-exit-code 1 -P study.py -- "$theme"
  done
fi
pids=()
for ((i=0;i<N;i++)); do
  node render.mjs "$i" "$N" 2 &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
for theme in day night; do
  node studio.mjs "$theme"
  node encode.cjs "$theme" "pochi-$theme.webp" 50 83
done
npm test
