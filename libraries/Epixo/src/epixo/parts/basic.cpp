#include "basic.h"

#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>

namespace epx {

bool Words::set(const char* s) {
  if (!s) s = "";
  if (!strcmp(s, p_)) return false;
  size_t n = strlen(s) + 1;
  char* to = in_;
  if (n > sizeof in_) {
    to = static_cast<char*>(malloc(n));
    if (!to) return false;
  }
  memmove(to, s, n);
  drop();
  if (to != in_) own_ = to;
  p_ = to;
  return true;
}
void Words::drop() { free(own_); own_ = nullptr; }

char* write(char* to, Fix v, int decimals) {
  int32_t k = 1;
  for (int i = 0; i < decimals; i++) k *= 10;
  int64_t n = (int64_t(v.v) * k + (v.v < 0 ? -128 : 128)) / 256;
  if (n < 0) { *to++ = '-'; n = -n; }
  uint32_t whole = uint32_t(n / k), part = uint32_t(n % k);
  char b[12];
  int i = 0;
  do { b[i++] = char('0' + whole % 10); whole /= 10; } while (whole);
  while (i) *to++ = b[--i];
  if (decimals) { *to++ = '.'; for (k /= 10; k; k /= 10) *to++ = char('0' + part / uint32_t(k) % 10); }
  *to = 0;
  return to;
}

/* ---- text ---- */

TextStyle Label::style() const {
  const Theme& t = theme();
  TextStyle s(font_ ? *font_ : strong_ ? *t.strong : *t.text, size_.v ? size_ : Fix(t.size), own_ ? paint_ : Paint(soft_ ? t.soft : t.ink), align_);
  if (wrap_) s.wrap(r_.w, lines_);
  s.gap = gap_;
  s.slant = lean_;
  return s;
}
void Label::print(const char* format, ...) {
  char b[96];
  va_list a;
  va_start(a, format);
  vsnprintf(b, sizeof b, format, a);
  va_end(a);
  set(b);
}
void Label::draw(Canvas& c) {
  TextStyle s = style();
  if (wrap_) {
    // Text that is taller than its place starts at the top and is cut off below.
    int all = Canvas::measure(text_, s).h.ceil();
    if (all > r_.h) c.clip(Rect(0, 0, r_.w, r_.h));
    c.text(text_, Rect(0, 0, r_.w, most<int>(all, r_.h)), s);
    return;
  }
  if (glide_ && shift_) {
    c.clip(Rect(0, -2, r_.w, r_.h + 4));
    int all = Canvas::measure(text_, s).w.ceil() + 32;
    s.align = Align::Left;
    c.text(text_, Rect(-shift_, 0, r_.w, r_.h), s);
    c.text(text_, Rect(all - shift_, 0, r_.w, r_.h), s);
    return;
  }
  // One line that is too long ends in "…".
  s.wrap(r_.w, 1);
  c.text(text_, Rect(0, 0, r_.w, r_.h), s);
}
void Label::tick(uint32_t t) {
  if (!glide_ || still) return;
  int w = Canvas::measure(text_, style()).w.ceil(), all = w + 32;
  if (w <= r_.w) { if (shift_) { shift_ = 0; dirty(); } return; }
  // Rests for a second and a half at the start of every round.
  int32_t ms = int32_t(t % uint32_t(all * 28L + 1500)) - 1500;
  int16_t s = int16_t(ms <= 0 ? 0 : ms / 28);
  if (s != shift_) { shift_ = s; dirty(); }
}

/* ---- numbers ---- */

void Number::draw(Canvas& c) {
  const Theme& t = theme();
  char b[24];
  if (!known_) { strncpy(b, empty_, sizeof b - 1); b[sizeof b - 1] = 0; }
  else if (time_) {
    uint32_t s = uint32_t(most(0, value_.get().nearest()));
    if (time_ == 2) snprintf(b, sizeof b, "%lu:%02lu:%02lu", (unsigned long)(s / 3600), (unsigned long)(s / 60 % 60), (unsigned long)(s % 60));
    else snprintf(b, sizeof b, "%02lu:%02lu", (unsigned long)(s / 60), (unsigned long)(s % 60));
  } else write(b, value_, decimals_);
  Fix big = size_.v ? size_ : Fix(r_.h), small = small_.v ? small_ : big * Fix(0.42);
  TextStyle s(font_ ? *font_ : *t.digits, big, own_ ? paint_ : Paint(t.ink)), u(*t.text, small, Paint(ownUnit_ ? unitPaint_ : t.soft));
  s.slant = lean_;
  bool high = uint8_t(unit_[0]) == 0xC2 && uint8_t(unit_[1]) == 0xB0;  // a degree sign belongs at the top
  Fix w = Canvas::measure(b, s).w, gap = *unit_ ? big * Fix(high ? 0.03 : 0.08) : Fix(0), all = w + (*unit_ ? gap + Canvas::measure(unit_, u).w : Fix(0));
  // Dot fonts grow and shrink in whole steps.
  while (t.mono && all > Fix(r_.w) && big > Fix(6)) { big = big - Fix(1); s.size = big; w = Canvas::measure(b, s).w; all = w + (*unit_ ? gap + Canvas::measure(unit_, u).w : Fix(0)); }
  if (all > Fix(r_.w) && !t.mono) {
    // More digits than the box has room for make the number smaller.
    Fix k = Fix(r_.w) / all;
    big = big * k; s.size = big; u.size = u.size * k; gap = gap * k; w = w * k; all = r_.w;
  }
  Fix x = align_ == Align::Left ? Fix(0) : align_ == Align::Center ? Fix::raw((r_.w * 256L - all.v) / 2) : Fix(r_.w) - all;
  // Digits stand on a line that puts them in the middle of the box.
  auto cap = [](const TextStyle& f) { return Fix::raw(int32_t(int64_t(rom16(f.font->data + 10)) * f.size.v / rom16(f.font->data + 2))); };
  Fix tall = cap(s), y = Fix((Fix(r_.h) + tall).nearest() / 2);
  c.text(b, x, y, s);
  if (*unit_) c.text(unit_, x + w + gap, high ? y - tall + cap(u) : y, u);
}

/* ---- icons and pictures ---- */

void IconView::draw(Canvas& c) {
  Paint p = own_ ? paint_ : Paint(theme().ink);
  if (motion_ == Motion::None) c.icon(*icon_, 0, 0, r_.w, p); else c.icon(*icon_, motion_, at_, 0, 0, r_.w, p);
}
void IconView::tick(uint32_t t) {
  if (motion_ == Motion::None) return;
  if (fresh_) { fresh_ = false; start_ = t; }
  if (still || (rounds_ && t - start_ >= uint32_t(ms_) * rounds_)) { motion_ = Motion::None; dirty(); return; }
  dirty();
  at_ = phase(t - start_, ms_);
}

void MovingView::draw(Canvas& c) { const Theme& t = theme(); c.icon(*icon_, 0, 0, r_.w, at_, own_ ? ink_ : t.ink, own_ ? accent_ : t.accent); }
void MovingView::tick(uint32_t t) {
  if (!on_ || still || !speed_) return;
  uint16_t a = phase(t, uint32_t(icon_->duration()) * 100 / speed_);
  if (a != at_) { at_ = a; dirty(); }
}

void Picture::draw(Canvas& c) {
  if (int(image_->w) == r_.w && int(image_->h) == r_.h) { c.image(*image_, 0, 0, 255, tint_); return; }
  ImageStyle s(tint_);
  s.scale = least(Fix(r_.w) / Fix(image_->w), Fix(r_.h) / Fix(image_->h));
  c.image(*image_, Fix::raw(r_.w * 128L), Fix::raw(r_.h * 128L), s);
}

void FilmView::tick(uint32_t t) {
  if (!on_) return;
  if (fresh_) { fresh_ = false; start_ = t; }
  uint16_t a = still ? 0 : film_->at(t - start_);
  if (a != at_) { at_ = a; dirty(); }
}

/* ---- surfaces ---- */

void Card::draw(Canvas& c) {
  const Theme& t = theme();
  Fix r = round_ < 0 ? Fix(t.round) : Fix(least<int>(round_, least(r_.w, r_.h) / 2));
  if (!t.mono) {
    if (blur_) c.shadow(0, blur_ / 3, r_.w, r_.h, r, blur_, Paint(0x000000).fade(dark_));
    if (lit_) c.glow(0, 0, r_.w, r_.h, r, lit_, Paint(light_).fade(150));
  }
  c.rect(0, 0, r_.w, r_.h, r, own_ ? paint_ : Paint(t.card));
  if (thick_.v) c.frame(0, 0, r_.w, r_.h, r, thick_, edge_); else if (t.mono && !own_) c.frame(0, 0, r_.w, r_.h, r, 1, t.line);
}

void Pill::draw(Canvas& c) {
  const Theme& t = theme();
  Fix r = Fix::raw(r_.h * 128L), s = Fix(r_.h) * Fix(0.52);
  if (t.mono) c.frame(0, 0, r_.w, r_.h, r, 1, color_); else c.rect(0, 0, r_.w, r_.h, r, solid_ ? Paint(color_) : Paint(color_).fade(38));
  c.text(text_, Rect(0, 0, r_.w, r_.h), TextStyle(*t.strong, s, solid_ && !t.mono ? t.onAccent : color_, Align::Center));
}

void Led::draw(Canvas& c) {
  const Theme& t = theme();
  Fix r = Fix::raw(r_.w * 128L);
  int k = within(at_.get().nearest(), 0, 255);
  if (t.mono) { if (on_) c.circle(r, r, r, t.ink); else c.ring(r, r, r, 1, t.ink); return; }
  if (k) c.glow(0, 0, r_.w, r_.h, r, least(r_.w / 3 + 2, 14), Paint(color_).fade(uint8_t(k * 130 / 255)));
  c.circle(r, r, r, mix(color_, t.back.light() < 90 ? Color(0x000000) : Color(0x3A3A3C), uint8_t((255 - k) * 150 / 255)));
  c.circle(r * Fix(0.72), r * Fix(0.66), r * Fix(0.34), Paint(0xFFFFFF).fade(uint8_t(30 + k * 70 / 255)));
}

}  // namespace epx
