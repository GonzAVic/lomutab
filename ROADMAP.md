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

## 4. Tab Groups Manager
**Complexity:** Medium · **Widget:** Side Panel only (+ upgrade to existing Tab Manager)

Power tool for people with 20+ tabs open. Bridges the existing Tab Manager (visual grouping by domain) with Chrome's native Tab Groups API — letting users convert clusters into real named groups, save sessions, and restore them later.

**Why a separate feature from the existing Tab Manager:**
The current Tab Manager groups tabs visually but doesn't touch the Chrome Tab Groups API. This feature creates *actual* Chrome tab groups, persists sessions, and adds a dedicated side panel UI built around the declutter workflow.

---

### Side Panel UI layout

```
┌─────────────────────────────┐
│  Tab Groups          [+ New]│
├─────────────────────────────┤
│  NATIVE GROUPS              │
│  🔵 Work (4)    [⊟] [✕]    │
│  🟢 Research (7) [⊟] [✕]   │
├─────────────────────────────┤
│  UNGROUPED BY DOMAIN        │
│  github.com (3) [Group] [✕] │
│  figma.com  (2) [Group] [✕] │
│  notion.so  (1)             │
├─────────────────────────────┤
│  SAVED SESSIONS             │
│  "Monday sprint"  [Restore] │
│  "Research batch" [Restore] │
└─────────────────────────────┘
```

---

### Features

**1. Native group management**
- Shows existing Chrome tab groups with their color + name
- Collapse / expand groups directly from the side panel (`chrome.tabGroups.update`)
- Rename group inline (click on name → input)
- Recolor via color picker (9 Chrome colors: grey, blue, red, yellow, green, pink, purple, cyan, orange)
- Close entire group (removes all tabs in the group)

**2. Auto-group by domain**
- Ungrouped tabs listed by domain cluster below native groups
- "Group" button on each cluster → calls `chrome.tabs.group()` → creates a native Chrome group named after the domain
- "Group all" button in header → groups every domain cluster in one action
- Auto-assigns colors cycling through the available Chrome palette

**3. Duplicate detection**
- Highlights duplicate URLs across all tabs (already in Tab Manager, surfaced here too)
- "Close dupes" button clears them before grouping

**4. Session save & restore**
- "Save session" → stores current groups + tab URLs in `chrome.storage.local` with a name and timestamp
- Saved sessions list shows name, date, tab count
- "Restore" → opens all saved URLs in new tabs and recreates the group structure
- "Delete" removes a saved session

---

### Chrome APIs used

```js
chrome.tabGroups.query({})                           // get existing groups
chrome.tabGroups.update(groupId, { title, color, collapsed }) // manage group
chrome.tabs.group({ tabIds, createProperties: { windowId } }) // create group
chrome.tabs.ungroup(tabIds)                          // remove from group
chrome.tabs.query({ groupId })                       // get tabs in a group
```

**Permission to add to manifest.json:** `"tabGroups"`

---

### Session data shape (chrome.storage.local)

```js
// Key: tab_sessions
[
  {
    id: 'ts_abc123',
    name: 'Monday sprint',
    savedAt: 1716000000000,
    groups: [
      { title: 'Work', color: 'blue', tabs: ['https://github.com/...', 'https://linear.app/...'] },
      { title: 'Research', color: 'green', tabs: ['https://...'] },
    ],
    ungrouped: ['https://...']
  }
]
```

---

### Relation to existing Tab Manager

The existing `TabManagerWidget` stays as-is — it's a lightweight grid widget for quick tab overview and closing dupes. This new feature lives exclusively in the **side panel** and is the power-user version.

Option: add a "Open in Tab Groups" link from the Tab Manager widget → opens the side panel on the Tab Groups view.

---

### Free vs Pro

| Feature | Free | Pro |
|---------|------|-----|
| View + manage native groups | ✓ | ✓ |
| Auto-group by domain | ✓ | ✓ |
| Saved sessions | 3 max | Unlimited |
| Restore sessions | ✓ | ✓ |

