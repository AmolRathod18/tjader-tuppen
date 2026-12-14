import { publicProjects, publicServices } from './publicCatalog.js';

export const siteOrigin = 'https://www.tjadersvets.com';
const brand = 'Tjädertuppen Svets & Konsult';
const image = siteOrigin + '/images/company/branded-service-pickup.jpeg';

const overview = [
  ['/', 'Welding & Industrial Services in Sweden', 'Tjädertuppen provides industrial welding, metal fabrication, on-site repairs and mobile field service across Sweden. Contact us to discuss your project.'],
  ['/about', 'About Our Welding & Fabrication Team', 'Meet Tjädertuppen Svets & Konsult, a Swedish team providing practical welding, fabrication and industrial field service.'],
  ['/services', 'Welding, Fabrication & Mobile On-site Repairs', 'Explore industrial welding, steel fabrication, mobile welding, maintenance and repairs from Tjädertuppen Svets & Konsult in Sweden.'],
  ['/projects', 'Welding, Steelwork & Field Service Projects', 'Explore Tjädertuppen’s welding, steel installation, fabrication and on-site industrial repairs across Sweden.'],
  ['/contact', 'Contact Us for Welding & Industrial Service', 'Call Tjädertuppen Svets & Konsult to discuss welding, metal fabrication, repairs or mobile service at your site in Sweden.'],
];

export const publicSeo = new Map([
  ...overview.map(([path, title, description]) => [path, { title: title + ' | ' + brand, description }]),
  ...[...publicServices, ...publicProjects].map(({ path, title, summary }) => [
    path, { title: title + ' in Sweden | ' + brand, description: summary + ' From Tjädertuppen Svets & Konsult in Sweden.' },
  ]),
]);

const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const mark = 'data-site-seo';
const attr = (name, value) => `${name}="${escape(value)}"`;
const meta = (key, name, value) => `<meta ${mark} ${attr(key, name)} ${attr('content', value)}>`;

const organization = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': siteOrigin + '/#organization',
  name: brand,
  alternateName: 'Tjädertuppen Svets och Konsult',
  url: siteOrigin + '/',
  logo: siteOrigin + '/icons/icon-512.png',
  telephone: '+46702862773',
  areaServed: { '@type': 'Country', name: 'Sweden' },
};

export function renderSeoTags(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/';
  const page = publicSeo.get(path);
  if (!page) return `<title ${mark}>${escape(brand)} | Portal</title>\n${meta('name', 'robots', 'noindex')}`;

  const canonical = siteOrigin + path;
  const tags = [
    `<title ${mark}>${escape(page.title)}</title>`,
    meta('name', 'description', page.description),
    `<link ${mark} rel="canonical" ${attr('href', canonical)}>`,
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', brand),
    meta('property', 'og:title', page.title),
    meta('property', 'og:description', page.description),
    meta('property', 'og:url', canonical),
    meta('property', 'og:image', image),
    meta('property', 'og:image:alt', 'Tjädertuppen field service vehicle'),
    meta('name', 'twitter:card', 'summary_large_image'),
  ];
  if (path === '/') {
    const schema = JSON.stringify(organization).replace(/</g, '\\u003c');
    tags.push(`<script ${mark} type="application/ld+json">${schema}</script>`);
  }
  return tags.join('\n');
}
