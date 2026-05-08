# LomuTab — Extended Features Roadmap

Features planeadas para implementar a futuro. Cada sección describe el flujo de usuario, datos que maneja y consideraciones técnicas relevantes.

---

## 1. Google Calendar Widget

**Qué es:** Widget de nuevo tab que muestra los eventos del día/semana del calendario de Google del usuario, con acceso rápido para crear eventos.

**Flujo de usuario:**
1. Usuario agrega el widget al grid
2. Primera vez: botón "Connect Google Calendar" → OAuth2 flow via `chrome.identity.launchWebAuthFlow`
3. Una vez conectado: muestra eventos de hoy + próximos días en una lista compacta
4. Click en evento abre Google Calendar en nueva pestaña
5. Botón "+" para crear evento rápido (título + hora, sin abrir el browser)

**Datos:**
- Token OAuth guardado en `chrome.storage.sync` (se sincroniza entre dispositivos)
- Eventos cacheados en `chrome.storage.local` con TTL de 5 minutos
- Scope necesario: `https://www.googleapis.com/auth/calendar.readonly` (+ `.events` si se quiere crear)

**Consideraciones técnicas:**
- Requiere registrar la extensión en Google Cloud Console y configurar OAuth client ID
- El `client_id` va en `manifest.json` bajo `oauth2`
- Token refresh automático con `chrome.identity.getAuthToken`
- MV3: el service worker no puede mantener tokens en memoria, todo va a storage

**Variante alternativa:** Widget de solo lectura (más simple, sin crear eventos) como tier free, crear eventos como Pro.

---

## 2. HTTP Request Triggers (Webhook Buttons)

**Qué es:** Widget tipo "mini Postman" donde el usuario define botones que al hacer click lanzan una petición HTTP predefinida. Ideal para webhooks de Make, Zapier, n8n, Home Assistant, etc.

**Flujo de usuario:**
1. Usuario crea un "trigger" con: nombre, URL, método (GET/POST/PUT), headers opcionales, body JSON opcional
2. El widget muestra los triggers como botones grandes y clicables
3. Al hacer click: lanza la petición y muestra el estado (loading → success/error con código de respuesta)
4. Estado del último disparo visible debajo de cada botón (ej. "200 OK — hace 3 min")

**Datos:**
- Config guardada en `chrome.storage.local` por instanceId del widget
- Cada trigger: `{ id, label, url, method, headers, body, lastStatus, lastTs }`
- La petición se hace desde el background service worker (evita CORS)

**Consideraciones técnicas:**
- El fetch debe ir por `background/index.js` vía `chrome.runtime.sendMessage` — los service workers de MV3 pueden hacer fetch sin restricciones CORS
- Limitar a N triggers por widget en free (ej. 3), ilimitado en Pro
- Validar que la URL sea HTTPS en producción
- Soporte de variables simples en body: `{{date}}`, `{{tab_url}}`, `{{tab_title}}`

**Settings del widget:** Editor de triggers estilo lista con modal para añadir/editar cada uno.

---

## 3. Screenshot + Editor

**Qué es:** Herramienta que captura el viewport de la pestaña activa. Al capturar, aparece un helper flotante en el viewport con acciones rápidas y la opción de abrir el side panel para editar la imagen.

---

### ✅ Phase 1 — Captura + Helper flotante (implementado)

**Flujo:**
1. Usuario presiona "Capture screenshot" en el side panel
2. `captureVisibleTab()` captura el viewport → guarda en `chrome.storage.session`
3. Aparece un **helper flotante** (Shadow DOM, bottom-right, z-index máximo) con:
   - Thumbnail de la captura (134px, object-fit top)
   - Botones: Download, Copy PNG, Edit (abre side panel)
   - Auto-dismiss 8s con barra de progreso animada
   - Click en thumbnail → preview fullscreen en nueva pestaña

**Archivos:**
- `src/content/screenshotHelper.js` — Shadow DOM helper inyectado post-captura
- `src/background/index.js` — handler `LOMU_SCREENSHOT` + `LOMU_SCREENSHOT_EDIT`
- `manifest.json` — content script registrado + permisos

