Progress tracker
Phase 00 — Shell

 manifest.json updated with sidePanel, permissions, content_scripts
 src/sidepanel/index.html + main.jsx created
 App.jsx renders icon sidebar + tool content area
 All 7 tools have placeholder components (no crashes)
 Active tab persists across panel open/close
 Dark mode syncs with new tab setting
 Background opens panel on toolbar click
 Message router in background.js ready
 content/index.js created with empty listener

Phase 01 — Screen Capture

 Screenshot button captures and displays visible area
 Download PNG works
 Step recorder starts/stops via content script
 Steps accumulate with screenshots in panel
 Step recorder wrapped in ProGate

Phase 02 — Highlights

 Toolbar appears on text selection
 5 color buttons work
 Highlight saved to storage on color select
 Panel shows highlights for current tab URL
 Highlights re-applied on page reload
 Note editing works inline
 Delete highlight removes from page + storage

Phase 03 — Clipboard

 Copy events captured from content script
 History saved to storage (max 20 free)
 Panel shows history with time ago
 Click item re-copies to clipboard
 Delete single item works
 Clear all works
 Deduplication works (same text not added twice)

Phase 04 — Focus Mode

 Blocked sites list add/remove works
 Toggle activates/deactivates block rules via declarativeNetRequest
 blocked.html shows when hitting a blocked site
 Session timer uses chrome.alarms
 Notification fires when session ends
 Session count tracked

Phase 05 — Read Later

 Save current page captures title, url, favicon, read time
 List renders sorted by savedAt
 Mark as read works
 Delete works
 Free limit (10) enforced with upgrade prompt
 Read time estimate is reasonable

Phase 06 — Font Inspector

 Inspect button activates hover mode
 Blue overlay follows cursor over elements
 Font data updates live in panel
 Escape or Stop button exits inspect mode
 Copy CSS copies valid CSS to clipboard
 Cursor resets to default after stopping

Phase 07 — QR Code

 QR generates for current tab URL on open
 Custom text input regenerates QR live
 Refresh button updates to current tab URL
 Download saves PNG
 Copy saves image to clipboard