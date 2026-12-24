/**
 * Función de Vercel: GET /api/bold/image/<slug>~<slug>.jpg
 * Imagen con las piezas del pedido para el checkout de Bold
 * (server/order-image.js). vercel.json incluye public/products en la función.
 */
import { orderImageResponse } from '../../../server/order-image.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).end();
    return;
  }
  const { status, headers, body } = await orderImageResponse(req.query.file);
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
  res.status(status).end(body);
}
