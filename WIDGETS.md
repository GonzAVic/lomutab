# LomuTab — Widget Catalog

Complete reference for all widgets available in LomuTab. Each widget is either a **grid widget** (lives on the new tab dashboard), a **side panel widget** (opens in the browser side panel), or both.

---

## Utilities

### Clock
**Grid widget · Settings**

Live digital clock with date display. Supports any IANA timezone and switches between 12h/24h formats. Seconds display is optional. Fully customizable size on the grid.

**Key features**
- 12h / 24h format toggle
- Any timezone (local or custom)
- Optional seconds display
- Optional date line

---

### World Clock
**Grid widget · Settings**

Show multiple cities at a glance on a single widget. Each row displays the city label and its current time. Ideal for distributed teams or frequent travelers.

**Key features**
- Unlimited timezone rows (Pro)
- 12h / 24h format toggle
- Custom city labels
- Up to 3 clocks on free plan

---

### Calendar
**Grid widget · Settings**

A clean monthly calendar with today's date highlighted. Week start (Monday or Sunday) is configurable. No data, no API — purely local.

**Key features**
- Today highlighted
- Configurable week start (Mon/Sun)
- Compact grid layout

---

### Calculator
**Grid widget · Side panel**

Full-featured calculator with keyboard support. Available both as a resizable grid widget and as a side panel for quick access without leaving the current tab.

**Key features**
- Standard arithmetic operations
- Keyboard input support
- Accessible as grid widget or side panel

---

### Color Tools
**Grid widget · Settings**

Color format converter and palette manager. Paste any color in HEX, RGB, or HSL and instantly get all three representations. Save colors to a personal palette.

**Key features**
- HEX ↔ RGB ↔ HSL conversion
- One-click copy in any format
- Personal color palette (up to 10 colors, configurable)
- Preferred copy format setting

---

### Tab Manager
**Grid widget · Side panel**

All your open tabs grouped by domain. Close duplicates, find stale tabs, and jump to any tab without hunting through the browser bar. Works as a grid widget or full side panel.

**Key features**
- Tabs grouped by domain
- One-click close for duplicates
- Jump to any tab instantly
- Available as grid widget and side panel

---

### QR Code
**Side panel only**

Generate a QR code from any URL or text in one click. The current tab's URL is pre-filled. Useful for sending links to mobile devices instantly.

**Key features**
- Pre-fills active tab URL
- Works with any text or URL
- Instant generation, no API required
- Side panel for quick access

---

### Clipboard
**Side panel only**

Automatically records everything you copy across all tabs. Browse your clipboard history, re-copy any previous entry, and never lose a copied snippet again.

**Key features**
- Up to 50 entries (auto-rotating)
- Copies synced across all open tabs
- One-click re-copy
- Persistent across browser sessions

---

### Inspector
**Side panel only**

Developer tool that extracts design information from the current page — fonts, spacing scale, meta tags, and active breakpoint. Open the side panel and inspect any site without opening DevTools.

**Key features**
- Font family and size detection
- Spacing / margin inspection
- Meta tags (title, description, OG)
- Active CSS breakpoint indicator

**Free vs Pro**
- Free: font inspector + page color palette
- Pro: spacing / box model, meta tags panel, breakpoints indicator

---

### Webhook Buttons
**Grid widget · Settings**

One-click buttons that fire HTTP requests — POST to n8n, Make (Integromat), Home Assistant, or any webhook endpoint. Configure method, URL, headers, and JSON body per trigger.

**Key features**
- GET / POST / PUT / PATCH / DELETE support
- Custom headers per trigger
- JSON body with dynamic variables (`{{date}}`, `{{datetime}}`, `{{timestamp}}`)
- Response status indicator (success / error + relative time)
- Shared trigger list across multiple widget instances
- Per-instance selection of which triggers to show
- Up to 3 triggers on free plan, unlimited on Pro

---

## Productivity

### Notes
**Grid widget · Settings · Side panel**

Rich text notes with autosave. Supports bold, italic, headings, bullet lists, numbered lists, and checkboxes. Notes persist in local storage and sync across the grid and side panel view.

**Key features**
- Rich text editor (Tiptap-based)
- Headings, bold, italic, lists
- Checkbox / task list support with strikethrough on completion
- Multiple notes (Pro)
- Autosave on every keystroke
- Available as grid widget and side panel

---

### Pomodoro
**Grid widget · Settings · Side panel**

