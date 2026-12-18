/**
 * JATTO TECH WORLD — Shared Supabase Client, Privacy-Conscious Analytics & Dynamic Content Loader
 * Uses ONLY the public ANON key. Admin operations are gated by Supabase Auth + RLS (user_roles).
 */
(function (global) {
  'use strict';

  const cfg = global.JTW_CONFIG || {};
  let client = null;

  const BASE_PATH = (function () {
    try {
      const s = document.currentScript || document.querySelector('script[src*="supabase-client.js"]');
      if (s && s.src) {
        const p = new URL('../', s.src).pathname;
        return p.endsWith('/') ? p : p + '/';
      }
    } catch (_) {}
    return '/';
  })();

  function resolveAppUrl(relPath) {
    const clean = String(relPath || '').replace(/^\/+/, '');
    if (/^https?:\/\//i.test(relPath || '')) return relPath;
    return BASE_PATH + clean;
  }

  function isConfigured() {
    return Boolean(
      cfg.SUPABASE_URL &&
      cfg.SUPABASE_ANON_KEY &&
      !cfg.SUPABASE_URL.includes('YOUR_PROJECT_ID') &&
      !cfg.SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY')
    );
  }

  function normalizeSupabaseUrl(raw) {
    if (!raw) return '';
    try {
      return new URL(String(raw).trim()).origin;
    } catch (_) {
      return String(raw).trim().replace(/\/+$/, '');
    }
  }

  function getClient() {
    if (client) return client;
    if (!isConfigured() || !global.supabase || !global.supabase.createClient) {
      return null;
    }
    client = global.supabase.createClient(normalizeSupabaseUrl(cfg.SUPABASE_URL), String(cfg.SUPABASE_ANON_KEY).trim(), {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
    return client;
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function generateVisitorHash() {
    try {
      const storageKey = 'jtw_anon_visitor_id';
      let id = global.localStorage.getItem(storageKey);
      if (!id) {
        id = (global.crypto && global.crypto.randomUUID)
          ? global.crypto.randomUUID()
          : 'v_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
        global.localStorage.setItem(storageKey, id);
      }
      return id;
    } catch (_) {
      return 'v_' + Math.random().toString(36).slice(2);
    }
  }

  function getSessionId() {
    try {
      const key = 'jtw_session_id';
      let sid = global.sessionStorage.getItem(key);
      if (!sid) {
        sid = (global.crypto && global.crypto.randomUUID)
          ? global.crypto.randomUUID()
          : 's_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
        global.sessionStorage.setItem(key, sid);
      }
      return sid;
    } catch (_) {
      return 's_' + Math.random().toString(36).slice(2);
    }
  }

  function getLandingPage(currentPath) {
    try {
      const key = 'jtw_landing_page';
      let lp = global.sessionStorage.getItem(key);
      if (!lp) {
        lp = currentPath;
        global.sessionStorage.setItem(key, lp);
      }
      return lp;
    } catch (_) {
      return currentPath;
    }
  }

  function detectDeviceCategory() {
    const ua = navigator.userAgent || '';
    const w = global.innerWidth || 1024;
    if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) || (w >= 768 && w <= 1024 && 'ontouchstart' in global)) {
      return 'Tablet';
    }
    if (/Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) || w < 768) {
      return 'Mobile';
    }
    return 'Desktop';
  }

  function detectBrowserCategory() {
    const ua = navigator.userAgent || '';
    if (ua.includes('Edg/')) return 'Edge';
    if (ua.includes('OPR/') || ua.includes('Opera')) return 'Opera';
    if (ua.includes('Chrome/') && !ua.includes('Edg/')) return 'Chrome';
    if (ua.includes('Safari/') && !ua.includes('Chrome/')) return 'Safari';
    if (ua.includes('Firefox/')) return 'Firefox';
    return 'Other';
  }

  function detectOSCategory() {
    const ua = navigator.userAgent || '';
    if (/Android/i.test(ua)) return 'Android';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
    if (/Windows/i.test(ua)) return 'Windows';
    if (/Mac OS X|Macintosh/i.test(ua)) return 'macOS';
    if (/Linux/i.test(ua)) return 'Linux';
    return 'Other';
  }

  function getApproxRegion() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (!tz) return 'Unknown';
      if (tz === 'Africa/Lagos') return 'Nigeria (WAT)';
      return tz;
    } catch (_) {
      return 'Unknown';
    }
  }

  function cleanReferrer() {
    if (!document.referrer) return 'Direct';
    try {
      const refUrl = new URL(document.referrer);
      if (refUrl.hostname === global.location.hostname) return 'Internal';
      return refUrl.hostname;
    } catch (_) {
      return 'Direct';
    }
  }

  function getNormalizedPath() {
    let raw = global.location.pathname || '/';
    if (BASE_PATH !== '/' && raw.startsWith(BASE_PATH)) {
      raw = '/' + raw.slice(BASE_PATH.length);
    }
    raw = raw.replace(/\/index\.html$/i, '/');
    return raw.length > 1 ? raw.replace(/\/+$/, '') : raw;
  }

  async function trackPageView() {
    const path = getNormalizedPath();
    if (path.startsWith('/admin')) return;

    const sb = getClient();
    if (!sb) return;

    const payload = {
      visitor_hash: generateVisitorHash(),
      session_id: getSessionId(),
      page_path: path,
      page_title: document.title || path,
      referrer: cleanReferrer(),
      landing_page: getLandingPage(path),
      device_category: detectDeviceCategory(),
      browser_category: detectBrowserCategory(),
      os_category: detectOSCategory(),
      country_region: getApproxRegion(),
    };

    try {
      await sb.from('visitor_events').insert([payload]);
    } catch (_) {
      // Non-blocking analytics failure should never disrupt UX
    }
  }

  function loadGA4(measurementId) {
    if (!measurementId || document.getElementById('jtw-ga4-script')) return;
    const s = document.createElement('script');
    s.id = 'jtw-ga4-script';
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
    document.head.appendChild(s);

    global.dataLayer = global.dataLayer || [];
    function gtag() { global.dataLayer.push(arguments); }
    global.gtag = gtag;
    gtag('js', new Date());
    gtag('config', measurementId, { anonymize_ip: true });
  }

  function applyGscVerification(code) {
    if (!code) return;
    let meta = document.querySelector('meta[name="google-site-verification"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'google-site-verification');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', code);
  }

  async function applyDynamicSeoAndIntegrations() {
    const path = getNormalizedPath();
    if (path.startsWith('/admin')) return;

    if (cfg.GA4_MEASUREMENT_ID) loadGA4(cfg.GA4_MEASUREMENT_ID);
    if (cfg.GSC_VERIFICATION_CODE) applyGscVerification(cfg.GSC_VERIFICATION_CODE);

    const sb = getClient();
    if (!sb) return;

    try {
      const [{ data: seoRow }, { data: integrationsRow }] = await Promise.all([
        sb.from('seo_metadata').select('*').eq('page_path', path).maybeSingle(),
        sb.from('site_content').select('metadata').eq('content_key', 'google_integrations').eq('is_published', true).maybeSingle(),
      ]);

      if (seoRow) {
        if (seoRow.seo_title) document.title = seoRow.seo_title;
        if (seoRow.meta_description) {
          const desc = document.querySelector('meta[name="description"]');
          if (desc) desc.setAttribute('content', seoRow.meta_description);
          const ogDesc = document.querySelector('meta[property="og:description"]');
          if (ogDesc) ogDesc.setAttribute('content', seoRow.meta_description);
        }
        if (seoRow.seo_title) {
          const ogTitle = document.querySelector('meta[property="og:title"]');
          if (ogTitle) ogTitle.setAttribute('content', seoRow.seo_title);
        }
        if (seoRow.canonical_url) {
          const can = document.querySelector('link[rel="canonical"]');
          if (can) can.setAttribute('href', seoRow.canonical_url);
        }
        if (seoRow.og_image_url) {
          const ogImg = document.querySelector('meta[property="og:image"]');
          if (ogImg) ogImg.setAttribute('content', seoRow.og_image_url);
        }
      }

      if (integrationsRow && integrationsRow.metadata) {
        if (integrationsRow.metadata.ga4_measurement_id) {
          loadGA4(integrationsRow.metadata.ga4_measurement_id);
        }
        if (integrationsRow.metadata.gsc_verification_code) {
          applyGscVerification(integrationsRow.metadata.gsc_verification_code);
        }
      }
    } catch (_) {
      // Keep static fallback metadata cleanly
    }
  }

  async function loadAnnouncementsBanner() {
    const bar = document.getElementById('jtwAnnouncementBar');
    if (!bar) return;

    const sb = getClient();
    if (!sb) return;

    try {
      const { data, error } = await sb
        .from('announcements')
        .select('*')
        .eq('is_published', true)
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false })
        .limit(1);

      if (error || !data || !data.length) return;
      const item = data[0];

      const linkHtml = (item.link_url && item.link_label)
        ? ` <a href="${escapeHtml(item.link_url)}" class="announcement-link">${escapeHtml(item.link_label)} <i class="fa-solid fa-arrow-right"></i></a>`
        : '';

      bar.innerHTML = `
        <div class="container announcement-inner">
          <span class="announcement-badge"><i class="fa-solid fa-bullhorn"></i> ${escapeHtml(item.badge_label || 'Announcement')}</span>
          <p class="announcement-text"><strong>${escapeHtml(item.title)}:</strong> ${escapeHtml(item.message)}${linkHtml}</p>
        </div>
      `;
      bar.style.display = 'block';
    } catch (_) {
      // Silent fail
    }
  }

  async function saveEnquiry(enquiry) {
    const sb = getClient();
    if (!sb) return { ok: false, reason: 'not_configured' };

    try {
      const { error } = await sb.from('customer_enquiries').insert([{
        ticket_code: enquiry.ticket_code,
        full_name: enquiry.full_name,
        phone: enquiry.phone,
        email: enquiry.email || null,
        location_desk: enquiry.location_desk || null,
        applicant_category: enquiry.applicant_category || null,
        services: Array.isArray(enquiry.services) ? enquiry.services : [],
        notes: enquiry.notes || null,
        source_channel: enquiry.source_channel || 'web_wizard',
        status: 'pending',
      }]);

      if (error) {
        return { ok: false, error: error.message };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  global.JTW = {
    basePath: BASE_PATH,
    assetUrl: resolveAppUrl,
    pageUrl: resolveAppUrl,
    isConfigured,
    getClient,
    escapeHtml,
    trackPageView,
    applyDynamicSeoAndIntegrations,
    loadAnnouncementsBanner,
    saveEnquiry,
  };

  document.addEventListener('DOMContentLoaded', () => {
    applyDynamicSeoAndIntegrations();
    loadAnnouncementsBanner();
    trackPageView();
  });
})(window);
