const tests = [
  ['https://colebuxton.com/', 'sin www'],
  ['http://www.colebuxton.com/', 'http -> https'],
  ['https://www.colebuxton.com/this-page-does-not-exist-xyz', '404 real'],
  ['https://www.colebuxton.com/collections/holiday-capsule', 'PLP retry'],
  ['https://www.colebuxton.com/cart', 'carrito vacio'],
];

for (const [url, label] of tests) {
  try {
    const res = await fetch(url, { redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', accept: 'text/html' } });
    const loc = res.headers.get('location');
    const body = res.status >= 300 && res.status < 400 ? '' : await res.text();
    const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(body)?.[1]?.trim().slice(0, 70) ?? '';
    const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(body)?.[1]?.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 60) ?? '(sin h1)';
    const noindex = /<meta[^>]+name=["']robots["'][^>]+noindex/i.test(body);
    console.log(`${label.padEnd(12)} ${res.status}${loc ? ' -> ' + loc : ''} | title="${title}" | h1="${h1}"${noindex ? ' | NOINDEX' : ''}`);
  } catch (e) {
    console.log(`${label.padEnd(12)} ERROR ${String(e).slice(0, 90)}`);
  }
}
