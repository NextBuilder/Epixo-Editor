// The few things a driver needs from the board, on Arduino and on ESP-IDF.
#pragma once
#include "../base.h"

#if defined(ARDUINO)
namespace epx {
inline void rest(uint32_t ms) { delay(ms); }
inline void pinOut(int pin, bool level) { if (pin < 0) return; digitalWrite(pin, level ? HIGH : LOW); pinMode(pin, OUTPUT); digitalWrite(pin, level ? HIGH : LOW); }
inline void pinSet(int pin, bool level) { if (pin >= 0) digitalWrite(pin, level ? HIGH : LOW); }
inline void pinIn(int pin, bool pull) { if (pin >= 0) pinMode(pin, pull ? INPUT_PULLUP : INPUT); }
inline bool pinGet(int pin) { return digitalRead(pin); }
}  // namespace epx
#elif defined(ESP_PLATFORM)
#include "driver/gpio.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
namespace epx {
inline void rest(uint32_t ms) { vTaskDelay(pdMS_TO_TICKS(ms) + 1); }
inline void pinOut(int pin, bool level) {
  if (pin < 0) return;
  gpio_reset_pin(gpio_num_t(pin));
  gpio_set_level(gpio_num_t(pin), level);
  gpio_set_direction(gpio_num_t(pin), GPIO_MODE_OUTPUT);
}
inline void pinSet(int pin, bool level) { if (pin >= 0) gpio_set_level(gpio_num_t(pin), level); }
inline void pinIn(int pin, bool pull) {
  if (pin < 0) return;
  gpio_reset_pin(gpio_num_t(pin));
  gpio_set_direction(gpio_num_t(pin), GPIO_MODE_INPUT);
  gpio_set_pull_mode(gpio_num_t(pin), pull ? GPIO_PULLUP_ONLY : GPIO_FLOATING);
}
inline bool pinGet(int pin) { return gpio_get_level(gpio_num_t(pin)); }
}  // namespace epx
#else
#error "This driver needs Arduino or ESP-IDF"
#endif