---

### Files

```
src/widgets/tab-groups/
├── TabGroupsSidePanel.jsx     ← main side panel UI
├── useTabGroups.js            ← chrome.tabGroups API hook
└── useTabSessions.js          ← save/restore logic
```
- `src/widgets/registry.js` — add tab-groups entry (side panel only)
- `manifest.json` — add `tabGroups` permission

---

## 5. Inspector — Box Model Overlay en página
**Complexity:** Low-Medium · **Widget:** Inspector (side panel, upgrade)

El SpacingInspector ya muestra el box model en el side panel con colores correctos (naranja margin, amarillo border, verde padding, azul content). La mejora es proyectar ese mismo modelo visualmente **sobre el elemento en la página** — como hace Chrome DevTools al hover sobre un nodo.

**Estado actual:** `injectSpacing` en el content script solo añade un outline ámbar al elemento y manda los datos al side panel. El BoxModel se renderiza únicamente en el panel.

**Mejora:** Inyectar capas de overlay posicionadas absolutamente sobre el elemento hovered que visualizan cada región con sus colores correspondientes.

---

### Cómo funciona el overlay

```
┌──────────────────────────────────────────┐  ← margin (naranja semitransparente)
│  ┌────────────────────────────────────┐  │
│  │                                    │  │  ← border (amarillo semitransparente)
│  │  ┌──────────────────────────────┐  │  │
│  │  │                              │  │  │  ← padding (verde semitransparente)
│  │  │  ┌────────────────────────┐  │  │  │
│  │  │  │   160 × 48             │  │  │  │  ← content (azul semitransparente)
│  │  │  └────────────────────────┘  │  │  │
│  │  └──────────────────────────────┘  │  │
│  └────────────────────────────────────┘  │
└──────────────────────────────────────────┘
```

**Implementación:**
- `injectSpacing` crea un único `div#__lomu_overlay` con `position: fixed; pointer-events: none; z-index: 2147483647` inyectado en `document.body`
- En cada mousemove: calcula `getBoundingClientRect()` del elemento + computed margins/paddings/borders
- Dibuja 4 capas absolutas dentro del overlay usando las medidas reales:
  - Margin box: `rect` expandido por los margins → `background: rgba(246,173,85,0.3)`
  - Border box: `rect` → `background: rgba(253,224,71,0.3)`
  - Padding box: `rect` reducido por borders → `background: rgba(134,239,172,0.3)`
  - Content box: `rect` reducido por borders+padding → `background: rgba(147,197,253,0.3)`
- Labels pequeños en cada capa con el valor en px (misma tipografía monospace)
- Al `stop` o al salir de la tab: el overlay se elimina del DOM

**Sin cambios en el side panel** — el BoxModel existente sigue igual, el overlay es additive.

**Files:**
- `src/widgets/inspector/SpacingInspector.jsx` — `injectSpacing` y `cleanupSpacing` actualizados

---

## 6. Document Maker
**Complexity:** Medium–High (por fases) · **Widget:** Side Panel primary + Grid widget compacto

Herramienta de documentación que vive en el side panel mientras navegas. Compite directamente con **Scribe** y **Tango** (auto-documentación de pasos) con la libertad de escritura de **Notion** — y sin salir de Chrome.

---

### Por qué puede ganar

| | Scribe / Tango | Notion | LomuTab Docs |
|--|--|--|--|
| Auto-captura de pasos | ✓ | ✗ | ✓ (Phase 3) |
| Escritura libre entre pasos | ✗ | ✓ | ✓ |
| Imágenes anotadas | Manual | Manual | ✓ directo desde editor |
| Siempre disponible sin abrir otra app | ✗ | ✗ | ✓ (side panel) |
| GIFs de interacciones inline | ✗ | ✗ | ✓ (Phase 4) |
| Sin suscripción para lo básico | ✗ | ✗ | ✓ |
| Compartir sin cuenta | ✗ | ✗ | ✓ (lomutab.com/share) |

