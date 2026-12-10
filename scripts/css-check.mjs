import fs from 'node:fs';

const css = fs.readFileSync('src/styles.css', 'utf8');
const open = (css.match(/\{/g) ?? []).length;
const close = (css.match(/\}/g) ?? []).length;
console.log(`llaves: ${open} abren / ${close} cierran ${open === close ? '✓' : '✗'}`);

const rules = (css.match(/[^{}]+\{[^{}]*\}/g) ?? []).length;
console.log(`reglas aproximadas: ${rules}`);

// clases usadas en plantillas vs declaradas en CSS
const views = fs.readFileSync('src/views.js', 'utf8') + fs.readFileSync('src/app.js', 'utf8');
const used = new Set([...views.matchAll(/class="([^"$]+)"/g)].flatMap((m) => m[1].split(/\s+/)).filter(Boolean));
const declared = new Set([...css.matchAll(/\.([a-zA-Z0-9_-]+)/g)].map((m) => m[1]));

const missing = [...used].filter((name) => !declared.has(name));
console.log(`clases usadas: ${used.size} | sin estilo: ${missing.length}`);
if (missing.length) console.log('  ', missing.join(', '));

// variables CSS declaradas y usadas
const varsDeclared = new Set([...css.matchAll(/--([a-z0-9-]+)\s*:/g)].map((m) => m[1]));
const varsUsed = new Set([...css.matchAll(/var\(--([a-z0-9-]+)\)/g)].map((m) => m[1]));
const varsMissing = [...varsUsed].filter((v) => !varsDeclared.has(v));
console.log(`variables: ${varsDeclared.size} declaradas, ${varsUsed.size} usadas, ${varsMissing.length} sin definir`);
if (varsMissing.length) console.log('  ', varsMissing.join(', '));