---

### ✅ Phase 2 — Editor con Konva (implementado)

**Flujo:**
1. Side panel muestra el screenshot cargado en un canvas editable (react-konva)
2. Toolbar: Select, Arrow, Text, Highlight (rect), Redact (rect negro), Undo
3. 6 colores predefinidos para las anotaciones
4. Shapes almacenados en **coordenadas naturales** (resolución original) — el stage usa `scaleX/scaleY` para que todo escale correctamente al redimensionar el panel
5. Texto: click para crear, doble click para editar (textarea flotante posicionada sobre el canvas)
6. Delete/Backspace elimina el shape seleccionado
7. Export: Download PNG o Copy PNG — siempre a resolución original via `pixelRatio = image.width / stageWidth`
8. Botón "Retake" para capturar de nuevo sin perder el contexto del panel

**Archivos:**
- `src/widgets/screenshot/ScreenshotEditor.jsx` — editor Konva completo
- `src/widgets/screenshot/ScreenshotSidePanel.jsx` — panel wrapper con hook de captura
- `src/widgets/registry.js` — entrada `screenshot` (side-panel only)

**Dependencias:** `konva@10`, `react-konva@18.2.10`

---

### Phase 3 — Crop + Blur real (pendiente)

**Crop:**
- El usuario dibuja una región sobre el canvas y aplica el recorte
- La imagen base se reemplaza por la región recortada (nuevo naturalWidth/naturalHeight)
- Todos los shapes existentes se offsetan por la región de crop
- UI: herramienta "Crop" en toolbar → drag para definir región → botón "Apply Crop"

**Blur / Pixelate:**
- Alternativa al Redact negro sólido actual
- Efecto pixelado sobre la región seleccionada — preserva contexto visual sin revelar contenido
- Implementación: extraer ImageData de la región, reducir resolución y escalar de vuelta, re-inyectar en canvas como `KonvaImage`

---

### Phase 4 — Callouts numerados (pendiente)

**Qué es:** Badges circulares con número auto-incremental (1, 2, 3…) que el usuario coloca sobre el screenshot para documentar pasos secuenciales — similar a Scribe pero estático.

**Flujo:**
- Herramienta "Step" en toolbar — al hacer click coloca un badge numerado
- El contador se incrementa automáticamente con cada badge colocado
- Al seleccionar un badge existente se puede cambiar el número manualmente
- Opcional: línea de conexión entre badges en orden

**Valor:** Convierte el editor en una herramienta de documentación de procesos, no solo de "marcar cosas". Diferenciador de producto frente a otras extensiones de screenshot.

---

### Helper flotante (Viewport Action Panel)

Diseñado como **plataforma reutilizable** — la misma infraestructura Shadow DOM sirve para cualquier feature que necesite notificar al usuario mientras navega.

**Usos futuros:**
- **GIF Recorder** → "GIF listo — Edit o Download"
- **Clipboard** → "Guardado en tu historial"
- **Cualquier acción background** → notificación contextual sin abrir el side panel

**Nota:** No es posible detectar screenshots del sistema operativo (Cmd+Shift+3/4 en macOS) — el OS los intercepta antes de que Chrome los vea. El helper solo se activa por capturas internas de la extensión.

---

## 4. Notion Widget / Integración

**Qué es:** Widget que conecta con una o varias páginas de Notion y permite leerlas y editarlas sin salir del new tab. Dos variantes posibles:

### Variante A — Notion Page Viewer (más simple)
Muestra el contenido de una página de Notion en modo lectura dentro del widget. Click en un bloque abre Notion.

### Variante B — Quick Capture (más útil)
Caja de texto en el widget que al hacer submit añade un bloque al final de una página de Notion predefinida. Ideal para capture rápida de ideas sin perder el foco.

