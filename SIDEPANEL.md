# LomuTab — Side Panel Plan

## ¿Popup o Side Panel?

**Decisión: Side Panel**

| | Popup | Side Panel |
|--|-------|-----------|
| Se cierra al hacer click fuera | ✅ Sí (malo para flujos largos) | ❌ No — persiste |
| Visible mientras navegas | ❌ No | ✅ Sí |
| Ideal para "guardar esta página" | ✅ | ✅ |
| Ideal para tomar notas mientras lees | ❌ | ✅ |
| Ideal para ver el Pomodoro mientras trabajas | ❌ | ✅ |
| Tamaño | ~400px ancho, altura fija | Lateral completo, altura del navegador |
| API Chrome | `action.default_popup` | `chrome.sidePanel` (Chrome 114+) |

El Side Panel permite extender los widgets al contexto de navegación — el usuario puede tomar notas sobre la página que está viendo, guardar bookmarks, ver el timer del Pomodoro, etc. Un popup se cerraría en cuanto el usuario hace click fuera.

---

## Arquitectura

### Archivos nuevos
```
src/
└── sidepanel/
    ├── index.html       ← entry point del side panel
    ├── main.jsx         ← monta SidePanelApp
    └── SidePanelApp.jsx ← shell con tabs de features
```

### Cambios en manifest.json
```json
{
  "side_panel": {
    "default_path": "src/sidepanel/index.html"
  },
  "permissions": ["storage", "geolocation", "bookmarks", "notifications", "sidePanel", "tabs", "activeTab"]
}
```

### Cambios en vite.config.js
Añadir `src/sidepanel/index.html` como segundo entry point en crxjs.

---

## Features — por orden de prioridad

### Feature 1 — Quick Save Bookmark ⭐
**Trigger:** Usuario hace click en el icono de LomuTab en la toolbar
**UX:**
1. Se abre el Side Panel
2. Muestra automáticamente el título y URL de la página actual
3. El usuario puede editar el título y elegir la carpeta destino
4. Click "Save" → guarda en `chrome.bookmarks` y aparece en el widget de Bookmarks del dashboard

**API usada:** `chrome.tabs.query` + `chrome.bookmarks.create`

```
SidePanelApp
└── Tab: Bookmarks
    ├── CurrentPageCard (título + URL de la tab activa)
    ├── FolderPicker (select de carpetas de bookmarks)
    └── SaveButton
```

---

### Feature 2 — Quick Note (Pro)
**UX:** Editor de notas ligero en el side panel, sincronizado con el widget Notes del dashboard. El usuario puede tomar notas sobre la página que está leyendo sin salir de ella.

**Storage:** Comparte `notes_content_{instanceId}` con el widget Notes.

---

### Feature 3 — Pomodoro visible (Pro)
**UX:** El timer del Pomodoro se muestra en el Side Panel para que el usuario lo vea mientras trabaja en otras pestañas. Controles play/pause accesibles sin tener que abrir una nueva pestaña.

**Storage:** Estado compartido vía `chrome.storage.local`.

---

### Feature 4 — Clipboard / Snippets (Pro)
**UX:** El usuario puede guardar fragmentos de texto (código, quotes, links) desde cualquier página y accederlos luego desde el dashboard.

---

## Implementación — Phase 1 (Quick Save Bookmark)

### 1. Actualizar manifest.json
```json
{
  "manifest_version": 3,
  "name": "LomuTab",
  "version": "0.1.0",
  "description": "A modular new tab dashboard. Free, open source.",
  "chrome_url_overrides": { "newtab": "src/newtab/index.html" },
  "side_panel": { "default_path": "src/sidepanel/index.html" },
  "background": { "service_worker": "src/background/index.js", "type": "module" },
  "permissions": ["storage", "geolocation", "bookmarks", "notifications", "sidePanel", "tabs", "activeTab"],
  "action": { "default_title": "LomuTab" }
}
```

### 2. Abrir side panel al hacer click en el icono
En `src/background/index.js`:
```js
chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId })
})
```

### 3. SidePanelApp.jsx
- Header con logo LomuTab
- Tab bar: Bookmarks | Notes | Pomodoro (futuro)
- Tab activa por defecto: Bookmarks

### 4. QuickSaveBookmark.jsx
```js
// Al montar, obtiene la tab activa
chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  setTitle(tab.title)
  setUrl(tab.url)
})

// Al guardar
chrome.bookmarks.create({ title, url, parentId: selectedFolder })
```

---

## Estado inicial del Side Panel

```
┌─────────────────────────────┐
│  🟣 LomuTab                  │
├─────────────────────────────┤
│  [Bookmarks] [Notes] [Timer] │
├─────────────────────────────┤
│                             │
│  Save current page          │
│  ┌───────────────────────┐  │
│  │ Title: Page title...  │  │
│  └───────────────────────┘  │
│  ┌───────────────────────┐  │
│  │ URL: https://...      │  │
│  └───────────────────────┘  │
│                             │
│  Folder: [Bookmarks bar ▼]  │
│                             │
│  [    Save bookmark    ]    │
│                             │
├─────────────────────────────┤
│  Recent saves               │
│  • Page title — domain.com  │
│  • Another page — site.com  │
└─────────────────────────────┘
```

---

## Progress Tracker

### Side Panel — Phase 1 (Quick Save Bookmark)
- [ ] manifest.json actualizado con sidePanel + activeTab
- [ ] background.js abre el side panel al hacer click en el icono
- [ ] vite.config.js tiene sidepanel como segundo entry point
- [ ] SidePanelApp.jsx renderiza correctamente
- [ ] QuickSaveBookmark carga título y URL de la tab activa
- [ ] FolderPicker muestra árbol de carpetas de bookmarks
- [ ] Guardar crea el bookmark en chrome.bookmarks
- [ ] Confirmación visual tras guardar

### Side Panel — Phase 2 (Quick Note) — Pro
- [ ] Editor de notas sincronizado con widget Notes
- [ ] Detecta la URL de la página activa y la adjunta a la nota

### Side Panel — Phase 3 (Pomodoro) — Pro
- [ ] Timer visible y funcional desde el side panel
- [ ] Estado compartido con el widget Pomodoro del dashboard
