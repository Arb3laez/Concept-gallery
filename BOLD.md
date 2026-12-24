# Pagos con Bold

El sitio cobra de dos formas distintas. La primera no necesita backend ni llaves; la segunda sí.

## Vía A — Links de pago manuales (disponible hoy)

1. Entra a [bold.co](https://bold.co) → **Links de pago** → crear uno con monto fijo.
2. Copia la URL que te da Bold.
3. Pégala en `src/data/pricing.js`:

```js
export const PRICING = {
  amor: { priceCop: 129000, boldLink: 'https://checkout.bold.co/...' },
  // ...
};
```

El botón de la ficha pasa a ser **“Comprar — $129.000”** y abre el checkout de Bold en una pestaña nueva. Sin servidor, sin llaves, sin riesgo de exponer nada.

`priceCop` es opcional aquí: si lo dejas en `null`, el botón dice “Comprar” a secas.

## Vía B — Links dinámicos por API

Requiere llaves y precios en el código, y **un servidor** (el de `server.mjs` o una función serverless equivalente).

### 1. Llaves

En bold.co → **Integraciones → Llaves de integración → Botón de pagos → Activar llaves**. Verás dos pares (producción y pruebas):

- **Llave de identidad** (`BOLD_API_KEY`): identifica el comercio. Va solo en el servidor.
- **Llave secreta**: no la usamos en esta integración (hace falta para el hash del Botón de pagos clásico). No la pongas en el frontend ni en el repo.

### 2. Configuración

```powershell
Copy-Item .env.example .env
```

```ini
BOLD_API_KEY=llave_de_pruebas
BASE_URL=https://tu-dominio.com
```

`BASE_URL` debe ser **https** para que Bold acepte `callback_url` e `image_url`. En `http://127.0.0.1` esos dos campos se omiten automáticamente.

### 3. Precios

```js
amor: { priceCop: 129000, boldLink: null },
```

Con `priceCop` definido, la ficha muestra el precio y el botón hace `POST /api/bold/link`. El servidor recalcula el monto desde `pricing.js` — el cliente **no** puede enviar el precio.

### 4. Flujo

```
Carrito  →  Finalizar compra  →  /checkout (contacto, entrega, envío, método de pago)
         →  POST /api/bold/link {items, customer, shipping, payment}
         →  servidor: vuelve a validar los datos (src/data/checkout.js),
            recalcula precios + envío, genera la referencia
         →  POST https://integrations.api.bold.co/online/link/v1
            (payment_methods = solo el método elegido)
         →  Bold devuelve la URL de pago → el navegador va a Bold
         →  al terminar, Bold redirige a /gracias
```

- Los datos de la tarjeta **nunca** pasan por el sitio: se escriben en Bold.
- El pedido (referencia, ítems, total, envío, pago y datos de entrega) se guarda
  en `data/orders.jsonl`, que está fuera de git. Trátalo como información
  personal de clientes: no lo compartas ni lo subas a ningún lado.
- Costo del envío: `SHIPPING_OPTIONS` en `src/data/checkout.js`. Con
  `priceCop: null` se muestra «Por coordinar» y no se suma; con un valor en
  pesos, se cobra en Bold junto con las piezas.

### 5. Probar sin plata real

Usa las llaves de **pruebas** y estos datos en el checkout (verás la etiqueta “Modo de pruebas”):

| Método | Dato | Resultado |
|---|---|---|
| Tarjeta VISA | `4111111111111111` | aprobado |
| Tarjeta MasterCard | `5100010000000015` | aprobado |
| Tarjeta | `4970110000000062` | rechazado |
| Tarjeta | `5204730000008404` | fallido |
| PSE | “BANCO QUE APRUEBA” / “BANCO QUE RECHAZA” | aprobado / rechazado |

En pruebas no se envían correos ni webhooks automáticos: se simulan desde el comprobante con **“Probar el webhook”**.

## Tallas

El run por defecto es **S · M · XL** (`SIZE_RUN` en `src/data/catalog.js`). Se puede cambiar por prenda:

```js
// src/data/catalog.js → PIECES
{ slug: 'amor', /* ... */ sizes: ['S', 'M', 'L', 'XL'] },
```

Una talla agotada se marca sin tocar la interfaz:

```js
{ slug: 'amor', soldOut: ['M'] },
```

El servidor valida la talla contra ese run: si falta devuelve `size_required` y si no existe, `size_invalid`. La talla viaja a Bold en la descripción del pedido (`Amor — Talla M — Concept Gallery`).

## Carrito y checkout

El checkout del carrito envía `{ items: [{ slug, size, qty }] }` (máximo 8 líneas, 5 unidades por línea). El servidor recalcula cada precio, arma una sola orden con el total y registra el pedido en `data/orders.jsonl` antes de responder con la URL de Bold. La carpeta `data/` está en `.gitignore`: los pedidos no se versionan. La variable `ORDERS_FILE` cambia la ruta (las pruebas la apuntan a una carpeta temporal).

Los ítems se describen en el campo `description` (por ejemplo `Amor M x1 · Vida — Long Walks L x2`). Para conciliar pedidos con el webhook, usa la `reference` que devuelve el endpoint.

## Seguridad

- La llave de identidad se lee del entorno y **solo** se usa en `server/bold.js`. Nunca llega al navegador.
- `.env` está en `.gitignore`.
- El endpoint limita a 8 links por IP por minuto.
- El monto se recalcula siempre en el servidor a partir del slug.

## Lo que falta para vender en serio

1. **Confirmación real del pago.** El `callback_url` es solo una redirección: cualquiera puede escribir `/gracias`. Hace falta el **webhook** de Bold para marcar la venta como pagada. Siguiente paso natural: `POST /api/bold/webhook` que valide el payload y guarde el pedido.
2. **Tallas e inventario.** Hoy cada link vende “1 unidad, sin talla”. Antes de producción hay que añadir selector de talla y descontar stock.
3. **Hosting con backend.** En Netlify/Vercel estáticos el endpoint no existe. Opciones: usar la Vía A, desplegar `server.mjs` en un VPS, o mover el endpoint a una función serverless.
4. **URL estable.** Un túnel `trycloudflare.com` cambia en cada arranque y rompe `callback_url`; para probar pagos usa un dominio fijo (o un túnel con nombre).

## Pruebas

```powershell
npm test
```

`scripts/bold-test.mjs` levanta un Bold falso y verifica: forma del pedido, cabecera `Authorization`, endpoint, errores 500, respuesta sin URL, y el flujo HTTP completo (`200`, `409` sin precio, `404` pieza inexistente, `405` método incorrecto).
