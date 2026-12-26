import { getCollection, getPiece, photoByRef, soldOutFor, unitsFor } from './data/catalog.js';
import { pricingFor, formatCop } from './data/pricing.js';
import * as cart from './cart.js';
import { SHIPPING_OPTIONS, shippingFor, validateCheckout } from './data/checkout.js';
import {
  archivePage,
  catalogPage,
  collectionDetailPage,
  collectionsPage,
  cartDrawer,
  checkoutHeader,
  checkoutPage,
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

  if (path === '/checkout') {
    return { key: 'checkout', html: checkoutPage(), title: 'Finalizar compra — Concept Gallery', chrome: 'checkout' };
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

  if (route.key === 'gracias') {
    cart.clear();
    try {
      window.sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
    } catch {
      /* sin almacenamiento */
    }
  }

  const isCheckout = route.chrome === 'checkout';
  document.body.classList.toggle('is-checkout', isCheckout);
  app.innerHTML = `
    <a class="skip-link" href="#contenido">Saltar al contenido</a>
    ${isCheckout ? checkoutHeader() : header(path)}
    <main id="contenido">${route.html}</main>
    ${isCheckout ? '' : footer()}
    ${cartDrawer()}`;

  document.title = route.title;
  updateHeader();
  setupReveal();
  setupGallery();
  setupShopView();
  setupVideos();
  syncCart();
  if (isCheckout) setupCheckout();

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

/** Línea del carrito cuya talla ya no tiene stock (p. ej. guardada antes de agotarse). */
const isSoldOut = (item) => {
  const piece = getPiece(item.slug);
  return Boolean(piece && soldOutFor(piece).includes(item.size));
};

/** «Solo queda 1» cuando la línea llegó al máximo por inventario (no por el tope del carrito). */
const lowStockNote = (item) => {
  const piece = getPiece(item.slug);
  const units = piece ? unitsFor(piece, item.size) : Infinity;
  if (!Number.isFinite(units) || units >= cart.CART_LIMITS.MAX_QTY || item.qty < units) return '';
  return ` · <span class="cart-item__low">${units === 1 ? 'Solo queda 1' : `Solo quedan ${units}`}</span>`;
};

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
      <p class="cart-item__meta">Talla ${item.size}${isSoldOut(item) ? ' · <strong class="cart-item__out">Agotada, quítala para continuar</strong>' : lowStockNote(item)}</p>
      <div class="cart-item__qty">
        <button type="button" data-qty-dec aria-label="Quitar una unidad de ${piece.name}">−</button>
        <span aria-live="polite">${item.qty}</span>
        <button type="button" data-qty-inc aria-label="Añadir una unidad de ${piece.name}"${item.qty >= cart.maxQty(item.slug, item.size) ? ' disabled title="No hay más unidades disponibles"' : ''}>+</button>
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
    if (status) {
      status.textContent =
        result.reason === 'max'
          ? `Ya tienes en el carrito todas las unidades disponibles de la talla ${size}.`
          : result.reason === 'sold_out'
            ? `La talla ${size} está agotada.`
            : 'No pudimos añadirlo. Revisa tu carrito.';
    }
    return;
  }

  if (status) status.textContent = '';
  openCart();
}

/* ---------------------------------------------------------------- checkout */

const CHECKOUT_DRAFT_KEY = 'cg-checkout-draft';

function goToCheckout() {
  const items = cart.getItems();
  const note = document.querySelector('[data-cart-note]');
  if (!items.length) return;

  if (items.some(isSoldOut)) {
    if (note) note.textContent = 'Hay tallas agotadas en tu carrito. Quítalas para continuar.';
    return;
  }

  if (!cart.totals(pricingFor).allPriced) {
    if (note) note.textContent = 'Hay piezas sin precio publicado. Escríbenos por Instagram para cerrar el pedido.';
    return;
  }
  navigate('/checkout');
}

