import { getCollection, getPiece, photoByRef } from './data/catalog.js';
import { pricingFor, formatCop } from './data/pricing.js';
import * as cart from './cart.js';
import {
  archivePage,
  catalogPage,
  collectionDetailPage,
  collectionsPage,
  cartDrawer,
  footer,
  header,
  homePage,
  notFoundPage,
  pieceImages,
  piecePage,
  thanksPage,
} from './views.js';

const app = document.getElementById('app');

/* ---------------------------------------------------------------- rutas */

const parsePath = () => {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return path;
};

const resolve = (path) => {
  if (path === '/') return { key: 'home', html: homePage(), title: 'Concept Gallery — Not For Resale' };

  if (path === '/colecciones') {
    return { key: 'colecciones', html: collectionsPage(), title: 'Colecciones — Concept Gallery' };
  }

  const collectionMatch = path.match(/^\/colecciones\/([a-z0-9-]+)$/);
  if (collectionMatch) {
    const collection = getCollection(collectionMatch[1]);
    if (collection) {
      return {
        key: 'coleccion',
        html: collectionDetailPage(collection),
        title: `${collection.name} — Concept Gallery`,
      };
    }
  }

  if (path === '/catalogo' || path === '/coleccion') {
    return { key: 'catalogo', html: catalogPage(), title: 'Colección — Concept Gallery' };
  }

  if (path === '/archivo') {
    return { key: 'archivo', html: archivePage(), title: 'Archivo — Concept Gallery' };
  }

  if (path === '/gracias') {
    return { key: 'gracias', html: thanksPage(), title: 'Gracias — Concept Gallery' };
  }

  const pieceMatch = path.match(/^\/pieza\/([a-z0-9-]+)$/);
  if (pieceMatch) {
    const piece = getPiece(pieceMatch[1]);
    if (piece) {
      return { key: 'pieza', html: piecePage(piece), title: `${piece.name} — Concept Gallery` };
    }
  }

  return { key: '404', html: notFoundPage(), title: '404 — Concept Gallery' };
};

/* ---------------------------------------------------------------- render */

let observer;
let closeLightbox = null;

function setupReveal() {
  const targets = document.querySelectorAll(
    '.section-head, .piece-card, .gallery-two figure, .manifesto__body, .manifesto__aside',
  );

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach((element) => element.classList.add('is-visible'));
    return;
  }

  observer?.disconnect();
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
  );

  targets.forEach((element) => {
    element.setAttribute('data-reveal', '');
    observer.observe(element);
  });
}

function updateHeader() {
  const el = document.getElementById('site-header');
  if (!el) return;
  const onHero = parsePath() === '/' && window.scrollY < 40;

  // solo toca el DOM cuando el estado cambia (evita trabajo por cada pixel)
  // (un header recién renderizado no tiene ninguna de las dos clases)
  if (el.classList.contains('is-light') === onHero && el.classList.contains('is-solid') === !onHero) return;

  el.classList.toggle('is-light', onHero);
  el.classList.toggle('is-solid', !onHero);
}

function closeMobileNav() {
  const nav = document.getElementById('mobile-nav');
  const burger = document.getElementById('burger');
  if (!nav || !burger) return;
  nav.classList.remove('is-open');
  burger.setAttribute('aria-expanded', 'false');
  burger.setAttribute('aria-label', 'Abrir menú');
  window.setTimeout(() => {
    if (!nav.classList.contains('is-open')) nav.hidden = true;
  }, 400);
}

function render({ scrollToHash } = {}) {
  const path = parsePath();
  const route = resolve(path);

  closeMobileNav();
  closeLightbox?.();
  closeCart();

  if (route.key === 'gracias') cart.clear();

  app.innerHTML = `
    <a class="skip-link" href="#contenido">Saltar al contenido</a>
    ${header(path)}
    <main id="contenido">${route.html}</main>
    ${footer()}
    ${cartDrawer()}`;

  document.title = route.title;
  updateHeader();
  setupReveal();
  setupGallery();
  setupShopView();
  setupVideos();
  syncCart();

  if (scrollToHash) {
    window.requestAnimationFrame(() => scrollToSelector(scrollToHash));
  } else {
    window.scrollTo(0, 0);
  }
}

/** Vista de las prendas de una colección: «product» (sample) o «model». Se recuerda en la sesión. */
const SHOP_VIEW_KEY = 'cg-shop-view';

