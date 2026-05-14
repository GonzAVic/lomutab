# Plan — Flujo de pago Pro

Conectar Lemon Squeezy con la extensión para que el usuario pueda comprar Pro,
activar su licencia y desbloquear features gateadas.

---

## Estado actual — qué ya está construido

La infraestructura de Pro está prácticamente completa en la extensión:

| Archivo | Qué hace |
|---------|----------|
| `src/shared/ProContext.jsx` | Valida licencia con Lemon Squeezy API, cachea en `chrome.storage.sync` 24h, expone `isPro`, `activate`, `deactivate` |
| `src/shared/ProGate.jsx` | Componente que gatéa UI detrás de Pro. Variantes `full` (reemplaza contenido) e `inline` (añade badge debajo) |
| `src/settings/SettingsPanel.jsx` | UI completa: card de Pro activo, CTA de upgrade, input de license key, botón deactivate |
| `src/shared/plans.js` | Config de precios y features. `lemonsqueezy` tiene los campos pero con valores `null` |

**Lo único que falta es configurar Lemon Squeezy y rellenar los IDs.**

---

## Flujo completo de usuario

```
1. Usuario ve feature Pro bloqueada en la extensión
        ↓
2. Click "Upgrade to Pro" → abre Lemon Squeezy checkout en nueva tab
        ↓
3. Usuario completa el pago (tarjeta / PayPal)
        ↓
4. Lemon Squeezy envía email con license key (ej: LOMU-XXXX-XXXX-XXXX)
        ↓
5. Usuario abre Settings en la extensión → pega la license key
        ↓
6. Extensión llama Lemon Squeezy API → valida la key → plan = 'pro'
        ↓
7. Features Pro se desbloquean inmediatamente
```

---

## Pasos pendientes

### Paso 1 — Lemon Squeezy setup (manual)

1. Ir a [app.lemonsqueezy.com](https://app.lemonsqueezy.com) → crear store "LomuTab"
2. Crear producto "LomuTab Pro" → activar **License keys**
3. Crear dos variantes:
   - **Monthly** → $4.99/mes (subscription)
   - **Yearly** → $39/año (subscription)
4. En cada variante → License keys → activar "Has license keys"
5. Copiar los **Variant IDs** de cada una
6. Copiar la **Store URL** (el checkout link de cada variante)

### Paso 2 — Rellenar `plans.js`

```js
lemonsqueezy: {
  monthlyVariantId: 123456,        // ← ID de la variante mensual
  yearlyVariantId:  789012,        // ← ID de la variante anual
  storeUrl: 'https://lomu.lemonsqueezy.com/checkout/buy/XXXX', // ← URL del plan mensual
},
```

### Paso 3 — Website: botones de checkout reales

La landing (`website/src/pages/index.astro`) ya tiene la sección de pricing.
Añadir los links reales de Lemon Squeezy a los botones "Get Pro".

Lemon Squeezy soporta **checkout overlay** (JS embed) o link directo:
- Link directo: `https://[store].lemonsqueezy.com/checkout/buy/[variantId]`
- Overlay: embed su script + `<a href="..." class="lemonsqueezy-button">`

Recomendado: **link directo** (sin JS extra, funciona en hosting estático).

### Paso 4 — Probar el flujo completo

- [ ] Comprar con tarjeta de prueba de Lemon Squeezy
- [ ] Recibir email con license key
- [ ] Pegar key en Settings → verificar que `isPro` cambia a `true`
- [ ] Verificar que features Pro se desbloquean
- [ ] Cancelar suscripción → esperar 24h (cache TTL) → verificar que vuelve a Free
- [ ] Probar `LOMU-DEV` en dev mode → confirma que ProContext lo reconoce

---

## Archivos a modificar

| Acción | Archivo | Qué cambiar |
|--------|---------|-------------|
| Modificar | `src/shared/plans.js` | Rellenar `monthlyVariantId`, `yearlyVariantId`, `storeUrl` |
| Modificar | `website/src/pages/index.astro` | Links reales de checkout en botones de pricing |
| Opcional | `src/shared/ProContext.jsx` | Activar endpoint `/activate` en vez de solo `/validate` |

---

## Lo que ya NO hace falta construir

- ~~UI de upgrade en la extensión~~ ✅ ya existe en `ProGate.jsx` y `SettingsPanel.jsx`
- ~~Validación con Lemon Squeezy~~ ✅ ya existe en `ProContext.jsx`
- ~~Cache de 24h para evitar llamadas constantes~~ ✅ ya existe
- ~~License key input en Settings~~ ✅ ya existe con `LicenseInput`
- ~~Deactivate license~~ ✅ ya existe
- ~~Dev shortcut `LOMU-DEV`~~ ✅ ya existe
- ~~Feature gating en widgets y panel tools~~ ✅ `ProGate` ya está en uso

---

## Validate vs Activate

`ProContext.jsx` actualmente llama `/v1/licenses/validate` (verifica que la key existe
y está activa). Esto es suficiente para el MVP.

La diferencia con `/v1/licenses/activate`:
- `activate` crea una instancia vinculada al dispositivo (cuenta hacia el límite de activaciones)
- `validate` solo verifica el estado sin crear instancia

**Para el MVP**: usar solo `validate` — más simple, sin preocuparse por límites de dispositivos.
**Futuro**: si se quiere limitar a N dispositivos, cambiar a `activate` + guardar `instance_id`.

---

## Webhook (opcional / futuro)

Para detectar cancelaciones o reembolsos **en tiempo real** (sin esperar las 24h de cache)
se puede añadir un Lemon Squeezy webhook:

```
Evento: subscription_cancelled / subscription_expired / order_refunded
  → Supabase Edge Function recibe el webhook
  → Marca la license key como inactiva en una tabla
  → Extensión consulta esa tabla en lugar de (o además de) la API de LS
```

No es necesario para el MVP — la revalidación cada 24h es suficiente para el lanzamiento.

---

## Resumen de lo que bloquea el lanzamiento

Solo dos cosas:

1. **Crear los productos en Lemon Squeezy** y obtener los variant IDs
2. **Rellenar `plans.js`** con esos IDs

Todo lo demás ya está construido.
