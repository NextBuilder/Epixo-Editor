#!/bin/bash
# Compiles examples for a real board with its own compiler. A warning about the library counts as a failure.
#   boards.sh rp2040:rp2040:rpipico Hello ChargingStation
# Needs arduino-cli with the board's core. Without names, every example that fits the board is compiled.
set -u
here=$(cd "$(dirname "$0")" && pwd); lib=$(dirname "$(dirname "$here")"); board=$1; shift
OUT=${OUT:-/tmp/epixo-boards}/$(echo "$board" | tr ':=,/' '____'); mkdir -p "$OUT/libraries"; ln -sfn "$lib" "$OUT/libraries/Epixo"
if [ $# = 0 ]; then
  case $board in
    arduino:avr:*) set -- SmallOled ;;
    *BLUEPILL*) set -- Hello SmallOled PaperPanel ;;
    esp32:*) set -- $(cd "$lib/examples" && ls -d [A-Z]*/ | tr -d / | grep -v OtherLibraries) ;;
    *) set -- $(cd "$lib/examples" && ls -d [A-Z]*/ | tr -d / | grep -vE 'OtherLibraries|WatchFace') ;;
  esac
fi
failed=0
for name in "$@"; do
  log=$OUT/$(basename "$name").log
  if arduino-cli compile -b "$board" --warnings more --libraries "$OUT/libraries" --build-path "$OUT/build" "$lib/examples/$name" > "$log" 2>&1 && ! grep -E "Epixo/.*warning:" "$log"; then echo "ok $name: $(grep -oE '(Sketch uses|Global variables use) [0-9]+ bytes' "$log" | grep -oE '[0-9]+' | paste -sd/ | sed 's|/| bytes of program, |') of memory"
  else echo "FAIL $name"; grep -E "error|warning:|undefined reference|overflow|will not fit" "$log" | head -20; tail -5 "$log"; failed=1; fi
done
exit $failed
