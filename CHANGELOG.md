# Changelog

Notable changes to Epixo. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- The dashboard shows what the site used today of Cloudflare's free limits, and warns from half of one.
- `tests/cost.mjs` shows what each kind of request costs: processor time, and rows read and written.
- A check every Monday for security problems and newer versions of packages. It makes no branches and no pull requests.
- `tests/exports.sh` checks the LVGL XML, ESPHome and MicroPython exports in one go.
- **Show more** at the end of Community, so every project can be reached.
- A small copy of each picture is kept when you publish, so lists load faster and stay sharp.
- Each account holds up to 100 MB of projects, versions, library parts and published projects. Settings shows what takes up room, and you are told at 80%. When an account is full, your work stays in the browser and is saved as soon as there is room.
- Earlier versions, pictures and backups are ready to move to file storage, so the database stays small. Versions open and come back as before.
- A clear page with a way to try again when something fails, and a loading view for your own pages.
- The dashboard shows how full the database is, what broke in people's browsers, and when to download a new backup.
- Sign-in methods in Settings: link GitHub, Google or Apple to the account you have, and unlink them. It works only within ten minutes of signing in, never joins two accounts, and never removes your last way in.
- The owner is told about every new sign-in to the owner account, with the time, country and browser, and can sign every other browser out from there.
- A health check at `/api/health`, and an hourly check of the live site.
- The unit tests and the type check run before every publish, and a failure stops it. The browser tests run on GitHub for every change.
- A new icon set for your screens: 303 solid icons in 16 groups, each in its own colour. Add one as it is, or moving. The earlier icons are still there under **More icons** and in search, and projects you already made keep theirs.
- Every template uses the new icons, chosen to match what they stand for and placed straight on the card.
- AI apps can place these icons by name, still or moving.
- Four new fonts for your screens: Geist, Urbanist, Sora and Plus Jakarta Sans. Eleven fonts now go up to 96 px. All four are in every export, and Geist and Plus Jakarta Sans Bold join the Epixo library.
- Projects in the community can move: a short film plays when a screen comes into view, and again when you point at it. It stays still for people who ask for less motion.
- See one kind of display at a time on a profile: colour, AMOLED, round, wide, OLED or e-paper.
- Every template is redesigned to look like a finished product: bold gauges with straight ends, two-part tiles for ports, colour that fades, and large slanted readings. On round displays the gauge follows the edge of the glass.
- Four new templates: EV Charger, E-bike Dash, Air Quality and Espresso Machine. The Power Bank now has pages for its ports and its health.
- Panels and buttons can fade from one colour to another, gauges can have straight ends, and charts can have a line of any thickness without dots. All of it is in every export.
- The library draws a page larger or smaller with `screen.scale()`, and everything stays sharp. New example: a power bank with four pages. All other examples have a new look.
- The library page shows its examples as live screens with nothing around them, drawn with every pixel your screen has.
- The example sketch on the library page and all code in the docs are shown in a coloured code window, like the one on the homepage.
- The charger, power bank and watch examples of the library have a light look, and charging ports are easier to read on light screens.
- Export a whole design as a sketch for the Epixo library, for all supported displays: screens, taps, live values, own fonts, pictures and movement. Each sketch comes with the start-up code of the display and a file for PlatformIO. The code panel shows it too, and the studio has it for a single drawing.
- A page for the library at `/library`, with its example sketches running live in the browser.
- The Epixo library: our own graphics library for Arduino, PlatformIO and ESP-IDF, in `libraries/Epixo`. It has 43 components, 1,431 icons in three styles, 77 icons that move, fonts for many languages, gradients, light, layers, springs, keyframes and page transitions. It draws on TFT, OLED, AMOLED and e-paper displays, on its own or on top of TFT_eSPI, LovyanGFX, Arduino_GFX, Adafruit GFX, U8g2 and GxEPD2, and runs on ESP32, ESP8266, Raspberry Pi Pico, STM32 and Arduino Mega.
- Versions: Epixo keeps earlier versions of a project while you work. Look at one, restore it, or keep one under a name. Restoring never loses what it replaces.
- Folders, search and sorting for your projects.
- Private links: show a project to a client or a friend without publishing it, and turn the link off at any time.
- Groups and guide lines in the editor.
- A studio for drawing and animating, inside the editor. Pencil, eraser, fill with patterns, line, rectangle, oval, polygon, text and icons, with mirror drawing, a selection you can move, turn, resize and copy, and up to 24 layers with their own opacity.
- Animations frame by frame: a timeline you can reorder, copies, a faint view of the frames around, a time for each frame or for all, frames per second, repeats and playback while you draw.
- Import a GIF, a video, several pictures, a sheet of frames or a picture written in code. Choose the part, the length, the size, the frames per second and the colours before it comes in. Everything happens on your own device.
- Colours matched to the display: one colour, greys, and the exact inks of 3-colour, 4-colour, E6 and 7-colour e-paper, with three ways to mix dots.
- Save a drawing as PNG, GIF, BMP, a sheet of frames or a ZIP of frames.
- Ready code for a drawing, an animation or a whole screen with Adafruit GFX, U8g2, TFT_eSPI, LovyanGFX and M5GFX, Arduino_GFX, GxEPD2, LVGL 8 and 9, MicroPython, CircuitPython, ESPHome and Flipper Zero, or as plain numbers. The library that suits the display is chosen for you.
- An owner dashboard at `/admin`. One person owns the site, named by GitHub account number in the published settings, so nobody can claim it from the site or the database. It covers people, projects, badges, announcements, settings, security, the audit log and backups.
- Two-factor codes protect the dashboard, with recovery codes, and the most powerful changes ask for a fresh one.
- An audit log of every admin change that the database itself refuses to edit or delete, and a list of security events such as refused sign-ins and wrong codes.
- Badges for makers, featured projects, approval before publishing, suspended accounts, announcements, and switches that pause any feature or the whole site.
- Daily encrypted backups, kept for 30 days, that the owner can download and restore.
- Totals for visits, active people, sign-ups, features used, answer time and errors, without recording who did what.
- Moving icons: 77 icons drawn for Epixo as one family, with even line weight, soft tone and one accent colour each. They run on every display Epixo exports for, and each has its own colours, speed, smoothness and number of repeats. Every one of them can also be used as a still icon.
- An icon library: more than 1,400 still icons in three styles with search. Add one as it is, or give it a motion such as Pulse, Swing or Fill up.
- Shapes: stars, hearts, arrows, speech bubbles, rings, lines and more, with colour, outline and turn.
- Pictures can use fewer colours to take less space on the board, and can keep sharp pixels when made larger.
- LVGL XML now includes pictures, shapes and animations.
- Moving a widget no longer restarts what is playing on the screen.
- Displays, not only boards: every Waveshare LCD, OLED, e-paper, Raspberry Pi and HDMI display, and the common displays without a brand under Generic. Each one was checked against its maker's page or an open source driver and links to it.
- Ready to use: the blue tick and a section of its own on the displays page, for boards that export a project and for checked displays.
- Every Waveshare board with a screen, from the 0.85 inch ESP32-C6 to the 13.3 inch E6 e-paper: ESP32, ESP32-S3, C3, C5, C6, P4 and S31, and RP2350. The Pico displays, the Arduino touch shields and the Raspberry Pi panels are there too.
- Types of display to choose from on the Templates and Displays pages and in the editor: ESP32, Pico and more, LCD, OLED, E-paper, E6 colour e-paper, Raspberry Pi, HDMI and USB-C, and Generic. E-paper splits further into black and white, 3-colour, 4-colour, E6 colour and 7-colour.
- All templates have a new look: white cards on a soft grey, thin outlines, slanted readings and clear colour. OLED and AMOLED displays get the same design in black, because their black pixels are switched off. Colour e-paper uses only the inks it has, and one-colour displays get black and white. A design you move to another display follows.
- Changing the theme now carries every colour with it: greens, oranges and reds turn brighter on dark screens and deeper on light ones, and text on a coloured card stays readable.
- Two new templates: Power Bank and Clock.
- Readings rise to their value when a screen opens in Try it, on the homepage, and when you point at a template. People who ask their device for less motion see them at once.
- Exo 2 Italic, a slanted font for readings with sizes up to 96 px, and a Black theme.
- Sharp pictures: small displays used to be stretched to fill their card, which made them blurry. They are now drawn larger with larger letters, on every page, on the editor's canvas and in published projects. To see the exact pixels your display will show, search for "Show real pixels" in the editor.
- Previews of one-colour displays glow in their own colour, such as blue or yellow OLED.
- Very small displays get a layout with one large reading.
- Search finds displays by driver, by kind and by size either way round.
- Templates opens on every display as a picture, with search. Pick one and see each template built for it.
- Import: add one or more Epixo project files to your account from Your projects, including the file from Settings. Everything is checked and cleaned first.
- Transfer: give a project to someone by their handle. It becomes theirs when they accept, and nothing about the transfer is kept.
- Every template is redrawn. They fit every board in both directions with no cut text, no touching widgets and no empty bands, and a test checks each one on every board.
- A new homepage: one screen you can try, clearer sections and about half the download. The live engine loads only when someone reaches for the screen.
- `SIGN_IN` in `wrangler.jsonc` decides who may have an account. It is set to `owner`, so only the owner can sign in for now. Everyone can still browse, design, export and open published projects. Set it to `open` to let anyone join.
- Community opens with one project shown large, and a pinned project gets the same treatment on a profile.
- Teams: share projects with people you invite by handle, as owners, editors or viewers. Changes show up for everyone within seconds. Leaving a team, or deleting it, never takes anyone's work away.
- A library for widgets you want to use again, on your own or with a team. Save any selection from its right-click menu and add it to any project, scaled to fit the board.
- Live data: name the reading a widget shows and every export gets a function for it, such as `ui_set_temperature(21.5)`, in C, LVGL XML, MicroPython and ESPHome. Widgets with the same name change together, labels keep their units and decimals, and Try it lets you move each reading by hand.
- Your own fonts: add a TTF, OTF or WOFF file from the font menu and use it on the canvas and in every export. The file stays in your browser, and the project holds only the letters at the sizes you use.
- Tabs: put several pages of widgets on one screen, with the bar at the top or bottom. Drop a widget on the open tab and it stays there, moves with it, and is exported inside it to C, LVGL XML, ESPHome and MicroPython.
- Tables: rows and columns that size themselves to your text and scroll when there are too many rows.
- A Sensor Station template with readings, a table and controls on three tabs.
- A tick on every board whose size, chip, display and pins were checked against code from its maker or a driver library that supports it: 111 of 113. Each board page and the editor's board panel list the pins with a link to the file, and the generic main file starts with the wiring.
- Board ticks have two colours: blue when the export is ready to build, green when the pins are verified. The filters on the Boards page show the same ticks.
- Ticks beside names: green for makers an admin has verified, blue for admins. Only the server decides who has one, and tick symbols are removed from names.
- 16 more fonts for your screens, each in 19 sizes: Montserrat Bold, Inter, Inter Bold, Poppins, Manrope, Outfit, Nunito, Space Grotesk, Barlow Condensed, Rajdhani, Oswald, Bebas Neue, Orbitron, JetBrains Mono, Fraunces and Instrument Serif. Choose one for all screens or for a single widget, and see every name in its own font. The canvas draws the same font data that goes into C, LVGL XML, MicroPython and Live Mirror, and ESPHome loads the same families from Google Fonts. Only the fonts and sizes you use go into the export.
- A `set_font` tool, so Claude, ChatGPT and the built-in AI can choose fonts too.
- Select several widgets with a box or Shift-click, then move, align, space out, restyle, copy or delete them together.
- Right-click menus on the canvas, layers and screens, with copy and paste of a widget's style.
- A colour picker that shows the colours your project already uses, a palette and an eyedropper.
- Screen tabs above the canvas: double-click to rename, right-click to duplicate, reorder or delete.
- An 8 px grid with snapping, layers you drag into order, and a shortcuts sheet (press ?).
- Sign in with Apple, next to Google and GitHub. The sign-in page shows only the ways that are set up.
- `npm run deploy` in `apps/web`, which builds, updates the database and publishes.
- `robots.txt` and a sitemap with every guide and board.
- Pictures: an Image widget for logos and photos. Choose a picture in the inspector, or drop or paste one onto the screen. It is exported as LVGL image data for LVGL 9 (RGB565, with an alpha plane when needed) and for LVGL 8 at 16-bit, byte-swapped 16-bit and 32-bit colour, and as an image file for ESPHome.
- Roller, Text field and Keyboard widgets. A keyboard types into the first text field on its screen and into any field that gets focus, and a text field runs its action when you press Enter. New keyboards sit full width along the bottom of the screen.
- A Wi-Fi Setup template with a network roller, a password field and a keyboard. Round and very short screens get a compact version.
- Design Doctor warns about pictures not chosen yet, rollers with one choice and keys too small to tap, and adds a keyboard in one tap for a text field that has none. The Device tab shows the flash your pictures use.
- Export asks what you build with (Arduino IDE, PlatformIO, ESP-IDF, ESPHome or MicroPython), picks the parts that needs and remembers your choice.
- An end-to-end test suite, `npm run e2e`, that drives the website and the editor in a real browser.
- Actions: give any button, card, icon, label, switch, checkbox, slider or dropdown a name under **Run code**, and the export calls your own function when it is tapped or changed. C exports declare `ui_action_<name>()` in `ui.h` with empty weak defaults, so the project builds before you write yours and a new export never overwrites it. MicroPython gets `ui.actions`, ESPHome gets one script per action, and LVGL XML registers each callback. Try it shows which action a tap runs.
- The export README now explains how to change widgets from firmware, with a starter function for every action.
- A new guide, Connecting your firmware.
- Social links for 31 platforms, added and removed from an iOS-style picker in Settings and shown with each platform's own mark.

