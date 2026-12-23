import fs from 'node:fs';
import { ARCHIVE_PIECES, COLLECTIONS, PIECES } from '../src/data/catalog.js';
import {
  archivePage,
  catalogPage,
  collectionDetailPage,
  collectionsPage,
  homePage,
  notFoundPage,
  piecePage,
  thanksPage,
} from '../src/views.js';

const out = new URL('../.smoke/', import.meta.url);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const pages = {
  home: homePage(),
  catalogo: catalogPage(),
  colecciones: collectionsPage(),
  archivo: archivePage(),
  gracias: thanksPage(),
  '404': notFoundPage(),
};
// todas las colecciones y fichas, también las de archivo: check-assets revisa
// las imágenes que salen en estas páginas
for (const collection of COLLECTIONS) pages['coleccion-' + collection.slug] = collectionDetailPage(collection);
for (const piece of [...PIECES, ...ARCHIVE_PIECES]) pages['pieza-' + piece.slug] = piecePage(piece);

let failures = 0;

for (const [name, html] of Object.entries(pages)) {
  const file = new URL(`${name}.html`, out);
  fs.writeFileSync(file, html);

  const problems = [];
  if (!html || html.length < (name === '404' ? 200 : 500)) problems.push('html demasiado corto');
  if (/undefined|\[object Object\]|NaN/.test(html)) problems.push('valor no resuelto');
  if (/src=""/.test(html)) problems.push('img sin src');
  if ((html.match(/href="\/capsula\//g) ?? []).length && !html.includes('/capsula/')) problems.push('rutas rotas');

  if (problems.length) {
    failures += 1;
    console.log(`✗ ${name}: ${problems.join(', ')}`);
  } else {
    console.log(`✓ ${name} — ${(html.length / 1024).toFixed(1)} KB, ${(html.match(/<img/g) ?? []).length} imgs, ${(html.match(/<a /g) ?? []).length} enlaces`);
  }
}

// cobertura de rutas: cada colección y pieza debe renderizar
for (const collection of COLLECTIONS.filter((item) => !item.current)) {
  const html = collectionDetailPage(collection);
  if (!html.includes(collection.name)) {
    failures += 1;
    console.log(`✗ colección ${collection.slug} incompleta`);
  }
}
for (const piece of PIECES) {
  const html = pages['pieza-' + piece.slug];
  if (!html.includes(piece.name) || !html.includes(piece.photos.length ? '/catalog/' : '')) {
    failures += 1;
    console.log(`✗ pieza ${piece.slug} incompleta`);
  }
}

console.log(failures === 0 ? '\nOK: todas las vistas renderizan' : `\n${failures} fallos`);
process.exit(failures === 0 ? 0 : 1);
