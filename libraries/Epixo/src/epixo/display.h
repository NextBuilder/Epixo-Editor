// What the library needs from a display. Drivers in epixo/displays and bridges to other libraries in epixo/bridges provide it.
#pragma once
#include "base.h"

namespace epx {

class Display {
 public:
  int width() const { return w_; }
  int height() const { return h_; }

  virtual bool begin() = 0;
  // A strip of RGB565 pixels in the chip's own byte order. The driver may change them while it sends them.
  virtual void push(const Rect&, uint16_t*) {}
  // A strip of one-colour pixels. Every byte is a column of eight, with the top pixel in the lowest bit.
  virtual void push(const Rect&, const uint8_t*) {}
  virtual void start() {}   // before the first strip of an update
  virtual void finish() {}  // after the last one
  virtual bool more() { return false; }  // asks for the same strips once more, after finish()
  virtual void brightness(uint8_t) {}
  virtual void sleep(bool) {}
  virtual void rotate(uint8_t) {}  // in quarter turns

  // One bit for each pixel instead of colours.
  bool mono() const { return mono_; }
  // Updates take long and wear the panel, so nothing should animate.
  bool slow() const { return slow_; }
  // Strips start and end on multiples of these.
  uint8_t stepX() const { return stepX_; }
  uint8_t stepY() const { return stepY_; }
  // Where the first step lies before the edge, for panels whose memory is a little larger than the glass.
  uint8_t shiftX() const { return shiftX_; }
  uint8_t shiftY() const { return shiftY_; }
  // Panels without a window take the whole picture, line by line, starting at one edge.
  enum Flow : uint8_t { Anywhere, FromTop, FromRight, FromBottom, FromLeft };
  Flow flow() const { return flow_; }
  // The display holds no picture to add to, so all of it has to be drawn.
  bool lost() const { return lost_; }

 protected:
  Display(int w, int h, bool mono = false) : w_(int16_t(w)), h_(int16_t(h)), mono_(mono), stepY_(mono ? 8 : 1) {}
  int16_t w_, h_;
  bool mono_, slow_ = false, lost_ = false;
  uint8_t stepX_ = 1, stepY_, shiftX_ = 0, shiftY_ = 0;
  Flow flow_ = Anywhere;
};

}  // namespace epx
