// JATTO TECH WORLD — Production-Ready Static + SEO + Supabase SSR Server
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Lightweight .env loader (no external dependency required)
function loadEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in process.env)) process.env[key] = val;
  }
}

loadEnv();

const PORT = Number(process.env.PORT) || 5600;
const SITE_URL = (process.env.SITE_URL || 'https://jattotechworld.com').replace(/\/+$/, '');
const rawSupabaseUrl = (process.env.SUPABASE_URL || '').trim();
const SUPABASE_URL = (() => {
  if (!rawSupabaseUrl) return '';
  try { return new URL(rawSupabaseUrl).origin; } catch (_) { return rawSupabaseUrl.replace(/\/+$/, ''); }
})();
const SUPABASE_ANON_KEY = (process.env.SUPABASE_ANON_KEY || '').trim();
const GA4_MEASUREMENT_ID = process.env.GA4_MEASUREMENT_ID || '';
const GSC_VERIFICATION_CODE = process.env.GSC_VERIFICATION_CODE || '';

const hasSupabaseConfig = Boolean(
  SUPABASE_URL &&
  SUPABASE_ANON_KEY &&
  !SUPABASE_URL.includes('YOUR_PROJECT_ID') &&
  !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY')
);

async function querySupabaseRest(tableAndQuery) {
  if (!hasSupabaseConfig) return null;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${tableAndQuery}`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      Accept: 'application/json',
    },
  });
  if (!res.ok) return null;
  return res.json();
}

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.webmanifest': 'application/manifest+json; charset=UTF-8',
  '.xml': 'application/xml; charset=UTF-8',
  '.txt': 'text/plain; charset=UTF-8',
  '.md': 'text/markdown; charset=UTF-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

const CLEAN_ROUTES = {
  '/': 'index.html',
  '/about-us': 'about-us.html',
  '/nin-services': 'nin-services.html',
  '/nin-slip-retrieval': 'nin-slip-retrieval.html',
  '/nin-name-correction': 'nin-name-correction.html',
  '/nin-date-of-birth-modification': 'nin-date-of-birth-modification.html',
  '/nin-address-update': 'nin-address-update.html',
  '/digital-services': 'digital-services.html',
  '/contact-us': 'contact-us.html',
  '/blog': 'blog.html',
  '/admin': 'admin.html',
};

const PUBLIC_SITEMAP_ROUTES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/about-us', changefreq: 'monthly', priority: '0.8' },
  { path: '/nin-services', changefreq: 'weekly', priority: '0.9' },
  { path: '/nin-slip-retrieval', changefreq: 'weekly', priority: '0.85' },
  { path: '/nin-name-correction', changefreq: 'weekly', priority: '0.85' },
  { path: '/nin-date-of-birth-modification', changefreq: 'weekly', priority: '0.85' },
  { path: '/nin-address-update', changefreq: 'weekly', priority: '0.85' },
  { path: '/digital-services', changefreq: 'weekly', priority: '0.85' },
  { path: '/contact-us', changefreq: 'monthly', priority: '0.8' },
  { path: '/blog', changefreq: 'daily', priority: '0.85' },
];

const DEFAULT_BLOG_SLUGS = [
  'how-to-retrieve-your-nin-slip-in-nigeria',
  'understanding-nin-name-correction-procedures',
  'what-to-know-before-requesting-nin-date-of-birth-modification',
  'how-to-check-official-nimc-requirements',
  'common-nin-modification-mistakes-to-avoid',
];

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isBlockedPath(urlPath) {
  const lower = urlPath.toLowerCase();
  return (
    lower.startsWith('/.env') ||
    lower.startsWith('/.vscode') ||
    lower === '/supabase' ||
    lower.startsWith('/supabase/') ||
    lower.startsWith('/node_modules') ||
    lower === '/package.json' ||
    lower === '/package-lock.json' ||
    lower.endsWith('.exe')
  );
}

function send404(res) {
  const notFoundPath = path.join(__dirname, '404.html');
  fs.readFile(notFoundPath, 'utf8', (err, html) => {
    res.writeHead(404, {
      'Content-Type': 'text/html; charset=UTF-8',
      'X-Robots-Tag': 'noindex, nofollow',
    });
    res.end(err ? '<h1>404 Not Found</h1>' : html);
  });
}

async function handleDynamicSitemap(req, res) {
  const proto = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers.host || `localhost:${PORT}`;
  const baseUrl = SITE_URL.includes('jattotechworld.com') && host.includes('localhost')
    ? `${proto}://${host}`
    : SITE_URL;

  const urls = PUBLIC_SITEMAP_ROUTES.map(r => ({
    loc: `${baseUrl}${r.path}`,
    changefreq: r.changefreq,
    priority: r.priority,
    lastmod: null,
  }));

  let addedSlugs = false;
  if (hasSupabaseConfig) {
    try {
      const data = await querySupabaseRest(
        'blog_articles?select=slug,updated_at,published_at,status&status=in.(published,scheduled)&order=published_at.desc'
      );

      if (Array.isArray(data) && data.length) {
        const now = Date.now();
        for (const art of data) {
          if (art.status === 'scheduled' && (!art.published_at || new Date(art.published_at).getTime() > now)) {
            continue;
          }
          urls.push({
            loc: `${baseUrl}/blog/${encodeURIComponent(art.slug)}`,
            changefreq: 'monthly',
            priority: '0.75',
            lastmod: (art.updated_at || art.published_at || '').slice(0, 10) || null,
          });
        }
        addedSlugs = true;
      }
    } catch (_) {}
  }

  if (!addedSlugs) {
    for (const slug of DEFAULT_BLOG_SLUGS) {
      urls.push({
        loc: `${baseUrl}/blog/${slug}`,
        changefreq: 'monthly',
        priority: '0.75',
        lastmod: null,
      });
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(u => `  <url><loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${escapeXml(u.lastmod)}</lastmod>` : ''}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`)
    .join('\n')}\n</urlset>\n`;

  res.writeHead(200, {
    'Content-Type': 'application/xml; charset=UTF-8',
    'Cache-Control': 'public, max-age=300',
  });
  res.end(xml);
}

async function handleBlogArticleRoute(req, res, slug, hasTrailingSlash) {
  const folderIndex = path.join(__dirname, 'blog', slug, 'index.html');
  const articlePath = (hasTrailingSlash && fs.existsSync(folderIndex))
    ? folderIndex
    : path.join(__dirname, 'article.html');
  let html = fs.readFileSync(articlePath, 'utf8');

  if (hasSupabaseConfig && slug) {
    try {
      const rows = await querySupabaseRest(
        `blog_articles?select=title,slug,excerpt,seo_title,meta_description,featured_image_url,social_image_url,published_at,updated_at&slug=eq.${encodeURIComponent(slug)}&limit=1`
      );
      const data = Array.isArray(rows) ? rows[0] : null;

      if (data) {
        const seoTitle = data.seo_title || `${data.title} | JATTO TECH WORLD`;
        const metaDesc = data.meta_description || data.excerpt || '';
        const canonical = `${SITE_URL}/blog/${data.slug}`;
        const ogImage = data.social_image_url || data.featured_image_url || `${SITE_URL}/assets/flyer.jpg`;
        const ldJson = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: data.title,
          description: metaDesc,
          image: ogImage,
          datePublished: data.published_at || data.updated_at,
          dateModified: data.updated_at || data.published_at,
          publisher: { '@type': 'Organization', name: 'JATTO TECH WORLD', url: `${SITE_URL}/` },
          mainEntityOfPage: canonical,
        });

        html = html
          .replace(/<title>.*?<\/title>/i, `<title>${escapeHtmlAttr(seoTitle)}</title>`)
          .replace(/<meta name="description" content="[^"]*"\s*\/>/i, `<meta name="description" content="${escapeHtmlAttr(metaDesc)}" />`)
          .replace(/<link rel="canonical" href="[^"]*"\s*\/>/i, `<link rel="canonical" href="${escapeHtmlAttr(canonical)}" />`)
          .replace(/<meta property="og:title" content="[^"]*"\s*\/>/i, `<meta property="og:title" content="${escapeHtmlAttr(seoTitle)}" />`)
          .replace(/<meta property="og:description" content="[^"]*"\s*\/>/i, `<meta property="og:description" content="${escapeHtmlAttr(metaDesc)}" />`)
          .replace(/<meta property="og:image" content="[^"]*"\s*\/>/i, `<meta property="og:image" content="${escapeHtmlAttr(ogImage)}" />`)
          .replace('</head>', `<script type="application/ld+json">${ldJson}</script>\n</head>`);
      }
    } catch (_) {}
  }

  res.writeHead(200, {
    'Content-Type': 'text/html; charset=UTF-8',
    'Cache-Control': 'no-cache',
  });
  res.end(html);
}

