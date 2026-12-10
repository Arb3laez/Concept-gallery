import fs from 'node:fs';

const html = fs.readFileSync(process.argv[2], 'utf8');
const base = 'https://www.colebuxton.com/';
const maxImages = Number(process.argv[3] ?? 14);

const abs = (u) => { try { return new URL(u, base).href; } catch { return null; } };

const scriptSrcs = [...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)].map((m) => abs(m[1])).filter(Boolean);
const cssHrefs = [...html.matchAll(/<link\b[^>]*rel\s*=\s*["']stylesheet["'][^>]*href\s*=\s*["']([^"']+)["']/gi)].map((m) => abs(m[1])).filter(Boolean);
const preloadHrefs = [...html.matchAll(/<link\b[^>]*rel\s*=\s*["'](?:preload|modulepreload)["'][^>]*href\s*=\s*["']([^"']+)["']/gi)].map((m) => abs(m[1])).filter(Boolean);
const imgSrcs = [...html.matchAll(/<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)].map((m) => abs(m[1]))
  .filter((u) => u && !u.startsWith('data:')).slice(0, maxImages);

const urls = [...new Set([...cssHrefs, ...preloadHrefs, ...scriptSrcs, ...imgSrcs])];

async function sizeOf(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': 'Mozilla/5.0 Chrome/131.0', 'accept-encoding': 'br, gzip', accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8' } });
    const buf = Buffer.from(await res.arrayBuffer());
    const cl = res.headers.get('content-length');
    return { url, ok: res.ok, status: res.status, bytes: buf.length, declared: cl ? Number(cl) : null, type: res.headers.get('content-type'), cache: res.headers.get('cache-control') ?? res.headers.get('cf-cache-status') };
  } catch (e) {
    return { url, ok: false, error: String(e).slice(0, 80) };
  } finally { clearTimeout(timer); }
}

const results = [];
const CONCURRENCY = 8;
for (let i = 0; i < urls.length; i += CONCURRENCY) {
  results.push(...await Promise.all(urls.slice(i, i + CONCURRENCY).map(sizeOf)));
}

const kind = (u) => {
  if (/\.css(\?|$)/i.test(u)) return 'css';
  if (/\.(png|jpe?g|webp|avif|gif|svg)(\?|$)/i.test(u) || /cdn\/shop\/files/.test(u)) return 'image';
  return 'js';
};
const groups = {};
for (const r of results) {
  const k = kind(r.url);
  groups[k] ??= { count: 0, bytes: 0, failed: 0 };
  groups[k].count++;
  groups[k].bytes += r.bytes ?? 0;
  if (!r.ok) groups[k].failed++;
}

console.log('=== TOTALS BY TYPE ===');
for (const [k, g] of Object.entries(groups)) {
  console.log(`${k.padEnd(6)} count=${String(g.count).padStart(3)} bytes=${(g.bytes / 1024).toFixed(1).padStart(9)} KB  failed=${g.failed}`);
}
console.log(`\n=== TOP 30 HEAVIEST ===`);
for (const r of results.filter((x) => x.ok).sort((a, b) => b.bytes - a.bytes).slice(0, 30)) {
  console.log(`${(r.bytes / 1024).toFixed(1).padStart(8)} KB  ${(r.type ?? '').split(';')[0].padEnd(24)} ${r.url.replace('https://www.colebuxton.com', '')}`);
}
console.log(`\n=== FAILED ===`);
for (const r of results.filter((x) => !x.ok)) console.log(`${r.status ?? 'ERR'}  ${r.url}  ${r.error ?? ''}`);

fs.writeFileSync('audit/colebuxton/assets.json', JSON.stringify(results, null, 2));
