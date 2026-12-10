# Auditoría web — colebuxton.com

**Fecha:** 2 de diciembre de 2026 · **Alcance:** home, ficha de producto (PDP), carrito, 404, robots/sitemap, cabeceras y seguridad.
**Método:** descarga real con cliente HTTP propio, parseo del HTML servido, medición de cada recurso (tamaño decodificado y comprimido), verificación de formato de imagen por *magic bytes* y sondeo de rutas. Nada de estimaciones de plantilla salvo donde se indica.

---

## 1. Resumen ejecutivo

Cole Buxton corre sobre **Shopify** (tema `BF26`, esqueleto *Horizon 2.0.3*) detrás de **Cloudflare**, con HTTP/3 y Brotli. La base es sólida: infraestructura gestionada, imágenes responsive bien construidas, SEO on-page correcto y accesibilidad mejor que la media del sector. El problema no es la plataforma, es **lo que la capa de apps y el tema han acumulado encima**.

**Los cinco hallazgos que más pesan:**

1. **La carga de imágenes está mal priorizada.** De 90 imágenes en la home, **80 no son `lazy`** y **73 llevan `fetchpriority="high"`**. Cuando todo es prioritario, nada lo es: el navegador descarga **1,63 MB de imágenes antes del primer scroll** en escritorio.
2. **CSS y DOM sobredimensionados.** 321 KB de CSS bloqueante (2 hojas) para un DOM de **5.268 nodos** en la home, con 51,7 KB de CSS *inline* repartidos en 90 bloques `<style>` y 126 KB de JS *inline*.
3. **Datos estructurados incompletos.** El PDP tiene `ProductGroup` + variantes + `BreadcrumbList` (bien), pero **no hay `aggregateRating`** pese a tener Okendo instalado, así que se pierden las estrellas en Google.
4. **La home no tiene `<h1>`.** El outline empieza en `h2`. Es el fallo on-page más claro y el más barato de corregir.
5. **Un soft-404 real:** `/.env` responde **200 sirviendo la home** (1,25 MB). No filtra secretos, pero sí desperdicia rastreo y crea contenido duplicado.

**Presupuesto de transferencia medido** (escritorio 1440 px): **≈2,3 MB**, de los cuales **2,01 MB son imágenes**. En móvil (390 px): **≈1,8 MB**, con 1,45 MB de imágenes.

---

## 2. Ficha técnica

| Dato | Valor medido |
|---|---|
| Plataforma | Shopify (`powered-by: Shopify`), tema `BF26` / Horizon `2.0.3`, theme id `203511300473` |
| CDN / edge | Cloudflare (`cf-ray` BOG), HTTP/3 anunciado (`alt-svc: h3`), Brotli activo |
| Origen | GCP us-east1 (`x-dc`), `server-timing`: processing 595 ms · DB 319 ms · render 280 ms |
| TTFB | 670 ms (PDP) / 984 ms (home, primera petición) |
| HTML home | 1,22 MB sin comprimir → **91,4 KB** en Brotli (relación 13:1) |
| DOM home / PDP | 5.268 / 3.550 elementos |
| Complejidad Shopify | 5.930 (v1) · 593 (v2) — alto |
| Localización | `content-language: en-CO`, mercado servido a Colombia; sin `hreflang` |
| Redirecciones | `colebuxton.com` → `www` (301) y `http` → `https` (301), un solo salto ✔ |

---

## 3. Rendimiento

### 3.1 Presupuesto real medido

| Recurso | Escritorio 1440 px | Notas |
|---|---|---|
| Imágenes | **2.010 KB** (85 archivos distintos, WebP/AVIF) | 1.630 KB en carga *eager* |
| JS | 140 KB comprimido (**621 KB decodificados**) | 52 archivos, 94 etiquetas `<script>` |
| HTML | 91 KB | 1,22 MB decodificados |
| CSS | 45 KB comprimido (**321 KB decodificados**) | 2 hojas bloquean el render |
| Fuentes | 51 KB (2 × WOFF2) | `font-display: swap`, caché 1 año |
| **Total** | **≈2,3 MB** | Móvil 390 px: **≈1,8 MB** |

### 3.2 Lo que está bien

