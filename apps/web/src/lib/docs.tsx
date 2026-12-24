import type { ReactNode } from "react";

export type Doc = { slug: string; title: string; summary: string; group: string; body: ReactNode };

export const DOCS: Doc[] = [
  {
    slug: "getting-started",
    group: "Start here",
    title: "Getting started",
    summary: "Your first screen on a real board in about five minutes.",
    body: (
      <>
        <p>Epixo is an LVGL screen designer that runs in your browser. The canvas is drawn by LVGL itself, compiled to WebAssembly, so what you see is what your board will show.</p>
        <h2>1. Pick your display</h2>
        <p>Open the <a href="/editor">editor</a> and press the display name at the top. Displays are grouped by maker, and <strong>Generic</strong> holds the common ones without a brand. Search by name, driver or resolution, or choose Custom size for anything else. Round displays get a round canvas.</p>
        <p>A blue tick means it is ready to use: the size and driver were checked against the maker&apos;s own page or an official driver. A green tick marks a board with checked pins that still needs your display driver. One-colour OLED and e-paper displays start in black and white.</p>
        <h2>2. Start from a template or a blank screen</h2>
        <p>Templates lay themselves out for the display you picked. A thermostat dial stays centred on a round watch and spreads out on a 7-inch panel.</p>
        <h2>3. Add and arrange widgets</h2>
        <ul>
          <li>Drag a widget from the left panel onto the canvas.</li>
          <li>Select it to change text, colours, size and behaviour on the right.</li>
          <li>To fit more on one screen, add <strong>Tabs</strong> and drop widgets onto the open tab. Click a tab&apos;s name to open it and fill the next one.</li>
          <li>Set a button&apos;s On tap action to move to another screen. Press Try it to tap through it on real LVGL.</li>
        </ul>
        <p>To change the look of all your text at once, click an empty part of the canvas and pick a <strong>Font for all screens</strong>. You can also give one widget its own font, such as a bold one for a big number, or add your own TTF, OTF or WOFF file from the same menu.</p>
        <h2>4. Check it with Doctor</h2>
        <p>Doctor looks for text that will clip, buttons too small for a finger on your screen&apos;s real size, low contrast and memory that will not fit. Most problems have a one-click fix.</p>
        <h2>5. Export</h2>
        <p>Press Export and tick what you need. For a board with a ready-to-build pack you get a PlatformIO project you can upload straight away. See <a href="/docs/export">Exporting code</a>.</p>
        <h2>Saving your work</h2>
        <p>Sign in and your projects save to your account as you work. You can find them in your <a href="/dashboard">dashboard</a>. Without signing in, your work stays in this browser.</p>
      </>
    ),
  },
  {
    slug: "ai",
    group: "Start here",
    title: "Designing with AI",
    summary: "Ask for a screen in plain words, in the editor or from Claude and ChatGPT.",
    body: (
      <>
        <p>Epixo&apos;s AI builds real LVGL screens, not pictures of them. Everything it makes is made of normal widgets you can select, change and export, and every change it makes is one step you can undo.</p>
        <h2>In the editor</h2>
        <p>Type into the <b>Ask AI</b> bar at the bottom of the editor, or press <b>/</b> to jump to it.</p>
        <ul>
          <li><b>Edit this screen</b> changes what is open: “make the title bigger”, “switch to a dark theme”, “add a battery bar under the header”. Select a widget first and you can just say “make this red”.</li>
          <li><b>New screen</b> builds a whole screen from a description, sized for your board.</li>
          <li>To rebuild a sketch or a photo of another device, press the sparkle button at the top and choose <b>Sketch or photo</b>.</li>
        </ul>
        <p>AI in the editor uses your Epixo AI credits.</p>
        <h2>From Claude or ChatGPT</h2>
        <p>Already pay for Claude or ChatGPT? Connect it to Epixo and design from there, with no Epixo credits used. Your AI can create projects, build and change screens, line widgets up, apply themes, run Design Doctor and read the generated code.</p>
        <ol>
          <li>Open <a href="/connect">AI connections</a> and make a link for your app.</li>
          <li>Add it as a connector. In Claude: Settings, Connectors, Add custom connector. In ChatGPT: Settings, Apps &amp; Connectors, turn on Developer mode, then Create.</li>
          <li>Keep your project open in the editor. Changes from your AI appear within a few seconds, with a note saying who made them.</li>
        </ol>
        <p>Each link only lets that app work on your Epixo projects. Remove it on the same page and it stops working at once.</p>
        <h2>Fully local, with live previews</h2>
        <p>The Epixo source includes an MCP server that runs on your own computer. It keeps projects as files, works offline and lets your AI look at real LVGL renders of its own work. Open <code>localhost:7457</code> while it runs and the editor updates live as your AI designs, and your edits go straight back to it. See <code>apps/mcp/README.md</code> in the source for setup.</p>
        <h2>Tips for good results</h2>
        <ul>
          <li>Say what the screen is for and what matters most: “a garage door panel, the Open button should be huge”.</li>
          <li>Name real data: “temperature, humidity and a 24 hour chart”.</li>
          <li>Ask for one change at a time when you are fine-tuning.</li>
          <li>Finish with “check the design and fix problems”. AI runs Design Doctor for you.</li>
        </ul>
      </>
    ),
  },
  {
    slug: "export",
    group: "Start here",
    title: "Exporting code",
    summary: "What each export contains and where to put it.",
    body: (
      <>
        <p>Export builds a zip with the parts you tick. Every part comes with a README that explains how to use it.</p>
        <h2>LVGL C</h2>
        <p><code>ui/ui.c</code>, <code>ui/ui.h</code> and a matching <code>lv_conf.h</code>. Choose LVGL 8.4, 9.2 to 9.4, or 9.6 in the code panel. Call <code>ui_init()</code> once your display and touch drivers are running. To show readings and react to taps, see <a href="/docs/firmware">Connecting your firmware</a>.</p>
        <pre>{`#include "ui.h"

void setup() {
  // start your display and touch driver first
  ui_init();
}`}</pre>
        <h2>Fonts</h2>
        <p>Montserrat is part of LVGL. Every other font you use comes as its own <code>ui_font_</code> file next to <code>ui.c</code>, one per size, so compile them with your project. Each takes about 4 to 45 KB of flash, and the Device panel shows the total. They are all free to use in products under the SIL Open Font License.</p>
        <p>To use your own, open the font menu and choose <strong>Add your font</strong>. Epixo draws its letters at the sizes your text uses and puts those in the project. The font file itself stays in your browser, so it is not shared with the project. Check that its licence lets you use it in your product.</p>
        <h2>Board pack project</h2>
        <p>For boards with a pack, Epixo adds a ready PlatformIO project (and an Arduino sketch for ESP32_Display_Panel boards) with the display and touch already configured. See <a href="/docs/board-packs">Board packs</a>.</p>
        <h2>MicroPython</h2>
        <p><code>micropython/ui.py</code> for lv_micropython with LVGL 9. Copy it to the board, together with the <code>fonts</code> folder if there is one, and import it after your display is set up.</p>
        <h2>LVGL XML</h2>
        <p>One XML file per screen plus <code>epixo_xml_init.c</code>, which registers the fonts and loads the screens. Needs LVGL 9.4 or newer with the XML module on. See <a href="/docs/xml">LVGL XML</a>.</p>
        <h2>ESPHome</h2>
        <p><code>esphome/epixo_ui.yaml</code> holds an <code>lvgl:</code> block for Home Assistant devices. Charts are left out because ESPHome has no chart widget. See <a href="/docs/esphome">ESPHome</a>.</p>
        <h2>Screen images and project file</h2>
        <p>PNG images rendered by LVGL, ready for a README or a video, and <code>project.epixo.json</code>, which you can open in Epixo again later.</p>
      </>
    ),
  },
  {
    slug: "firmware",
    group: "Start here",
    title: "Connecting your firmware",
    summary: "Show live readings and run your own code when someone taps.",
    body: (
      <>
        <p>An exported screen is a normal LVGL program. Your firmware changes what it shows, and your code runs when someone taps a button or moves a slider.</p>
        <h2>Show live readings</h2>
        <ol>
          <li>Select a widget that shows a reading: a label, arc, progress bar, slider, switch, checkbox, LED, chart, dropdown or roller.</li>
          <li>Under <strong>Live data</strong>, name the reading, such as <code>temperature</code>. Give several widgets the same name and they change together.</li>
          <li>Press <strong>Try it</strong> and move the reading by hand to see your screens follow.</li>
        </ol>
        <p>The export then has one function for each reading. Call it whenever your sensor has a new value:</p>
        <pre>{`void loop() {
  ui_set_temperature(sensor.readTemperature());
  ui_set_status("Online");
}`}</pre>
        <p>In a label, the reading takes the place of the first number and keeps its decimals, so <code>21.5 °C</code> becomes <code>23.0 °C</code>. A label without a number takes text instead. If the sensor gives no reading (<code>NAN</code>), the label shows <code>--</code>. A chart adds the reading as its newest point.</p>
        <h2>Change anything else</h2>
        <p>Every widget is a global in <code>ui.h</code>, named <code>ui_&lt;Screen&gt;_&lt;Widget&gt;</code>. Rename a widget in the editor to give it a clear name, like <code>Temperature</code>.</p>
        <pre>{`lv_label_set_text_fmt(ui_Home_Temperature, "%d C", reading);
lv_arc_set_value(ui_Home_Dial, reading);
lv_obj_add_state(ui_Home_Fan, LV_STATE_CHECKED);`}</pre>
        <p>Call LVGL only from the task that runs <code>lv_timer_handler()</code>, or take the LVGL lock first.</p>
        <h2>Run your code on a tap</h2>
        <ol>
          <li>Select a button, card, icon, label, switch, checkbox, slider or dropdown.</li>
          <li>Under <strong>Run code</strong>, type a name such as <code>fan</code>.</li>
          <li>Write <code>ui_action_fan</code> in a file of your own. Buttons call it when tapped. Switches, sliders and dropdowns call it when they change.</li>
        </ol>
        <pre>{`#include "ui.h"

void ui_action_fan(lv_event_t * e)
{
    lv_obj_t * fan = (lv_obj_t *)lv_event_get_target(e);
    digitalWrite(FAN_PIN, lv_obj_has_state(fan, LV_STATE_CHECKED));
}`}</pre>
        <p>Keep your actions out of <code>ui.c</code>. Epixo writes an empty version of each one there, marked weak, so the project builds before you write yours, and a new export never overwrites your code. Press Try it to see which action a tap runs. The export README lists a starter for every action in your project.</p>
        <h2>Other formats</h2>
        <ul>
          <li><strong>MicroPython:</strong> <code>ui.set_temperature(21.5)</code> shows a reading. For actions, <code>ui.actions[&quot;fan&quot;] = my_function</code> after <code>import ui</code>.</li>
          <li><strong>ESPHome:</strong> each reading is a script called <code>set_temperature</code>. Run it from your sensor&apos;s <code>on_value</code>, as shown at the top of the script list. Each action is a script called <code>action_fan</code>. Put your steps in its lambda.</li>
          <li><strong>LVGL XML:</strong> <code>epixo_xml_init()</code> registers each action, so the same C functions work, and <code>epixo_xml_init.c</code> has the same <code>ui_set_</code> functions.</li>
        </ul>
      </>
    ),
  },
  {
    slug: "teams",
    group: "Start here",
    title: "Sharing and teams",
    summary: "Work together, import projects and give them to other people.",
    body: (
      <>
        <h2>Start a team</h2>
        <ul>
          <li>Open <a href="/dashboard?tab=teams">Teams</a> in your projects and name the team.</li>
          <li>Invite people by their Epixo handle. They see nothing until they accept.</li>
          <li>In the menu of any project, choose the team under <strong>Share with</strong>.</li>
        </ul>
        <h2>Who can do what</h2>
        <p>Owners invite people and change the team. People who can edit change shared projects and the library. People who can view open projects, and get their own copy when they change something. Only the person who made a project can publish or delete it.</p>
        <h2>Working at the same time</h2>
        <p>Changes appear for everyone within a few seconds. If two people change a project at the same moment, the editor asks which version to keep, so nobody&apos;s work is overwritten.</p>
        <h2>Leaving</h2>
        <p>What you shared stays with the team, and you keep a copy. If a team is deleted, each project goes back to the person who made it.</p>
        <h2>Import a project</h2>
        <p>Choose <strong>Import</strong> in <a href="/dashboard">Your projects</a> and pick one or more Epixo project files. In the editor, open Projects and choose <strong>Save a file</strong> to make one. Exports with everything include it as <code>project.epixo.json</code>.</p>
        <h2>Give a project to someone</h2>
        <p>Choose <strong>Transfer</strong> in the menu of a project and type the person&apos;s handle. It stays yours until they accept, and you can take it back until then. After that it is theirs and leaves your projects. A published post stays on your profile. Epixo keeps no record of the transfer.</p>
        <h2>The library</h2>
        <p>Select widgets, right-click and choose <strong>Save to library</strong>. Find them under Templates in the editor, in every project and on every board size. In a team you can save to the shared library too.</p>
      </>
    ),
  },
  {
    slug: "board-packs",
    group: "Hardware",
    title: "Board packs",
    summary: "Ready-to-build projects for boards with known drivers.",
    body: (
      <>
        <p>A board pack is a complete firmware project for one board. You open it, press Upload, and your screen appears.</p>
        <h2>Which boards have a pack</h2>
        <ul>
          <li>Boards supported by Espressif&apos;s ESP32_Display_Panel library, including many Waveshare, Espressif, M5Stack, Elecrow, Guition and Viewe boards. These packs use LVGL 8.4.</li>
          <li>Cheap Yellow Display and similar Sunton and Guition boards supported by esp32-smartdisplay. These packs use LVGL 9.</li>
        </ul>
        <p>The <a href="/boards">displays page</a> lists every board and display, and each page says what is included. A display on its own has no pack, because the wiring is yours: use the C export and add your driver.</p>
        <h2>Using a pack</h2>
        <ul>
          <li>Install VS Code and the PlatformIO extension.</li>
          <li>Open the <code>platformio/</code> folder from the export.</li>
          <li>For esp32-smartdisplay packs, clone the board definitions into <code>boards/</code> as the README there says.</li>
          <li>Connect the board over USB and press Upload.</li>
        </ul>
        <h2>Tested so far</h2>
        <p>Packs follow the official examples of each driver library. They have not yet been compiled and flashed on every physical board. If one does not build, tell us on the community page or GitHub with the board name and the error.</p>
      </>
    ),
  },
  {
    slug: "live-mirror",
    group: "Hardware",
    title: "Live Mirror",
    summary: "See every edit on your real board within a tenth of a second.",
    body: (
      <>
        <p>Live Mirror streams your design to a board over USB while you edit. You flash a small firmware once, then every change appears on the real screen.</p>
        <h2>Set it up</h2>
        <ul>
          <li>In Export, tick Live Mirror firmware.</li>
          <li>Open the <code>live-mirror/</code> folder in VS Code with PlatformIO and press Upload.</li>
          <li>Back in the editor, open the Device panel and press Connect. Pick your board&apos;s serial port.</li>
        </ul>
        <h2>Fonts</h2>
        <p>The firmware holds the fonts and sizes your project used when you exported it, plus every Montserrat size. After you pick a new font or size, export and upload again to see it on the board. Until then that text shows in Montserrat.</p>
        <h2>Browser support</h2>
        <p>Live Mirror uses Web Serial, which works in Chrome and Edge on desktop. Safari and Firefox do not support it.</p>
        <h2>How it works</h2>
        <p>The editor sends a short text script, the same one that drives the canvas, and the firmware runs the same Epixo runtime C code to build the LVGL objects. See <a href="/docs/runtime">Runtime protocol</a>.</p>
      </>
    ),
  },
  {
    slug: "micropython",
    group: "Formats",
    title: "MicroPython",
    summary: "Use your design with lv_micropython.",
    body: (
      <>
        <p>The MicroPython export targets lv_micropython builds with LVGL 9. It was checked by running every test project on lv_micropython with LVGL 9.3 and comparing the pixels with the editor.</p>
        <pre>{`import ui   # builds every screen and loads the first one

def fan(e):
    print("Fan switched")

ui.actions["fan"] = fan   # runs when the widget named fan changes`}</pre>
        <h2>Fonts</h2>
        <p>Montserrat always works. The other fonts need firmware built with LVGL&apos;s font loader (<code>lv.binfont_create_from_buffer</code>), which the standard lv_micropython build leaves out. Without it your screens still run, and that text shows in Montserrat.</p>
        <h2>Known difference</h2>
        <p>The binding does not expose <code>lv_spinner</code>, so spinners are drawn as an arc. Everything else matched the editor exactly.</p>
      </>
    ),
  },
  {
    slug: "esphome",
    group: "Formats",
    title: "ESPHome",
    summary: "Put your screen on a Home Assistant device.",
    body: (
      <>
        <p>The ESPHome export is an <code>lvgl:</code> block with fonts, pages and widgets. Paste it into your device YAML under your display and touchscreen setup.</p>
        <pre>{`packages:
  ui: !include esphome/epixo_ui.yaml`}</pre>
        <p>ESPHome downloads your fonts from Google Fonts when it compiles, so the computer that builds it needs internet. It draws the letters itself, so they can look slightly different from the canvas. If you use a font of your own, keep its file in the <code>fonts</code> folder from the ZIP.</p>
        <p>Every test project passes <code>esphome config</code>. Charts are left out because ESPHome&apos;s LVGL component has no chart widget. Screen changes from button taps are included, and each action becomes a script you can fill in.</p>
      </>
    ),
  },
  {
    slug: "xml",
    group: "Formats",
    title: "LVGL XML",
    summary: "Load screens at run time with LVGL's XML module.",
    body: (
      <>
        <p>LVGL 9.4 added an XML module that builds screens from XML at run time. Epixo exports one file per screen and a small C loader that registers the fonts and screens.</p>
        <pre>{`// each XML file embedded as a C string, e.g. epixo_xml_home[]
lv_obj_t * first = epixo_xml_init();   // registers fonts and screens, loads the first`}</pre>
        <p>Turn on <code>LV_USE_XML</code> in <code>lv_conf.h</code>, and embed each XML file as a C string named <code>epixo_xml_</code> plus the screen name, or load them from a file system. Every test project loads and renders pixel-identical in LVGL 9.4.</p>
        <p>LVGL 9.4 opens every set of tabs from XML on the first tab. The loader sets the right tab on your first screen. On other screens, call <code>lv_tabview_set_active</code> after you create them.</p>
      </>
    ),
  },
  {
    slug: "runtime",
    group: "Under the hood",
    title: "Runtime protocol",
    summary: "The text script that drives the canvas and Live Mirror.",
    body: (
      <>
        <p>The editor canvas and Live Mirror firmware share one C file, <code>epixo_rt.c</code>. It reads a script with one command per line and fields separated by tabs.</p>
        <pre>{`X                              reset
S  <screen id>  <RRGGBB>       create or replace a screen
W  <type> <id> <x> <y> <w> <h> start a widget
P  <key>  <value>              set a property
E                              build the widget
L  <screen id> [anim]          load a screen
K  <screen id>                 delete a screen`}</pre>
        <p>The runtime compiles on LVGL 8.4 and 9.x, so the same script works in the browser and on the board.</p>
      </>
    ),
  },
  {
    slug: "verification",
    group: "Under the hood",
    title: "How exports are verified",
    summary: "What we test before every release, and what we have not tested yet.",
    body: (
      <>
        <p>The test suite builds 127 projects: 12 templates on 10 displays, one project that uses every other widget and option, one that uses every font, one with an added font, one with live readings, two with tabs and tables, and one with pictures, rollers, text fields and a keyboard on a small screen. Each one is exported in every format and checked with the real tool.</p>
        <ul>
          <li>C for LVGL 8.4, 9.2, 9.4 and 9.6: compiled with <code>gcc -Wall -Wextra -Werror</code>, rendered, compared byte for byte with the editor. 127 of 127 identical on each version.</li>
          <li>LVGL XML: loaded by LVGL 9.4&apos;s XML module with the exported loader, rendered and compared. 127 of 127 identical. Pictures are not part of the XML export yet, so they stay in the C files.</li>
          <li>ESPHome: <code>esphome config</code> with ESPHome 2026.12.2. 127 of 127 valid, including actions, fonts and pictures.</li>
          <li>MicroPython: run on lv_micropython with LVGL 9.3, rendered and compared. 127 of 127 ran and 126 are identical; the spinner is drawn as an arc. The font project ran on a build with LVGL&apos;s font loader switched on.</li>
        </ul>
        <h2>Not yet tested</h2>
        <p>Board packs and Live Mirror firmware have not been compiled and flashed on every physical board. Try one board before you rely on them in a product.</p>
      </>
    ),
  },
  {
    slug: "faq",
    group: "Under the hood",
    title: "FAQ",
    summary: "Short answers to common questions.",
    body: (
      <>
        <h2>Is Epixo free?</h2>
        <p>Yes. The editor, every export and the community are free. Teams are free too. A Pro plan with more AI credits is planned; see <a href="/pricing">Pricing</a>.</p>
        <h2>Do I own what I make?</h2>
        <p>Yes. Your designs and exported code are yours. When you publish to the community, others can open and remix your project, and remixes link back to you.</p>
        <h2>Which browsers work?</h2>
        <p>The editor works in current Chrome, Edge, Safari and Firefox. Live Mirror needs Chrome or Edge on desktop.</p>
        <h2>My display is not listed</h2>
        <p>Pick Custom size and enter the resolution. The C, MicroPython, XML and ESPHome exports work anywhere LVGL runs. Tell us which display you use and we will add it.</p>
        <h2>Can I use the exported code in a commercial product?</h2>
        <p>Yes. The generated code is yours. LVGL is MIT-licensed. Board packs include their driver library&apos;s licence file.</p>
      </>
    ),
  },
];

export const findDoc = (slug: string) => DOCS.find(d => d.slug === slug) ?? null;
export const DOC_GROUPS = Array.from(new Set(DOCS.map(d => d.group)));
