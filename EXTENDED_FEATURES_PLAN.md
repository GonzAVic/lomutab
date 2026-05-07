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

## Resumen rápido

| Feature              | Complejidad | Tier sugerido       | Dependencia externa         |
|----------------------|-------------|---------------------|-----------------------------|
| Google Calendar      | Alta        | Free (read) / Pro (write) | Google Cloud OAuth    |
| HTTP Triggers        | Media       | Free (3) / Pro (∞) | Ninguna                     |
| Screenshot + Editor  | Media-alta  | Free (capture) / Pro (editor) | Ninguna          |
| Notion Widget        | Media       | Pro                 | Notion Integration Token    |
