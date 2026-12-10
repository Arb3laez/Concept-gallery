import fs from 'node:fs';

const url = 'http://127.0.0.1:5178/__livereload';
const controller = new AbortController();
const response = await fetch(url, { signal: controller.signal });
const reader = response.body.getReader();
const decoder = new TextDecoder();

const readWithTimeout = (ms) =>
  Promise.race([
    reader.read().then(({ value }) => decoder.decode(value)),
    new Promise((resolve) => setTimeout(() => resolve('(sin evento)'), ms)),
  ]);

console.log('conexión:', response.status, '| primer chunk:', JSON.stringify(await readWithTimeout(1500)));

// tocamos un archivo para provocar la recarga
const target = 'src/styles.css';
const now = new Date();
fs.utimesSync(target, now, now);

console.log('tras tocar styles.css:', JSON.stringify(await readWithTimeout(3000)));
controller.abort();
