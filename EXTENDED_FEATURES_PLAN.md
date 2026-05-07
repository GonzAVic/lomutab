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

**Qué es:** Herramienta en el side panel que captura el viewport de la pestaña activa, permite anotaciones básicas y exporta como PNG.

**Flujo de usuario:**
1. Usuario abre el side panel y selecciona "Screenshot"
2. Click en "Capture" → captura el viewport visible de la pestaña activa
3. La imagen aparece en un canvas editable dentro del panel
4. Herramientas de edición: crop, flecha, rectángulo, texto, difuminar área (para datos sensibles)
5. Botones: "Download PNG", "Copy to clipboard", "Open in new tab" (full size)

**Datos:**
- La captura nunca se guarda en storage — vive solo en memoria mientras el panel está abierto
- Historial opcional: últimas N capturas en `chrome.storage.local` (thumbnail + dataURL)

**Consideraciones técnicas:**
- API: `chrome.tabs.captureVisibleTab()` — requiere permiso `activeTab`
- La edición se hace sobre un `<canvas>` en el side panel con la imagen como base
- Para el difuminado: pixelate región seleccionada sobre el ImageData del canvas
- Alternativa más simple para MVP: captura + download sin editor, agregar editor en v2
- Puede vivir como side panel tool (sin widget en el grid)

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

## Resumen rápido

| Feature              | Complejidad | Tier sugerido              | Dependencia externa      |
|----------------------|-------------|----------------------------|--------------------------|
| Google Calendar      | Alta        | Free (read) / Pro (write)  | Google Cloud OAuth       |
| HTTP Triggers        | Media       | Free (3) / Pro (∞)         | Ninguna                  |
| Screenshot + Editor  | Media-alta  | Free (capture) / Pro (editor) | Ninguna               |
| Notion Widget        | Media       | Pro                        | Notion Integration Token |
| GIF Recorder         | Media-alta  | Free (15f) / Pro (∞)       | Ninguna                  |
