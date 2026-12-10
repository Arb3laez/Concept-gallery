const res = await fetch('https://www.colebuxton.com/.env', {
  headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36', accept: 'text/html,application/xhtml+xml,*/*;q=0.8' },
});
const body = await res.text();
console.log('status:', res.status);
console.log('content-type:', res.headers.get('content-type'));
console.log('content-length:', res.headers.get('content-length'));
console.log('bytes:', body.length);
console.log('title:', /<title[^>]*>([\s\S]*?)<\/title>/i.exec(body)?.[1]?.trim() ?? '(sin title)');
console.log('h1:', /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(body)?.[1]?.replace(/<[^>]*>/g, '').trim() ?? '(sin h1)');
console.log('looks like homepage:', body.includes('Cole Buxton™') && body.includes('header-logo'));
console.log('first 300 chars:', JSON.stringify(body.slice(0, 300)));
