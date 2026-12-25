#include "panels.h"

namespace epx {

static bool up(Press p) { return p == Press::Next || p == Press::Right || p == Press::Down; }
static bool down(Press p) { return p == Press::Back || p == Press::Left || p == Press::Up; }

/* ---- scrolling ---- */

int Scroll::most_() const {
  int h = tall_;
  if (!h) { for (Widget* w = first(); w; w = w->next()) if (w->visible()) h = most(h, w->y() + w->height()); h += 8; }
  return most(0, h - r_.h);
}
bool Scroll::press(Press) {
  // Keeps the chosen component in view.
  Widget* f = stage()->focused();
  if (!f) return false;
  Rect a = f->onScreen(), b = onScreen();
  int over = a.bottom() + 8 - b.bottom(), under = b.y + 8 - a.y;
  if (over > 0) to(at() + over); else if (under > 0) to(at() - under);
  return true;
}
bool Scroll::touch(const Touch& t) {
  int end = most_();
  if (t.kind == Touch::Down) { grip_ = at_.at + Fix(t.dy); at_.set(at_.at); seen_ = t.y; moved_ = now(); fling_ = 0; }
  else if (t.kind == Touch::Drag) {
    uint32_t n = now();
    int32_t ms = most<int32_t>(int32_t(n - moved_), 1);
    fling_ = Fix::raw((fling_.v + int32_t(seen_ - t.y) * 256L * 1000 / ms) / 2);  // pixels a second
    seen_ = t.y; moved_ = n;
    Fix y = grip_ - Fix(t.dy);
    // Past the ends it follows at a third of the speed.
    if (y < Fix(0)) y = y / Fix(3); else if (y > Fix(end)) y = Fix(end) + (y - Fix(end)) / Fix(3);
    at_.at = y;
    bar_ = 60;
  } else if (t.kind == Touch::Up || t.kind == Touch::Cancel) {
    if (now() - moved_ > 80) fling_ = 0;
    Fix goal = within(at_.at + Fix::raw(int32_t(int64_t(fling_.v) * 32 / 100)), Fix(0), Fix(end));
    at_.to(goal);
    at_.speed = fling_;
    bar_ = 60;
  }
  return true;
}
void Scroll::tick(uint32_t t) {
  if (!pressed() && at_.step(t)) bar_ = 60;
  int16_t y = int16_t(-at_.at.nearest());
  if (y != oy_) { oy_ = y; bar_ = 60; dirty(); } else if (bar_ && !--bar_) dirty(Rect(r_.w - 6, 0, 6, r_.h));
  Group::tick(t);
}
void Scroll::draw(Canvas& c) {
  c.clip(Rect(0, 0, r_.w, r_.h));
  children(c);
  int end = most_();
  if (bar_ && end > 0) {
    int h = most(24, int(int32_t(r_.h) * r_.h / (r_.h + end))), y = within(int(int32_t(r_.h - h - 6) * -oy_ / end) + 3, 3, r_.h - h - 3);
    c.rect(r_.w - 5, y, 3, h, 1.5, Paint(theme().ink).fade(theme().mono ? 255 : 90));
  }
}

bool Carousel::touch(const Touch& t) {
  if (t.kind == Touch::Down) { grip_ = at_.at + Fix(t.dx); at_.set(at_.at); }
  else if (t.kind == Touch::Drag) {
    Fix x = grip_ - Fix(t.dx), end = (n_ - 1) * r_.w;
    if (x < Fix(0)) x = x / Fix(3); else if (x > end) x = end + (x - end) / Fix(3);
    at_.at = x;
  } else if (t.kind == Touch::Up || t.kind == Touch::Cancel) {
    int p = epx::size(t.dx) > r_.w / 6 ? within<int>(page_ + (t.dx < 0 ? 1 : -1), 0, n_ - 1) : page_;
    at_.speed = 0;
    if (p != page_) to(p); else at_.to(page_ * r_.w);
  }
  return true;
}
void Carousel::tick(uint32_t t) {
  if (!pressed()) at_.step(t);
  int16_t x = int16_t(-at_.at.nearest());
  if (x != ox_) { ox_ = x; dirty(); }
  Group::tick(t);
}

void PageDots::draw(Canvas& c) {
  const Theme& t = theme();
  Fix d = r_.h, gap = d * Fix(0.9), wide = d * Fix(2.4), all = (d + gap) * Fix(n_ - 1) + wide, x = Fix::raw((r_.w * 256L - all.v) / 2);
  for (int i = 0; i < n_; i++) {
    int far = least<int>(size((Fix(i) - at_).v), 256);
    Fix w = d + (wide - d) * Fix::raw(256 - far);
    if (t.mono && far > 128) c.frame(x, 0, w, d, d / Fix(2), 1, t.ink); else c.rect(x, 0, w, d, d / Fix(2), t.mono ? t.ink : mix(t.accent, t.track, uint8_t(least(far, 255))));
    x += w + gap;
  }
}

/* ---- rows ---- */

void Row::draw(Canvas& c) {
  const Theme& t = theme();
  int in = r_.h / 4, x = in, z = least<int>(t.size, r_.h / 2);
  if (pressed()) c.rect(0, 0, r_.w, r_.h, 0, t.mono ? Paint(t.ink).fade(60) : Paint(t.track));
  if (icon_) {
    int k = r_.h * 6 / 10, y = (r_.h - k) / 2;
    if (own_ && !t.mono) { c.rect(x, y, k, k, Fix(k) * Fix(0.26), tile_); c.icon(*icon_, Fix(x) + Fix(k) * Fix(0.17), Fix(y) + Fix(k) * Fix(0.17), Fix(k) * Fix(0.66), 0xFFFFFF); }
    else c.icon(*icon_, Fix(x) + Fix(k) * Fix(0.08), Fix(y) + Fix(k) * Fix(0.08), Fix(k) * Fix(0.84), t.mono ? t.ink : t.accent);
    x += k + in;
  }
  if (line_) c.hline(x, r_.h - 1, r_.w - x, t.line);
  int e = r_.w - in;
  if (arrow_) {
    Fix h = Fix(z) * Fix(0.3), ax = Fix(e) - h, ay = Fix::raw(r_.h * 128L);
    c.stroke([&](Pen& p) { p.move(ax, ay - h); p.line(ax + h, ay); p.line(ax, ay + h); }, t.mono ? 1 : 2, t.mono ? t.ink : mix(t.soft, t.card, 90));
    e -= h.ceil() + in / 2 + 2;
  }
  TextStyle v(*t.text, z, t.soft, Align::Right), s(*t.text, z, t.ink);
  int w = least(Canvas::measure(value_, v).w.ceil(), (e - x) * 6 / 10);
  if (w) { v.wrap(w + 1, 1); c.text(value_, Rect(e - w - 1, 0, w + 1, r_.h), v); }
  s.wrap(e - x - w - (w ? 8 : 0), 1);
  c.text(title_, Rect(x, 0, s.width, r_.h), s);
}

void PortRow::set(Fix watts, int decimals) {
  if (watts == goal_) return;
  bool on = watts.v != 0, was = goal_.v != 0;
  goal_ = watts;
  decimals_ = uint8_t(decimals);
  if (on) { Fix w = Fix::raw(size(watts.v)); if (was) watts_.to(w, 400); else watts_.set(w); }
  if (on != was) on_.to(on ? 255 : 0, 300);
  dirty();
}
void PortRow::draw(Canvas& c) {
  const Theme& t = theme();
  int left = r_.w * 44 / 100, h = r_.h, k = within(on_.get().nearest(), 0, 255);
  Fix r = least(Fix(t.round), Fix(h) * Fix(0.3)), z = Fix(h) * Fix(0.5);
  Color a = own_ ? a_ : t.accent2, b = own_ ? b_ : t.accent;
  bool on = goal_.v != 0;
  if (t.mono) { c.frame(0, 0, r_.w, h, r, 1, t.ink); if (on) c.rect(left, 0, r_.w - left, h, 0, r, r, 0, t.ink); else c.vline(left, 0, h, t.ink); }
  else {
    c.rect(0, 0, left - 1, h, r, 2, 2, r, mix(t.card, t.track, 90));
    c.rect(left + 1, 0, r_.w - left - 1, h, 2, r, r, 2, mix(t.card, t.track, 90));
    if (k) c.rect(left + 1, 0, r_.w - left - 1, h, 2, r, r, 2, linear(left, 0, r_.w, 0, a, b).fade(uint8_t(k)));
  }
  Color quiet = t.mono ? t.ink : t.soft;
  TextStyle s(*t.strong, Fix(h) * Fix(0.42), on ? t.ink : quiet);
  Fix wide = Canvas::measure(name_, s).w, free = Fix(left) - Fix(h) * Fix(0.62);
  if (wide > free) s.size = s.size * free / wide;
  c.text(name_, Rect(h / 5, 0, left, h), s);
  if (on) {
    // The arrow travels the way the power flows.
    Fix ax = Fix(left) - Fix(h) * Fix(0.24), s = z * Fix(0.3), mid = Fix::raw(h * 128L);
    int32_t way = goal_.v > 0 ? -1 : 1;
    Canvas::State st = c.save();
    c.clip(Rect(0, h / 6, left, h - h / 3));
    Fix y = mid + (still ? Fix(0) : Fix::raw(way * (int32_t(run_ >> 8) - 128) * h / 2));
    uint8_t f = uint8_t(still || t.mono ? 255 : 255 - size(int32_t(run_ >> 8) - 128) * 3 / 2);
    c.stroke([&](Pen& p) { p.move(ax, y - s * Fix(way)); p.line(ax, y + s * Fix(way)); }, z * Fix(0.13), Paint(t.mono ? t.ink : a).fade(f));
    c.stroke([&](Pen& p) { p.move(ax - s * Fix(0.7), y + s * Fix(way) * Fix(0.3)); p.line(ax, y + s * Fix(way)); p.line(ax + s * Fix(0.7), y + s * Fix(way) * Fix(0.3)); }, z * Fix(0.13), Paint(t.mono ? t.ink : a).fade(f));
    c.restore(st);
  }
  char v[20] = "--W";
  if (on) { char* e = write(v, watts_, decimals_); *e++ = 'W'; *e = 0; }
  Color ink = !on ? quiet : t.mono ? t.back : mix(a, b, 128).light() > 120 ? Color(0x04121A) : Color(0xFFFFFF);
  TextStyle st(on ? *t.digits : *t.strong, z, ink, Align::Right);
  Fix room = r_.w - left - h * 2 / 5, w = Canvas::measure(v, st).w;
  if (w > room && !t.mono) st.size = z * (room / w);
  c.text(v, Rect(left, 0, r_.w - left - h / 5, h), st);
}

/* ---- tabs and menus ---- */

bool TabBar::press(Press p) { int was = chosen_; if (up(p)) set(chosen_ + 1); else if (down(p)) set(chosen_ - 1); else return false; if (was != chosen_) fire(); return true; }
bool TabBar::touch(const Touch& t) {
  if (t.kind == Touch::Click) { int was = chosen_; set(within(int(t.x) * n_ / most<int>(r_.w, 1), 0, n_ - 1)); if (was != chosen_) fire(); }
  return true;
}
void TabBar::draw(Canvas& c) {
  const Theme& t = theme();
  Fix w = Fix(r_.w) / Fix(n_);
  c.rect(0, 0, r_.w, r_.h, t.card);
  c.hline(0, 0, r_.w, t.line);
  bool words = tabs_[0].text && *tabs_[0].text;
  Fix k = Fix(r_.h) * Fix(words ? 0.42 : 0.5), z = Fix(r_.h) * Fix(0.2), y = words ? Fix(r_.h) * Fix(0.14) : Fix::raw((r_.h * 256L - k.v) / 2);
  Fix pill = k * Fix(2), px = w * at_ + (w - pill) / Fix(2);
  if (!t.mono) c.rect(px, y - Fix(3), pill, k + Fix(6), (k + Fix(6)) / Fix(2), Paint(t.accent).fade(34)); else c.hline((w * at_).nearest() + 2, 1, w.floor() - 4, t.ink);
  for (int i = 0; i < n_; i++) {
    int far = least<int>(size((at_ - Fix(i)).v), 255);
    Color ink = t.mono ? t.ink : mix(t.accent, t.soft, uint8_t(far));
    Fix x = w * Fix(i);
    if (tabs_[i].icon) c.icon(*tabs_[i].icon, x + (w - k) / Fix(2), y, k, ink);
    if (words) { TextStyle s(far < 128 ? *t.strong : *t.text, z, ink, Align::Center); s.wrap(w.floor() - 4, 1); c.text(tabs_[i].text, Rect(x.nearest() + 2, (y + k + Fix(3)).nearest(), w.floor() - 4, r_.h - (y + k + Fix(4)).nearest()), s); }
  }
}

void Menu::follow() {
  int h = tall(), end = most(0, n_ * h - r_.h), y = top_.goal().nearest();
  at_.to(chosen_, 180);
  if (chosen_ * h < y) y = chosen_ * h; else if ((chosen_ + 1) * h > y + r_.h) y = (chosen_ + 1) * h - r_.h;
  top_.to(within(y, 0, end), 180);
  dirty();
}
bool Menu::press(Press p) {
  if (p == Press::Enter) { fire(); return true; }
  if (up(p) && chosen_ < n_ - 1) set(chosen_ + 1); else if (down(p) && chosen_ > 0) set(chosen_ - 1); else return false;
  return true;
}
bool Menu::touch(const Touch& t) {
  int h = tall();
  if (t.kind == Touch::Down) grip_ = top_.get() + Fix(t.dy);
  else if (t.kind == Touch::Drag && drags(0, 1)) { top_.set(within(grip_ - Fix(t.dy), Fix(0), Fix(n_ * h - r_.h))); dirty(); }
  else if (t.kind == Touch::Click) { chosen_ = uint8_t(within((t.y + top_.get().nearest()) / h, 0, n_ - 1)); at_.to(chosen_, 120); dirty(); fire(); }
  return true;
}
void Menu::draw(Canvas& c) {
  const Theme& t = theme();
  int h = tall(), z = least<int>(t.size, h * 7 / 10);
  c.clip(Rect(0, 0, r_.w, r_.h));
  Fix y0 = -top_.get(), y = y0 + at_ * Fix(h);
  Fix r = t.mono ? Fix(2) : least(Fix(t.round), Fix(h) * Fix(0.35));
  if (t.mono) c.rect(0, y, r_.w, h, r, t.ink);
  else { if (t.glow) c.glow(4, y + Fix(2), r_.w - 8, h - 4, r, 6, Paint(t.accent).fade(90)); c.rect(4, y + Fix(2), r_.w - 8, h - 4, r, t.glow ? linear(0, 0, r_.w, 0, t.accent, t.accent2) : Paint(t.accent)); }
  for (int i = 0; i < n_; i++) {
    Fix ry = y0 + Fix(i * h);
    if (!c.sees(Rect(0, ry.floor(), r_.w, h + 1))) continue;
    int far = least<int>(size((at_ - Fix(i)).v), 255);
    Color ink = mix(t.mono ? t.back : t.onAccent, t.ink, uint8_t(t.mono ? (far < 128 ? 0 : 255) : far));
    int x = t.mono ? 4 : 16;
    if (items_[i].icon) { Fix k = Fix(z) * Fix(1.25); c.icon(*items_[i].icon, x, ry + Fix::raw((h * 256L - k.v) / 2), k, ink); x += k.ceil() + (t.mono ? 4 : 12); }
    TextStyle s(far < 128 ? *t.strong : *t.text, z, ink);
    s.wrap(r_.w - x - 6, 1);
    c.text(items_[i].text, Rect(x, ry.nearest(), r_.w - x - 6, h), s);
  }
  if (n_ * h > r_.h && !t.mono) { int bh = most(16, int(int32_t(r_.h) * r_.h / (n_ * h))), end = n_ * h - r_.h; c.rect(r_.w - 3, int32_t(r_.h - bh) * top_.get().nearest() / end, 2, bh, 1, Paint(t.ink).fade(70)); }
}

/* ---- messages ---- */

Toast::Toast(Stage& s, int height) : Over(s), Widget(layer, 0, 0, 0, 0), in_(0) {
  int h = height ? height : most<int>(s.theme().size * 5 / 2, 14);
  r_ = Rect(8, 8, s.width() - 16, h);
  Widget::show(false);
}
void Toast::say(const char* text, const Icon* i, uint16_t ms) {
  text_.set(text);
  icon_ = i;
  ms_ = ms;
  until_ = 0;
  on_ = true;
  show();
  in_.set(0);
  in_.to(256, 380, Ease::Out);
  dirty();
}
void Toast::tick(uint32_t t) {
  if (!on_) return;
  if (in_.step(t)) dirty();
  if (!in_.busy()) {
    if (in_.goal().v) { if (!until_) until_ = t + ms_; else if (int32_t(t - until_) >= 0) in_.to(0, 260, Ease::In); }
    else { on_ = false; show(false); }
  }
}
void Toast::draw(Canvas& c) {
  const Theme& t = theme();
  c.move(0, Fix::raw((in_.get().v - 256 * 256L) * (r_.h + 10) / 256));
  Fix r = least(Fix::raw(r_.h * 128L), Fix(t.round));
  int z = least<int>(t.size, r_.h / 2);
  if (!t.mono) c.shadow(0, 4, r_.w, r_.h, r, 12, Paint(0x000000).fade(46));
  c.rect(0, 0, r_.w, r_.h, r, own_ && !t.mono ? color_ : t.card);
  if (t.mono || t.card.light() < 90) c.frame(0, 0, r_.w, r_.h, r, 1, t.line);
  Color ink = own_ && !t.mono ? Color(0xFFFFFF) : t.ink;
  int x = r_.h / 3;
  if (icon_) { Fix k = Fix(z) * Fix(1.35); c.icon(*icon_, x, Fix::raw((r_.h * 256L - k.v) / 2), k, own_ && !t.mono ? ink : t.mono ? t.ink : t.accent); x += k.ceil() + z / 2; }
  TextStyle s(*t.strong, z, ink);
  s.wrap(r_.w - x - r_.h / 3, 1);
  c.text(text_, Rect(x, 0, s.width, r_.h), s);
}

Dialog::Dialog(Stage& s, const char* title, const char* text, const char* yes, const char* no)
    : Over(s), Group(layer, 0, 0, s.width(), s.height()), title_(title), text_(text), yes_(*this, 0, 0, 0, 0, yes), no_(*this, 0, 0, 0, 0, no ? no : "", Button::Soft), in_(0), two_(no != nullptr) {
  yes_.on(answer);
  no_.on(answer);
  if (!two_) no_.hide();
  show(false);
}
Rect Dialog::box() const {
  const Theme& t = theme();
  int w = least(r_.w - (t.mono ? 4 : 24), 360), in = t.mono ? 4 : 18;
  TextStyle s(*t.text, t.size);
  s.wrap(w - 2 * in);
  int h = in + t.size * 3 / 2 + Canvas::measure(text_, s).h.ceil() + in / 2 + t.size * 5 / 2 + in;
  return Rect((r_.w - w) / 2, (r_.h - h) / 2, w, h);
}
void Dialog::open(Answer a) {
  answer_ = a;
  going_ = false;
  const Theme& t = theme();
  Rect b = box();
  int in = t.mono ? 4 : 18, h = t.size * 5 / 2, w = two_ ? (b.w - 2 * in - in / 2) / 2 : b.w - 2 * in, y = b.bottom() - in - h;
  no_.place(b.x + in, y); no_.resize(w, h);
  yes_.place(b.right() - in - w, y); yes_.resize(w, h);
  show();
  in_.set(0);
  in_.to(256, 300, Ease::Out);
  // With buttons or a knob, the careful answer is chosen first.
  bool keys = stage()->focused() != nullptr;
  stage()->ask(&layer);
  stage()->focus(keys ? two_ ? &no_ : &yes_ : nullptr);
  dirty();
}
void Dialog::close() { if (!visible()) return; going_ = true; in_.to(0, 180, Ease::Out); }
void Dialog::answer(Widget& w) {
  Dialog& d = static_cast<Dialog&>(*w.parent());
  bool yes = &w == &d.yes_;
  Answer a = d.answer_;
  d.close();
  if (a) a(yes);
}
void Dialog::tick(uint32_t t) {
  if (in_.step(t)) dirty();
  if (going_ && !in_.busy()) { going_ = false; stage()->ask(nullptr); show(false); return; }
  Group::tick(t);
}
void Dialog::draw(Canvas& c) {
  const Theme& t = theme();
  if (!stage()) return;
  int k = within(in_.get().nearest(), 0, 255);
  Rect b = box();
  if (t.mono) c.rect(b.x - 2, b.y - 2, b.w + 4, b.h + 4, 4, t.back); else c.rect(0, 0, r_.w, r_.h, Paint(0x000000).fade(uint8_t(k * 110 / 255)));
  if (!t.mono) c.fade(uint8_t(k));
  float s = t.mono ? 1.0f : 0.94f + 0.06f * float(k) / 255.0f;
  c.transform(Matrix::scale(s, s, Fix::raw((2 * b.x + b.w) * 128L), Fix::raw((2 * b.y + b.h) * 128L)));
  int in = t.mono ? 4 : 18;
  if (!t.mono) c.shadow(b.x, b.y + 6, b.w, b.h, t.round + 4, 22, Paint(0x000000).fade(70));
  c.rect(b.x, b.y, b.w, b.h, t.mono ? 3 : t.round + 4, t.card);
  if (t.mono || t.card.light() < 90) c.frame(b.x, b.y, b.w, b.h, t.mono ? 3 : t.round + 4, 1, t.line);
  TextStyle h(*t.strong, t.size + (t.mono ? 0 : 2), t.ink, Align::Center), p(*t.text, t.size, t.soft, Align::Center);
  h.wrap(b.w - 2 * in, 1);
  c.text(title_, Rect(b.x + in, b.y + in - 2, b.w - 2 * in, t.size * 3 / 2), h);
  p.wrap(b.w - 2 * in);
  int top = b.y + in + t.size * 3 / 2;
  c.text(text_, Rect(b.x + in, top, b.w - 2 * in, b.bottom() - in - t.size * 5 / 2 - in / 2 - top), p);
  children(c);
}

/* ---- typing ---- */

void TextField::set(const char* s) { strncpy(b_, s, ROOM - 1); b_[ROOM - 1] = 0; dirty(); }
void TextField::type(const char* s) { size_t n = strlen(b_), m = strlen(s); if (n + m < size_t(ROOM)) { memcpy(b_ + n, s, m + 1); dirty(); } }
void TextField::rub() {
  size_t n = strlen(b_);
  if (!n) return;
  do n--; while (n && (uint8_t(b_[n]) & 0xC0) == 0x80);
  b_[n] = 0;
  dirty();
}
bool TextField::touch(const Touch& t) {
  if (t.kind == Touch::Click) { if (keys_) keys_->into(*this); stage()->focus(this); }
  return true;
}
void TextField::draw(Canvas& c) {
  const Theme& t = theme();
  Fix r = least(Fix(t.round), Fix(r_.h) * Fix(0.3));
  int in = r_.h / 4, z = least<int>(t.size, r_.h / 2);
  if (t.mono) c.frame(0, 0, r_.w, r_.h, r, 1, t.ink); else c.rect(0, 0, r_.w, r_.h, r, t.track);
  c.clip(Rect(in, 0, r_.w - 2 * in, r_.h));
  if (!*b_) c.text(hint_, Rect(in, 0, r_.w, r_.h), TextStyle(*t.text, z, t.soft));
  char dots[ROOM];
  const char* s = b_;
  if (secret_) { size_t n = 0; for (const char* p = b_; *p; p++) if ((uint8_t(*p) & 0xC0) != 0x80) dots[n++] = '*'; dots[n] = 0; s = dots; }
  TextStyle style(*t.text, z, t.ink);
  Fix w = Canvas::measure(s, style).w, x = least(Fix(in), Fix(r_.w - in - 3) - w);  // the end stays in view
  c.text(s, Rect(x.nearest(), 0, w.ceil() + 2, r_.h), style);
  if (blink_) c.rect(x + w + Fix(1), Fix::raw((r_.h - z * 5 / 4) * 128L), t.mono ? 1 : 2, z * 5 / 4, t.accent);
}

static const char* const KEYS[4][4] = {{"qwertyuiop", "asdfghjkl", "^zxcvbnm<", "# ,. >"}, {"QWERTYUIOP", "ASDFGHJKL", "^ZXCVBNM<", "# ,. >"}, {"1234567890", "@#$%&-+()", "*\"':;!?/<", "a _=~ >"}, {"123", "456", "789", ".0<"}};
// In the last row the space key takes three places and Done takes two.
int Keyboard::keys(int row) const { return row == 3 && layer_ < 3 ? 5 : int(strlen(KEYS[layer_][row])); }
void Keyboard::key(int row, int i, char* out, Fix& x, Fix& w) const {
  const char* s = KEYS[layer_][row];
  out[1] = 0;
  if (row == 3 && layer_ < 3) {
    static const uint8_t from[] = {0, 15, 25, 75, 85}, wide[] = {15, 10, 50, 10, 15};
    static const uint8_t which[] = {0, 2, 1, 3, 5};
    out[0] = s[which[i]];
    x = Fix(r_.w) * Fix(from[i]) / Fix(100); w = Fix(r_.w) * Fix(wide[i]) / Fix(100);
    return;
  }
  int n = keys(row);
  out[0] = s[i];
  if (layer_ == 3) { w = Fix(r_.w) / Fix(3); x = w * Fix(i); return; }
  w = Fix(r_.w) / Fix(10);
  if (row == 2 && layer_ < 2) { Fix side = w * Fix(1.5); x = i == 0 ? Fix(0) : side + w * Fix(i - 1); if (i == 0 || i == n - 1) w = side; return; }
  x = Fix::raw((r_.w * 256L - w.v * n) / 2) + w * Fix(i);
}
bool Keyboard::touch(const Touch& t) {
  if (t.kind == Touch::Down || t.kind == Touch::Drag) {
    int row = within(int(t.y) * rows() / most<int>(r_.h, 1), 0, rows() - 1), col = -1;
    char k[2];
    Fix x, w;
    for (int i = 0; i < keys(row); i++) { key(row, i, k, x, w); if (Fix(t.x) >= x && Fix(t.x) < x + w) col = i; }
    if (row != row_ || col != col_) { row_ = int8_t(row); col_ = int8_t(col); dirty(); }
  } else if (t.kind == Touch::Up) {
    if (row_ >= 0 && col_ >= 0) {
      char k[2];
      Fix x, w;
      key(row_, col_, k, x, w);
      switch (k[0]) {
        case '^': layer_ = layer_ ? 0 : 1; break;
        case '#': if (row_ == 3) { layer_ = 2; break; } into_->type(k); break;
        case 'a': if (row_ == 3) { layer_ = 0; break; } into_->type(k); break;
        case '<': into_->rub(); break;
        case '>': into_->done(); break;
        default: into_->type(k); if (layer_ == 1) layer_ = 0; break;
      }
      if (into_->stage() == stage() && !into_->focused()) stage()->focus(into_);
      fire();
    }
    row_ = col_ = -1;
    dirty();
  } else if (t.kind == Touch::Cancel) { row_ = col_ = -1; dirty(); }
  return true;
}
void Keyboard::draw(Canvas& c) {
  const Theme& t = theme();
  Fix h = Fix(r_.h) / Fix(rows()), gap = t.mono ? 1 : 2.5;
  int z = within((h * Fix(0.46)).nearest(), 7, 30);
  for (int row = 0; row < rows(); row++) {
    if (!c.sees(Rect(0, (h * Fix(row)).floor(), r_.w, h.ceil() + 1))) continue;
    for (int i = 0; i < keys(row); i++) {
      char k[2];
      Fix x, w;
      key(row, i, k, x, w);
      Fix y = h * Fix(row) + gap, kw = w - gap - gap, kh = h - gap - gap;
      x += gap;
      bool on = row == row_ && i == col_, last = row == 3 && layer_ < 3, special = k[0] == '^' || k[0] == '<' || (last && (k[0] == '#' || k[0] == 'a')), done = k[0] == '>';
      Fix r = t.mono ? Fix(1) : least(Fix(7), kh * Fix(0.22));
      Color ink = t.ink;
      if (t.mono) { if (on) { c.rect(x, y, kw, kh, r, t.ink); ink = t.back; } }
      else { c.rect(x, y, kw, kh, r, on ? t.accent : done ? t.accent : special ? t.track : t.card); if (on || done) ink = t.onAccent; }
      Rect box(x.nearest(), y.nearest(), kw.nearest(), kh.nearest());
      Fix cx = x + kw / Fix(2), cy = y + kh / Fix(2), u = Fix(z) * Fix(0.34), th = t.mono ? 1 : 1.8;
      if (k[0] == '^') { auto arrow = [&](Pen& p) { p.move(cx, cy - u); p.line(cx + u, cy); p.line(cx + u * Fix(0.45), cy); p.line(cx + u * Fix(0.45), cy + u); p.line(cx - u * Fix(0.45), cy + u); p.line(cx - u * Fix(0.45), cy); p.line(cx - u, cy); p.close(); }; if (layer_ == 1) c.path(arrow, ink); else c.stroke(arrow, th, ink); }
      else if (k[0] == '<') { c.stroke([&](Pen& p) { p.move(cx - u * Fix(1.4), cy); p.line(cx - u * Fix(0.6), cy - u * Fix(0.8)); p.line(cx + u * Fix(1.2), cy - u * Fix(0.8)); p.line(cx + u * Fix(1.2), cy + u * Fix(0.8)); p.line(cx - u * Fix(0.6), cy + u * Fix(0.8)); p.close(); }, th, ink); Fix q = u * Fix(0.3), m = cx + u * Fix(0.3); c.line(m - q, cy - q, m + q, cy + q, th, ink); c.line(m - q, cy + q, m + q, cy - q, th, ink); }
      else if (done) c.stroke([&](Pen& p) { p.move(cx - u, cy); p.line(cx - u * Fix(0.2), cy + u * Fix(0.8)); p.line(cx + u, cy - u * Fix(0.7)); }, th + Fix(0.4), ink);
      else if (k[0] == ' ') c.line(cx - kw / Fix(6), cy + u * Fix(0.6), cx + kw / Fix(6), cy + u * Fix(0.6), th, t.mono ? ink : t.soft);
      else c.text(last && k[0] == '#' ? "123" : last && k[0] == 'a' ? "abc" : k, box, TextStyle(*t.text, last && (k[0] == '#' || k[0] == 'a') ? z * 7 / 10 : z, ink, Align::Center));
    }
  }
}

/* ---- names, tables and lists that open ---- */

void Tabs::set(int i) {
  if (i == chosen_ || i < 0 || i >= n_) return;
  if (groups_[chosen_]) groups_[chosen_]->hide();
  if (groups_[i]) groups_[i]->show();
  chosen_ = uint8_t(i);
  at_.to(i, 260);
  dirty();
}
bool Tabs::press(Press p) { int was = chosen_; if (up(p)) set(chosen_ + 1); else if (down(p)) set(chosen_ - 1); else return false; if (was != chosen_) fire(); return true; }
bool Tabs::touch(const Touch& t) {
  if (t.kind == Touch::Click) { int was = chosen_; set(within(int(int32_t(t.x) * n_ / most<int>(r_.w, 1)), 0, n_ - 1)); if (was != chosen_) fire(); }
  return true;
}
void Tabs::draw(Canvas& c) {
  const Theme& t = theme();
  Fix w = Fix(r_.w) / Fix(n_), thick = t.mono ? 1 : 3;
  int z = least<int>(t.size, r_.h * 6 / 10);
  c.rect(0, 0, r_.w, r_.h, 0, t.card);
  for (int i = 0; i < n_; i++) {
    int far = least<int>(size((at_ - Fix(i)).v), 255);
    TextStyle s(*t.text, z, t.mono ? t.ink : mix(t.accent, t.soft, uint8_t(far)), Align::Center);
    s.wrap(w.floor() - 4, 1);
    c.text(names_[i], Rect((w * Fix(i)).nearest() + 2, 0, w.floor() - 4, r_.h), s);
  }
  c.rect(w * at_, low_ ? Fix(0) : Fix(r_.h) - thick, w, thick, 0, t.mono ? t.ink : t.accent);
}

bool Table::press(Press p) {
  int was = top_, h = tall();
  if (p == Press::Down || p == Press::Next) top_ = int16_t(least(top_ + h, over())); else if (p == Press::Up || p == Press::Back) top_ = int16_t(most(top_ - h, 0)); else return false;
  if (top_ == was) return false;
  dirty();
  return true;
}
bool Table::touch(const Touch& t) {
  if (t.kind == Touch::Down) grip_ = int16_t(top_ + t.dy);
  else if (t.kind == Touch::Drag) { int y = within(grip_ - t.dy, 0, over()); if (y != top_) { top_ = int16_t(y); dirty(); } }
  return false;
}
void Table::draw(Canvas& c) {
  const Theme& t = theme();
  int h = tall(), end = over(), in = t.mono ? 3 : 12, z = least<int>(t.size, h * 7 / 10);
  Fix r = t.mono ? Fix(0) : Fix(least(round_ < 0 ? int(t.round) : int(round_), r_.h / 2));
  c.rect(0, 0, r_.w, r_.h, r, t.card);
  Canvas::State all = c.save();
  // The heading is drawn last and keeps its place.
  for (int k = 0; k < rows_; k++) {
    int row = head_ ? (k + 1) % rows_ : k;
    bool title = head_ && row == 0;
    int y = title ? 0 : row * h - top_;
    if (!c.sees(Rect(0, y, r_.w, h))) continue;
    if (title) { c.rect(0, 0, r_.w, h, r, r, 0, 0, t.card); c.hline(0, h - 1, r_.w, t.line); } else c.clip(Rect(0, head_ ? h : 0, r_.w, r_.h - (head_ ? h : 0)));
    int x = 0;
    for (int i = 0; i < columns_; i++) {
      int w = widths_ ? widths_[i] : r_.w * (i + 1) / columns_ - r_.w * i / columns_;
      TextStyle s(title ? *t.strong : *t.text, z, t.ink);
      s.wrap(w - 2 * in, 1);
      if (const char* text = cells_[row * columns_ + i]) c.text(text, Rect(x + in, y, w - 2 * in, h), s);
      x += w;
    }
    if (!title && row < rows_ - 1) c.hline(in, y + h - 1, r_.w - 2 * in, t.line);
    c.restore(all);
  }
  if (end && !t.mono) { int bar = most(16, int(int32_t(r_.h) * r_.h / (r_.h + end))); c.rect(r_.w - 4, int32_t(r_.h - bar) * top_ / end, 3, bar, 1.5, Paint(t.ink).fade(70)); }
}

void Dropdown::draw(Canvas& c) {
  const Theme& t = theme();
  Fix r = corner();
  int z = least<int>(t.size, r_.h * 6 / 10), in = t.mono ? 4 : least(r_.h * 3 / 8, 16);
  c.rect(0, 0, r_.w, r_.h, r, t.card);
  c.frame(0, 0, r_.w, r_.h, r, 1, t.mono ? t.ink : t.line);
  Fix u = Fix(z) * Fix(0.32), x = Fix(r_.w - in) - u - u, y = Fix::raw(r_.h * 128L) - u / Fix(2);
  c.stroke([&](Pen& p) { p.move(x, y); p.line(x + u, y + u); p.line(x + u + u, y); }, t.mono ? 1 : most(Fix(z) * Fix(0.11), Fix(1.5)), t.mono ? t.ink : t.soft);
  TextStyle s(*t.text, z, t.ink);
  s.wrap(x.floor() - in - 6, 1);
  c.text(names_[chosen_], Rect(in, 0, s.width, r_.h), s);
}
void Dropdown::open() { list_.open(); }
void Dropdown::List::open() {
  Stage& s = *stage();
  Rect from = of_.onScreen();
  theme(of_.theme());
  r_ = s.area();
  at_ = of_.chosen_;
  int row = from.h, room = most<int>(r_.h - from.bottom(), from.y) - 8, h = least(of_.n_ * row, most(room, row));
  bool below = r_.h - from.bottom() >= from.y || r_.h - from.bottom() - 8 >= of_.n_ * row;
  box_ = Rect(from.x, below ? least(from.bottom() + 4, r_.h - h) : most(from.y - 4 - h, 0), from.w, h);
  top_ = int16_t(within(at_ * row - (h - row) / 2, 0, of_.n_ * row - h));
  going_ = false;
  show();
  in_.set(0);
  in_.to(256, 200);
  bool keys = s.focused() != nullptr;
  s.ask(static_cast<Page*>(parent()));
  s.focus(keys ? this : nullptr);
  dirty();
}
void Dropdown::List::close(int chosen) {
  if (going_) return;
  going_ = true;
  in_.to(0, 140);
  if (chosen >= 0 && chosen != of_.chosen_) { of_.set(chosen); of_.fire(); }
}
bool Dropdown::List::press(Press p) {
  int row = of_.r_.h, was = at_;
  if (p == Press::Enter) { close(at_); return true; }
  if (up(p)) at_ = uint8_t(least(at_ + 1, of_.n_ - 1)); else if (down(p)) at_ = uint8_t(most(at_ - 1, 0)); else return true;
  if (at_ * row < top_) top_ = int16_t(at_ * row); else if ((at_ + 1) * row > top_ + box_.h) top_ = int16_t((at_ + 1) * row - box_.h);
  if (at_ != was) dirty(box_);
  return true;
}
bool Dropdown::List::touch(const Touch& t) {
  int row = of_.r_.h;
  if (t.kind == Touch::Down) grip_ = int16_t(top_ + t.dy);
  else if (t.kind == Touch::Drag) { int y = within(grip_ - t.dy, 0, of_.n_ * row - box_.h); if (y != top_) { top_ = int16_t(y); dirty(box_); } }
  else if (t.kind == Touch::Click) close(box_.has(t.x, t.y) ? within((t.y - box_.y + top_) / row, 0, of_.n_ - 1) : -1);
  return true;
}
void Dropdown::List::tick(uint32_t t) {
  if (in_.step(t)) dirty(box_.grown(24));
  if (going_ && !in_.busy()) { going_ = false; Stage& s = *stage(); bool keys = s.focused() != nullptr; s.ask(nullptr); if (keys) s.focus(&of_); show(false); }
}
void Dropdown::List::draw(Canvas& c) {
  const Theme& t = theme();
  int row = of_.r_.h, z = least<int>(t.size, row * 6 / 10), in = t.mono ? 4 : least(row * 3 / 8, 16);
  Fix r = t.mono ? Fix(2) : Fix(least(of_.corner(), row / 2));
  if (!t.mono) { c.fade(uint8_t(within(in_.get().nearest(), 0, 255))); c.shadow(box_.x, box_.y + 5, box_.w, box_.h, r, 16, Paint(0x000000).fade(60)); }
  c.rect(box_.x, box_.y, box_.w, box_.h, r, t.card);
  Canvas::State s = c.save();
  c.clip(box_.grown(-1));
  for (int i = 0; i < of_.n_; i++) {
    int y = box_.y + i * row - top_;
    if (!c.sees(Rect(box_.x, y, box_.w, row))) continue;
    bool on = i == at_;
    if (on) c.rect(box_.x + 3, y + 3, box_.w - 6, row - 6, most(r - Fix(3), Fix(2)), t.mono ? Paint(t.ink) : Paint(t.accent).fade(40));
    TextStyle style(on ? *t.strong : *t.text, z, on ? t.mono ? t.back : t.accent : t.ink);
    style.wrap(box_.w - 2 * in, 1);
    c.text(of_.names_[i], Rect(box_.x + in, y, box_.w - 2 * in, row), style);
  }
  c.restore(s);
  c.frame(box_.x, box_.y, box_.w, box_.h, r, 1, t.line);
}

}  // namespace epx
