const base = process.argv[2] ?? 'http://127.0.0.1:5178';

const html = await (await fetch(`${base}/`)).text();
console.log('link a styles.css:', html.includes('href="/src/styles.css"'));
console.log('preload del hero:', html.includes('rel="preload" as="image"'));
console.log('recarga en vivo:', html.includes('/__livereload'));
console.log('html:', html.length, 'bytes');

const css = await fetch(`${base}/src/styles.css`);
const body = await css.text();
console.log('css:', css.status, css.headers.get('content-type'), body.length, 'bytes');
console.log('arranque del archivo:', JSON.stringify(body.slice(0, 70)));

const applied = html.indexOf('/src/styles.css') < html.indexOf('/src/app.js');
console.log('css se pide antes que el js:', applied);
