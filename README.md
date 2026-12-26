<p align="center">
  <img src=".github/assets/hero.png" alt="The Epixo editor designing a smart home screen for a Waveshare 4.3 inch ESP32 display" width="100%">
</p>

<p align="center">
  <a href="https://github.com/NextBuilder/Epixo-Editor/actions/workflows/ci.yml"><img src="https://github.com/NextBuilder/Epixo-Editor/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/NextBuilder/Epixo-Editor/actions/workflows/verify.yml"><img src="https://github.com/NextBuilder/Epixo-Editor/actions/workflows/verify.yml/badge.svg" alt="Pixel verification"></a>
  <a href="https://github.com/NextBuilder/Epixo-Editor/actions/workflows/codeql.yml"><img src="https://github.com/NextBuilder/Epixo-Editor/actions/workflows/codeql.yml/badge.svg" alt="CodeQL"></a>
  <img src="https://img.shields.io/badge/LVGL-8.4%20%7C%209.x-0A6CFF" alt="LVGL 8.4 and 9.x">
</p>

<p align="center">
  <a href="#overview">Overview</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#features">Features</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#supported-hardware">Hardware</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#exports">Exports</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#how-it-works">How it works</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#roadmap">Roadmap</a>
</p>

<br>

## Overview

**Epixo** is a visual editor for [LVGL](https://lvgl.io), the graphics library behind screens on microcontrollers and small computers. Choose your display, from a tiny OLED to a large HDMI monitor, drag in buttons, sliders, arcs and charts, and export code that compiles the first time.

Most UI tools draw an approximation of LVGL and hope the device agrees. Epixo doesn't guess. Its canvas **is** LVGL, compiled to WebAssembly and running in your browser, so every pixel you design is the pixel your display will show.

It runs entirely in the browser, with nothing to install, and is built for beginners and professionals alike. A short welcome helps first-time makers pick their board and start from a template or a blank screen.

<br>

## Features

### Bring your own AI, over MCP

Already use Claude, ChatGPT or another AI app? Connect it to Epixo and design from there. Epixo is an [MCP](https://modelcontextprotocol.io) server, so your AI can create projects, build and change screens, line widgets up, run Design Doctor and read the code while you watch the editor update live. Every change is one undo step. There is no AI inside Epixo itself and there are no credits to buy. Connect from your account at `/connect`, or run the [local server](apps/mcp/README.md) for an offline setup that also lets your AI look at real LVGL renders of its own work.

### Design Doctor

<img src=".github/assets/doctor.png" alt="Design Doctor reporting a round AMOLED design as ready for the device" width="100%">

A built-in reviewer checks every screen as you work. It finds text that won't fit, buttons too small for a finger on your screen size, low contrast in sunlight, clashing names and broken links. Most problems fix in one click. It also estimates flash and RAM use before you ever compile.

### Code you can read

<img src=".github/assets/code.png" alt="Generated LVGL C code shown under a smart home design" width="100%">

The code updates live as you design. It is plain, idiomatic LVGL with sensible names, so you can open it, understand it and keep building on it. Switch between C, MicroPython, LVGL XML, ESPHome and PlatformIO files at any time.

### Export for your stack

<img src=".github/assets/export.png" alt="The export sheet with C, board pack, Live Mirror, MicroPython, LVGL XML, ESPHome, pictures and the project file" width="100%">

Tell Epixo what you build with (Arduino IDE, PlatformIO, ESP-IDF, ESPHome or MicroPython) and one click gives you a zip with what that needs: C for LVGL 8.4 or 9.x, MicroPython, LVGL XML, ESPHome YAML, a ready-to-build PlatformIO project for supported boards, and screen images for your README.

### Our own graphics library

The [Epixo library](libraries/Epixo) draws on small displays without LVGL: components, fonts, icons and movement for LCD, AMOLED, OLED and e-paper, on ESP32, ESP8266, Raspberry Pi Pico, STM32 and Arduino Mega. Write a sketch by hand or export your design as one. [See it running](https://epixo.nextbuilderdiy.workers.dev/library).

### Ready for real products

Give any button, switch, slider or text field a name under **Run code**, and the export calls your own function, like `ui_action_fan()`, when it is tapped or changed. Epixo writes an empty version so the project always builds, and a new export never overwrites yours. Tabs, tables, pictures, rollers, text fields and an on-screen keyboard are real LVGL widgets, drawn on the canvas and exported to every format. See [Connecting your firmware](https://epixo.nextbuilderdiy.workers.dev/docs/firmware).

### Live sensor readings

Name the reading a widget shows, like `temperature`, and every export gets one function for it: `ui_set_temperature(21.5)`. Labels keep your units and decimals, gauges move, charts scroll. Press Try it to move the readings by hand before you wire up a sensor.

### Fonts with character

Pick from 22 fonts for your screens, from clean Inter and Geist to the elegant Fraunces and the futuristic Orbitron. Eleven of them go up to 96 px for one big reading. Set one font for the whole project and another for a big number. Only the fonts and sizes you use go into your firmware, and all of them are free to use in products.

Have a brand font? Add a TTF, OTF or WOFF file and design with it straight away. The file stays in your browser; the project only holds the letters at the sizes you use.

### Draw and animate

<img src=".github/assets/studio.png" alt="The drawing studio with a weather animation, its layers and its frames" width="100%">

Draw pictures and animations inside the editor, with layers, shapes, text, patterns and a timeline you can play while you draw. Bring in a GIF or a video and it becomes frames at the size and speed your display can handle, matched to its colours, from a one-colour OLED to six-ink e-paper.

### One design, every screen

<img src=".github/assets/templates.png" alt="Templates rebuilt for different boards, from a wide panel to a round dial" width="100%">

Start from sixteen finished templates, from a smart home panel to a power bank, an EV charger and an espresso machine. Bold gauges, two-part tiles and large readings give them the look of a finished product. They are light by default, and black on OLED and AMOLED displays and wherever a product glows in the dark. Each one rebuilds itself for the display you pick, so a dial stays round on a watch, a dashboard spreads out on a 7-inch panel, and e-paper gets only the inks it can print.

### A community of makers

<img src=".github/assets/community.png" alt="The Epixo community showing published screens for different boards" width="100%">

Publish your screens with a single click. Anyone can open your project in the editor, remix it and publish their own version, and the original maker is always credited. Follow makers, save projects, get notified about likes, comments and hire requests, and hire makers straight from their profiles.

### Better together

Start a team, invite people by their handle and share projects with them. Changes appear for everyone within seconds, and if two people edit at the same moment Epixo asks instead of overwriting. Save your best widgets to a library and drop them into any project on any board.

Sort projects into folders, go back to an earlier version at any time, and show a project to a client with a private link you can turn off.

### And more

| Feature | What it does |
|---|---|
| **Live Mirror** | See your design on a real board over USB while you edit. |
| **Feels native** | A quiet, icon-led workspace with screen tabs, right-click menus, multi-select, project colours and a shortcut for everything. Light and dark mode, focus mode, pinch and pan, and a layout for phones. |
| **19 widgets, 303 icons** | Labels, buttons, tabs, tables, switches, sliders, arcs, charts, pictures, keyboards and more. |
| **Themes** | Restyle a whole project in one tap, from Black to Daylight. |
| **Keyboard first** | Command menu, nudging, duplicating and full undo history. |
| **Accessible** | Touch-target and contrast checks, and full reduced-motion support. |

<br>

## Supported hardware

Pick a display and the editor sets the resolution, shape and touch for you. Every kind is covered: LCD, OLED, AMOLED and e-paper, round and square, on a board or on its own.

| | |
|---|---|
| **Waveshare** | The whole range: ESP32 and RP2350 boards with a screen, LCD and OLED modules from 0.49 to 4 inch, e-paper from 1.02 to 13.3 inch, Raspberry Pi displays, and HDMI and USB-C displays up to 27 inch |
| **Generic** | The displays without a brand that most kits include: SSD1306 and SH1106 OLEDs, ST7735, ST7789, ILI9341, ILI9488 and GC9A01 LCDs, RGB panels, Nokia 5110, 12864, HDMI and e-paper |
| **More brands** | Elecrow, Sunton (Cheap Yellow Display), Viewe, LilyGO, Espressif, M5Stack, Guition, Seeed Studio, Makerfabs, Adafruit, Arduino and Wireless-Tag |

A blue tick means **ready to use**. A board with one exports a project you can build, and a display on its own had its size and driver checked against its brand's page or an open source driver, so you only add your wiring. A green tick means the pins were checked, and you add the display driver. Every page links to its source. One-colour displays start in black and white, and any other display works through a custom size.

<br>

## Exports

Every change to the code generators is tested against real toolchains. The suite builds 168 projects, covering every template on ten different displays plus projects that use every widget, option, font, picture and action, and compares each result with the editor.

| Export | How it is checked | Result |
|---|---|:-:|
| C for LVGL 8.4, 9.2, 9.4 and 9.6 | Compiled with `-Wall -Wextra -Werror`, rendered, compared byte for byte | 127 / 127 identical |
| LVGL XML | Loaded by LVGL 9.4's XML engine, rendered and compared | 127 / 127 identical† |
| ESPHome YAML | Validated with `esphome config` | 127 / 127 valid |
| MicroPython | Run on lv_micropython, rendered and compared | 126 / 127 identical* |

Not using LVGL? A drawing, an animation or a whole screen can also be saved as ready code for Adafruit GFX, U8g2, TFT_eSPI, LovyanGFX and M5GFX, Arduino_GFX, GxEPD2, framebuf in MicroPython, CircuitPython, ESPHome and Flipper Zero, or as PNG, GIF and BMP files.

<sub>* The MicroPython binding does not expose LVGL's spinner, so it is drawn as an animated arc instead. Fonts other than Montserrat need firmware with LVGL's font loader, which the standard build leaves out.<br>† Pictures stay in the C export; the XML export leaves them out. Tabs in an XML screen open on the first tab, except on your first screen.</sub>

<br>

## How it works

<img src=".github/assets/how.png" alt="Design on an LVGL canvas, keep one JSON project, export code for every stack, verified pixel for pixel" width="100%">

A project is a small JSON file describing the board, the screens and the widgets. The canvas turns it into a script for the Epixo runtime, which builds real LVGL objects inside WebAssembly. The exporters turn the same file into code. Because both paths start from one source, the test suite can prove that what you export draws exactly what you designed.

| Part | What it is |
|---|---|
| `apps/editor` | The editor: plain JavaScript with no framework, plus the LVGL engine in WebAssembly |
| `apps/web` | The Epixo website and community, built with Next.js and running on Cloudflare's edge, plus the remote MCP endpoint for AI apps |
| `apps/mcp` | The local MCP server: lets AI apps design in Epixo on your computer, with a live editor and real LVGL renders |
| `runtime` | The small C runtime that builds LVGL screens from a script, shared by the canvas, Live Mirror and exports |
| `engine` | The WebAssembly build of LVGL and the runtime |
| `tests` | Unit tests and the pixel verification suite |

<br>

## Privacy and security

Sign-in uses Apple, Google or GitHub, so Epixo never sees a password, and never asks for an email address. Projects stay private until you publish them or share them with a team. You can download everything Epixo keeps about you, sign out of every device, or delete your account from Settings. Every request is validated and rate limited, scanners are turned away before they reach the app, uploads are inspected, and a strict Content Security Policy keeps third-party scripts out. The code is scanned with CodeQL on every change.

Putting Epixo on your own domain? Follow the [launch guide](LAUNCH.md).

Found a problem? Please report it privately, as described in the [security policy](SECURITY.md).

<br>

## Roadmap

- [x] LVGL engine in the browser, with every board set up for you
- [x] Pixel-verified exports for C, XML, ESPHome and MicroPython
- [x] Community, remixing and maker profiles
- [x] Guided first run and a friendlier editor for beginners
- [x] Design from Claude, ChatGPT and other AI apps over MCP
- [x] "Which export do I need?" chooser
- [x] Pictures, rollers, text fields and keyboards
- [x] Actions that call your firmware code
- [x] 21 device fonts in 19 sizes, with five larger ones for readings
- [x] Tabs and tables
- [x] Your own font files
- [x] Live data bindings from sensors
- [x] Team projects and shared libraries
- [x] A studio for drawing and animation, with GIF and video import
- [x] Code for display libraries other than LVGL
- [ ] Epixo Editor Pro, with AI design built in

<br>

## Feedback

- **Found a bug?** [Open a bug report](https://github.com/NextBuilder/Epixo-Editor/issues/new?template=bug_report.yml)
- **Missing a display?** [Request it](https://github.com/NextBuilder/Epixo-Editor/issues/new?template=board_request.yml)
- **Have an idea?** [Suggest a feature](https://github.com/NextBuilder/Epixo-Editor/issues/new?template=feature_request.yml)

See [CONTRIBUTING.md](CONTRIBUTING.md) for how we work with contributions.

<br>

## License

Copyright © 2026 Kishan Pratap Singh, Next Builder. All rights reserved. The source is published so it can be read and reviewed; it may not be copied, modified or redistributed. See [LICENSE](LICENSE).

**What you make is yours.** Designs you create and the code Epixo generates from them belong to you, including the runtime files bundled into your exports, so you can ship them in personal and commercial products.

Epixo is built on [LVGL](https://lvgl.io). Board names and trademarks belong to their owners. See [third-party notices](THIRD_PARTY_NOTICES.md).

<br>

<p align="center">
  <img src="apps/web/public/brand/epixo-mark.png" alt="" height="28"><br>
  <sub>Designed and built by <b>Next Builder</b></sub>
</p>