### Removed
- AI design inside the editor: the Ask AI bar, building a screen from a picture, and AI credits, with their settings and limits. AI works through MCP only, from Claude, ChatGPT or any app that supports it, and it stays free. A built-in version is planned for Epixo Editor Pro.

### Changed
- The site needs much less of Cloudflare: saving a project writes 2 database rows instead of 5, opening the API takes about a third of the processor time at first, and the totals and the Trending list write a small part of what they did.
- An open editor asks for changes seldom while nothing happens, and at once when you come back to it. It saves to your account at most every ten seconds while you work, or every three in a shared project. Your browser still keeps every change at once, and closing the page sends the last one.
- Lists in Community show new projects to signed-out visitors within about five minutes. Views are added every hour.
- The download in Settings now also holds saved posts, reports, notifications, sign-ins, the days you were active and a list of earlier versions.
- Bug reports and ideas are welcome, and pull requests are not taken.
- Community, Makers, search and profiles answer in a few milliseconds, also with 100,000 accounts and 50,000 projects. Search still finds parts of words, and needs at least two letters.
- Community shows still pictures first and starts the films when they come into view. It loads about a third less, and nothing moves while it loads.
- The editor draws its display at the right size from the start, so nothing jumps while it loads.
- Signed-out visitors need one request for a page instead of two, and a project's page is shared between visitors.
- Limits count per account, so people who share one connection, such as a school or an office, no longer slow each other down.
- Displays are listed by brand, and a manufacturer is only named, as its own detail with a link, when an official document for that product gives it. That covers 33 displays so far, from Arduino, Elecrow, Espressif, LilyGO, M5Stack, Seeed Studio and Waveshare. A brand is no longer called a maker anywhere, including in what AI apps receive over MCP.
- Sunton is listed as Sunton. CYD, the nickname of one of its boards, still finds them in search.
- A quieter website: a refined type scale with a smaller profile name, one line for followers and likes that appears once there is something to show, and no more counts of boards, brands and projects. Community cards name the maker, profile cards name the board, and projects use the full width of a profile.
- Makers lists everyone first, and Available for work narrows it down.
- Social links are a clean row of official logos on round badges in each brand's colour, on profiles, in the footer and in Settings.
- Pages run only Epixo's own scripts. Every page carries a one-time code, so script slipped into a page by an attacker is refused by the browser.
- Public pages are shared from memory as well, so signed-out visitors get them at once on a `workers.dev` address too, not only on a custom domain.
- Export zips are compressed, so they download faster.
- A new editor design: an icon rail, flat panels, one contextual inspector, the Geist typeface, icons throughout and far less text. Design Doctor and Device moved to the left, and explanations moved into tooltips.
- Undo takes back one edit at a time in the inspector, and opening a field no longer adds an empty step.
- Pages load the next page only when you point at a link. Opening the community used to start 41 page renders in the background; now it starts none.
- Signed-out visitors get public pages from a shared copy that refreshes every minute, and guides and other fixed pages are served without starting Next.js.
- The editor's scripts, engine and fonts are kept by the browser until they change, the engine compiles while it downloads, and fonts come from Epixo instead of Google.
- A quarter less script on every page: only the icon weights in use are sent, and the board database stays off pages that do not need it. The logos are a third of their old size.
- The editor checks for AI changes every few seconds only when you have an AI connection.
- Handles for new Google and Apple accounts come from your name, never your email address.
- The AI knows the new widgets, pairs text fields with a keyboard and names actions for firmware hooks.
- Signed-in makers who already have projects no longer see the first-run welcome on a new device.
- Text fields centre their text and hide the scrollbar.
- Secondary text is darker in light mode so it meets a 4.5:1 contrast ratio, and text selection, the caret, scrollbars and links take the site's colours.
- The home page drops the label above the headline and the gradient number, and shows the verification results as a plain table.
- One icon family across the website and the editor (Phosphor), with real brand marks for social links.
- The home page shows real LVGL renders, a Design Doctor list and the firmware code you write, in place of coloured icon cards.
- Scroll and entrance animations are shorter, and LVGL thumbnails you have already seen draw instantly.
- Maker cards no longer show empty slots for makers with fewer than three projects.
- The Activity rings template spaces its goals evenly on tall, narrow screens such as the T-Display-S3.