Focus timer based on the Pomodoro Technique. Tracks work sessions and breaks, with configurable durations. Notifications alert you when each interval ends.

**Key features**
- Configurable work / short break / long break durations
- Session counter (resets after long break)
- Auto-start next session option
- Visual progress ring
- Browser notifications
- Available as grid widget and side panel

---

## Info

### Weather
**Grid widget · Settings**

Current weather conditions for any city. Shows temperature, condition description, and weather icon. Requires a free OpenWeatherMap API key.

**Key features**
- Current temperature (metric or imperial)
- Weather condition and icon
- Any city worldwide
- Configurable refresh interval
- Requires OpenWeatherMap API key (free tier)

---

### Stocks
**Grid widget · Settings · Side panel**

Live prices for stocks and crypto with sparkline charts. Add any ticker symbol — data refreshes automatically on a configurable interval.

**Key features**
- Any stock or crypto ticker (via API)
- Price change % with color indicator (green/red)
- Sparkline mini-chart per symbol
- Configurable refresh interval
- Side panel for expanded view
- Requires API key

---

## Media & Visuals

### Screenshot
**Side panel only**

Capture the current browser tab, annotate it, and share or export it — all without leaving Chrome. Drop or upload any image file to annotate it too.

**Capture**
- One-click tab screenshot
- Drag & drop or file upload (PNG, JPG, WebP)

**Annotation tools**
- Arrow
- Text (bold, color-selectable)
- Highlight rectangle
- Redact (black box)
- Pixelate / blur region
- Crop

**Presentation**
- Background gradient presets (9 options)
- Padding presets (None / S / M / L)
- Browser chrome frame (light / dark, custom URL bar text)
- Drop shadow on screenshot

**Export**
- Download as PNG (full native resolution) — Pro
- Copy to clipboard as PNG — Free
- Share link (opens `lomutab.com/share` with image embedded) — Pro

**Free vs Pro**
- Free: capture + full annotation tools + copy to clipboard
- Pro: export as PNG file + share link

---

## Productivity (cont.)

### Docs
**Grid widget · Side panel**

Rich document editor with images, headings, step blocks and checklists. Lives in the side panel while you browse — capture screenshots inline, annotate them, and share the finished doc via link. Competes directly with Scribe and Notion without a subscription.

**Key features**
- Tiptap-based rich text editor (headings, bold, italic, lists, checkboxes, code)
- Inline image paste / drag & drop
- Step blocks: numbered screenshot + description
- Capture & annotate tab inline from the editor
- Autosave on every keystroke
- Share via `lomutab.com/share` — no account needed
- Multiple documents (Pro)

**Free vs Pro**
- Free: 1 document
- Pro: unlimited documents

---

## Widget availability summary

| Widget          | Grid | Side Panel | Plan  | Limits / Upgrade                                    |
|-----------------|:----:|:----------:|:-----:|-----------------------------------------------------|
| Clock           |  ✓   |     —      | Free  | —                                                   |
| World Clock     |  ✓   |     —      | Free  | 3 clocks free → unlimited on Pro                    |
| Calendar        |  ✓   |     —      | Free  | —                                                   |
| Calculator      |  ✓   |     ✓      | Free  | —                                                   |
| Bookmarks       |  ✓   |     ✓      | Free  | —                                                   |
| QR Code         |  —   |     ✓      | Free  | —                                                   |
| Pomodoro        |  ✓   |     ✓      | Free  | —                                                   |
| Notes           |  ✓   |     ✓      | Free  | 1 note free → unlimited on Pro                      |
| Docs            |  ✓   |     ✓      | Free  | 1 document free → unlimited on Pro                  |
| Clipboard       |  —   |     ✓      | Free  | 15 items free → unlimited on Pro                    |
| Webhook Buttons |  ✓   |     —      | Free  | 1 trigger free → unlimited on Pro                   |
| Screenshot      |  —   |     ✓      | Free  | —                                                   |
| Inspector       |  —   |     ✓      | Free  | Fonts + colors free → spacing, meta, breakpoints on Pro |
| Color Tools     |  ✓   |     —      | Pro   | —                                                   |
| Tab Manager     |  ✓   |     ✓      | Pro   | —                                                   |
| Weather         |  ✓   |     —      | Pro   | —                                                   |
| Stocks          |  ✓   |     ✓      | Pro   | —                                                   |