**El insight clave:** Scribe y Tango te obligan a documentar *después*. LomuTab Docs documenta *mientras* trabajas — el side panel está abierto al lado de lo que estás haciendo.

---

### Phase 1 — Editor rico + múltiples documentos ✅
**Complexity:** Medium

Base sólida del editor. Sin auto-captura todavía — solo escritura rica con imágenes manuales.

**Editor (Tiptap):**
- Headings (H1–H3), bold, italic, listas, checkboxes, código inline, bloques de código
- `Image` extension — imágenes embebidas como base64
- Paste de imagen desde portapapeles (`Ctrl+V` con imagen copiada)
- Drag & drop de imagen sobre el editor
- Botón "📷 Capture tab" → captura la tab activa e inserta la imagen inline tal cual (sin editor de anotaciones)

**Gestión de documentos:**
- Lista de documentos en la parte superior del side panel (nombre + fecha)
- Crear, renombrar, eliminar
- Autosave en cada keystroke (debounce 500ms)

**Storage:**
```js
// chrome.storage.local — clave: docs_store
{
  order: ['doc_1', 'doc_2'],
  docs: {
    'doc_1': { id, name, html, updatedAt, sizeBytes }
  }
}
```
- Imágenes como base64 dentro del HTML
- Badge de tamaño visible en el documento si supera 500KB (aviso al usuario)

**Files:**
```
src/widgets/docs/
├── DocsSidePanel.jsx    ← side panel: lista + editor
├── DocsWidget.jsx       ← grid: título + última edición + líneas de preview
└── useDocsStore.js      ← CRUD, mismo patrón que useNotesStore
```

---

### Phase 2 — Capture & Annotate inline ✅
**Complexity:** Medium

Integración con el screenshot editor existente. Capturar → anotar → insertar en el documento con un flujo fluido.

**Flujo:**
1. Usuario hace click en "Capture & annotate" en la barra del editor
2. Se abre un modal/overlay con el editor de screenshots (react-konva, ya implementado)
3. Usuario anota (flechas, texto, resaltados, recorte)
4. Click "Insert into doc" → la imagen anotada se inserta como base64 en el cursor actual
5. El modal se cierra y el foco vuelve al editor

**Bloques de paso (Step blocks):**
- Nuevo tipo de bloque Tiptap: `StepBlock` — número de paso + imagen + descripción editable
- Insertado vía slash command `/step` o botón en toolbar
- El número se auto-incrementa contando los StepBlocks del documento
- Visual: badge circular con número (igual que los callouts del editor de screenshots)

```
┌─────────────────────────────────────┐
│  1  │  [screenshot anotado]         │
│     │  Descripción editable aquí    │
└─────────────────────────────────────┘
```

---

### Phase 3 — Auto-documentación (compite directo con Scribe)
**Complexity:** High

El diferenciador principal. El usuario hace click en "Auto-document" y LomuTab genera automáticamente pasos documentados con screenshots a medida que interactúa con la página — igual que Scribe, pero con libertad de edición.

**Flujo:**
1. Usuario abre el side panel → Doc Maker → click "▶ Start auto-doc"
2. Content script se inyecta y empieza a escuchar clicks en la página
3. En cada click:
   - Background llama `captureVisibleTab()`
   - Overlay visual muestra un callout numerado en la posición del click (como los callouts del screenshot editor)
   - El frame anotado se envía al side panel
   - Se inserta automáticamente un `StepBlock` en el documento con:
     - Screenshot con el callout numerado en la posición del click
     - Descripción auto-generada: `"Clicked on <element> at <url>"`
4. Usuario hace click en "⏹ Stop" → limpia los listeners, el documento queda con todos los pasos
5. Usuario edita las descripciones, reordena pasos, añade texto entre ellos

**Arquitectura (mismo patrón que GIF Recorder):**
```
Side Panel → background → content script (click listeners)
                ↑                  ↓ (click event + position)
         captureVisibleTab() ←────┘
                ↓
         overlay callout inyectado en posición
                ↓
         StepBlock insertado en documento
```

