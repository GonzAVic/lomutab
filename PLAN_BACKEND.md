# Plan — Backend LomuTab

Pasar de "extensión sin servidor" a una plataforma con backend progresivo.
Cada fase es independiente y entregable — no necesitas completar la anterior para empezar la siguiente.

---

## Fase 0 — Seguridad antes de exponer la API key (1 día)

Obligatorio antes de cualquier otra fase. Sin esto, cualquier bug puede generar una factura inesperada.

### Tareas

- [ ] **Anthropic Console → Billing → Hard limit**: $30/mes al inicio. Subir conforme crece la base de usuarios.
- [ ] **Email alert al 80%** del límite mensual.
- [ ] **Supabase table `ai_usage`** para rate limiting:

```sql
create table ai_usage (
  license_key_hash text not null,
  year_month        text not null,  -- '2026-05'
  calls_count       integer not null default 0,
  updated_at        timestamptz default now(),
  primary key (license_key_hash, year_month)
);
```

- [ ] **Row Level Security** en la tabla: solo el service role puede escribir (Edge Function usa service role key, nunca la anon key).
- [ ] Actualizar Privacy Policy: "Las imágenes procesadas por AI se envían a Anthropic y no se almacenan en nuestros servidores."

### Resultado

Exposición máxima ante cualquier abuso o bug: $30/mes.

---

## Fase 1 — AI sin API key del usuario (3-4 días)

El mayor unlock de producto. Elimina la fricción de "consigue tu propia key de Anthropic".

### Flujo

```
DocsSidePanel → LOMU_AI_DESCRIBE → background → Supabase Edge Function
                                                        ↓
                                          valida license key (Lemon Squeezy)
                                                        ↓
                                          verifica rate limit (ai_usage)
                                                        ↓
                                          llama Anthropic con tu key
                                                        ↓
                                          incrementa counter
                                                        ↓
                                               descripción en texto
```

### Archivos

| Archivo | Cambio |
|---------|--------|
| `supabase/functions/ai-describe/index.ts` | Nuevo — Edge Function |
| `src/background/index.js` | Handler `LOMU_AI_DESCRIBE` apunta a Edge Function |
| `src/settings/SettingsPanel.jsx` | Eliminar sección "AI" con input de API key |
| `src/widgets/docs/DocsSidePanel.jsx` | Trigger AI en inserción de StepBlock (auto) |

### Edge Function — lógica principal

```typescript
// supabase/functions/ai-describe/index.ts
import Anthropic from 'npm:@anthropic-ai/sdk'

const RATE_LIMIT = 500  // llamadas por mes por usuario Pro
const MONTHLY_MODEL = 'claude-haiku-4-5-20251001'

Deno.serve(async (req) => {
  const { imageBase64, licenseKey } = await req.json()

  // 1. Validar license key con Lemon Squeezy
  const valid = await validateLicense(licenseKey)
  if (!valid) return Response.json({ ok: false, error: 'invalid_license' }, { status: 403 })

  // 2. Verificar rate limit
  const keyHash = await sha256(licenseKey)
  const month = new Date().toISOString().slice(0, 7)
  const { data: usage } = await supabase
    .from('ai_usage')
    .select('calls_count')
    .eq('license_key_hash', keyHash)
    .eq('year_month', month)
    .single()

  if ((usage?.calls_count ?? 0) >= RATE_LIMIT) {
    return Response.json({ ok: false, error: 'rate_limit' }, { status: 429 })
  }

  // 3. Llamar Anthropic
  const client = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') })
  const response = await client.messages.create({
    model: MONTHLY_MODEL,
    max_tokens: 60,
    messages: [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/webp', data: imageBase64 } },
        { type: 'text', text: 'Describe the action in this screenshot in one short sentence (max 12 words). Start with a verb. Be specific about the UI element.' }
      ]
    }]
  })

  const description = response.content[0].text.slice(0, 200)

  // 4. Incrementar counter
  await supabase.rpc('increment_ai_usage', { p_key_hash: keyHash, p_month: month })

  return Response.json({ ok: true, description })
})
```

### Función SQL para el counter (upsert atómico)

```sql
create or replace function increment_ai_usage(p_key_hash text, p_month text)
returns void language plpgsql as $$
begin
  insert into ai_usage (license_key_hash, year_month, calls_count)
  values (p_key_hash, p_month, 1)
  on conflict (license_key_hash, year_month)
  do update set calls_count = ai_usage.calls_count + 1, updated_at = now();
end;
$$;
```

### Handler en background

