# Plan — Doc Share con Supabase

Compartir documentos con backend real. Reemplaza el enfoque de codificar el doc
en el hash de la URL (`#doc=<base64>`), que se rompe con documentos con imágenes.

---

## Enfoque elegido: UUID mapper

En lugar de extraer y subir imágenes por separado, se guarda el hash base64 completo
en Supabase y se mapea a un ID corto. Simple, rápido de lanzar, sin Storage bucket.

**Escalabilidad:** si el storage de la DB crece (docs con muchas imágenes), se migra
a extraer imágenes → Supabase Storage. La URL pública no cambia — solo cambia lo que
hay detrás del ID en Supabase.

---

## Arquitectura

```
Extension (Chrome)
  └── DocsSidePanel.jsx
        └── useDocShare.js
              ├── Sube { id, hash, delete_token } → Supabase DB
              └── Guarda { share_id, delete_token, url } → chrome.storage.local

Website (Hostinger / Astro)
  └── share.astro → ShareApp.jsx
        ├── Detecta ?s=<id> en la URL
        ├── Fetch hash → Supabase DB
        └── Renderiza con DocView (lógica existente, sin cambios)
```

---

## URL structure

| Tipo | URL | Origen |
|------|-----|--------|
| Doc con backend (nuevo) | `lomutab.com/share?s=abc123&k=doc` | Supabase DB |
| Doc sin backend (legacy) | `lomutab.com/share#doc=<base64>` | URL hash |
| Nota, palette, etc. | `lomutab.com/share#n=<base64>` | URL hash (sin cambios) |

El param `?s=` indica que el contenido viene de Supabase.
El hash sigue funcionando para compatibilidad con shares existentes.

---

## Supabase setup

### Tabla `shared_docs`

```sql
create table shared_docs (
  id           text        primary key,         -- nanoid(10): va en la URL ?s=
  hash         text        not null,            -- contenido base64 completo
  delete_token text,                            -- uuid v4: nunca se devuelve en SELECT
  created_at   timestamptz not null default now(),
  updated_at   timestamptz,
  expires_at   timestamptz not null default (now() + interval '90 days')
);

-- Lectura pública (nunca expone delete_token — seleccionar solo columnas necesarias)
create policy "public read"
  on shared_docs for select
  using (true);

-- Inserción pública
create policy "public insert"
  on shared_docs for insert
  with check (true);

alter table shared_docs enable row level security;
```

### RPC functions (delete y update seguros)

Delete y update se hacen via RPC, nunca directo desde el cliente.
Las funciones son `security definer` — verifican el token internamente
sin exponerlo nunca en una query pública.

```sql
-- Solo borra si id + delete_token coinciden
create or replace function delete_shared_doc(p_id text, p_token text)
returns void language plpgsql security definer as $$
begin
  delete from shared_docs where id = p_id and delete_token = p_token;
end;
$$;

-- Solo actualiza si id + delete_token coinciden
create or replace function update_shared_doc(p_id text, p_token text, p_hash text)
returns void language plpgsql security definer as $$
begin
  update shared_docs
  set hash = p_hash, updated_at = now()
  where id = p_id and delete_token = p_token;
end;
$$;
```

---

## Ownership — cómo sabe el usuario que es el autor

Al crear un share se guarda en `chrome.storage.local`:

```js
// Clave: doc_shares
{
  [docId]: {
    share_id:     'Qi03WWDDn9',
    delete_token: 'uuid-v4-secreto',
    url:          'https://lomutab.com/share?s=Qi03WWDDn9&k=doc&t=...',
    shared_at:    1716000000000,
  }
}
```

La extensión consulta esto al abrir un doc. Si existe una entrada → el usuario es el autor.
Si no existe (otro dispositivo, reinstalación) → no puede borrar ni actualizar.

### UI según estado del doc

```
Sin share   →  [Share]              crea nuevo share, copia URL

Con share   →  [↗ Shared]           abre el share link en nueva pestaña
               [Update]             sobreescribe el hash en Supabase (misma URL)
               [Unshare]            borra de Supabase + borra de chrome.storage.local
```

El "Update" mantiene la misma URL — quien tenga el link siempre ve la versión más reciente.

