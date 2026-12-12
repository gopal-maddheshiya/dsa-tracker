import assert from 'assert';
import fs from 'fs';
import path from 'path';

function runSeoTests() {
  console.log('--- Running SEO & Crawlability Verification Suite ---');

  const clientRoot = path.resolve('.');
  const robotsTxt = fs.readFileSync(path.join(clientRoot, 'public/robots.txt'), 'utf8');
  assert.ok(robotsTxt.includes('User-agent: *'), 'robots.txt must declare User-agent');
  assert.ok(robotsTxt.includes('Allow: /'), 'robots.txt must allow root /');
  assert.ok(robotsTxt.includes('Disallow: /api/'), 'robots.txt must disallow /api/');
  assert.ok(robotsTxt.includes('Sitemap: https://'), 'robots.txt must declare HTTPS Sitemap URL');
  console.log('✓ robots.txt validated');

  const sitemapXml = fs.readFileSync(path.join(clientRoot, 'public/sitemap.xml'), 'utf8');
  assert.ok(sitemapXml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), 'sitemap.xml root schema missing');
  assert.ok(sitemapXml.includes('/</loc>'), 'sitemap.xml must include root URL');
  assert.ok(sitemapXml.includes('/login</loc>'), 'sitemap.xml must include /login URL');
  assert.ok(sitemapXml.includes('/signup</loc>'), 'sitemap.xml must include /signup URL');
  console.log('✓ sitemap.xml validated');

  const manifest = JSON.parse(fs.readFileSync(path.join(clientRoot, 'public/manifest.json'), 'utf8'));
  assert.ok(manifest.name && manifest.short_name, 'manifest.json must define name and short_name');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2, 'manifest.json must include app icons');
  assert.ok(Array.isArray(manifest.shortcuts) && manifest.shortcuts.length >= 2, 'manifest.json must include shortcuts');
  console.log('✓ manifest.json validated');

  const vercelConfig = JSON.parse(fs.readFileSync(path.join(clientRoot, 'vercel.json'), 'utf8'));
  assert.ok(Array.isArray(vercelConfig.headers) && vercelConfig.headers.length >= 4, 'vercel.json must configure cache & security headers');
  assert.ok(Array.isArray(vercelConfig.rewrites) && vercelConfig.rewrites.length >= 1, 'vercel.json must preserve SPA rewrites');
  console.log('✓ vercel.json validated');

  const indexHtml = fs.readFileSync(path.join(clientRoot, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('<link rel="canonical" href="https://'), 'index.html must include absolute canonical link');
  assert.ok(indexHtml.includes('property="og:image" content="https://'), 'index.html og:image must use absolute HTTPS URL');
  assert.ok(indexHtml.includes('name="robots" content="index, follow'), 'index.html must configure index, follow robots directive');
  assert.ok(indexHtml.includes('<noscript>'), 'index.html must include non-JS crawler <noscript> summary');

  const jsonLdMatch = indexHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(jsonLdMatch, 'index.html must include application/ld+json script');
  const parsedSchema = JSON.parse(jsonLdMatch[1]);
  assert.ok(Array.isArray(parsedSchema['@graph']), 'Schema JSON-LD must include @graph');
  const schemaTypes = parsedSchema['@graph'].map((node) => node['@type']);
  assert.ok(schemaTypes.includes('WebSite'), 'JSON-LD must include WebSite');
  assert.ok(schemaTypes.includes('SoftwareApplication'), 'JSON-LD must include SoftwareApplication');
  assert.ok(schemaTypes.includes('FAQPage'), 'JSON-LD must include FAQPage');
  console.log('✓ index.html canonical, OpenGraph, and JSON-LD validated');

  const landingSrc = fs.readFileSync(path.join(clientRoot, 'src/pages/LandingPage.jsx'), 'utf8');
  assert.ok(landingSrc.includes('<InteractiveHeroPreview'), 'LandingPage must render InteractiveHeroPreview');
  assert.ok(landingSrc.includes('<CockpitShowcase'), 'LandingPage must render CockpitShowcase with real UI captures');
  assert.ok(!landingSrc.includes('/og-image.png'), 'LandingPage must use live app cockpit captures instead of old og-image artwork');
  assert.ok(landingSrc.includes('STARTER_SHEETS_META'), 'LandingPage must showcase curated starter sheets');
  assert.ok(landingSrc.includes('Built to outlast static spreadsheets'), 'LandingPage must highlight spreadsheet contrast concisely');
  assert.ok(
    landingSrc.includes('#workflow') &&
      landingSrc.includes('#preview') &&
      landingSrc.includes('#tracks') &&
      landingSrc.includes('#faq') &&
      landingSrc.includes('previewTitles'),
    'LandingPage must expose section navigation anchors and starter track sample problems'
  );

  const showcaseSrc = fs.readFileSync(
    path.join(clientRoot, 'src/components/landing/CockpitShowcase.jsx'),
    'utf8'
  );
  assert.ok(
    showcaseSrc.includes('grid-cols-2 sm:inline-flex') &&
      showcaseSrc.includes('aspect-[1280/780]') &&
      showcaseSrc.includes('highlights'),
    'CockpitShowcase must avoid mobile tab clipping, show per-view highlights, and reserve CLS aspect ratio'
  );

  const heroPreviewSrc = fs.readFileSync(
    path.join(clientRoot, 'src/components/landing/InteractiveHeroPreview.jsx'),
    'utf8'
  );
  assert.ok(
    heroPreviewSrc.includes('selectedTopic') &&
      heroPreviewSrc.includes('min-h-[272px]') &&
      heroPreviewSrc.includes('isAutoPlaying') &&
      heroPreviewSrc.includes('Pause live simulator cycle'),
    'InteractiveHeroPreview must equalize tab height, support clickable Weakness AI topics, and expose accessible Pause/Play live demo'
  );
  assert.ok(
    landingSrc.includes('ScrollTrigger') &&
      landingSrc.includes('prefers-reduced-motion: reduce') &&
      landingSrc.includes('landing-scroll-progress'),
    'LandingPage must coordinate reduced-motion-safe ScrollTrigger choreographies and reading progress beam'
  );

  const previewKeys = ['dashboard', 'analytics', 'revision', 'problems'];
  for (const key of previewKeys) {
    for (const mode of ['dark', 'light']) {
      const assetPath = path.join(clientRoot, `public/previews/${key}-${mode}.webp`);
      assert.ok(fs.existsSync(assetPath), `Missing real cockpit screenshot: ${key}-${mode}.webp`);
    }
  }
  console.log('✓ LandingPage interactive showcase, real preview WebPs, & starter sheets verified');

  console.log('--- All SEO & Crawlability Tests Passed ---');
}

runSeoTests();
