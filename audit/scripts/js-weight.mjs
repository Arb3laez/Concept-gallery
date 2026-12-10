import fs from 'node:fs';
const assets = JSON.parse(fs.readFileSync('audit/colebuxton/assets.json', 'utf8'));
const js = assets.filter((a) => /\.js(\?|$)/i.test(a.url));

let decoded = 0;
let encoded = 0;
let withLength = 0;
for (const a of js) {
  const res = await fetch(a.url, { headers: { 'user-agent': 'Mozilla/5.0 Chrome/131', 'accept-encoding': 'br, gzip', accept: '*/*' } });
  const buf = Buffer.from(await res.arrayBuffer());
  decoded += buf.length;
  const cl = res.headers.get('content-length');
  if (cl) { encoded += Number(cl); withLength++; }
}
console.log(`JS files: ${js.length}; decoded: ${(decoded / 1024).toFixed(1)} KB; encoded(brotli/gzip) measured: ${(encoded / 1024).toFixed(1)} KB across ${withLength} files`);
