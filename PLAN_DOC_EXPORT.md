# Doc Maker — Export & Share UI/UX Plan

---

## Export

**2. Export view en nueva tab**
- [x] Estado: implementado
- El dropdown de export fue reemplazado por un botón "Export ↗" que abre una página self-contained en nueva tab. La página tiene un toolbar fijo con: ↓ Markdown, ↓ HTML, Print/PDF (via window.print). El bar se oculta en @media print.

---

## Share

**5. Sin indicador de cambios sin publicar**
- [ ] Estado: pendiente
- Problema: si el doc tiene cambios desde el último share/update, no hay señal visual. El botón "Publish" siempre aparece igual — el usuario no sabe si el link está desactualizado.
- Propuesta: trackear un `isDirty` que se activa cuando el editor cambia después del último share/update. Mostrar un dot naranja o texto "· unsaved" junto al botón "Publish".
- Prioridad: media

---

**6. Layout shift al pasar de "Share" a estado shared**
- [ ] Estado: pendiente
- Problema: al hacer share por primera vez, el footer cambia de 1 elemento a varios, causando un salto de layout visible.
- Propuesta: reservar altura fija para la zona de share o usar una transición suave con `transition-all`.
- Prioridad: baja

---

**8. shareStatus feedback efímero**
- [ ] Estado: pendiente
- Problema: el toast "✓ Link copied!" dura 6 segundos y desaparece. Si el usuario no lo ve, no sabe si el share funcionó.
- Propuesta: complementar con un timestamp discreto "Last published: hace 2 min" debajo del botón Publish.
- Prioridad: baja

---

## Resumen de estado

| # | Título | Prioridad | Estado |
|---|--------|-----------|--------|
| 2 | Export view en nueva tab | Media | ✅ Hecho |
| 5 | Indicador cambios sin publicar | Media | Pendiente |
| 6 | Layout shift en share | Baja | Pendiente |
| 8 | Feedback efímero de share | Baja | Pendiente |
