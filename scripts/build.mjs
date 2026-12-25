import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist = path.join(root, 'dist');
const siteUrl = (process.env.SITE_URL ?? '').replace(/\/+$/, '');

/* ---------------------------------------------------------------- helpers */

const copyDir = (from, to) => {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(source, target);
    else fs.copyFileSync(source, target);
  }
};

const kb = (dir) =>
  Math.round(
    fs.readdirSync(dir, { recursive: true }).reduce((total, file) => {
      const full = path.join(dir, file);
      return total + (fs.statSync(full).isFile() ? fs.statSync(full).size : 0);
    }, 0) / 1024,
  );

/* ---------------------------------------------------------------- build */

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

fs.copyFileSync(path.join(root, 'index.html'), path.join(dist, 'index.html'));
copyDir(path.join(root, 'src'), path.join(dist, 'src'));
copyDir(path.join(root, 'public', 'catalog'), path.join(dist, 'catalog'));
copyDir(path.join(root, 'public', 'collections'), path.join(dist, 'collections'));
copyDir(path.join(root, 'public', 'products'), path.join(dist, 'products'));

// Fallback de rutas del SPA (Netlify, Cloudflare Pages, Nginx con la misma regla)
fs.writeFileSync(path.join(dist, '_redirects'), '/*    /index.html   200\n');

// GitHub Pages no lee _redirects: necesita un 404.html con la misma app
fs.copyFileSync(path.join(dist, 'index.html'), path.join(dist, '404.html'));

// robots + sitemap
const routes = ['/', '/colecciones', '/coleccion', '/archivo'];
for (const slug of ['private-show', 'love-and-friendship', 'variety']) routes.push(`/colecciones/${slug}`);
for (const slug of ['amor', 'vida', 'vida-mujer', 'alma', 'paz', 'paz-mujer', 'basica-negra', 'basica-blanca']) {
  routes.push(`/pieza/${slug}`);
}

const robots = ['User-agent: *', 'Allow: /'];
if (siteUrl) robots.push('', `Sitemap: ${siteUrl}/sitemap.xml`);
fs.writeFileSync(path.join(dist, 'robots.txt'), `${robots.join('\n')}\n`);

if (siteUrl) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = routes
    .map((route) => `  <url><loc>${siteUrl}${route}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n');
  fs.writeFileSync(
    path.join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
  );
}

/* ---------------------------------------------------------------- reporte */

const files = fs.readdirSync(dist, { recursive: true }).filter((f) => fs.statSync(path.join(dist, f)).isFile());
const images = files.filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).length;

console.log(`dist/ listo — ${files.length} archivos (${images} imágenes), ${kb(dist)} KB`);
console.log(`  rutas en sitemap: ${siteUrl ? routes.length : 0}${siteUrl ? '' : ' (define SITE_URL para generarlo)'}`);
console.log('  clientes:');
console.log('    netlify deploy --prod --dir=dist');
console.log('    vercel deploy --prod');
console.log('    wrangler pages deploy dist');
