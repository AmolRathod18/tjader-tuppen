import test from 'node:test';
import assert from 'node:assert/strict';
import { publicSeo, renderSeoTags, siteOrigin } from '../src/config/siteSeo.js';
import { publicProjects, publicServices } from '../src/config/publicCatalog.js';

test('every public route has unique metadata and its own canonical URL', () => {
  const expected = ['/', '/about', '/contact', '/services', '/projects',
    ...publicServices.map(item => item.path), ...publicProjects.map(item => item.path)];
  assert.deepEqual([...publicSeo.keys()].sort(), expected.sort());
  assert.equal(new Set([...publicSeo.values()].map(page => page.title)).size, expected.length);
  assert.equal(new Set([...publicSeo.values()].map(page => page.description)).size, expected.length);
  for (const path of expected) {
    const tags = renderSeoTags(path);
    assert.ok(tags.includes(`rel="canonical" href="${siteOrigin}${path}"`));
    assert.ok(tags.includes('property="og:image"'));
    assert.doesNotMatch(tags, /noindex/);
  }
});

test('portal routes and unknown URLs are noindex without a misleading homepage canonical', () => {
  for (const path of ['/login', '/forgot-password', '/reset-password', '/dashboard', '/admin/employee-portal', '/employee/history', '/missing']) {
    const tags = renderSeoTags(path);
    assert.match(tags, /name="robots" content="noindex"/);
    assert.doesNotMatch(tags, /canonical/);
  }
  assert.equal(renderSeoTags('/services/'), renderSeoTags('/services'));
});

test('homepage structured data describes only the verified public organization', () => {
  const schema = JSON.parse(renderSeoTags('/').match(/application\/ld\+json">(.+)<\/script>/)[1]);
  assert.equal(schema['@type'], 'Organization');
  assert.equal(schema.url, siteOrigin + '/');
  assert.equal(schema.areaServed.name, 'Sweden');
  assert.equal(schema.telephone, '+46702862773');
});
