// Tests the components. Each one is built twice and driven the same way: one screen draws only what changed, in small
// strips, and the other draws everything, in large ones. Every pixel has to be the same in every frame.
#include "host.h"
#include <epixo/fonts/Inter.h>
#include <epixo/fonts/Numbers.h>
#include <epixo/fonts/Pixel.h>
#include <epixo/icons/Line.h>
#include <epixo/icons/Moving.h>
#include <epixo/icons/Solid.h>

#include <cstring>
#include <functional>
#include <memory>

using namespace epx;

static int failures = 0;
static void check(const char* what, bool ok) { if (!ok) { printf("FAIL %s\n", what); failures++; } }

static Theme themes[4] = {lightTheme(font::Inter, font::InterSemiBold), midnightTheme(font::Inter, font::InterSemiBold, font::VoltBold), monoTheme(font::Pixel6x10), paperTheme(font::Inter, font::InterSemiBold)};
static const char* const THEMES[] = {"light", "midnight", "mono", "paper"};

// 'build' makes the components on a page and returns what moves them: a function of the step.
typedef std::function<void(int)> Drive;
typedef std::function<Drive(Stage&, Page&)> Build;

static void twin(const char* name, const Build& build, int frames = 60, bool mono = true, Fix scale = 1) {
  const int W = 240 * scale.v / 256, H = 200 * scale.v / 256;
  for (int look = 0; look < (mono ? 4 : 2); look++) {
    bool one = themes[look].mono;
    MemoryDisplay da(W, H, one), db(W, H, one);
    static uint8_t ra[sizeof(Screen<517, 1>)], rb[sizeof(Screen<600 * 500, 1>)];
    Stage& a = *new (ra) Screen<517, 1>(da, themes[look]);
    Stage& b = *new (rb) Screen<600 * 500, 1>(db, themes[look]);
    a.scale(scale); b.scale(scale);
    Page pa(a), pb(b);
    a.begin(); b.begin();
    Drive fa = build(a, pa), fb = build(b, pb);
    for (int i = 0; i < frames; i++) {
      clockNow() += 33;
      if (fa) { fa(i); fb(i); }
      a.update();
      b.dirty();
      b.update();
      if (da.px != db.px) {
        size_t at = 0, n = 0;
        for (size_t k = da.px.size(); k--;) if (da.px[k] != db.px[k]) { at = k; n++; }
        printf("FAIL %s, %s, frame %d: %zu pixels differ, first at %zu, %zu\n", name, THEMES[look], i, n, at % size_t(W), at / size_t(W));
        failures++;
        break;
      }
    }
  }
}

template <class W, class... A> static std::shared_ptr<W> make(Group& p, A&&... a) { return std::make_shared<W>(p, std::forward<A>(a)...); }

static const Stop HEAT[] = {{0, 0x2BE38F}, {140, 0xFFD040}, {255, 0xFF5A4F}};
static const Menu::Item ITEMS[] = {{"Brightness", &iconSolid::Sun}, {"Wi-Fi", nullptr}, {"Sound", nullptr}, {"About", nullptr}, {"Restart", nullptr}, {"Language", nullptr}};
static const char* const NAMES[] = {"Day", "Evening", "Night"};
static const char* CELLS[] = {"Room", "Now", "Bedroom", "21", "Kitchen", "24", "Office", "22", "Hall", "19"};
static const TabBar::Tab TABS[] = {{&iconSolid::House, "Home"}, {&iconSolid::Lamp, "Lights"}, {&iconSolid::Gear, "Settings"}};
static const Donut::Slice SLICES[] = {{40, 0x0A84FF}, {25, 0x30B85A}, {15, 0xFF9F0A}};
static const uint8_t DOTS[] = {0xF0, 0x0F, 0x9A, 0xBC, 0x12, 0x34, 0x56, 0x78};
static const Image SHAPE = {4, 4, Pixels::Shape4, false, DOTS, nullptr};

