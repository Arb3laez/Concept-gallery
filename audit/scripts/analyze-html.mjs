import fs from 'node:fs';

const html = fs.readFileSync(process.argv[2], 'utf8');
const base = process.argv[3] ?? 'https://www.colebuxton.com/';
const url = new URL(base);

const count = (re) => (html.match(re) ?? []).length;
const uniq = (arr) => [...new Set(arr)];
const decode = (s) => s
  .replace(/<[^>]*>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ').trim();

const meta = {};
for (const m of html.matchAll(/<meta\s+([^>]+?)\/?>/gi)) {
  const attrs = m[1];
  const name = /\bname\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1]
    ?? /\bproperty\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
  const content = /\bcontent\s*=\s*["']([^"']*)["']/i.exec(attrs)?.[1];
  if (name && content !== undefined) meta[name.toLowerCase()] = content;
}

const headings = {};
for (const m of html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)) {
  const level = `h${m[1]}`;
  (headings[level] ??= []).push(decode(m[2]).slice(0, 90));
}

const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].map((m) => ({
  attrs: m[1],
  src: /\bsrc\s*=\s*["']([^"']+)["']/i.exec(m[1])?.[1],
  type: /\btype\s*=\s*["']([^"']+)["']/i.exec(m[1])?.[1],
  inlineBytes: m[2] ? Buffer.byteLength(m[2]) : 0,
  async: /\basync\b/i.test(m[1]),
  defer: /\bdefer\b/i.test(m[1]),
}));

const styles = [...html.matchAll(/<link\b([^>]*rel\s*=\s*["']stylesheet["'][^>]*)>/gi)].map((m) => ({
  href: /\bhref\s*=\s*["']([^"']+)["']/i.exec(m[1])?.[1],
  media: /\bmedia\s*=\s*["']([^"']+)["']/i.exec(m[1])?.[1],
}));

const preloads = [...html.matchAll(/<link\b([^>]*rel\s*=\s*["'](?:preload|modulepreload|preconnect|dns-prefetch)["'][^>]*)>/gi)]
  .map((m) => m[1].replace(/\s+/g, ' ').trim());

const imgs = [...html.matchAll(/<img\b([^>]*)>/gi)].map((m) => {
  const a = m[1];
  const g = (k) => new RegExp(`\\b${k}\\s*=\\s*["']([^"']*)["']`, 'i').exec(a)?.[1];
  return {
    src: g('src'),
    alt: g('alt'),
    width: g('width'),
    height: g('height'),
    loading: g('loading'),
    srcset: g('srcset') ?? g('data-srcset'),
    fetchpriority: g('fetchpriority'),
  };
});

const jsonld = [];
for (const m of html.matchAll(/<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
  try {
    const parsed = JSON.parse(m[1].trim());
    const t = (x) => (Array.isArray(x) ? x.map((i) => i['@type']).join(',') : x?.['@type']);
    jsonld.push(Array.isArray(parsed) ? parsed.map(t).join(' + ') : t(parsed));
  } catch { jsonld.push('INVALID_JSON'); }
}

const externalHosts = uniq([
  ...scripts.map((s) => s.src).filter(Boolean).map((s) => { try { return new URL(s, url).host; } catch { return null; } }),
  ...styles.map((s) => s.href).filter(Boolean).map((s) => { try { return new URL(s, url).host; } catch { return null; } }),
].filter((h) => h && !h.endsWith('colebuxton.com')));

const inlineStyleBytes = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]
  .reduce((n, m) => n + Buffer.byteLength(m[1]), 0);

const tagCounts = {};
for (const m of html.matchAll(/<([a-z][a-z0-9-]*)[\s>]/gi)) {
  const t = m[1].toLowerCase();
  tagCounts[t] = (tagCounts[t] ?? 0) + 1;
}
const domElements = Object.values(tagCounts).reduce((a, b) => a + b, 0);

const apps = {};
const appSignatures = {
  Klaviyo: /klaviyo/i, Gorgias: /gorgias/i, Rebuy: /rebuy/i, Searchanise: /searchanise/i,
  Yotpo: /yotpo/i, Trustpilot: /trustpilot/i, JudgeMe: /judge\.me|judgeme/i, Okendo: /okendo/i,
  Hotjar: /hotjar/i, TikTok: /tiktok/i, Meta: /connect\.facebook\.net|fbevents/i,
  GoogleAnalytics: /googletagmanager|gtag\/js/i, Pinterest: /pinterest/i, Snap: /sc-static|snapchat/i,
  Attentive: /attentive/i, Nosto: /nosto/i, Algolia: /algolia/i, Boost: /boostcommerce/i,
  Recharge: /recharge/i, Loop: /loop_subscriptions|loopsubscriptions/i, Route: /routeapp|route\.com/i,
  Bazaarvoice: /bazaarvoice/i, DynamicYield: /dynamicyield/i, Contentful: /contentful/i,
  Sanity: /sanity\.io/i, Elevar: /elevar/i, TripleWhale: /triplewhale/i,
};
for (const [name, re] of Object.entries(appSignatures)) if (re.test(html)) apps[name] = true;

const out = {
  title: decode(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? ''),
  titleLength: decode(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '').length,
  metaDescription: meta['description'] ?? null,
  metaDescriptionLength: (meta['description'] ?? '').length,
  canonical: /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i.exec(html)?.[1] ?? null,
  lang: /<html[^>]+lang=["']([^"']+)["']/i.exec(html)?.[1] ?? null,
  viewport: meta['viewport'] ?? null,
  robots: meta['robots'] ?? null,
  ogType: meta['og:type'] ?? null,
  ogImage: meta['og:image'] ?? null,
  twitterCard: meta['twitter:card'] ?? null,
  themeColor: meta['theme-color'] ?? null,
  favicon: /<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']+)/i.exec(html)?.[1] ?? null,
  hreflang: [...html.matchAll(/<link[^>]+hreflang=["']([^"']+)["'][^>]*>/gi)].map((m) => m[1]),
  headings,
  headingCounts: Object.fromEntries(Object.entries(headings).map(([k, v]) => [k, v.length])),
  scripts: { total: scripts.length, external: scripts.filter((s) => s.src).length, inline: scripts.filter((s) => !s.src).length, async: scripts.filter((s) => s.async).length, defer: scripts.filter((s) => s.defer).length, inlineBytes: scripts.reduce((n, s) => n + s.inlineBytes, 0), srcs: scripts.filter((s) => s.src).map((s) => s.src) },
  stylesheets: styles.length,
  inlineStyleBytes,
  preloads,
  images: { total: imgs.length, missingAlt: imgs.filter((i) => i.alt == null || i.alt === '').length, withSrcset: imgs.filter((i) => i.srcset).length, lazy: imgs.filter((i) => i.loading === 'lazy').length, withDimensions: imgs.filter((i) => i.width && i.height).length, fetchpriorityHigh: imgs.filter((i) => i.fetchpriority === 'high').length },
  jsonld,
  externalHosts,
  appsDetected: Object.keys(apps),
  domElements,
  topTags: Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 12),
  htmlBytes: Buffer.byteLength(html),
  hasWebp: /\.webp/i.test(html),
  hasAvif: /\.avif/i.test(html),
  fontPreload: /rel=["']preload["'][^>]*as=["']font["']/i.test(html),
  shopifyTheme: /Shopify\.theme\s*=\s*(\{[\s\S]{0,400}?\})/i.exec(html)?.[1] ?? null,
};

console.log(JSON.stringify(out, null, 2));