### Fixed
- Deleting an account or a post also deletes the reports about it, and the reports that person sent.
- A new announcement shows at once on your own domain too, where it could stay hidden for up to ten minutes.
- Dates such as "5m ago" and the year in the footer no longer make a page redraw itself when the minute or the year turns while it loads.
- Exporting C code for a design with a very large picture no longer fails.
- In the LVGL XML export, a text field on one line keeps its height when the text is taller than the field.
- A full-screen picture on a round display, and text on top of a picture, no longer give a false warning.
- Arduino exports for displays on four data lines (QSPI) no longer swap the two halves of each colour the wrong way.
- Profiles without a sidebar use the full width, and the tick sits close to names that were stored with a space at the end.
- Saving never overwrites newer work. When the same project changed in another tab, on another device or by a teammate, the editor asks whether to keep your version as a copy.
- A save that fails, for example while offline, is tried again until it reaches your account.
- Signing out clears the open project from the browser, unless it holds changes that are not saved yet.
- Projects between 240 and 600 KB, such as ones with several fonts or pictures, now save to your account instead of staying in the browser.
- Closing the font menu while its previews load no longer causes an error.
- An ESPHome export now builds when a screen has a name ESPHome reserves, such as Open or Setup.
- The CrowPanel 1.28 Rotary is listed with its ESP32-S3 chip, and displays on Quad SPI get the byte order they need.
- Typing text directly on the canvas no longer stops after one letter when the mouse moves.
- The runtime compiles with GCC 14 and newer on LVGL 9.4 and 9.6, where a missing declaration had become an error.
- Links in page previews use the site's real address.
- Liking, saving and following twice at the same moment can no longer fail or miscount.
- The home and pricing pages no longer scroll sideways on phones.
- CI passes again: the dependency review job, which needs a repository setting that is off, is gone, and npm audit already checks every change.

