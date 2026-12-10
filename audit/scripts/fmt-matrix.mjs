const targets = [
  { name: 'hero @1600w', url: 'https://www.colebuxton.com/cdn/shop/files/homealone-desktop-1.compressed.jpg?v=1796217590&width=1600' },
  { name: 'card @600w', url: 'https://www.colebuxton.com/cdn/shop/files/home-alone-t-shirt.jpg?v=1796230101&width=600' },
  { name: 'card @1200w', url: 'https://www.colebuxton.com/cdn/shop/files/home-alone-t-shirt.jpg?v=1796230101&width=1200' },
];

const accepts = {
  AVIF: 'image/avif,image/webp,*/*;q=0.8',
  WEBP: 'image/webp,*/*;q=0.8',
  JPEG: 'image/jpeg,*/*;q=0.8',
};

const fmt = (buf, ct) => {
  if (buf.subarray(4, 12).toString('ascii').includes('ftypavif')) return 'avif';
  if (buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'jpeg';
  return ct;
};

for (const t of targets) {
  const row = [];
  for (const [label, accept] of Object.entries(accepts)) {
    const res = await fetch(t.url, { headers: { 'user-agent': 'Mozilla/5.0 Chrome/131', accept } });
    const buf = Buffer.from(await res.arrayBuffer());
    row.push(`${label}=${(buf.length / 1024).toFixed(1)}KB(${fmt(buf, res.headers.get('content-type'))})`);
  }
  console.log(`${t.name.padEnd(14)} ${row.join('  ')}`);
}
