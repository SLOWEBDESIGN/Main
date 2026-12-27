// Run with the local preview or pass a site origin to check a build before or after release.
import assert from 'node:assert/strict';

const origin = new URL(process.argv[2] || 'http://127.0.0.1:3011').origin;
const statusPath = '/1LhYKNpDUb9vRK95brXe';
const privacy = '/wf-privacy-3cf37a0041';
const support = '/wf-support-3cf37a0041';

async function get(path) {
  const res = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(15000) });
  assert.equal(res.status, 200, path + ' HTTP ' + res.status);
  return res.text();
}

async function verifyPage(path, title) {
  const html = await get(path);
  assert.ok(html.includes('<title>' + title + '</title>'), path + ' opened the wrong page');
  assert.match(html, /<meta[^>]*name=["']robots["'][^>]*noindex/i, path + ' lacks noindex');
  return html;
}

for (const extension of ['.html', '']) {
  await verifyPage(privacy + extension, 'WristFidgets Privacy Policy');
  const html = await verifyPage(support + extension, 'WristFidgets Support');
  const href = html.match(/href=["']([^"']+)["']>privacy policy<\/a>/i)?.[1];
  assert.ok([privacy, privacy + '.html'].includes(href), 'Missing support page link to the policy');
}
console.log('PASS  WristFidgets policy and support, both URL forms and privacy link');

for (const path of [statusPath + '/index.html', statusPath + '/', statusPath.toLowerCase() + '/']) {
  const html = await verifyPage(path, 'Websites & service status | SLO Web Design');
  assert.ok(html.includes('/api/site-directory') && html.includes(statusPath + '/status.css'));
}
assert.match(await get(statusPath + '/status.css'), /[{][^}]*[}]/);
const actual = JSON.parse(await get('/api/site-directory'));
assert.ok(Array.isArray(actual.sites) && Array.isArray(actual.services));
assert.ok(actual.sites.length && actual.services.length);
console.log('PASS  Status page, stylesheet, ' + actual.sites.length + ' sites and ' + actual.services.length + ' services');

for (const path of ['/sitemap.xml', '/robots.txt']) {
  const body = (await get(path)).toLowerCase();
  for (const slug of [privacy, support, statusPath]) {
    assert.ok(!body.includes(slug.toLowerCase()), path + ' lists ' + slug);
  }
}
console.log('PASS  Unlisted URLs are absent from sitemap.xml and robots.txt');