function setShopView(view) {
  const grid = document.querySelector('.shop-grid[data-view]');
  if (!grid) return;
  grid.dataset.view = view;
  document.querySelectorAll('[data-view-toggle]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.viewToggle === view));
  });
}

function setupShopView() {
  let saved = null;
  try {
    saved = window.sessionStorage.getItem(SHOP_VIEW_KEY);
  } catch {
    /* almacenamiento bloqueado: se queda en «product» */
  }
  if (saved === 'model' || saved === 'product') setShopView(saved);
}

/** Videos de colección: sin movimiento si la persona lo pidió en su sistema. */
function setupVideos() {
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('main video[autoplay]').forEach((video) => {
    video.removeAttribute('autoplay');
    video.pause();
  });
}

/** En móvil la galería de la ficha es un carrusel horizontal: el contador sigue a la foto visible. */
function setupGallery() {
  const gallery = document.querySelector('[data-gallery]');
  const counter = document.querySelector('[data-gallery-index]');
  if (!gallery || !counter) return;

  let frame = 0;
  gallery.addEventListener(
    'scroll',
    () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const slide = gallery.firstElementChild?.getBoundingClientRect().width || gallery.clientWidth;
        const index = Math.round(gallery.scrollLeft / Math.max(slide, 1));
        counter.textContent = String(index + 1);
      });
    },
    { passive: true },
  );
}

function scrollToSelector(selector) {
  const target = document.querySelector(selector);
  if (!target) return;
  const top = target.getBoundingClientRect().top + window.scrollY - 60;
  window.scrollTo({ top, behavior: 'smooth' });
}

/* ---------------------------------------------------------------- carrito */

function cartRow(item) {
  const piece = getPiece(item.slug);
  if (!piece) return '';

  const pricing = pricingFor(item.slug);
  const cover = photoByRef[piece.photos[0]];
  const lineTotal = pricing.priceCop ? pricing.priceCop * item.qty : null;

  return `
  <article class="cart-item" data-line="${item.slug}::${item.size}" data-slug="${item.slug}" data-size="${item.size}">
    <a class="cart-item__media" href="/pieza/${item.slug}" data-link tabindex="-1" aria-hidden="true">
      <img src="${cover.src}" alt="" loading="lazy" />
    </a>
    <div class="cart-item__info">
      <p class="cart-item__name">${piece.name}</p>
      <p class="cart-item__meta">Talla ${item.size}</p>
      <div class="cart-item__qty">
        <button type="button" data-qty-dec aria-label="Quitar una unidad de ${piece.name}">−</button>
        <span aria-live="polite">${item.qty}</span>
        <button type="button" data-qty-inc aria-label="Añadir una unidad de ${piece.name}">+</button>
      </div>
    </div>
    <div class="cart-item__right">
      <span class="cart-item__price">${lineTotal ? formatCop(lineTotal) : '—'}</span>
      <button type="button" class="cart-item__remove" data-cart-remove>Quitar</button>
    </div>
  </article>`;
}

function syncCart() {
  document.querySelectorAll('[data-cart-count]').forEach((node) => {
    const total = cart.count();
    node.textContent = String(total);
    node.hidden = total === 0;
  });

  const container = document.querySelector('[data-cart-items]');
  const totalNode = document.querySelector('[data-cart-total]');
  const note = document.querySelector('[data-cart-note]');
  const checkoutButton = document.querySelector('[data-cart-checkout]');
  const foot = document.querySelector('.cart-drawer__foot');

  if (!container) return;

  const items = cart.getItems();

  if (foot) foot.hidden = items.length === 0;
  container.innerHTML = items.length
    ? items.map(cartRow).join('')
    : `<div class="cart-empty">
        <p class="cart-empty__title">Tu carrito está vacío</p>
        <p class="cart-empty__note">¿No encuentras tu talla? Escríbenos por Instagram.</p>
        <button class="buy-button cart-empty__cta" type="button" data-cart-continue>Seguir comprando</button>
      </div>`;

  const totals = cart.totals(pricingFor);

  if (totalNode) totalNode.textContent = totals.allPriced ? formatCop(totals.amount) : '—';

  if (checkoutButton) {
    checkoutButton.disabled = items.length === 0 || !totals.allPriced;
  }

  if (note) {
    if (!items.length) note.textContent = '';
    else if (totals.missing > 0) note.textContent = 'Hay piezas sin precio publicado. Escríbenos por Instagram para cerrar el pedido.';
    else note.textContent = 'Envío y entrega se confirman por Instagram después del pago.';
  }
}