### Security
- The build tools use `glob` 15, `ws` 8.23.4 and `minimatch` 11.0.33, which fixes seven warnings. Visitors never ran any of them.
- The dashboard, two-factor and backups are locked with `DATA_KEY` only, and no longer with the GitHub sign-in secret when it is missing. The health check fails without it.
- A new backup counts only after it has been read back and opened.
- The dashboard has one owner and no other admins. The database refuses rows in the `admins` table, and nothing reads it any more.
- Changing the database cannot make someone the owner or skip a two-factor code: both need proof made with a key that is not in the database.
- Strangers get the same page at every dashboard address as at any made-up address, whatever the method, and `robots.txt` no longer names it.
- Setting up two-factor signs out every other browser.
- Next.js 16.5.3, OpenNext for Cloudflare 1.21.2 and Wrangler 4.177, fixing seven Next.js advisories and the critical and high ones in the build tools. `npm audit` finds nothing.
- Rate limits count in one step, so a burst of requests cannot slip past them, and an IPv6 network counts as one visitor. Comments, publishing and hire requests also have daily limits.
- Requests from vulnerability scanners, floods from one address and oversized uploads are refused before they reach the app.
- Moderators are set by GitHub account number (`ADMIN_GITHUB_IDS`) instead of by handle, which someone else could have claimed. `ADMIN_HANDLES` is gone.
- AI requests are fully validated, and `AI_DAILY_LIMIT` caps what the whole site can spend in a day.
- GitHub sign-in uses PKCE, Google is no longer asked for an email address, and sign-in cookies are locked to the site.
- A stricter Content Security Policy without Google Fonts, a honeypot on the waiting list, and no request logs, since AI connection links carry their key in the address.
- Expired sessions and rate limit records, including network addresses, are deleted every hour.
- Next.js 16.4.3 with OpenNext for Cloudflare 1.20.13, fixing three critical Next.js advisories (GHSA-2464-fhr4-w9xw, GHSA-p3m5-59mp-jv5r and GHSA-673q-mjm6-r5xr).
- Wrangler 4.152, PostCSS 8.5.31 and the CodeQL action 4.39.1. Patched glob and undici inside the build tools, so `npm audit` finds nothing.

