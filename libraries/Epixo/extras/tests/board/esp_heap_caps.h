#pragma once
#include <stdlib.h>
#define MALLOC_CAP_DMA 8
#define MALLOC_CAP_INTERNAL 2048
inline void* heap_caps_malloc(size_t n, int) { return malloc(n); }
