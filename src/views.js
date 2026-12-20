import { pricingFor, formatCop } from './data/pricing.js';
import {
  BRAND,
  COLLECTION,
  COLLECTIONS,
  MANIFESTO,
  PIECES,
  getCollection,
  getPiece,
  photoByRef,
  photosFor,
  pieceOfPhoto,
  sizesFor,
} from './data/catalog.js';

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);

const img = (photo, className, loading = 'lazy') =>
  `<img class="${className}" src="${photo.src}" alt="${esc(photo.alt)}" loading="${loading}" decoding="async" />`;

/* ---------------------------------------------------------------- chrome */

export function header(path = '/') {
  const active = (href) =>
    path === href || (href !== '/' && path.startsWith(href)) ? ' is-active' : '';

  return `
  <header class="site-header" id="site-header">
    <div class="site-header__inner container">
      <a class="site-header__logo" href="/" data-link aria-label="Concept Gallery, ir al inicio">
        <img src="/catalog/brand-1.png" alt="Concept Gallery" width="1176" height="362" />
      </a>
      <nav class="site-nav" aria-label="Navegación principal">
        <a class="site-nav__link${active('/colecciones')}" href="/colecciones" data-link>Colecciones</a>
        <a class="site-nav__link${active('/archivo')}" href="/archivo" data-link>Archivo</a>
        <a class="site-nav__link" href="${BRAND.instagramUrl}" target="_blank" rel="noreferrer">Instagram ↗</a>
      </nav>
      <button class="site-header__cart" type="button" data-cart-open aria-label="Abrir carrito">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true" focusable="false">
          <path d="M5.5 8h13l-1.1 11.2a1.5 1.5 0 0 1-1.5 1.3H8.1a1.5 1.5 0 0 1-1.5-1.3L5.5 8Z" />
          <path d="M9 8V6.4a3 3 0 0 1 6 0V8" />
        </svg>
        <span class="site-header__cart-count" data-cart-count hidden>0</span>
      </button>
      <button class="site-header__burger" id="burger" type="button" aria-label="Abrir menú" aria-expanded="false" aria-controls="mobile-nav">
        <span></span>
      </button>
    </div>
  </header>
  <div class="mobile-nav" id="mobile-nav" hidden>
    <a href="/colecciones" data-link>Colecciones</a>
    <a href="/archivo" data-link>Archivo</a>
    <a href="${BRAND.instagramUrl}" target="_blank" rel="noreferrer">Instagram ↗</a>
    <small>${BRAND.since} · ${BRAND.city}</small>
  </div>`;
}

export function footer() {
  return `
  <footer class="site-footer">
    <div class="container">
      <div class="site-footer__top">
        <div>
          <img class="site-footer__mark" src="/catalog/brand-1.png" alt="Concept Gallery" width="1176" height="362" loading="lazy" />
          <p class="site-footer__claim">*Not For <span>Resale</span>*</p>
        </div>
        <div class="site-footer__cols">
          <div class="site-footer__col">
            <h3>Estudio</h3>
            <p>${esc(BRAND.address)}</p>
            <p>${BRAND.city}</p>
          </div>
          <div class="site-footer__col">
            <h3>Contacto</h3>
            <a href="${BRAND.instagramUrl}" target="_blank" rel="noreferrer">@${BRAND.instagram}</a>
            <a href="/archivo" data-link>Archivo fotográfico</a>
          </div>
        </div>
      </div>
      <div class="site-footer__bottom">
        <span>© 2026 ${BRAND.name}</span>
        <span>${BRAND.since} · Montería, CO</span>
        <span>${BRAND.claim}</span>
      </div>
    </div>
  </footer>`;
}

/* ---------------------------------------------------------------- piezas */

