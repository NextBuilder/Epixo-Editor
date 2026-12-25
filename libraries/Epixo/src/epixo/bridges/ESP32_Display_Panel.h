// Draws through Espressif's ESP32_Display_Panel, which knows many finished boards by name.
//   #include <esp_display_panel.hpp>
//   #include <epixo/bridges/ESP32_Display_Panel.h>
//   esp_panel::board::Board board;
//   epx::OnDisplayPanel<esp_panel::board::Board> display(board, 800, 480);
//   In setup(): board.init(); board.begin(); screen.begin();
// Include the other library first. Its touch works too: epx::DisplayPanelTouch<esp_panel::board::Board> touch(board);
#pragma once
#include "../screen.h"

namespace epx {

template <class Board> class OnDisplayPanel : public Display {
 public:
  OnDisplayPanel(Board& board, int w, int h) : Display(w, h), board_(board), wide_(int16_t(w)), tall_(int16_t(h)) { stepX_ = stepY_ = 4; }
  bool begin() override {
    if (!board_.getLCD()) return false;
    int type = board_.getLCD()->getBus()->getBasicAttributes().type;
    swap_ = type == ESP_PANEL_BUS_TYPE_SPI || type == ESP_PANEL_BUS_TYPE_QSPI;
    return true;
  }
  void push(const Rect& r, uint16_t* p) override {
    if (swap_) for (int32_t i = 0, n = int32_t(r.w) * r.h; i < n; i++) p[i] = uint16_t(p[i] >> 8 | p[i] << 8);
    board_.getLCD()->drawBitmap(r.x, r.y, r.w, r.h, reinterpret_cast<const uint8_t*>(p), 500);
  }
  void brightness(uint8_t level) override { if (board_.getBacklight()) board_.getBacklight()->setBrightness(level * 100 / 255); }
  void sleep(bool on) override { if (board_.getBacklight()) { if (on) board_.getBacklight()->off(); else board_.getBacklight()->on(); } }
  // Displays that keep their own picture turn it themselves. RGB and MIPI-DSI panels cannot.
  void rotate(uint8_t quarters) override {
    if (!swap_) return;
    bool side = quarters & 1;
    board_.getLCD()->swapXY(side);
    board_.getLCD()->mirrorX(quarters == 1 || quarters == 2);
    board_.getLCD()->mirrorY(quarters == 2 || quarters == 3);
    w_ = side ? tall_ : wide_;
    h_ = side ? wide_ : tall_;
  }

 private:
  Board& board_;
  int16_t wide_, tall_;
  bool swap_ = false;
};

template <class Board> class DisplayPanelTouch : public TouchInput {
 public:
  explicit DisplayPanelTouch(Board& board) : board_(board) {}
  bool read(int& x, int& y) override {
    if (!board_.getTouch()) return false;
    esp_panel::drivers::TouchPoint p;
    if (board_.getTouch()->readPoints(&p, 1, 0) < 1) return false;
    x = p.x; y = p.y;
    return true;
  }

 private:
  Board& board_;
};

}  // namespace epx
