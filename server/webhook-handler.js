/**
 * Webhook de Bold: POST /api/bold/webhook
 *
 * Bold avisa aquí cuando un pago se aprueba, se rechaza o se anula. Es la
 * única confirmación confiable: /gracias lo puede abrir cualquiera.
 *
 * Firma (documentación de Bold): encabezado x-bold-signature =
 * HMAC-SHA256 en hex de base64(cuerpo crudo), con la llave secreta.
 *
 * Bold espera un 200 en menos de 2 segundos.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

const reply = (status, payload) => ({ status, payload });

const STATUS_BY_TYPE = {
  SALE_APPROVED: 'paid',
  SALE_REJECTED: 'rejected',
  VOID_APPROVED: 'voided',
};

const NOTIFY_TIMEOUT_MS = 1500;

export function signBoldBody(rawBody, secretKey) {
  const base64 = Buffer.from(rawBody).toString('base64');
  return createHmac('sha256', secretKey).update(base64).digest('hex');
}

export function verifyBoldSignature(rawBody, signature, secretKey) {
  if (!secretKey || typeof signature !== 'string') return false;
  const expected = Buffer.from(signBoldBody(rawBody, secretKey), 'utf8');
  const received = Buffer.from(signature.trim().toLowerCase(), 'utf8');
  return expected.length === received.length && timingSafeEqual(expected, received);
}

const cop = (value) =>
  Number.isFinite(Number(value)) ? `$${Number(value).toLocaleString('es-CO', { maximumFractionDigits: 0 })} COP` : '—';

const METHOD_LABEL = {
  CARD: 'Tarjeta',
  CARD_WEB: 'Tarjeta',
  PSE: 'PSE',
  NEQUI: 'Nequi',
  BOTON_BANCOLOMBIA: 'Botón Bancolombia',
};

/** Texto del correo para la tienda. */
export function buildStoreEmail({ type, data, order }) {
  const method = METHOD_LABEL[data.payment_method] ?? data.payment_method ?? '—';
  const reference = order?.reference ?? data.metadata?.reference ?? '—';
  const total = data.amount?.total ?? order?.total;

  const subject =
    type === 'VOID_APPROVED'
      ? `Pago anulado · ${reference} · ${cop(total)}`
      : `Nuevo pedido pagado · ${reference} · ${cop(total)}`;

  const lines = [
    type === 'VOID_APPROVED' ? 'Bold anuló este pago.' : 'Bold confirmó el pago de este pedido.',
    '',
    `Referencia: ${reference}`,
    `Transacción Bold: ${data.payment_id ?? '—'}`,
    `Método: ${method}`,
    `Total: ${cop(total)}`,
  ];

  if (order) {
    lines.push('', 'Piezas:');
    for (const item of order.items ?? []) {
      lines.push(`  · ${item.slug} · talla ${item.size || '—'} · x${item.qty} · ${cop(item.priceCop)}`);
    }
    if (order.shipping) lines.push('', `Envío: ${order.shipping.method === 'recoger' ? 'Recoger en Montería' : 'Envío nacional'}`);

    const c = order.customer;
    if (c) {
      lines.push(
        '',
        'Cliente:',
        `  ${c.firstName} ${c.lastName}`,
        `  ${c.email}`,
        `  Celular: ${c.phone}`,
      );
      if (c.document) lines.push(`  Cédula: ${c.document}`);
      if (c.address) {
        lines.push(`  ${c.address}${c.address2 ? `, ${c.address2}` : ''}`);
        lines.push(`  ${c.city}, ${c.department}${c.postalCode ? ` · ${c.postalCode}` : ''}`);
      }
      if (c.notes) lines.push('', `Notas: ${c.notes}`);
    }
  } else {
    lines.push(
      '',
      'No encontramos el pedido en la tienda (puede ser un link creado a mano en Bold).',
      `Correo del pagador: ${data.payer_email ?? '—'}`,
    );
  }

  lines.push('', 'Contiene datos personales del cliente: no reenviar fuera de la empresa.');
  return { subject, text: lines.join('\n') };
}

const withTimeout = (promise, ms) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

export function createWebhookHandler({ secretKey, store, notify }) {
  return async function handle(rawBody, signature) {
    if (!secretKey) {
      return reply(503, { error: 'webhook_not_configured', message: 'Falta BOLD_SECRET_KEY en el entorno.' });
    }
    if (!verifyBoldSignature(rawBody, signature, secretKey)) {
      // ayuda a diagnosticar (p. ej. llave de pruebas vs producción) sin mostrar la llave
      console.warn(`[webhook] firma inválida (${signature ? 'no coincide' : 'sin encabezado x-bold-signature'})`);
      return reply(400, { error: 'invalid_signature' });
    }

    let event;
    try {
      event = JSON.parse(Buffer.from(rawBody).toString('utf8'));
    } catch {
      return reply(400, { error: 'bad_request' });
    }

    const type = String(event?.type ?? '');
    const data = event?.data ?? {};
    const eventId = String(event?.id ?? `${type}:${data.payment_id ?? event?.subject ?? ''}`);

    // Bold reintenta: un evento ya procesado no se repite
    if (await store.seen(eventId)) return reply(200, { ok: true, duplicate: true });

    const key = data.metadata?.reference ?? '';
    let order = await store.find(key);
    const status = STATUS_BY_TYPE[type];

    if (order && status) {
      order = await store.update(
        order.reference,
        {
          status,
          paymentId: data.payment_id ?? event.subject ?? null,
          paymentMethod: data.payment_method ?? null,
          updatedAt: event.time ?? new Date().toISOString(),
        },
        eventId,
      );
    }

    console.log(`[webhook] ${type} · ${order?.reference ?? key ?? 'sin referencia'} · ${order ? 'pedido encontrado' : 'sin pedido'}`);

    if (type === 'SALE_APPROVED' || type === 'VOID_APPROVED') {
      try {
        await withTimeout(notify(buildStoreEmail({ type, data, order })), NOTIFY_TIMEOUT_MS);
      } catch (error) {
        // el pago ya quedó registrado; el aviso fallido no debe hacer reintentar a Bold
        console.error('[webhook] no se pudo enviar el aviso', error.message);
      }
    }

    await store.markSeen(eventId);
    return reply(200, { ok: true });
  };
}