**Flujo de usuario (Variante B):**
1. Settings: usuario pega su Notion Integration Token y selecciona la página destino
2. El widget muestra las últimas N entradas de esa página + input para añadir nueva
3. Submit añade un bloque de texto o bullet al final de la página via API

**Datos:**
- Integration token guardado en `chrome.storage.sync`
- Page ID seleccionado en config del widget
- Bloques cacheados con TTL de 2 minutos

**Consideraciones técnicas:**
- Notion API requiere una "Internal Integration" creada en notion.so/my-integrations
- El token es secreto — guardarlo en sync storage cifrado o al menos con advertencia al usuario
- Las llamadas a la API van por el background service worker (CORS)
- Notion API no permite OAuth público sin pasar por su review process — la integración interna es más viable para una extensión
- Endpoint: `POST /v1/blocks/{page_id}/children` para añadir bloques

---

## 5. GIF Recorder

**Qué es:** Herramienta en el side panel que graba las interacciones del usuario en la pestaña activa (clicks, scroll, typing) y genera un GIF animado descargable. Útil para compartir flujos, demos rápidas, o explicar pasos en Slack/Notion/PRs sin grabar vídeo.

**Flujo de usuario:**
1. Usuario abre el side panel y selecciona "GIF Recorder"
2. Click en "Start Recording" — el panel muestra un indicador de grabación activa
3. El usuario interactúa con la página normalmente (clicks, scroll, typing)
4. Cada interacción relevante dispara una captura de pantalla automáticamente
5. Click en "Stop" — el panel muestra los frames capturados en orden con thumbnails
6. El usuario puede eliminar frames individuales o reordenarlos
7. Slider para controlar la velocidad (delay entre frames: 0.3s–2s)
8. Click en "Export GIF" → se genera y descarga el GIF animado

**Eventos que capturan frame:**
- `click` — captura inmediata tras cada click
- `keydown` — debounce 600ms tras la última tecla (captura al terminar de escribir, no en cada letra)
- `scroll` — scroll-end detection con setTimeout 300ms (captura cuando el scroll se detiene)
- Ignorados: `mousemove`, `mouseover`, `focus`, `resize` — demasiado ruido

**Datos:**
- Los frames viven solo en memoria del side panel durante la sesión — no se persisten en storage
- Cada frame: `{ dataURL, eventType, timestamp }`
- Al cerrar el panel sin exportar, los frames se descartan

**Arquitectura:**

```
[Side Panel]          [Background SW]        [Content Script]
     │                      │                      │
  "Start" ──────────────────┤                      │
     │                      ├─ activar listeners ──►│
     │                      │                      │
     │                      │◄── evento usuario ────│
     │                      │    (click/key/scroll) │
     │                      │                      │
     │                      ├─ captureVisibleTab()  │
     │◄───── frame (dataURL)─┤                      │
     │                      │                      │
  "Stop" ──► preview + edit ──► export GIF          │
```

**Consideraciones técnicas:**
- `captureVisibleTab` solo puede llamarse desde el background service worker — el content script detecta el evento y notifica al background, el background captura y reenvía el frame al side panel
- Generación de GIF: usar `omggif` (encoder puro JS, sin Web Worker) — evita fricciones con MV3 y los restrictions de workers en extensiones. Suficientemente rápido para GIFs de hasta 40–50 frames
- El side panel debe permanecer abierto durante la grabación para recibir los frames; si se cierra, la grabación se cancela limpiamente
- Limitar a N frames máximo en free (ej. 15 frames) para controlar el tamaño del GIF y el tiempo de encoding; ilimitado en Pro
- El estado de grabación activa se guarda en `chrome.storage.session` para coordinación entre background y content script (se limpia automáticamente al cerrar el browser)

---

## 6. Shareable Collections (Growth Loop)

**Qué es:** Botón "Share" en el widget de Bookmarks que genera un link con los datos de una carpeta o colección. El link abre una página pública en el sitio web de LomuTab que muestra los bookmarks de forma visual con un CTA para instalar la extensión. Loop de crecimiento orgánico — cada colección compartida es una puerta de entrada al producto.