- **Imágenes bien construidas:** 90/90 con `width`/`height` (cero CLS por imágenes), 88/90 con `sizes`, `srcset` completo de 300w a 2560w. El navegador elige variantes razonables: una tarjeta de producto a 600w pesa **15,4 KB en WebP** (27,3 KB en JPEG).
- **Cero scripts bloqueantes:** los 22 módulos del `<head>` son `type="module"` (diferidos por defecto); el resto es `async`/`defer`. El A/B testing (`ablyft`) también es `defer`.
- **Fuentes autohospedadas** (sin terceros), WOFF2, `swap` y caché de un año.
- **Caché de activos inmutable** (`max-age=31536000, immutable`) y HTML con `no-store` (correcto en comercio).
- **Hero optimizado como LCP:** `loading="eager"`, `fetchpriority="high"`, `sizes="100vw"`; 131 KB en WebP a 1600w.
- `prefers-reduced-motion`: 11 reglas implementadas.

### 3.3 Problemas, con evidencia

| # | Problema | Evidencia | Impacto |
|---|---|---|---|
| P1 | **Prioridades de imagen invertidas** | 80/90 imgs eager, **73 con `fetchpriority="high"`**, solo 10 `lazy` | LCP y ancho de banda; 1,63 MB antes del scroll |
| P2 | **CSS bloqueante y enorme** | `base.css` 82,3 KB + `compiled_assets/styles.css` 238,9 KB, ambas `rel="stylesheet"` en `<head>` | Retrasa el primer pintado |
| P3 | **DOM y HTML inflados** | 5.268 nodos; 242 `<input>`; 203 enlaces; 51,7 KB CSS inline en 90 `<style>`; 126 KB JS inline | Coste de parseo, memoria en móvil |
| P4 | **`rel="expect" blocking="render"`** | `<link rel="expect" href="#MainContent" blocking="render">` | El pintado espera a que se parsee `#MainContent`; con 1,2 MB de HTML es un riesgo añadido |
| P5 | **Terceros con peso desproporcionado** | ablyft 130 KB, perf-kit 87,5 KB, privacy-banner 86,3 KB, Shop Pay 67,7 KB, importmap-polyfill 43,9 KB, Klaviyo 14,2 KB, cartbite, vennapps, Afterpay, Klarna, Kiwi Sizing | Main thread y datos de usuario |
| P6 | **Polyfill innecesario hoy** | `es-modules-shim.2.4.0.js` (43,9 KB) cargado incondicionalmente | Peso muerto para navegadores modernos |
| P7 | **Sin AVIF declarado** | El CDN sirve AVIF si se lo pides (`Accept: image/avif` → og:image AVIF), pero el HTML no usa `<picture>` | 20-30 % de ahorro adicional disponible |
| P8 | **Banner de app vennapps** | `app-download-banner.js` de un tercero en todas las páginas | Intrusivo, sin control de rendimiento |

**Lectura:** el mayor retorno no está en tocar el CDN ni la plataforma, está en **arreglar `loading`/`fetchpriority`** y en **reducir el CSS crítico**. Ambas son intervenciones de tema, no de infraestructura.

---

## 4. SEO

### 4.1 Fortalezas

- `title` de 46 caracteres y `meta description` de 156 en la home; canónicas correctas en home y PDP.
- **Redirects limpios** (sin cadenas), **404 real** con `h1` "Page not found" y `cart` con `h1`.
- **Sitemap index** completo (productos, colecciones, páginas, blogs, artículos) + `sitemap_agentic_discovery.xml`.
- `robots.txt` permisivo (`Allow: /`), con descubrimiento **UCP** (`/.well-known/ucp`) y `agents.md` para comercio agéntico.
- **JSON-LD en PDP muy completo:** `Organization`, `ProductGroup` (con `variesBy`, política de devoluciones, `audience`, GSM), variantes `Product` con `offers`/`priceCurrency`/`availability`, y `BreadcrumbList`.
- Descripciones de producto únicas y con detalle técnico (composición, gramaje, fit) — buen material para búsqueda.

### 4.2 Problemas