export function pieceCard(piece, options = {}) {
  const images = photosFor(piece.photos);
  // como en Cole Buxton: producto limpio de portada, modelo al hover
  const cover = piece.product
    ? { src: piece.product.front, alt: `${piece.name} — frente` }
    : images[0];
  const second = images[0] ?? (piece.product ? { src: piece.product.back, alt: `${piece.name} — espalda` } : null);
  const loading = options.eager ? 'eager' : 'lazy';

  return `
  <a class="piece-card" href="/pieza/${piece.slug}" data-link>
    <div class="piece-card__media">
      ${img(cover, 'piece-card__img', loading)}
      ${second ? img(second, 'piece-card__img piece-card__img--alt') : ''}
    </div>
    <div class="piece-card__meta">
      <span class="piece-card__info">
        <span class="piece-card__name">${esc(piece.name)}</span>
        ${piece.concept ? `<span class="piece-card__concept">${esc(piece.concept)}</span>` : ''}
      </span>
      ${pricingFor(piece.slug).priceCop ? `<span class="piece-card__price">${formatCop(pricingFor(piece.slug).priceCop)}</span>` : ''}
    </div>
  </a>`;
}

const archiveFigure = (ref) => {
  const photo = photoByRef[ref];
  if (!photo) return '';
  return `
  <figure>
    ${img(photo, '')}
  </figure>`;
};

/* ---------------------------------------------------------------- páginas */

export function homePage() {
  const hero = photoByRef['TRANS/01'];
  const features = ['TRANS/01', 'AMOR/02', 'VIDA/02', 'CLIMAX/01'];
  const concepts = PIECES.filter((piece) => piece.concept).length;

  return `
  <section class="hero">
    <div class="hero__panel">
      <div class="hero__top label">
        <span>${BRAND.name}</span>
        <span>Vol. 01 — 2026</span>
      </div>
      <div class="hero__mark">
        <h1 class="sr-only">${BRAND.name} — ${BRAND.claim}. Prendas de edición limitada.</h1>
        <img class="hero__wordmark" src="/catalog/brand-1.png" alt="Concept Gallery" width="1176" height="362" />
        <p class="hero__claim">*Not For <span>Resale</span>*</p>
      </div>
      <div class="hero__foot">
        <span class="label">${BRAND.since} · ${BRAND.city}</span>
        <a class="hero__scroll label" href="#manifiesto" data-scroll><span>Desliza</span><i></i></a>
      </div>
    </div>
    <div class="hero__media">
      ${img(hero, '', 'eager')}
      <span class="hero__badge">${concepts} conceptos<br />${PIECES.length} piezas</span>
    </div>
  </section>

  <section class="section" id="manifiesto">
    <div class="container manifesto">
      <div class="manifesto__aside">
        <span class="label label--muted">01 — Manifiesto</span>
        <p>Prendas de edición limitada diseñadas y producidas en Montería. Cuatro conceptos —la vida, el amor, el alma y la paz— y dos básicas.</p>
        <p>Nada de reposiciones infinitas. Cuando se acaba, se acaba.</p>
      </div>
      <p class="manifesto__body">${esc(MANIFESTO).replace('utópico e inalcanzable', '<em>utópico e inalcanzable</em>')}</p>
    </div>
  </section>

  <section class="section" id="coleccion">
    <div class="container">
      <div class="section-head">
        <h2 class="section-head__title">Colección</h2>
        <a class="section-head__link" href="/coleccion" data-link>Ver colección</a>
      </div>
      <div class="piece-grid">
        ${PIECES.map((piece) => pieceCard(piece)).join('')}
      </div>
    </div>
  </section>

  <section class="section section--tight">
    <div class="container">
      <div class="section-head">
        <h2 class="section-head__title">Archivo</h2>
        <a class="section-head__link" href="/archivo" data-link>32 imágenes</a>
      </div>
      <div class="gallery-two">
        ${features.map(archiveFigure).join('')}
      </div>
    </div>
  </section>`;
}

export function catalogPage() {
  return `
  <div class="page-head container">
    <p class="label label--muted">${esc(COLLECTION.name)} — ${esc(COLLECTION.tagline)}</p>
    <h1 class="page-head__title">Colección</h1>
    <div class="page-head__row">
      <p>${esc(COLLECTION.description)}</p>
      <span class="label label--muted">${PIECES.length} piezas · 2026</span>
    </div>
  </div>
  <section class="section section--tight">
    <div class="container">
      <div class="piece-grid">
        ${PIECES.map((piece) => pieceCard(piece)).join('')}
      </div>
    </div>
  </section>`;
}

