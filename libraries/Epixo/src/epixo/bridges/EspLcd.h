// Draws on any panel from Espressif's esp_lcd: RGB, MIPI-DSI, 8080, SPI and QSPI, on Arduino and on ESP-IDF.
//   epx::EspLcd display(panel, 800, 480);             RGB and MIPI-DSI panels
//   epx::EspLcd display(panel, 320, 480, io);         SPI, QSPI and 8080 panels, which send in the background
#pragma once
#if !defined(ESP_PLATFORM)
#error "esp_lcd is part of the ESP32 family"
#endif
#include "esp_lcd_panel_io.h"
#include "esp_lcd_panel_ops.h"
#include "freertos/FreeRTOS.h"
#include "freertos/semphr.h"

#include "../display.h"

namespace epx {

class EspLcd : public Display {
 public:
  // 'swapBytes' suits SPI and QSPI panels. Turn it off when the panel swaps them itself.
  EspLcd(esp_lcd_panel_handle_t panel, int w, int h, esp_lcd_panel_io_handle_t io = nullptr, bool swapBytes = true)
      : Display(w, h), panel_(panel), io_(io), swap_(io && swapBytes) { stepX_ = stepY_ = 2; }
  // Later than the constructor, for a panel that is made in setup().
  void use(esp_lcd_panel_handle_t panel, esp_lcd_panel_io_handle_t io = nullptr) { panel_ = panel; io_ = io; }
  bool begin() override {
    if (!panel_) return false;
    if (!io_) return true;
    done_ = xSemaphoreCreateBinary();
    esp_lcd_panel_io_callbacks_t c = {};
    c.on_color_trans_done = sent;
    return done_ && esp_lcd_panel_io_register_event_callbacks(io_, &c, this) == ESP_OK;
  }
  void push(const Rect& r, uint16_t* p) override {
    if (swap_) for (int32_t i = 0, n = int32_t(r.w) * r.h; i < n; i++) p[i] = uint16_t(p[i] >> 8 | p[i] << 8);
    esp_lcd_panel_draw_bitmap(panel_, r.x, r.y, r.right(), r.bottom(), p);
    // The strip is used again right away, so it has to be gone first.
    if (io_) xSemaphoreTake(done_, pdMS_TO_TICKS(500));
  }

 private:
  static bool sent(esp_lcd_panel_io_handle_t, esp_lcd_panel_io_event_data_t*, void* me) {
    BaseType_t woke = pdFALSE;
    xSemaphoreGiveFromISR(static_cast<EspLcd*>(me)->done_, &woke);
    return woke == pdTRUE;
  }
  esp_lcd_panel_handle_t panel_;
  esp_lcd_panel_io_handle_t io_;
  SemaphoreHandle_t done_ = nullptr;
  bool swap_;
};

}  // namespace epx
