// QR codes, and backdrops that give a screen depth.
#pragma once
#include "basic.h"

namespace epx {

// A code to scan, for links, Wi-Fi and pairing. Holds up to about 210 letters.
class QrCode : public Widget {
 public:
  QrCode(Group& in, int x, int y, int size, const char* text = "") : Widget(in, x, y, size, size) { set(text); }
  // False when the text is too long.
  bool set(const char* text);
  // A phone joins the network when it reads this code.
  bool wifi(const char* name, const char* password);
  void draw(Canvas& c) override;
  int cells() const { return n_; }
  bool cell(int x, int y) const { int i = y * n_ + x; return b_[i >> 3] >> (i & 7) & 1; }

 private:
#ifdef EPX_SMALL
  static const int TOP = 4;
#else
  static const int TOP = 10;
#endif
  static const int BYTES = ((TOP * 4 + 17) * (TOP * 4 + 17) + 7) / 8;
  void put(int x, int y, bool on) { int i = y * n_ + x; if (on) b_[i >> 3] = uint8_t(b_[i >> 3] | 1 << (i & 7)); else b_[i >> 3] = uint8_t(b_[i >> 3] & ~(1 << (i & 7))); }
  bool fixed(int x, int y) const;
  void frame(int mask, bool low);
  void flip(int mask);
  int32_t cost() const;
  uint8_t b_[BYTES];
  uint8_t n_ = 0, version_ = 0;
};

// Light and texture behind the components of a page.
class Backdrop : public Widget {
 public:
  enum Look : uint8_t { Aurora, Streaks, Sparks, Rays, Grid, Waves };
  Backdrop(Group& in, Look look, Color a, Color b) : Widget(in, 0, 0, in.width(), in.height()), a_(a), b_(b), look_(look) {}
  // How strong it is, from 0 to 255.
  Backdrop& strength(int s) { strong_ = uint8_t(s); dirty(); return *this; }
  // Drifts slowly. This draws the whole box again, so give it to small screens or fast displays.
  Backdrop& drift(uint16_t ms = 12000) { ms_ = ms; return *this; }
  void draw(Canvas& c) override;
  void tick(uint32_t t) override { if (r_.w != parent()->width() || r_.h != parent()->height()) resize(parent()->width(), parent()->height()); if (ms_ && !still && t - last_ >= 40) { last_ = t; at_ = phase(t, ms_); dirty(); } }

 private:
  Color a_, b_;
  uint32_t last_ = 0;
  uint16_t ms_ = 0, at_ = 0;
  Look look_;
  uint8_t strong_ = 150;
};

}  // namespace epx