**Flujo de usuario:**
1. Usuario tiene una carpeta de bookmarks en el widget
2. Hover sobre la carpeta → aparece botón "Share"
3. Click → se genera un link del tipo `lomutab.com/s?d=<base64>`
4. Se copia al clipboard automáticamente con confirmación visual ("Link copied!")
5. El receptor abre el link → ve una página limpia con los bookmarks organizados
6. La página tiene branding de LomuTab + CTA: "Build your own dashboard → Install free"

**La página de share (`/s`):**
- Lee el query param `?d=` → decodifica base64 → parsea JSON
- Renderiza los bookmarks en un grid con favicon, título y dominio
- Header con el nombre de la colección y "Shared with LomuTab"
- Footer con CTA de instalación + link a la landing page
- Sin login, sin backend — todo el contenido está en la URL

**Datos codificados en la URL:**
```json
{
  "title": "Design Resources",
  "author": "opcional — si el usuario quiere incluir su nombre",
  "items": [
    { "title": "Figma", "url": "https://figma.com", "favicon": "https://..." },
    { "title": "Dribbble", "url": "https://dribbble.com", "favicon": "https://..." }
  ]
}
```
→ `JSON.stringify` → `btoa` → `encodeURIComponent` → query param `?d=`

**Límites de URL:**
- Navegadores modernos soportan URLs de ~32KB — suficiente para 50–100 bookmarks
- Si la colección supera ~80 items, truncar con aviso: "Showing first 80 items"
- Usar hash fragment (`#d=`) en vez de query param para que los datos no lleguen al servidor

**Consideraciones técnicas:**
- La página `/s` puede ser un HTML estático — no necesita backend ni base de datos
- Los favicons se sirven desde la URL original del bookmark (pueden fallar si el sitio cambia) — fallback a inicial del dominio
- El link es inmutable — si el usuario cambia sus bookmarks, el link viejo sigue apuntando a la colección original (esto es una feature, no un bug)
- Para MVP: solo Bookmarks. Expandible a otros widgets después (ver abajo)

**Expansión futura a otros widgets:**
- **Notes** → compartir una nota como página legible (como Notion share)
- **Dashboard layout** → compartir tu configuración de widgets como inspiración ("rate my setup")
- **Pomodoro stats** → compartir tu racha semanal como imagen generada

**Por qué es un buen growth loop:**
- El receptor no necesita tener LomuTab instalado para ver el contenido → cero fricción
- El contenido es útil por sí solo (bookmarks reales) → el receptor tiene motivo para abrirlo
- El branding está presente en cada página compartida → impressions orgánicas
- El CTA está en contexto → "si te gustó esto, instala la extensión y crea el tuyo"

---

## 7. Stocks Widget

**Qué es:** Widget + side panel para seguir precios de acciones, ETFs y criptomonedas en tiempo real (o quasi-real-time). El usuario configura su lista de símbolos, ve precio actual y cambio del día de un vistazo en el grid, y puede expandir al side panel para detalle y mini-chart de 7 días.

**Flujo de usuario:**
1. Usuario añade el widget al grid → aparece estado vacío con prompt "Add your Finnhub API key in settings"
2. En Settings: pega su API key gratuita de Finnhub + añade símbolos (AAPL, BTC-USD, SPY…)
3. Widget muestra lista compacta: símbolo | precio | cambio $ | cambio % | sparkline 7 días
4. Side panel: misma lista con más espacio + campo de búsqueda para añadir/quitar símbolos en caliente + sparkline expandida al hacer click en un símbolo
5. Los datos se refrescan automáticamente cada N segundos (configurable, default 60s)

**API: Finnhub (finnhub.io)**
- Tier gratuito: 60 req/min — suficiente para ~8 símbolos con quotes + candles
- No necesita tarjeta de crédito, key en segundos
- Endpoints usados:
  - `GET /api/v1/quote?symbol=AAPL&token=KEY` → precio actual, cambio, OHLC
  - `GET /api/v1/stock/candle?symbol=AAPL&resolution=D&from=&to=&token=KEY` → datos para sparkline