## [0.7.0] - 2026-10-26

### Added
- Notifications for likes, comments, new followers, hire requests and remixes, with a bell in the header. Repeat likes and follows from the same person do not pile up.
- A Following feed in the community, showing new work from makers you follow.
- Save any project and find it again under Saved.
- Your projects as a grid of real LVGL thumbnails, with duplicate and delete.
- An account menu with quick links to projects, requests, saved, profile, AI connections and settings.
- Light, dark and automatic appearance across the whole site, shared with the editor.
- In Settings: download all your data, sign out of every device, and delete your account.

### Changed
- A quieter website: a refined type scale with a smaller profile name, one line for followers and likes that appears once there is something to show, and no more counts of boards, brands and projects. Community cards name the maker, profile cards name the board, and projects use the full width of a profile.
- Makers lists everyone first, and Available for work narrows it down.
- The whole website is redesigned: Apple system type, a calm grey palette with one blue, pill buttons, a glass navigation bar, grouped lists, segmented controls and much less text on every page.
- Profiles are centred like a contact card, with a soft colour wash in place of the dark banner.
- Comments read like a chat, with a composer that sends on Enter.
- Avatars without a photo get a gradient that stays the same for each maker everywhere.

### Security
- Sign-in links can no longer redirect to another site through paths like `/\example.com`.
- Requests with an `Origin: null` header are refused cleanly instead of failing.
- Reports must point at a real project and count once per person.
- Uploaded images are served with a sandboxing Content Security Policy.
- The site sends `object-src 'none'` and `X-Frame-Options: DENY`, and expired sessions are cleared at sign-in.

