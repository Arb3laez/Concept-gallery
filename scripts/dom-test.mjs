import { parseHTML } from 'linkedom';
import { STOCK } from '../src/data/stock.js';

// stock de prueba (en memoria): no depende del inventario real
for (const slug of Object.keys(STOCK)) delete STOCK[slug];
STOCK.vida = { S: false, M: true, L: false };
STOCK['basica-blanca'] = { S: false, M: false, L: false };

let nonce = 0;

function makeWindow(path) {
  const { window } = parseHTML(
    `<!doctype html><html lang="es"><head><title>x</title></head><body><div id="app"></div></body></html>`,
  );

  const set = (key, value) => {
    Object.defineProperty(window, key, { value, writable: true, configurable: true });
  };

  set('location', { pathname: path, hash: '', origin: 'http://127.0.0.1:5178' });
  set('history', { pushState: () => {}, replaceState: () => {} });
  set('scrollTo', () => {});
  set('requestAnimationFrame', (cb) => setTimeout(cb, 0));
  set('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));

  class IO {
    constructor(cb) {
      this.cb = cb;
    }
    observe(el) {
      this.cb([{ isIntersecting: true, target: el }], this);
    }
    unobserve() {}
    disconnect() {}
  }

  set('IntersectionObserver', IO);
  set('addEventListener', () => {});
  set('removeEventListener', () => {});

  return window;
}

async function load(path) {
  const window = makeWindow(path);

  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.HTMLElement = window.HTMLElement;
  globalThis.Node = window.Node;
  globalThis.IntersectionObserver = window.IntersectionObserver;
  globalThis.requestAnimationFrame = window.requestAnimationFrame;

  nonce += 1;
  await import(`../src/app.js?route=${nonce}`);

  // deja correr el RAF del render
  await new Promise((resolve) => setTimeout(resolve, 10));
  return window.document;
}

const cases = [
  { path: '/pieza/vida', title: 'Tallas agotadas', check: (d) => d.querySelectorAll('.size-option.is-sold-out[disabled]').length === 2 && d.querySelector('.size-option[data-size="M"]:not([disabled])') !== null && d.querySelector('[data-add-to-cart="vida"]') !== null && d.querySelector('.stock-row__left')?.textContent.includes('Disponible en M') },
  { path: '/pieza/basica-blanca', title: 'Pieza agotada', check: (d) => d.querySelectorAll('.size-option[disabled]').length === 3 && d.querySelector('[data-add-to-cart]') === null && d.querySelector('.buy-button--sold-out[disabled]')?.textContent.trim() === 'Agotado' },
  { path: '/', title: 'Inicio', check: (d) => d.querySelectorAll('.piece-card').length === 8 && d.querySelector('.hero__badge')?.textContent.includes('4 conceptos') && d.querySelector('[data-cart-checkout]') !== null && d.querySelector('[data-cart-open]') !== null && d.querySelector('#cart-drawer').hasAttribute('inert') },
  { path: '/coleccion', title: 'Colección', check: (d) => d.querySelectorAll('.piece-card').length === 8 && d.querySelector('.piece-card__concept') !== null },
  { path: '/catalogo', title: 'Catálogo (alias)', check: (d) => d.querySelectorAll('.piece-card').length === 8 },
  { path: '/archivo', title: 'Archivo', check: (d) => d.querySelectorAll('.archive-item').length === 37 && d.querySelectorAll('[data-filter]').length === 10 },
  { path: '/colecciones', title: 'Colecciones', check: (d) => d.querySelectorAll('.collection-card').length === 4 && d.querySelectorAll('.collection-card__bar').length === 4 && d.querySelectorAll('.collection-card__tag').length === 1 },
  { path: '/colecciones/variety', title: 'Detalle Variety', check: (d) => d.querySelector('.capsule-hero') !== null && d.querySelector('h1')?.textContent.trim() === 'Variety' && d.querySelectorAll('a.shop-card[href^="/pieza/"]').length === 4 && d.querySelectorAll('.shop-card [src*="espalda"]').length === 0 && d.querySelector('a.shop-card[href="/pieza/archive-sample-tee"]') !== null && d.querySelectorAll('.shop-card [src*="espalda"]').length === 0 && d.querySelectorAll('.ig-post').length === 1 && d.querySelectorAll('.ig-post__photos img').length === 4 },
  { path: '/colecciones/climax', title: 'Detalle Climax', check: (d) => d.querySelectorAll('.shop-card').length === 8 && d.querySelectorAll('a.shop-card[href^="/pieza/"]').length === 8 && d.querySelector('a.shop-card[href="/pieza/vida-mujer"]') !== null && d.querySelector('a.shop-card[href="/pieza/paz-mujer"]') !== null && d.querySelectorAll('.shop-card--no-sample').length === 0 && d.querySelectorAll('.shop-card [src*="espalda"]').length === 0 && d.querySelector('.shop-grid[data-view="product"]') !== null && d.querySelector('[data-view-toggle="model"][aria-pressed="false"]') !== null && d.querySelector('a[href="/coleccion"]') !== null && d.querySelectorAll('.ig-post').length === 5 && d.querySelectorAll('.ig-post__photos img').length === 22 },
  { path: '/colecciones/private-show', title: 'Detalle Private Show', check: (d) => d.querySelectorAll('a.shop-card[href^="/pieza/private-show-"]').length === 5 && d.querySelectorAll('.shop-card [src*="espalda"]').length === 0 && d.querySelectorAll('.shop-card--no-sample').length === 0 && d.querySelectorAll('.shop-card__sizes').length === 0 && d.querySelectorAll('.ig-post__photos img').length === 17 && d.querySelector('[src*="private-show-13-12-2024-05"]') === null },
  { path: '/pieza/private-show-advisory', title: 'Pieza de archivo', check: (d) => d.querySelector('h1')?.textContent.trim() === 'Advisory Black Tee' && d.querySelectorAll('.piece-media__item').length === 3 && d.querySelector('.piece-media img[src*="espalda"]') === null && d.querySelector('[data-add-to-cart]') === null && d.querySelector('[data-sizes]') === null && d.querySelector('a[href="/colecciones/private-show"]') !== null && d.querySelectorAll('.piece-related .piece-card').length === 4 },
  { path: '/colecciones/love-and-friendship', title: 'Detalle Love N Friendship', check: (d) => d.querySelectorAll('a.shop-card[href^="/pieza/"]').length === 2 && d.querySelector('.shop-card__name')?.textContent === 'Red Heart Tee' && d.querySelectorAll('.shop-card [src*="espalda"]').length === 0 && d.querySelectorAll('.ig-post__photos img').length === 6 },
  { path: '/pieza/amor', title: 'Pieza Amor', check: (d) =>
      // producto + 4 fotos de campaña (número par para la cuadrícula 2×2)
      d.querySelectorAll('.piece-media figure').length === 5 &&
      d.querySelectorAll('.piece-media [data-zoom]').length === 5 &&
      d.querySelectorAll('.piece-media img[src^="/products/"]').length === 1 &&
      d.querySelector('.piece-media img[fetchpriority="high"]')?.getAttribute('src') === '/products/amor-frente.jpg' &&
      d.querySelectorAll('[data-size]').length === 3 &&
      d.querySelectorAll('.piece-section').length === 4 &&
      d.querySelector('.piece-buy #talla-y-ajuste') !== null &&
      d.querySelector('.piece-buy__concept') !== null &&
      d.querySelector('.piece-concept__text') !== null &&
      d.querySelector('.piece-crumbs [aria-current="page"]')?.textContent.trim() === 'Amor' },
  { path: '/pieza/alma', title: 'Pieza Alma', check: (d) =>
      d.querySelectorAll('.piece-media figure').length === 3 &&
      d.querySelectorAll('.piece-media img[src^="/products/"]').length === 1 &&
      d.querySelectorAll('[data-size]').length === 3 },
  { path: '/pieza/basica-negra', title: 'Pieza Básica Negra', check: (d) =>
      d.querySelectorAll('.piece-related .piece-card').length === 4 &&
      d.querySelector('.piece-related a[href="/pieza/basica-negra"]') === null },
  { path: '/checkout', title: 'Checkout', check: (d) =>
      d.querySelector('[data-checkout-form]') !== null &&
      d.querySelector('.co-header') !== null &&
      d.querySelector('.site-footer') === null &&
      d.querySelectorAll('input[name="shipping"]').length === 2 &&
      d.querySelectorAll('input[name="payment"]').length === 4 &&
      d.querySelectorAll('#co-department option').length === 34 &&
      // carrito vacío: resumen vacío y el pago bloqueado
      d.querySelector('[data-co-summary] .co-empty') !== null &&
      d.querySelector('[data-co-pay]')?.disabled === true &&
      // ningún campo de tarjeta: el pago se completa en Bold
      d.querySelector('input[autocomplete^="cc-"]') === null },
  { path: '/capsula/amor', title: 'Cápsula obsoleta', check: (d) => d.querySelector('.notfound') !== null },
  { path: '/no-existe', title: '404', check: (d) => d.querySelector('.notfound') !== null },
];

let failures = 0;

for (const testCase of cases) {
  try {
    const document = await load(testCase.path);
    const h1 = document.querySelector('h1');
    const h1Text = h1?.textContent?.trim() ?? '(sin h1)';
    const ok = Boolean(h1) && testCase.check(document);
    if (!ok) failures += 1;
    console.log(`${ok ? '✓' : '✗'} ${testCase.path.padEnd(18)} h1="${h1Text.slice(0, 48)}"`);
  } catch (error) {
    failures += 1;
    console.log(`✗ ${testCase.path} — error: ${error.message}`);
    if (process.env.DEBUG_DOM) console.log(error.stack);
  }
}

console.log(failures === 0 ? '\nDOM OK: todas las rutas renderizan con h1' : `\n${failures} rutas con fallos`);
process.exit(failures === 0 ? 0 : 1);
