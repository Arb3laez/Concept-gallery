/**
 * Carrito de Concept Gallery.
 * Estado en memoria + localStorage, sin dependencias y sin backend.
 * Cada línea es una combinación pieza + talla.
 */

const KEY = 'cg-cart-v1';
const MAX_QTY = 5;
const MAX_LINES = 8;

const memory = new Map();

const readRaw = () => {
  try {
    if (typeof localStorage !== 'undefined') return localStorage.getItem(KEY);
  } catch {
    /* almacenamiento bloqueado */
  }
  return memory.get(KEY) ?? null;
};

const writeRaw = (value) => {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(KEY, value);
      return;
    }
  } catch {
    /* almacenamiento bloqueado */
  }
  memory.set(KEY, value);
};

const isValidItem = (item) =>
  item &&
  typeof item.slug === 'string' &&
  item.slug.length > 0 &&
  typeof item.size === 'string' &&
  item.size.length > 0 &&
  Number.isInteger(item.qty) &&
  item.qty > 0;

const load = () => {
  try {
    const parsed = JSON.parse(readRaw() ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidItem).slice(0, MAX_LINES).map((item) => ({
      slug: item.slug,
      size: item.size,
      qty: Math.min(item.qty, MAX_QTY),
    }));
  } catch {
    return [];
  }
};

let items = load();
const listeners = new Set();

export const lineKey = (slug, size) => `${slug}::${size}`;

const snapshot = () =>
  items.map((item) => ({ ...item })).sort((a, b) => lineKey(a.slug, a.size).localeCompare(lineKey(b.slug, b.size)));

const commit = () => {
  writeRaw(JSON.stringify(items));
  const state = snapshot();
  listeners.forEach((listener) => listener(state));
};

export const subscribe = (listener) => {
  listeners.add(listener);
  listener(snapshot());
  return () => listeners.delete(listener);
};

export const getItems = () => snapshot();

export const count = () => items.reduce((total, item) => total + item.qty, 0);

export const isEmpty = () => items.length === 0;

export const add = ({ slug, size, qty = 1 }) => {
  if (!slug || !size) return { ok: false, reason: 'missing' };

  const existing = items.find((item) => lineKey(item.slug, item.size) === lineKey(slug, size));

  if (existing) {
    existing.qty = Math.min(existing.qty + qty, MAX_QTY);
    commit();
    return { ok: true, reason: 'updated' };
  }

  if (items.length >= MAX_LINES) return { ok: false, reason: 'full' };

  items.push({ slug, size, qty: Math.min(Math.max(qty, 1), MAX_QTY) });
  commit();
  return { ok: true, reason: 'added' };
};

export const setQty = (slug, size, qty) => {
  const index = items.findIndex((item) => lineKey(item.slug, item.size) === lineKey(slug, size));
  if (index === -1) return;

  if (qty <= 0) {
    items.splice(index, 1);
  } else {
    items[index].qty = Math.min(qty, MAX_QTY);
  }
  commit();
};

export const remove = (slug, size) => {
  items = items.filter((item) => lineKey(item.slug, item.size) !== lineKey(slug, size));
  commit();
};

export const clear = () => {
  items = [];
  commit();
};

export const totals = (pricingFor) => {
  let amount = 0;
  let missing = 0;
  let lines = 0;

  for (const item of items) {
    const pricing = pricingFor(item.slug) ?? {};
    lines += 1;
    if (typeof pricing.priceCop === 'number' && pricing.priceCop > 0) {
      amount += pricing.priceCop * item.qty;
    } else {
      missing += 1;
    }
  }

  return { amount, missing, lines, allPriced: missing === 0 && lines > 0 };
};

export const CART_LIMITS = { MAX_QTY, MAX_LINES };
