/**
 * Función de Vercel: POST /api/bold/webhook
 * Misma lógica que server.mjs (server/webhook-handler.js).
 *
 * Variables de entorno en Vercel:
 *   BOLD_SECRET_KEY                  llave secreta de Bold (firma del webhook)
 *   UPSTASH_REDIS_REST_URL / _TOKEN  pedidos guardados al crear el link
 *   RESEND_API_KEY, NOTIFY_EMAIL_TO  aviso por correo a la tienda
 *
 * Usa la firma Web (Request → Response) para leer el cuerpo crudo: la firma de
 * Bold se calcula sobre los bytes exactos que envía.
 */
import { createWebhookHandler } from '../../server/webhook-handler.js';
import { orderStoreFromEnv } from '../../server/order-store.js';
import { notifierFromEnv } from '../../server/notify.js';

const handle = createWebhookHandler({
  secretKey: process.env.BOLD_SECRET_KEY ?? '',
  store: orderStoreFromEnv(process.env),
  notify: notifierFromEnv(process.env),
});

const json = (status, payload) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export async function POST(request) {
  try {
    const raw = Buffer.from(await request.arrayBuffer());
    const { status, payload } = await handle(raw, request.headers.get('x-bold-signature'));
    return json(status, payload);
  } catch (error) {
    console.error('[webhook] fallo inesperado', error);
    return json(500, { error: 'internal_error' });
  }
}

export function GET() {
  return json(405, { error: 'method_not_allowed' });
}
