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

const detailDescriptions = {
  '/services/welding': 'Tjädertuppen Svets & Konsult provides industrial and structural welding in Sweden, including on-site repairs and modifications to equipment and steelwork.',
  '/services/industrial-fabrication': 'Custom metal components and assemblies for industrial use in Sweden. Get support with cutting, fitting, welding, and repairs to existing fabrications.',
  '/services/field-welding': 'Need welding at your site? Tjädertuppen brings mobile welding and repair support to factories, project sites, and remote worksites across Sweden.',
  '/services/maintenance-repairs': 'Keep industrial equipment in service with on-site maintenance, weld repairs, reinforcement, and practical modifications from Tjädertuppen.',
  '/services/steel-metalwork': 'Steel and metalwork for industrial sites, from fabrication and fitting to on-site installation, structural repairs, and reinforcement.',
  '/services/custom-fabrication': 'Get made-to-measure metal components, prototypes, and one-off builds designed around how the part will be used and fitted.',
  '/projects/welding-projects': 'See the types of industrial welding and repair projects Tjädertuppen handles, including site welding, steel preparation, and fitting.',
  '/projects/fabrication-projects': 'Explore Tjädertuppen’s fabrication work, from individual metal components to larger assemblies prepared for installation.',
  '/projects/industrial-projects': 'Explore the welding, fabrication, maintenance, and repairs Tjädertuppen carries out for active industrial worksites.',
  '/projects/machine-equipment-projects': 'See how Tjädertuppen repairs damaged industrial equipment, reinforces welded parts, and modifies machines to suit their working conditions.',
  '/projects/steel-structure-projects': 'Explore steel structure work from Tjädertuppen, including structural fabrication, site fitting, installation, and welded reinforcement.',
  '/projects/field-service-projects': 'See how Tjädertuppen brings mobile welding, repairs, and maintenance to customer facilities and project sites across Sweden.',
};

export const publicSeo = new Map([
  ...overview.map(([path, title, description]) => [path, { title: title + ' | ' + brand, description }]),
  ...[...publicServices, ...publicProjects].map(({ path, title, summary }) => [
    path, { title: title + ' in Sweden | ' + brand, description: detailDescriptions[path] ?? summary },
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
