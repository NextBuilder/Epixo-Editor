# Third-party notices

Epixo is built on the work of these projects. Each keeps its own licence.

| Component | Where it is used | Licence |
|---|---|---|
| [LVGL](https://github.com/lvgl/lvgl) | Compiled into `apps/editor/epixo-lvgl.wasm`; target of all exports | MIT |
| Montserrat font (bundled with LVGL) | Text rendering in the engine | SIL Open Font License 1.1 |
| [ESP32_Display_Panel](https://github.com/esp-arduino-libs/ESP32_Display_Panel) | Port files in `apps/editor/packs/espanel/` | Apache 2.0 (`LICENSE-ESP32_Display_Panel.txt`) |
| [JSZip](https://github.com/Stuk/jszip) | Building export zip files in the editor | MIT (dual-licensed MIT or GPLv3) |
| [Next.js](https://github.com/vercel/next.js), [React](https://github.com/facebook/react) | Website | MIT |
| [OpenNext for Cloudflare](https://github.com/opennextjs/opennextjs-cloudflare) | Running the website on Cloudflare Workers | MIT |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) | Website styling | MIT |
| [uqr](https://github.com/unjs/uqr) | The setup code for two-factor sign-in | MIT |
| [Zod](https://github.com/colinhacks/zod) | Input validation on the server | MIT |
| [Phosphor Icons](https://github.com/phosphor-icons/core) | Interface icons in the editor and website, and the still icons for device screens in `apps/editor/icons/` (licence text in `LICENSE` there) | MIT |
| [Simple Icons](https://github.com/simple-icons/simple-icons) | Social network marks on profiles | CC0 1.0 |
| Montserrat Bold, Inter, Inter Bold, Poppins, Manrope, Outfit, Nunito, Space Grotesk, Barlow Condensed, Rajdhani, Exo 2, Oswald, Bebas Neue, Orbitron, JetBrains Mono, Fraunces, Instrument Serif, Geist, Urbanist, Sora and Plus Jakarta Sans (via [Fontsource](https://fontsource.org)) | Fonts for device screens in `apps/editor/fonts/`, converted with [lv_font_conv](https://github.com/lvgl/lv_font_conv). Copyright lines are in `OFL.txt` there. `tests/fonts/bebas-neue.woff` is one of the same files, for tests | SIL Open Font License 1.1 |
| [Ionicons](https://github.com/ionic-team/ionicons) | The solid icons for device screens in `apps/editor/icons/set.json` and in the templates, redrawn as single shapes (licence text in `LICENSE` there) | MIT |
| [Material Symbols](https://github.com/google/material-design-icons) | Icons that Ionicons does not have, in the same set | Apache License 2.0 |
| X11 misc-fixed fonts by Markus Kuhn and others | Small pixel fonts in `apps/editor/studio/fonts.json` | Public domain |
| Fonts, still icons and display start-up tables in the Epixo library | `libraries/Epixo/`, listed with their licences in `libraries/Epixo/extras/licenses/` | OFL 1.1, MIT, BSD and public domain |
| Geist, JetBrains Mono, Montserrat (via [Fontsource](https://fontsource.org)) | Fonts in the website and editor | SIL Open Font License 1.1 |

Board specifications were cross-checked against ESP32_Display_Panel, [rzeldent/platformio-espressif32-sunton](https://github.com/rzeldent/platformio-espressif32-sunton) and makers' public wiki pages.

All product names and logos belong to their owners. Their use in Epixo identifies compatible hardware and does not imply endorsement.
