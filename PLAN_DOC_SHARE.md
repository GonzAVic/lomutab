# Plan — Doc Share con Supabase

Implementar share de documentos con backend real. Reemplaza el enfoque actual de
codificar el doc en el hash de la URL (`#doc=<base64>`), que se rompe con imágenes.

---

## Arquitectura

```
Extension (Chrome)
  └── DocsSidePanel.jsx
        ├── Sube imágenes  → Supabase Storage (bucket: doc-images)
        ├── Guarda doc     → Supabase DB (tabla: shared_docs)
        └── Guarda localmente { share_id, delete_token } → chrome.storage.local

Website (Hostinger / Astro)
  └── share.astro → ShareApp.jsx
        ├── Detecta ?s=abc123 en la URL
        └── Fetch doc → Supabase DB + imágenes desde Storage
```

---

## URL structure

| Tipo | URL | Origen |
|------|-----|--------|
| Doc con backend (nuevo) | `lomutab.com/share?s=abc123` | Supabase DB |
| Doc sin backend (legacy) | `lomutab.com/share#doc=<base64>` | URL hash |
| Nota, palette, etc. | `lomutab.com/share#n=<base64>` | URL hash (sin cambios) |

El param `?s=` indica que el contenido viene de Supabase.
El hash sigue funcionando para compatibilidad con shares existentes.

---

## Supabase setup

### Tabla `shared_docs`

```sql
create table shared_docs (
  id           text        primary key,        -- nanoid(10): va en la URL ?s=
  delete_token text        not null,           -- uuid v4: nunca se devuelve en SELECT público
  name         text        not null default '', -- título del doc
  html         text        not null,           -- HTML del doc (imágenes como URLs de Storage)
  size_bytes   integer     not null default 0, -- peso total para monitoring
  created_at   timestamptz not null default now(),
  expires_at   timestamptz                     -- null = no expira
);
```

### RLS policies

```sql
-- Lectura pública (nunca expone delete_token)
create policy "public read"
  on shared_docs for select
  using (true);

-- Cualquiera puede crear un share
create policy "public insert"
  on shared_docs for insert
  with check (true);

-- Solo con el token correcto se puede borrar
-- (la verificación real se hace en la Edge Function, no aquí)
create policy "no direct delete"
  on shared_docs for delete
  using (false);
```

> El delete y el insert con lógica sensible van por **Edge Function**,
> nunca directo desde el cliente.

### Storage bucket `doc-images`

```
Bucket: doc-images (público)
Path:   {share_id}/{image_hash}.jpg

Ejemplo:
  doc-images/abc123de4f/img_a1b2c3.jpg
  → https://<project>.supabase.co/storage/v1/object/public/doc-images/abc123de4f/img_a1b2c3.jpg
```

Política de Storage: lectura pública, escritura solo con service role key (via Edge Function).

### Edge Functions

Dos funciones, ambas usan la **service role key** (nunca expuesta al cliente):

**`POST /functions/v1/share-doc`**
```
Body: { name, html_with_base64_images }
Proceso:
  1. Generar share_id (nanoid 10 chars)
  2. Generar delete_token (uuid v4)
  3. Extraer imágenes base64 del HTML
  4. Subir cada imagen a Storage → obtener URL pública
  5. Reemplazar base64 por URLs en el HTML
  6. Insertar fila en shared_docs
  7. Devolver { share_id, delete_token }  ← delete_token solo aquí
```

**`DELETE /functions/v1/share-doc`**
```
Body: { share_id, delete_token }
Proceso:
  1. SELECT delete_token FROM shared_docs WHERE id = share_id
  2. Comparar con el delete_token recibido (timing-safe)
  3. Si coincide:
     - Borrar archivos de Storage en doc-images/{share_id}/
     - DELETE FROM shared_docs WHERE id = share_id
  4. Devolver { ok: true } o { error: 'unauthorized' }
```

---

## Cambios en la extensión

### Nuevo archivo: `src/widgets/docs/useDocShare.js`

Hook que maneja todo el ciclo share/delete:

```js
// Estado por doc guardado en chrome.storage.local:
// shares_store: { [doc_id]: { share_id, delete_token, shared_at, url } }

export function useDocShare(docId) {
  // shareDoc(name, html)  → sube a Supabase, guarda token localmente
  // deleteShare()         → llama Edge Function con token
  // shareInfo             → { share_id, url } si existe, null si no
}
```

### Modificar: `src/widgets/docs/DocsSidePanel.jsx`

Añadir en la barra de acciones del doc activo:

- **Botón "Share"** — si no tiene share activo: llama `shareDoc()`, muestra URL copiada
- **Botón "Shared ↗"** — si ya tiene share: muestra la URL + opción de borrar
- **Estado de loading** durante la subida (puede tardar si hay imágenes pesadas)
- **Opción "Unshare"** — llama `deleteShare()`, elimina el share

