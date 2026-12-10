const probes = [
  '/this-does-not-exist-xyz',
  '/.env',
  '/.git/config',
  '/test.txt',
  '/abc.def',
  '/a/b/c/d',
  '/collections/esto-no-existe-xyz',
  '/products/esto-no-existe-xyz',
  '/favicon.ico',
  '/robots.txt.bak',
];

for (const p of probes) {
  const res = await fetch('https://www.colebuxton.com' + p, { redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0 Chrome/131', accept: 'text/html' } });
  const body = res.status === 200 ? await res.text() : '';
  const isHome = body.includes('Cole Buxton™ | Ready to wear');
  console.log(String(res.status).padEnd(4), (isHome ? 'HOME(200 soft)' : res.status === 200 ? 'otro 200' : '').padEnd(14), p);
}
