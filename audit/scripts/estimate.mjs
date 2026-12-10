import fs from 'node:fs';

const html = fs.readFileSync('audit/colebuxton/index.html', 'utf8');
const base = 'https://www.colebuxton.com/';
const abs = (u) => new URL(u.replaceAll('&amp;', '&'), base).href;

const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]).map((tag) => {
  const attr = (name) => new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)?.[1];
  return { src: attr('src'), srcset: attr('srcset'), sizes: attr('sizes'), loading: attr('loading'), fetchpriority: attr('fetchpriority'), alt: attr('alt') };
});

function parseSizes(sizes, vw) {
  if (!sizes) return undefined;
  const parts = sizes.split(',').map((s) => s.trim()).filter((s) => s && s !== 'auto');
  for (const p of parts) {
    const m = /^\(([^)]+)\)\s*(.+)$/.exec(p);
    const cond = m?.[1];
    const val = (m ? m[2] : p).trim();
    if (cond) {
      const min = /min-width:\s*(\d+(?:\.\d+)?)px/.exec(cond);
      const max = /max-width:\s*(\d+(?:\.\d+)?)px/.exec(cond);
      if (min && vw < Number(min[1])) continue;
      if (max && vw > Number(max[1])) continue;
    }
    if (val.endsWith('vw')) return (Number.parseFloat(val) / 100) * vw;
    if (val.endsWith('px')) return Number.parseFloat(val);
    return undefined;
  }
  return undefined;
}

function pick(srcset, target) {
  const cands = [...srcset.matchAll(/([^\s,]+)\s+(\d+)w/g)].map((m) => ({ url: m[1], w: Number(m[2]) }));
  if (!cands.length) return null;
  cands.sort((a, b) => a.w - b.w);
  return cands.find((c) => c.w >= target) ?? cands.at(-1);
}

async function weigh(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 Chrome/131', accept: 'image/avif,image/webp,image/*,*/*;q=0.8', 'accept-encoding': 'br, gzip' } });
  const buf = Buffer.from(await res.arrayBuffer());
  return { bytes: buf.length, type: res.headers.get('content-type') };
}

for (const [label, vw] of [['DESKTOP 1440px', 1440], ['MOBILE 390px', 390]]) {
  const chosen = [];
  for (const img of imgs) {
    if (!img.srcset) { if (img.src) chosen.push({ url: abs(img.src), eager: img.loading !== 'lazy' }); continue; }
    const target = parseSizes(img.sizes, vw) ?? vw;
    const c = pick(img.srcset, target);
    if (c) chosen.push({ url: abs(c.url), w: c.w, eager: img.loading !== 'lazy', fp: img.fetchpriority });
  }
  const unique = [...new Map(chosen.map((c) => [c.url, c])).values()];
  let total = 0;
  let eagerTotal = 0;
  const types = {};
  for (let i = 0; i < unique.length; i += 10) {
    const batch = unique.slice(i, i + 10);
    const res = await Promise.all(batch.map((c) => weigh(c.url).catch(() => ({ bytes: 0, type: 'err' }))));
    res.forEach((r, j) => {
      total += r.bytes;
      if (batch[j].eager) eagerTotal += r.bytes;
      types[r.type.split(';')[0]] = (types[r.type.split(';')[0]] ?? 0) + 1;
    });
  }
  console.log(`${label}: ${unique.length} imágenes distintas, ${(total / 1024 / 1024).toFixed(2)} MB total estimado (${(eagerTotal / 1024 / 1024).toFixed(2)} MB en carga eager)`);
  console.log(`  formatos: ${JSON.stringify(types)}`);
  const heavy = [...unique].slice(0, 0);
}
