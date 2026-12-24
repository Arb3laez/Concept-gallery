import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

import { buildOrder, buildReference, createBoldLink, extractLinkUrl } from '../server/bold.js';
import { PRICING } from '../src/data/pricing.js';
import { getPiece } from '../src/data/catalog.js';

let failures = 0;
const check = (name, condition, detail = '') => {
  if (condition) {
    console.log(`✓ ${name}`);
  } else {
    failures += 1;
    console.log(`✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ---------------------------------------------------------------- unitarios */

const piece = getPiece('amor');
const order = buildOrder({
  piece,
  priceCop: 129000,
  qty: 2,
  reference: 'CG-test-1',
  baseUrl: 'https://conceptgallery.co',
  imagePath: '/catalog/amor-02.jpg',
  size: 'M',
});

check('amount_type CLOSE', order.amount_type === 'CLOSE');
check('moneda COP', order.amount.currency === 'COP');
check('total = precio × cantidad', order.amount.total_amount === 258000, String(order.amount.total_amount));
check('callback https', order.callback_url === 'https://conceptgallery.co/gracias');
check('imagen https y .jpg', /^https:\/\/.*\/catalog\/.*\.(jpg|jpeg)$/.test(order.image_url ?? ''));
check('referencia ≤ 60 chars', order.reference.length <= 60);
check('referencia alfanumérica', /^[A-Za-z0-9_-]+$/.test(order.reference));
check('métodos de pago', order.payment_methods.includes('CREDIT_CARD') && order.payment_methods.includes('PSE'));
check('talla en la descripción', order.description.includes('Talla M'), order.description);

const local = buildOrder({ piece, priceCop: 1000, qty: 1, reference: 'x', baseUrl: 'http://127.0.0.1:5178' });
check('sin callback ni imagen en http', !local.callback_url && !local.image_url);

check('referencia única', buildReference() !== buildReference());
check('extractLinkUrl: url', extractLinkUrl({ payload: { url: 'a' } }) === 'a');
check('extractLinkUrl: link', extractLinkUrl({ payload: { link: 'b' } }) === 'b');
check('extractLinkUrl: payment_url', extractLinkUrl({ payment_url: 'c' }) === 'c');
check('extractLinkUrl: basura', extractLinkUrl({ payload: { id: 1 } }) === null);

/* ---------------------------------------------------------------- mock Bold */

let mode = 'url';
let captured = null;

const mock = http.createServer((req, res) => {
  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    captured = { url: req.url, method: req.method, headers: req.headers, body: body ? JSON.parse(body) : null };

    if (mode === '500') {
      res.writeHead(500, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ message: 'boom' }));
      return;
    }

    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(mode === 'nourl' ? { payload: { id: 'LNK_1' } } : { payload: { id: 'LNK_1', url: 'https://checkout.bold.co/pay/mock' } }));
  });
});

await new Promise((resolve) => mock.listen(5399, '127.0.0.1', resolve));

const ok = await createBoldLink({ order, apiKey: 'llave-test', apiBase: 'http://127.0.0.1:5399' });
check('createBoldLink devuelve url', ok.url === 'https://checkout.bold.co/pay/mock');
check('endpoint correcto', captured.url === '/online/link/v1');
check('método POST', captured.method === 'POST');
check('cabecera Authorization', captured.headers.authorization === 'x-api-key llave-test');
check('envía el monto', captured.body.amount.total_amount === 258000);

mode = 'nourl';
let error = null;
try {
  await createBoldLink({ order, apiKey: 'llave-test', apiBase: 'http://127.0.0.1:5399' });
} catch (e) {
  error = e;
}
check('error si Bold no da url', error?.code === 'unexpected_response');

mode = '500';
error = null;
try {
  await createBoldLink({ order, apiKey: 'llave-test', apiBase: 'http://127.0.0.1:5399' });
} catch (e) {
  error = e;
}
check('error si Bold responde 500', error?.code === 'bold_error' && error.status === 500);

/* ---------------------------------------------------------------- e2e HTTP */

process.env.PORT = '5182';
process.env.BOLD_API_KEY = 'llave-test';
process.env.BOLD_API_BASE = 'http://127.0.0.1:5399';
process.env.BASE_URL = 'https://conceptgallery.co';
process.env.BOLD_RATE_MAX = '100';

// los pedidos de prueba van a una carpeta temporal, nunca a data/orders.jsonl
const ordersDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cg-orders-'));
const ordersFile = path.join(ordersDir, 'orders.jsonl');
process.env.ORDERS_FILE = ordersFile;

mode = 'url';
PRICING.amor.priceCop = 99000; // solo en memoria, para la prueba
PRICING.vida.priceCop = 129000;
PRICING.paz.priceCop = null; // se prueba el caso sin precio

await import('../server.mjs?e2e=1');
await sleep(400);

const post = (payload) =>
  fetch('http://127.0.0.1:5182/api/bold/link', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });

const happy = await post({ slug: 'amor', qty: 1, size: 'M' });
const happyBody = await happy.json();
check('POST /api/bold/link 200', happy.status === 200, String(happy.status));
check('devuelve url', typeof happyBody.url === 'string' && happyBody.url.includes('checkout.bold.co'));
check('referencia en respuesta', /^CG-/.test(happyBody.reference ?? ''));

const noPrice = await post({ slug: 'paz', size: 'M' });
check('sin precio → 409', noPrice.status === 409, String(noPrice.status));

const missing = await post({ slug: 'no-existe', size: 'M' });
check('pieza inexistente → 404', missing.status === 404, String(missing.status));

const noSize = await post({ slug: 'amor', qty: 1 });
const noSizeBody = await noSize.json();
check('sin talla → 400 size_required', noSize.status === 400 && noSizeBody.error === 'size_required', String(noSize.status));

const badSize = await post({ slug: 'amor', qty: 1, size: 'XXXL' });
const badSizeBody = await badSize.json();
check('talla inválida → 400 size_invalid', badSize.status === 400 && badSizeBody.error === 'size_invalid', String(badSize.status));

const multi = await post({
  items: [
    { slug: 'amor', size: 'M', qty: 1 },
    { slug: 'vida', size: 'L', qty: 2 },
  ],
});
const multiBody = await multi.json();
check('carrito multi-ítem → 200', multi.status === 200, String(multi.status));
check('total del carrito', multiBody.total === 99000 + 129000 * 2, String(multiBody.total));
check('descripción con líneas', String(captured.body.description).includes('Amor M x1'), captured.body.description);
check('dos líneas en la respuesta', multiBody.lines === 2, String(multiBody.lines));

// checkout con datos del cliente
const customer = {
  email: 'cliente@example.com',
  firstName: 'Ana',
  lastName: 'Prueba',
  phone: '300 123 4567',
  address: 'Calle 1 # 2-3',
  city: 'Montería',
  department: 'Córdoba',
};
const checkoutOk = await post({
  items: [{ slug: 'amor', size: 'S', qty: 1 }],
  shipping: 'nacional',
  payment: 'PSE',
  customer,
});
const checkoutOkBody = await checkoutOk.json();
check('checkout válido → 200', checkoutOk.status === 200, String(checkoutOk.status));
check('checkout: solo el método elegido en Bold', JSON.stringify(captured.body.payment_methods) === '["PSE"]', JSON.stringify(captured.body.payment_methods));
check('checkout: envío en la descripción', String(captured.body.description).includes('Envío nacional'), captured.body.description);
check('checkout: envío por coordinar no suma', checkoutOkBody.total === 99000, String(checkoutOkBody.total));

const checkoutBad = await post({
  items: [{ slug: 'amor', size: 'S', qty: 1 }],
  shipping: 'nacional',
  payment: 'PSE',
  customer: { ...customer, email: 'sin-arroba', address: '' },
});
const checkoutBadBody = await checkoutBad.json();
check('checkout inválido → 422', checkoutBad.status === 422, String(checkoutBad.status));
check('checkout: errores por campo', Boolean(checkoutBadBody.errors?.email && checkoutBadBody.errors?.address));

const pickup = await post({
  items: [{ slug: 'amor', size: 'S', qty: 1 }],
  shipping: 'recoger',
  payment: 'NEQUI',
  customer: { email: customer.email, firstName: 'Ana', lastName: 'Prueba', phone: '3001234567' },
});
check('recoger sin dirección → 200', pickup.status === 200, String(pickup.status));

const badPayment = await post({
  items: [{ slug: 'amor', size: 'S', qty: 1 }],
  shipping: 'nacional',
  payment: 'BITCOIN',
  customer,
});
check('método de pago desconocido → 422', badPayment.status === 422, String(badPayment.status));

const emptyCart = await post({ items: [] });
check('carrito vacío → 400', emptyCart.status === 400, String(emptyCart.status));

const unpriced = await post({ items: [{ slug: 'paz', size: 'M', qty: 1 }] });
check('ítem sin precio → 409', unpriced.status === 409, String(unpriced.status));

const badMethod = await fetch('http://127.0.0.1:5182/api/bold/link');
check('GET → 405', badMethod.status === 405, String(badMethod.status));

const recorded = fs.existsSync(ordersFile)
  ? fs.readFileSync(ordersFile, 'utf8').trim().split('\n').map((line) => JSON.parse(line))
  : [];
check('pedidos registrados en ORDERS_FILE', recorded.length === 4, String(recorded.length));
const plain = recorded.filter((r) => !r.customer);
const withCustomer = recorded.filter((r) => r.customer);
check(
  'pedido sin checkout guarda solo referencia, ítems, total y fecha',
  plain.length === 2 && plain.every((r) => Object.keys(r).sort().join() === 'createdAt,items,reference,total'),
);
check(
  'pedido del checkout guarda entrega y pago',
  withCustomer.length === 2 &&
    withCustomer[0].customer.phone === '3001234567' &&
    withCustomer[0].shipping.method === 'nacional' &&
    withCustomer[1].customer.address === '',
);
fs.rmSync(ordersDir, { recursive: true, force: true });

/* ---------------------------------------------------------------- función de Vercel */

const { default: vercelHandler } = await import('../api/bold/link.js');
const fakeRes = () => {
  const res = { statusCode: 0, body: null, headers: {} };
  res.setHeader = (key, value) => {
    res.headers[key] = value;
  };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (payload) => {
    res.body = payload;
    return res;
  };
  return res;
};
const vercelOk = fakeRes();
await vercelHandler(
  { method: 'POST', headers: { 'x-forwarded-for': '10.0.0.1' }, body: { items: [{ slug: 'amor', size: 'M', qty: 1 }], shipping: 'recoger', payment: 'NEQUI', customer: { email: 'a@example.com', firstName: 'Ana', lastName: 'Prueba', phone: '3001234567' } } },
  vercelOk,
);
check('Vercel: POST → 200 con url', vercelOk.statusCode === 200 && vercelOk.body?.url?.includes('checkout.bold.co'), String(vercelOk.statusCode));
const vercelGet = fakeRes();
await vercelHandler({ method: 'GET', headers: {} }, vercelGet);
check('Vercel: GET → 405', vercelGet.statusCode === 405);
const vercelBad = fakeRes();
await vercelHandler({ method: 'POST', headers: {}, body: '{no-json' }, vercelBad);
check('Vercel: JSON inválido → 400', vercelBad.statusCode === 400);

mock.close();
console.log(failures === 0 ? '\nBold OK: unidad + e2e' : `\n${failures} fallos en Bold`);
process.exit(failures === 0 ? 0 : 1);
