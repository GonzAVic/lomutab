# LomuTab — Side Panel Plan

## Decisión: Side Panel con widget activo único

Un widget expandido a la vez, con selector en la parte superior para cambiar entre los widgets disponibles. Cada widget declara si tiene presencia en el side panel via `sidePanelComponent` en su descriptor — igual que `settingsComponent`.

---

## UX

```
╔══════════════════════════════════════════════════════════════════╗
║  ← → 🔒 notion.so/page-title                    🟣 [LomuTab]  ║
╠══════════════════════════════════════════╦═══════════════════════╣
║                                          ║  🟣 LomuTab           ║
║                                          ╠═══════════════════════╣
║         notion.so                        ║  [🔖] [📝] [⏱]       ║
║                                          ╠═══════════════════════╣
║    Your workspace content here...        ║                       ║
║                                          ║  Save current page    ║
║                                          ║                       ║
║                                          ║  Title                ║
║                                          ║  ┌─────────────────┐  ║
║                                          ║  │ Notion – Page.. │  ║
║                                          ║  └─────────────────┘  ║
║                                          ║                       ║
║                                          ║  Folder               ║
║                                          ║  ┌─────────────────┐  ║
║                                          ║  │ Bookmarks bar ▾ │  ║
║                                          ║  └─────────────────┘  ║
║                                          ║                       ║
║                                          ║  [ Save bookmark  ]   ║
║                                          ║                       ║
║                                          ╠═══════════════════════╣
║                                          ║  Recent saves         ║
║                                          ║  • Notion – Page      ║
║                                          ║  • GitHub – Repo      ║
╚══════════════════════════════════════════╩═══════════════════════╝
```

El usuario cambia de widget haciendo click en los iconos del selector — el panel se reemplaza con el nuevo widget activo.

---

## Arquitectura

### Widget Plugin API — extensión del descriptor

Cada widget que quiera aparecer en el side panel añade `sidePanelComponent` a su descriptor:

```js
export default {
  id: 'bookmarks',
  name: 'Bookmarks',
  // ... resto del descriptor
  sidePanelComponent: BookmarksSidePanel, // null si no tiene presencia
}
```

El side panel filtra `WIDGET_REGISTRY` por los que tienen `sidePanelComponent` y los muestra en el selector.

### Props del sidePanelComponent

```js
{
  config: Object,          // config guardada del widget (si existe en el dashboard)
  instanceId: String,      // instanceId del widget en el dashboard (si existe)
  currentTab: Object,      // { url, title, favIconUrl } de la tab activa
}
```

### Archivos nuevos

```
src/
└── sidepanel/
    ├── index.html              ← entry point
    ├── main.jsx                ← monta SidePanelApp
    └── SidePanelApp.jsx        ← shell con selector + widget activo

src/widgets/
├── bookmarks/
│   └── BookmarksSidePanel.jsx  ← guardar página actual
├── notes/
│   └── NotesSidePanel.jsx      ← notas mientras navegas (Pro)
└── pomodoro/
    └── PomodoroSidePanel.jsx   ← timer visible (Pro)
```

### Cambios en manifest.json

```json
{
  "manifest_version": 3,
  "name": "LomuTab",
  "version": "0.1.0",
  "description": "A modular new tab dashboard. Free, open source.",
  "chrome_url_overrides": { "newtab": "src/newtab/index.html" },
  "side_panel": { "default_path": "src/sidepanel/index.html" },
  "background": { "service_worker": "src/background/index.js", "type": "module" },
  "action": { "default_title": "Open LomuTab" },
  "permissions": ["storage", "geolocation", "bookmarks", "notifications", "sidePanel", "tabs", "activeTab"]
}
```

### Cambios en background/index.js

```js
// Abrir side panel al hacer click en el icono de la extensión
chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId })
})
```

### Cambios en vite.config.js

Añadir `src/sidepanel/index.html` como segundo entry point en crxjs.

---

## Features — por widget

### 🔖 Bookmarks (Free) — Phase 1
Guardar la página actual como bookmark.
- Carga título y URL de la tab activa automáticamente
- El usuario puede editar el título
- Selector de carpeta destino
- Botón Save → `chrome.bookmarks.create`
- Lista de últimas páginas guardadas debajo

### 📝 Notes (Pro) — Phase 2
Editor de notas mientras navegas.
- Editor Tiptap igual que el widget Notes
- Adjunta automáticamente la URL de la página activa como contexto
- Sincronizado con el widget Notes del dashboard via `chrome.storage.local`

### ⏱ Pomodoro (Pro) — Phase 3
Timer visible mientras trabajas.
- Muestra el estado actual del timer (focus/break)
- Controles play/pause/skip
- Estado compartido con el widget Pomodoro del dashboard

---

## Progress Tracker

### Phase 1 — Shell + Bookmarks (Free)
- [x] manifest.json actualizado (sidePanel, tabs, activeTab, action)
- [x] background.js abre el side panel al hacer click en el icono
- [x] SidePanelApp.jsx renderiza correctamente con selector de widgets
- [x] Selector muestra solo widgets con sidePanelComponent
- [x] BookmarksSidePanel carga título y URL de la tab activa
- [x] FolderPicker muestra árbol de carpetas
- [x] Save crea el bookmark en chrome.bookmarks
- [x] Lista de recientes debajo del formulario

### Phase 2 — Notes (Pro)
- [x] NotesSidePanel con editor Tiptap
- [x] Autoguardado en chrome.storage.local
- [x] Muestra título y favicon de la página activa como contexto

### Phase 3 — Pomodoro (Pro)
- [x] PomodoroSidePanel muestra estado del timer
- [x] Estado persistido en chrome.storage.local
- [x] Controles funcionales desde el side panel (play/pause/reset/skip)
- [x] Notificaciones Chrome al terminar sesión
