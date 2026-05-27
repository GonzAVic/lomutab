# LomuTab — Roadmap

---

## Backend / Infraestructura

**Fase 2 — Storage sin límites** · 1 semana
- Mover contenido de docs de `chrome.storage.local` a Supabase (límite actual 100KB — un doc con imágenes lo revienta)
- License key como identidad, sin cuentas de usuario
- `chrome.storage.local` como caché offline
- Migración automática al activar Pro

**Fase 3 — Sync cross-device** · 3-4 días (depende de Fase 2)
- Polling al abrir el panel o WebSocket para real-time
- Conflictos resueltos por `updated_at` (last-write-wins)
- Indicador "Synced ✓" en el header del Doc Maker

**Fase 4 — Colaboración básica** · 2 semanas
- Doc compartido en edición con otro usuario Pro
- Comentarios en StepBlocks
- Plan de equipo con N licencias bajo un billing ($25/mes · 5 seats)

**Privacy Policy** · Pendiente deploy del website con los cambios de AI/Anthropic

---

## Widgets y features

### 🟡 Media prioridad

**Dev News Feed widget** · Media complejidad
- HN API pública (CORS-libre desde background), dev.to, GitHub Trending
- Grid widget: 5–10 stories con título + puntos + comments. Side panel: vista completa con filtros
- Cache 30min en `chrome.storage.local`. Free: HN / Pro: todos los sources
- Archivos: `src/widgets/news-feed/`

**Embed code en Docs** · Baja complejidad
- Botón "Copy embed code" en la share page y en el footer del side panel
- Genera `<iframe src="https://lomutab.com/share?s=abc123" ...>` listo para Notion (/embed), Confluence, Jira, GitBook
- Cero backend adicional — la share page ya renderiza el doc correctamente
- Solo visible cuando el doc tiene share link activo

**Copy as Markdown desde side panel** · Baja complejidad
- Botón inline en el footer del side panel que copia el Markdown al clipboard sin abrir nueva pestaña
- TurndownService ya está importado — solo falta el botón
- Habilita pegar en GitHub wikis, Linear, Basecamp, Slack y cualquier herramienta que acepte Markdown

**"Copy as AI context" en Docs** · Baja complejidad
- Botón en el footer de Doc Maker que serializa los StepBlocks en texto optimizado para pegar en Claude / ChatGPT
- Posiciona LomuTab como puente entre flujos de trabajo humanos y herramientas de IA
- Archivo: `DocsSidePanel.jsx` + función `serializeAsAIContext(html)`

**Reading List widget** · Baja-Media complejidad
- Guardar tabs para leer después. Botón en toolbar + desde side panel del News Feed
- Storage: `chrome.storage.local` → `reading_list: [{ id, title, url, savedAt, read }]`
- Free: 20 items · Pro: ilimitado + tags + export
- Archivos: `src/widgets/reading-list/`

### 🟢 Baja prioridad

**Share Note con TipTap read-only** · Baja complejidad
- Reemplazar `dangerouslySetInnerHTML` en `NoteView` de `ShareApp.jsx` por TipTap `editable: false`
- Checkboxes, listas y estilos idénticos al widget. Sanitización automática

**Tab Groups Manager** · Media complejidad
- Ver y gestionar Chrome Tab Groups nativos + auto-agrupar por dominio + guardar/restaurar sesiones
- APIs: `chrome.tabGroups`, `chrome.tabs.group/ungroup`
- Permission: `"tabGroups"` en manifest
- Free: 3 sesiones guardadas · Pro: ilimitadas

**Notion Widget** · Media complejidad
- Quick-capture a una página de Notion vía Internal Integration Token (sin OAuth)
- `GET /v1/blocks/{page_id}/children` + `POST` van por background para evitar CORS
- Free: read-only (últimas 5 entradas) · Pro: append ilimitado

### ⚫ Futuro

- **GIF Recorder** — graba interacciones como GIF animado. Free: 15 frames · Pro: ilimitado
- **Google Calendar** — OAuth2 via `chrome.identity`, eventos + quick creation

---

## Testing (nada implementado)

**Layer 1 — Unit tests (Vitest, sin browser)** · ~2h
- `colorUtils.js`, `Calculator.jsx`, `UnitConverter.jsx`, `useDocShare.js`

**Layer 2 — Component tests (Vitest + jsdom + chrome mock)** · ~4h
- Chrome mock en memoria, `BookmarksWidget`, `useLayout.js`

**Layer 3 — E2E smoke tests (Playwright + extensión real)** · ~1 día
- New tab sin errores, add widget + reload persiste, side panel abre, share URL round-trip

---

## Estrategia de crecimiento (flywheel)

```
Usuario instala LomuTab (gratis)
  → Documenta un flujo con Docs + Auto-doc
  → Comparte lomutab.com/share (sin cuenta para ver)
  → Quien lo ve → "Made with LomuTab" badge → instala
  → Documenta sus propios flujos → comparte
  → Team lead lo nota → IT aprueba para el equipo
```

**Ventaja estructural vs Scribe:** LomuTab está abierto en cada nueva pestaña. Scribe es una app separada. Scribe requiere cuenta para ver un doc compartido. LomuTab no.
