# LomuTab — Web Annotations

> Pin comments on any webpage, tied to a Doc. Viewers with the extension see the pins live on the real page. Viewers without it see a screenshot with the pins overlaid.

---

## Concepto

El autor está en cualquier página web, activa el modo anotación desde el side panel, hace click en cualquier elemento, escribe un comentario. Ese pin queda anclado a esa página como parte de un step del doc.

Quien recibe el doc compartido:
- **Con extensión instalada** → navega a la URL y ve los pins flotando sobre la UI real
- **Sin extensión** → ve un screenshot del step con los pins superpuestos (fallback universal)

---

## Estructura de datos de una anotación

```js
{
  id: 'ann_abc123',
  docId: 'd_xyz',
  stepIndex: 2,            // a qué step pertenece
  url: 'https://github.com/org/repo/settings/hooks/new',
  x: 0.52,                 // posición como fracción del viewport (0-1)
  y: 0.38,
  anchorText: 'Payload URL', // texto del elemento más cercano (fallback resiliente)
  anchorTag: 'input',
  comment: 'Paste your backend URL here. Must be HTTPS.',
  author: 'Victor',
  createdAt: 1716800000000,
  screenshot: 'data:image/webp;base64,...' // captura del área anotada (fallback)
}
```

**Por qué x/y como fracción + anchorText:**
- Fracción del viewport sobrevive a cambios de zoom y tamaño de ventana
- anchorText es el fallback semántico si el layout cambia
- No CSS selectors — demasiado frágiles ante redeploys

---

## Flujo de creación

1. Usuario hace click en `📍` en el toolbar del side panel
2. El content script activa modo anotación en la pestaña activa:
   - Cursor cambia a crosshair
   - Overlay semitransparente con borde dashed
3. Usuario hace click en cualquier elemento de la página
4. Popup de comentario aparece anclado al click
5. Usuario escribe y confirma
6. Se captura:
   - Coordenadas (x, y) como fracción del viewport
   - Texto del elemento clickeado (anchorText)
   - Screenshot del área (±150px alrededor del click) para el fallback
7. La anotación se guarda en `chrome.storage.local` bajo el docId
8. En el side panel, el step activo muestra badge `📍 N annotations`
9. El screenshot del step se regenera con los pins superpuestos

---

## Flujo de visualización

### Con extensión (live)
1. Viewer abre el doc compartido
2. Hace click en un step que tiene anotaciones → botón "View on page"
3. Se abre la URL del step en una nueva pestaña
4. El content script inyecta los pins en las posiciones guardadas
5. Hover sobre un pin → bubble con comentario + autor

### Sin extensión (fallback)
1. El doc compartido muestra el screenshot del step normalmente
2. Los pins están superpuestos sobre el screenshot como imágenes
3. Hover/tap sobre un pin → tooltip con el comentario
4. CTA: "Install LomuTab to see annotations on the live page"

---

## Componentes a crear / modificar

### Nuevos
- `src/content/annotationMode.js` — content script que maneja el modo anotación, overlay, click handler, popup, inyección de pins en la página
- `src/widgets/docs/useAnnotations.js` — store para leer/escribir anotaciones en `chrome.storage.local`
- `src/widgets/docs/AnnotationPin.jsx` — componente del pin para el screenshot del side panel (con bubble on hover)

### Modificados
- `src/widgets/docs/DocsSidePanel.jsx`
  - Botón `📍` en el toolbar que activa modo anotación
  - Badge `📍 N` en los steps que tienen anotaciones
  - Screenshot del step con pins superpuestos
  - Mensaje al content script para activar/desactivar modo
- `src/background/index.js`
  - Handler para `LOMU_ANNOTATION_START` / `LOMU_ANNOTATION_SAVE`
- `website/src/components/ShareApp.jsx`
  - `DocView` renderiza los screenshots de steps con pins
  - Botón "View on page" si el viewer tiene la extensión
  - CTA de instalación si no la tiene

---

## Storage

```js
// chrome.storage.local
{
  [`annotations_${docId}`]: [
    { id, stepIndex, url, x, y, anchorText, anchorTag, comment, author, createdAt, screenshot }
  ]
}
```

Las anotaciones viajan con el doc al hacer Share — se incluyen en el payload de Supabase junto con el HTML del doc.

---

## Problemas conocidos / decisiones pendientes

| Problema | Decisión tentativa |
|---|---|
| ¿Qué pasa si la página cambió y el pin aparece en el sitio incorrecto? | Mostrar aviso "This annotation may be outdated" si anchorText no se encuentra en el DOM |
| ¿Cómo se activa el content script en páginas que no son chrome:// ni extensiones? | `activeTab` permission ya está en el manifest |
| ¿Las anotaciones se guardan en el doc compartido (Supabase) o solo localmente? | Incluirlas en el hash del doc al compartir — viajan con el contenido |
| ¿Quién puede anotar — solo el autor o cualquier viewer? | MVP: solo el autor. V2: viewers con permiso (colaboración) |
| ¿Límite de anotaciones por doc? | Free: 10 por doc. Pro: ilimitado |

---

## MVP mínimo viable

1. Activar modo anotación desde toolbar → content script overlay
2. Click en elemento → popup de texto → guardar anotación local
3. Step con anotaciones muestra badge y screenshot con pins (solo hover en side panel)
4. Al compartir → anotaciones incluidas en el payload
5. Share page → screenshots con pins superpuestos (no requiere extensión)

El "View on page" (live pins) es V2 — el MVP es completamente funcional sin él.

---

## Referencia visual

Prototipo interactivo en: `annotation-mockup.html` (raíz del proyecto)
