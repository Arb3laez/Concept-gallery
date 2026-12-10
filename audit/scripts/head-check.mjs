import fs from 'node:fs';

const html = fs.readFileSync('audit/colebuxton/index.html', 'utf8');
const head = html.slice(0, html.indexOf('</head>'));
const clean = (s) => s.replace(/\s+/g, ' ').trim();

console.log('=== <link> tags en <head> ===');
for (const m of head.matchAll(/<link\b[^>]*>/gi)) console.log(clean(m[0]).slice(0, 165));

console.log('\n=== scripts SIN async/defer en head ===');
const blocking = [...head.matchAll(/<script\b([^>]*)>/gi)].filter((m) => /\bsrc=/i.test(m[1]) && !/\basync\b|\bdefer\b|\btype=["']module["']/i.test(m[1]));
console.log(blocking.length ? blocking.map((m) => clean(m[1]).slice(0, 150)).join('\n') : 'ninguno');

console.log('\n=== scripts type=module (diferidos por defecto) ===');
const modules = [...head.matchAll(/<script\b([^>]*type=["']module["'][^>]*)>/gi)];
console.log(modules.length + ' en head');

console.log('\n=== hero / LCP candidate ===');
const heroMatch = /<img\b[^>]*(?:homealone-desktop|desktop-holiday)[^>]*>/i.exec(html);
console.log(heroMatch ? clean(heroMatch[0]).slice(0, 600) : 'no encontrado');

console.log('\n=== skip link / main landmark ===');
console.log('skip link:', /href=["']#(?:main|MainContent|content)["']/i.test(html));
console.log('<main>:', (html.match(/<main\b/gi) ?? []).length);
console.log('aria-live:', (html.match(/aria-live=/gi) ?? []).length);
console.log('aria-label:', (html.match(/aria-label=/gi) ?? []).length);

console.log('\n=== inputs y labels ===');
const inputs = [...html.matchAll(/<input\b[^>]*>/gi)].map((m) => m[0]);
const unlabeled = inputs.filter((t) => !/aria-label|aria-labelledby|type=["'](hidden|submit|checkbox)["']/i.test(t) && !/id=["'][^"']+["']/i.test(t));
console.log(`inputs: ${inputs.length}; sin aria-label ni id: ${unlabeled.length}`);
const labelledByIds = [...html.matchAll(/<label\b[^>]*for=["']([^"']+)["']/gi)].map((m) => m[1]);
const inputIds = new Set(inputs.map((t) => /id=["']([^"']+)["']/i.exec(t)?.[1]).filter(Boolean));
console.log(`labels for=: ${labelledByIds.length}; de ellos apuntan a un input existente: ${labelledByIds.filter((id) => inputIds.has(id)).length}`);

console.log('\n=== botones icono sin texto accesible ===');
const buttons = [...html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi)];
const iconOnly = buttons.filter((b) => {
  const tag = b[0].slice(0, b[0].indexOf('>') + 1);
  const inner = b[1].replace(/<[^>]*>/g, '').replace(/&nbsp;/g, '').trim();
  return inner === '' && !/aria-label|aria-labelledby|title=/i.test(tag);
});
console.log(`botones: ${buttons.length}; solo-icono sin nombre accesible: ${iconOnly.length}`);
for (const b of iconOnly.slice(0, 5)) console.log('  ' + clean(b[0].slice(0, 140)));

console.log('\n=== colores ===');
const vars = [...html.matchAll(/--color-(background|foreground|text|primary|border)[a-z0-9-]*:\s*([^;]+);/gi)].map((m) => `${m[0].trim()}`);
console.log([...new Set(vars)].slice(0, 10).join('\n') || 'no encontrados en inline styles');
const bodyStyle = /<body[^>]*style=["']([^"']*)/i.exec(html)?.[1];
console.log('body style:', bodyStyle?.slice(0, 200) ?? '(ninguno)');
