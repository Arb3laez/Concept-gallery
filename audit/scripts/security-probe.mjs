const probes = [
  'https://www.colebuxton.com/.git/config',
  'https://www.colebuxton.com/.env',
  'https://www.colebuxton.com/wp-config.php',
  'https://www.colebuxton.com/admin',
  'https://www.colebuxton.com/policies/refund-policy',
];

for (const u of probes) {
  const res = await fetch(u, { redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0 Chrome/131', accept: 'text/html' } });
  console.log(String(res.status).padEnd(4), (res.headers.get('location') ?? '').slice(0, 55).padEnd(56), u.replace('https://www.colebuxton.com', ''));
}
