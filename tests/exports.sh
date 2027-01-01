#!/usr/bin/env bash
# Checks the exports that verify.sh does not: LVGL XML, ESPHome and MicroPython, for every test project.
# Usage: tests/exports.sh [xml] [esphome] [micropython]   (default: all three, at the same time)
# The first run downloads and builds lv_micropython into vendor/. ESPHome comes from `esphome`, or the path in $ESPHOME.
set -euo pipefail
cd "$(dirname "$0")"
../scripts/fetch-lvgl.sh v9.3.0 v9.4.0
node make_cases.js

renderer() { # version, conf folder, name
  [ -f "native/lib-$1/liblvgl.a" ] || (cd native && ./buildlv.sh "$1" "$2")
  gcc -O1 -w -Werror=implicit-function-declaration -DLV_CONF_INCLUDE_SIMPLE -DLV_LVGL_H_INCLUDE_SIMPLE "-Inative/$2" "-I../vendor/lvgl-$1" -I../runtime \
    native/rt_render.c ../runtime/epixo_rt.c "native/lib-$1/liblvgl.a" -lm -o "native/$3"
}
xml() { renderer v9.4.0 conf94 rt_render94; ./xmlcompare.sh; }
esphome() { ./esphome/run.sh; }
micropython() {
  renderer v9.3.0 conf93 rt_render93
  local M=../vendor/lv_micropython B=user_modules/lv_binding_micropython
  if [ ! -x $M/ports/unix/build-lvgl/micropython ]; then
    [ -d $M ] || git clone --quiet --depth 1 https://github.com/lvgl/lv_micropython $M
    git -C $M submodule --quiet update --init --recursive --depth 1 $B
    # The binding leaves out LVGL's font loader, which other fonts need, and most sizes of Montserrat.
    grep -q binfont_loader $M/$B/lvgl/lvgl_private.h || sed -i 's|#include "src/font/lv_font_fmt_txt_private.h"|#include "src/font/lv_binfont_loader.h"\n&|' $M/$B/lvgl/lvgl_private.h
    sed -i -E 's/(LV_FONT_MONTSERRAT_(1[2-9]|[2-4][0-9])) +0/\1 1/' $M/$B/lv_conf.h
    make -C $M/mpy-cross > /dev/null
    make -C $M/ports/unix VARIANT=lvgl submodules > /dev/null
    make -C $M/ports/unix VARIANT=lvgl -j"${JOBS:-4}" > /dev/null
  fi
  ./pycompare.sh
}

status=0 pids=()
[ $# -gt 0 ] || set -- xml esphome micropython
for check in "$@"; do "$check" & pids+=($!); done
for pid in "${pids[@]}"; do wait "$pid" || status=1; done
exit $status
