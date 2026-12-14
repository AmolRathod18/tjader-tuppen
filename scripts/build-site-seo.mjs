import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { publicSeo, renderSeoTags, siteOrigin } from '../src/config/siteSeo.js';

const out = new URL('../dist/', import.meta.url);
const template = await readFile(new URL('index.html', out), 'utf8');
if (!template.includes('<!-- SITE_SEO -->')) throw new Error('Missing SEO marker in compiled HTML.');
const pageHtml = path => template.replace('<!-- SITE_SEO -->', () => renderSeoTags(path));

await writeFile(new URL('index.html', out), pageHtml('/'));
await writeFile(new URL('app-shell.html', out), pageHtml('/login'));
for (const path of publicSeo.keys()) {
  if (path === '/') continue;
  const html = new URL(path.slice(1) + '.html', out);
  await mkdir(new URL('./', html), { recursive: true });
  await writeFile(html, pageHtml(path));
}

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...[...publicSeo.keys()].map(path => `  <url><loc>${siteOrigin}${path}</loc></url>`),
  '</urlset>',
].join('\n') + '\n';
await writeFile(new URL('sitemap.xml', out), sitemap);
await writeFile(new URL('robots.txt', out), `User-agent: *\nAllow: /\n\nSitemap: ${siteOrigin}/sitemap.xml\n`);
console.log(`Generated crawlable metadata for ${publicSeo.size} public routes.`);
