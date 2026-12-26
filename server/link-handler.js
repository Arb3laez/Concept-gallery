/**
 * Crea el link de pago de Bold para un pedido del carrito o del checkout.
 * Lo usan el servidor local (server.mjs) y la función de Vercel
 * (api/bold/link.js), para que las reglas sean las mismas en los dos.
 *
 * Devuelve { status, payload }: quien lo llama solo escribe la respuesta.
 */
import { getPiece, sizesFor, soldOutFor, unitsFor } from '../src/data/catalog.js';
import { pricingFor } from '../src/data/pricing.js';
import { validateCheckout } from '../src/data/checkout.js';
import { buildCartOrder, buildReference, createBoldLink } from './bold.js';
import { orderImagePath } from './order-image.js';

const RATE_WINDOW_MS = 60_000;

const reply = (status, payload) => ({ status, payload });

export function createLinkHandler({ apiKey, apiBase, baseUrl, recordOrder, isDev = false, rateMax = 8 }) {
  const rateHits = new Map();

  // límite por IP (en memoria: en Vercel es por instancia, suficiente contra abuso básico)
  const allow = (ip) => {
    const now = Date.now();
    const entry = rateHits.get(ip);
    if (!entry || now > entry.resetAt) {
      rateHits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
      return true;
    }
    entry.count += 1;
    return entry.count <= rateMax;
  };

  return async function handle(input, ip = 'desconocida') {
    const body = input && typeof input === 'object' ? input : {};

    if (!allow(ip)) {
      return reply(429, { error: 'rate_limited', message: 'Demasiadas solicitudes. Espera un minuto.' });
    }

    const rawItems = Array.isArray(body.items)
      ? body.items
      : body.slug
        ? [{ slug: body.slug, size: body.size, qty: body.qty }]
        : [];

    if (!rawItems.length) {
      return reply(400, { error: 'empty_cart', message: 'El carrito está vacío.' });
    }

    // Desde /checkout llegan los datos del cliente: se validan de nuevo aquí.
    let checkout = null;
    if (body.customer !== undefined) {
      checkout = validateCheckout(body);
      if (!checkout.ok) {
        return reply(422, { error: 'invalid_checkout', message: 'Revisa los datos del formulario.', errors: checkout.errors });
      }
    }

    if (rawItems.length > 8) {
      return reply(400, { error: 'too_many_items', message: 'Máximo 8 piezas distintas por pedido.' });
    }

    const lines = [];

    for (const raw of rawItems) {
      const slug = typeof raw.slug === 'string' ? raw.slug.trim() : '';
      const piece = getPiece(slug);

      if (!piece) {
        return reply(404, { error: 'piece_not_found', message: 'Esa pieza no existe.', slug });
      }

      const sizes = sizesFor(piece);
      const size = typeof raw.size === 'string' ? raw.size.trim().toUpperCase() : '';

      if (sizes.length) {
        if (!size) {
          return reply(400, { error: 'size_required', message: 'Elige una talla.', slug, sizes });
        }
        if (!sizes.includes(size)) {
          return reply(400, {
            error: 'size_invalid',
            message: 'Esa talla no está disponible para esta pieza.',
            slug,
            sizes,
          });
        }
        if (soldOutFor(piece).includes(size)) {
          return reply(409, {
            error: 'sold_out',
            message: `${piece.name} en talla ${size} está agotada. Quítala del carrito o elige otra talla.`,
            slug,
            size,
          });
        }
      }

      const pricing = pricingFor(slug);
      if (!pricing.priceCop) {
        return reply(409, {
          error: 'price_missing',
          message: 'Esta pieza todavía no tiene precio configurado en src/data/pricing.js.',
          slug,
        });
      }

      const qty = Math.min(Math.max(Number.parseInt(raw.qty ?? 1, 10) || 1, 1), 5);
      const units = sizes.length ? unitsFor(piece, size) : Infinity;
      if (qty > units) {
        return reply(409, {
          error: 'insufficient_stock',
          message: `${units === 1 ? 'Solo queda 1 unidad' : `Solo quedan ${units} unidades`} de ${piece.name} en talla ${size}. Ajusta la cantidad en el carrito.`,
          slug,
          size,
          available: units,
        });
      }
      lines.push({ slug, name: piece.name, size, qty, priceCop: pricing.priceCop });
    }

    if (!apiKey) {
      return reply(503, {
        error: 'bold_not_configured',
        message: 'Falta BOLD_API_KEY (llave de identidad de Bold) en el entorno.',
      });
    }

    const shippingCop = checkout?.shipping.priceCop ?? 0;
    const total = lines.reduce((sum, line) => sum + line.priceCop * line.qty, 0) + shippingCop;
    const reference = buildReference();
    const description = [
      ...lines.map((line) => `${line.name} ${line.size} x${line.qty}`),
      ...(checkout ? [checkout.shipping.label] : []),
    ].join(' · ');

    const order = buildCartOrder({
      description,
      total,
      reference,
      baseUrl,
      // una imagen con todas las piezas del pedido (Bold solo muestra una)
      imagePath: orderImagePath(lines.map((line) => line.slug)),
      paymentMethods: checkout ? [checkout.payment.id] : undefined,
    });

    try {
      const result = await createBoldLink({ order, apiKey, apiBase });
      console.log(
        `[bold] link creado ${result.reference} · ${lines.length} línea(s) · ${result.total} COP · ${result.url}`,
      );

      // el pedido se guarda aunque falle el registro: el link ya existe
      await Promise.resolve()
        .then(() => recordOrder({
        reference: result.reference,
        paymentLink: result.paymentLink,
        status: 'pending',
        items: lines.map(({ slug, size, qty, priceCop }) => ({ slug, size, qty, priceCop })),
        total: result.total,
        createdAt: new Date().toISOString(),
        // datos de entrega: solo si el pedido vino del checkout (data/ está fuera de git)
        ...(checkout
          ? {
              shipping: { method: checkout.shipping.id, priceCop: checkout.shipping.priceCop },
              payment: checkout.payment.id,
              customer: checkout.data,
            }
          : {}),
        }))
        .catch((error) => console.error('[bold] no se pudo guardar el pedido', error.message));

      return reply(200, { url: result.url, reference: result.reference, total: result.total, lines: lines.length });
    } catch (error) {
      console.error(`[bold] error ${error.code ?? ''} ${error.message}`, error.body ?? '');
      return reply(502, {
        error: error.code ?? 'bold_failed',
        message: 'Bold no respondió como esperábamos. Intenta de nuevo en un momento.',
        detail: isDev ? error.body ?? error.message : undefined,
      });
    }
  };
}
