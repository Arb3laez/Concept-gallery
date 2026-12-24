/**
 * Cliente mínimo de la API de Links de pago de Bold.
 * Docs: https://developers.bold.co/pagos-en-linea/api-link-de-pagos
 *
 * La llave de identidad viaja solo desde el servidor. La llave secreta no se
 * usa aquí (hace falta para el hash del Botón de pagos, que no usamos).
 */

const DEFAULT_API_BASE = 'https://integrations.api.bold.co';

export const BOLD_PAYMENT_METHODS = ['CREDIT_CARD', 'PSE', 'BOTON_BANCOLOMBIA', 'NEQUI'];

export function buildReference(now = Date.now(), random = Math.random) {
  const stamp = now.toString(36);
  const suffix = random().toString(36).slice(2, 7);
  return `CG-${stamp}-${suffix}`;
}

export function buildOrder({ piece, priceCop, qty = 1, reference, baseUrl, description, imagePath, size }) {
  const total = priceCop * qty;

  const order = {
    amount_type: 'CLOSE',
    amount: {
      currency: 'COP',
      total_amount: total,
    },
    reference,
    description: (description ?? `${piece.name}${size ? ` — Talla ${size}` : ''} — Concept Gallery`).slice(0, 100),
    payment_methods: BOLD_PAYMENT_METHODS,
  };

  // Bold exige https en estos dos campos; en local se omiten.
  if (baseUrl?.startsWith('https://')) {
    const origin = baseUrl.replace(/\/+$/, '');
    order.callback_url = `${origin}/gracias`;
    if (imagePath) order.image_url = `${origin}${imagePath}`;
  }

  return order;
}

export function buildCartOrder({ description, total, reference, baseUrl, imagePath, paymentMethods }) {
  // el método elegido en el checkout; si no es uno de Bold, se ofrecen todos
  const methods = (paymentMethods ?? []).filter((method) => BOLD_PAYMENT_METHODS.includes(method));
  const order = {
    amount_type: 'CLOSE',
    amount: {
      currency: 'COP',
      total_amount: total,
    },
    reference,
    description: String(description).slice(0, 100),
    payment_methods: methods.length ? methods : BOLD_PAYMENT_METHODS,
  };

  if (baseUrl?.startsWith('https://')) {
    const origin = baseUrl.replace(/\/+$/, '');
    order.callback_url = `${origin}/gracias`;
    if (imagePath) order.image_url = `${origin}${imagePath}`;
  }

  return order;
}

export function extractLinkUrl(json) {
  const payload = json?.payload ?? json ?? {};
  return (
    payload.url ??
    payload.link ??
    payload.payment_url ??
    payload.paymentLink ??
    payload.checkout_url ??
    payload.short_url ??
    null
  );
}

export async function createBoldLink({ order, apiKey, apiBase = DEFAULT_API_BASE, timeoutMs = 15000 }) {
  if (!apiKey) {
    const error = new Error('Falta BOLD_API_KEY');
    error.code = 'missing_key';
    throw error;
  }

  const endpoint = `${apiBase.replace(/\/+$/, '')}/online/link/v1`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `x-api-key ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(order),
    signal: AbortSignal.timeout(timeoutMs),
  });

  const raw = await response.text();
  let json = null;
  try {
    json = raw ? JSON.parse(raw) : null;
  } catch {
    json = null;
  }

  if (!response.ok) {
    const error = new Error(`Bold respondió ${response.status}`);
    error.code = 'bold_error';
    error.status = response.status;
    error.body = json ?? raw.slice(0, 500);
    throw error;
  }

  const url = extractLinkUrl(json);
  if (!url) {
    const error = new Error('Bold no devolvió una URL de pago reconocible');
    error.code = 'unexpected_response';
    error.body = json ?? raw.slice(0, 500);
    throw error;
  }

  // ID del link (LNK_...): es lo que Bold manda en el webhook como metadata.reference
  const payload = json?.payload ?? json ?? {};
  const paymentLink = payload.payment_link ?? payload.id ?? null;

  return { url, paymentLink, reference: order.reference, total: order.amount.total_amount, raw: json };
}