No se modifica `useDocsStore.js` — el share es un concern separado.

---

## Cambios en el website

### Modificar: `website/src/pages/share.astro`

Detectar `?s=` en la URL para pasar el tipo correcto al meta:

```astro
const s = Astro.url.searchParams.get('s')  // share_id de Supabase
// Si hay ?s= → es un doc de Supabase → usar meta 'doc'
```

### Modificar: `website/src/components/ShareApp.jsx`

Añadir detección del param `?s=`:

```js
// Al montar:
const s = new URLSearchParams(location.search).get('s')
if (s) {
  // Fetch desde Supabase: GET shared_docs?id=eq.{s}&select=name,html
  // Renderizar con DocView existente
} else {
  // Flujo actual de hash — sin cambios
}
```

La `DocView` ya existe y no necesita cambios — solo cambia de dónde viene el `data`.

### Añadir: `website/src/lib/supabase.js`

Cliente de Supabase para el website (solo anon key, solo lectura):

```js
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.PUBLIC_SUPABASE_URL,
  import.meta.env.PUBLIC_SUPABASE_ANON_KEY
)
```

---

## Variables de entorno

### Extensión (`src/`)
```
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon_key>          # solo para leer desde extensión si hace falta
VITE_SHARE_DOC_FUNCTION_URL=https://<project>.supabase.co/functions/v1/share-doc
```

### Website (`website/`)
```
PUBLIC_SUPABASE_URL=https://<project>.supabase.co
PUBLIC_SUPABASE_ANON_KEY=<anon_key>
```

La **service role key** nunca sale de las Edge Functions — no va en la extensión ni en el website.

---

## Archivos a crear / modificar

| Acción | Archivo |
|--------|---------|
| Crear | `src/widgets/docs/useDocShare.js` |
| Modificar | `src/widgets/docs/DocsSidePanel.jsx` |
| Crear | `website/src/lib/supabase.js` |
| Modificar | `website/src/components/ShareApp.jsx` |
| Modificar | `website/src/pages/share.astro` |
| Crear | `supabase/functions/share-doc/index.ts` |
| Crear | `supabase/migrations/001_shared_docs.sql` |

---

## Orden de implementación

1. **Supabase setup** — crear proyecto, tabla, bucket, RLS
2. **Edge Functions** — `share-doc` POST y DELETE
3. **`useDocShare.js`** — lógica de share en la extensión
4. **`DocsSidePanel.jsx`** — UI del botón Share
5. **`website/src/lib/supabase.js`** — cliente para el website
6. **`ShareApp.jsx`** — detectar `?s=` y fetch desde Supabase
7. **`share.astro`** — meta tags para docs de Supabase

---

## Lo que NO cambia

- El flujo de share de notas (`#n=<base64>`) — sigue igual
- El flujo de share de imágenes, paletas y bookmarks — sigue igual
- `useDocsStore.js` — storage local del doc no se toca
- `DocReadOnlyEditor.jsx` — el renderer read-only ya existe y sirve
- El hash `#doc=<base64>` sigue funcionando para shares ya existentes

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
| Data breach | Supabase GDPR-compliant; service role key nunca expuesta al cliente |
| IP logging | Declarar en privacy policy que se registra temporalmente |

El **expires_at automático a 90 días** es el más importante — evita crecimiento
sin control del storage y reduce responsabilidad legal por retención indefinida.

### Cambios necesarios en Privacy Policy

Añadir antes de lanzar:

```
- Shared documents are stored on our servers (Supabase / AWS us-east-1)
- Stored for 90 days unless renewed or deleted by the owner
- We do not access shared content except for technical operations
- IP address of the creator is logged temporarily by our infrastructure
- To delete a shared document at any time, use "Unshare" in the extension
- Supabase Privacy Policy: https://supabase.com/privacy
```

### Tú te conviertes en data controller (GDPR)

Supabase es GDPR-compliant en su infraestructura, pero tú eres el data controller.
Obligaciones mínimas: declarar qué guardas, dónde, por cuánto tiempo, y cómo se borra.
El mecanismo de delete_token ya cubre el derecho de supresión.

---

## Consideraciones

**Tamaño máximo de doc:**
- Supabase Storage: sin límite práctico por archivo
- Columna `html` en PostgreSQL: sin límite práctico (tipo `text`)
- Mostrar aviso en la UI si el doc supera 10 MB (muchas imágenes)

**Expiración:**
- `expires_at` en la tabla permite auto-borrar docs viejos
- Por ahora dejar `null` (no expira) — añadir lógica después si hace falta

**Imágenes duplicadas:**
- Si el mismo doc se comparte dos veces, se suben las imágenes dos veces
- Optimización futura: hash del contenido como nombre de archivo para deduplicar
- Para el MVP no es necesario

**Rate limiting:**
- Supabase Edge Functions tienen rate limiting nativo
- Para el MVP el free tier (500k invocaciones/mes) es más que suficiente
