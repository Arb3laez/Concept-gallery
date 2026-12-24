/**
 * Función de Vercel: POST /api/bold/link
 * Misma lógica que server.mjs (server/link-handler.js).
 *
 * Variables de entorno en Vercel (Settings → Environment Variables):
 *   BOLD_API_KEY  llave de identidad de Bold (nunca en el repo)
 *   BASE_URL      https://tu-dominio (para callback_url e image_url)
 *
 * Vercel no tiene disco: los pedidos van a Redis (Upstash) si están
 * UPSTASH_REDIS_REST_URL/TOKEN o KV_REST_API_URL/TOKEN. Sin eso solo quedan
 * en el log con el prefijo [pedido] y el webhook no los encuentra.
 */
import { createLinkHandler } from '../../server/link-handler.js';
import { orderStoreFromEnv } from '../../server/order-store.js';

const store = orderStoreFromEnv(process.env);

const handle = createLinkHandler({
  apiKey: process.env.BOLD_API_KEY ?? '',
  apiBase: process.env.BOLD_API_BASE ?? 'https://integrations.api.bold.co',
  baseUrl: (process.env.BASE_URL ?? '').replace(/\/+$/, ''),
  recordOrder: async (record) => {
    await store.save(record);
    // sin Redis el pedido solo sobrevive en el log de la función
    if (store.kind !== 'redis') console.log('[pedido]', JSON.stringify(record));
  },
});

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method_not_allowed' });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      res.status(400).json({ error: 'bad_request', message: 'json_invalido' });
      return;
    }
  }

  const ip = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || 'desconocida';

  try {
    const { status, payload } = await handle(body, ip);
    res.status(status).json(payload);
  } catch (error) {
    console.error('[bold] fallo inesperado', error);
    res.status(500).json({ error: 'internal_error' });
  }
}