**Diferencia vs Scribe/Tango:**
- Los pasos viven en un documento de texto libre — puedes escribir entre ellos
- Los screenshots pasan por el editor de anotaciones de LomuTab (no son solo capturas crudas)
- Sin suscripción, sin cuenta, sin datos en servidores

---

### Phase 4 — GIF inline + Slash commands
**Complexity:** Medium (depende de que GIF Recorder esté implementado)

**GIF inline:**
- Botón "🎬 Record GIF" en la toolbar del editor
- Usa la misma infraestructura del GIF Recorder (ya planeado en el roadmap)
- El GIF generado se inserta como `<img>` base64 en el cursor actual
- Ideal para mostrar interacciones cortas dentro de un paso

**Slash commands (/):**
- `/step` — inserta un StepBlock vacío
- `/image` — abre file picker
- `/capture` — captura tab activa e inserta
- `/gif` — inicia grabación de GIF
- `/callout` — bloque de aviso con ícono (info / warning / tip)
- `/divider` — línea separadora
- `/code` — bloque de código con syntax highlight

**Callout blocks:**
```
┌─ ℹ️ Info ────────────────────────────┐
│  Texto de aviso aquí                 │
└──────────────────────────────────────┘
```

---

### Phase 5 — Export & Share
**Complexity:** Low-Medium

**Share link:**
- Botón "Share" → codifica el HTML del documento en `lomutab.com/share/#doc=<base64>`
- La página de share renderiza el documento en modo read-only con el mismo Tiptap (igual que notas)
- Limitación: documentos con muchas imágenes generan URLs muy largas — mostrar aviso si supera 1MB

**Export:**
- "Copy as Markdown" → convierte el HTML de Tiptap a Markdown (librería `turndown`)
- "Download HTML" → HTML standalone con estilos inline

---

### Free vs Pro

| Feature | Free | Pro |
|---------|------|-----|
| Documentos | 1 | Ilimitados |
| Imágenes inline | ✓ | ✓ |
| Capture & annotate | ✓ | ✓ |
| Step blocks manuales | ✓ | ✓ |
| Auto-documentación (Phase 3) | 10 pasos/doc | Ilimitado |
| GIF inline (Phase 4) | ✗ | ✓ |
| Slash commands | ✓ | ✓ |
| Export / Share | ✓ | ✓ |

---

### Implementation order

1. Phase 1 — editor + documentos (base funcional)
2. Phase 2 — capture & annotate + step blocks
3. Phase 3 — auto-documentación (requiere content script)
4. Phase 4 — GIF inline + slash commands (requiere GIF Recorder)
5. Phase 5 — export & share

---

## 7. Share de nota — UI con Tiptap read-only
**Complexity:** Low · **Widget:** Website (ShareApp)

Cuando se abre `lomutab.com/share/#n=<base64>`, actualmente `NoteView` renderiza el HTML de la nota con `dangerouslySetInnerHTML`. La mejora es usar el editor Tiptap en modo `editable: false` — mismo componente que usa el widget de Notes — para que la tipografía, el espaciado y los estilos sean idénticos a la extensión.

**Estado actual (`ShareApp.jsx` línea 157):**
```jsx
function NoteView({ data }) {
  const html = sanitizeHTML(data.html || '')
  return <div className="note-body" dangerouslySetInnerHTML={{ __html: html }} />
}
```

**Nuevo:**
```jsx
import { useEditor, EditorContent } from '@tiptap/react'
// mismas extensions que NotesWidget/NotesSidePanel

function NoteView({ data }) {
  const editor = useEditor({
    extensions: [...],
    content: data.html,
    editable: false,
  })
  return <EditorContent editor={editor} className="tiptap" />
}
```

**Ventajas:**
- Checkboxes se ven como checkboxes (no como `<li>` raw)
- Headings, listas y estilos idénticos al widget
- No necesita `sanitizeHTML` — Tiptap sanitiza internamente
- Si en el futuro Notes añade una extension nueva, Share la hereda automáticamente

