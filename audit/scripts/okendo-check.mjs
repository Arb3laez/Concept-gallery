import fs from 'node:fs';
const html = fs.readFileSync('audit/colebuxton/product.html', 'utf8');
const re = /okendo/gi;
let m;
const ctx = [];
while ((m = re.exec(html)) && ctx.length < 6) {
  ctx.push(html.slice(Math.max(0, m.index - 90), m.index + 70).replace(/\s+/g, ' '));
}
for (const c of ctx) console.log('…' + c + '…\n');
