import fs from 'node:fs';
const css = fs.readFileSync('audit/colebuxton/base.css', 'utf8') + fs.readFileSync('audit/colebuxton/styles.css', 'utf8');
console.log('prefers-reduced-motion rules:', (css.match(/prefers-reduced-motion/g) ?? []).length);
console.log('prefers-color-scheme rules:', (css.match(/prefers-color-scheme/g) ?? []).length);
const pdp = fs.readFileSync('audit/colebuxton/product.html', 'utf8');
console.log('breadcrumb markup:', /aria-label="[^"]*breadcrumb|class="[^"]*breadcrumb/i.test(pdp));
console.log('BreadcrumbList JSON-LD:', pdp.includes('BreadcrumbList'));
console.log('h1 count PDP:', (pdp.match(/<h1\b/gi) ?? []).length);