**Consideraciones:**
- El website (`website/`) es un proyecto Astro separado — hay que instalar `@tiptap/react` y las extensions necesarias también allí
- Asegurarse que los CSS de Tiptap (`.tiptap` prose styles de `globals.css`) estén disponibles en el website

**Files:**
- `website/src/components/ShareApp.jsx` — reemplazar `NoteView` con editor Tiptap read-only
- `website/package.json` — añadir dependencias de Tiptap si no están ya

---

## 8. "Made with LomuTab" en share pages
**Complexity:** Low · **Type:** Website · **Growth:** Viral watermark

Cada share page (nota, doc, screenshot, palette, bookmarks) muestra un badge sutil al final del contenido que enlaza a la landing de instalación. Cada share link que alguien ve es una impresión de marketing gratuita.

**Diseño:**
- Footer fijo al fondo de la página (no inside la card)
- Logo + "Made with LomuTab" + link a chrome webstore
- Estilo discreto pero visible — no compite con el contenido
- En mobile también visible

**Impacto:** Cada doc compartido → alguien lo ve → click en badge → instala LomuTab → comparte sus propios docs → ciclo.

**Files:**
- `website/src/components/ShareApp.jsx` — añadir `<ShareFooter />` global en el root render

---

## 9. Dev News Feed widget (HN + Product Hunt)
**Complexity:** Medium · **Type:** Grid + Side Panel · **Growth:** Daily habit

Feed de noticias para developers directamente en la nueva pestaña. Hacker News API pública (sin auth, sin CORS issues desde background.js). Product Hunt también disponible.

**Por qué:** daily.dev tiene 1M+ usuarios por una sola razón — pone noticias dev en la nueva pestaña. LomuTab ya tiene todo lo demás que daily.dev no tiene. Un feed integrado convierte LomuTab de "herramienta cool" a la pestaña que los devs abren 50 veces al día.

**Sources disponibles (sin auth):**
- Hacker News: `https://hacker-news.firebaseio.com/v0/` (REST, CORS-libre)
- Product Hunt: GraphQL API (requiere token gratuito)
- dev.to: REST API pública
- GitHub Trending: scraping vía background.js

**Widget (compact grid):**
- Lista de 5–10 stories con título, puntos, comentarios
- Click en story → abre en nueva tab
- Source selector: HN / dev.to en settings
- Refresh cada 30 min con cache en `chrome.storage.local`

