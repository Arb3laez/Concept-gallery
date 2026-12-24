/**
 * Imagen del pedido para el checkout de Bold.
 *
 * Bold muestra una sola imagen por link (image_url). Para que se vean todas
 * las piezas, la armamos al vuelo: la foto de producto (frente) de cada pieza,
 * recortada a la camiseta, en una cuadrícula 3:4 como la caja de Bold.
 *
 * URL: /api/bold/image/<slug>~<slug>.jpg  (solo piezas del catálogo, máx. 8)
 * No lleva datos del cliente: solo qué camisetas son.
 */
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { getPiece } from '../src/data/catalog.js';

const PUBLIC_DIR = new URL('../public/', import.meta.url);

export const MAX_PIECES = 8;
const WIDTH = 900;
const HEIGHT = 1200;
const GAP = 12;
const BACKGROUND = '#ffffff';
const SLUG_RE = /^[a-z0-9-]{1,40}$/;

const frontOf = (slug) => {
  const piece = getPiece(slug);
  if (!piece || piece.archive || !piece.product?.front) return null;
  return piece.product.front;
};

/** Ruta pública de la imagen para estas piezas (en orden, sin repetir). */
export function orderImagePath(slugs) {
  const unique = [...new Set(slugs)].filter((slug) => frontOf(slug)).slice(0, MAX_PIECES);
  return unique.length ? `/api/bold/image/${unique.join('~')}.jpg` : null;
}

/** "amor~vida.jpg" → ['amor', 'vida'], o null si algo no es válido. */
export function parseOrderImageFile(file) {
  const match = /^([a-z0-9~-]+)\.jpg$/.exec(String(file ?? ''));
  if (!match) return null;
  const slugs = match[1].split('~');
  if (!slugs.length || slugs.length > MAX_PIECES) return null;
  if (new Set(slugs).size !== slugs.length) return null;
  if (!slugs.every((slug) => SLUG_RE.test(slug) && frontOf(slug))) return null;
  return slugs;
}

export const firstFrontPath = (slugs) => frontOf(slugs[0]);

const fileFor = (slug) => fileURLToPath(new URL(frontOf(slug).replace(/^\//, ''), PUBLIC_DIR));

// columnas que dan las celdas cuadradas más grandes dentro de 900×1200
function layout(count) {
  let best = { cols: 1, rows: count, cell: 0 };
  for (let cols = 1; cols <= count; cols += 1) {
    const rows = Math.ceil(count / cols);
    const cell = Math.floor(Math.min((WIDTH - GAP * (cols + 1)) / cols, (HEIGHT - GAP * (rows + 1)) / rows));
    if (cell > best.cell) best = { cols, rows, cell };
  }
  return best;
}

// recorte cuadrado alrededor de la camiseta (las fotos de producto son 3:4 con la prenda al centro)
async function shirtTile(slug, size) {
  const image = sharp(fileFor(slug));
  const { width, height } = await image.metadata();
  const side = Math.min(Math.round(width * 0.96), height);
  const left = Math.max(0, Math.round((width - side) / 2));
  const top = Math.max(0, Math.min(height - side, Math.round(height * 0.126)));
  return image.extract({ left, top, width: side, height: side }).resize(size, size).toBuffer();
}

export async function renderOrderImage(slugs) {
  if (slugs.length === 1) {
    return sharp(fileFor(slugs[0])).resize(WIDTH, HEIGHT, { fit: 'cover' }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  }

  const { cols, rows, cell } = layout(slugs.length);
  const gridWidth = cols * cell + (cols - 1) * GAP;
  const gridHeight = rows * cell + (rows - 1) * GAP;
  const offsetX = Math.round((WIDTH - gridWidth) / 2);
  const offsetY = Math.round((HEIGHT - gridHeight) / 2);

  const tiles = await Promise.all(slugs.map((slug) => shirtTile(slug, cell)));
  const composites = tiles.map((input, index) => {
    const row = Math.floor(index / cols);
    // la última fila incompleta va centrada
    const inRow = row === rows - 1 ? slugs.length - row * cols : cols;
    const rowOffset = Math.round(((cols - inRow) * (cell + GAP)) / 2);
    const col = index % cols;
    return { input, left: offsetX + rowOffset + col * (cell + GAP), top: offsetY + row * (cell + GAP) };
  });

  return sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: BACKGROUND } })
    .composite(composites)
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
}

/** Respuesta lista para el servidor local y Vercel. */
export async function orderImageResponse(file) {
  const slugs = parseOrderImageFile(file);
  if (!slugs) return { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' }, body: 'not found' };
  try {
    const body = await renderOrderImage(slugs);
    return {
      status: 200,
      headers: {
        'content-type': 'image/jpeg',
        'cache-control': 'public, max-age=86400, s-maxage=604800',
      },
      body,
    };
  } catch (error) {
    // si sharp falla, al menos la foto de la primera pieza
    console.error('[imagen] no se pudo armar la imagen del pedido', error.message);
    return { status: 302, headers: { location: firstFrontPath(slugs), 'cache-control': 'no-store' }, body: '' };
  }
}