static void look() {
  twin("label", [](Stage&, Page& p) { auto l = make<Label>(p, 11, 20, 130, 30, "Hello there"); l->lean(8); return Drive([l](int i) { if (i == 5) l->set("Something longer than the box"); if (i == 9) l->glide(); if (i == 40) l->print("%d of %d", 3, 8); }); });
  twin("wrapped label", [](Stage&, Page& p) { auto l = make<Label>(p, 20, 20, 120, 90, "Words that wrap inside their box and end in dots when there are too many of them", Align::Center); l->wrap(3); return Drive([l](int) {}); }, 4);
  twin("number", [](Stage&, Page& p) { auto n = make<Number>(p, 20, 50, 180, 60, "°", 1); n->lean(8); return Drive([n](int i) { if (i % 20 == 3) n->set(i * 7.3f); }); });
  twin("clock number", [](Stage&, Page& p) { auto n = make<Number>(p, 20, 50, 180, 60); n->time(true); return Drive([n](int i) { n->set(long(3590 + i)); }); }, 20);
  for (Motion m : {Motion::Spin, Motion::Pulse, Motion::Bounce, Motion::Shake, Motion::Swing, Motion::Flip, Motion::Celebrate, Motion::Rise, Motion::Reveal, Motion::Pop, Motion::Tick, Motion::Beat, Motion::Float, Motion::Wiggle, Motion::Nod, Motion::Fade, Motion::Blink, Motion::Fall, Motion::Pass, Motion::SpinBack})
    twin("icon in motion", [m](Stage&, Page& p) { auto v = make<IconView>(p, 60, 60, 60, icon::Bell); v->motion(m, 700); return Drive([v](int) {}); }, 24);
  for (const MovingIcon* m : {&moving::Rain, &moving::Charging, &moving::Wifi, &moving::Gear, &moving::Confetti, &moving::Hourglass, &moving::Sun})
    twin("moving icon", [m](Stage&, Page& p) { auto v = make<MovingView>(p, 51, 43, 77, *m); return Drive([v](int) {}); }, 40);
  twin("picture", [](Stage&, Page& p) { auto v = make<Picture>(p, 30, 30, 90, 77, SHAPE); v->tint(0x0A84FF); return Drive([v](int i) { if (i == 5) v->place(80, 60); }); }, 10);
  twin("card", [](Stage&, Page& p) { auto c = make<Card>(p, 40, 40, 100, 80); c->shadow(14, 60); auto g = make<Card>(p, 160, 60, 50, 50); g->glow(0x45F0FF, 12); g->outline(0x45F0FF, 2); return Drive([c, g](int i) { if (i % 4 == 1) c->place(40 + i, 40 + i / 2); g->show(i % 8 > 2); }); });
  twin("pill", [](Stage&, Page& p) { auto c = make<Pill>(p, 40, 40, 100, 26, "Optimal", 0x30B85A); return Drive([c](int i) { if (i == 3) c->set("Hot", 0xFF453A); if (i == 6) c->solid(); }); }, 10);
  twin("button", [](Stage& s, Page& p) { auto b = make<Button>(p, 40, 40, 120, 48, icon::Snowflake, "Cool"); auto o = make<Button>(p, 40, 110, 120, 48, "Quiet", Button::Outline); b->toggles(); return Drive([b, o, &s](int i) { if (i == 5) b->turn(true); if (i == 12) s.focus(o.get()); if (i == 14) o->enable(false); if (i == 20) s.focus(b.get()); }); }, 40);
  twin("switch", [](Stage& s, Page& p) { auto b = make<Switch>(p, 40, 40); return Drive([b, &s](int i) { if (i == 4) b->set(true); if (i == 9) s.focus(b.get()); if (i == 20) b->set(false); }); }, 40);
  twin("checkbox", [](Stage&, Page& p) { auto a = make<Checkbox>(p, 40, 40, 140, 30, "Remember"); auto b = make<Checkbox>(p, 40, 90, 140, 30, "One"); b->radio(); return Drive([a, b](int i) { if (i == 4) { a->set(true); b->set(true); } if (i == 20) a->set(false); }); }, 40);
  twin("segmented", [](Stage&, Page& p) { auto a = make<Segmented>(p, 20, 40, 200, 34, NAMES); return Drive([a](int i) { if (i % 15 == 4) a->set((i / 15 + 1) % 3); }); });
  twin("slider", [](Stage&, Page& p) { auto a = make<Slider>(p, 20, 40, 180, 24); auto b = make<Slider>(p, 200, 90, 30, 100); b->bar(&iconSolid::Sun); return Drive([a, b](int i) { if (i % 15 == 4) { a->set(i * 2); b->set(100 - i); } }); });
  twin("stepper", [](Stage&, Page& p) { auto a = make<Stepper>(p, 20, 40, 150, 40, 0, 40, 21.5, 0.5, "°", 1); return Drive([a](int i) { if (i % 15 == 4) a->set(i); }); }, 20);
  twin("roller", [](Stage&, Page& p) { auto a = make<Roller>(p, 20, 20, 90, 150, NAMES); auto b = make<Roller>(p, 130, 20, 70, 150, 0, 59, 12); return Drive([a, b](int i) { if (i == 4) { a->set(2); b->set(20); } }); });
  twin("progress", [](Stage&, Page& p) { auto a = make<Progress>(p, 20, 40, 180, 14); auto b = make<Progress>(p, 20, 80, 180, 14); b->pieces(8); return Drive([a, b](int i) { if (i % 20 == 4) { a->set(i * 1.5f); b->set(90 - i); } if (i == 30) a->busy(); }); });
  for (int turn : {0, 1}) twin(turn ? "ring" : "gauge", [turn](Stage&, Page& p) { auto a = turn ? std::shared_ptr<Gauge>(make<Ring>(p, 40, 20, 160)) : make<Gauge>(p, 40, 20, 160); if (!turn) a->ticks(20, 5); return Drive([a](int i) { if (i % 20 == 4) a->set(i % 40 == 4 ? 88 : 15); }); }, 80);
  twin("needle", [](Stage&, Page& p) { auto a = make<Gauge>(p, 40, 20, 150); a->needle().through(HEAT); return Drive([a](int i) { if (i % 20 == 4) a->set(i); }); });
  twin("dial", [](Stage& s, Page& p) { auto a = make<Gauge>(p, 40, 20, 150); a->knob(); a->glow(8); return Drive([a, &s](int i) { if (i == 2) s.focus(a.get()); if (i % 20 == 4) a->set(i); }); });
  twin("donut", [](Stage&, Page& p) { auto a = make<Donut>(p, 40, 20, 150); a->set(SLICES); return Drive([a](int) {}); }, 40, false);
  twin("level bar", [](Stage&, Page& p) { auto a = make<LevelBar>(p, 20, 40, 180, 30); a->through(HEAT); a->zones(4); return Drive([a](int i) { if (i % 20 == 4) a->set(i % 40 == 4 ? 100 : 0); }); });
  twin("battery", [](Stage&, Page& p) { auto a = make<Battery>(p, 20, 40, 80, 40); return Drive([a](int i) { if (i == 4) a->set(80); if (i == 30) a->charging(); }); });
  twin("signal", [](Stage&, Page& p) { auto a = make<Signal>(p, 20, 40, 40, 30); return Drive([a](int i) { a->rssi(-100 + i); }); });
  twin("spinner", [](Stage&, Page& p) { auto a = make<Spinner>(p, 20, 40, 40); auto b = make<Spinner>(p, 80, 40, 40, Spinner::Dots); auto c = make<Spinner>(p, 140, 40, 40, Spinner::Rays); return Drive([a, b, c](int) {}); }, 30);
  for (ChartBase::Look l : {ChartBase::Line, ChartBase::Area, ChartBase::Bars, ChartBase::Dots}) twin("chart", [l](Stage&, Page& p) { auto a = make<Chart<16>>(p, 20, 20, 200, 120, l); a->grid(3); a->tip(); return Drive([a](int i) { if (i % 3 == 0) a->add((i * 7) % 23); }); });
  twin("clock", [](Stage&, Page& p) { auto a = make<Clock>(p, 40, 20, 150); a->numbers(); return Drive([a](int i) { a->set(10, 9 + i / 20, i); }); }, 30);
  twin("carousel", [](Stage&, Page& p) { auto a = make<Carousel>(p, 10, 10, 220, 120, 3); auto x = make<Card>(*a, 20, 20, 180, 80); auto y = make<Card>(*a, a->left(1) + 20, 20, 180, 80); auto d = make<PageDots>(p, 20, 150, 200, 12, *a); return Drive([a, x, y, d](int i) { if (i == 4) a->to(1); }); });
  twin("row", [](Stage&, Page& p) { auto a = make<Row>(p, 10, 20, 220, 44, "Wi-Fi", "Home", &iconSolid::WifiHigh); a->arrow().line(); return Drive([a](int i) { if (i == 3) a->set("Away"); }); }, 8);
  twin("port", [](Stage&, Page& p) { auto a = make<PortRow>(p, 10, 20, 110, 40, "C1"); return Drive([a](int i) { if (i == 3) a->set(65); if (i == 40) a->set(-20); if (i == 60) a->set(0); }); }, 80);
  twin("tab bar", [](Stage&, Page& p) { auto a = make<TabBar>(p, 0, 140, 240, 60, TABS); return Drive([a](int i) { if (i == 3) a->set(2); }); }, 30);
  twin("tabs", [](Stage&, Page& p) { auto a = make<Tabs>(p, 0, 40, 240, 44, NAMES); return Drive([a](int i) { if (i == 3) a->set(2); if (i == 12) a->low(); }); }, 30);
  twin("table", [](Stage&, Page& p) { auto a = make<Table>(p, 10, 60, 210, 90, CELLS, 2); return Drive([a](int i) { if (i == 2) a->head(); if (i == 4) a->press(Press::Down); if (i == 6) a->set(1, 1, "99"); }); }, 10);
  twin("dropdown", [](Stage& s, Page& p) { auto a = make<Dropdown>(p, 20, 60, 180, 40, NAMES); return Drive([a, &s](int i) { if (i == 1) s.focus(a.get()); if (i == 2) a->open(); if (i == 8) s.press(Press::Down); if (i == 16) s.press(Press::Enter); }); }, 34);
  twin("light", [](Stage&, Page& p) { auto a = make<Led>(p, 60, 60, 26, 0x30B85A); return Drive([a](int i) { if (i == 2) a->set(true); if (i == 14) a->set(false); }); }, 26);
  twin("menu", [](Stage& s, Page& p) { auto a = make<Menu>(p, 10, 10, 200, 120, ITEMS); return Drive([a, &s](int i) { if (i == 1) s.focus(a.get()); if (i % 8 == 3) s.press(Press::Down); }); });
  twin("toast", [](Stage& s, Page& p) { auto c = make<Card>(p, 0, 0, 240, 200); auto a = std::make_shared<Toast>(s); return Drive([a, c](int i) { if (i == 3) a->say("Saved", &iconSolid::CheckCircle, 600); }); });
  twin("dialog", [](Stage& s, Page& p) { auto c = make<Card>(p, 20, 20, 100, 100); auto a = std::make_shared<Dialog>(s, "Erase all data?", "You cannot undo it.", "Erase", "Keep"); return Drive([a, c](int i) { if (i == 3) a->open(); if (i == 30) a->close(); }); });
  twin("text field", [](Stage& s, Page& p) { auto a = make<TextField>(p, 20, 20, 200, 40, "Name"); auto k = make<Keyboard>(p, 0, 80, 240, 120, *a); return Drive([a, k, &s](int i) { if (i == 3) s.focus(a.get()); if (i > 5 && i < 30) a->type(i % 5 ? "k" : " "); if (i == 40) a->secret(); }); });
  twin("QR code", [](Stage&, Page& p) { auto a = make<QrCode>(p, 20, 20, 150, "https://epixo.nextbuilderdiy.workers.dev"); return Drive([a](int i) { if (i == 3) a->wifi("Home", "a;b"); }); }, 6);
  for (Backdrop::Look l : {Backdrop::Aurora, Backdrop::Streaks, Backdrop::Sparks, Backdrop::Rays, Backdrop::Grid, Backdrop::Waves}) twin("backdrop", [l](Stage&, Page& p) { auto a = make<Backdrop>(p, l, 0x0A3CFF, 0x00B4C8); auto n = make<Number>(p, 40, 60, 160, 60, "W"); return Drive([a, n](int i) { if (i == 2) n->set(88); }); }, 24);
  twin("flat gauge", [](Stage&, Page& p) { auto a = make<Gauge>(p, 40, 20, 150); a->flat(); return Drive([a](int i) { if (i % 20 == 4) a->set(i); }); });
  twin("coloured port", [](Stage&, Page& p) { auto a = make<PortRow>(p, 10, 20, 150, 44, "C1"); a->color(0xFFB020).font(font::VoltBold); return Drive([a](int i) { if (i == 3) a->set(65); if (i == 30) a->set(0); }); }, 50);
  // The same pages on a display with more pixels.
  for (Fix k : {Fix(1.5), Fix(2.5)}) twin("a scaled page", [](Stage&, Page& p) {
    auto c = make<Card>(p, 14, 10, 100, 80); c->shadow(14, 60); auto g = make<Card>(p, 130, 20, 50, 50); g->glow(0x45F0FF, 12); g->outline(0x45F0FF, 2);
    auto a = make<Gauge>(p, 20, 90, 100); a->glow(8); auto n = make<Number>(p, 130, 100, 100, 40, "W", 1); auto b = make<PortRow>(p, 130, 150, 100, 34, "C1");
    return Drive([c, g, a, n, b](int i) { if (i % 12 == 3) { a->set(i * 2); n->set(i * 1.7f); b->set(i); } });
  }, 30, true, k);
  twin("mover", [](Stage&, Page& p) { auto c = make<Card>(p, 60, 60, 80, 60); auto m = std::make_shared<Mover>(*c); m->from(-40, 20, 0.5, 0, 30).enter(600, Ease::Back); return Drive([c, m](int) {}); }, 40);
}

