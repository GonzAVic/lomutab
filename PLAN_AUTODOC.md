# Plan — Doc Maker Auto-doc + AI Step Descriptions

Dos features que juntas replican y superan a Scribe: captura automática de steps mientras navegas + descripciones generadas por Claude Haiku.

---

## Feature 1 — Auto-documentación (Phase 3)

### Flujo de usuario

1. Usuario abre Doc Maker con un doc activo
2. Click en "▶ Auto-doc" en la toolbar
3. Mientras navega por cualquier página, cada click genera un StepBlock automáticamente:
   - Screenshot con un callout numerado en la posición del click
   - Descripción pre-generada: "Clicked '{elementText}' on {domain}"
4. Click en "⏹ Stop" → limpia listeners, el doc queda con todos los steps

### Arquitectura

```
DocsSidePanel → background (LOMU_AUTODOC_START)
                    ↓ inyecta autoDocHelper.js en tab activa
                content script escucha clicks
                    ↓ click detectado → LOMU_AUTODOC_CLICK al background
                background → captureVisibleTab()
                    ↓ dibuja callout numerado con OffscreenCanvas
                background → chrome.storage.session.set({ lomu_autodoc_event })
                    ↓
DocsSidePanel escucha onChanged → inserta StepBlock con imagen + descripción
```

Mismo patrón de comunicación que ya usa el Screenshot widget (`chrome.storage.session` + `onChanged`).

### Datos que reporta el content script por click

```js
{
  stepNum: 3,
  x: 412,           // posición en la página (pageX)
  y: 890,           // posición en la página (pageY)
  viewX: 412,       // posición en el viewport (clientX) — para el callout
  viewY: 234,       // posición en el viewport (clientY)
  elementText: 'Submit',
  tagName: 'button',
  href: null,
  url: 'https://...',
  domain: 'github.com',
}
```

### Callout en el screenshot

Background dibuja con OffscreenCanvas (ya usado en `LOMU_FULL_PAGE`):
- Captura `captureVisibleTab` → imagen del viewport
- Dibuja círculo relleno de color primario (#6366f1) en `(viewX * dpr, viewY * dpr)`
- Escribe el número del step en blanco dentro del círculo
- Exporta como PNG → pasa a `DocsSidePanel`

### Auto-stop y cleanup

- Cuando el usuario cierra el side panel → `chrome.runtime.onSuspend` / el panel envía `LOMU_AUTODOC_STOP`
- Background elimina el content script con `chrome.scripting.executeScript` que llama `stopAutoDoc()`
- Estado de "grabando" en `chrome.storage.session` → si el service worker se reinicia, el panel puede detectar que había una sesión activa y limpiarla

### Archivos

| Archivo | Cambio |
|---------|--------|
| `src/content/autoDocHelper.js` | Nuevo — escucha clicks, filtra eventos internos, reporta a background |
| `src/background/index.js` | Handlers: `LOMU_AUTODOC_START`, `LOMU_AUTODOC_STOP`, `LOMU_AUTODOC_CLICK` |
| `src/widgets/docs/DocsSidePanel.jsx` | Botón ▶/⏹, listener en `chrome.storage.session`, inserción de StepBlock |

No se necesitan nuevos permisos en `manifest.json` — `scripting` y `activeTab` ya existen.

### UI en DocsSidePanel

Nuevo botón en la toolbar junto a ScanLine y Camera:

```
[▶ Auto-doc]  →  mientras graba:  [● 3 steps · ⏹ Stop]
```

- El contador de steps se actualiza en tiempo real
- El botón es rojo mientras graba para dejar claro que está activo
- Si el usuario cambia de tab mientras graba, el content script sigue activo en la tab original

---

## Feature 2 — AI Step Descriptions (Pro)

### Flujo de usuario

1. Usuario tiene Anthropic API key configurada en Settings → AI
2. Al insertar cualquier StepBlock con imagen (manual, auto-doc, o capture & annotate):
   - Aparece un spinner en el campo de descripción
   - Claude Haiku analiza el screenshot y genera una descripción en ~1s
   - La descripción reemplaza "Add description here"
3. El usuario puede editar la descripción generada

### Arquitectura

```
DocsSidePanel detecta inserción de StepBlock con imagen
    ↓ llama background: LOMU_AI_DESCRIBE { dataURL, stepNum }
background → fetch Anthropic API con imagen en base64
    ↓ respuesta: descripción en texto
DocsSidePanel → actualiza el contenido del StepBlock
```

### Prompt a Claude

```
You are a documentation assistant. Describe what action is being performed 
in this screenshot in one short sentence (max 12 words). Focus on the UI 
element and the action. Be specific and start with a verb.
Good example: "Click Submit in the checkout form to complete the order."
Bad example: "The user is clicking on a button."
```

Modelo: `claude-haiku-4-5-20251001` — rápido (~800ms) y barato para descripciones cortas.

### Configuración API key

Nueva sección "AI" en `SettingsPanel.jsx`:
- Input tipo `password` para la Anthropic API key
- Se guarda en `chrome.storage.sync` → clave `anthropic_api_key`
- Texto de ayuda: "Get your key at console.anthropic.com — stays in your browser"
- Pro gate: la sección AI solo aparece si `isPro`

### Activación automática vs manual

Por defecto: **automática** al insertar StepBlock con imagen.
Si el usuario no quiere que se active sola, puede desactivarlo con un toggle en la sección AI de Settings.

### Fallback

Si la llamada falla (rate limit, key inválida, sin conexión):
- No muestra error visible — simplemente deja el placeholder "Add description here"
- Error en console para debugging

### Archivos

| Archivo | Cambio |
|---------|--------|
| `src/background/index.js` | Handler `LOMU_AI_DESCRIBE` — llama Anthropic API con imagen |
| `src/widgets/docs/DocsSidePanel.jsx` | Detectar inserción de StepBlock → trigger AI → actualizar contenido |
| `src/settings/SettingsPanel.jsx` | Sección "AI" con API key input + toggle auto-describe |

---

## Orden de implementación

1. **`autoDocHelper.js`** — content script, sin dependencias
2. **Background handlers** — `LOMU_AUTODOC_*` con OffscreenCanvas callout
3. **DocsSidePanel — auto-doc UI** — botón, listener, inserción de StepBlock
4. **Settings — sección AI** — API key input
5. **Background `LOMU_AI_DESCRIBE`** — llamada a Anthropic
6. **DocsSidePanel — trigger AI** — detectar inserción y actualizar descripción

---

## Resultado final

Con ambas features implementadas, el flujo completo es:

```
Click ▶ Auto-doc
    → Navega por la página normalmente
    → Cada click → step capturado con callout + descripción de Claude
Click ⏹ Stop
    → Doc listo para compartir
```

Scribe cobra $23/mes por exactamente esto.
LomuTab lo hace gratis, sin cuenta, con share link abierto.
