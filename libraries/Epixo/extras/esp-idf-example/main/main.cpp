// Epixo without Arduino: an ST7789 display on Espressif's own esp_lcd driver.
// Change the pins to match your wiring.
#include <Epixo.h>
#include <epixo/bridges/EspLcd.h>
#include <epixo/fonts/Inter.h>

#include "driver/gpio.h"
#include "driver/spi_master.h"
#include "esp_lcd_panel_vendor.h"
#include "esp_random.h"
#include "freertos/task.h"

static const int WIDTH = 240, HEIGHT = 280;
static const gpio_num_t CLOCK = GPIO_NUM_18, DATA = GPIO_NUM_23, CS = GPIO_NUM_5, DC = GPIO_NUM_16, RST = GPIO_NUM_17;

static epx::EspLcd display(nullptr, WIDTH, HEIGHT);
static epx::Screen<> screen(display, epx::lightTheme(epx::font::Inter, epx::font::InterSemiBold));
static epx::Page home(screen);
static epx::Label title(home, 20, 28, 200, 24, "Hello");
static epx::Gauge gauge(home, 40, 80, 160);
static epx::Number number(home, 60, 130, 120, 60, "%");

static void openPanel() {
  spi_bus_config_t bus = {};
  bus.mosi_io_num = DATA;
  bus.miso_io_num = -1;
  bus.sclk_io_num = CLOCK;
  bus.quadwp_io_num = bus.quadhd_io_num = -1;
  bus.max_transfer_sz = 32768;
  ESP_ERROR_CHECK(spi_bus_initialize(SPI2_HOST, &bus, SPI_DMA_CH_AUTO));

  esp_lcd_panel_io_spi_config_t spi = {};
  spi.cs_gpio_num = CS;
  spi.dc_gpio_num = DC;
  spi.pclk_hz = 40 * 1000 * 1000;
  spi.lcd_cmd_bits = spi.lcd_param_bits = 8;
  spi.trans_queue_depth = 4;
  esp_lcd_panel_io_handle_t io = nullptr;
  ESP_ERROR_CHECK(esp_lcd_new_panel_io_spi(esp_lcd_spi_bus_handle_t(SPI2_HOST), &spi, &io));

  esp_lcd_panel_dev_config_t dev = {};
  dev.reset_gpio_num = RST;
  dev.rgb_ele_order = LCD_RGB_ELEMENT_ORDER_RGB;
  dev.bits_per_pixel = 16;
  esp_lcd_panel_handle_t panel = nullptr;
  ESP_ERROR_CHECK(esp_lcd_new_panel_st7789(io, &dev, &panel));
  ESP_ERROR_CHECK(esp_lcd_panel_reset(panel));
  ESP_ERROR_CHECK(esp_lcd_panel_init(panel));
  ESP_ERROR_CHECK(esp_lcd_panel_set_gap(panel, 0, 20));
  ESP_ERROR_CHECK(esp_lcd_panel_invert_color(panel, true));
  ESP_ERROR_CHECK(esp_lcd_panel_disp_on_off(panel, true));
  display.use(panel, io);
}

extern "C" void app_main() {
  openPanel();
  screen.begin();
  title.strong().size(20);
  uint32_t next = 0;
  for (;;) {
    if (epx::now() >= next) {
      next = epx::now() + 1500;
      int value = esp_random() % 101;
      gauge.set(value);
      number.set(value);
    }
    screen.update();
    vTaskDelay(1);
  }
}
