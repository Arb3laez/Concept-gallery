import fs from 'node:fs';

const path = 'informe-colebuxton.md';
let text = fs.readFileSync(path, 'utf8');

const edits = [
  [
    '| Auditar apps: `vennapps`, `perf-kit`, `privacy-banner` (86 KB), `cartbite` | −150-200 KB y menos JS de terceros |',
    '| Auditar apps: `vennapps`, `perf-kit`, `privacy-banner` (86 KB), `cartbite` | ≈300 KB de JS decodificado menos (≈85 KB en red) y menos terceros con acceso al usuario |',
  ],
  [
    '| `<picture>` con `source type="image/avif"` | −20-30 % adicional en imágenes |',
    '| `<picture>` con `source type="image/avif"` | 10-30 % adicional en las imágenes donde el CDN tenga AVIF disponible |',
  ],
];

for (const [from, to] of edits) {
  if (!text.includes(from)) {
    console.log('NO ENCONTRADO:', from.slice(0, 60));
    continue;
  }
  text = text.replace(from, to);
  console.log('OK:', from.slice(0, 60));
}

fs.writeFileSync(path, text, 'utf8');
console.log('guardado, bytes:', Buffer.byteLength(text));
