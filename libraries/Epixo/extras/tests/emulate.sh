#!/bin/bash
# Compares drawing on this computer with an emulated ATmega2560 (8-bit) and Cortex-M3 (32-bit).
# Needs g++, avr-gcc, avr-libc, simavr, arm-none-eabi-gcc, libstdc++-arm-none-eabi-newlib and qemu-system-arm.
set -u
here=$(cd "$(dirname "$0")" && pwd); lib=$(dirname "$(dirname "$here")"); OUT=${OUT:-/tmp/epixo-tests}/emulate; mkdir -p "$OUT"
src=$(find "$lib/src/epixo" -name '*.cpp' ! -name Knob.cpp)
small="-DEPX_SMALL -DEPX_CELLS=96 -DEPX_BAND_PIXELS=128"
cat > "$OUT/host.cpp" <<'C'
#include <stdio.h>
void parity();
void say(const char* s) { fputs(s, stdout); }
int main() { parity(); }
C
cat > "$OUT/avr.cpp" <<'C'
#include <avr/interrupt.h>
#include <avr/io.h>
#include <avr/sleep.h>
#include <stdlib.h>
void parity();
void say(const char* s) { while (*s) { while (!(UCSR0A & 1 << UDRE0)) {} UDR0 = *s++; } }
void* operator new(size_t n) { return malloc(n); }
void operator delete(void* p) { free(p); }
void operator delete(void* p, size_t) { free(p); }
extern "C" void __cxa_pure_virtual() { abort(); }
int main() { UCSR0B = 1 << TXEN0; parity(); say("end\n"); while (!(UCSR0A & 1 << TXC0)) {} cli(); sleep_enable(); sleep_cpu(); }
C
cat > "$OUT/arm.cpp" <<'C'
#include <stdint.h>
void parity();
static void call(int op, const void* a) { register int r0 asm("r0") = op; register const void* r1 asm("r1") = a; asm volatile("bkpt 0xAB" : "+r"(r0) : "r"(r1) : "memory"); }
void say(const char* s) { call(4, s); }
extern "C" { extern uint32_t _bss, _ebss, _stack; extern void (*__init_array_start[])(); extern void (*__init_array_end[])(); void _exit(int) { for (;;) {} } void* __dso_handle; int _write(int, char*, int n) { return n; } int _read(int, char*, int) { return 0; } int _close(int) { return -1; } int _lseek(int, int, int) { return 0; } int _fstat(int, void*) { return 0; } int _isatty(int) { return 1; } int _kill(int, int) { return 0; } int _getpid() { return 1; } char heap[65536]; int used; void* _sbrk(int n) { void* p = heap + used; used += n; return p; } }
extern "C" void start() { for (uint32_t* p = &_bss; p < &_ebss; p++) *p = 0; for (void (**f)() = __init_array_start; f < __init_array_end; f++) (*f)(); parity(); call(0x18, reinterpret_cast<void*>(0x20026)); }
__attribute__((section(".vectors"), used)) void (*const vectors[2])() = {reinterpret_cast<void (*)()>(&_stack), start};
C
cat > "$OUT/arm.ld" <<'C'
MEMORY { ROM (rx) : ORIGIN = 0, LENGTH = 4M  RAM (rw) : ORIGIN = 0x20000000, LENGTH = 4M }
ENTRY(start)
SECTIONS {
  .text : { KEEP(*(.vectors)) *(.text*) *(.rodata*) . = ALIGN(4); __init_array_start = .; KEEP(*(SORT(.init_array.*))) KEEP(*(.init_array)) __init_array_end = .; } > ROM
  .ARM.exidx : { *(.ARM.exidx*) *(.ARM.extab*) } > ROM
  .data : { *(.data*) } > RAM
  .bss : { _bss = .; *(.bss*) *(COMMON) . = ALIGN(4); _ebss = .; } > RAM
  _stack = ORIGIN(RAM) + LENGTH(RAM);
}
C
build() { local tag=$1 cc=$2 link=$3; mkdir -p "$OUT/$tag"
  for f in $src "$here/parity.cpp" "$OUT/${tag%%_*}.cpp"; do echo "$cc -I$lib/src -c $f -o $OUT/$tag/$(basename "$f" .cpp).o"; done | xargs -P 2 -I{} sh -c "{}" && $cc "$OUT/$tag"/*.o $link -o "$OUT/$tag.elf"; }
common="-std=gnu++14 -Os -ffunction-sections -fdata-sections -fno-exceptions -fno-rtti -fno-threadsafe-statics -Wl,--gc-sections"
arm="arm-none-eabi-g++ -mcpu=cortex-m3 -mthumb $common"
armlink="-nostartfiles -T$OUT/arm.ld -Wl,--no-warn-rwx-segments"
{ build host_small "g++ $common $small" "" && "$OUT/host_small.elf" > "$OUT/host_small.txt"; } &
{ build host_full "g++ $common" "" && "$OUT/host_full.elf" > "$OUT/host_full.txt"; } &
{ build arm_small "$arm $small" "$armlink" && timeout 100 qemu-system-arm -M mps2-an385 -display none -semihosting-config enable=on,target=native -kernel "$OUT/arm_small.elf" > "$OUT/arm_small.txt" 2>&1; } &
wait
{ build arm_full "$arm" "$armlink" && timeout 100 qemu-system-arm -M mps2-an385 -display none -semihosting-config enable=on,target=native -kernel "$OUT/arm_full.elf" > "$OUT/arm_full.txt" 2>&1; } &
avr="avr-g++ -mmcu=atmega2560 -DF_CPU=16000000L $common $small"
{ build avr_small "$avr" "-Wl,-u,vfprintf" && rm "$OUT/avr_small/parity.o" && for part in 0 1 2 3; do {
    $avr -DFROM=$part -DONE_IN=4 -I"$lib/src" "$here/parity.cpp" "$OUT"/avr_small/*.o -o "$OUT/avr_$part.elf" && timeout "${AVR_SECONDS:-300}" simavr -m atmega2560 -f 16000000 "$OUT/avr_$part.elf" 2>&1 | sed 's/\x1b\[[0-9;]*m//g; s/\.*$//' | grep -E '^[a-z]+ [0-9a-f]{8}$' > "$OUT/avr_$part.txt"; } & done; wait
  paste -d '\n' "$OUT"/avr_[0-3].txt | grep . > "$OUT/avr_small.txt"; } &
wait
failed=0
for pair in "arm_small host_small" "arm_full host_full" "avr_small host_small"; do set -- $pair
  n=$(wc -l < "$OUT/$2.txt")
  if [ "$n" -gt 20 ] && diff "$OUT/$1.txt" "$OUT/$2.txt" > "$OUT/$1.diff"; then echo "$1: all $n scenes are the same"; else echo "$1 differs"; head -40 "$OUT/$1.diff"; failed=1; fi
done
exit $failed
