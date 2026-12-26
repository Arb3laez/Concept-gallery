import { pricingFor, formatCop } from './data/pricing.js';
import { DEPARTMENTS, PAYMENT_OPTIONS, SHIPPING_OPTIONS } from './data/checkout.js';
import {
  BRAND,
  COLLECTION,
  ARCHIVE_PIECES,
  COLLECTIONS,
  MANIFESTO,
  PIECES,
  getCollection,
  getPiece,
  photoByRef,
  photosFor,
  pieceOfPhoto,
  sizesFor,
  soldOutFor,
  unitsFor,
} from './data/catalog.js';

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);

const img = (photo, className, loading = 'lazy', extra = '') =>
  `<img class="${className}" src="${photo.src}" alt="${esc(photo.alt)}" loading="${loading}" decoding="async"${extra ? ` ${extra}` : ''} />`;

// Flecha de enlace externo en SVG: el carácter ↗ se ve como emoji en iPhone.
const EXT = '<svg class="ext-icon" viewBox="0 0 10 10" aria-hidden="true" focusable="false"><path d="M2.2 7.8 7.8 2.2M3.4 2.2h4.4v4.4" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="square"/></svg>';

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
        <a class="site-nav__link" href="${BRAND.instagramUrl}" target="_blank" rel="noreferrer">Instagram${EXT}</a>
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
    <a href="${BRAND.instagramUrl}" target="_blank" rel="noreferrer">Instagram${EXT}</a>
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
            <h3>Tienda</h3>
            <p>${esc(BRAND.store.name)}</p>
            <p>${esc(BRAND.store.street)} · ${esc(BRAND.store.area)}</p>
            <a href="${esc(BRAND.store.directionsUrl)}" target="_blank" rel="noreferrer">Cómo llegar${EXT}</a>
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
  const images = piece.gallery ?? photosFor(piece.photos);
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
  // Vida y Vida Mujer comparten concepto: se cuentan conceptos distintos
  const concepts = new Set(PIECES.map((piece) => piece.concept).filter(Boolean)).size;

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
  </section>

  ${storeSection()}`;
}

/** Tienda física con mapa de Google (iframe diferido: no carga hasta acercarse). */
export function storeSection() {
  const store = BRAND.store;
  return `
  <section class="section store" id="tienda" aria-labelledby="tienda-titulo">
    <div class="container store__grid">
      <div class="store__info">
        <span class="label label--muted">02 — Tienda</span>
        <h2 class="store__title" id="tienda-titulo">Visítanos en <em>${esc(store.name)}</em></h2>
        <address class="store__address">
          <span>${esc(store.street)}</span>
          <span>${esc(store.area)}</span>
        </address>
        <p class="store__note">Pruébate las prendas antes de llevarlas. También puedes comprar en línea y recoger aquí tu pedido.</p>
        <div class="store__actions">
          <a class="btn btn--solid" href="${esc(store.directionsUrl)}" target="_blank" rel="noreferrer">Cómo llegar${EXT}</a>
          <a class="btn btn--ghost" href="${esc(store.mapsUrl)}" target="_blank" rel="noreferrer">Ver en Google Maps</a>
        </div>
      </div>
      <div class="store__map">
        <iframe
          src="${esc(store.embedUrl)}"
          title="Mapa: ${esc(store.name)}, ${esc(store.street)}, Montería"
          loading="lazy"
          referrerpolicy="strict-origin-when-cross-origin"
          allowfullscreen
        ></iframe>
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

/** Video en loop sin sonido con la foto como imagen de carga, o solo la foto. */
const mediaFor = (collection, src, className, loading = 'lazy') =>
  collection.video
    ? `<video class="${className}" src="${esc(collection.video)}" poster="${src}" autoplay muted loop playsinline preload="${loading === 'eager' ? 'auto' : 'metadata'}" aria-hidden="true"></video>`
    : `<img class="${className}" src="${src}" alt="Colección ${esc(collection.name)}" loading="${loading}" decoding="async" />`;

