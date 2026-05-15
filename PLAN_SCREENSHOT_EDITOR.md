# Screenshot Editor — UI/UX Improvement Plan

---

## Toolbar / Herramientas

**5. Sin herramienta de círculo/ellipse**
- [ ] Estado: pendiente
- Problema: el círculo es la herramienta de anotación más usada junto a la flecha. Solo existe rect.
- Propuesta: añadir `circle` tool con `KonvaCircle` usando el mismo patrón de mouseDown/Move/Up que rect. Key shortcut: `O`.
- Prioridad: media

---

## Canvas / Drawing

**8. Crop sin presets de aspect ratio**
- [ ] Estado: pendiente
- Problema: no hay forma de hacer crop a 1:1, 16:9, 4:3 — el usuario tiene que ajustar manualmente.
- Propuesta: añadir botones de ratio en el overlay de crop (junto a las dimensiones en px).
- Prioridad: baja

---

## Export / Acciones

**15. "Share" es primary, "Copy PNG" es outline — prioridades invertidas**
- [ ] Estado: pendiente
- Problema: el uso real es Copy PNG > Save > Share. Share siendo el CTA principal (bg-primary) no refleja el flujo más frecuente.
- Propuesta: hacer Copy PNG el botón primary, Save y Share como outline.
- Prioridad: baja — cambio de una línea de CSS

---

## Flujo Doc Maker (contexto específico)

**17. El editor overlay cubre todo el panel sin contexto del doc**
- [ ] Estado: pendiente
- Problema: mientras anotas la imagen no puedes ver el documento. Si olvidas qué step estás documentando, no hay referencia visual.
- Propuesta: mostrar el nombre del doc y el número de step actual en el header del overlay.
- Prioridad: baja — cosmético, el flujo funciona

---

## Resumen de estado

| # | Título | Prioridad | Estado |
|---|--------|-----------|--------|
| 5 | Circle/ellipse tool | Media | Pendiente |
| 8 | Crop aspect ratio presets | Baja | Pendiente |
| 15 | Jerarquía botones export | Baja | Pendiente |
| 17 | Editor overlay sin contexto | Baja | Pendiente |