| # | Problema | Evidencia | Severidad |
|---|---|---|---|
| S1 | **Sin `<h1>` en la home** | 0 etiquetas `<h1>`; el outline arranca en `h2` | Alta |
| S2 | **`og:image` en `http://`** | `http://www.colebuxton.com/cdn/shop/files/...` | Media (scrapers sociales) |
| S3 | **Meta description de PDP genérica** | 180 caracteres de *boilerplate* de marca, no específica del producto; el patrón apunta a duplicación entre fichas (no pude abrir una segunda PDP para confirmarlo: 429) | Media |
| S4 | **Sin `hreflang`** pese a localización | `content-language: en-CO`, sin `<link rel="alternate" hreflang>` | Media si hay mercados |
| S5 | **Sin `aggregateRating`** | El widget de Okendo sí está renderizado (354 marcas `oke-*` en el PDP) pero el JSON-LD no expone valoraciones | Media (estrellas en SERP) |
| S6 | **Soft-404 `/.env`** | 200 + home de 1,25 MB | Media |
| S7 | **`content-type` erróneo** en `/robots.txt.bak` | 200 con cuerpo de `robots.txt` pero `text/html` | Baja |
| S8 | **6 imágenes con `alt` vacío** | Logo decorativo (correcto) y 5 más | Baja |
| S9 | Sin `WebSite` + `SearchAction` | Solo `Organization` en home | Baja |

---

## 5. Accesibilidad

**Bien resuelto (medido en el HTML servido):**

- *Skip link* presente, **un solo `<main>`**, `lang="en"`.
- **558 `aria-label`**, 766 atributos `aria-*`, 38 regiones `aria-live`.
- **0 botones solo-icono sin nombre accesible** (67 botones revisados).
- **242 `<input>`, todos con `aria-label` o `id`**; los 7 `label[for]` apuntan a inputs existentes.
- Contraste base correcto: negro `rgb(0 0 0 / 0.81)` sobre blanco.
- 11 reglas `prefers-reduced-motion`.

**Riesgos:**

- **Falta de `<h1>`** rompe el outline para lectores de pantalla en la home.
- **242 inputs y 5.268 nodos** hacen la navegación por teclado/lector farragosa.
- Jerarquía semántica: los nombres de producto son `h3` bajo `h2` de sección (aceptable, pero sin `h1` el documento queda cojo).
- 699 atributos `style` *inline* dificultan temas de alto contraste / modo oscuro.

**No medido (requiere render):** contraste real de textos secundarios, trampas de foco en *drawers*, orden de tabulación y anuncios dinámicos.

---

## 6. Seguridad e infraestructura

| Cabecera | Valor |
|---|---|
| `strict-transport-security` | `max-age=7889238` (**91 días**), sin `includeSubDomains` ni `preload` |
| `content-security-policy` | `block-all-mixed-content; frame-ancestors 'none'; upgrade-insecure-requests` — **sin `script-src`/`default-src`** |
| `x-frame-options` | `DENY` |
| `x-content-type-options` | `nosniff` |
| `x-download-options` / `x-permitted-cross-domain-policies` | `noopen` / `none` |
| `referrer-policy` | **ausente** |
| `permissions-policy` | **ausente** |
| Cookie | `_shopify_cmp` con `Secure`, `SameSite=Lax`, 1 año ✔ |

- **CSP débil:** sin `script-src`, no mitiga XSS; solo cubre *framing* y contenido mixto. En Shopify es esperable (los scripts *inline* del tema lo impiden), pero se puede endurecer con `script-src` por hosts + hashes.
- **`/.env` no filtra nada:** devuelve la home con 200. Es un soft-404, no una exposición. `/.git/config`, `/.env.local` y `/wp-config.php` responden 404 correctamente.
- **Rate limiting agresivo:** tras ~20 peticiones en pocos minutos, PDP y PLP devuelven **429** con `Retry-After: 60`, mientras la home sigue en 200. Correcto como protección, pero conviene verificar que Googlebot/Bingbot estén en lista blanca (crítico: un 429 sostenido se come el *crawl budget*).
- `x-xss-protection` es legacy y está obsoleto; inocuo.

---

## 7. UX y conversión (observaciones estructurales)

> Estas conclusiones salen del HTML/CSS servido, no de una captura renderizada. Son fiables para arquitectura y contenido; no para percepción visual final.

