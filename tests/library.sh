#!/bin/bash
# Exports the test projects to the Epixo library, compiles them and compares them with LVGL.
# Needs the pictures of tests/verify.sh v9.2.2. Usage: tests/library.sh [case ...]
cd "$(dirname "$0")" || exit 1
lib=$PWD/../libraries/Epixo; export OUT=${OUT:-/tmp/epixo-library}; rm -rf "$OUT/s"; mkdir -p "$OUT/o" "$OUT/s"
node library_cases.js "$OUT/s" "$@" || exit 1
export flags="-std=gnu++17 -O1 -Wall -Wextra -Werror -I$lib/src -I$lib/extras/tests -I$OUT/o"
{ echo '#include "host.h"'; for f in "$lib"/src/epixo/fonts/*.h "$lib"/src/epixo/icons/*.h; do echo "#include \"$f\""; done; } > "$OUT/o/all.h"
{ echo "g++ $flags -w -x c++-header '$OUT/o/all.h' -o '$OUT/o/all.h.gch'"; for f in "$lib"/src/epixo/*.cpp "$lib"/src/epixo/parts/*.cpp; do echo "g++ $flags -c '$f' -o '$OUT/o/$(basename "$f" .cpp).o'"; done; } | xargs -P "$(nproc)" -I{} bash -c "{}" || exit 1
one() { d=$OUT/s/$1; g++ $flags -include all.h "$d/main.cpp" "$OUT"/o/*.o -o "$d/run" 2> "$d/log" && "$d/run" "$d" >> "$d/log" 2>&1 || { echo "FAIL $1: $(grep -m2 -E 'error|bad' "$d/log")"; return 1; }; }
export -f one
ls "$OUT/s" | xargs -P "$(nproc)" -I{} bash -c "one {}"; status=$?
python3 library_compare.py "$OUT/s" cases || status=1
exit $status