const server = http.createServer(async (req, res) => {
  const rawPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const hasTrailingSlash = rawPath.length > 1 && rawPath.endsWith('/');
  const normalizedUrl = hasTrailingSlash ? rawPath.replace(/\/+$/, '') : rawPath;

  if (isBlockedPath(normalizedUrl)) {
    send404(res);
    return;
  }

  // Dynamic public config script (exposes ONLY public ANON key, never service_role)
  if (normalizedUrl === '/config.js') {
    const hasEnvSupabase = hasSupabaseConfig;
    const configScript = `
window.JTW_CONFIG = Object.assign(window.JTW_CONFIG || {}, {
  SUPABASE_URL: ${JSON.stringify(SUPABASE_URL)},
  SUPABASE_ANON_KEY: ${JSON.stringify(SUPABASE_ANON_KEY)},
  SITE_URL: ${JSON.stringify(SITE_URL)},
  GA4_MEASUREMENT_ID: ${JSON.stringify(GA4_MEASUREMENT_ID)},
  GSC_VERIFICATION_CODE: ${JSON.stringify(GSC_VERIFICATION_CODE)}
});
`;
    const fallbackText = `window.JTW_CONFIG = window.JTW_CONFIG || {};`;
    res.writeHead(200, {
      'Content-Type': 'application/javascript; charset=UTF-8',
      'Cache-Control': 'no-cache',
    });
    res.end(hasEnvSupabase ? configScript : fallbackText);
    return;
  }

  if (normalizedUrl === '/sitemap.xml') {
    await handleDynamicSitemap(req, res);
    return;
  }

  // Redirect .html extensions to clean canonical URLs (301)
  if (normalizedUrl.endsWith('.html') && normalizedUrl !== '/404.html') {
    const cleanTarget = normalizedUrl === '/index.html' ? '/' : normalizedUrl.slice(0, -5);
    res.writeHead(301, { Location: cleanTarget });
    res.end();
    return;
  }

  // Individual Blog Article route: /blog/<slug>
  if (normalizedUrl.startsWith('/blog/') && normalizedUrl.length > 6) {
    const slug = normalizedUrl.slice(6);
    await handleBlogArticleRoute(req, res, slug, hasTrailingSlash);
    return;
  }

  // Clean HTML routes
  if (CLEAN_ROUTES[normalizedUrl]) {
    const folderIndex = path.join(__dirname, normalizedUrl.slice(1), 'index.html');
    const filePath = (hasTrailingSlash && normalizedUrl !== '/' && fs.existsSync(folderIndex))
      ? folderIndex
      : path.join(__dirname, CLEAN_ROUTES[normalizedUrl]);
    const headers = {
      'Content-Type': 'text/html; charset=UTF-8',
      'Cache-Control': 'no-cache',
    };
    if (normalizedUrl === '/admin') {
      headers['X-Robots-Tag'] = 'noindex, nofollow';
    }
    fs.readFile(filePath, (err, content) => {
      if (err) {
        send404(res);
        return;
      }
      res.writeHead(200, headers);
      res.end(content);
    });
    return;
  }

  // Static files (CSS, JS, images, manifest, robots, llms.txt, site.md)
  const safePath = path.normalize(normalizedUrl).replace(/^(\.\.[\/\\])+/, '');
  const filePath = path.join(__dirname, safePath);

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      send404(res);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isAsset = /\.(jpg|jpeg|png|webp|avif|svg|woff2?|css|js)$/.test(ext);

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': isAsset ? 'public, max-age=86400' : 'no-cache',
    });

    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`JATTO TECH WORLD Server running at http://localhost:${PORT}/`);
});
