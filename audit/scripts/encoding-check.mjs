import fs from 'node:fs';
const html = fs.readFileSync('audit/colebuxton/product.html', 'utf8');
const idx = html.indexOf('film');
console.log('charset meta:', /<meta[^>]+charset=["']?([\w-]+)/i.exec(html)?.[1]);
console.log('snippet:', JSON.stringify(html.slice(idx - 50, idx + 70)));
console.log('mojibake "â€™" present:', html.includes('â€™'));
console.log('U+2019 count:', (html.match(/\u2019/g) ?? []).length);
console.log('U+FFFD count:', (html.match(/\uFFFD/g) ?? []).length);
