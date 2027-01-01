#!/bin/bash
# The fonts project needs the font loader in the binding: include src/font/lv_binfont_loader.h in lvgl_private.h before building.
M=../vendor/lv_micropython/ports/unix/build-lvgl/micropython
pass=0; fail=0
for d in cases/*/; do
  n=$(basename $d); read W H IDS < $d/meta.txt
  mkdir -p $d/out_py $d/out_v9.3.0
  args=""; i=0; for id in ${IDS//,/ }; do args="$args $id $d/out_v9.3.0/rt_$i.raw"; i=$((i+1)); done
  rt=native/rt_render93; fonts=$(ls $d/fonts/*.c 2> /dev/null)
  if [ -n "$fonts" ]; then
    rt=$d/rt_render_v9.3.0
    gcc -O1 -w -DEPIXO_FONTS -DLV_CONF_INCLUDE_SIMPLE -DLV_LVGL_H_INCLUDE_SIMPLE -Inative/conf93 -I../vendor/lvgl-v9.3.0 -I../runtime native/rt_render.c ../runtime/epixo_rt.c $d/epixo_fonts.c $fonts native/lib-v9.3.0/liblvgl.a -lm -o $rt || { echo "COMPILE FAIL $n fonts"; fail=$((fail+1)); continue; }
  fi
  $rt $W $H $d/script.txt $args
  timeout 120 $M -X heapsize=64M native/py_render.py $W $H $d > $d/py.log 2>&1 || { echo "PY FAIL $n: $(tail -1 $d/py.log)"; fail=$((fail+1)); continue; }
  ok=1; for j in $(seq 0 $((i-1))); do cmp -s $d/out_v9.3.0/rt_$j.raw $d/out_py/$j.raw || { ok=0; echo "PY PIXEL DIFF $n screen $j"; }; done
  if [ $ok = 1 ]; then pass=$((pass+1)); else fail=$((fail+1)); fi
done
echo "micropython: $pass passed, $fail failed"
[ "$fail" = 0 ]
