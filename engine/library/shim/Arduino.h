// The little of Arduino that the example sketches use, for running them in a web page.
#pragma once
#include <math.h>
#include <stdint.h>
#include <initializer_list>

uint32_t millis();
long random(long top);
inline long random(long from, long to) { return from + random(to - from); }
