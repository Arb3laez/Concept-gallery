import { parseHTML } from 'linkedom';
import { STOCK } from '../src/data/stock.js';

// stock propio: no depende del Excel real (amor M = 2 unidades)
for (const slug of Object.keys(STOCK)) delete STOCK[slug];
STOCK.amor = { S: 5, M: 2, L: 0 };

let nonce = 0;

function makeWindow(path) {
  const { window } = parseHTML(
    `<!doctype html><html lang="es"><head><title>x</title></head><body><div id="app"></div></body></html>`,
  );

  const set = (key, value) => Object.defineProperty(window, key, { value, writable: true, configurable: true });

  set('location', { pathname: path, hash: '', origin: 'http://127.0.0.1:5178' });
  set('history', { pushState: (state, _title, url) => { window.location.pathname = url; } });
  set('scrollTo', () => {});
  set('requestAnimationFrame', (cb) => setTimeout(cb, 0));
  set('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  set('getSelection', () => ({ removeAllRanges: () => {}, addRange: () => {} }));

  class IO {
    observe() {}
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
  await import(`../src/app.js?cart=${nonce}`);
  await new Promise((resolve) => setTimeout(resolve, 20));

  return { document: window.document, window };
}

const click = (window, element) => element.dispatchEvent(new window.Event('click', { bubbles: true, cancelable: true }));
const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

let failures = 0;
const check = (name, condition, detail = '') => {
  if (condition) console.log(`✓ ${name}`);
  else {
    failures += 1;
    console.log(`✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
};

const cart = await import('../src/cart.js');
cart.clear();

/* ---------------------------------------------------------------- vacío */

const first = await load('/');
const doc = first.document;

click(first.window, doc.querySelector('[data-cart-open]'));
await settle();
check('abre el drawer', doc.getElementById('cart-drawer').classList.contains('is-open'));
check('estado vacío visible', doc.querySelector('.cart-empty__title')?.textContent.includes('vacío'));
check('botón seguir comprando', doc.querySelector('[data-cart-continue]') !== null);
check('pie oculto sin ítems', doc.querySelector('.cart-drawer__foot')?.hidden === true);
check('contador oculto en 0', doc.querySelector('[data-cart-count]')?.hidden === true);

click(first.window, doc.querySelector('[data-cart-close]'));
await settle();
check('cierra el drawer', !doc.getElementById('cart-drawer').classList.contains('is-open'));

/* ---------------------------------------------------------------- añadir */

const second = await load('/pieza/amor');
const pieceDoc = second.document;

click(second.window, pieceDoc.querySelector('[data-add-to-cart]'));
check('exige talla', pieceDoc.querySelector('[data-buy-status]')?.textContent.includes('talla'));
check('no añadió nada', cart.count() === 0);

const sizeM = [...pieceDoc.querySelectorAll('[data-size]')].find((button) => button.dataset.size === 'M');
click(second.window, sizeM);
check('marca la talla', sizeM.classList.contains('is-active'));

click(second.window, pieceDoc.querySelector('[data-add-to-cart]'));
await settle();
check('añade la línea', cart.count() === 1);
check('abre el drawer al añadir', pieceDoc.getElementById('cart-drawer').classList.contains('is-open'));
check('ítem renderizado', pieceDoc.querySelector('.cart-item__name')?.textContent === 'Amor');
check('pie visible con ítems', pieceDoc.querySelector('.cart-drawer__foot')?.hidden === false);
check('checkout activo con precio', pieceDoc.querySelector('[data-cart-checkout]')?.disabled === false);
check('total con precio', /$/.test(pieceDoc.querySelector('[data-cart-total]')?.textContent ?? ''));

const plus = pieceDoc.querySelector('[data-qty-inc]');
click(second.window, plus);
check('sube la cantidad', cart.count() === 2);
const plusAtMax = pieceDoc.querySelector('[data-qty-inc]');
check('«+» deshabilitado al llegar a las unidades disponibles', plusAtMax?.disabled === true);
click(second.window, plusAtMax);
check('no pasa de 2 unidades', cart.count() === 2);
check('avisa «Solo quedan 2»', /Solo quedan 2/.test(pieceDoc.querySelector('.cart-item__meta')?.textContent ?? ''));

const removeButton = pieceDoc.querySelector('[data-cart-remove]');
click(second.window, removeButton);
check('quita la línea', cart.count() === 0);
check('vuelve al estado vacío', pieceDoc.querySelector('.cart-empty__title') !== null);

cart.clear();
console.log(failures === 0 ? '\nCarrito DOM OK' : `\n${failures} fallos en el carrito DOM`);
process.exit(failures === 0 ? 0 : 1);