const collectionCard = (collection) => `
  <a class="collection-card" href="/colecciones/${collection.slug}" data-link>
    <span class="collection-card__media">
      <img src="${collection.cover}" alt="Colección ${esc(collection.name)}" loading="lazy" />
    </span>
    <span class="collection-card__overlay">
      <span class="collection-card__year">${esc(collection.year)}</span>
      <span class="collection-card__name">${esc(collection.name)}</span>
    </span>
  </a>`;

export function collectionsPage() {
  return `
  <div class="page-head container">
    <p class="label label--muted">Concept Gallery — Archivo</p>
    <h1 class="page-head__title">Colecciones</h1>
    <div class="page-head__row">
      <p>Conoce lo último en streetwear. Un recorrido por todas las colecciones de Concept Gallery, de Variety a Climax.</p>
      <span class="label label--muted">${COLLECTIONS.length} colecciones</span>
    </div>
  </div>
  <section class="section section--tight">
    <div class="container">
      <div class="collections-grid">
        ${COLLECTIONS.map(collectionCard).join('')}
      </div>
    </div>
  </section>`;
}

export function collectionDetailPage(collection) {
  const [cover] = collection.images;
  const posts = collection.posts ?? [];
  const postPhotos = posts.reduce((total, post) => total + post.photos.length, 0);

  return `
  <section class="capsule-hero">
    <img src="${cover}" alt="Colección ${esc(collection.name)}" loading="eager" />
    <div class="capsule-hero__content container">
      <span class="capsule-hero__index">Colección · ${esc(collection.year)}</span>
      <h1 class="capsule-hero__title">${esc(collection.name)}</h1>
    </div>
  </section>

  <div class="container">
    <div class="capsule-intro">
      <p class="capsule-intro__body">${esc(collection.description)}</p>
      <div class="capsule-intro__meta">
        <div><span class="label">Colección</span><span>${esc(collection.name)}</span></div>
        <div><span class="label">Año</span><span>${esc(collection.year)}</span></div>
        <div><span class="label">Piezas</span><span>${collection.items?.length ?? 0}</span></div>
      </div>
    </div>
  </div>

  ${
    collection.items?.length
      ? `<section class="section section--tight">
    <div class="container">
      <div class="section-head">
        <h2 class="section-head__title">Piezas</h2>
        <span class="label label--muted">${collection.items.length} referencias</span>
      </div>
      <div class="collection-items">
        ${collection.items
          .map((item) =>
            item.piece && getPiece(item.piece)?.product
              ? `<a class="collection-item" href="/pieza/${item.piece}" data-link>
                  <img src="${getPiece(item.piece).product.front}" alt="${esc(collection.name)} · ${esc(getPiece(item.piece).name)}" loading="lazy" />
                </a>`
              : `<div class="collection-item">
                  <img src="${item.image}" alt="${esc(collection.name)} · ${esc(item.code)}" loading="lazy" />
                </div>`,
          )
          .join('')}
      </div>
    </div>
  </section>`
      : ''
  }

  ${
    posts.length
      ? `<section class="section section--tight">
    <div class="container">
      <div class="section-head">
        <h2 class="section-head__title">Instagram</h2>
        <span class="label label--muted">${posts.length} publicaciones · ${postPhotos} fotos</span>
      </div>
      <div class="ig-posts">
        ${posts
          .map(
            (post) => `<article class="ig-post">
          <header class="ig-post__head">
            <span class="label label--muted">${esc(post.date)}</span>
            <p class="ig-post__caption">${esc(post.caption)}</p>
            <a class="ig-post__link" href="${esc(post.url)}" target="_blank" rel="noreferrer">Ver publicación ↗</a>
          </header>
          <div class="ig-post__photos">
            ${post.photos
              .map(
                (src) => `<figure><img src="${src}" alt="${esc(collection.name)} — ${esc(post.caption)}" loading="lazy" /></figure>`,
              )
              .join('')}
          </div>
        </article>`,
          )
          .join('')}
      </div>
    </div>
  </section>`
      : ''
  }

  ${
    collection.current
      ? `<div class="container collection-cta">
    <a class="btn btn--solid" href="/coleccion" data-link>Ver la colección en la tienda</a>
  </div>`
      : ''
  }

  <a class="next-capsule container" href="/colecciones" data-link>
    <span class="next-capsule__label">Volver</span>
    <span class="next-capsule__name">Colecciones</span>
    <span class="next-capsule__arrow">→</span>
  </a>`;
}

