import fs from 'node:fs';

const url = process.argv[2];
const out = process.argv[3];
const t0 = performance.now();
const res = await fetch(url, {
  redirect: 'follow',
  headers: {
    'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
    'accept-language': 'es-CO,es;q=0.9,en;q=0.8',
    'accept-encoding': 'gzip, deflate, br',
  },
});
const ttfb = performance.now() - t0;
const buf = Buffer.from(await res.arrayBuffer());
const total = performance.now() - t0;
fs.writeFileSync(out, buf);
const hdrs = Object.fromEntries(res.headers);
console.log(JSON.stringify({
  status: res.status,
  finalUrl: res.url,
  ttfbMs: Math.round(ttfb),
  totalMs: Math.round(total),
  bytes: buf.length,
  headers: hdrs,
}, null, 2));