## [0.6.0] - 2026-10-26

### Added
- A redesigned editor that feels like a native app: the canvas fills the window under floating glass panels, with spring motion, sliding segmented controls, light and dark mode that follows your system, focus mode, zoom to the pointer, space-drag panning and pinch to zoom on touch screens.
- An Ask AI bar under the canvas. It edits the open screen or builds a new one while you watch, and every AI change is one undo step. Press / to use it.
- A welcome for first-time makers: pick a popular board, then start from an idea, a blank screen or a sentence for AI, followed by three short tips.
- Design from Claude, ChatGPT and other AI apps over MCP. Make a private link at /connect, add it as a connector, and changes appear in the open editor within seconds with a note saying who made them.
- A local MCP server in `apps/mcp` that needs no packages. It saves projects as files, serves the editor with a live two-way link, renders screens with real LVGL so the AI can see its work, and exports code to a folder.
- One set of AI tools in `core.js`, shared by the editor, the local server and the website, with tests.
- A Designing with AI guide in the docs.

### Changed
- A quieter website: a refined type scale with a smaller profile name, one line for followers and likes that appears once there is something to show, and no more counts of boards, brands and projects. Community cards name the maker, profile cards name the board, and projects use the full width of a profile.
- Makers lists everyone first, and Available for work narrows it down.
- Panels and thumbnails redraw much faster: rendered screens and template previews are cached.
- Pressing on the canvas ends typing in a field, so shortcuts like Delete and ⌘Z act on the design.
- Preview is now called Try it.

