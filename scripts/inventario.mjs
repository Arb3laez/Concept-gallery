/**
 * Pasa el inventario de Excel a la web: genera src/data/stock.js con qué
 * tallas tienen unidades (sí/no) de cada prenda en venta.
 *
 * Uso:
 *   npm run inventario                      (usa el archivo por defecto)
 *   npm run inventario -- "ruta/al/inventario.xlsx"
 *
 * Lee la hoja «Inventario» (formato con foto por prenda): columna Referencia
 * (CLX-001, CLX-W002…) y columnas S, M y L con las unidades. Una celda vacía
 * cuenta como talla no disponible.
 *
 * A la web llegan las unidades con tope de MAX_UNITS_SHOWN (5, lo máximo que
 * se puede pedir por línea): con 12 unidades se publica 5. El archivo
 * generado es público. Después de correrlo: revisa el resumen, haz commit y
 * publica.
 *
 * Sin dependencias: el .xlsx es un zip con XML y se lee con zlib.
 */
import fs from 'node:fs';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { COLLECTIONS, MAX_UNITS_SHOWN, PIECES, sizesFor } from '../src/data/catalog.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_FILE = path.join(root, 'data', 'inventario', 'Inventario Concept Gallery - con fotos.xlsx');
const OUT = path.join(root, 'src', 'data', 'stock.js');
const PREFIX = { CLX: 'climax', PSH: 'private-show', LNF: 'love-and-friendship', VAR: 'variety' };

/* ------------------------------------------------------------- lector xlsx */

function openZip(buffer) {
  let eocd = buffer.length - 22;
  while (eocd >= 0 && buffer.readUInt32LE(eocd) !== 0x06054b50) eocd -= 1;
  if (eocd < 0) throw new Error('No parece un archivo .xlsx (zip sin directorio central).');
  const entries = new Map();
  let pos = buffer.readUInt32LE(eocd + 16);
  for (let i = buffer.readUInt16LE(eocd + 10); i > 0; i -= 1) {
    const nameLength = buffer.readUInt16LE(pos + 28);
    entries.set(buffer.toString('utf8', pos + 46, pos + 46 + nameLength), {
      method: buffer.readUInt16LE(pos + 10),
      size: buffer.readUInt32LE(pos + 20),
      offset: buffer.readUInt32LE(pos + 42),
    });
    pos += 46 + nameLength + buffer.readUInt16LE(pos + 30) + buffer.readUInt16LE(pos + 32);
  }
  return (name) => {
    const entry = entries.get(name);
    if (!entry) return null;
    const start = entry.offset + 30 + buffer.readUInt16LE(entry.offset + 26) + buffer.readUInt16LE(entry.offset + 28);
    const data = buffer.subarray(start, start + entry.size);
    return (entry.method === 8 ? inflateRawSync(data) : data).toString('utf8');
  };
}

const decode = (text) =>
  text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Number.parseInt(n, 16)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

const textOf = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => decode(m[1])).join('');
const attr = (attrs, name) => attrs.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1];