---

## Archivos

| Estado | Archivo |
|--------|---------|
| ✅ Creado | `src/widgets/docs/useDocShare.js` |
| ✅ Modificado | `src/widgets/docs/DocsSidePanel.jsx` |
| ✅ Creado | `website/src/lib/supabase.js` |
| ✅ Modificado | `website/src/components/ShareApp.jsx` |
| ⬜ Pendiente | UI de ownership en `DocsSidePanel.jsx` (Share / Update / Unshare) |
| ⬜ Pendiente | `delete_token` en `useDocShare.js` (uploadDocShare + deleteDocShare + updateDocShare) |
| ⬜ Pendiente | SQL: `alter table` para añadir `delete_token` + `updated_at` + RPC functions |

---

## Orden de implementación

1. ✅ Supabase — tabla `shared_docs` (id, hash, created_at, expires_at)
2. ✅ `useDocShare.js` — uploadDocShare básico
3. ✅ `DocsSidePanel.jsx` — botón Share async con feedback
4. ✅ `ShareApp.jsx` — detectar `?s=` y fetch desde Supabase
5. ✅ `.env` — variables de entorno en extensión y website
6. ⬜ SQL — añadir `delete_token`, `updated_at`, RPC functions
7. ⬜ `useDocShare.js` — añadir delete_token al insert + deleteDocShare + updateDocShare
8. ⬜ `DocsSidePanel.jsx` — UI de ownership (Update / Unshare)

---

## Privacidad y riesgos

### Cambio de modelo

Antes: el contenido solo existía en la URL. Nadie lo guardaba en ningún servidor.
Si perdías la URL, desaparecía. El developer nunca podía ver el contenido de nadie.

Ahora: el contenido vive en los servidores de Supabase (AWS). El developer tiene
acceso técnico a todo lo compartido. Las URLs siguen siendo públicas — eso no cambia.

### Riesgos y mitigaciones

| Riesgo | Mitigación |
|--------|-----------|
| Abuso de storage (spam) | Rate limit: max 10 shares/día por IP en la Edge Function |
| Contenido ilegal hosteado | Terms of Service con acceptable use + proceso de reporte |
| Retención indefinida | `expires_at` automático a 90 días (renovable al abrir el share) |
| Data breach | Supabase GDPR-compliant; delete_token nunca expuesto en SELECT público |
| IP logging | Declarar en privacy policy que se registra temporalmente |

### Cambios necesarios en Privacy Policy

```
- Shared documents are stored on our servers (Supabase / AWS us-east-1)
- Stored for 90 days unless renewed or deleted by the owner
- We do not access shared content except for technical operations
- IP address of the creator is logged temporarily by our infrastructure
- To delete a shared document at any time, use "Unshare" in the extension
- Supabase Privacy Policy: https://supabase.com/privacy
```

### GDPR

Supabase es GDPR-compliant en su infraestructura, pero el proyecto es el data controller.
Obligaciones mínimas: declarar qué se guarda, dónde, por cuánto tiempo, y cómo se borra.
El mecanismo de delete_token cubre el derecho de supresión.

---

## Consideraciones

**Tamaño de docs:**
Docs con muchas imágenes (base64) pueden pesar 5-15 MB en la columna `hash`.
Mostrar aviso en la UI si el doc supera 5 MB antes de compartir.
Migración futura: extraer imágenes → Supabase Storage, guardar solo HTML limpio en DB.

**Expiración:**
`expires_at` se establece a 90 días al crear. No hay lógica de renovación automática aún.
Añadir en el futuro: al abrir un share link, renovar `expires_at` si quedan menos de 7 días.

**Otro dispositivo / reinstalación:**
Si el usuario reinstala la extensión o usa otro dispositivo, pierde el `delete_token`
(no está en `chrome.storage.sync` — es intencional, el token es sensible).
El share sigue siendo accesible públicamente hasta que expire.

**Imágenes duplicadas:**
Si el mismo doc se comparte dos veces, se crean dos filas distintas en la DB.
Optimización futura: si el doc ya tiene un share activo, ofrecer "Update" en lugar de crear uno nuevo.
(Ya cubierto en la UI de ownership planeada.)
