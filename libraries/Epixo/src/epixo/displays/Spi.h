// The SPI object of the board, which the Raspberry Pi Pico names differently.
#pragma once
#include <SPI.h>

namespace epx {

#if defined(ARDUINO_ARCH_RP2040) && !defined(ARDUINO_ARCH_MBED)
typedef SPIClassRP2040 Spi;
#else
typedef SPIClass Spi;
#endif

}  // namespace epx
