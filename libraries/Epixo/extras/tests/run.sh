#!/bin/bash
# Tests the library on a computer, without any hardware. Needs only g++.
#   run.sh              everything
#   run.sh components   every component, drawn in parts and as a whole
#   run.sh pictures     pictures in every format, compared with the originals (needs Node)
#   run.sh docs         every piece of code in the guides (needs Node)
#   run.sh displays     every display, touch and input driver, in all directions
#   run.sh examples     every example, with a picture of each in $OUT
set -u
here=$(cd "$(dirname "$0")" && pwd); lib=$(dirname "$(dirname "$here")"); OUT=${OUT:-/tmp/epixo-tests}; mkdir -p "$OUT/o"
flags="-std=gnu++17 -O1 -g1 -fsanitize=address,undefined -fno-sanitize-recover=undefined -Wall -Wextra -Werror -DARDUINO=10819 -DESP_PLATFORM -DESP32 -I$here/board -I$lib/src -I$here"
export ASAN_OPTIONS=detect_leaks=0
failed=0
newest=$(ls -t "$lib"/src/*.h "$lib"/src/epixo/*.h "$lib"/src/epixo/parts/*.h "$here"/board/*.h | head -1)
for f in "$lib"/src/epixo/*.cpp "$lib"/src/epixo/parts/*.cpp "$lib"/src/epixo/inputs/*.cpp; do
  o="$OUT/o/$(basename "$f" .cpp).o"
  if [ ! -e "$o" ] || [ "$f" -nt "$o" ] || [ "$newest" -nt "$o" ]; then echo "g++ $flags -c '$f' -o '$o'"; fi
done | xargs -P "$(nproc)" -I{} bash -c "{}" || exit 1

# The components run without Arduino, the way they do in the editor.
test_components() {
  local plain="-std=gnu++17 -O1 -g1 -fsanitize=address,undefined -fno-sanitize-recover=undefined -Wall -Wextra -Werror -I$lib/src"
  mkdir -p "$OUT/c"
  for f in "$lib"/src/epixo/*.cpp "$lib"/src/epixo/parts/*.cpp "$here/components.cpp"; do echo "g++ $plain -c '$f' -o '$OUT/c/$(basename "$f" .cpp).o'"; done | xargs -P "$(nproc)" -I{} bash -c "{}" || return 1
  g++ $plain "$OUT"/c/*.o -o "$OUT/components" && "$OUT/components"
}
test_pictures() {
  mkdir -p "$OUT/p" && node "$here/pictures.js" "$lib/extras/tools/epixo.js" > "$OUT/p/pictures.h" || return 1
  g++ -std=gnu++17 -O1 -g1 -fsanitize=address,undefined -Wall -Wextra -Werror -I"$lib/src" -I"$here" -I"$OUT/p" "$here/pictures.cpp" "$lib"/src/epixo/{base,canvas,icon,image,motion,pen,screen,text}.cpp -o "$OUT/pictures" && "$OUT/pictures"
}
one_piece() {
  for way in a b c; do g++ $flags -Wno-unused -w -fsyntax-only "$1$way.cpp" 2> "$1$way.log" && return; done
  echo "FAIL $(grep -m1 '^#line' "$1a.cpp")"; head -3 "$1"[abc].log; return 1
}
test_docs() {
  rm -rf "$OUT/d"; mkdir -p "$OUT/d"
  local n; n=$(node "$here/docs.js" "$lib" "$OUT/d") && g++ $flags -w "$OUT/d/top.h" -o "$OUT/d/top.h.gch" || return 1
  export -f one_piece; export flags
  seq "$n" | xargs -P "$(nproc)" -I{} bash -c "one_piece '$OUT/d/piece{}'" && echo "All $n pieces of code in the guides compile"
}
test_displays() {
  g++ $flags "$here/displays.cpp" "$OUT"/o/*.o -o "$OUT/displays" || return 1
  pids=()
  for part in tft oled paper input; do "$OUT/displays" $part & pids+=($!); done
  for p in "${pids[@]}"; do wait "$p" || return 1; done
}
one_example() {
  local name=$1 device=$2 ms=$3
  g++ $flags -Wno-unused "-DSKETCH=\"$lib/examples/$name/$name.ino\"" "$device" "$here/examples.cpp" "$OUT"/o/*.o -o "$OUT/$name" && "$OUT/$name" "$OUT/$name.ppm" "$ms" > "$OUT/$name.log" 2>&1 && echo "ok $name" || { echo "FAIL $name"; tail -5 "$OUT/$name.log"; return 1; }
}
test_examples() {
  export -f one_example; export flags here lib OUT
  xargs -P "$(nproc)" -L1 bash -c 'one_example "$@"' _ <<'LIST'
Hello -DTFT=240,280,240,320,0,20,0 2400
ChargingStation -DTFT=240,320,240,320,0,0,0 2400
PowerBank -DTFT=172,320,240,320,34,0,0 2400
RoundThermostat -DTFT=240,240,240,240,0,0,0 1500
SmartHome -DTFT=240,320,240,320,0,0,0x40 1500
WeatherStation -DTFT=240,320,240,320,0,0,0 1500
SmallOled -DOLED 1500
PaperPanel -DPAPER=128,296 1000
Drawing -DTFT=240,320,240,320,0,0,0 400
Motion -DTFT=240,240,240,320,0,0,0 1500
Languages -DTFT=240,320,240,320,0,0,0 200
Speed -DTFT=240,320,240,320,0,0,0 100
Pictures -DTFT=240,320,240,320,0,0,0 1500
OwnComponent -DTFT=240,280,240,320,0,20,0 2400
WatchFace -DTFT=466,466,480,480,6,0,0 2500
LIST
}
for t in ${*:-components pictures docs displays examples}; do "test_$t" || failed=1; done
[ $failed = 0 ] && echo "Everything passed" || echo "Something failed"
exit $failed
