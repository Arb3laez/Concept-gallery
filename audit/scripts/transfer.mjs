const urls = [
  ['HTML home', 'https://www.colebuxton.com/'],
  ['base.css', 'https://www.colebuxton.com/cdn/shop/t/107/assets/base.css?v=85938532160006715861795608810'],
  ['compiled styles.css', 'https://www.colebuxton.com/cdn/shop/t/107/compiled_assets/styles.css?v=12057097273829695921795608932'],
  ['critical.js', 'https://www.colebuxton.com/cdn/shop/t/107/assets/critical.js?v=102285168518751313101795608821'],
  ['header.js', 'https://www.colebuxton.com/cdn/shop/t/107/assets/header.js?v=151314552937786460561795608832'],
  ['vents/ablyft', 'https://cdn.ablyft.com/s/20841981.js'],
  ['klaviyo.js', 'https://static.klaviyo.com/onsite/js/SWpqRg/klaviyo.js?company_id=SWpqRg'],
  ['privacy-banner.js', 'https://www.colebuxton.com/cdn/shopifycloud/privacy-banner/privacy-banner.js'],
  ['perf-kit', 'https://www.colebuxton.com/cdn/shopifycloud/perf-kit/shopify-perf-kit-3.16.2.min.js'],
];

for (const [name, url] of urls) {
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 Chrome/131', 'accept-encoding': 'gzip, deflate, br', accept: '*/*' } });
  const buf = Buffer.from(await res.arrayBuffer());
  const encoded = res.headers.get('content-length');
  console.log(`${name.padEnd(20)} status=${res.status} decoded=${(buf.length / 1024).toFixed(1)}KB encoded=${encoded ? (Number(encoded) / 1024).toFixed(1) + 'KB' : '?'} enc=${res.headers.get('content-encoding')} cache=${res.headers.get('cache-control')?.slice(0, 40)}`);
}

const r429 = await fetch('https://www.colebuxton.com/collections/holiday-capsule', { headers: { 'user-agent': 'Mozilla/5.0 Chrome/131', accept: 'text/html' } });
console.log('\n429 check:', r429.status, 'retry-after=' + (r429.headers.get('retry-after') ?? 'none'), 'cf-mitigated=' + (r429.headers.get('cf-mitigated') ?? 'none'), 'x-robots-tag=' + (r429.headers.get('x-robots-tag') ?? 'none'));
