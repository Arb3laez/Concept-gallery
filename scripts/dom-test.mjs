import { parseHTML } from 'linkedom';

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
  { path: '/', title: 'Inicio', check: (d) => d.querySelectorAll('.capsule-row').length === 5 && d.querySelectorAll('.piece-card').length === 6 && d.querySelector('[data-cart-checkout]') !== null && d.querySelector('[data-cart-open]') !== null && d.querySelector('#cart-drawer').hasAttribute('inert') },
  { path: '/catalogo', title: 'Catálogo', check: (d) => d.querySelectorAll('.piece-card').length === 6 },
  { path: '/archivo', title: 'Archivo', check: (d) => d.querySelectorAll('.archive-item').length === 32 },
  { path: '/capsula/amor', title: 'Cápsula Amor', check: (d) => d.querySelectorAll('.piece-card').length === 1 && d.querySelectorAll('.gallery-two figure').length === 4 },
  { path: '/capsula/vida', title: 'Cápsula Vida', check: (d) => d.querySelectorAll('.piece-card').length === 2 && d.querySelectorAll('.gallery-two figure').length === 8 },
  { path: '/capsula/climax', title: 'Cápsula Climax', check: (d) => d.querySelectorAll('.piece-card').length === 1 && d.querySelectorAll('.gallery-two figure').length === 0 },
  { path: '/pieza/amor', title: 'Pieza Amor', check: (d) =>
      d.querySelectorAll('.piece-media figure').length === 4 &&
      d.querySelectorAll('[data-size]').length === 4 &&
      d.querySelectorAll('.details-row').length === 3 },
  { path: '/pieza/climax', title: 'Pieza Climax', check: (d) =>
      d.querySelectorAll('.piece-media figure').length === 2 &&
      d.querySelectorAll('[data-size]').length === 4 },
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
