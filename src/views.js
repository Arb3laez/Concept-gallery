import { pricingFor, formatCop } from './data/pricing.js';
import {
  BRAND,
  CAPSULES,
  MANIFESTO,
  PIECES,
  getCapsule,
  getPiece,
  photoByRef,
  photosFor,
  piecesOf,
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

const capsuleRef = (id) => {
  const capsule = getCapsule(id);
  return capsule ? `Cápsula ${capsule.index} — ${capsule.name}` : 'Cápsula';
};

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
        <a class="site-nav__link${active('/catalogo')}" href="/catalogo" data-link>Catálogo</a>
        <a class="site-nav__link${active('/capsulas')}" href="/#capsulas" data-scroll>Cápsulas</a>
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
    <a href="/catalogo" data-link>Catálogo</a>
    <a href="/#capsulas" data-scroll>Cápsulas</a>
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
  const [cover, second] = images;
  const loading = options.eager ? 'eager' : 'lazy';

  return `
  <a class="piece-card" href="/pieza/${piece.slug}" data-link>
    <div class="piece-card__media">
      ${img(cover, 'piece-card__img', loading)}
      ${second ? img(second, 'piece-card__img piece-card__img--alt') : ''}
    </div>
    <div class="piece-card__meta">
      <span class="piece-card__name">${esc(piece.name)}</span>
      ${pricingFor(piece.slug).priceCop ? `<span class="piece-card__price">${formatCop(pricingFor(piece.slug).priceCop)}</span>` : ''}
    </div>
  </a>`;
}

const capsuleRow = (capsule) => {
  // el índice puede mostrar una imagen distinta a la portada de la cápsula
  const cover = photoByRef[capsule.preview ?? capsule.cover];
  const count = capsule.gallery.length + capsule.pieces.length;
  return `
  <a class="capsule-row" href="/capsula/${capsule.id}" data-link>
    <span class="capsule-row__index">${capsule.index}</span>
    <span class="capsule-row__name">${esc(capsule.name)}</span>
    <span class="capsule-row__tagline">${esc(capsule.tagline)}</span>
    <span class="capsule-row__count">${count} imágenes</span>
    <span class="capsule-row__preview" aria-hidden="true">${img(cover, '', 'lazy')}</span>
  </a>`;
};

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
  const features = ['TRANS/01', 'AMOR/02', 'VIDA/02', 'PAZ/02'];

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
      <span class="hero__badge">${CAPSULES.length} cápsulas<br />${PIECES.length} piezas</span>
    </div>
  </section>

  <section class="section" id="manifiesto">
    <div class="container manifesto">
      <div class="manifesto__aside">
        <span class="label label--muted">01 — Manifiesto</span>
        <p>Prendas de edición limitada diseñadas y producidas en Montería. Cada cápsula parte de una idea: el amor, la paz, la vida, el ruido mental, el clímax.</p>
        <p>Nada de reposiciones infinitas. Cuando se acaba, se acaba.</p>
      </div>
      <p class="manifesto__body">${esc(MANIFESTO).replace('utópico e inalcanzable', '<em>utópico e inalcanzable</em>')}</p>
    </div>
  </section>

  <section class="section section--tight" id="capsulas">
    <div class="container">
      <div class="section-head">
        <h2 class="section-head__title">Cápsulas</h2>
        <a class="section-head__link" href="/catalogo" data-link>Ver catálogo completo</a>
      </div>
      <div class="capsule-list">
        ${CAPSULES.map(capsuleRow).join('')}
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="section-head">
        <h2 class="section-head__title">Selección</h2>
        <a class="section-head__link" href="/catalogo" data-link>${PIECES.length} piezas</a>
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
    <h1 class="page-head__title">Catálogo</h1>
    <div class="page-head__row">
      <p>${PIECES.length} piezas en ${CAPSULES.length} cápsulas. Primera edición, 2026.</p>
      <span class="label label--muted">Sin reposición</span>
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