/** Filas de la hoja `sheetName` como { número: { columna: valor } }. */
function readSheet(file, sheetName) {
  const read = openZip(fs.readFileSync(file));
  const shared = [...(read('xl/sharedStrings.xml') ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));
  const workbook = read('xl/workbook.xml') ?? '';
  const rels = read('xl/_rels/workbook.xml.rels') ?? '';
  const sheets = [...workbook.matchAll(/<sheet\s([^>]*)\/>/g)].map((m) => ({
    name: decode(attr(m[1], 'name') ?? ''),
    rid: attr(m[1], 'r:id'),
  }));
  const sheet = sheets.find((s) => s.name === sheetName) ?? sheets[0];
  if (!sheet) throw new Error('El Excel no tiene hojas.');
  const rel = [...rels.matchAll(/<Relationship\s([^>]*)\/>/g)].map((m) => m[1]).find((a) => attr(a, 'Id') === sheet.rid);
  const target = attr(rel ?? '', 'Target')?.replace(/^\//, '');
  const xml = target && read(target.startsWith('xl/') ? target : `xl/${target}`);
  if (!xml) throw new Error(`No se pudo leer la hoja «${sheet.name}».`);

  const rows = {};
  for (const cell of xml.matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const ref = attr(cell[1], 'r') ?? '';
    const [, col, row] = ref.match(/^([A-Z]+)(\d+)$/) ?? [];
    if (!col) continue;
    const body = cell[2] ?? '';
    const type = attr(cell[1], 't');
    const raw = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
    let value = null;
    if (type === 's' && raw !== undefined) value = shared[Number(raw)];
    else if (type === 'inlineStr') value = textOf(body);
    else if (raw !== undefined) value = decode(raw);
    (rows[row] ??= {})[col] = value;
  }
  return { name: sheet.name, rows };
}

/* ------------------------------------------------------------ inventario */

const file = path.resolve(process.argv[2] ?? DEFAULT_FILE);
if (!fs.existsSync(file)) {
  console.error(`No encuentro el Excel: ${file}`);
  process.exit(1);
}

const { name: sheetName, rows } = readSheet(file, 'Inventario');
const rowNumbers = Object.keys(rows).map(Number).sort((a, b) => a - b);
const headerRow = rowNumbers.find((n) => Object.values(rows[n]).some((v) => String(v ?? '').trim().toLowerCase() === 'referencia'));
if (!headerRow) throw new Error(`La hoja «${sheetName}» no tiene la columna «Referencia».`);
const columnOf = Object.fromEntries(Object.entries(rows[headerRow]).map(([col, v]) => [String(v ?? '').trim().toUpperCase(), col]));
for (const needed of ['REFERENCIA', 'S', 'M', 'L']) {
  if (!columnOf[needed]) throw new Error(`Falta la columna «${needed}» en la fila ${headerRow}.`);
}

const forSale = new Set(PIECES.map((piece) => piece.slug));
const pieceByRef = {};
for (const collection of COLLECTIONS) {
  const prefix = Object.keys(PREFIX).find((key) => PREFIX[key] === collection.slug);
  for (const item of collection.items) if (prefix && item.piece) pieceByRef[`${prefix}-${item.code}`] = item.piece;
}

const stock = {};
const problems = [];
for (const n of rowNumbers.filter((r) => r > headerRow)) {
  const ref = String(rows[n][columnOf.REFERENCIA] ?? '').trim().toUpperCase();
  if (!ref) continue;
  const slug = pieceByRef[ref];
  if (!slug) {
    problems.push(`fila ${n}: la referencia ${ref} no existe en el catálogo`);
    continue;
  }
  if (!forSale.has(slug)) continue; // archivo: no se vende en la web
  stock[slug] = {};
  for (const size of ['S', 'M', 'L']) {
    const value = rows[n][columnOf[size]];
    if (value === null || value === undefined || String(value).trim() === '') {
      stock[slug][size] = 0;
      continue;
    }
    const units = Number(value);
    if (!Number.isFinite(units) || units < 0) {
      problems.push(`fila ${n}: ${ref} talla ${size} tiene «${value}», no un número`);
      stock[slug][size] = 0;
      continue;
    }
    stock[slug][size] = Math.min(Math.floor(units), MAX_UNITS_SHOWN);
  }
}

const missing = PIECES.filter((piece) => !stock[piece.slug]).map((piece) => piece.slug);
if (missing.length) problems.push(`sin fila en el Excel (se venden sin límite): ${missing.join(', ')}`);

const today = new Date().toLocaleDateString('sv-SE'); // AAAA-MM-DD en hora local
const lines = PIECES.filter((piece) => stock[piece.slug]).map((piece) => {
  const sizes = sizesFor(piece).map((size) => `${size}: ${stock[piece.slug][size] ?? 0}`).join(', ');
  return `  ${/^[a-z]+$/.test(piece.slug) ? piece.slug : `'${piece.slug}'`}: { ${sizes} },`;
});

fs.writeFileSync(
  OUT,
  `/**
 * Disponibilidad por talla de las prendas en venta.
 * GENERADO por scripts/inventario.mjs desde «${path.basename(file)}» el ${today}.
 * No lo edites a mano: actualiza el Excel y corre \`npm run inventario\`.
 *
 * Unidades por talla, con tope de ${MAX_UNITS_SHOWN} (más de ${MAX_UNITS_SHOWN} se publica como ${MAX_UNITS_SHOWN}).
 * 0 = agotada: se tacha y no se puede comprar. No se pueden pedir más
 * unidades de las que hay. Una prenda que no está aquí se vende sin límite.
 */
export const STOCK = {
${lines.join('\n')}
};
`,
);

console.log(`Inventario: ${path.basename(file)} · hoja «${sheetName}»`);
for (const piece of PIECES) {
  const s = stock[piece.slug];
  const marks = s ? sizesFor(piece).map((size) => `${size} ${s[size] ? s[size] : '✗'}`).join('  ') : 'sin datos';
  console.log(`  ${piece.name.padEnd(16)} ${marks}`);
}
for (const problem of problems) console.warn(`  aviso: ${problem}`);
console.log(`→ ${path.relative(root, OUT)}`);