function openCart() {
  const drawer = document.getElementById('cart-drawer');
  const overlay = document.querySelector('[data-cart-overlay]');
  if (!drawer || !overlay) return;

  overlay.hidden = false;
  window.requestAnimationFrame(() => {
    drawer.classList.add('is-open');
    overlay.classList.add('is-open');
  });
  drawer.setAttribute('aria-hidden', 'false');
  drawer.inert = false;
  document.body.style.overflow = 'hidden';
  drawer.querySelector('[data-cart-close]')?.focus();
}

function closeCart() {
  const drawer = document.getElementById('cart-drawer');
  const overlay = document.querySelector('[data-cart-overlay]');
  if (!drawer || !overlay) return;

  drawer.classList.remove('is-open');
  overlay.classList.remove('is-open');
  drawer.setAttribute('aria-hidden', 'true');
  drawer.inert = true;
  document.body.style.overflow = '';
  window.setTimeout(() => {
    if (!overlay.classList.contains('is-open')) overlay.hidden = true;
  }, 350);
}

function addToCart(slug) {
  const status = document.querySelector('[data-buy-status]');
  const selected = document.querySelector('.size-option.is-active');
  const size = selected?.dataset.size;

  if (!size) {
    if (status) status.textContent = 'Elige una talla antes de continuar.';
    const sizes = document.querySelector('.sizes__options');
    if (typeof sizes?.scrollIntoView === 'function') {
      sizes.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    return;
  }

  const result = cart.add({ slug, size, qty: 1 });

  if (!result.ok) {
    if (status) status.textContent = 'No pudimos añadirlo. Revisa tu carrito.';
    return;
  }

  if (status) status.textContent = '';
  openCart();
}

async function checkoutCart() {
  const items = cart.getItems();
  const note = document.querySelector('[data-cart-note]');
  const button = document.querySelector('[data-cart-checkout]');

  if (!items.length) return;

  const totals = cart.totals(pricingFor);
  if (!totals.allPriced) {
    if (note) note.textContent = 'Hay piezas sin precio publicado. Escríbenos por Instagram para cerrar el pedido.';
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = 'Abriendo pago…';
  }
  if (note) note.textContent = '';

  try {
    const response = await fetch('/api/bold/link', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ items: items.map(({ slug, size, qty }) => ({ slug, size, qty })) }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.url) {
      const message =
        data.error === 'price_missing'
          ? 'Hay una pieza sin precio.'
          : data.error === 'bold_not_configured'
            ? 'El pago aún no está configurado. Escríbenos por Instagram.'
            : 'No pudimos abrir el pago. Intenta de nuevo.';
      throw new Error(message);
    }

    window.location.href = data.url;
  } catch (error) {
    if (button) {
      button.disabled = false;
      button.textContent = 'Finalizar compra';
    }
    if (note) note.textContent = error.message;
  }
}

/* ---------------------------------------------------------------- lightbox */

function openLightbox(startIndex) {
  const photos = Object.values(photoByRef);
  let index = startIndex;
  const trigger = document.activeElement;

  const element = document.createElement('div');
  element.className = 'lightbox';
  element.setAttribute('role', 'dialog');
  element.setAttribute('aria-modal', 'true');
  element.setAttribute('aria-label', 'Visor de archivo');
  document.body.appendChild(element);
  document.body.style.overflow = 'hidden';

  const paint = () => {
    const photo = photos[index];
    const isVideo = photo.ref.includes('VIDEO');
    element.innerHTML = `
      <div class="lightbox__bar">
        <span>${String(index + 1).padStart(2, '0')} / ${photos.length}</span>
        <span>${photo.ref}${isVideo ? ' · vídeo' : ''}</span>
        <button class="lightbox__btn" type="button" data-close>Cerrar ✕</button>
      </div>
      <div class="lightbox__img"><img src="${photo.src}" alt="${photo.alt.replace(/"/g, '&quot;')}" /></div>
      <div class="lightbox__nav">
        <button class="lightbox__btn" type="button" data-prev>← Anterior</button>
        <span>${photo.alt.slice(0, 70)}${photo.alt.length > 70 ? '…' : ''}</span>
        <button class="lightbox__btn" type="button" data-next>Siguiente →</button>
      </div>`;
  };

  paint();
  element.querySelector('[data-close]')?.focus();

  const step = (delta) => {
    index = (index + delta + photos.length) % photos.length;
    paint();
  };

  const onKey = (event) => {
    if (event.key === 'Escape') close();
    if (event.key === 'ArrowRight') step(1);
    if (event.key === 'ArrowLeft') step(-1);
  };

  const close = () => {
    element.remove();
    document.body.style.overflow = '';
    document.removeEventListener('keydown', onKey);
    closeLightbox = null;
    if (trigger instanceof HTMLElement) trigger.focus();
  };

  closeLightbox = close;
  document.addEventListener('keydown', onKey);

  element.addEventListener('click', (event) => {
    const target = event.target.closest('[data-close], [data-prev], [data-next]');
    if (target?.hasAttribute('data-close')) close();
    else if (target?.hasAttribute('data-prev')) step(-1);
    else if (target?.hasAttribute('data-next')) step(1);
    else if (event.target === element) close();
  });
}