- **Identidad clara y consistente:** fotografía editorial cinematográfica, tipografía **Akkurat** (Light para cuerpo, Bold para titulares), titulares en mayúsculas, paleta blanco/negro. La cápsula *Home Alone* y *Holiday Capsule* dominan la home.
- **Arquitectura de navegación:** New · Holiday Capsule · Tailoring · Pre Autumn Capsule · Cole Line · New Launches · **Archive Sale** · Sale Hoodies/Shirts…
- **Home:** hero + 3 bloques editoriales + grid de **36 productos en 4 columnas** (un solo `h4` "New Launches").
- **Prueba social instalada:** Okendo (widget de reseñas renderizado en PDP, 354 marcas `oke-*`), Klaviyo para captación y Cartbite para *upsell* en carrito. Hay además referencias a Loox en los *metafields*, señal de app heredada o en migración.
- **Fricción potencial:** el `vennapps` *app-download banner* compite con el contenido; 242 inputs y filtros numerosos elevaron el DOM, lo que en móvil suele traducirse en scroll y filtros lentos; no hay señales de envío/devolución en el *above the fold* que pueda verificar en el HTML.
- **Fortaleza comercial:** PDP con "Size & Fit", "Material", "Delivery Info", "Shop the look", "Related" y FAQ: buena cobertura de objeciones.

---

## 8. Plan priorizado

### P0 — impacto alto, esfuerzo bajo (esta semana)

| Acción | Efecto esperado |
|---|---|
| Poner `loading="lazy"` en todo lo que no esté en el primer viewport y limitar `fetchpriority="high"` al hero | Deja de pedir de golpe las imágenes bajo el pliegue (≈1,2–1,4 MB menos en la carga inicial); mejora LCP e INP |
| Añadir un `<h1>` a la home (visible o `sr-only`) | Cierra el fallo on-page más claro |
| `og:image` en `https://` y `meta description` propia por producto | Mejora de CTR en SERP y enlaces sociales |
| Añadir `aggregateRating` desde Okendo + `WebSite`/`SearchAction` | Estrellas y *sitelinks searchbox* |
| Quitar el polyfill `es-modules-shim` si ya no soportáis navegadores legacy | −44 KB decodificados (≈15 KB en red) |

### P1 — impacto alto, esfuerzo medio (2-4 semanas)

| Acción | Efecto esperado |
|---|---|
| Dividir `compiled_assets/styles.css` (239 KB) por sección y cargar el crítico *inline* | Primer pintado más rápido |
| Auditar apps: `vennapps`, `perf-kit`, `privacy-banner` (86 KB), `cartbite` | ≈300 KB de JS decodificado menos (≈85 KB en red) y menos terceros con acceso al usuario |
| `<picture>` con `source type="image/avif"` | 10-30 % adicional en las imágenes donde el CDN tenga AVIF disponible |
| Reducir DOM: menos productos por página o carga bajo demanda | Mejora INP móvil |
| Revisar `rel="expect" blocking="render"` | Elimina un posible cuello de botella de pintado |

### P2 — endurecimiento y pulido (trimestre)

- `hreflang` si hay mercados internacionales reales.
- CSP con `script-src` restringido por hosts + `Referrer-Policy` y `Permissions-Policy`.
- HSTS con `includeSubDomains` y `preload`.
- Corregir `content-type` de `/robots.txt.bak` y eliminar el soft-404 de `/.env`.
- Verificar en Search Console que los 429 no afectan a Googlebot.

---

## 9. Metodología y límites

**Qué se midió de verdad:** cuerpo y cabeceras HTTP de home, PDP, carrito, 404, `robots.txt`, `sitemap.xml`; tamaño decodificado y comprimido de 60+ recursos; formato real de imagen por *magic bytes*; selección de variante `srcset` simulando viewports de 1440 y 390 px; comportamiento de `/.env`, `/.git/config`, `/.env.local`, `/wp-config.php`, `/admin`, `/robots.txt.bak`; JSON-LD completo del PDP.

**Qué no se pudo medir:** Lighthouse / Core Web Vitals de laboratorio — Chrome headless no arranca bajo el sandbox del agente (bloquea los canales IPC de *mojo*). Tampoco captura renderizada, contraste real ni interacción. Para CWV de campo, contrastar con PageSpeed Insights y el informe de CrUX.

**Nota sobre los 429:** todas las peticiones salieron de una única IP en ráfaga. Los 429 observados en PDP/PLP son de mi propio tráfico, no evidencia de caídas para usuarios reales; sí son una señal a verificar en rastreo.
