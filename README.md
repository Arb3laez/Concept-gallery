# Concept Gallery — catálogo web

Sitio de catálogo de **Concept Gallery** (Montería, Colombia) construido con el contenido real del catálogo de producción: 32 imágenes, una colección y 6 piezas (4 conceptos y 2 básicas).

El contenido está **quemado** en un módulo de datos. Los precios viven en `src/data/pricing.js` y el cobro se hace con **Bold**.

## Cómo verlo

```powershell
npm run dev
```

Abre <http://127.0.0.1:5178>. Recarga automática al guardar.

```powershell
npm run build      # dist/ listo para desplegar
npm run preview    # build + http://127.0.0.1:5179
npm run tunnel     # expone el dev por un túnel de Cloudflare
```

El sitio es HTML + CSS + módulos ES: **no hay build de frontend**. Cualquier servidor estático con fallback a `index.html` sirve; `server.mjs` ya lo hace y añade el endpoint de pagos.

## Estructura

```
index.html              shell único (fuentes, meta, #app)
server.mjs              servidor estático + recarga + POST /api/bold/link
server/bold.js          cliente de la API de Links de pago de Bold
src/
  app.js                router, render e interacciones (incluye checkout)
  views.js              plantillas de cada página (HTML puro)
  styles.css            sistema visual completo
  data/catalog.js       ← contenido: fotos, piezas y colección
  data/pricing.js       ← precios ($170.000) y links de pago
public/catalog/         32 fotos + wordmark + flor (extraídas del DOCX)
catalogo/               manifiesto y scripts de extracción (procedencia)
scripts/                build, tests y utilidades
.env.example            llaves de Bold
BOLD.md                 guía de pagos
```

## Rutas

| Ruta | Página |
|---|---|
| `/` | Home: hero, manifiesto, colección y archivo |
| `/coleccion` | Colección: las 6 piezas (alias: `/catalogo`) |
| `/pieza/:slug` | Ficha con galería, selector de talla (S · M · XL), talla y ajuste y botón de compra |
| `/archivo` | Las 32 imágenes con filtros y visor |
| `/gracias` | Retorno después del pago |
| 404 | Página no encontrada |

## Editar contenido

Todo está en `src/data/catalog.js`:

- `PHOTOS` — referencia (`AMOR/01`), archivo y texto alternativo.
- `PIECES` — nombre, concepto, descripción (texto del concepto), detalles y fotos.
- `COLLECTION` — nombre, tagline y descripción de la colección.

Añadir una pieza es añadir un objeto a `PIECES` y su slug a `CAPSULES[].pieces`. El router, las tarjetas, el catálogo y la ficha se actualizan solos.

## Carrito

El carrito vive en el cliente (`src/cart.js`) y persiste en `localStorage`:

- Se agrega desde la ficha con talla obligatoria.
- Cada línea es pieza + talla; la misma combinación se fusiona.
- Límites: 5 unidades por línea (o las que haya en inventario, si son menos), 8 líneas distintas.
- El drawer muestra cantidades, subtotal y el total.
- Si una pieza no tiene precio, el checkout se bloquea con un aviso en vez de cobrar mal.
- Al finalizar, envía todas las líneas a `POST /api/bold/link` y redirige al checkout de Bold.
- Al volver a `/gracias` el carrito se vacía.

## Inventario

Las tallas sin unidades se tachan en la web y no se pueden comprar. Los datos salen del Excel de inventario (hoja «Inventario», columnas Referencia, S, M y L):

1. Actualiza las cantidades en el Excel (por defecto `data/inventario/Inventario Concept Gallery - con fotos.xlsx`, fuera de git).
2. Corre `npm run inventario` (o `npm run inventario -- "otra/ruta.xlsx"`). Regenera `src/data/stock.js` y muestra un resumen ✓/✗ por talla.
3. Haz commit de `src/data/stock.js` y publica.

- A la web llegan las unidades con tope de 5 (lo máximo por línea): con 12 unidades se publica 5. No se puede pedir más de lo que hay; con 1 a 3 unidades la ficha avisa «Última unidad» o «Quedan N».
- Una celda vacía cuenta como talla no disponible.
- Si todas las tallas de una pieza están agotadas, la ficha muestra «Agotado» y no tiene botón de compra.
- El servidor también rechaza tallas agotadas (`409 sold_out`) y cantidades mayores a las disponibles (`409 insufficient_stock`). El carrito avisa si tiene una línea agotada guardada y recorta las cantidades que superen el inventario.
- Una venta no descuenta stock sola: después de vender, actualiza el Excel y repite los pasos.

## Pagos

Dos vías, detalladas en [BOLD.md](BOLD.md):

1. **Link manual** — creas el link en el panel de Bold y lo pegas en `src/data/pricing.js`. Funciona sin backend ni llaves.
2. **API** — con `BOLD_API_KEY` en `.env` y un `priceCop`, el servidor crea un link nuevo por venta y redirige al checkout.

```js
// src/data/pricing.js
amor: { priceCop: 129000, boldLink: null },
```

Si `priceCop` y `boldLink` son `null`, la ficha muestra “Consultar disponibilidad” y nada falla.

## Lo que falta

- **Confirmación de pago (webhook).** `/gracias` es solo una redirección; para dar por pagado un pedido hace falta el webhook de Bold.
- **Tallas e inventario.** Hoy cada compra es “1 unidad, sin talla”.
- **CMS.** El contenido se edita en código; el paso natural es un JSON o Shopify/Contentful.
- **Vídeo.** `404/VIDEO` existe solo como fotograma; falta el MP4 y su póster.
- **Resolución.** Las fotos tienen 1002 px de ancho (mín. 844). Alcanza para tarjetas y fichas, no para zoom ni para hero a 2x.

## Pruebas

```powershell
npm test
```

- `smoke.mjs` — renderiza todas las vistas y busca valores sin resolver.
- `check-assets.mjs` — verifica que cada `/catalog/...` exista y que los enlaces internos sean válidos.
- `dom-test.mjs` — ejecuta `app.js` sobre un DOM (linkedom) y comprueba rutas y `h1`.
- `bold-test.mjs` — levanta un Bold falso y valida unidad + flujo HTTP del checkout.

## Decisiones de diseño

- **Tipografía:** *Instrument Serif* para titulares, *Archivo* para interfaz y texto.
- **Paleta:** papel cálido, tinta, marrón de campaña, rojo de estampado y azul de Alma.
- **Animaciones contenidas:** revelados con `IntersectionObserver` y transiciones cortas; todo se desactiva con `prefers-reduced-motion`.
- **Accesibilidad:** un `h1` por página, skip link, foco visible, `alt` en las 32 fotos, visor con teclado (←/→/Esc).