export function piecePage(piece) {
  // separadas frente/espalda primero; después dos fotos de campaña
  const product = piece.product
    ? [
        { src: piece.product.front, alt: `${piece.name} — frente` },
        { src: piece.product.back, alt: `${piece.name} — espalda` },
      ]
    : [];
  const images = [...product, ...photosFor(piece.photos).slice(0, 2)];
  const related = PIECES.filter((p) => p.slug !== piece.slug).slice(0, 3);
  const pricing = pricingFor(piece.slug);
  const sizes = sizesFor(piece);
  const soldOut = piece.soldOut ?? [];
  const fitText =
    piece.details.find((detail) => detail.label === 'Corte')?.value ??
    'Corte oversize, hombro caído y caída larga.';
  const extraDetails = piece.details.filter((detail) => detail.label !== 'Corte');

  const buyAction = `
    <button class="buy-button" type="button" data-add-to-cart="${piece.slug}">Añadir al carrito</button>
    <a class="piece-buy__enquiry" href="${BRAND.instagramUrl}" target="_blank" rel="noreferrer">
      ¿Dudas? Escríbenos por Instagram ↗
    </a>`;

  return `
  <div class="piece-page">
    <div class="container">
      <div class="piece-layout">
        <div class="piece-media">
          ${images.map((photo) => `<figure>${img(photo, '', 'lazy')}</figure>`).join('')}
        </div>

        <div class="piece-buy">
          <a class="piece-buy__collection label label--muted" href="/coleccion" data-link>
            Colección
          </a>

          <div class="piece-buy__head">
            <h1 class="piece-buy__title">${esc(piece.name)}</h1>
            ${pricing.priceCop ? `<p class="piece-buy__price">${formatCop(pricing.priceCop)}</p>` : ''}
          </div>
          ${piece.concept ? `<p class="piece-buy__concept">${esc(piece.concept)}</p>` : ''}

          <div class="sizes" data-sizes>
            <div class="sizes__top">
              <span data-size-label>Talla</span>
              <a class="sizes__guide" href="#talla-y-ajuste">Guía de tallas</a>
            </div>
            <div class="sizes__options" role="radiogroup" aria-label="Talla de ${esc(piece.name)}">
              ${sizes
                .map(
                  (size) => `
                <button class="size-option${soldOut.includes(size) ? ' is-sold-out' : ''}" type="button"
                  role="radio" aria-checked="false" data-size="${esc(size)}"
                  ${soldOut.includes(size) ? 'disabled aria-disabled="true"' : ''}>
                  ${esc(size)}
                </button>`,
                )
                .join('')}
            </div>
          </div>

          <div class="stock-row">
            <span class="stock-row__left">
              <span class="stock-dot" aria-hidden="true"></span>
              Disponible bajo pedido
            </span>
            <span class="stock-row__right">Envío nacional · por coordinar</span>
          </div>

          ${buyAction}
          <p class="buy-note">* Edición limitada — sin reposición. Producto no sujeto a descuento.</p>
          <p class="piece-info__status" data-buy-status role="status" aria-live="polite"></p>

          <div class="piece-concept">
            <span class="label label--muted">${piece.concept ? 'Concepto' : 'Detalle'}</span>
            <p class="piece-concept__text">${esc(piece.description)}</p>
          </div>

          <div class="fit-block" id="talla-y-ajuste">
            <div class="fit-block__head"><span>Talla y ajuste</span><span>Oversize</span></div>
            <ul class="fit-list">
              <li>${esc(fitText)}</li>
              <li>Tallas disponibles: ${sizes.join(' · ')}.</li>
              <li>¿Dudas con la talla? Escríbenos antes de comprar.</li>
            </ul>
          </div>

          <dl class="details-list">
            ${extraDetails
              .map(
                (detail) => `
              <div class="details-row">
                <dt>${esc(detail.label)}</dt>
                <dd>${esc(detail.value)}</dd>
              </div>`,
              )
              .join('')}
          </dl>
        </div>
      </div>
    </div>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <h2 class="section-head__title">También en la galería</h2>
          <a class="section-head__link" href="/coleccion" data-link>Ver todo</a>
        </div>
        <div class="piece-grid">
          ${related.map((item) => pieceCard(item)).join('')}
        </div>
      </div>
    </section>
  </div>`;
}

