import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const viewsFile = path.join(root, '.smoke', 'home.html');
const html = fs.readFileSync(viewsFile, 'utf8');

// todas las referencias /catalog/… deben existir en disco
const refs = new Set();
for (const file of fs.readdirSync(path.join(root, '.smoke'))) {
  const content = fs.readFileSync(path.join(root, '.smoke', file), 'utf8');
  for (const match of content.matchAll(/\/(?:collections(?:\/(?:catalog|instagram|samples))?|catalog|products)\/[a-z0-9-]+\.(?:jpg|png|mp4)/g)) refs.add(match[0]);
}

let missing = 0;
for (const ref of refs) {
  const target = path.join(root, 'public', ref.replace(/^\//, ''));
  if (!fs.existsSync(target)) {
    missing += 1;
    console.log('FALTA', ref);
  }
}
console.log(`referencias: ${refs.size}; faltantes: ${missing}`);

// enlaces internos deben apuntar a rutas conocidas
const routes = new Set(['/', '/colecciones', '/coleccion', '/catalogo', '/archivo']);
const links = new Set();
for (const file of fs.readdirSync(path.join(root, '.smoke'))) {
  const content = fs.readFileSync(path.join(root, '.smoke', file), 'utf8');
  for (const match of content.matchAll(/href="(\/[^"]*)"/g)) links.add(match[1]);
}
const unknown = [...links].filter((href) => {
  if (href.startsWith('//') || href.startsWith('/catalog/')) return false;
  const base = href.split('#')[0] || '/';
  return !routes.has(href) && !base.startsWith('/pieza/') && !base.startsWith('/colecciones/') && !routes.has(base);
});
console.log('enlaces internos:', links.size, '| desconocidos:', unknown.length ? unknown : 'ninguno');
