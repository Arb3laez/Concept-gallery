const url = 'https://www.colebuxton.com/cdn/shop/files/homealone-desktop-1.compressed.jpg?v=1796217590&width=1600';

const variants = {
  'accept: image/webp': { 'user-agent': 'Mozilla/5.0 Chrome/131', accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8' },
  'accept: image/jpeg': { 'user-agent': 'Mozilla/5.0 Chrome/131', accept: 'image/jpeg,image/*;q=0.8' },
  'no accept': { 'user-agent': 'Mozilla/5.0 Chrome/131' },
};

for (const [label, headers] of Object.entries(variants)) {
  const res = await fetch(url, { headers });
  const buf = Buffer.from(await res.arrayBuffer());
  const isWebp = buf.subarray(8, 12).toString('ascii') === 'WEBP';
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8;
  console.log(`${label.padEnd(22)} status=${res.status} bytes=${(buf.length / 1024).toFixed(1)}KB content-type=${res.headers.get('content-type')} format=${isWebp ? 'WEBP' : isJpeg ? 'JPEG' : 'other'} vary=${res.headers.get('vary')}`);
}