const pieceFilters = [
  { id: 'todas', label: 'Todas' },
  ...PIECES.map((piece) => ({ id: piece.slug, label: piece.name })),
  { id: 'trans', label: 'Transiciones' },
];

export function archivePage() {
  const items = Object.values(photoByRef);

  return `
  <div class="page-head container">
    <h1 class="page-head__title">Archivo</h1>
    <div class="page-head__row">
      <p>Las 32 imágenes del catálogo: campaña, detalle y transiciones. Sin retoque de más.</p>
      <span class="label label--muted">2026</span>
    </div>
  </div>

  <section class="section section--tight">
    <div class="container">
      <div class="filters" role="group" aria-label="Filtrar por pieza">
        ${pieceFilters
          .map(
            (filter, index) => `
          <button type="button" data-filter="${filter.id}" class="${index === 0 ? 'is-active' : ''}">
            ${esc(filter.label)}
          </button>`,
          )
          .join('')}
      </div>
      <div class="archive-grid" id="archive-grid">
        ${items
          .map(
            (photo, index) => `
          <button class="archive-item" type="button" data-index="${index}" data-piece="${pieceOfPhoto(photo.ref)}" aria-label="Ampliar imagen: ${esc(photo.alt)}">
            ${img(photo, '')}
          </button>`,
          )
          .join('')}
      </div>
    </div>
  </section>`;
}

export function thanksPage() {
  return `
  <div class="page-head container">
    <p class="label label--muted">Pago</p>
    <h1 class="page-head__title">Gracias.</h1>
    <div class="page-head__row">
      <p>Tu pedido entró a la fila. Te escribimos por Instagram para confirmar talla, dirección y envío.</p>
      <span class="label label--muted">Not For Resale</span>
    </div>
  </div>

  <section class="section section--tight">
    <div class="container">
      <div class="thanks__card">
        <span class="label label--muted">Siguiente paso</span>
        <p class="thanks__body">Si el pago no se reflejó o tienes dudas, escríbenos con el número de referencia que aparece en el correo de Bold.</p>
        <div class="piece-info__actions">
          <a class="btn btn--solid" href="${BRAND.instagramUrl}" target="_blank" rel="noreferrer">Escribir por Instagram</a>
          <a class="btn btn--ghost" href="/coleccion" data-link>Volver a la colección</a>
        </div>
      </div>
    </div>
  </section>`;
}

export function notFoundPage() {
  return `
  <section class="notfound">
    <div>
      <p class="label label--muted">Error 404</p>
      <h1 class="notfound__code">404</h1>
      <p class="notfound__text">Esta página no existe. Puede que se haya agotado, como todo lo que hacemos.</p>
      <a class="notfound__link" href="/" data-link>Volver al inicio</a>
    </div>
  </section>`;
}

/* ---------------------------------------------------------------- carrito */

export function cartDrawer() {
  return `
  <div class="cart-overlay" data-cart-overlay hidden></div>
  <aside class="cart-drawer" id="cart-drawer" aria-label="Carrito" aria-hidden="true" inert>
    <header class="cart-drawer__head">
      <span class="label">Carrito</span>
      <button class="cart-drawer__close" type="button" data-cart-close aria-label="Cerrar carrito">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true" focusable="false">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </header>
    <div class="cart-drawer__body" data-cart-items></div>
    <footer class="cart-drawer__foot">
      <div class="cart-total">
        <span class="label">Total</span>
        <span data-cart-total>—</span>
      </div>
      <button class="buy-button" type="button" data-cart-checkout>Finalizar compra</button>
      <p class="cart-note" data-cart-note></p>
    </footer>
  </aside>`;
}
