for (const p of ['/robots.txt.bak', '/.env', '/.well-known/security.txt', '/.env.local']) {
  const res = await fetch('https://www.colebuxton.com' + p, { headers: { 'user-agent': 'Mozilla/5.0 Chrome/131', accept: 'text/html,text/plain,*/*' } });
  const body = await res.text();
  console.log('===', p, '|', res.status, '|', res.headers.get('content-type'), '|', body.length, 'bytes');
  console.log(JSON.stringify(body.slice(0, 160)));
}
