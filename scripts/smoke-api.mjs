const base = process.argv[2] ?? 'http://127.0.0.1:5178';

const post = async (payload) => {
  const response = await fetch(`${base}/api/bold/link`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return { status: response.status, body: await response.json().catch(() => ({})) };
};

const page = await fetch(`${base}/gracias`);
console.log('/gracias:', page.status, page.headers.get('content-type'));

const noPrice = await post({ slug: 'amor' });
console.log('pieza sin precio:', noPrice.status, noPrice.body.error ?? '');

const unknown = await post({ slug: 'no-existe' });
console.log('pieza inexistente:', unknown.status, unknown.body.error ?? '');

const get = await fetch(`${base}/api/bold/link`);
console.log('GET al endpoint:', get.status);

const badJson = await fetch(`${base}/api/bold/link`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: '{no-json',
});
console.log('json inválido:', badJson.status);
