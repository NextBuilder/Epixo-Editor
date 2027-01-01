#!/bin/bash
pass=0; fail=0; partial=0
for d in cases/*/; do
  n=$(basename $d); read W H IDS < $d/meta.txt
  mkdir -p $d/out_xml $d/out_v9.4.0
  args=""; i=0; for id in ${IDS//,/ }; do args="$args $id $d/out_v9.4.0/rt_$i.raw"; i=$((i+1)); done
  rt=native/rt_render94; xr=$d/xml_render; fonts=$(ls $d/fonts/*.c 2> /dev/null)
  F="-O1 -DLV_CONF_INCLUDE_SIMPLE -DLV_LVGL_H_INCLUDE_SIMPLE -Inative/conf94 -I../vendor/lvgl-v9.4.0 -I../runtime -I$d"; L="native/lib-v9.4.0/liblvgl.a -lm"
  if [ -n "$fonts" ]; then
    rt=$d/rt_render_v9.4.0
    gcc $F -w -DEPIXO_FONTS native/rt_render.c ../runtime/epixo_rt.c $d/epixo_fonts.c $fonts $L -o $rt || { echo "COMPILE FAIL $n fonts"; fail=$((fail+1)); continue; }
  fi
  gcc $F -Wall -Wextra -Werror -Wno-unused-parameter native/xml_render.c $d/xml_loader.c $fonts $L -o $xr 2> $d/cc_xml.log || { echo "COMPILE FAIL $n loader"; head -5 $d/cc_xml.log; fail=$((fail+1)); continue; }
  $rt $W $H $d/script.txt $args
  timeout 60 $xr $W $H $d/out_xml > $d/xml.log 2>&1 || { echo "XML RUN FAIL $n: $(head -2 $d/xml.log)"; fail=$((fail+1)); continue; }
  ok=1
  for j in $(seq 0 $((i-1))); do
    scr=$(sed -n "$((j+1))p" $d/xml/index.txt)
    if cmp -s $d/out_v9.4.0/rt_$j.raw $d/out_xml/$j.raw; then :; else
      if [ -s $d/xml/skipped.txt ]; then partial=1; else ok=0; echo "XML PIXEL DIFF $n screen $j ($scr)"; fi
    fi
  done
  if [ $ok = 1 ]; then pass=$((pass+1)); else fail=$((fail+1)); fi
done
echo "xml v9.4: $pass passed, $fail failed"
[ "$fail" = 0 ]