export function capsulePage(capsule) {
  const pieces = piecesOf(capsule.id);
  const cover = photoByRef[capsule.cover];
  const pieceCovers = new Set(pieces.map((piece) => piece.photos[0]));
  const galleryRefs = capsule.gallery.filter((ref) => !pieceCovers.has(ref));
  const position = CAPSULES.findIndex((c) => c.id === capsule.id);
  const next = CAPSULES[(position + 1) % CAPSULES.length];

  const registro = galleryRefs.length
    ? `
  <section class="section section--tight">
    <div class="container">
      <div class="section-head">
        <h2 class="section-head__title">Registro</h2>
        <span class="label label--muted">${galleryRefs.length} imágenes</span>
      </div>
      <div class="gallery-two">
        ${galleryRefs.map(archiveFigure).join('')}
      </div>
    </div>
  </section>`
    : '';

  return `
  <section class="capsule-hero">
    ${img(cover, '', 'eager')}
    <div class="capsule-hero__content container">
      <span class="capsule-hero__index">Cápsula ${capsule.index} / 0${CAPSULES.length}</span>
      <h1 class="capsule-hero__title">${esc(capsule.name)}</h1>
      <p class="capsule-hero__tagline">${esc(capsule.tagline)} · ${capsule.gallery.length + pieces.length} imágenes</p>
    </div>
  </section>

  <div class="container">
    <div class="capsule-intro">
      <p class="capsule-intro__body">${esc(capsule.description)}</p>
      <div class="capsule-intro__meta">
        <div><span class="label">Cápsula</span><span>${capsule.index} / 0${CAPSULES.length}</span></div>
        <div><span class="label">Piezas</span><span>${pieces.length}</span></div>
        <div><span class="label">Imágenes</span><span>${capsule.gallery.length + pieces.length}</span></div>
        <div><span class="label">Año</span><span>2026</span></div>
      </div>
    </div>
  </div>

  <section class="section section--tight">
    <div class="container">
      <div class="section-head">
        <h2 class="section-head__title">Piezas</h2>
        <span class="label label--muted">${esc(capsule.tagline)}</span>
      </div>
      <div class="piece-grid">
        ${pieces.map((piece) => pieceCard(piece)).join('')}
      </div>
    </div>
  </section>

  ${registro}

  <a class="next-capsule container" href="/capsula/${next.id}" data-link>
    <span class="next-capsule__label">Siguiente cápsula</span>
    <span class="next-capsule__name">${esc(next.name)}</span>
    <span class="next-capsule__arrow">→</span>
  </a>`;
}

export function piecePage(piece) {
  const capsule = getCapsule(piece.capsule);
  const images = photosFor(piece.photos).slice(0, 4);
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
          <a class="piece-buy__capsule label label--muted" href="/capsula/${capsule.id}" data-link>
            ${esc(capsuleRef(piece.capsule))}
          </a>

          <div class="piece-buy__head">
            <h1 class="piece-buy__title">${esc(piece.name)}</h1>
            ${pricing.priceCop ? `<p class="piece-buy__price">${formatCop(pricing.priceCop)}</p>` : ''}
          </div>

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

          <p class="piece-buy__desc">${esc(piece.description)}</p>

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
          <a class="section-head__link" href="/catalogo" data-link>Ver todo</a>
        </div>
        <div class="piece-grid">
          ${related.map((item) => pieceCard(item)).join('')}
        </div>
      </div>
    </section>
  </div>`;
}

const capsuleFilters = [
  { id: 'todas', label: 'Todas' },
  ...CAPSULES.map((c) => ({ id: c.id, label: c.name })),
  { id: 'trans', label: 'Transiciones' },
];

export function archivePage() {
  const capsuleOfPhoto = (ref) => {
    const prefix = ref.split('/')[0];
    if (prefix.startsWith('TRANS')) return 'trans';
    return prefix.toLowerCase();
  };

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
      <div class="filters" role="group" aria-label="Filtrar por cápsula">
        ${capsuleFilters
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
          <button class="archive-item" type="button" data-index="${index}" data-capsule="${capsuleOfPhoto(photo.ref)}" aria-label="Ampliar imagen: ${esc(photo.alt)}">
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
          <a class="btn btn--ghost" href="/catalogo" data-link>Volver al catálogo</a>
        </div>
      </div>
    </div>
  </section>`;
}

export function notFoundPage() {
  return `
  <section class="notfound">
    <div>
      <p class="label label--muted">Error 404 — Mentalogy</p>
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
