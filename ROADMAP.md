# LomuTab — Features Roadmap

Pending features and implementations. Ordered by complexity (low → high).
All items assume the current stack: React, Konva, Tiptap, MV3, no backend.

---

## 1. Notion Widget — Quick Capture
**Complexity:** Medium · **Widget:** Grid + Side Panel

Quick-capture widget that appends text blocks to a Notion page via the Notion API. No OAuth needed — uses a user-provided Internal Integration Token.

**User flow:**
1. Settings: user pastes Notion Integration Token + selects target page
2. Widget shows last N entries from that page + text input
3. Submit → appends a bullet block to the page via API
4. Side panel version: full view with scrollable entries + input

**API:**
- `GET /v1/blocks/{page_id}/children` → read existing blocks
- `POST /v1/blocks/{page_id}/children` → append new block
- All calls go through `background/index.js` (avoids CORS)
- Token stored in `chrome.storage.sync` (encrypted warning to user)
- Cache TTL: 2 minutes in `chrome.storage.local`

**Message to background:**
```js
{ type: 'LOMU_NOTION_FETCH', token, pageId, method, body }
```

**Free vs Pro:**
- Free: read-only view (last 5 blocks)
- Pro: full append + unlimited entries displayed

**Files:**
```
src/widgets/notion/
├── NotionWidget.jsx
├── NotionSidePanel.jsx
├── NotionSettings.jsx
└── useNotionStore.js
```
- `src/background/index.js` — add `LOMU_NOTION_FETCH` handler
- `src/widgets/registry.js` — add notion entry

---

## 4. Google Calendar Widget
**Complexity:** High · **Widget:** Grid

Shows today's events and upcoming days from Google Calendar. OAuth2 via `chrome.identity` — no external server needed, token is stored locally.

**User flow:**
1. User adds widget → empty state with "Connect Google Calendar" button
2. Click → `chrome.identity.launchWebAuthFlow` → OAuth consent → token stored
3. Widget shows today's events in a compact list
4. Click on event → opens Google Calendar in new tab
5. "+" button → quick event creation (title + time) via API
6. "Disconnect" in settings clears the token

**OAuth setup required (one-time, by developer):**
- Create project in Google Cloud Console
- Enable Google Calendar API
- Create OAuth 2.0 Client ID (Chrome Extension type)
- Add `client_id` to `manifest.json` under `oauth2`
- Scopes: `https://www.googleapis.com/auth/calendar.readonly` (free) + `.events` (Pro)

**Data:**
- Token in `chrome.storage.sync` (syncs across devices)
- Events cached in `chrome.storage.local` with 5-minute TTL
- Token refresh via `chrome.identity.getAuthToken`

**Free vs Pro:**
- Free: read-only, today's events only
- Pro: multi-day view + quick event creation

**Files:**
```
src/widgets/google-calendar/
├── GoogleCalendarWidget.jsx
├── GoogleCalendarSettings.jsx
└── useCalendarData.js
```
- `manifest.json` — add `oauth2` block + `identity` permission

---

## 5. GIF Recorder
**Complexity:** High · **Widget:** Side Panel only

Records user interactions on the active tab and exports an animated GIF. Each meaningful interaction (click, scroll stop, typing pause) captures a frame automatically.

**User flow:**
1. User opens side panel → selects GIF Recorder
2. Click "Start Recording" → panel shows active recording indicator
3. User interacts with the page normally
4. Click "Stop" → panel shows frame thumbnails in order
5. User can delete individual frames or reorder them
6. Speed slider controls frame delay (0.3s–2s)
7. Click "Export GIF" → generates and downloads the animated GIF

**Events that trigger a frame capture:**
- `click` → immediate capture
- `keydown` → debounced 600ms (captures after typing stops)
- `scroll` → captures when scroll stops (setTimeout 300ms)
- Ignored: `mousemove`, `mouseover`, `focus`, `resize`

**Architecture:**
```
Side Panel → background SW → content script (event listeners)
                ↑                    ↓ (event fired)
           captureVisibleTab() ←────┘
                ↓
           frame sent to side panel via chrome.runtime.sendMessage
```

**Implementation:**
- Content script: listen to events, notify background
- Background: `captureVisibleTab()` on notification → send frame to side panel
- Side panel: collect frames in memory `[{ dataURL, eventType, ts }]`
- GIF encode: `omggif` library (pure JS, no Web Worker needed)
- Recording state in `chrome.storage.session` for coordination
- Frames live in memory only — discarded on panel close without export

**Free vs Pro:**
- Free: max 15 frames
- Pro: unlimited frames

**Files:**
```
src/widgets/gif-recorder/
├── GifRecorderSidePanel.jsx
└── useGifRecorder.js

src/content/
└── gifRecorderHelper.js   ← event listeners injected during recording
```
- `src/background/index.js` — `LOMU_GIF_FRAME` handler
- `src/widgets/registry.js` — add gif-recorder entry (side panel only)

---

## Summary table

| Feature | Complexity | Type | Free | Pro | External dep |
|---------|------------|------|------|-----|--------------|
| Notion Widget | Medium | Grid + Side Panel | Read-only | Full | Notion token |
| Google Calendar | High | Grid | Read-only | Write | Google Cloud OAuth |
| GIF Recorder | High | Side Panel | 15 frames | Unlimited | None |

---

## Implementation order (recommended)

1. **Notion Widget** — useful for the target audience, no OAuth complexity
2. **GIF Recorder** — complex but no external dependencies
3. **Google Calendar** — most complex, requires external setup before coding