```javascript
if (message.type === 'LOMU_AI_DESCRIBE') {
  const { dataURL } = message
  chrome.storage.sync.get(['lomutab_license'], async ({ lomutab_license }) => {
    if (!lomutab_license) { sendResponse({ ok: false }); return }
    const imageBase64 = dataURL.split(',')[1]
    try {
      const res = await fetch('https://<project>.supabase.co/functions/v1/ai-describe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, licenseKey: lomutab_license }),
      })
      const data = await res.json()
      sendResponse(data)
    } catch {
      sendResponse({ ok: false })
    }
  })
  return true
}
```

### UI — trigger automático en StepBlock

Cuando se inserta un StepBlock con imagen (auto-doc o capture & annotate):
1. La descripción muestra un spinner o texto "Describing…"
2. Se llama `LOMU_AI_DESCRIBE` con el dataURL
3. La descripción se reemplaza con el resultado
4. Si falla → queda "Add description here" sin mostrar error

### Límites y precio

| Uso/mes | Costo real | Impacto en precio Pro |
|---------|-----------|----------------------|
| 100 calls | $0.20 | +$0.07 (3x margen) |
| 300 calls | $0.60 | +$0.20 |
| 500 calls (cap) | $1.00 | +$0.34 |

Recomendación: absorber el costo hasta 1,000 usuarios Pro. Subir precio $1/mes si superas esa cifra.

### Resultado

- AI Step Descriptions activo para todos los Pro sin configuración
- Eliminar sección AI de Settings (menos fricción)
- Cap de 500 descripciones/mes por usuario (suficiente para uso intensivo)

---

## Fase 2 — Storage sin límites (1 semana)

Eliminar el techo de 100KB de chrome.storage.sync para docs y notas.

### Problema actual

`chrome.storage.sync` tiene 100KB total y 8KB por ítem. Un doc mediano con screenshots ya lo revienta.

### Solución

Mover el contenido de docs a Supabase. La license key sigue siendo la identidad.

```sql
create table doc_contents (
  id            text primary key,          -- doc id existente
  license_hash  text not null,
  content_json  jsonb not null,
  updated_at    timestamptz default now()
);

create index on doc_contents (license_hash);
```

### Migración

1. Al abrir la extensión con Pro activo → migrar docs de chrome.storage.local a Supabase
2. Nuevos docs → guardar en Supabase directamente
3. chrome.storage.local como caché offline

### Resultado

- Docs sin límite de tamaño
- Persistencia real (cambio de máquina no pierde nada)
- Base para sync cross-device

---

## Fase 3 — Sync cross-device (3-4 días, depende de Fase 2)

Con Fase 2 implementada, sync multi-dispositivo es casi gratis.

### Lo que falta sobre Fase 2

- Polling cada vez que se abre el panel (o WebSocket si quieres real-time)
- Resolver conflictos por `updated_at` (last-write-wins es suficiente para docs personales)
- Mostrar indicador "Synced ✓" en el header del Doc Maker

### Resultado

El workspace del usuario lo sigue a cualquier máquina con Chrome y la extensión instalada.

---

## Fase 4 — Colaboración básica (2 semanas)

Abrir el mercado de equipos. El mayor salto de ARPU.

### Funcionalidades

- **Doc compartido en edición**: compartir un doc con un compañero que también tiene Pro
- **Comentarios**: comentarios en StepBlocks
- **Workspace de equipo**: un Plan de Equipo con N licencias bajo un billing

### Modelo de datos

```sql
create table doc_collaborators (
  doc_id        text not null,
  license_hash  text not null,
  role          text default 'editor', -- 'owner' | 'editor' | 'viewer'
  primary key (doc_id, license_hash)
);
```

### Precio sugerido

| Plan | Precio | Incluye |
|------|--------|---------|
| Free | $0 | 1 doc, sin AI |
| Pro | $6/mes | Docs ilimitados, AI 500/mes, sync |
| Team (5 seats) | $25/mes | Todo Pro + colaboración + admin |

### Resultado

ARPU Team ≈ 4× ARPU Pro. Con 100 equipos de 5 = 500 licencias.

---

## Orden de ataque recomendado

```
Fase 0 (1 día)    →  Fase 1 (3-4 días)  →  Fase 2 (1 semana)
    ↓                      ↓
Spending limits        AI sin API key         Storage sin límites
[BLOQUEANTE]           [Mayor ROI]

                                              →  Fase 3  →  Fase 4
                                              Cross-device  Equipos
```

Fase 0 + Fase 1 juntas son **menos de una semana** y transforman la propuesta de valor de Pro.