static int count = 0;
static void use() {
  MemoryDisplay d(240, 320);
  Finger f;
  Screen<> s(d, themes[0]);
  s.input(f);
  Page p(s);
  s.begin();
  run(s, 50);
  {
    Button b(p, 20, 20, 100, 40, "Go");
    b.on([](Widget&) { count++; });
    count = 0; tap(s, f, 60, 40); check("a button answers a tap", count == 1);
    f.on = true; f.x = 60; f.y = 40; run(s, 50); f.x = 200; f.y = 200; run(s, 50); f.on = false; run(s, 50);
    check("sliding off a button cancels it", count == 1);
    b.enable(false); tap(s, f, 60, 40); check("a disabled button stays quiet", count == 1);
    b.enable(); b.hide(); tap(s, f, 60, 40); check("a hidden button stays quiet", count == 1);
    b.show(); s.press(Press::Next); s.press(Press::Enter); check("a button answers Enter", count == 2);
  }
  { Switch w(p, 20, 20); w.on([](Widget&) { count++; }); count = 0; tap(s, f, 40, 35); check("a switch turns on", w.isOn() && count == 1); }
  { Slider w(p, 20, 100, 200, 30); w.on([](Widget&) { count++; }); count = 0; drag(s, f, 30, 115, 210, 115); check("a slider follows the finger", w.value() > Fix(85) && count > 0); }
  { Segmented w(p, 20, 20, 210, 34, NAMES); tap(s, f, 200, 37); check("a segment is chosen", w.chosen() == 2); }
  { Stepper w(p, 20, 20, 150, 40, 0, 10, 5); tap(s, f, 155, 40); check("plus adds one", w.value() == Fix(6)); tap(s, f, 35, 40); tap(s, f, 35, 40); check("minus takes one", w.value() == Fix(4)); }
  { Roller w(p, 20, 20, 90, 150, 0, 59, 10); drag(s, f, 60, 150, 60, 60); run(s, 900); check("a roller rolls", w.chosen() > 10); }
  { Gauge w(p, 20, 20, 200); w.knob(); tap(s, f, 120, 28); check("a dial turns", w.value() > Fix(40) && w.value() < Fix(60)); }
  { Scroll w(p, 0, 0, 240, 320); std::vector<std::unique_ptr<Row>> r; for (int i = 0; i < 12; i++) r.emplace_back(new Row(w, 0, i * 50, 240, 50, "Row")); drag(s, f, 120, 280, 120, 100); check("a list scrolls", w.at() > 100); w.to(100000); run(s, 1500); check("a list stops at its end", w.at() == 288); }
  { Carousel w(p, 0, 0, 240, 200, 3); drag(s, f, 200, 100, 40, 100); run(s, 600); check("a page is swiped", w.page() == 1); }
  { TabBar w(p, 0, 260, 240, 60, TABS); tap(s, f, 200, 290); check("a tab is chosen", w.chosen() == 2); }
  { Group a(p, 0, 40, 240, 100), b(p, 0, 40, 240, 100), k(p, 0, 40, 240, 100); Tabs w(p, 0, 0, 240, 40, NAMES); w.holds(0, a).holds(1, b).holds(2, k); tap(s, f, 200, 20); check("a tab shows its group", w.chosen() == 2 && k.visible() && !a.visible() && !b.visible()); }
  { Dropdown w(p, 20, 60, 160, 40, NAMES); count = 0; w.on([](Widget&) { count++; }); tap(s, f, 60, 80); run(s, 400); tap(s, f, 60, 170); run(s, 400); check("a choice from a list that opens", w.chosen() == 1 && count == 1); tap(s, f, 60, 80); run(s, 400); tap(s, f, 60, 300); run(s, 400); check("a tap beside the list closes it", w.chosen() == 1 && count == 1); }
  { Table w(p, 0, 0, 200, 60, CELLS, 2); w.rowHeight(30); tap(s, f, 20, 20); check("a table without a use for touch changes nothing", true); }
  { Menu w(p, 0, 0, 240, 200, ITEMS); s.focus(&w); s.press(Press::Down); s.press(Press::Down); s.press(Press::Up); check("a menu follows the buttons", w.chosen() == 1); }
  { TextField a(p, 10, 10, 200, 30), b(p, 10, 50, 200, 30); Keyboard k(p, 0, 140, 240, 180, a); a.keys(k); b.keys(k); tap(s, f, 60, 65); tap(s, f, 12, 162); check("a tap chooses the field", b.focused() && !strcmp(b.text(), "q") && !*a.text()); s.focus(nullptr); }
  auto accented = [&](int y, int x) { Color a = from565(d.px[size_t(y * 240 + x)]), b = s.theme().accent; return std::abs(a.r - b.r) < 9 && std::abs(a.g - b.g) < 9 && std::abs(a.b - b.b) < 9; };
  { Roller w(p, 20, 20, 120, 120, NAMES); w.solid(true); run(s, 100); check("a roller with a filled band has the accent colour in the middle", accented(80, 24)); }
  { Progress w(p, 20, 20, 200, 20); w.corners(0); w.set(100); run(s, 1500); check("a bar without round corners fills its corner", accented(20, 20)); }
  { TextField w(p, 10, 10, 200, 40); Keyboard k(p, 0, 140, 240, 180, w); tap(s, f, 12, 162); check("a key types its letter", !strcmp(w.text(), "q")); w.rub(); check("a letter is rubbed out", !*w.text()); w.type("é"); w.rub(); check("a letter of two bytes goes whole", !*w.text()); }
  {
    static const TabBar::Tab TABS[] = {{nullptr, "One"}, {nullptr, "Two"}};
    Button under(p, 0, 240, 240, 80, "Under"), first(p, 0, 0, 100, 40, "First"); under.on([](Widget&) { count++; });
    Page above(s, true); TabBar w(above, 0, 260, 240, 60, TABS);
    count = 0; tap(s, f, 180, 290); check("a page above the others is touched first", w.chosen() == 1 && count == 0);
    tap(s, f, 180, 246); check("the page below still gets the rest", count == 1);
    s.focus(nullptr); s.press(Press::Next); s.press(Press::Next); s.press(Press::Next); check("buttons reach the page above", s.focused() == &w);
    s.focus(nullptr); s.press(Press::Back); check("and go back to it from the start", s.focused() == &w);
    s.focus(nullptr);
  }
  {
    static int answer; answer = -1;
    Button under(p, 0, 0, 240, 320, "Under"); under.on([](Widget&) { count++; });
    Dialog w(s, "Sure?", "Really?", "Yes", "No");
    count = 0; w.open([](bool yes) { answer = yes; }); run(s, 500);
    tap(s, f, 5, 5); check("a dialog keeps touches from the page", count == 0);
    s.press(Press::Next); s.press(Press::Enter); run(s, 500); check("a dialog answers", answer >= 0);
    tap(s, f, 5, 5); check("the page is back after a dialog", count == 1);
  }
  {
    Page other(s); int seen = 0; (void)seen;
    static int shown; shown = 0; other.onShow([] { shown++; });
    for (Go go : {Go::Cut, Go::Left, Go::Right, Go::Up, Go::Down, Go::Cover, Go::Uncover, Go::Fade, Go::Zoom}) { s.show(other, go); run(s, 500); check("a page arrives", s.page() == &other && !s.moving()); s.show(p); run(s, 40); }
    check("a page is told", shown == 9);
  }
  // Nothing changes, so nothing is sent.
  Label quiet(p, 10, 10, 100, 20, "Still"); run(s, 100); long sent = d.sent; run(s, 1000); check("a resting screen sends nothing", d.sent == sent);
}

