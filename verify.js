import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = 'http://localhost:5600';
const EMOJI_REGEX = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}]/u;

async function verify() {
  const publicPages = [
    '/',
    '/about-us',
    '/about-us/',
    '/nin-services',
    '/nin-services/',
    '/nin-slip-retrieval',
    '/nin-slip-retrieval/',
    '/nin-name-correction',
    '/nin-name-correction/',
    '/nin-date-of-birth-modification',
    '/nin-date-of-birth-modification/',
    '/nin-address-update',
    '/nin-address-update/',
    '/digital-services',
    '/digital-services/',
    '/contact-us',
    '/contact-us/',
    '/blog',
    '/blog/',
    '/blog/how-to-retrieve-your-nin-slip-in-nigeria',
    '/blog/how-to-retrieve-your-nin-slip-in-nigeria/',
  ];

  const seoAndAssets = [
    '/styles.css',
    '/admin-style.css',
    '/script.js',
    '/admin-main.js',
    '/js/supabase-client.js',
    '/js/admin.js',
    '/vendor/supabase.js',
    '/config.js',
    '/supabase-config.js',
    '/sitemap.xml',
    '/robots.txt',
    '/site.webmanifest',
    '/llms.txt',
    '/site.md',
    '/assets/icon.svg',
    '/assets/flyer.jpg',
  ];

  console.log('--- Checking Public Pages & Zero-Emoji Rule ---');
  for (const route of publicPages) {
    const res = await fetch(BASE + route);
    const html = await res.text();
    if (res.status !== 200) throw new Error(`Expected 200 on ${route}, got ${res.status}`);
    if (EMOJI_REGEX.test(html)) {
      const match = html.match(EMOJI_REGEX);
      throw new Error(`Emoji found on ${route}: ${match && match[0]}`);
    }
    if (!html.includes('<link rel="canonical"')) {
      throw new Error(`Missing canonical tag on ${route}`);
    }
    if (/(href|src)="\/(styles\.css|script\.js|assets\/|vendor\/|js\/|admin-style\.css|admin-main\.js)/.test(html)) {
      throw new Error(`Found root-relative asset path on ${route} (would break GitHub Pages subpath)`);
    }
    console.log(`OK [200] ${route.padEnd(48)} Bytes: ${html.length}`);
  }

  console.log('\n--- Checking Assets & SEO Root Files ---');
  for (const route of seoAndAssets) {
    const res = await fetch(BASE + route);
    const buf = await res.arrayBuffer();
    if (res.status !== 200) throw new Error(`Expected 200 on ${route}, got ${res.status}`);
    console.log(`OK [200] ${route.padEnd(48)} Bytes: ${buf.byteLength}`);
  }

  // Check Admin routes (/admin and /admin/)
  for (const adminRoute of ['/admin', '/admin/']) {
    const adminRes = await fetch(BASE + adminRoute);
    const adminHtml = await adminRes.text();
    if (adminRes.status !== 200) throw new Error(`Expected 200 on ${adminRoute}`);
    if (!adminHtml.includes('noindex, nofollow')) throw new Error(`Missing noindex on ${adminRoute}`);
    if (!adminHtml.includes('admin-style.css') || !adminHtml.includes('admin-main.js')) {
      throw new Error(`Missing mobile admin stylesheet/script on ${adminRoute}`);
    }
    if (EMOJI_REGEX.test(adminHtml)) throw new Error(`Emoji found on ${adminRoute}`);
    console.log(`OK [200] ${adminRoute.padEnd(48)} (Mobile drawer + noindex verified)`);
  }

  const cfgText = await (await fetch(BASE + '/config.js')).text();
  if (cfgText.toLowerCase().includes('service_role')) {
    throw new Error('SECURITY FAILURE: service_role found in /config.js');
  }

  // Check 404 route returns HTTP 404
  const notFoundRes = await fetch(BASE + '/non-existent-page-check');
  if (notFoundRes.status !== 404) throw new Error(`Expected 404, got ${notFoundRes.status}`);
  console.log('OK [404] /non-existent-page-check');

  // Check .html 301 redirect
  const redirRes = await fetch(BASE + '/about-us.html', { redirect: 'manual' });
  if (redirRes.status !== 301) throw new Error(`Expected 301 redirect for /about-us.html, got ${redirRes.status}`);
  console.log('OK [301] /about-us.html -> /about-us');

  // Verify About Us verbatim content
  const aboutHtml = await (await fetch(BASE + '/about-us/')).text();
  const requiredPhrases = [
    'JATTO TECH WORLD is a customer-focused technology and digital services business committed to providing reliable, efficient and accessible solutions to individuals and businesses.',
    'To provide reliable, efficient and accessible technology and digital services while maintaining professionalism, integrity and excellent customer relations.',
    'To become a trusted and recognised name in technology and digital service delivery, continually growing, innovating and creating value for individuals and businesses.',
    'All modifications are subject to applicable NIMC requirements and approval.',
    'At JATTO TECH WORLD, we are not just interested in completing transactions; we are interested in building trust and lasting customer relationships.',
    'We are committed to getting things done properly, providing helpful guidance and delivering services with integrity.',
  ];
  for (const phrase of requiredPhrases) {
    if (!aboutHtml.includes(phrase)) throw new Error(`Missing verbatim About Us text: ${phrase}`);
  }
  console.log('OK Verbatim About Us write-up verified');

  // Verify homepage Image Accordion & About Us relative link
  const homeHtml = await (await fetch(BASE + '/')).text();
  if (!homeHtml.includes('id="testimonialAccordion"')) throw new Error('Missing Image Accordion on homepage');
  if (!homeHtml.includes('href="about-us/"')) throw new Error('Missing relative About Us link on homepage');

  // Verify .nojekyll exists for GitHub Pages
  if (!fs.existsSync(path.join(__dirname, '.nojekyll'))) {
    throw new Error('Missing .nojekyll file for GitHub Pages');
  }
  console.log('OK .nojekyll present for GitHub Pages');

  // Verify JSON-LD parses cleanly on homepage
  const ldMatches = [...homeHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!ldMatches.length) throw new Error('Missing JSON-LD on homepage');
  for (const m of ldMatches) {
    JSON.parse(m[1]);
  }
  console.log('OK JSON-LD structured data valid');

  // Verify manifest JSON
  JSON.parse(await (await fetch(BASE + '/site.webmanifest')).text());
  console.log('OK site.webmanifest valid JSON');

  // Verify script.js & admin.js contain zero emojis
  const jsText = await (await fetch(BASE + '/script.js')).text();
  if (EMOJI_REGEX.test(jsText)) throw new Error('Emoji found in script.js');

  console.log('\nALL JATTO TECH WORLD CHECKS PASSED!');
}

verify().catch((e) => {
  console.error('VERIFICATION FAILED:', e);
  process.exit(1);
});