- La extensión hace los fetches directamente desde las extension pages (newtab/sidepanel) — sin CORS issues, sin backend propio

**Datos guardados (por instancia de widget):**
```js
config: {
  symbols: ['AAPL', 'GOOGL', 'BTC-USD'],  // hasta 8 en free, ilimitado Pro
  apiKey: '',
  refreshInterval: 60,   // segundos
}
// Cache en chrome.storage.local:
// stocks_quotes_cache → { [symbol]: { c, d, dp, h, l, o, pc, fetchedAt } }
// stocks_candles_cache → { [symbol]: { prices: [], fetchedAt } }  // TTL: 1 día
```

**Arquitectura de fetching:**
- Quotes: fetch paralelo de todos los símbolos al montar + cada `refreshInterval` segundos
- Candles (sparkline): fetch paralelo al montar, cacheados 24h en `chrome.storage.local` (cambian poco)
- Ambas caches viven en local storage con timestamp — si el dato es fresco, no se refetcha
- Errores manejados por símbolo: un símbolo inválido no rompe el resto de la lista

**Widget (grid) — layout:**
```
[AAPL]  $182.41  ▲ +1.23  +0.68%  [sparkline]
[GOOGL] $175.12  ▼ -0.54  -0.31%  [sparkline]
[BTC]   $67,200  ▲ +820   +1.23%  [sparkline]
```
- Color verde/rojo según dirección del cambio
- Sparkline: SVG polyline de 7 días de cierres diarios

**Side panel — layout:**
- Header: search input con debounce para añadir nuevos símbolos + botón de refresh manual
- Lista expandida: cada símbolo es un card con precio, cambio, high/low del día y sparkline más grande
- Click en un símbolo → expande detalle: open, prev close, % desde 52w high/low

**Settings:**
- `apiKey` — input tipo password + link "Get free key at finnhub.io"
- Lista de símbolos con botón ✕ para quitar + input para añadir nuevo
- `refreshInterval` — select: 30s / 60s / 5min / 15min
- Nota de disclaimer: "Data delayed ~15min. Not financial advice."

**Archivos:**
- `src/widgets/stocks/StocksWidget.jsx`
- `src/widgets/stocks/StocksSidePanel.jsx`
- `src/widgets/stocks/StocksSettings.jsx`
- `src/widgets/stocks/useStocksData.js`
- `src/widgets/stocks/index.js`

**Free vs Pro:**
| Feature | Free | Pro |
|---|---|---|
| Símbolos máximos | 5 | Ilimitado |
| Sparkline | ✓ | ✓ |
| Refresh interval mínimo | 60s | 15s |
| Crypto symbols | ✓ | ✓ |

**Consideraciones:**
- Finnhub devuelve `c: 0` cuando el mercado está cerrado → mostrar `pc` (previous close) con badge "Closed"
- Criptos usan símbolo `BINANCE:BTCUSDT` o `COINBASE:BTC-USD` en Finnhub
- El API key del usuario viaja en query param de Finnhub — aceptable ya que la comunicación es HTTPS y el key es del propio usuario
- Disclaimer visible en settings y widget: datos con posible delay de 15min, no es asesoramiento financiero

---

## Resumen rápido

| Feature              | Complejidad | Tier sugerido              | Dependencia externa      |
|----------------------|-------------|----------------------------|--------------------------|
| Google Calendar      | Alta        | Free (read) / Pro (write)  | Google Cloud OAuth       |
| HTTP Triggers        | Media       | Free (3) / Pro (∞)         | Ninguna                  |
| Screenshot + Editor  | Media-alta  | Free (capture+editor) / Pro (crop, blur, callouts) | Ninguna |
| Notion Widget        | Media       | Pro                        | Notion Integration Token |
| GIF Recorder         | Media-alta  | Free (15f) / Pro (∞)       | Ninguna                  |
| Shareable Collections | Baja-media | Free                       | Página estática en web   |
