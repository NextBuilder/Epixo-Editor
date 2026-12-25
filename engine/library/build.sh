#!/bin/bash
# Builds the example sketches of the Epixo library for the library page. Needs `pip install ziglang`.
set -e
cd "$(dirname "$0")"
LIB=../../libraries/Epixo OUT=${OUT:-../build/library}; mkdir -p "$OUT"
FLAGS="-target wasm32-wasi -std=c++17 -Os -fno-exceptions -fno-rtti -ffunction-sections -fdata-sections -Ishim -I$LIB/src -I$LIB/examples"
for f in "$LIB"/src/epixo/*.cpp "$LIB"/src/epixo/parts/*.cpp demo.cpp; do echo "$f"; done | xargs -P 4 -I{} bash -c 'python3 -m ziglang c++ '"$FLAGS"' -c "{}" -o "'"$OUT"'/$(basename "{}" .cpp).o"'
python3 -m ziglang c++ -target wasm32-wasi -Os -mexec-model=reactor -Wl,--gc-sections -Wl,--strip-all -o library.wasm "$OUT"/*.o
ls -la library.wasm
