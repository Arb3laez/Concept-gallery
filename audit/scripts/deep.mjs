import fs from 'node:fs';

const mode = process.argv[2];
const file = process.argv[3];
const raw = fs.readFileSync(file, 'utf8');

if (mode === 'css') {
  const faces = [...raw.matchAll(/@font-face\s*\{([\s\S]*?)\}/gi)].map((m) => m[1]);
  const fam = (s) => /font-family:\s*([^;]+)/i.exec(s)?.[1]?.trim();
  const disp = (s) => /font-display:\s*([a-z]+)/i.exec(s)?.[1];
  const src = (s) => /src:\s*url\(["']?([^"')]+)/i.exec(s)?.[1];
  console.log(`@font-face blocks: ${faces.length}`);
  for (const f of faces) console.log(`  family=${fam(f)}  display=${disp(f) ?? '(default auto)'}  src=${src(f)?.slice(-70) ?? ''}`);
  const families = [...new Set([...raw.matchAll(/font-family:\s*([^;{}]+)/gi)].map((m) => m[1].trim()))];
  console.log(`\nfont-family declarations (${families.length} unique):`);
  for (const f of families.slice(0, 12)) console.log(`  ${f.slice(0, 90)}`);
  console.log(`\n:focus-visible rules: ${(raw.match(/:focus-visible/g) ?? []).length}`);
  console.log(`custom props (--): ${(raw.match(/--[a-z0-9-]+\s*:/gi) ?? []).length}`);
  console.log(`bytes: ${Buffer.byteLength(raw)}`);
  console.log(`@media blocks: ${(raw.match(/@media/g) ?? []).length}`);
  console.log(`!important: ${(raw.match(/!important/g) ?? []).length}`);
}

if (mode === 'html') {
  const imgs = [...raw.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const stat = (re) => imgs.filter((t) => re.test(t)).length;
  console.log(`imgs total: ${imgs.length}`);
  console.log(`  loading=lazy: ${stat(/loading=["']lazy["']/i)}`);
  console.log(`  loading=eager: ${stat(/loading=["']eager["']/i)}`);
  console.log(`  no loading attr (eager by default): ${imgs.filter((t) => !/loading=/i.test(t)).length}`);
  console.log(`  fetchpriority=high: ${stat(/fetchpriority=["']high["']/i)}`);
  console.log(`  fetchpriority=low: ${stat(/fetchpriority=["']low["']/i)}`);
  console.log(`  alt missing/empty: ${imgs.filter((t) => !/\balt=/i.test(t) || /\balt=["']\s*["']/i.test(t)).length}`);
  console.log(`\n<h1> tags: ${(raw.match(/<h1\b/gi) ?? []).length}`);
  console.log(`role="heading": ${(raw.match(/role=["']heading["']/gi) ?? []).length}`);
  console.log(`<template> tags: ${(raw.match(/<template\b/gi) ?? []).length}`);
  console.log(`<section> tags: ${(raw.match(/<section\b/gi) ?? []).length}`);
  console.log(`<a href> count: ${(raw.match(/<a\b[^>]*href=/gi) ?? []).length}`);
  console.log(`<button> without aria-label and without text (approx): ${(raw.match(/<button\b(?![^>]*aria-label)[^>]*>\s*(?:<svg|<span class=["'][^"']*(?:icon|visually))/gi) ?? []).length}`);
  console.log(`localStorage usage in inline JS: ${(raw.match(/localStorage/g) ?? []).length}`);
  console.log(`<noscript> blocks: ${(raw.match(/<noscript\b/gi) ?? []).length}`);
  console.log(`inline style= attributes: ${(raw.match(/\sstyle=["']/gi) ?? []).length}`);
  console.log(`aria-* attributes: ${(raw.match(/\baria-[a-z]+=/gi) ?? []).length}`);
}
