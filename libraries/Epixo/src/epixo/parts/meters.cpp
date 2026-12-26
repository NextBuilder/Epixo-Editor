#include "meters.h"

namespace epx {

void Progress::draw(Canvas& c) {
  const Theme& t = theme();
  bool flat = r_.w >= r_.h;
  Fix L = flat ? r_.w : r_.h, W = flat ? r_.h : r_.w, r = round_ < 0 ? W / Fix(2) : least(Fix(round_), W / Fix(2)), f = L * part();
  Paint fill = flat ? linear(0, 0, L, 0, a(), b()) : linear(0, L, 0, 0, a(), b());
  if (pieces_) {
    Fix gap = most(W * Fix(0.25), Fix(2)), one = (L + gap) / Fix(pieces_) - gap;
    r = least(r, one / Fix(2));
    for (int i = 0; i < pieces_; i++) {
      Fix at = (one + gap) * Fix(i);
      bool on = part() * Fix(pieces_) > Fix(i) + Fix(0.001);
      if (t.mono && !on) { if (flat) c.frame(at, 0, one, W, r, 1, t.ink); else c.frame(0, L - at - one, W, one, r, 1, t.ink); continue; }
      Paint p = on ? fill : Paint(t.track);
      if (flat) c.rect(at, 0, one, W, r, p); else c.rect(0, L - at - one, W, one, r, p);
    }
    return;
  }
  if (t.mono) c.frame(0, 0, r_.w, r_.h, r, 1, t.ink); else c.rect(0, 0, r_.w, r_.h, r, t.track);
  if (f.v <= 0) return;
  // The fill stays round at both ends, even when it is short.
  Canvas::State s = c.save();
  if (f < r + r) { if (flat) c.clip(Rect(0, 0, f.ceil(), r_.h)); else c.clip(Rect(0, (L - f).floor(), r_.w, f.ceil())); f = r + r; }
  if (flat) c.rect(0, 0, f, W, r, fill); else c.rect(0, L - f, W, f, r, fill);
  c.restore(s);
  if (busy_ && !t.mono) {
    Fix w = L * Fix(0.35), x = (f + w) * Fix::raw(run_ >> 8) - w;
    c.clip(flat ? Rect(0, 0, f.floor(), r_.h) : Rect(0, (L - f).ceil(), r_.w, f.floor()));
    Color light = mix(b(), 0xFFFFFF, 150);
    const Stop glow[] = {{0, a()}, {128, light}, {255, a()}};
    (void)glow;
    if (flat) c.rect(x, W * Fix(0.2), w, W * Fix(0.6), W * Fix(0.3), Paint(light).fade(110)); else c.rect(W * Fix(0.2), L - x - w, W * Fix(0.6), w, W * Fix(0.3), Paint(light).fade(110));
  }
}

/* ---- gauges ---- */

bool Gauge::press(Press p) {
  if (!knob_) return false;
  Fix s = (hi_ - lo_) / Fix(50), was = value();
  if (p == Press::Next || p == Press::Right || p == Press::Up) set(was + s, 120); else if (p == Press::Back || p == Press::Left || p == Press::Down) set(was - s, 120); else return false;
  if (value() != was) fire();
  return true;
}
bool Gauge::touch(const Touch& t) {
  if (!knob_ || (t.kind != Touch::Down && t.kind != Touch::Drag)) return knob_;
  int32_t a = int32_t(bearing(t.x * 2 - r_.w, t.y * 2 - r_.h)) * 45 / 32, all = (to_ - from_).v;  // 1/256 of a degree
  a = (a - from_.v) % (360 * 256L);
  if (a < 0) a += 360 * 256L;
  // In the gap at the bottom the nearer end wins.
  if (a > all) a = a - all < 360 * 256L - a ? all : 0;
  Fix was = value(), v = lo_ + Fix::raw(int32_t(int64_t((hi_ - lo_).v) * a / all));
  // Sliding across the gap does not jump from one end to the other.
  if (t.kind == Touch::Drag && size((v - was).v) > (hi_ - lo_).v / 2) return true;
  set(v, t.kind == Touch::Down ? 160 : 40);
  if (value() != was) fire();
  return true;
}
// Only the part of the arc that changes is drawn again.
void Gauge::changed() {
  Fix a = from_ + (to_ - from_) * part(), b = shown_;
  shown_ = a;
  if (needle_ || size((a - b).v) > 90 * 256L) { dirty(); return; }
  if (a > b) { Fix t = a; a = b; b = t; }
  BoundsPen p;
  Fix r = Fix::raw(r_.w * 128L);
  p.move(r + r * Fix::raw(cosine(a) >> 8), r + r * Fix::raw(sine(a) >> 8));
  p.arc(r, r, r, a, b);
  Fix in = r - width();
  p.line(r + in * Fix::raw(cosine(a) >> 8), r + in * Fix::raw(sine(a) >> 8));
  p.line(r + in * Fix::raw(cosine(b) >> 8), r + in * Fix::raw(sine(b) >> 8));
  // Gradients that follow the value touch the whole arc only when it is short, so the ends and their light are enough.
  dirty(p.box().grown(width().ceil() + blur() + 2).both(spread()));
}
void Gauge::draw(Canvas& c) {
  const Theme& t = theme();
  Fix r = Fix::raw(r_.w * 128L), w = width(), end = from_ + (to_ - from_) * part();
  bool full = (to_ - from_).v >= 360 * 256L;
  shown_ = end;
  // On a full ring the colours leave a little room before the start, so its round end keeps the first colour.
  Fix room = full ? (w / Fix(2) + Fix(blur())) * Fix(115) / r : Fix(0);
  Paint p = sweep(r, r, from_, most(to_ - room, from_ + Fix(1)), a(), b());
  if (stops_) { p.stops = stops_; p.count = count_; }
  if (t.mono) {
    // A thin line shows the rest of the way.
    if (full) c.ring(r, r, r - w / Fix(2) + Fix(0.5), 1, t.ink); else c.arc(r, r, r - w / Fix(2) + Fix(0.5), 1, from_, to_, t.ink);
  } else {
    // On dark screens the empty part is the same colour with the light off.
    Paint rest = t.back.light() < 60 ? p.fade(60) : Paint(t.track);
    if (full) c.ring(r, r, r, w, rest); else c.arc(r, r, r, w, from_, to_, rest, cap_);
  }
  if (part().v > 0) {
    if (int g = blur()) c.glowArc(r, r, r, w, from_, end, g, p.fade(110));
    c.arc(r, r, r, w, from_, end, t.mono ? Paint(t.ink) : p, full && part() >= Fix(1) ? Cap::Round : cap_);
  }
  for (int i = 0; i <= ticks_ && ticks_; i++) {
    if (full && i == ticks_) break;
    bool big = big_ && i % big_ == 0;
    Fix ang = from_ + (to_ - from_) * Fix(i) / Fix(ticks_), o = r - w - Fix(r_.w) * Fix(0.03), n = o - Fix(r_.w) * Fix(big ? 0.06 : 0.035), cs = Fix::raw(cosine(ang) >> 8), sn = Fix::raw(sine(ang) >> 8);
    c.line(r + o * cs, r + o * sn, r + n * cs, r + n * sn, big ? 2 : 1, ang <= end ? t.ink : t.mono ? t.ink : t.soft);
  }
  if (needle_) {
    Fix cs = Fix::raw(cosine(end) >> 8), sn = Fix::raw(sine(end) >> 8), l = r - w - Fix(r_.w) * Fix(0.05), h = Fix(r_.w) * Fix(0.022), back = Fix(r_.w) * Fix(0.06);
    c.path([&](Pen& q) { q.move(r + l * cs, r + l * sn); q.line(r - back * cs - h * sn, r - back * sn + h * cs); q.line(r - back * cs + h * sn, r - back * sn - h * cs); q.close(); }, t.ink);
    c.circle(r, r, h + h, t.ink);
    c.circle(r, r, h, t.mono ? t.back : a());
  }
  if (knob_) {
    Fix m = r - w / Fix(2), x = r + m * Fix::raw(cosine(end) >> 8), y = r + m * Fix::raw(sine(end) >> 8), k = w * Fix(pressed() || focused() ? 0.42 : 0.3);
    c.circle(x, y, k, t.mono ? t.back : Color(0xFFFFFF));
  }
}

void Donut::draw(Canvas& c) {
  const Theme& t = theme();
  Fix r = Fix::raw(r_.w * 128L), w = thick_.v ? thick_ : Fix(r_.w) * Fix(0.16), sum = 0, at = -90;
  for (int i = 0; i < n_; i++) sum += slices_[i].value;
  if (sum.v <= 0) { c.ring(r, r, r, w, t.track); return; }
  // Flat ends with a small gap between the parts.
  Fix all = Fix(360) * grow_ / Fix(1000), gap = n_ > 1 ? Fix(2) : Fix(0);
  for (int i = 0; i < n_; i++) {
    Fix a = all * (slices_[i].value / sum);
    if (a > gap) c.arc(r, r, r, w, at + gap / Fix(2), at + a - gap / Fix(2), slices_[i].color, Cap::Flat);
    at += a;
  }
}

void LevelBar::draw(Canvas& c) {
  const Theme& t = theme();
  Fix h = Fix(r_.h) * Fix(0.42), y = Fix(r_.h) - h, r = h / Fix(2), x = Fix(r_.w) * part();
  Paint p = linear(0, 0, r_.w, 0, a(), b());
  if (stops_) { p.stops = stops_; p.count = count_; }
  int n = most<int>(zones_, 1);
  Fix gap = 3, one = (Fix(r_.w) + gap) / Fix(n) - gap;
  for (int i = 0; i < n; i++) {
    Fix at = (one + gap) * Fix(i), l = i ? Fix(1) : r, e = i == n - 1 ? r : Fix(1);
    if (t.mono) c.frame(at, y, one, h, n > 1 ? Fix(1) : r, 1, t.ink); else c.rect(at, y, one, h, l, e, e, l, p);
  }
  Fix m = Fix(r_.h) * Fix(0.24);
  c.triangle(x - m, 0, x + m, 0, x, m * Fix(1.35), t.ink);
  if (t.mono) c.rect(0, y, x, h, r, t.ink);
  else { c.circle(x, y + r, r + Fix(2.5), t.card); c.circle(x, y + r, r, p.stops ? Paint(p.at(uint8_t(within(x.v / most<int>(r_.w, 1), int32_t(0), int32_t(255))))) : Paint(mix(a(), b(), uint8_t(within(part().v, int32_t(0), int32_t(255)))))); }
}

void Battery::draw(Canvas& c) {
  const Theme& t = theme();
  Fix cap = most(Fix(r_.w) * Fix(0.06), Fix(2)), w = Fix(r_.w) - cap - Fix(1), h = r_.h, r = h * Fix(0.3), th = most(h * Fix(0.08), Fix(1)), in = th + most(h * Fix(0.08), Fix(1));
  Color edge = t.mono ? t.ink : mix(t.soft, t.ink, 60);
  c.frame(0, 0, w, h, r, th, edge);
  c.rect(w + Fix(1), h * Fix(0.32), cap, h * Fix(0.36), 0, cap / Fix(2), cap / Fix(2), 0, edge);
  Fix part_ = part();
  Color level = own_ ? a_ : charging_ ? t.good : part_ <= Fix(0.1) ? t.bad : part_ <= Fix(0.2) ? t.warn : t.good;
  Fix room = w - in - in, f = room * part_, ri = most(r - in, Fix(1));
  if (f.v > 0) {
    c.rect(in, in, most(f, ri), h - in - in, ri, t.mono ? t.ink : level);
    if (charging_ && !t.mono) { Fix x = f * Fix::raw(run_ >> 8); c.clip(Rect(in.nearest(), 0, f.ceil(), r_.h)); c.rect(in + x - room / Fix(4), in, room / Fix(4), h - in - in, ri, Paint(0xFFFFFF).fade(uint8_t(70 - (run_ >> 10)))); c.clip(Rect(0, 0, r_.w, r_.h)); }
  }
  if (charging_) {
    Fix x = w / Fix(2), y = h / Fix(2), k = h * Fix(0.32);
    auto bolt = [&](Pen& p) { p.move(x + k * Fix(0.25), y - k); p.line(x - k * Fix(0.62), y + k * Fix(0.18)); p.line(x - k * Fix(0.04), y + k * Fix(0.18)); p.line(x - k * Fix(0.25), y + k); p.line(x + k * Fix(0.62), y - k * Fix(0.18)); p.line(x + k * Fix(0.04), y - k * Fix(0.18)); p.close(); };
    if (h > Fix(9)) { c.stroke(bolt, k * Fix(0.5), t.mono ? t.back : t.card); c.path(bolt, t.ink); }
  }
}

void Signal::draw(Canvas& c) {
  const Theme& t = theme();
  Fix gap = Fix(r_.w) * Fix(0.1), w = (Fix(r_.w) + gap) / Fix(n_) - gap;
  for (int i = 0; i < n_; i++) {
    Fix h = Fix(r_.h) * Fix(i + 1 + 0) / Fix(n_), x = (w + gap) * Fix(i), y = Fix(r_.h) - h, r = least(w / Fix(3), Fix(3));
    if (i < on_) c.rect(x, y, w, h, r, t.ink); else if (t.mono) c.rect(x, Fix(r_.h) - Fix(1), w, 1, t.ink); else c.rect(x, y, w, h, r, t.track);
  }
}

void Spinner::draw(Canvas& c) {
  const Theme& t = theme();
  Color k = own_ ? color_ : t.accent;
  Fix r = Fix::raw(r_.w * 128L), w = most(Fix(r_.w) * Fix(0.11), Fix(1.5));
  uint16_t p = phase(t_, 1100);
  if (look_ == Arc) {
    Fix turn = Fix::raw(int32_t(p) * 45 / 32);
    int32_t open = (65536 - cosine(Fix::raw(int32_t(phase(t_, 1700)) * 45 / 32))) / 2;
    if (!t.mono) c.ring(r, r, r, w, t.track);
    Fix len = Fix::raw(40 * 256L + mul16(open, 230 * 256L));
    c.arc(r, r, r, w, turn - len / Fix(2), turn + len / Fix(2), k);
  } else if (look_ == Dots) {
    Fix d = Fix(r_.w) * Fix(0.13);
    for (int i = 0; i < 3; i++) {
      int32_t s = sine(Fix::raw(int32_t(uint16_t(p - i * 9000)) * 45 / 32));
      Fix lift = s > 0 ? Fix::raw(mul16(s, r_.w * 38)) : Fix(0);
      c.circle(d + (r - d) * Fix(i), r + d - lift, d, Paint(k).fade(uint8_t(t.mono ? 255 : 120 + mul16(most<int32_t>(s, 0), 135))));
    }
  } else {
    int lead = p * 12 / 65536;
    for (int i = 0; i < 12; i++) {
      Fix a = i * 30, cs = Fix::raw(cosine(a) >> 8), sn = Fix::raw(sine(a) >> 8), in = r * Fix(0.52), out = r - w * Fix(0.45);
      int age = (lead - i + 12) % 12;
      if (t.mono && age > 7) continue;
      c.line(r + in * cs, r + in * sn, r + out * cs, r + out * sn, w * Fix(0.9), Paint(own_ ? k : t.ink).fade(uint8_t(t.mono ? 255 : most(40, 255 - age * 21))));
    }
  }
}

/* ---- charts ---- */

void ChartBase::fit(bool at_once) {
  if (fixed_) { l_.set(lo_); h_.set(hi_); return; }
  Fix a = get(0), b = a;
  for (int i = 1; i < count_; i++) { a = least(a, get(i)); b = most(b, get(i)); }
  Fix room = most((b - a) * Fix(0.12), Fix(0.5));
  a = a - room; b = b + room;
  if (look_ == Bars && a > Fix(0)) a = 0;
  if (at_once) { l_.set(a); h_.set(b); } else { if (l_.goal() != a) l_.to(a, 300); if (h_.goal() != b) h_.to(b, 300); }
}
void ChartBase::add(Fix v) {
  if (count_ < room_) points_[(head_ + count_++) % room_] = v;
  else { points_[head_] = v; head_ = int16_t((head_ + 1) % room_); slide_.set(256); slide_.to(0, 220, Ease::Linear); }
  fit(count_ < 3);
  dirty();
}
void ChartBase::draw(Canvas& c) {
  const Theme& t = theme();
  Color a = own_ ? a_ : t.accent, b = own_ ? b_ : t.accent2;
  for (int i = 0; i < grid_; i++) {
    int y = grid_ < 2 ? r_.h / 2 : (r_.h - 1) * i / (grid_ - 1);
    if (t.mono) for (int x = 0; x < r_.w; x += 4) c.pixel(x, y, t.ink); else c.hline(0, y, r_.w, t.line);
  }
  if (!count_) return;
  if (h_.get() == l_.get()) fit(true);
  Fix span = h_.get() - l_.get();
  if (span.v <= 0) span = 1;
  auto Y = [&](int i) { return Fix(r_.h) - Fix::raw(int32_t(int64_t((get(i) - l_.get()).v) * r_.h * 256L / span.v)); };
  Canvas::State s = c.save();
  if (look_ == Bars) {
    Fix gap = most(Fix(r_.w) / Fix(room_) * Fix(0.28), Fix(1)), w = (Fix(r_.w) + gap) / Fix(room_) - gap;
    c.clip(Rect(0, 0, r_.w, r_.h));
    for (int i = 0; i < count_; i++) {
      Fix x = (w + gap) * (Fix(i) + Fix::raw(slide_.get().v / 256)), y = within(Y(i), Fix(0), Fix(r_.h)), r = least(w / Fix(2), Fix(4));
      c.rect(x, y, w, Fix(r_.h) - y, r, r, 0, 0, t.mono ? Paint(t.ink) : linear(0, 0, 0, r_.h, b, a));
    }
    return;
  }
  Fix step = Fix(r_.w) / Fix(most(room_ - 1, 1)), shift = Fix::raw(int32_t(int64_t(step.v) * slide_.get().v / 65536));
  auto X = [&](int i) { return step * Fix(i) + shift; };
  if (look_ == Dots) { c.clip(spread()); for (int i = 0; i < count_; i++) c.circle(X(i), Y(i), thick_, a); return; }
  auto trace = [&](Pen& p) {
    p.move(X(0), Y(0));
    if (!smooth_ || count_ < 3) { for (int i = 1; i < count_; i++) p.line(X(i), Y(i)); return; }
    // The curve passes through the middle of every step, so it never swings past the points.
    for (int i = 1; i < count_ - 1; i++) p.quad(X(i), Y(i), Fix::raw((X(i).v + X(i + 1).v) / 2), Fix::raw((Y(i).v + Y(i + 1).v) / 2));
    p.line(X(count_ - 1), Y(count_ - 1));
  };
  c.clip(spread());
  if (slide_.get().v) c.clip(Rect(-3, -6, r_.w + 9, r_.h + 12));
  if (look_ == Area && !t.mono) {
    // The fill fades towards the bottom.
    Paint f = linear(0, 0, 0, r_.h, a, t.card);
    c.path([&](Pen& p) { trace(p); p.line(X(count_ - 1), r_.h); p.line(X(0), r_.h); p.close(); }, f.fade(90));
  }
  if (count_ > 1) c.stroke(trace, t.mono ? Fix(1) : thick_, t.mono ? Paint(t.ink) : linear(0, 0, r_.w, 0, a, b));
  if (tip_) {
    Fix x = X(count_ - 1), y = Y(count_ - 1);
    if (!t.mono) { if (t.glow) c.glow(x - thick_, y - thick_, thick_ + thick_, thick_ + thick_, thick_, 5, Paint(b).fade(170)); c.circle(x, y, thick_ * Fix(2), t.card); }
    c.circle(x, y, thick_ * Fix(1.35), t.mono ? t.ink : b);
  }
  c.restore(s);
}

/* ---- clock ---- */

void Clock::draw(Canvas& c) {
  const Theme& t = theme();
  Fix r = Fix::raw(r_.w * 128L);
  if (t.mono) c.ring(r, r, r, 1, t.ink); else c.circle(r, r, r, t.card);
  bool small = r_.w < 90;
  if (numbers_ && !small) {
    for (int i = 1; i <= 12; i++) {
      Fix a = i * 30 - 90, k = r * Fix(0.8), z = Fix(r_.w) * Fix(0.1);
      char b[4];
      write(b, i, 0);
      int x = (r + k * Fix::raw(cosine(a) >> 8)).nearest(), y = (r + k * Fix::raw(sine(a) >> 8)).nearest();
      c.text(b, Rect(x - 20, y - 20, 40, 40), TextStyle(*t.strong, z, t.ink, Align::Center));
    }
  } else for (int i = 0; i < (small ? 12 : 60); i++) {
    bool big = small || i % 5 == 0;
    Fix a = i * (small ? 30 : 6), cs = Fix::raw(cosine(a) >> 8), sn = Fix::raw(sine(a) >> 8), o = r * Fix(0.93), n = r * Fix(big ? 0.82 : 0.88);
    c.line(r + o * cs, r + o * sn, r + n * cs, r + n * sn, t.mono ? Fix(1) : r * Fix(big ? 0.025 : 0.012), big ? t.ink : t.soft);
  }
  auto hand = [&](Fix a, Fix l, Fix w, Color k, Fix back) { Fix cs = Fix::raw(cosine(a) >> 8), sn = Fix::raw(sine(a) >> 8); c.line(r - r * back * cs, r - r * back * sn, r + r * l * cs, r + r * l * sn, w, k); };
  Fix wide = most(r * Fix(0.055), Fix(t.mono ? 2 : 2.5));
  hand(Fix((h_ % 12) * 30 - 90) + Fix(m_) / Fix(2), 0.5, wide, t.ink, 0);
  hand(m_ * 6 - 90, 0.74, wide * Fix(0.8), t.ink, 0);
  if (s_ >= 0) hand(Fix(s_ * 6 - 96) + Fix::raw(beat_.get().v * 6 / 256), 0.8, most(r * Fix(0.018), Fix(1)), t.accent, 0.16);
  c.circle(r, r, wide * Fix(0.9), s_ >= 0 && !t.mono ? t.accent : t.ink);
}

}  // namespace epx
