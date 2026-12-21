import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { getPiece, photoByRef, sizesFor } from './src/data/catalog.js';
import { pricingFor } from './src/data/pricing.js';
import { buildCartOrder, buildReference, createBoldLink } from './server/bold.js';

const base = path.dirname(fileURLToPath(import.meta.url));

/* ---------------------------------------------------------------- .env */

const loadEnvFile = (file) => {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (!match) continue;
    const [, key, rawValue] = match;
    if (process.env[key] !== undefined) continue;
    process.env[key] = rawValue.replace(/^["']|["']$/g, '');
  }
};

loadEnvFile(path.join(base, '.env'));

/* ---------------------------------------------------------------- argumentos */

const args = process.argv.slice(2);
const getArg = (flag, fallback = null) => {
  const index = args.indexOf(flag);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const rootArg = getArg('--root', process.env.ROOT);
const root = rootArg ? path.resolve(base, rootArg) : base;
const port = Number(getArg('--port', process.env.PORT ?? 5178));
const isDev = !rootArg; // sirviendo fuentes = modo desarrollo (con recarga)

const BOLD_API_KEY = process.env.BOLD_API_KEY ?? '';
const BOLD_API_BASE = process.env.BOLD_API_BASE ?? 'https://integrations.api.bold.co';
const BASE_URL = (process.env.BASE_URL ?? `http://127.0.0.1:${port}`).replace(/\/+$/, '');

/* ---------------------------------------------------------------- mime */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const RELOAD_SNIPPET = `
<script>
  (() => {
    const source = new EventSource('/__livereload');
    source.onmessage = (event) => {
      if (event.data === 'reload') location.reload();
    };
  })();
</script>`;

/* ---------------------------------------------------------------- recarga */

const clients = new Set();

const broadcast = () => {
  for (const client of clients) client.write('data: reload\n\n');
};

let timer = null;
const scheduleReload = () => {
  clearTimeout(timer);
  timer = setTimeout(broadcast, 120);
};

if (isDev) {
  for (const target of ['src', 'index.html', 'public', 'server']) {
    const full = path.join(base, target);
    if (!fs.existsSync(full)) continue;
    try {
      fs.watch(full, { recursive: true }, scheduleReload);
    } catch {
      fs.watch(full, scheduleReload);
    }
  }
}

/* ---------------------------------------------------------------- helpers */

const send = (res, status, body, type = 'text/plain; charset=utf-8', extra = {}) => {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', ...extra });
  res.end(body);
};

const sendJson = (res, status, payload) =>
  send(res, status, JSON.stringify(payload), 'application/json; charset=utf-8');

const readJson = (req, limit = 10_000) =>
  new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('payload_demasiado_grande'));
        req.destroy();
        return;
      }
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('json_invalido'));
      }
    });
    req.on('error', reject);
  });

/* ---------------------------------------------------------------- pedidos */

// data/ está fuera de git: los pedidos son datos operativos, no código.
// ORDERS_FILE permite redirigirlos (las pruebas usan una carpeta temporal).
const ORDERS_FILE = process.env.ORDERS_FILE
  ? path.resolve(base, process.env.ORDERS_FILE)
  : path.join(base, 'data', 'orders.jsonl');

const recordOrder = (record) => {
  try {
    fs.mkdirSync(path.dirname(ORDERS_FILE), { recursive: true });
    fs.appendFileSync(ORDERS_FILE, `${JSON.stringify(record)}\n`);
  } catch (error) {
    console.error('[bold] no se pudo guardar el pedido', error.message);
  }
};

/* ---------------------------------------------------------------- bold */

const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 8;
const rateHits = new Map();

