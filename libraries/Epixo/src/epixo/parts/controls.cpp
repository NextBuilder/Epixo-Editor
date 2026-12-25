#include "controls.h"

namespace epx {

static bool up(Press p) { return p == Press::Next || p == Press::Right || p == Press::Up; }
static bool down(Press p) { return p == Press::Back || p == Press::Left || p == Press::Down; }

void Button::tick(uint32_t t) {
  if (pressed() != was_) { was_ = pressed(); down_.to(was_ ? 256 : 0, was_ ? 90 : 260); }
  if (down_.step(t)) dirty();
}
void Button::draw(Canvas& c) {
  const Theme& t = theme();
  Color a = own_ ? color_ : t.accent;
  int k = within(down_.get().nearest(), 0, 256);
  if (k) { float s = 1.0f - 0.04f * float(k) / 256.0f; c.transform(Matrix::scale(s, s, Fix::raw(r_.w * 128L), Fix::raw(r_.h * 128L))); }
  Fix r = corner();
  Look look = toggles_ ? (on_ ? Filled : look_ == Filled ? Soft : look_) : look_;
  Color ink = look == Filled ? t.onAccent : toggles_ ? t.ink : a;
  if (t.mono) {
    if (look == Filled || k > 128) { c.rect(0, 0, r_.w, r_.h, r, t.ink); ink = t.back; } else { if (look != Plain) c.frame(0, 0, r_.w, r_.h, r, 1, t.ink); ink = t.ink; }
  } else if (look == Filled) {
    if (t.glow) c.glow(0, 0, r_.w, r_.h, r, 9, Paint(a).fade(120));
    c.rect(0, 0, r_.w, r_.h, r, own_ ? Paint(a) : t.glow ? linear(0, 0, r_.w, 0, t.accent, t.accent2) : Paint(a));
  } else if (look == Soft) c.rect(0, 0, r_.w, r_.h, r, toggles_ ? Paint(t.track) : Paint(a).fade(t.back.light() < 90 ? 70 : 36));
  else if (look == Outline) {
    if (t.glow) c.glow(0, 0, r_.w, r_.h, r, 7, Paint(a).fade(90));
    c.frame(0, 0, r_.w, r_.h, r, 2, a);
  }
  if (k && !t.mono) c.rect(0, 0, r_.w, r_.h, r, Paint(t.ink).fade(uint8_t(k / 9)));
  Fix size = size_ ? Fix(size_) : Fix(least<int>(t.size, r_.h * 5 / 10));
  bool words = *static_cast<const char*>(text_);
  Fix is = !icon_ ? Fix(0) : iconSize_ ? Fix(iconSize_) : words && !stacked_ ? size * Fix(1.35) : Fix(least(r_.w, r_.h)) * Fix(words ? 0.42 : 0.52);
  TextStyle s(*t.strong, size, ink, Align::Center);
  if (!icon_) { s.wrap(r_.w - 8, 1); c.text(text_, Rect(4, 0, r_.w - 8, r_.h), s); return; }
  if (!words) { c.icon(*icon_, Fix::raw((r_.w * 256L - is.v) / 2), Fix::raw((r_.h * 256L - is.v) / 2), is, ink); return; }
  if (stacked_) {
    Fix all = is + size * Fix(1.4), y = Fix::raw((r_.h * 256L - all.v) / 2);
    c.icon(*icon_, Fix::raw((r_.w * 256L - is.v) / 2), y, is, ink);
    c.text(text_, Rect(0, (y + is).nearest(), r_.w, (size * Fix(1.5)).nearest()), s);
    return;
  }
  Fix w = Canvas::measure(text_, s).w, gap = size * Fix(0.4), x = Fix::raw((r_.w * 256L - (w + is + gap).v) / 2);
  c.icon(*icon_, x, Fix::raw((r_.h * 256L - is.v) / 2), is, ink);
  s.align = Align::Left;
  c.text(text_, Rect((x + is + gap).nearest(), 0, w.ceil() + 1, r_.h), s);
}

void Switch::draw(Canvas& c) {
  const Theme& t = theme();
  int k = within(at_.get().nearest(), 0, 255);
  Fix r = Fix::raw(r_.h * 128L), in = r_.h > 16 ? 2 : 1.5, d = Fix(r_.h) - in - in, x = in + Fix::raw((r_.w * 256L - d.v - 2 * in.v) * k / 255);
  Color on = own_ ? color_ : t.good;
  if (t.mono) {
    if (k > 127) c.rect(0, 0, r_.w, r_.h, r, t.ink); else c.frame(0, 0, r_.w, r_.h, r, 1, t.ink);
    c.circle(x + d / Fix(2), r, d / Fix(2) - Fix(0.5), k > 127 ? t.back : t.ink);
    return;
  }
  c.rect(0, 0, r_.w, r_.h, r, mix(t.track, on, uint8_t(k)));
  c.shadow(x, in + Fix(1), d, d, d / Fix(2), 4, Paint(0x000000).fade(50));
  c.circle(x + d / Fix(2), r, d / Fix(2), 0xFFFFFF);
}

bool Checkbox::touch(const Touch& t) {
  if (t.kind != Touch::Click) return false;
  if (radio_) {
    if (on_) return true;
    for (Widget* w = parent()->first(); w; w = w->next()) if (w != this && w->tag == tag && w->corner() == corner()) static_cast<Checkbox*>(w)->set(false);
  }
  set(radio_ || !on_);
  return false;
}
void Checkbox::draw(Canvas& c) {
  const Theme& t = theme();
  int k = within(at_.get().nearest(), 0, 255), s = least<int>(22, r_.h);
  Fix y = Fix::raw((r_.h - s) * 128L), r = radio_ ? Fix::raw(s * 128L) : Fix(s) * Fix(0.3);
  if (k < 255) c.frame(0, y, s, s, r, t.mono ? 1 : 1.5, t.mono ? t.ink : t.soft);
  if (k) {
    c.rect(0, y, s, s, r, Paint(t.accent).fade(uint8_t(k)));
    Color ink = t.mono ? t.back : t.onAccent;
    if (radio_) c.circle(Fix::raw(s * 128L), y + Fix::raw(s * 128L), Fix(s) * Fix::raw(k * 45 / 255), ink);
    else c.stroke([&](Pen& p) { p.move(Fix(s) * Fix(0.27), y + Fix(s) * Fix(0.52)); p.line(Fix(s) * Fix(0.44), y + Fix(s) * Fix(0.69)); p.line(Fix(s) * Fix(0.74), y + Fix(s) * Fix(0.33)); }, Fix(s) * Fix(0.1), ink, Cap::Round, 0, uint8_t(k));
  }
  TextStyle style(*t.text, t.size, t.ink);
  style.wrap(r_.w - s - 10, 1);
  c.text(text_, Rect(s + 10, 0, r_.w - s - 10, r_.h), style);
}

bool Segmented::press(Press p) { int was = chosen_; if (up(p)) set(chosen_ + 1); else if (down(p)) set(chosen_ - 1); else return false; if (chosen_ != was) fire(); return true; }
bool Segmented::touch(const Touch& t) {
  if (t.kind != Touch::Click) return false;
  int was = chosen_;
  set(within(int(t.x) * n_ / most<int>(r_.w, 1), 0, n_ - 1));
  if (chosen_ != was) fire();
  return true;
}
void Segmented::draw(Canvas& c) {
  const Theme& t = theme();
  Fix r = corner(), w = Fix(r_.w - 4) / Fix(n_), x = Fix(2) + w * at_;
  if (t.mono) { c.frame(0, 0, r_.w, r_.h, r, 1, t.ink); c.rect(x, 2, w, r_.h - 4, r - Fix(1), t.ink); }
  else {
    c.rect(0, 0, r_.w, r_.h, r, t.track);
    if (t.glow) { c.glow(x, 2, w, r_.h - 4, r - Fix(2), 6, Paint(t.accent).fade(110)); c.rect(x, 2, w, r_.h - 4, r - Fix(2), linear(x, 0, x + w, 0, t.accent, t.accent2)); }
    else { c.shadow(x, 3, w, r_.h - 4, r - Fix(2), 5, Paint(0x000000).fade(36)); c.rect(x, 2, w, r_.h - 4, r - Fix(2), mix(t.card, 0xFFFFFF, t.card.light() > 128 ? 255 : 28)); }
  }
  for (int i = 0; i < n_; i++) {
    bool on = size(at_.get().v - i * 256L) < 128;
    TextStyle s(on ? *t.strong : *t.text, least<int>(t.size, r_.h / 2), on ? (t.mono ? t.back : t.glow ? t.onAccent : t.ink) : t.mono ? t.ink : t.soft, Align::Center);
    int in = t.mono ? 0 : 2;
    s.wrap(w.floor() - 2 * in, 1);
    c.text(names_[i], Rect((Fix(2) + w * Fix(i)).nearest() + in, 0, w.floor() - 2 * in, r_.h), s);
  }
}

void Slider::choose(Fix v) {
  if (step_.v > 0) v = lo_ + Fix::raw(((v - lo_).v + step_.v / 2) / step_.v * step_.v);
  v = within(v, lo_, hi_);
  if (v == v_) return;
  v_ = v;
  at_.to(v, 90);
  dirty();
  fire();
}
bool Slider::press(Press p) { if (up(p)) choose(v_ + step_); else if (down(p)) choose(v_ - step_); else return false; return true; }
bool Slider::touch(const Touch& t) {
  if (t.kind == Touch::Down || t.kind == Touch::Drag) {
    bool flat = r_.w >= r_.h;
    int long_ = flat ? r_.w : r_.h, in = bar_ ? 0 : (flat ? r_.h : r_.w) / 2, at = within((flat ? t.x : r_.h - t.y) - in, 0, long_ - 2 * in);
    // A finger resting on the way to scrolling does not move it.
    if (t.kind == Touch::Drag || !bar_) choose(lo_ + (hi_ - lo_) * Fix(at) / Fix(long_ - 2 * in));
  }
  return true;
}
void Slider::draw(Canvas& c) {
  const Theme& t = theme();
  bool flat = r_.w >= r_.h;
  int L = flat ? r_.w : r_.h, W = flat ? r_.h : r_.w;
  Fix part = hi_ > lo_ ? (at_.get() - lo_) / (hi_ - lo_) : Fix(0);
  Color a = own_ ? a_ : t.accent, b = own_ ? b_ : t.glow ? t.accent2 : t.accent;
  if (bar_) {
    Fix r = least(Fix::raw(W * 128L), Fix(t.round)), f = Fix(L) * part;
    if (t.mono) c.frame(0, 0, r_.w, r_.h, r, 1, t.ink); else c.rect(0, 0, r_.w, r_.h, r, t.track);
    Canvas::State s = c.save();
    c.clip(flat ? Rect(0, 0, f.nearest(), r_.h) : Rect(0, L - f.nearest(), r_.w, f.nearest()));
    c.rect(0, 0, r_.w, r_.h, r, flat ? linear(0, 0, L, 0, a, b) : linear(0, L, 0, 0, a, b));
    c.restore(s);
    if (icon_) { Fix k = Fix(W) * Fix(0.44); c.icon(*icon_, flat ? Fix::raw((W * 256L - k.v) / 2) : Fix::raw((r_.w * 256L - k.v) / 2), flat ? Fix::raw((W * 256L - k.v) / 2) : Fix(L) - k - Fix(W) * Fix(0.28), k, f > Fix(W) / Fix(2) ? (t.mono ? t.back : Color(0xFFFFFF)) : t.soft); }
    return;
  }
  Fix d = W, thick = most(Fix(W) * Fix(0.24), Fix(t.mono ? 3 : 4)), at = d / Fix(2) + (Fix(L) - d) * part, mid = d / Fix(2), h = thick / Fix(2);
  auto piece = [&](Fix from, Fix to, const Paint& p) { if (flat) c.rect(from, mid - h, to - from, thick, h, p); else c.rect(mid - h, Fix(L) - to, thick, to - from, h, p); };
  if (t.mono) { if (flat) c.frame(0, mid - h, L, thick, h, 1, t.ink); else c.frame(mid - h, 0, thick, L, h, 1, t.ink); } else piece(0, L, t.track);
  piece(0, at, flat ? linear(0, 0, L, 0, a, b) : linear(0, L, 0, 0, a, b));
  Fix kx = flat ? at : mid, ky = flat ? mid : Fix(L) - at, r = d / Fix(2) - Fix(1);
  if (t.mono) { c.circle(kx, ky, r, t.back); c.ring(kx, ky, r, focused() ? 2 : 1, t.ink); return; }
  if (t.glow) c.glow(kx - r, ky - r, r + r, r + r, r, 6, Paint(b).fade(120)); else c.shadow(kx - r, ky - r + Fix(1), r + r, r + r, r, 5, Paint(0x000000).fade(60));
  c.circle(kx, ky, r, 0xFFFFFF);
  if (pressed()) c.circle(kx, ky, r, Paint(a).fade(30));
}

bool Stepper::press(Press p) { if (up(p)) change(1); else if (down(p)) change(-1); else return false; return true; }
bool Stepper::touch(const Touch& t) {
  if (t.kind == Touch::Down) { held_ = t.x < r_.h * 5 / 4 ? -1 : t.x > r_.w - r_.h * 5 / 4 ? 1 : 0; next_ = 0; if (held_) change(held_); }
  else if (t.kind == Touch::Up || t.kind == Touch::Cancel) held_ = 0;
  return true;
}
void Stepper::tick(uint32_t t) {
  if (!held_) return;
  if (!next_) next_ = t + 450;
  else if (int32_t(t - next_) >= 0) { next_ = t + 80; change(held_); }
}
void Stepper::draw(Canvas& c) {
  const Theme& t = theme();
  Fix r = Fix::raw(r_.h * 128L), d = r_.h, a = d * Fix(0.18), th = t.mono ? 1 : 2;
  if (t.mono) c.frame(0, 0, r_.w, r_.h, r, 1, t.ink); else c.rect(0, 0, r_.w, r_.h, r, t.track);
  for (int s = -1; s <= 1; s += 2) {
    Fix x = s < 0 ? r : Fix(r_.w) - r;
    if (!t.mono) { c.circle(x, r, r - Fix(3), held_ == s ? t.accent : t.card); }
    Color ink = !t.mono && held_ == s ? t.onAccent : (s < 0 ? v_ <= lo_ : v_ >= hi_) ? t.soft : t.ink;
    c.rect(x - a, r - th / Fix(2), a + a, th, ink);
    if (s > 0) c.rect(x - th / Fix(2), r - a, th, a + a, ink);
  }
  char b[24];
  char* e = write(b, v_, decimals_);
  strncpy(e, unit_, size_t(b + sizeof b - 1 - e));
  b[sizeof b - 1] = 0;
  c.text(b, Rect(r_.h, 0, r_.w - 2 * r_.h, r_.h), TextStyle(*t.strong, least<int>(t.size + 2, r_.h * 6 / 10), t.ink, Align::Center));
}

bool Roller::press(Press p) { int was = chosen_; if (up(p)) set(chosen_ + 1); else if (down(p)) set(chosen_ - 1); else return false; if (was != chosen_) fire(); return true; }
bool Roller::touch(const Touch& t) {
  int was = chosen_;
  if (t.kind == Touch::Down) { grip_ = at_.at; at_.set(at_.at); }
  else if (t.kind == Touch::Drag) {
    at_.at = within(grip_ - Fix(t.dy) / pitch(), Fix(-0.4), Fix(n_ - 1) + Fix(0.4));
    dirty();
  } else if (t.kind == Touch::Up || t.kind == Touch::Cancel) {
    chosen_ = int16_t(within(at_.at.nearest(), 0, n_ - 1));
    at_.speed = 0;
    at_.to(chosen_);
    dirty();
    if (was != chosen_) fire();
  } else if (t.kind == Touch::Click) {
    set(chosen_ + (Fix(t.y - r_.h / 2) / pitch()).nearest());
    if (was != chosen_) fire();
  }
  return true;
}
void Roller::draw(Canvas& c) {
  const Theme& t = theme();
  Fix p = pitch(), mid = Fix::raw(r_.h * 128L), top = mid - p / Fix(2), r = t.mono ? Fix(1) : least(Fix(t.round), p / Fix(2));
  int near = at_.at.nearest();
  Canvas::State all = c.save();
  // A solid choice is drawn over the others, so that a name changes colour where it enters.
  for (int over = 0; over <= int(solid_); over++) {
    if (over || !t.mono) c.rect(0, top, r_.w, p, r, over ? t.mono ? t.ink : t.accent : solid_ ? t.back : t.track);
    else if (!solid_) { c.hline(0, top.nearest(), r_.w, t.ink); c.hline(0, (top + p).nearest(), r_.w, t.ink); }
    c.clip(over ? Rect(0, top.nearest(), r_.w, p.nearest()) : Rect(0, 0, r_.w, r_.h));
    for (int i = most(0, near - (over ? 1 : 3)); i <= least(n_ - 1, near + (over ? 1 : 3)); i++) {
      Fix off = Fix(i) - at_.at;
      int far = least<int>(255, size(off.v) / 2);
      char b[12];
      const char* s = names_ ? names_[i] : b;
      if (!names_) write(b, from_ + i, 0);
      Fix y = mid + off * p, z = p * Fix::raw(170 - far * 46 / 255);
      Paint ink = over ? Paint(t.mono ? t.back : t.onAccent) : Paint(t.ink).fade(uint8_t(t.mono ? 255 : 255 - far * 3 / 4));
      c.text(s, Rect(2, (y - p / Fix(2)).nearest(), r_.w - 4, p.ceil()), TextStyle(far < 64 ? *t.strong : *t.text, z, ink, Align::Center));
    }
    c.restore(all);
  }
}

}  // namespace epx