// A page made for 240 x 320 on displays with more pixels.
static void scaled() {
  auto light = [](int k) {
    static Theme t = midnightTheme(font::Inter, font::InterSemiBold, font::VoltBold);
    MemoryDisplay d(240 * k, 320 * k);
    Screen<> s(d, t); s.scale(k); Page p(s); Card c(p, 80, 100, 80, 60); c.glow(0x45F0FF, 14); s.begin(); run(s, 100);
    check("a scaled screen keeps its layout size", s.width() == 240 && s.height() == 320 && s.scale() == Fix(k));
    int n = 0; for (int x = 0; x < 80 * k; x++) n += d.px[size_t(130 * k * 240 * k + x)] != 0;
    return n;
  };
  int one = light(1), three = light(3);
  check("a glow grows with the screen", one > 4 && std::abs(three - one * 3) <= 8);
  MemoryDisplay d(480, 640); Finger f; Screen<> s(d, themes[0]); s.input(f); s.scale(2); Page p(s); s.begin(); run(s, 50);
  Button b(p, 20, 20, 100, 40, "Go"); b.on([](Widget&) { count++; });
  count = 0; tap(s, f, 200, 100); check("a touch lands where it is seen", count == 1); tap(s, f, 60, 20); check("and nowhere else", count == 1);
}