const allow = (ip) => {
  const now = Date.now();
  const entry = rateHits.get(ip);
  if (!entry || now > entry.resetAt) {
    rateHits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  entry.count += 1;
  return entry.count <= RATE_MAX;
};

async function handleBoldLink(req, res) {
  const ip = req.socket.remoteAddress ?? 'desconocida';

  if (!allow(ip)) {
    sendJson(res, 429, { error: 'rate_limited', message: 'Demasiadas solicitudes. Espera un minuto.' });
    return;
  }

  let body;
  try {
    body = await readJson(req);
  } catch (error) {
    sendJson(res, 400, { error: 'bad_request', message: error.message });
    return;
  }

  const rawItems = Array.isArray(body.items)
    ? body.items
    : body.slug
      ? [{ slug: body.slug, size: body.size, qty: body.qty }]
      : [];

  if (!rawItems.length) {
    sendJson(res, 400, { error: 'empty_cart', message: 'El carrito está vacío.' });
    return;
  }

  if (rawItems.length > 8) {
    sendJson(res, 400, { error: 'too_many_items', message: 'Máximo 8 piezas distintas por pedido.' });
    return;
  }

  const lines = [];

  for (const raw of rawItems) {
    const slug = typeof raw.slug === 'string' ? raw.slug.trim() : '';
    const piece = getPiece(slug);

    if (!piece) {
      sendJson(res, 404, { error: 'piece_not_found', message: 'Esa pieza no existe.', slug });
      return;
    }

    const sizes = sizesFor(piece);
    const size = typeof raw.size === 'string' ? raw.size.trim().toUpperCase() : '';

    if (sizes.length) {
      if (!size) {
        sendJson(res, 400, { error: 'size_required', message: 'Elige una talla.', slug, sizes });
        return;
      }
      if (!sizes.includes(size)) {
        sendJson(res, 400, {
          error: 'size_invalid',
          message: 'Esa talla no está disponible para esta pieza.',
          slug,
          sizes,
        });
        return;
      }
    }

    const pricing = pricingFor(slug);
    if (!pricing.priceCop) {
      sendJson(res, 409, {
        error: 'price_missing',
        message: 'Esta pieza todavía no tiene precio configurado en src/data/pricing.js.',
        slug,
      });
      return;
    }

    const qty = Math.min(Math.max(Number.parseInt(raw.qty ?? 1, 10) || 1, 1), 5);
    lines.push({ slug, name: piece.name, size, qty, priceCop: pricing.priceCop });
  }

  if (!BOLD_API_KEY) {
    sendJson(res, 503, {
      error: 'bold_not_configured',
      message: 'Falta BOLD_API_KEY en el archivo .env (llave de identidad de Bold).',
    });
    return;
  }

  const total = lines.reduce((sum, line) => sum + line.priceCop * line.qty, 0);
  const reference = buildReference();
  const description = lines.map((line) => `${line.name} ${line.size} x${line.qty}`).join(' · ');
  const firstPiece = getPiece(lines[0].slug);

  const order = buildCartOrder({
    description,
    total,
    reference,
    baseUrl: BASE_URL,
    imagePath: photoByRef[firstPiece.photos[0]]?.src,
  });

  try {
    const result = await createBoldLink({ order, apiKey: BOLD_API_KEY, apiBase: BOLD_API_BASE });
    console.log(
      `[bold] link creado ${result.reference} · ${lines.length} línea(s) · ${result.total} COP · ${result.url}`,
    );

    recordOrder({
      reference: result.reference,
      items: lines.map(({ slug, size, qty, priceCop }) => ({ slug, size, qty, priceCop })),
      total: result.total,
      createdAt: new Date().toISOString(),
    });

    sendJson(res, 200, { url: result.url, reference: result.reference, total: result.total, lines: lines.length });
  } catch (error) {
    console.error(`[bold] error ${error.code ?? ''} ${error.message}`, error.body ?? '');
    sendJson(res, 502, {
      error: error.code ?? 'bold_failed',
      message: 'Bold no respondió como esperábamos. Intenta de nuevo en un momento.',
      detail: isDev ? error.body ?? error.message : undefined,
    });
  }
}

/* ---------------------------------------------------------------- servidor */

const server = http.createServer((req, res) => {
  const cleanUrl = decodeURIComponent((req.url ?? '/').split('?')[0]);

  if (cleanUrl === '/api/bold/link') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'method_not_allowed' });
      return;
    }
    handleBoldLink(req, res).catch((error) => {
      console.error('[bold] fallo inesperado', error);
      sendJson(res, 500, { error: 'internal_error' });
    });
    return;
  }

  // canal de recarga en vivo
  if (isDev && cleanUrl === '/__livereload') {
    res.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-store',
      connection: 'keep-alive',
    });
    res.write(': conectado\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  const rel = cleanUrl.replace(/^\/+/, '');

  if (rel.includes('..')) {
    send(res, 400, 'Ruta invalida');
    return;
  }

  const candidates = [path.join(root, 'public', rel), path.join(root, rel)];
  const baseName = path.basename(cleanUrl);
  const isAsset =
    /\.(html|js|css|json|png|jpe?g|webp|svg|ico|woff2|txt|xml|md|webmanifest)$/i.test(cleanUrl) ||
    baseName.startsWith('_') ||
    baseName.startsWith('.');
  const tryFiles = isAsset ? candidates : [path.join(root, 'index.html')];

  const attempt = (index) => {
    if (index >= tryFiles.length) {
      send(res, 404, 'No encontrado');
      return;
    }

    const filePath = tryFiles[index];
    fs.readFile(filePath, (error, buffer) => {
      if (error) {
        attempt(index + 1);
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const type = MIME[ext] ?? 'application/octet-stream';

      if (isDev && ext === '.html') {
        const html = buffer.toString('utf8').replace('</body>', `${RELOAD_SNIPPET}\n</body>`);
        send(res, 200, html, type);
        return;
      }

      send(res, 200, buffer, type);
    });
  };

  attempt(0);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`\n  El puerto ${port} ya esta ocupado.`);
    console.error('  Puede ser otra instancia de este mismo servidor abierta en otra terminal.');
    console.error(`\n  Si ya la tienes abierta:  http://127.0.0.1:${port}`);
    console.error(`  Para usar otro puerto:    npm run dev -- --port ${port + 1}\n`);
    process.exit(1);
  }
  throw error;
});

server.listen(port, '127.0.0.1', () => {
  const mode = isDev ? 'dev (recarga automatica)' : `produccion (${path.basename(root)})`;
  const bold = BOLD_API_KEY ? `Bold activo · ${BASE_URL}` : 'Bold sin llave (BOLD_API_KEY vacía)';
  console.log(`\n  Concept Gallery · ${mode}`);
  console.log(`  http://127.0.0.1:${port}`);
  console.log(`  ${bold}\n`);
});
