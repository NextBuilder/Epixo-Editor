#include "screen.h"

namespace epx {

/* ---- components ---- */

Widget::Widget(Group& in, int x, int y, int w, int h) : r_(x, y, w, h), in_(&in) {
  Widget** p = &in.first_;
  while (*p) p = &(*p)->next_;
  *p = this;
}

void Widget::leave() {
  if (!in_) return;
  dirty();
  if (Stage* s = stage()) s->forget(this);
  for (Widget** p = &in_->first_; *p; p = &(*p)->next_) if (*p == this) { *p = next_; break; }
  in_ = nullptr;
}

Stage* Widget::stage() const {
  const Widget* w = this;
  while (w->in_) w = w->in_;
  // Only a page has no parent.
  Group* g = const_cast<Widget*>(w)->group();
  return g ? &static_cast<Page*>(g)->stage_ : nullptr;
}

const Theme& Widget::theme() const {
  for (const Widget* w = this; w; w = w->in_) if (w->theme_) return *w->theme_;
  return stage()->theme_;
}

Rect Widget::onScreen() const {
  Rect r = r_;
  for (const Group* g = in_; g; g = g->in_) r = r.moved(g->r_.x + g->ox_, g->r_.y + g->oy_);
  return r;
}

void Widget::dirty(const Rect& part) {
  if (part.empty() || !visible()) return;
  Rect r = part;
  if (mover_ && !mover_->matrix().plain()) {
    BoundsPen b;
    Matrix m = mover_->matrix();
    b.set(&m);
    b.rect(r.x, r.y, r.w, r.h);
    r = b.box().grown(1);
  }
  r = r.moved(r_.x, r_.y);
  const Widget* top = this;
  for (Group* g = in_; g; g = g->in_) {
    if (!g->visible()) return;
    r = r.moved(g->ox_, g->oy_);
    if (g->clips_) r = r.both(Rect(0, 0, g->r_.w, g->r_.h));
    r = r.moved(g->r_.x, g->r_.y);
    top = g;
  }
  Group* g = const_cast<Widget*>(top)->group();
  if (!g || top->in_) return;
  Page* p = static_cast<Page*>(g);
  Stage& s = p->stage_;
  if (s.from_) return;  // everything is drawn while pages change
  if (s.page_ == p || p->over_) s.dirty(r);
}

void Widget::place(int x, int y) { if (x == r_.x && y == r_.y) return; dirty(); r_.x = int16_t(x); r_.y = int16_t(y); dirty(); }
void Widget::resize(int w, int h) { dirty(); r_.w = int16_t(w); r_.h = int16_t(h); dirty(); }
void Widget::show(bool on) {
  if (on == visible()) return;
  if (!on) dirty();
  flags_ = uint8_t(on ? flags_ & ~Hidden : flags_ | Hidden);
  if (on) dirty();
}
void Widget::enable(bool on) { if (on == enabled()) return; flags_ = uint8_t(on ? flags_ & ~Off : flags_ | Off); dirty(); }
bool Widget::focused() const { Stage* s = stage(); return s && s->focus_ == this; }

void Group::children(Canvas& c) {
  for (Widget* w = first_; w; w = w->next_) {
    if (!w->visible()) continue;
    Canvas::State s = c.save();
    c.move(w->r_.x + ox_, w->r_.y + oy_);
    if (w->mover_) {
      c.transform(w->mover_->matrix());
      int a = w->mover_->alpha.get().nearest();
      if (a < 255) c.fade(uint8_t(within(a, 0, 255)));
    }
    if (c.sees(w->focused() ? w->spread().grown(5) : w->spread())) {
      if (!w->enabled()) c.fade(110);
      w->draw(c);
      if (w->focused() && w->corner() >= 0) {
        const Theme& t = w->theme();
        int k = w->corner();
        c.frame(-3, -3, w->r_.w + 6, w->r_.h + 6, k + 3, t.mono ? 1 : 2, t.accent);
      }
    }
    c.restore(s);
  }
}

void Group::tick(uint32_t t) {
  for (Widget *w = first_, *n; w; w = n) {
    n = w->next_;
    if (!w->visible()) continue;
    if (w->mover_) {
      if (w->mover_->step(t)) w->dirty();
    }
    w->tick(t);
  }
}

void Mover::to(Fix x, Fix y, Fix size, int opacity, Fix degrees, uint16_t ms, Ease e, uint16_t wait) {
  dx.to(x, ms, e, wait); dy.to(y, ms, e, wait); scale.to(size, ms, e, wait); turn.to(degrees, ms, e, wait);
  alpha.to(opacity, ms, Ease::Out, wait);
}
Matrix Mover::matrix() const {
  Matrix m = Matrix::move(dx, dy);
  Fix cx = Fix::raw(w_.r_.w * 128L), cy = Fix::raw(w_.r_.h * 128L);
  if (turn.get().v) m = m * Matrix::turn(turn, cx, cy);
  if (scale.get() != Fix(1)) { float k = most(scale.get().real(), 0.01f); m = m * Matrix::scale(k, k, cx, cy); }
  return m;
}
bool Mover::step(uint32_t t) {
  if (!dx.busy() && !dy.busy() && !scale.busy() && !turn.busy() && !alpha.busy()) return false;
  w_.dirty();  // where it was
  bool a = dx.step(t), b = dy.step(t), c = scale.step(t), d = turn.step(t), e = alpha.step(t);
  return a || b || c || d || e;
}

/* ---- pages ---- */

Page::Page(Stage& s, bool over) : stage_(s), over_(over) {
  r_ = s.area();
  if (over) { Page** p = &s.top_; while (*p) p = &(*p)->above_; *p = this; } else if (!s.page_) s.page_ = this;
}
Page::~Page() {
  if (stage_.page_ == this) stage_.page_ = nullptr;
  if (stage_.from_ == this) stage_.from_ = nullptr;
  if (stage_.ask_ == this) stage_.ask_ = nullptr;
  for (Page** p = &stage_.top_; *p; p = &(*p)->above_) if (*p == this) { *p = above_; break; }
}
bool Page::current() const { return stage_.page_ == this; }
void Page::draw(Canvas& c) {
  if (over_) { children(c); return; }
  if (painted_) c.fill(paint_); else c.fill(theme().back);
  if (drawing_) { Canvas::State s = c.save(); drawing_(c); c.restore(s); }
  children(c);
}

/* ---- the stage ---- */

bool Stage::begin() {
  bool ok = d_.begin();
  if (d_.slow()) still = true;
  if (touch_) ok = touch_->begin() && ok;
  for (KeyInput* k = keys_; k; k = k->next_) k->begin();
  used_ = second_ = now();
  fit();
  if (page_ && page_->shown_) page_->shown_();
  return ok;
}

void Stage::rotate(uint8_t quarters) {
  d_.rotate(quarters);
  if (touch_) touch_->rotate(quarters);
  fit();
}

void Stage::scale(Fix times) {
  zoom_ = most(times, Fix(0.25f));
  fit();
}

// The display may have a new size.
void Stage::fit() {
  count_ = 0;
  if (page_) page_->r_ = area();
  for (Page* p = top_; p; p = p->above_) p->r_ = area();
  dirty();
}

void Stage::show(Page& p, Go go, uint16_t ms) {
  p.r_ = area();
  if (page_ == &p) return;
  focus_ = nullptr; turning_ = false; held_ = nullptr;
  if (still || !page_ || !ms || (go == Go::Fade && !spare_)) go = Go::Cut;
  from_ = go == Go::Cut ? nullptr : page_;
  page_ = &p;
  go_ = go;
  if (from_) { way_.set(0); way_.to(1000, ms, go == Go::Fade || go == Go::Zoom ? Ease::InOut : Ease::Out); }
  dirty();
  if (p.shown_) p.shown_();
}

static int32_t area(const Rect& r) { return int32_t(r.w) * r.h; }

void Stage::dirty(const Rect& part) {
  Rect r = part.both(area());
  if (r.empty()) return;
  if (zoom_ != Fix(1)) {
    int32_t z = zoom_.v;
    int l = int(r.x * z >> 8), t = int(r.y * z >> 8);
    r = Rect(l, t, int((r.right() * z + 255) >> 8) - l, int((r.bottom() * z + 255) >> 8) - t);
    // What is left over at the edge of the display belongs to the last part.
    if (part.right() >= width()) r.w = d_.width() - r.x;
    if (part.bottom() >= height()) r.h = d_.height() - r.y;
  }
  int kx = d_.stepX(), ky = d_.stepY(), sx = d_.shiftX(), sy = d_.shiftY(), l = (most(int(r.x), 0) + sx) / kx * kx - sx, t = (most(int(r.y), 0) + sy) / ky * ky - sy;
  r = Rect(l, t, least((r.right() + sx + kx - 1) / kx * kx - sx, d_.width()) - l, least((r.bottom() + sy + ky - 1) / ky * ky - sy, d_.height()) - t);
  // Parts that touch, or nearly do, are cheaper to draw as one.
  for (uint8_t i = 0; i < count_;) {
    Rect u = parts_[i].around(r);
    if (epx::area(u) <= epx::area(parts_[i]) + epx::area(r) + 256) { r = u; parts_[i] = parts_[--count_]; i = 0; } else i++;
  }
  if (count_ == PARTS) {
    uint8_t best = 0;
    int32_t least_ = INT32_MAX;
    for (uint8_t i = 0; i < count_; i++) { int32_t more = epx::area(parts_[i].around(r)) - epx::area(parts_[i]); if (more < least_) { least_ = more; best = i; } }
    r = parts_[best].around(r);
    parts_[best] = r;
    return;
  }
  parts_[count_++] = r;
}

void Stage::strips(Rect r, const Painter& p) {
  if (r.empty()) return;
  // A one-colour strip packs sixteen pixels where a colour strip holds one.
  int32_t room = d_.mono() ? int32_t(size_) * 16 : int32_t(size_);
  if (d_.flow() != Display::Anywhere) {
    // The whole picture in lines, starting at the edge the display wants first.
    bool side = d_.flow() == Display::FromLeft || d_.flow() == Display::FromRight, back = d_.flow() == Display::FromRight || d_.flow() == Display::FromBottom;
    int w = d_.width(), h = d_.height(), all = side ? w : h, lines = int(room / (side ? h : w));
    for (int i = 0, n; lines && i < all; i += n) {
      n = least(lines, all - i);
      int at = back ? all - i - n : i;
      strip(side ? Rect(at, 0, n, h) : Rect(0, at, w, n), p);
    }
    return;
  }
  int step = d_.stepY(), wide = r.w;
  if (int32_t(wide) * step > room) wide = int(room / step) / d_.stepX() * d_.stepX();
  int tall = int(room / wide) / step * step;
  for (int y = r.y; y < r.bottom(); y += tall)
    for (int x = r.x; x < r.right(); x += wide) strip(Rect(x, y, least(wide, r.right() - x), least(tall, r.bottom() - y)), p);
}

void Stage::strip(const Rect& band, const Painter& p) {
  Canvas c;
  if (d_.mono()) {
    memset(buffer_, 0, size_t(band.w) * ((band.h + 7) / 8));
    c.aim(reinterpret_cast<uint8_t*>(buffer_), band);
    if (zoom_ != Fix(1)) c.transform(Matrix(zoom_.v * 256, 0, 0, zoom_.v * 256, 0, 0));
    p.paint(c);
    d_.push(band, reinterpret_cast<const uint8_t*>(buffer_));
  } else {
    c.aim(buffer_, band, spare_, spareSize_);
    if (zoom_ != Fix(1)) c.transform(Matrix(zoom_.v * 256, 0, 0, zoom_.v * 256, 0, 0));
    p.paint(c);
    d_.push(band, buffer_);
  }
  count2_.pixels += uint32_t(epx::area(band));
}

// Straight to the screen, fitted to the steps of the display.
void Stage::paint(const Rect& part, const Painter& p) {
  Rect kept[PARTS];
  uint8_t n = count_;
  for (uint8_t i = 0; i < n; i++) kept[i] = parts_[i];
  count_ = 0;
  dirty(part);
  Rect one = parts_[0];
  bool any = count_;
  if (any) redraw(&one, 1, p);
  count_ = n;
  for (uint8_t i = 0; i < n; i++) parts_[i] = kept[i];
}

void Stage::redraw(Rect* parts, uint8_t n, const Painter& p) {
  if (d_.lost()) { count_ = 0; dirty(); parts[0] = parts_[0]; n = 1; count_ = 0; }
  do {
    d_.start();
    for (uint8_t i = 0; i < n; i++) strips(parts[i], p);
    d_.finish();
  } while (d_.more());
}

void Stage::scene(Canvas& c) {
  if (!page_) return;
  if (!from_) page_->draw(c);
  else {
    int32_t w = width(), h = height(), t = way_.get().v;  // 0 to 256000
    auto at = [&](Page* p, int32_t x, int32_t y) { Canvas::State s = c.save(); c.move(Fix::raw(x & ~255), Fix::raw(y & ~255)); c.clip(Rect(0, 0, int(w), int(h))); p->draw(c); c.restore(s); };
    int32_t px = int32_t(int64_t(w) * 256L * t / 256000), py = int32_t(int64_t(h) * 256L * t / 256000), W = w * 256L, H = h * 256L;
    switch (go_) {
      case Go::Left: at(from_, -px, 0); at(page_, W - px, 0); break;
      case Go::Right: at(from_, px, 0); at(page_, px - W, 0); break;
      case Go::Up: at(from_, 0, -py); at(page_, 0, H - py); break;
      case Go::Down: at(from_, 0, py); at(page_, 0, py - H); break;
      case Go::Cover: at(from_, -px / 4, 0); c.shadow(Fix::raw(W - px), 0, int(w), int(h), 0, 16, Paint(0x000000).fade(70)); at(page_, W - px, 0); break;
      case Go::Uncover: at(page_, (px - W) / 4, 0); c.shadow(Fix::raw(px), 0, int(w), int(h), 0, 16, Paint(0x000000).fade(70)); at(from_, px, 0); break;
      case Go::Fade: from_->draw(c); c.layer(); page_->draw(c); c.flatten(uint8_t(t * 255 / 256000)); break;
      case Go::Zoom: {
        from_->draw(c);
        c.layer();
        Canvas::State s = c.save();
        float k = 0.82f + 0.18f * float(t) / 256000.0f;
        c.transform(Matrix::scale(k, k, Fix::raw(W / 2), Fix::raw(H / 2)));
        page_->draw(c);
        c.restore(s);
        c.flatten(uint8_t(t * 255 / 256000));
        break;
      }
      default: page_->draw(c); break;
    }
  }
  for (Page* p = top_; p; p = p->above_) p->draw(c);
}

bool Stage::update() {
  uint32_t t = now();
  if (t - last_ < gap_) return false;
  last_ = t;
  if (t - second_ >= 1000) { stats_ = count2_; count2_ = Stats{0, 0, 0}; second_ = t; }
  hand(t);
  for (KeyInput* k = keys_; k; k = k->next_) k->poll(*this, t);
  if (timeline_) timeline_->step(t);
  if (from_) { if (way_.step(t)) dirty(); if (!way_.busy()) { from_ = nullptr; dirty(); } }
  if (page_) page_->tick(t);
  for (Page *p = top_, *n; p; p = n) { n = p->above_; p->tick(t); }
  if (!count_) return false;
  struct Job : Painter { Stage& s; explicit Job(Stage& st) : s(st) {} void paint(Canvas& c) const override { s.scene(c); } } job(*this);
  // Everything asked for while drawing waits for the next frame.
  Rect parts[PARTS];
  uint8_t n = count_;
  for (uint8_t i = 0; i < n; i++) parts[i] = parts_[i];
  count_ = 0;
  redraw(parts, n, job);
  count2_.frames++;
  count2_.drawing = uint16_t(count2_.drawing + (now() - t));
  return true;
}

/* ---- touch ---- */

Widget* Stage::find(Group& g, int x, int y, int& ox, int& oy) {
  Widget* hit = nullptr;
  int hx = 0, hy = 0;
  for (Widget* w = g.first_; w; w = w->next_) {
    int gx = ox + g.ox_ + w->r_.x, gy = oy + g.oy_ + w->r_.y;
    if (!w->visible() || !w->enabled()) continue;
    // Small targets still take a whole fingertip.
    Rect box(gx, gy, w->r_.w, w->r_.h);
    bool on = box.has(x, y);
    if (!on && (hit || w->group() || !box.grown(most(0, (32 - least(w->r_.w, w->r_.h)) / 2)).has(x, y))) continue;
    if (Group* in = w->group()) {
      int ix = gx, iy = gy;
      if (Widget* q = find(*in, x, y, ix, iy)) { hit = q; hx = ix; hy = iy; continue; }
      // Lists and swiped pages also move from the space between their components.
      if (in->clips_) { hit = w; hx = gx; hy = gy; continue; }
    }
    if (w->takes()) { hit = w; hx = gx; hy = gy; }
  }
  if (hit) { ox = hx; oy = hy; }
  return hit;
}

void Stage::send(Touch::Kind k) {
  if (!held_) return;
  Widget* w = held_;
  bool hold = k == Touch::Down || k == Touch::Drag;
  bool was = w->flags_ & Widget::Held;
  if (k != Touch::Click && k != Touch::Hold) w->flags_ = uint8_t(hold ? w->flags_ | Widget::Held : w->flags_ & ~Widget::Held);
  if (was != bool(w->flags_ & Widget::Held)) w->dirty();
  Touch e = {k, int16_t(x_ - hx_), int16_t(y_ - hy_), int16_t(x_ - sx_), int16_t(y_ - sy_)};
  if (!w->touch(e) && k == Touch::Click) w->fire();
}

void Stage::hand(uint32_t t) {
  if (!touch_) return;
  int x = x_, y = y_;
  bool down = touch_->read(x, y);
  if (down && zoom_ != Fix(1)) { x = int(int32_t(x) * 256 / zoom_.v); y = int(int32_t(y) * 256 / zoom_.v); }
  if (down) { used_ = t; }
  if (from_) { down_ = down; held_ = nullptr; return; }
  if (down && !down_) {
    down_ = true; dragged_ = false; since_ = t;
    x_ = sx_ = int16_t(x); y_ = sy_ = int16_t(y);
    int ox = 0, oy = 0;
    held_ = nullptr;
    if (ask_) held_ = find(*ask_, x, y, ox, oy);
    else {
      // Pages above the others come first, and the last of them is on top.
      for (Page* p = top_; p; p = p->above_) { int px = 0, py = 0; if (Widget* w = find(*p, x, y, px, py)) { held_ = w; ox = px; oy = py; } }
      if (!held_ && page_) held_ = find(*page_, x, y, ox, oy);
    }
    hx_ = int16_t(ox); hy_ = int16_t(oy);
    if (focus_) focus(nullptr);
    send(Touch::Down);
  } else if (down) {
    if (x == x_ && y == y_) {
      if (held_ && !dragged_ && since_ && t - since_ > 600) { since_ = 0; send(Touch::Hold); }
      return;
    }
    x_ = int16_t(x); y_ = int16_t(y);
    int dx = x - sx_, dy = y - sy_;
    if (!dragged_ && size(dx) + size(dy) > 8) {
      dragged_ = true;
      // A drag belongs to the component under the finger, or else to the first thing around it that scrolls that way.
      if (held_ && !held_->drags(dx, dy)) {
        Widget* w = held_;
        Group* g = w->in_;
        while (g && !g->drags(dx, dy)) g = g->in_;
        send(Touch::Cancel);
        held_ = g;
        if (g) { Rect r = g->onScreen(); hx_ = r.x; hy_ = r.y; send(Touch::Down); }
      }
    }
    if (dragged_) send(Touch::Drag);
  } else if (down_) {
    down_ = false;
    int dx = x_ - sx_, dy = y_ - sy_;
    if (held_) { Widget* w = held_; send(Touch::Up); if (!dragged_ && since_ && held_ == w) send(Touch::Click); held_ = nullptr; }
    else if (dragged_ && page_ && page_->swiped_ && !ask_) {
      if (size(dx) > size(dy) * 2 && size(dx) > width() / 6) page_->swiped_(dx < 0 ? Press::Left : Press::Right);
      else if (size(dy) > size(dx) * 2 && size(dy) > height() / 6) page_->swiped_(dy < 0 ? Press::Up : Press::Down);
    }
  }
}

/* ---- buttons and knobs ---- */

Widget* Stage::after(Group& g, Widget* w, bool& found) {
  for (Widget* i = g.first_; i; i = i->next_) {
    if (!i->visible() || !i->enabled()) continue;
    if (i == w) { found = true; continue; }
    if (found && i->takes()) return i;
    if (Group* in = i->group()) if (Widget* r = after(*in, w, found)) return r;
  }
  return nullptr;
}

// The component after this one, or the first of all: on the page, and then on the pages above it.
Widget* Stage::after(Widget* w) {
  bool found = !w;
  if (ask_) return after(*ask_, w, found);
  if (Widget* n = after(*page_, w, found)) return n;
  for (Page* p = top_; p; p = p->above_) if (Widget* n = after(*p, w, found)) return n;
  return nullptr;
}

void Stage::focus(Widget* w) {
  if (w == focus_) return;
  Widget* was = focus_;
  focus_ = w;
  turning_ = false;
  if (was) was->dirty(was->spread().grown(5));
  if (w) w->dirty(w->spread().grown(5));
}

void Stage::press(Press p) {
  used_ = now();
  if (from_ || !page_) return;
  if (focus_ && turning_ && p != Press::Enter) { focus_->press(p); return; }
  if (p == Press::Enter) {
    if (!focus_) return;
    if (focus_->turns()) { turning_ = !turning_; focus_->dirty(); return; }
    if (!focus_->press(p)) { Touch e = {Touch::Click, int16_t(focus_->r_.w / 2), int16_t(focus_->r_.h / 2), 0, 0}; if (!focus_->touch(e)) focus_->fire(); }
    return;
  }
  if (focus_ && focus_->press(p)) return;
  bool forward = p == Press::Next || p == Press::Down || p == Press::Right;
  if (p == Press::Home) { focus(nullptr); return; }
  Widget* n = nullptr;
  if (forward) { n = after(focus_); if (!n) n = after(nullptr); }
  else {
    // The last one in front of the current one, or the last of all.
    for (Widget* i = after(nullptr); i && i != focus_; i = after(i)) n = i;
    if (!n) for (Widget* i = after(nullptr); i; i = after(i)) n = i;
  }
  if (n) { focus(n); for (Group* s = n->in_; s; s = s->in_) if (s->press(p)) break; }
  else if (page_->swiped_ && !ask_) page_->swiped_(p);
}

void Stage::forget(Widget* w) {
  if (focus_ == w) { focus_ = nullptr; turning_ = false; }
  if (held_ == w) held_ = nullptr;
}

}  // namespace epx