/* ---------------------------------------------------------------- zoom de la ficha */

/**
 * Visor de la ficha: diálogo claro a pantalla completa con todas las fotos
 * de la pieza a lo ancho, una debajo de otra, y una columna de miniaturas
 * que marca la foto visible y salta a cualquiera.
 */
function openZoom(startIndex, piece) {
  const photos = pieceImages(piece);
  const trigger = document.activeElement;
  const escAttr = (value) => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

  const dialog = document.createElement('dialog');
  dialog.className = 'zoom';
  dialog.setAttribute('aria-label', `Fotos de ${piece.name}`);
  dialog.innerHTML = `
    <button class="zoom__close" type="button" data-zoom-close aria-label="Cerrar">
      <svg viewBox="0 0 14 14" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true" focusable="false">
        <path d="M12 2 2 12M2 2l10 10" />
      </svg>
    </button>
    <nav class="zoom__thumbs" aria-label="Miniaturas">
      ${photos
        .map(
          (photo, index) => `
        <button class="zoom__thumb" type="button" data-zoom-thumb="${index}" aria-label="Ir a la foto ${index + 1} de ${photos.length}">
          <img src="${escAttr(photo.src)}" alt="" loading="lazy" decoding="async" />
        </button>`,
        )
        .join('')}
    </nav>
    <div class="zoom__track">
      ${photos
        .map(
          (photo, index) => `
        <figure class="zoom__item" data-zoom-item="${index}">
          <img src="${escAttr(photo.src)}" alt="${escAttr(photo.alt)}" decoding="async" />
        </figure>`,
        )
        .join('')}
    </div>`;

  document.body.appendChild(dialog);
  document.documentElement.style.overflow = 'hidden';

  const items = [...dialog.querySelectorAll('[data-zoom-item]')];
  const thumbs = [...dialog.querySelectorAll('[data-zoom-thumb]')];

  const markActive = (index) => {
    thumbs.forEach((thumb, i) => {
      thumb.classList.toggle('is-active', i === index);
      if (i === index) thumb.setAttribute('aria-current', 'true');
      else thumb.removeAttribute('aria-current');
    });
  };

  // la foto que cruza la línea media de la pantalla es la activa
  const watcher =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) markActive(Number(entry.target.dataset.zoomItem));
            });
          },
          { root: dialog, rootMargin: '-50% 0px -50% 0px' },
        )
      : null;
  items.forEach((item) => watcher?.observe(item));

  const goTo = (index, behavior = 'smooth') => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    dialog.scrollTo({ top: items[index].offsetTop, behavior: reduce ? 'auto' : behavior });
    markActive(index);
  };

  const close = () => {
    watcher?.disconnect();
    if (dialog.open) dialog.close();
    dialog.remove();
    document.documentElement.style.overflow = '';
    closeLightbox = null;
    if (trigger instanceof HTMLElement) trigger.focus();
  };

  closeLightbox = close;

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault(); // Esc: cerramos nosotros para limpiar
    close();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target.closest('[data-zoom-close]')) {
      close();
      return;
    }
    const thumb = event.target.closest('[data-zoom-thumb]');
    if (thumb) goTo(Number(thumb.dataset.zoomThumb));
  });

  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');

  dialog.querySelector('[data-zoom-close]')?.focus({ preventScroll: true });
  requestAnimationFrame(() => goTo(startIndex, 'auto'));
}

/* ---------------------------------------------------------------- eventos */