**Side panel:**
- Vista completa con más stories
- Filtros por categoría (Show HN, Ask HN, Jobs)
- "Save for later" → guarda en Reading List (ver #10)

**Free vs Pro:**
- Free: HN feed, 10 stories, refresh 30min
- Pro: todos los sources, stories ilimitadas, refresh 5min

**Files:**
```
src/widgets/news-feed/
├── NewsFeedWidget.jsx
├── NewsFeedSidePanel.jsx
├── NewsFeedSettings.jsx
└── useNewsFeed.js
```
- `src/background/index.js` — `LOMU_NEWS_FETCH` handler para evitar CORS
- `src/widgets/registry.js` — add news-feed entry

---

## 10. Reading List / "Save for later" widget
**Complexity:** Low-Medium · **Type:** Grid + Side Panel · **Growth:** Daily return habit

Widget para guardar páginas para leer después. Crea un hábito diario de volver a LomuTab a revisar qué tienes pendiente. Compite con Pocket y Readwise Reader, pero sin cuenta ni suscripción.

**User flow:**
1. Desde el side panel del News Feed: botón "Save for later" en cada story
2. Desde cualquier página: click en toolbar button de LomuTab → save current tab
3. Widget compact: lista de títulos + dominio + tiempo guardado
4. Click → abre la URL; botón ✓ → marca como leído (desaparece o va a archivo)

**Storage:** `chrome.storage.local` — `reading_list: [{ id, title, url, savedAt, read }]`

**Free vs Pro:**
- Free: 20 items max
- Pro: ilimitado + tags + export

**Files:**
```
src/widgets/reading-list/
├── ReadingListWidget.jsx
├── ReadingListSidePanel.jsx
└── useReadingList.js
```

---

## 11. Layout presets / Starter kits
**Complexity:** Low-Medium · **Type:** Onboarding · **Growth:** Reduce new-user drop-off

El mayor problema de las new tab apps customizables es el canvas vacío inicial. El usuario nuevo no sabe qué poner y abandona.

**Presets incluidos:**
- **Developer** — Clock, News Feed, Notes, Inspector, Bookmarks
- **Designer** — Clock, Color Tools, Bookmarks, Calendar, Notes  
- **Focus** — Pomodoro, Clock, Notes, Calendar
- **Minimal** — Clock, Calendar

**User flow:**
1. Primera vez que se abre LomuTab (o si el grid está vacío): modal "Pick a starter" con previews visuales
2. Click → aplica el preset (reemplaza grid con los widgets del preset)
3. "Start from scratch" → canvas vacío como hoy
4. También accessible desde Settings → "Apply preset"

**Files:**
- `src/newtab/` — modal de onboarding al primer uso
- `src/widgets/presets.js` — definición de layouts (array de widget configs)

---

## 12. AI Step Descriptions (Document Maker + Anthropic API)
**Complexity:** Medium · **Type:** Document Maker upgrade · **Pro feature**

Cuando el usuario captura un step en el Document Maker, Claude API auto-genera la descripción basándose en el screenshot. Transforma Phase 3 Auto-doc de "bueno" a "mágico".

**User flow:**
1. Settings → "AI Integration" → pegar Anthropic API key
2. Al insertar un StepBlock con imagen: spinner breve → descripción auto-generada aparece en el campo
3. Usuario puede editar la descripción generada
4. También disponible: botón "✨ Generate" manual en cualquier StepBlock existente

**Prompt al API:**
```
You are a documentation assistant. Describe what action is being performed in this screenshot in one short sentence (max 15 words). Focus on the UI element clicked and the context. Be specific and action-oriented. Example: "Click 'Submit' in the checkout form to complete the order."
```

**Arquitectura:**
- API key guardada en `chrome.storage.sync` (cifrada, solo el usuario la ve)
- Llamada va por `background/index.js` → `LOMU_AI_DESCRIBE` → `fetch('https://api.anthropic.com/v1/messages')`
- Imagen enviada como base64 en el mensaje (vision)
- Modelo: `claude-haiku-4-5-20251001` (rápido y barato para descripciones cortas)

**Free vs Pro:**
- Pro only — justifica el precio con magia real

**Files:**
- `src/background/index.js` — `LOMU_AI_DESCRIBE` handler
- `src/widgets/docs/DocsSidePanel.jsx` — trigger al insertar StepBlock con imagen
- `src/options/` (o settings panel) — campo para API key

---

## 13. Document Maker Phase 3 — Auto-documentación ✦ PRIORIDAD ALTA
**Complexity:** High · **Type:** Document Maker upgrade · **Growth:** Flywheel principal

(Ver sección anterior — Phase 3 dentro del ítem Document Maker)

Este es el mayor palanca de crecimiento. Scribe cobra $23/mes. LomuTab lo hace gratis. Cada doc compartido es un ad gratuito. El flywheel: hacer doc → compartir → alguien ve el share link → instala LomuTab → hace sus docs → los comparte.

---

---

## Automated Testing

Three-layer plan. Each layer can be shipped independently.

---

### Layer 1 — Unit tests (Vitest, no browser)
**Complexity:** Low · **Setup time:** ~2h · **Runner:** Vitest (already uses Vite, zero extra config)

Pure logic with no Chrome API surface. High ROI, fast feedback loop (~200ms).

**What gets tested:**

`src/widgets/color-tools/colorUtils.js`
- `hexToRgb` → correct channel values; shorthand `#fff` expansion
- `rgbToHex` → round-trip with `hexToRgb` is lossless
- `rgbToHsl` / `hslToRgb` → known pairs; achromatic colors (s=0); limits `#000`, `#fff`, `#f00`
- `formatColor(hex, 'rgb'|'hsl'|'hex')` → correct string output

`src/widgets/calculator/Calculator.jsx` — `reducer` and `applyOp`/`fmt` (exported or extracted)
- `applyOp(10, '÷', 0)` → `null` (no crash)
- Basic arithmetic sequences: `3 × 4 =` → `'12'`
- `BACKSPACE` on single digit → `'0'`
- `PERCENT` → divides by 100
- `TOGGLE_SIGN` on `'0'` → no change
- `fmt` on large number → exponential notation

`src/widgets/calculator/UnitConverter.jsx` — `convert` and `convertTemp` (extracted)
- `convert(1, 'km', 'm', 'Length')` → `'1000'`
- `convert(1, 'lb', 'kg', 'Weight')` → correct value
- `convertTemp(100, '°C', '°F')` → `'212'`
- `convertTemp(0, '°C', 'K')` → `'273.15'`
- `from === to` → same value returned

`src/widgets/notes/shareNote.js` + `src/widgets/docs/DocsSidePanel.jsx` (share URL builder)
- URL contains `?k=note` / `?k=doc` query param
- URL contains correct hash prefix (`#n=` / `#doc=`)
- Base64 payload decodes to valid JSON with expected keys
- Special chars in title (`ñ`, `&`, `"`) survive encode→decode round-trip
- `buildBookmarkShareUrl` filters items without `.url`

**Setup files needed:**
- `vitest.config.js` — extend vite config, add `globals: true`, `environment: 'node'`
- No chrome mock needed for this layer

---

### Layer 2 — Component tests (Vitest + @testing-library/react + chrome mock)
**Complexity:** Medium · **Setup time:** ~4h · **Runner:** Vitest + jsdom

Widgets rendered in jsdom with `chrome` global mocked in memory. Tests verify UI behavior and storage interaction.

**Chrome mock** (`src/__tests__/setup/chromeMock.js`):
- `chrome.storage.local` / `chrome.storage.sync` — backed by an in-memory `Map`, supports `get`/`set`/`onChanged`
- `chrome.tabs.query` — returns configurable fake tabs
- `chrome.runtime.sendMessage` — spy that records calls

**What gets tested:**

`BookmarksWidget` — tree navigation and share URL building
- Renders root folder items correctly
- Click on folder → enters subfolder, breadcrumb updates
- "Home" button → resets stack
- Share button copies correct URL to clipboard

`useLayout.js` — layout mutation logic (using storage mock)
- `addWidget('clock')` → new item in layout with correct `i`, `w`, `h`
- `removeWidget(id)` → gone from both layout and widgets map
- `updateWidgetConfig(id, config)` → preserves other widgets
- Multiple rapid changes → `persist` called once after debounce (use `vi.useFakeTimers`)

`storage.js` — localStorage fallback (when `chrome` is undefined)
- `get(['key'])` returns `undefined` for missing key, no crash
- `set` + `get` round-trip returns same value
- Multiple keys in a single `get` call

**Setup files needed:**
- `src/__tests__/setup/chromeMock.js` — the in-memory chrome stub
- `vitest.config.js` — `environment: 'jsdom'`, `setupFiles: ['./src/__tests__/setup/chromeMock.js']`
- `package.json` — add `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`

---

### Layer 3 — E2E smoke tests (Playwright + real extension)
**Complexity:** High · **Setup time:** ~1 day · **Runner:** Playwright

Playwright loads the unpacked extension (`dist/`) in a real Chromium instance. Slow (~30s/test) — reserved for the most critical flows only, not every widget.

**Playwright setup for extensions:**
```js
const context = await chromium.launchPersistentContext('', {
  headless: false, // extensions require headed mode
  args: ['--load-extension=./dist', '--disable-extensions-except=./dist']
})
const [background] = context.serviceWorkers()
```

**Smoke tests planned:**

1. **New tab loads** — open a new tab, assert no JS errors in console, assert grid container is visible
2. **Add widget + refresh** — add Clock widget, reload, assert it's still in the grid (storage persisted)
3. **Remove widget** — add then remove, reload, assert it's gone
4. **Side panel opens** — click extension action button, assert side panel URL loads
5. **Share URL round-trip** — generate a share link from a note, navigate to `lomutab.com/share#...`, assert title rendered
6. **Extension import bridge** — website calls `chrome.runtime.sendMessage` with `LOMU_IMPORT_NOTE`, assert background returns `{ ok: true, id }`

**Notes:**
- Requires `npm run build` before tests run
- CI must use `--headed` or Xvfb (headless extensions are Chromium-version-dependent)
- Keep suite to <10 tests — these are smoke checks, not regression coverage

**Setup files needed:**
- `e2e/` directory with Playwright config
- `package.json` — add `playwright` dev dep + `test:e2e` script
- CI: build step before E2E step

---

### Recommended implementation order

1. **Layer 1 first** — highest ROI, can ship in an afternoon, catches encoding/math regressions
2. **Layer 2** — add after Layer 1 is green; chrome mock is reusable across all widget tests
3. **Layer 3** — add only when the codebase is stable; worth it before any Chrome Web Store submission

---

## Summary table

| Feature | Complexity | Type | Free | Pro | External dep |
|---------|------------|------|------|-----|--------------|
| Unit tests — Layer 1 | Low | DX / QA | — | — | None |
| Component tests — Layer 2 | Medium | DX / QA | — | — | None |
| E2E smoke tests — Layer 3 | High | DX / QA | — | — | Playwright |
| Share Note — Tiptap UI ✅ | Low | Website | ✓ | — | None |
| Inspector Box Model Overlay ✅ | Low-Medium | Inspector upgrade | — | ✓ (spacing tab) | None |
| Screenshot — clipboard only | ✅ Shipped | Side Panel | ✓ (copy to clipboard) | Export PNG + share link | None |
| Inspector — fonts + colors | ✅ Shipped | Side Panel | ✓ (font + color tabs) | Spacing · Meta · Breakpoints | None |
| "Made with LomuTab" badge | Low | Website | ✓ | — | None |
| Layout presets / Starter kits | Low-Medium | Onboarding | ✓ | — | None |
| Reading List widget | Low-Medium | Grid + Side Panel | 20 items | Unlimited | None |
| Notion Widget | Medium | Grid + Side Panel | Read-only | Full | Notion token |
| Tab Groups Manager | Medium | Side Panel | ✓ (3 sessions) | Unlimited sessions | None |
| Dev News Feed widget | Medium | Grid + Side Panel | HN only | All sources | None |
| AI Step Descriptions | Medium | Doc Maker upgrade | ✗ | ✓ | Anthropic API key |
| Document Maker Phase 3 | High | Side Panel | 1 doc | Unlimited | None |
| GIF Recorder | High | Side Panel | 15 frames | Unlimited | None |
| Google Calendar | High | Grid | Read-only | Write | Google Cloud OAuth |

---

## Implementation order (recommended)

1. **"Made with LomuTab" badge** ← share pages, virality gratis, 1h de trabajo
2. **Document Maker Phase 3** ← flywheel principal, mata a Scribe
3. **Dev News Feed widget** ← hábito diario, público enorme
4. **Layout presets** ← reduce drop-off de nuevos usuarios
5. **AI Step Descriptions** ← feature Pro con valor claro
6. **Reading List widget** ← retención diaria
7. **Tab Groups Manager** ← power users
8. **Notion Widget** ← útil para el target, sin OAuth
9. **GIF Recorder** ← complejo, sin dependencias externas
10. **Google Calendar** ← más complejo, requiere setup externo
