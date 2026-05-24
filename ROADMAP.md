# LomuTab — Roadmap

---

## Features por prioridad

### 🔴 Alta

**Doc Maker Phase 3 — Auto-documentación** · Alta complejidad · Flywheel principal
- Click "▶ Start auto-doc" → content script escucha clicks → background hace `captureVisibleTab()` → callout numerado en posición del click → StepBlock insertado automáticamente
- Compite con Scribe ($23/mes) — LomuTab lo hace gratis, sin cuenta, compartible por link abierto
- Arquitectura: mismo patrón que GIF Recorder (content script ↔ background ↔ side panel)
- Archivos: `src/content/autoDocHelper.js`, `src/background/index.js` (handler `LOMU_AUTODOC_*`), `DocsSidePanel.jsx`

### 🟡 Media

**Dev News Feed widget** · Media complejidad
- HN API pública (CORS-libre desde background), dev.to, GitHub Trending
- Grid widget: 5–10 stories con título + puntos + comments. Side panel: vista completa con filtros
- Cache 30min en `chrome.storage.local`. Free: HN / Pro: todos los sources
- Archivos: `src/widgets/news-feed/`

**"Copy as AI context" en Docs** · Baja complejidad · No está en roadmap aún
- Botón en el footer de Doc Maker que serializa los StepBlocks en un bloque de texto optimizado para pegar en Claude / ChatGPT como contexto
- Posiciona LomuTab como el puente entre flujos de trabajo humanos y herramientas de IA
- Archivo: `DocsSidePanel.jsx` + función `serializeAsAIContext(html)`

**AI Step Descriptions** · Media complejidad · Pro only
- Al insertar un StepBlock con imagen: llamada a Claude API (`claude-haiku-4-5-20251001`) → descripción auto-generada en el campo
- API key en `chrome.storage.sync`. Llamada va por `background/index.js` → `LOMU_AI_DESCRIBE`
- Settings: campo para Anthropic API key

**Reading List widget** · Baja-Media complejidad
- Guardar tabs para leer después. Botón en toolbar + desde side panel del News Feed
- Storage: `chrome.storage.local` → `reading_list: [{ id, title, url, savedAt, read }]`
- Free: 20 items · Pro: ilimitado + tags + export
- Archivos: `src/widgets/reading-list/`

### 🟢 Baja

**Share Note con Tiptap read-only** · Baja complejidad
- Reemplazar `dangerouslySetInnerHTML` en `NoteView` de `ShareApp.jsx` por Tiptap `editable: false`
- Checkboxes, listas y estilos idénticos al widget. Sanitización automática
- Archivos: `website/src/components/ShareApp.jsx`, instalar Tiptap en website si no está

**Tab Groups Manager** · Media complejidad · Side panel only
- Ver y gestionar Chrome Tab Groups nativos + auto-agrupar por dominio + guardar/restaurar sesiones
- APIs: `chrome.tabGroups`, `chrome.tabs.group/ungroup`
- Permission: `"tabGroups"` en manifest
- Free: 3 sesiones guardadas · Pro: ilimitadas
- Archivos: `src/widgets/tab-groups/`

**Notion Widget** · Media complejidad
- Quick-capture a una página de Notion vía Internal Integration Token (sin OAuth)
- `GET /v1/blocks/{page_id}/children` + `POST` van por background para evitar CORS
- Free: read-only (últimas 5 entradas) · Pro: append ilimitado
- Archivos: `src/widgets/notion/`

### ⚫ Futuro

**GIF Recorder** · Alta complejidad
- Graba interacciones (click/scroll/typing) como GIF animado. Frames por evento, encode con `omggif`
- Free: 15 frames · Pro: ilimitado

**Google Calendar** · Alta complejidad
- OAuth2 via `chrome.identity`. Hoy: eventos + quick creation (Pro)
- Requiere Google Cloud project + OAuth Client ID en manifest

---

## Testing

### Layer 1 — Unit tests (Vitest, sin browser) · ~2h
- `colorUtils.js`: hexToRgb, rgbToHsl, formatColor round-trips
- `Calculator.jsx`: reducer, división por cero, secuencias de teclas
- `UnitConverter.jsx`: convert, convertTemp con pares conocidos
- `useDocShare.js` / share URL builders: encode/decode, chars especiales

### Layer 2 — Component tests (Vitest + jsdom + chrome mock) · ~4h
- Chrome mock en memoria (`chrome.storage.local/sync`, `chrome.tabs`, `chrome.runtime`)
- `BookmarksWidget`: navegación de árbol, share URL
- `useLayout.js`: addWidget, removeWidget, debounce de persist

### Layer 3 — E2E smoke tests (Playwright + extensión real) · ~1 día
- New tab carga sin errores JS
- Add widget + reload → persiste en grid
- Side panel abre
- Share URL round-trip nota → `lomutab.com/share` → título renderizado

---

## Estrategia de crecimiento (flywheel)

```
Usuario instala LomuTab (gratis)
  → Documenta un flujo con Docs + Auto-capture
  → Comparte lomutab.com/share (sin cuenta para ver)
  → Quien lo ve → "Made with LomuTab" badge → instala
  → Documenta sus propios flujos → comparte
  → Team lead lo nota → IT aprueba para el equipo
```

**Ventaja estructural vs Scribe:** LomuTab está abierto en cada nueva pestaña. Scribe es una app separada que hay que abrir. Scribe requiere cuenta para ver un doc compartido. LomuTab no.

**Ideas de monetización futura:**
- Webhook → AI trigger: click en botón → envía el doc como contexto a Claude/n8n/Make
- Link Notes → Docs ("ver también: casos edge de este flujo")