## [0.5.1] - 2026-10-16

### Added
- Repository layout: `apps/web`, `apps/editor`, `runtime`, `engine`, `tests`.
- Unit tests that export every template on all 113 boards and check Design Doctor.
- GitHub Actions: CI, pixel verification on LVGL 8.4, 9.2, 9.4 and 9.6, CodeQL and Dependabot.
- Design Doctor finds widgets or screens whose names would clash in generated code, with a one-click fix.
- Design Doctor warns when two pieces of text overlap.
- Published screens and profile photos can be stored in Cloudflare KV when R2 is not set up, with edge caching for fast loading.
- Every build is smoke-tested: CI starts the site and checks every page before anything ships.

### Fixed
- An ESPHome export now builds when a screen has a name ESPHome reserves, such as Open or Setup.
- The Activity Rings template overlapped its text on round displays, and the Energy template did on very narrow screens. Both now lay out cleanly on all 113 boards in both orientations.
- Two widgets on one screen could get the same name (by renaming, pasting or AI), which broke the exported code. Names are now always kept unique.
- Screen names that differ only by symbols or letter case ("Home-1" and "home 1") no longer clash in generated code.

### Security
- The session cookie uses the `__Host-` prefix in production.
- The test sign-in is refused on HTTPS even if `DEV_LOGIN` is set.

## [0.5.0] - 2026-10-13

### Added
- iOS-style motion system: spring curves, page transitions, scroll reveals, sheets, like burst, counters, shimmer loading and a sliding navigation indicator. All of it turns off with Reduce Motion.

## [0.4.0] - 2026-10-13

### Added
- Maker profiles with headline, location, skills, 12 kinds of social links and a pinned project.
- "Available for work" with hire requests, an inbox and daily limits.
- Following makers, and a searchable makers directory.
- Profile photo uploads.

## [0.3.0] - 2026-10-09

### Added
- Community: publish projects with LVGL-rendered screens, likes, comments, reports and remix with credit.
- Accounts with GitHub and Google sign-in, saving to the cloud, dashboard and AI credits.
- Website pages: home, boards, templates, docs, pricing, privacy and terms.

## [0.2.0] - 2026-10-09

### Added
- Editor with LVGL 9.2 compiled to WebAssembly, 113 boards, 13 widgets and 8 templates.
- Exports: C for LVGL 8.4 and 9.x, LVGL XML, ESPHome YAML, MicroPython and PlatformIO board packs.
- Design Doctor, Live Mirror and AI design.
- Verification suite comparing every export pixel by pixel.

[Unreleased]: https://github.com/NextBuilder/Epixo-Editor/compare/v0.7.0...HEAD
[0.7.0]: https://github.com/NextBuilder/Epixo-Editor/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/NextBuilder/Epixo-Editor/compare/v0.5.1...v0.6.0
[0.5.1]: https://github.com/NextBuilder/Epixo-Editor/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/NextBuilder/Epixo-Editor/releases/tag/v0.5.0
[0.4.0]: https://github.com/NextBuilder/Epixo-Editor/releases/tag/v0.4.0
[0.3.0]: https://github.com/NextBuilder/Epixo-Editor/releases/tag/v0.3.0
[0.2.0]: https://github.com/NextBuilder/Epixo-Editor/releases/tag/v0.2.0