function summaryRow(item) {
  const piece = getPiece(item.slug);
  if (!piece) return '';
  const price = pricingFor(item.slug).priceCop;
  const cover = piece.product?.front ?? photoByRef[piece.photos[0]]?.src;

  return `
  <li class="co-item">
    <span class="co-item__media">
      <img src="${cover}" alt="" loading="lazy" />
      <span class="co-item__qty" aria-label="${item.qty} unidad${item.qty === 1 ? '' : 'es'}">${item.qty}</span>
    </span>
    <span class="co-item__info">
      <span class="co-item__name">${piece.name}</span>
      <span class="co-item__meta">Talla ${item.size}</span>
    </span>
    <span class="co-item__price">${price ? formatCop(price * item.qty) : '—'}</span>
  </li>`;
}

function selectedShipping() {
  const value = document.querySelector('[data-checkout-form] input[name="shipping"]:checked')?.value;
  return shippingFor(value) ?? SHIPPING_OPTIONS[0];
}

/** Pinta el resumen (escritorio y móvil) con el carrito y el envío elegido. */
function syncCheckout() {
  const summaries = document.querySelectorAll('[data-co-summary], [data-co-summary-mobile]');
  if (!summaries.length) return;

  const items = cart.getItems();
  const totals = cart.totals(pricingFor);
  const shipping = selectedShipping();
  const shippingCost = shipping.priceCop ?? 0;
  const total = totals.amount + shippingCost;
  const count = cart.count();

  const html = items.length
    ? `
      <ul class="co-items">${items.map(summaryRow).join('')}</ul>
      <dl class="co-totals">
        <div><dt>Subtotal · ${count} ${count === 1 ? 'pieza' : 'piezas'}</dt><dd>${formatCop(totals.amount)}</dd></div>
        <div><dt>Envío</dt><dd>${shipping.priceCop === null ? 'Por coordinar' : shipping.priceCop === 0 ? 'Gratis' : formatCop(shipping.priceCop)}</dd></div>
        <div class="co-totals__total"><dt>Total</dt><dd><small>COP</small> ${formatCop(total)}</dd></div>
      </dl>`
    : `
      <div class="co-empty">
        <p>Tu carrito está vacío.</p>
        <a class="co-link" href="/coleccion" data-link>Ver la colección</a>
      </div>`;

  summaries.forEach((node) => {
    node.innerHTML = html;
  });
  document.querySelectorAll('[data-co-total]').forEach((node) => {
    node.textContent = items.length ? formatCop(total) : '—';
  });

  const pay = document.querySelector('[data-co-pay]');
  if (pay && !pay.dataset.busy) {
    pay.disabled = !items.length || !totals.allPriced;
    pay.textContent = items.length ? `Pagar ahora · ${formatCop(total)}` : 'Pagar ahora';
  }

  const address = document.querySelector('[data-co-address]');
  if (address) {
    address.hidden = !shipping.needsAddress;
    address.querySelectorAll('input, select').forEach((input) => {
      input.disabled = !shipping.needsAddress;
    });
  }
}

const readCheckoutForm = (form) => {
  const data = new FormData(form);
  const value = (name) => String(data.get(name) ?? '');
  return {
    shipping: value('shipping'),
    payment: value('payment'),
    customer: {
      email: value('email'),
      firstName: value('firstName'),
      lastName: value('lastName'),
      document: value('document'),
      phone: value('phone'),
      address: value('address'),
      address2: value('address2'),
      city: value('city'),
      department: value('department'),
      postalCode: value('postalCode'),
      notes: value('notes'),
      newsletter: data.get('newsletter') === 'on',
    },
  };
};

function showCheckoutErrors(form, errors) {
  form.querySelectorAll('[data-error-for]').forEach((node) => {
    node.textContent = errors[node.dataset.errorFor] ?? '';
  });
  form.querySelectorAll('[data-field]').forEach((wrap) => {
    const invalid = Boolean(errors[wrap.dataset.field]);
    wrap.classList.toggle('is-invalid', invalid);
    wrap.querySelector('input, select')?.setAttribute('aria-invalid', String(invalid));
  });
  const first = Object.keys(errors)[0];
  const target = first && form.querySelector(`[name="${first}"]`);
  if (target) {
    target.focus({ preventScroll: true });
    target.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }
}