function navigate(href, { keepHash = false } = {}) {
  const url = new URL(href, window.location.origin);
  const samePage = url.pathname === window.location.pathname;

  closeCart();
  if (!samePage) window.history.pushState({}, '', url.pathname);
  render({ scrollToHash: keepHash ? url.hash : undefined });
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a');

  if (link?.hasAttribute('data-link')) {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    navigate(link.getAttribute('href'));
    return;
  }

  if (link?.hasAttribute('data-scroll')) {
    event.preventDefault();
    const url = new URL(link.getAttribute('href'), window.location.origin);
    const samePage = url.pathname === parsePath();

    if (samePage) scrollToSelector(url.hash || '#contenido');
    else navigate(link.getAttribute('href'), { keepHash: true });
    return;
  }

  const viewToggle = event.target.closest('[data-view-toggle]');
  if (viewToggle) {
    const view = viewToggle.dataset.viewToggle;
    setShopView(view);
    try {
      window.sessionStorage.setItem(SHOP_VIEW_KEY, view);
    } catch {
      /* sin almacenamiento: solo cambia en esta página */
    }
    return;
  }

  const burger = event.target.closest('#burger');
  if (burger) {
    const nav = document.getElementById('mobile-nav');
    if (!nav) return;
    const open = burger.getAttribute('aria-expanded') === 'true';
    burger.setAttribute('aria-expanded', String(!open));
    burger.setAttribute('aria-label', open ? 'Abrir menú' : 'Cerrar menú');
    if (open) closeMobileNav();
    else {
      nav.hidden = false;
      window.requestAnimationFrame(() => nav.classList.add('is-open'));
    }
    return;
  }

  const sizeOption = event.target.closest('.size-option');
  if (sizeOption) {
    const group = sizeOption.closest('.sizes__options');
    group?.querySelectorAll('[data-size]').forEach((option) => {
      const active = option === sizeOption;
      option.classList.toggle('is-active', active);
      option.setAttribute('aria-checked', String(active));
    });
    const label = document.querySelector('[data-size-label]');
    if (label) label.textContent = `Talla: ${sizeOption.dataset.size}`;
    const status = document.querySelector('[data-buy-status]');
    if (status) status.textContent = '';
    return;
  }

  const addButton = event.target.closest('[data-add-to-cart]');
  if (addButton) {
    addToCart(addButton.dataset.addToCart);
    return;
  }

  if (event.target.closest('[data-cart-open]')) {
    openCart();
    return;
  }

  if (event.target.closest('[data-cart-continue]')) {
    closeCart();
    navigate('/catalogo');
    return;
  }

  if (event.target.closest('[data-cart-close]') || event.target.matches('[data-cart-overlay]')) {
    closeCart();
    return;
  }

  const line = event.target.closest('.cart-item');
  if (line) {
    const { slug, size } = line.dataset;

    if (event.target.closest('[data-qty-inc]')) {
      cart.setQty(slug, size, Number(line.querySelector('.cart-item__qty span').textContent) + 1);
      return;
    }
    if (event.target.closest('[data-qty-dec]')) {
      cart.setQty(slug, size, Number(line.querySelector('.cart-item__qty span').textContent) - 1);
      return;
    }
    if (event.target.closest('[data-cart-remove]')) {
      cart.remove(slug, size);
      return;
    }
  }

  if (event.target.closest('[data-cart-checkout]')) {
    checkoutCart();
    return;
  }

  const filter = event.target.closest('[data-filter]');
  if (filter) {
    const value = filter.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach((button) => {
      button.classList.toggle('is-active', button === filter);
    });
    document.querySelectorAll('.archive-item').forEach((item) => {
      const matches = value === 'todas' || item.dataset.piece === value;
      item.style.display = matches ? '' : 'none';
    });
    return;
  }

  const archiveItem = event.target.closest('.archive-item');
  if (archiveItem) {
    openLightbox(Number(archiveItem.dataset.index));
    return;
  }

  const zoom = event.target.closest('[data-zoom]');
  if (zoom) {
    const piece = getPiece(parsePath().split('/').pop());
    if (piece) openZoom(Number(zoom.dataset.zoom), piece);
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const drawer = document.getElementById('cart-drawer');
  if (drawer?.classList.contains('is-open')) closeCart();
});

window.addEventListener('scroll', updateHeader, { passive: true });

window.addEventListener('popstate', () => render());

/* ---------------------------------------------------------------- arranque */

cart.subscribe(syncCart);
render();

// Enlaces internos con hash desde otra página.
window.addEventListener('load', () => {
  if (window.location.hash && parsePath() === '/') scrollToSelector(window.location.hash);
});
