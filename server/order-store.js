/**
 * Dónde se guardan los pedidos, para que el webhook de Bold los encuentre.
 *
 * - Redis (Upstash) si hay UPSTASH_REDIS_REST_URL/TOKEN (o KV_REST_API_URL/TOKEN,
 *   los nombres que pone la integración de Vercel). Es lo que se usa en Vercel.
 * - Archivo (data/orders.jsonl + data/payments.jsonl) en el servidor local.
 * - Memoria si no hay ninguno: sirve para pruebas, pero en Vercel se pierde
 *   entre invocaciones (el webhook no encontraría el pedido).
 *
 * Los pedidos llevan datos personales de clientes: Redis los borra solos a los
 * ORDER_TTL_DAYS días y los archivos locales están fuera de git.
 */
import fs from 'node:fs';
import path from 'node:path';

const DAY = 86_400;

/* ---------------------------------------------------------------- redis */

function redisStore({ url, token, ttlDays }) {
  const ttl = String(ttlDays * DAY);
  const base = url.replace(/\/+$/, '');

  const command = async (...args) => {
    const response = await fetch(base, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(4000),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok || json.error) throw new Error(`redis: ${json.error ?? response.status}`);
    return json.result;
  };

  const orderKey = (reference) => `cg:order:${reference}`;

  const load = async (reference) => {
    const raw = await command('GET', orderKey(reference));
    return raw ? JSON.parse(raw) : null;
  };

  return {
    kind: 'redis',
    async save(order) {
      await command('SET', orderKey(order.reference), JSON.stringify(order), 'EX', ttl);
      if (order.paymentLink) await command('SET', `cg:link:${order.paymentLink}`, order.reference, 'EX', ttl);
    },
    async find(key) {
      if (!key) return null;
      const reference = key.startsWith('LNK_') ? await command('GET', `cg:link:${key}`) : key;
      return reference ? load(reference) : null;
    },
    async update(reference, patch) {
      const order = await load(reference);
      if (!order) return null;
      const next = { ...order, ...patch };
      await command('SET', orderKey(reference), JSON.stringify(next), 'EX', ttl);
      return next;
    },
    async seen(eventId) {
      return (await command('GET', `cg:event:${eventId}`)) !== null;
    },
    async markSeen(eventId) {
      await command('SET', `cg:event:${eventId}`, '1', 'EX', String(30 * DAY));
    },
  };
}

/* ---------------------------------------------------------------- memoria / archivo */

function localStore({ file } = {}) {
  const orders = new Map();
  const links = new Map();
  const events = new Set();
  const paymentsFile = file ? path.join(path.dirname(file), 'payments.jsonl') : null;

  const append = (target, record) => {
    if (!target) return;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.appendFileSync(target, `${JSON.stringify(record)}\n`);
  };

  const readLines = (target) =>
    target && fs.existsSync(target)
      ? fs
          .readFileSync(target, 'utf8')
          .split('\n')
          .filter(Boolean)
          .map((line) => {
            try {
              return JSON.parse(line);
            } catch {
              return null;
            }
          })
          .filter(Boolean)
      : [];

  // al arrancar, recupera lo que ya estaba en disco
  for (const order of readLines(file)) {
    orders.set(order.reference, order);
    if (order.paymentLink) links.set(order.paymentLink, order.reference);
  }
  for (const payment of readLines(paymentsFile)) {
    if (payment.eventId) events.add(payment.eventId);
    const order = orders.get(payment.reference);
    if (order) orders.set(payment.reference, { ...order, ...payment.patch });
  }

  return {
    kind: file ? 'file' : 'memory',
    async save(order) {
      orders.set(order.reference, order);
      if (order.paymentLink) links.set(order.paymentLink, order.reference);
      append(file, order);
    },
    async find(key) {
      if (!key) return null;
      const reference = key.startsWith('LNK_') ? links.get(key) : key;
      return (reference && orders.get(reference)) ?? null;
    },
    async update(reference, patch, eventId) {
      const order = orders.get(reference);
      if (!order) return null;
      const next = { ...order, ...patch };
      orders.set(reference, next);
      append(paymentsFile, { reference, eventId, patch });
      return next;
    },
    async seen(eventId) {
      return events.has(eventId);
    },
    async markSeen(eventId) {
      events.add(eventId);
    },
  };
}

/* ---------------------------------------------------------------- elección */

export function orderStoreFromEnv(env = process.env, { file } = {}) {
  const url = env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN;
  const ttlDays = Number(env.ORDER_TTL_DAYS ?? 120) || 120;
  if (url && token) return redisStore({ url, token, ttlDays });
  return localStore({ file });
}