/** Borrador del formulario en la sesión (no en localStorage: son datos personales). */
function saveDraft(form) {
  try {
    const { customer, shipping, payment } = readCheckoutForm(form);
    window.sessionStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify({ customer, shipping, payment }));
  } catch {
    /* sin almacenamiento */
  }
}

function restoreDraft(form) {
  try {
    const draft = JSON.parse(window.sessionStorage.getItem(CHECKOUT_DRAFT_KEY) ?? 'null');
    if (!draft) return;
    for (const [name, value] of Object.entries(draft.customer ?? {})) {
      const input = form.elements.namedItem(name);
      if (!input || typeof input.value === 'undefined') continue;
      if (input.type === 'checkbox') input.checked = value === true;
      else input.value = value;
    }
    for (const group of ['shipping', 'payment']) {
      const radio = form.querySelector(`input[name="${group}"][value="${draft[group]}"]`);
      if (radio) radio.checked = true;
    }
  } catch {
    /* borrador dañado: se ignora */
  }
}

function setupCheckout() {
  const form = document.querySelector('[data-checkout-form]');
  if (!form) return;

  restoreDraft(form);
  syncCheckout();

  form.addEventListener('change', (event) => {
    if (event.target.name === 'shipping') syncCheckout();
    saveDraft(form);
  });
  form.addEventListener('input', (event) => {
    const wrap = event.target.closest('[data-field]');
    if (wrap?.classList.contains('is-invalid')) {
      wrap.classList.remove('is-invalid');
      const error = form.querySelector(`[data-error-for="${wrap.dataset.field}"]`);
      if (error) error.textContent = '';
    }
    saveDraft(form);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitCheckout(form);
  });
}

async function submitCheckout(form) {
  const items = cart.getItems();
  const status = form.querySelector('[data-co-status]');
  const pay = form.querySelector('[data-co-pay]');
  if (!items.length) return;

  const payload = readCheckoutForm(form);
  const check = validateCheckout(payload);
  showCheckoutErrors(form, check.errors);
  if (!check.ok) {
    if (status) status.textContent = 'Revisa los campos marcados.';
    return;
  }

  pay.dataset.busy = '1';
  pay.disabled = true;
  pay.textContent = 'Abriendo Bold…';
  if (status) status.textContent = '';

  try {
    const response = await fetch('/api/bold/link', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...payload, items: items.map(({ slug, size, qty }) => ({ slug, size, qty })) }),
    });
    const data = await response.json().catch(() => ({}));

    if (response.status === 422 && data.errors) {
      showCheckoutErrors(form, data.errors);
      throw new Error('Revisa los campos marcados.');
    }
    if (!response.ok || !data.url) {
      throw new Error(
        data.error === 'bold_not_configured'
          ? 'El pago aún no está configurado. Escríbenos por Instagram.'
          : data.error === 'price_missing'
            ? 'Hay una pieza sin precio.'
            : data.message ?? 'No pudimos abrir el pago. Intenta de nuevo.',
      );
    }

    window.location.href = data.url;
  } catch (error) {
    delete pay.dataset.busy;
    syncCheckout();
    if (status) status.textContent = error.message;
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
    const units = Number(sizeOption.dataset.units);
    const low = units === 1 ? ' · Última unidad' : units > 1 && units <= 3 ? ` · Quedan ${units}` : '';
    if (label) label.textContent = `Talla: ${sizeOption.dataset.size}${low}`;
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
    goToCheckout();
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

// el carrito no deja pedir más unidades de las que hay en el inventario
cart.setLimit((slug, size) => {
  const piece = getPiece(slug);
  return piece ? unitsFor(piece, size) : 0;
});

cart.subscribe(() => {
  syncCart();
  syncCheckout();
});
render();

// Enlaces internos con hash desde otra página.
window.addEventListener('load', () => {
  if (window.location.hash && parsePath() === '/') scrollToSelector(window.location.hash);
});
