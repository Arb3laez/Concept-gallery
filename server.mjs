import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createLinkHandler } from './server/link-handler.js';
import { createWebhookHandler } from './server/webhook-handler.js';
import { orderStoreFromEnv } from './server/order-store.js';
import { notifierFromEnv } from './server/notify.js';
import { orderImageResponse } from './server/order-image.js';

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
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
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

// Con UPSTASH_REDIS_REST_URL/TOKEN usa Redis; si no, data/orders.jsonl
// (y data/payments.jsonl para los avisos del webhook).
const orderStore = orderStoreFromEnv(process.env, { file: ORDERS_FILE });
const recordOrder = (record) => orderStore.save(record);

/* ---------------------------------------------------------------- bold */

const handleLink = createLinkHandler({
  apiKey: BOLD_API_KEY,
  apiBase: BOLD_API_BASE,
  baseUrl: BASE_URL,
  recordOrder,
  isDev,
  rateMax: Number(process.env.BOLD_RATE_MAX ?? 8), // las pruebas lo suben
});

const handleWebhook = createWebhookHandler({
  secretKey: process.env.BOLD_SECRET_KEY ?? '',
  store: orderStore,
  notify: notifierFromEnv(process.env),
});

const readRaw = (req, limit = 100_000) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('payload_demasiado_grande'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });

async function handleBoldWebhook(req, res) {
  let raw;
  try {
    raw = await readRaw(req);
  } catch (error) {
    sendJson(res, 400, { error: 'bad_request', message: error.message });
    return;
  }
  const { status, payload } = await handleWebhook(raw, req.headers['x-bold-signature']);
  sendJson(res, status, payload);
}

async function handleBoldLink(req, res) {
  let body;
  try {
    body = await readJson(req);
  } catch (error) {
    sendJson(res, 400, { error: 'bad_request', message: error.message });
    return;
  }
  const { status, payload } = await handleLink(body, req.socket.remoteAddress ?? 'desconocida');
  sendJson(res, status, payload);
}

/* ---------------------------------------------------------------- servidor */

const server = http.createServer((req, res) => {
  const cleanUrl = decodeURIComponent((req.url ?? '/').split('?')[0]);

  const imageMatch = /^\/api\/bold\/image\/([^/]+)$/.exec(cleanUrl);
  if (imageMatch) {
    orderImageResponse(imageMatch[1])
      .then(({ status, headers, body }) => {
        res.writeHead(status, headers);
        res.end(body);
      })
      .catch((error) => {
        console.error('[imagen] fallo inesperado', error);
        sendJson(res, 500, { error: 'internal_error' });
      });
    return;
  }

  if (cleanUrl === '/api/bold/webhook') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'method_not_allowed' });
      return;
    }
    handleBoldWebhook(req, res).catch((error) => {
      console.error('[webhook] fallo inesperado', error);
      sendJson(res, 500, { error: 'internal_error' });
    });
    return;
  }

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
    /\.(html|js|css|json|png|jpe?g|webp|svg|ico|woff2|txt|xml|md|webmanifest|mp4|webm)$/i.test(cleanUrl) ||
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

      // video: el navegador pide por rangos (Safari no reproduce sin esto)
      const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
      if (range && type.startsWith('video/')) {
        const size = buffer.length;
        const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
        const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
        if (start >= size || start > end) {
          send(res, 416, '', type, { 'content-range': `bytes */${size}` });
          return;
        }
        send(res, 206, buffer.subarray(start, end + 1), type, {
          'content-range': `bytes ${start}-${end}/${size}`,
          'accept-ranges': 'bytes',
        });
        return;
      }

      send(res, 200, buffer, type, type.startsWith('video/') ? { 'accept-ranges': 'bytes' } : {});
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
