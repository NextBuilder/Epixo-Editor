// One font, many languages. Add the letters you need behind the font you chose.
#include <Epixo.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/displays/ST7789.h>
#include <epixo/fonts/Inter.h>
#include <epixo/fonts/InterCyrillic.h>
#include <epixo/fonts/InterGreek.h>
#include <epixo/fonts/InterLatin.h>
#include <epixo/fonts/NotoSansThai.h>
#include <epixo/fonts/InterVietnamese.h>

#define PIN_CS 5
#define PIN_DC 16
#define PIN_RST 17

epx::SpiBus bus(PIN_CS, PIN_DC, PIN_RST);
epx::ST7789 display(bus, 240, 320);

// Every link in the chain is looked through in turn.
static const epx::Font thai = epx::font::InterVietnamese.with(epx::font::NotoSansThai);
static const epx::Font latin = epx::font::InterLatin.with(thai);
static const epx::Font greek = epx::font::InterGreek.with(latin);
static const epx::Font cyrillic = epx::font::InterCyrillic.with(greek);
static const epx::Font text = epx::font::Inter.with(cyrillic);
epx::Screen<> screen(display, epx::lightTheme(text, epx::font::InterSemiBold));

const char* const WORDS[] = {"Good morning", "Dzień dobry", "Günaydın", "Доброе утро", "Καλημέρα", "Chào buổi sáng", "สวัสดี", "Buenos días"};
const char* const NAMES[] = {"English", "Polish", "Turkish", "Russian", "Greek", "Vietnamese", "Thai", "Spanish"};

epx::Page home(screen);
epx::Sketch list(home, 0, 0, 240, 320, [](epx::Canvas& c, epx::Sketch& me) {
  const epx::Theme& t = me.theme();
  for (int i = 0; i < 8; i++) {
    int y = 10 + i * 38;
    c.text(NAMES[i], 18, y + 11, epx::TextStyle(text, 10, t.soft));
    c.text(WORDS[i], 18, y + 29, epx::TextStyle(text, 18, t.ink));
  }
});

void setup() {
  screen.begin();
}

void loop() {
  screen.update();
}