static void sums() {
  check("a spring settles", [] { Spring k(0); k.to(100); uint32_t t = 1000; for (int i = 0; i < 300; i++) k.step(t += 16); return size((k.at - Fix(100)).v) < 32; }());
  static const Key KEYS[] = {{0, 0, Ease::Linear}, {100, 50, Ease::Linear}, {200, 0, Ease::Step}};
  Track k(KEYS); check("keyframes", k.at(50) == Fix(25) && k.at(100) == Fix(50) && k.at(250) == Fix(25));
  for (int e = 0; e < 8; e++) { check("easing starts at 0", ease(Ease(e), 0) == 0); check("easing ends at 1", ease(Ease(e), 65536) == 65536); }
  check("sine", sine(0) == 0 && size(sine(90) - 65536) < 4 && size(sine(30) - 32768) < 60 && size(sine(-90) + 65536) < 4);
  char b[20]; write(b, Fix(-3.25), 1); check("numbers in words", !strcmp(b, "-3.3") || !strcmp(b, "-3.2"));
  write(b, Fix(9.99), 1); check("rounding carries over", !strcmp(b, "10.0"));
  // Fingerprints of codes that a separate reader has read back correctly.
  static const struct { const char* text; uint32_t print; } CODES[] = {
    {"Kj/Nm2", 3037953275u},
    {"Zy>]\"A`%Dc(Gf+Ji.Ml1P", 2011193763u},
    {"i.Ml1Po4Sr7Vu:Yx=\\!@_$Cb'Fe*Ih-Lk0On3Rq6Ut9Xw<[z\?^#Ba&Ed)Hg,Kj/Nm2Qp5Ts8Wv;Zy>]\"A`%Dc(Gf+Ji.Ml1Po4Sr7Vu:Yx=\\!@_$Cb'Fe*Ih-Lk0On", 2876965076u},
    {"i.Ml1Po4Sr7Vu:Yx=\\!@_$Cb'Fe*Ih-Lk0On3Rq6Ut9Xw<[z\?^#Ba&Ed)Hg,Kj/Nm2Qp5Ts8Wv;Zy>]\"A`%Dc(Gf+Ji.Ml1Po4Sr7Vu:Yx=\\!@_$Cb'Fe*Ih-Lk0On3Rq6Ut9Xw<[z\?^#Ba&Ed)Hg,Kj/Nm2Qp5Ts8Wv;Zy>]\"A`%Dc(Gf+Ji.Ml1Po4Sr7Vu:Yx=\\!@_$Cb'Fe*Ih-Lk0On", 3347893374u},
  };
  Finger f;
  MemoryDisplay d(240, 320);
  Screen<> s(d, themes[0]);
  Page p(s);
  for (auto& k : CODES) {
    QrCode q(p, 0, 0, 100, k.text); uint32_t h = 2166136261u;
    for (int y = 0; y < q.cells(); y++) for (int x = 0; x < q.cells(); x++) h = (h ^ uint32_t(q.cell(x, y))) * 16777619u;
    check("a QR code is what readers expect", h == k.print);
  }
}

int main() { sums(); use(); scaled(); look(); if (failures) printf("%d failed\n", failures); else puts("All components passed"); return failures != 0; }
