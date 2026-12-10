import fs from 'node:fs';
import { CAPSULES, PIECES } from '../src/data/catalog.js';
import {
  archivePage,
  capsulePage,
  catalogPage,
  homePage,
  notFoundPage,
  piecePage,
  thanksPage,
} from '../src/views.js';

const out = new URL('../.smoke/', import.meta.url);
fs.mkdirSync(out, { recursive: true });

const pages = {
  home: homePage(),
  catalogo: catalogPage(),
  archivo: archivePage(),
  gracias: thanksPage(),
  '404': notFoundPage(),
  ['capsula-' + CAPSULES[0].id]: capsulePage(CAPSULES[0]),
  ['pieza-' + PIECES[0].slug]: piecePage(PIECES[0]),
};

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

// cobertura de rutas: cada cápsula y pieza debe renderizar
for (const capsule of CAPSULES) {
  const html = capsulePage(capsule);
  if (!html.includes(capsule.name)) {
    failures += 1;
    console.log(`✗ cápsula ${capsule.id} no contiene su nombre`);
  }
}
for (const piece of PIECES) {
  const html = piecePage(piece);
  if (!html.includes(piece.name) || !html.includes(piece.photos.length ? '/catalog/' : '')) {
    failures += 1;
    console.log(`✗ pieza ${piece.slug} incompleta`);
  }
}

console.log(failures === 0 ? '\nOK: todas las vistas renderizan' : `\n${failures} fallos`);
process.exit(failures === 0 ? 0 : 1);