const collectionCard = (collection, index) => `
  <a class="collection-card" href="/colecciones/${collection.slug}" data-link>
    <span class="collection-card__media">
      ${mediaFor(collection, collection.poster ?? collection.cover, 'collection-card__img', index < 3 ? 'eager' : 'lazy')}
      ${collection.current ? '<span class="collection-card__tag">Nueva</span>' : ''}
    </span>
    <span class="collection-card__bar">
      <span class="collection-card__name">${esc(collection.name)}</span>
    </span>
  </a>`;

export function collectionsPage() {
  return `
  <div class="collections-head container">
    <nav class="piece-crumbs collections-head__crumbs" aria-label="Ruta">
      <a href="/" data-link>Inicio</a><span aria-hidden="true">›</span><span aria-current="page">Colecciones</span>
    </nav>
    <h1 class="collections-head__title">Colecciones</h1>
    <p class="collections-head__intro">Conoce lo último en streetwear. Descubre las colecciones de Concept Gallery, de Variety a Climax.</p>
  </div>
  <section class="collections-grid" aria-label="${COLLECTIONS.length} colecciones">
    ${COLLECTIONS.map(collectionCard).join('')}
  </section>`;
}

/**
 * Una prenda de la colección como en una tienda: sample de estudio en la
 * vista «Producto», foto con modelo en «Modelo» y la otra al pasar el mouse.
 * Las piezas a la venta enlazan a su ficha con precio y tallas.
 */
function collectionItemCard(collection, item) {
  const piece = item.piece ? getPiece(item.piece) : null;
  const name = piece?.name ?? item.name ?? `${collection.name} ${item.code}`;
  const sample = piece?.product?.front ?? item.sample;
  const model = item.image;
  const price = piece ? pricingFor(piece.slug).priceCop : null;
  const soldOut = piece ? soldOutFor(piece) : [];
  const tag = piece ? 'a' : 'div';
  const href = piece ? ` href="/pieza/${piece.slug}" data-link` : '';

  // sin sample, la tarjeta muestra la foto con modelo en las dos vistas.
  // al pasar el mouse sale la foto con modelo, nunca la espalda
  const layers = sample
    ? `<img class="shop-card__img shop-card__img--product" src="${sample}" alt="${esc(name)} — producto" loading="lazy" decoding="async" />
       <img class="shop-card__img shop-card__img--model" src="${model}" alt="${esc(name)} — con modelo" loading="lazy" decoding="async" />`
    : `<img class="shop-card__img shop-card__img--only" src="${model}" alt="${esc(name)}" loading="lazy" decoding="async" />`;

  return `
  <${tag} class="shop-card${sample ? '' : ' shop-card--no-sample'}"${href}>
    <span class="shop-card__media">${layers}</span>
    <span class="shop-card__meta">
      <span class="shop-card__name">${esc(name)}</span>
      <span class="shop-card__price">${price ? formatCop(price) : 'Archivo'}</span>
      ${
        piece && !piece.archive
          ? `<span class="shop-card__sizes">${sizesFor(piece)
              .map((size) => (soldOut.includes(size) ? `<span class="is-sold-out" title="Agotada"><span class="sr-only">Talla </span>${size}<span class="sr-only"> agotada</span></span>` : `<span>${size}</span>`))
              .join('')}</span>`
          : `<span class="shop-card__note">Colección ${esc(collection.year)} · Ref. ${esc(item.code)}</span>`
      }
    </span>
  </${tag}>`;
}

export function collectionDetailPage(collection) {
  const clip = collection.video ? null : collection.heroVideo;
  // con clip, dos fotos + el video (que va al centro en escritorio)
  const heroImages = (collection.hero ?? collection.images).slice(0, clip ? 2 : 3);
  const posts = collection.posts ?? [];
  const postPhotos = posts.reduce((total, post) => total + post.photos.length, 0);

  return `
  <section class="capsule-hero">
    <div class="capsule-hero__media${clip ? ' capsule-hero__media--clip' : ''}">
      ${
        clip
          ? `<video class="capsule-hero__clip" src="${esc(clip.src)}" poster="${esc(clip.poster)}" autoplay muted loop playsinline preload="metadata" aria-hidden="true"></video>`
          : ''
      }
      ${collection.video ? mediaFor(collection, heroImages[0], 'capsule-hero__video', 'eager') : heroImages
        .map(
          (src, index) =>
            `<img src="${src}" alt="Colección ${esc(collection.name)} — foto ${index + 1}" loading="eager" decoding="async"${index === 0 ? ' fetchpriority="high"' : ''} />`,
        )
        .join('')}
    </div>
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
      ? `<section class="shop" aria-labelledby="piezas-title">
    <div class="shop__bar">
      <h2 class="shop__title" id="piezas-title">Piezas <span>${collection.items.length}</span></h2>
      <div class="view-toggle" role="group" aria-label="Ver fotos de">
        <span class="view-toggle__label">Ver:</span>
        <button class="view-toggle__btn" type="button" data-view-toggle="product" aria-pressed="true">Producto</button>
        <button class="view-toggle__btn" type="button" data-view-toggle="model" aria-pressed="false">Modelo</button>
      </div>
    </div>
    <div class="shop-grid" data-view="product">
      ${collection.items.map((item) => collectionItemCard(collection, item)).join('')}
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
            <a class="ig-post__link" href="${esc(post.url)}" target="_blank" rel="noreferrer">Ver publicación${EXT}</a>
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

/** Frase → viñetas: "Primera edición — 2026. Serie corta." → ["Primera edición — 2026", "Serie corta"] */
const toBullets = (text) =>
  String(text)
    .split(/\.\s+/)
    .map((part) => part.trim().replace(/\.$/, ''))
    .filter(Boolean);

/**
 * Fotos de la ficha: el producto (frente) a pantalla completa y después las
 * de campaña en una cuadrícula de dos columnas. Se toma un número par (máx. 4)
 * para que la cuadrícula no quede coja. Sin espalda, por decisión de diseño.
 */
export function pieceImages(piece) {
  const product = piece.product
    ? [{ src: piece.product.front, alt: `${piece.name} — frente` }]
    : [];
  const campaign = (piece.gallery ?? photosFor(piece.photos)).slice(0, 4);
  const even = campaign.length > 1 ? campaign.slice(0, campaign.length - (campaign.length % 2)) : campaign;
  return [...product, ...even];
}

export function piecePage(piece) {
  const images = pieceImages(piece);
  // las piezas de archivo se relacionan con las de su misma colección
  const related = (piece.archive ? ARCHIVE_PIECES.filter((p) => p.collection === piece.collection) : PIECES)
    .filter((p) => p.slug !== piece.slug)
    .slice(0, 4);
  const collection = piece.archive ? getCollection(piece.collection) : null;
  const pricing = pricingFor(piece.slug);
  const sizes = sizesFor(piece);
  const soldOut = piece.archive ? [] : soldOutFor(piece);
  const available = sizes.filter((size) => !soldOut.includes(size));
  const soldOutAll = !piece.archive && sizes.length > 0 && available.length === 0;
  const fitText =
    piece.details.find((detail) => detail.label === 'Corte')?.value ??
    'Corte oversize, hombro caído y caída larga.';
  const extraDetails = piece.details.filter((detail) => detail.label !== 'Corte');

  const buyAction = piece.archive
    ? `
    <a class="buy-button" href="${BRAND.instagramUrl}" target="_blank" rel="noreferrer">Preguntar por Instagram${EXT}</a>
    <p class="buy-note">* Pieza de archivo de ${esc(collection?.name ?? 'una colección pasada')}. No está a la venta.</p>`
    : soldOutAll
      ? `
    <button class="buy-button buy-button--sold-out" type="button" disabled aria-disabled="true">Agotado</button>
    <p class="buy-note">* Edición limitada — sin reposición. Escríbenos por Instagram si buscas esta pieza.</p>`
      : `
    <button class="buy-button" type="button" data-add-to-cart="${piece.slug}">Añadir al carrito</button>
    <p class="buy-note">* Edición limitada — sin reposición. Producto no sujeto a descuento.</p>`;

  const figure = (photo, index) => `
    <figure class="piece-media__item">
      <button class="piece-media__zoom" type="button" data-zoom="${index}"
        aria-label="Ampliar imagen ${index + 1} de ${images.length}">
        ${index === 0 ? img(photo, '', 'eager', 'fetchpriority="high"') : img(photo, '')}
      </button>
    </figure>`;

  return `
  <div class="piece-page">
    <div class="piece-layout">
      <div class="piece-gallery">
        <div class="piece-media" data-gallery tabindex="0" aria-label="Fotos de ${esc(piece.name)}">
          ${images.map(figure).join('')}
        </div>
        <p class="piece-media__count" aria-hidden="true"><span data-gallery-index>1</span> / ${images.length}</p>
      </div>

      <div class="piece-buy">
        <div class="piece-buy__head">
          <h1 class="piece-buy__title">${esc(piece.name)}</h1>
          ${pricing.priceCop ? `<p class="piece-buy__price">${formatCop(pricing.priceCop)}</p>` : piece.archive ? '<p class="piece-buy__price">Archivo</p>' : ''}
        </div>
        ${piece.concept ? `<p class="piece-buy__concept">${esc(piece.concept)}</p>` : ''}
        ${collection ? `<p class="piece-buy__concept">${esc(collection.name)} · ${esc(collection.year)}</p>` : ''}
        ${piece.colorway ? `<p class="piece-buy__colorway">${esc(piece.colorway)}</p>` : ''}

        ${piece.archive ? '' : `<div class="sizes" data-sizes>
          <div class="sizes__top">
            <span data-size-label>Talla</span>
            <a class="sizes__guide" href="#talla-y-ajuste">Guía de tallas</a>
          </div>
          <div class="sizes__options" role="radiogroup" aria-label="Talla de ${esc(piece.name)}">
            ${sizes
              .map(
                (size) => `
              <button class="size-option${soldOut.includes(size) ? ' is-sold-out' : ''}" type="button"
                role="radio" aria-checked="false" data-size="${esc(size)}"${Number.isFinite(unitsFor(piece, size)) ? ` data-units="${unitsFor(piece, size)}"` : ''}
                ${soldOut.includes(size) ? `disabled aria-disabled="true" aria-label="${esc(size)}, agotada" title="Agotada"` : ''}>
                ${esc(size)}
              </button>`,
              )
              .join('')}
          </div>
        </div>`}

        <div class="stock-row">
          <span class="stock-row__left">
            <span class="stock-dot${piece.archive || soldOutAll ? ' stock-dot--off' : ''}" aria-hidden="true"></span>
            ${piece.archive ? 'Pieza de archivo · sin stock' : soldOutAll ? 'Agotado' : `Disponible en ${available.join(' · ')}`}
          </span>
          <span class="stock-row__right">${piece.archive ? `Colección ${esc(collection?.year ?? '')}` : 'Envío nacional · por coordinar'}</span>
        </div>

        ${buyAction}
        <p class="piece-info__status" data-buy-status role="status" aria-live="polite"></p>

        <p class="piece-concept__text">${esc(piece.description)}</p>

        <div class="piece-sections">
          <section class="piece-section" id="talla-y-ajuste">
            <div class="piece-section__head">
              <h2>Talla y ajuste</h2>
              <span>Oversize</span>
            </div>
            <ul>
              <li>${esc(fitText.replace(/\.$/, ''))}</li>
              ${piece.archive ? '' : `<li>Tallas: ${sizes.join(' · ')}</li>`}
              <li>
                ¿Dudas con la talla?
                <a href="${BRAND.instagramUrl}" target="_blank" rel="noreferrer">Escríbenos por Instagram${EXT}</a>
              </li>
            </ul>
          </section>
          ${extraDetails
            .map(
              (detail) => `
          <section class="piece-section">
            <div class="piece-section__head"><h2>${esc(detail.label)}</h2></div>
            <ul>${toBullets(detail.value)
              .map((line) => `<li>${esc(line)}</li>`)
              .join('')}</ul>
          </section>`,
            )
            .join('')}
        </div>
      </div>
    </div>

    <nav class="piece-crumbs" aria-label="Ruta de navegación">
      <a href="/" data-link>Inicio</a>
      <span aria-hidden="true">›</span>
      ${
        collection
          ? `<a href="/colecciones" data-link>Colecciones</a>
      <span aria-hidden="true">›</span>
      <a href="/colecciones/${collection.slug}" data-link>${esc(collection.name)}</a>`
          : '<a href="/coleccion" data-link>Colección</a>'
      }
      <span aria-hidden="true">›</span>
      <span aria-current="page">${esc(piece.name)}</span>
    </nav>

    ${related.length ? `<section class="piece-related" aria-labelledby="relacionados">
      <h2 class="piece-related__title" id="relacionados">Relacionados</h2>
      <div class="piece-grid piece-grid--four piece-related__grid">
        ${related.map((item) => pieceCard(item)).join('')}
      </div>
    </section>` : ''}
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
      <p>Tu pedido entró a la fila. Te escribimos por WhatsApp o correo para confirmar el envío.</p>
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

/* ---------------------------------------------------------------- checkout */

/** Cabecera reducida del checkout (como Cole Buxton): logo al centro y bolsa. */
export function checkoutHeader() {
  return `
  <header class="co-header">
    <div class="co-header__inner">
      <a class="co-header__logo" href="/" data-link aria-label="Concept Gallery, ir al inicio">
        <img src="/catalog/brand-1.png" alt="Concept Gallery" width="1176" height="362" />
      </a>
      <a class="co-header__bag" href="/coleccion" data-link aria-label="Volver a la tienda">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true" focusable="false">
          <path d="M5.5 8h13l-1.1 11.2a1.5 1.5 0 0 1-1.5 1.3H8.1a1.5 1.5 0 0 1-1.5-1.3L5.5 8Z" />
          <path d="M9 8V6.4a3 3 0 0 1 6 0V8" />
        </svg>
      </a>
    </div>
  </header>`;
}

const field = ({ name, label, type = 'text', autocomplete, required = true, inputmode, hint, half, optionalTag = true }) => `
  <div class="co-field${half ? ' co-field--half' : ''}" data-field="${name}">
    <input class="co-input" id="co-${name}" name="${name}" type="${type}" placeholder=" "
      ${autocomplete ? `autocomplete="${autocomplete}"` : ''} ${inputmode ? `inputmode="${inputmode}"` : ''}
      ${required ? 'required aria-required="true"' : ''} aria-describedby="co-${name}-error" />
    <label class="co-label" for="co-${name}">${esc(label)}${required || !optionalTag ? '' : ' (opcional)'}</label>
    ${hint ? `<p class="co-hint">${esc(hint)}</p>` : ''}
    <p class="co-error" id="co-${name}-error" data-error-for="${name}"></p>
  </div>`;

/**
 * Página de pago. El resumen se pinta en el navegador (el carrito vive en
 * localStorage); aquí va el esqueleto.
 */
export function checkoutPage() {
  const shipping = SHIPPING_OPTIONS.map(
    (option, index) => `
      <label class="co-option">
        <input type="radio" name="shipping" value="${option.id}" ${index === 0 ? 'checked' : ''} />
        <span class="co-option__text">
          <span class="co-option__title">${esc(option.label)}</span>
          <span class="co-option__note">${esc(option.note)}</span>
        </span>
        <span class="co-option__price">${option.priceCop === null ? 'Por coordinar' : option.priceCop === 0 ? 'Gratis' : formatCop(option.priceCop)}</span>
      </label>`,
  ).join('');

  const payment = PAYMENT_OPTIONS.map(
    (option, index) => `
      <label class="co-option">
        <input type="radio" name="payment" value="${option.id}" ${index === 0 ? 'checked' : ''} />
        <span class="co-option__text">
          <span class="co-option__title">${esc(option.label)}</span>
          <span class="co-option__note">${esc(option.note)}</span>
        </span>
      </label>`,
  ).join('');

  return `
  <div class="co" data-checkout>
    <details class="co-mobile-summary">
      <summary>
        <span class="co-mobile-summary__label">Resumen del pedido
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6" /></svg>
        </span>
        <span class="co-mobile-summary__total" data-co-total>—</span>
      </summary>
      <div class="co-summary__inner" data-co-summary-mobile></div>
    </details>

    <div class="co-main">
      <form class="co-form" data-checkout-form novalidate>
        <h1 class="visually-hidden">Finalizar compra</h1>

        <section class="co-section" aria-labelledby="co-contacto">
          <div class="co-section__head">
            <h2 id="co-contacto">Contacto</h2>
            <a class="co-link" href="/coleccion" data-link>Seguir comprando</a>
          </div>
          ${field({ name: 'email', label: 'Correo electrónico', type: 'email', autocomplete: 'email', inputmode: 'email', hint: 'Para la confirmación del pedido.' })}
          <label class="co-check">
            <input type="checkbox" name="newsletter" />
            <span>Avísame de nuevos lanzamientos</span>
          </label>
        </section>

        <section class="co-section" aria-labelledby="co-entrega">
          <h2 id="co-entrega">Entrega</h2>
          <div class="co-field co-field--static">
            <span class="co-label co-label--static">País</span>
            <span class="co-static">Colombia</span>
          </div>
          <div class="co-row">
            ${field({ name: 'firstName', label: 'Nombre', autocomplete: 'given-name', half: true })}
            ${field({ name: 'lastName', label: 'Apellidos', autocomplete: 'family-name', half: true })}
          </div>
          ${field({ name: 'document', label: 'Cédula', inputmode: 'numeric', required: false, hint: 'La pide la transportadora para entregar.' })}
          <div class="co-address" data-co-address>
            ${field({ name: 'address', label: 'Dirección', autocomplete: 'address-line1' })}
            ${field({ name: 'address2', label: 'Apartamento, casa, barrio', autocomplete: 'address-line2', required: false })}
            <div class="co-row co-row--three">
              ${field({ name: 'city', label: 'Ciudad', autocomplete: 'address-level2' })}
              <div class="co-field co-field--select" data-field="department">
                <select class="co-input" id="co-department" name="department" autocomplete="address-level1" required aria-required="true" aria-describedby="co-department-error">
                  <option value="" selected disabled>Elige</option>
                  ${DEPARTMENTS.map((dep) => `<option value="${esc(dep)}">${esc(dep)}</option>`).join('')}
                </select>
                <label class="co-label co-label--static" for="co-department">Departamento</label>
                <p class="co-error" id="co-department-error" data-error-for="department"></p>
              </div>
              ${field({ name: 'postalCode', label: 'Código postal', autocomplete: 'postal-code', inputmode: 'numeric', required: false, optionalTag: false })}
            </div>
          </div>
          ${field({ name: 'phone', label: 'Celular (WhatsApp)', type: 'tel', autocomplete: 'tel', inputmode: 'tel', hint: 'Por si necesitamos contactarte sobre el pedido.' })}
        </section>

        <section class="co-section" aria-labelledby="co-envio">
          <h2 id="co-envio">Método de envío</h2>
          <div class="co-options" role="radiogroup" aria-labelledby="co-envio">${shipping}</div>
          <p class="co-error" data-error-for="shipping"></p>
        </section>

        <section class="co-section" aria-labelledby="co-pago">
          <h2 id="co-pago">Pago</h2>
          <p class="co-sub">Todas las transacciones son seguras y se procesan en Bold.</p>
          <div class="co-options co-options--pay" role="radiogroup" aria-labelledby="co-pago">${payment}</div>
          <p class="co-error" data-error-for="payment"></p>
          <div class="co-bold-note">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true" focusable="false"><rect x="5" y="10.5" width="14" height="9.5" rx="1.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>
            <span>Al pagar te llevamos a la pasarela segura de Bold para completar el pago. No guardamos datos de tarjetas.</span>
          </div>
        </section>

        <label class="co-field co-field--area" data-field="notes">
          <textarea class="co-input" name="notes" rows="3" maxlength="240" placeholder=" "></textarea>
          <span class="co-label">Notas del pedido (opcional)</span>
        </label>

        <button class="co-pay" type="submit" data-co-pay>Pagar ahora</button>
        <p class="co-status" data-co-status role="status" aria-live="polite"></p>
        <p class="co-legal">Usamos tus datos solo para gestionar y entregar tu pedido. Edición limitada — sin reposición ni descuentos.</p>
      </form>

      <footer class="co-foot">
        <a href="${BRAND.instagramUrl}" target="_blank" rel="noreferrer">Ayuda por Instagram${EXT}</a>
        <span>${BRAND.since} · ${BRAND.city}</span>
      </footer>
    </div>

    <aside class="co-summary" aria-label="Resumen del pedido">
      <div class="co-summary__inner" data-co-summary></div>
    </aside>
  </div>`;
}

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
