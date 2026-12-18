/**
 * JATTO TECH WORLD — Secure Admin Dashboard Controller
 * Protected by Supabase Auth + public.user_roles RLS verification.
 */
(function () {
  'use strict';

  const esc = (s) => (window.JTW && window.JTW.escapeHtml) ? window.JTW.escapeHtml(s) : String(s || '');
  let sb = null;
  let currentUser = null;
  let currentRole = null;
  let cachedSeoRows = [];
  let cachedArticles = [];
  let cachedCategories = [];
  let cachedTestimonials = [];
  let cachedEnquiries = [];
  let cachedLogs = [];

  function showAuthFeedback(msg, isError) {
    const box = document.getElementById('adminAuthFeedback');
    if (!box) return;
    box.style.display = 'block';
    box.style.background = isError ? '#ffe4e6' : '#dcfce7';
    box.style.color = isError ? '#be123c' : '#047857';
    box.textContent = msg;
  }

  function formatDateTime(iso) {
    if (!iso) return '-';
    try {
      return new Date(iso).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' });
    } catch (_) {
      return iso;
    }
  }

  function slugify(text) {
    return String(text || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  async function logActivity(actionType, entityType, entityId, summary, details) {
    if (!sb || !currentUser) return;
    try {
      await sb.from('admin_activity_logs').insert([{
        admin_user_id: currentUser.id,
        admin_email: currentUser.email,
        action_type: actionType,
        entity_type: entityType,
        entity_id: entityId ? String(entityId) : null,
        summary,
        details: details || {},
      }]);
    } catch (_) {}
  }

  async function uploadImageToBucket(file, bucketName, folderPrefix) {
    if (!file) return null;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    if (!allowed.includes(file.type)) {
      throw new Error('Invalid image format. Please upload JPG, PNG, WebP, or AVIF.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Image exceeds the 5MB limit.');
    }
    const ext = (file.name.split('.').pop() || 'webp').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${folderPrefix}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await sb.storage.from(bucketName).upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });
    if (error) throw error;
    const { data } = sb.storage.from(bucketName).getPublicUrl(path);
    return data.publicUrl;
  }

  async function verifyAdminSession() {
    const authGate = document.getElementById('adminAuthGate');
    const shell = document.getElementById('adminDashboardShell');
    const logoutBtn = document.getElementById('adminLogoutBtn');

    if (!window.JTW || !window.JTW.isConfigured()) {
      document.getElementById('adminConfigWarning').style.display = 'block';
      authGate.style.display = 'flex';
      shell.style.display = 'none';
      return;
    }

    sb = window.JTW.getClient();
    const { data: { session } } = await sb.auth.getSession();

    if (!session || !session.user) {
      authGate.style.display = 'flex';
      shell.style.display = 'none';
      logoutBtn.style.display = 'none';
      return;
    }

    const { data: roleRow, error } = await sb
      .from('user_roles')
      .select('*')
      .eq('user_id', session.user.id)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !roleRow || !['super_admin', 'admin', 'editor'].includes(roleRow.role)) {
      await sb.auth.signOut();
      authGate.style.display = 'flex';
      shell.style.display = 'none';
      logoutBtn.style.display = 'none';
      showAuthFeedback('Access denied: This account does not have an active administrator role in user_roles.', true);
      return;
    }

    currentUser = session.user;
    currentRole = roleRow;

    document.getElementById('adminIdentityEmail').textContent = currentUser.email;
    document.getElementById('adminIdentityRole').textContent = roleRow.role;

    authGate.style.display = 'none';
    shell.style.display = 'grid';
    logoutBtn.style.display = 'inline-flex';

    await refreshAllDashboardData();
  }

  async function refreshAllDashboardData() {
    await Promise.all([
      loadOverviewAndAnalytics(),
      loadTestimonials(),
      loadEnquiries(),
      loadContentAndAnnouncements(),
      loadBlogManager(),
      loadSeoManager(),
      loadAdminsManager(),
      loadActivityLogs(),
    ]);
  }

  /* ========================================================================
     CHARTS & ANALYTICS HELPERS
     ======================================================================== */
  function renderSvgBarChart(containerEl, series) {
    if (!containerEl) return;
    if (!series.length) {
      containerEl.innerHTML = '<p style="color:var(--ink-muted); font-size:0.86rem;">No visitor events recorded in this period yet.</p>';
      return;
    }

    const maxVal = Math.max(1, ...series.map(s => s.views));
    const width = Math.max(640, series.length * 46);
    const height = 210;
    const padL = 36;
    const padB = 34;
    const chartH = height - padB - 20;
    const barW = Math.max(18, Math.min(34, Math.floor((width - padL - 20) / series.length) - 10));

    const bars = series.map((item, idx) => {
      const x = padL + idx * ((width - padL - 20) / series.length) + 4;
      const h = Math.round((item.views / maxVal) * chartH);
      const y = 20 + (chartH - h);
      const uH = Math.round((item.unique / maxVal) * chartH);
      const uY = 20 + (chartH - uH);

      return `
        <g>
          <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="#008751" stroke="#0f172a" stroke-width="1.5">
            <title>${esc(item.label)}: ${item.views} page views, ${item.unique} unique</title>
          </rect>
          <rect x="${x + 4}" y="${uY}" width="${Math.max(6, barW - 8)}" height="${uH}" rx="2" fill="#f59e0b" opacity="0.85"></rect>
          <text x="${x + barW / 2}" y="${height - 10}" text-anchor="middle" font-size="10" font-weight="700" fill="#475569">${esc(item.shortLabel)}</text>
          <text x="${x + barW / 2}" y="${Math.max(12, y - 4)}" text-anchor="middle" font-size="10" font-weight="800" fill="#0f172a">${item.views}</text>
        </g>
      `;
    }).join('');

    containerEl.innerHTML = `
      <div style="display:flex; gap:16px; font-size:0.78rem; font-weight:800; margin-bottom:8px;">
        <span><span style="display:inline-block;width:12px;height:12px;background:#008751;border:1px solid #0f172a;vertical-align:middle;margin-right:4px;"></span>Page Views</span>
        <span><span style="display:inline-block;width:12px;height:12px;background:#f59e0b;border:1px solid #0f172a;vertical-align:middle;margin-right:4px;"></span>Unique Visitors</span>
      </div>
      <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" style="min-width:520px;">
        <line x1="${padL}" y1="${20 + chartH}" x2="${width - 10}" y2="${20 + chartH}" stroke="#0f172a" stroke-width="2" />
        ${bars}
      </svg>
    `;
  }

  function renderBreakdownBars(elId, rows, emptyLabel) {
    const el = document.getElementById(elId);
    if (!el) return;
    if (!rows.length) {
      el.innerHTML = `<p style="font-size:0.84rem; color:var(--ink-muted);">${esc(emptyLabel || 'No data yet')}</p>`;
      return;
    }
    const maxCount = Math.max(1, rows[0].count);
    el.innerHTML = rows.slice(0, 8).map(r => {
      const pct = Math.max(4, Math.round((r.count / maxCount) * 100));
      return `
        <div class="admin-bar-row">
          <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${esc(r.name)}">${esc(r.name)}</span>
          <div class="admin-bar-track"><div class="admin-bar-fill" style="width:${pct}%"></div></div>
          <span style="text-align:right;">${r.count}</span>
        </div>
      `;
    }).join('');
  }

  function countByField(events, field, fallback) {
    const map = {};
    events.forEach(ev => {
      const key = (ev[field] && String(ev[field]).trim()) || fallback;
      map[key] = (map[key] || 0) + 1;
    });
    return Object.entries(map)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }

  function groupEvents(events, mode) {
    const buckets = {};
    events.forEach(ev => {
      const d = new Date(ev.created_at);
      let key;
      let shortLabel;
      if (mode === 'monthly') {
        key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        shortLabel = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      } else if (mode === 'weekly') {
        const day = d.getDay();
        const monday = new Date(d);
        monday.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
        key = monday.toISOString().slice(0, 10);
        shortLabel = key.slice(5);
      } else {
        key = d.toISOString().slice(0, 10);
        shortLabel = key.slice(5);
      }
      if (!buckets[key]) buckets[key] = { label: key, shortLabel, views: 0, visitors: new Set() };
      buckets[key].views += 1;
      buckets[key].visitors.add(ev.visitor_hash);
    });
    return Object.keys(buckets).sort().map(k => ({
      label: buckets[k].label,
      shortLabel: buckets[k].shortLabel,
      views: buckets[k].views,
      unique: buckets[k].visitors.size,
    }));
  }

  async function loadOverviewAndAnalytics() {
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startWeek = new Date(startToday);
    startWeek.setDate(startToday.getDate() - 7);
    const startMonth = new Date(startToday);
    startMonth.setDate(startToday.getDate() - 30);

    const [
      { data: allEvents },
      { count: pubTestimonialsCount },
      { count: totalEnquiriesCount },
      { count: pubArticlesCount },
    ] = await Promise.all([
      sb.from('visitor_events').select('*').order('created_at', { ascending: false }).limit(5000),
      sb.from('testimonials').select('*', { count: 'exact', head: true }).eq('is_published', true),
      sb.from('customer_enquiries').select('*', { count: 'exact', head: true }),
      sb.from('blog_articles').select('*', { count: 'exact', head: true }).eq('status', 'published'),
    ]);

    const events = allEvents || [];
    const uniqueTotal = new Set(events.map(e => e.visitor_hash)).size;
    const todayCount = events.filter(e => new Date(e.created_at) >= startToday).length;
    const weekCount = events.filter(e => new Date(e.created_at) >= startWeek).length;
    const monthCount = events.filter(e => new Date(e.created_at) >= startMonth).length;

    const kpiHtml = [
      { label: 'Total Page Views', val: events.length, sub: 'All recorded visits' },
      { label: 'Unique Visitor Estimates', val: uniqueTotal, sub: 'Privacy-safe hashes' },
      { label: 'Visitors Today', val: todayCount, sub: 'Since midnight' },
      { label: 'Visitors (7 Days)', val: weekCount, sub: 'Weekly traffic' },
      { label: 'Visitors (30 Days)', val: monthCount, sub: 'Monthly traffic' },
      { label: 'Published Testimonials', val: pubTestimonialsCount || 0, sub: 'Live in accordion' },
      { label: 'Customer Enquiries', val: totalEnquiriesCount || 0, sub: 'Submitted requests' },
      { label: 'Published Articles', val: pubArticlesCount || 0, sub: 'Indexed in sitemap' },
    ].map(k => `
      <div class="admin-kpi-card">
        <div class="admin-kpi-label">${esc(k.label)}</div>
        <div class="admin-kpi-value">${k.val}</div>
        <div class="admin-kpi-sub">${esc(k.sub)}</div>
      </div>
    `).join('');

    document.getElementById('overviewKpiGrid').innerHTML = kpiHtml;

    const twoWeeksAgo = new Date(startToday);
    twoWeeksAgo.setDate(startToday.getDate() - 13);
    const last14Events = events.filter(e => new Date(e.created_at) >= twoWeeksAgo);
    renderSvgBarChart(document.getElementById('overviewTrafficChart'), groupEvents(last14Events, 'daily'));

    applyAnalyticsView(events);
  }

  let cachedAnalyticsEvents = [];
  function applyAnalyticsView(eventsOverride) {
    if (eventsOverride) cachedAnalyticsEvents = eventsOverride;
    const range = document.getElementById('analyticsRangeSelect').value;
    const groupMode = document.getElementById('analyticsGroupSelect').value;
    const fromInp = document.getElementById('analyticsFromDate').value;
    const toInp = document.getElementById('analyticsToDate').value;

    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const filtered = cachedAnalyticsEvents.filter(ev => {
      const d = new Date(ev.created_at);
      if (range === 'today') return d >= startToday;
      if (range === '7d') return d >= new Date(startToday.getTime() - 7 * 86400000);
      if (range === '30d') return d >= new Date(startToday.getTime() - 30 * 86400000);
      if (range === 'custom') {
        if (fromInp && d < new Date(fromInp + 'T00:00:00')) return false;
        if (toInp && d > new Date(toInp + 'T23:59:59')) return false;
      }
      return true;
    });

    const uniqueVisitors = new Set(filtered.map(e => e.visitor_hash)).size;
    const sessions = new Set(filtered.map(e => e.session_id)).size;

    document.getElementById('analyticsKpiGrid').innerHTML = `
      <div class="admin-kpi-card"><div class="admin-kpi-label">Filtered Page Views</div><div class="admin-kpi-value">${filtered.length}</div></div>
      <div class="admin-kpi-card"><div class="admin-kpi-label">Unique Visitors</div><div class="admin-kpi-value">${uniqueVisitors}</div></div>
      <div class="admin-kpi-card"><div class="admin-kpi-label">Sessions</div><div class="admin-kpi-value">${sessions}</div></div>
    `;

    renderSvgBarChart(document.getElementById('analyticsTrendChart'), groupEvents(filtered, groupMode));
    renderBreakdownBars('analyticsPagesBreakdown', countByField(filtered, 'page_path', '/'));
    renderBreakdownBars('analyticsLandingBreakdown', countByField(filtered, 'landing_page', '/'));
    renderBreakdownBars('analyticsDevicesBreakdown', countByField(filtered, 'device_category', 'Desktop'));
    renderBreakdownBars('analyticsBrowsersBreakdown', countByField(filtered, 'browser_category', 'Other'));
    renderBreakdownBars('analyticsReferrersBreakdown', countByField(filtered, 'referrer', 'Direct'));
    renderBreakdownBars('analyticsRegionsBreakdown', countByField(filtered, 'country_region', 'Unknown'));
  }

  /* ========================================================================
     TESTIMONIALS MANAGEMENT
     ======================================================================== */
  async function loadTestimonials() {
    const { data } = await sb
      .from('testimonials')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    cachedTestimonials = data || [];
    const tbody = document.getElementById('testimonialsTableBody');
    if (!cachedTestimonials.length) {
      tbody.innerHTML = '<tr><td colspan="5">No testimonials yet. Add your first testimonial above.</td></tr>';
      return;
    }

    const assetUrl = (window.JTW && window.JTW.assetUrl) ? window.JTW.assetUrl : (p => p);
    tbody.innerHTML = cachedTestimonials.map(t => `
      <tr>
        <td><strong>#${t.display_order}</strong></td>
        <td><img src="${esc(assetUrl(t.image_url || 'assets/proofs/proof 1.webp'))}" alt="${esc(t.image_alt || t.customer_name)}" style="width:68px; height:48px; object-fit:cover; border:1.5px solid var(--ink); border-radius:6px;" /></td>
        <td>
          <strong>${esc(t.customer_name)}</strong> (${esc(t.location || '-')})<br/>
          <span style="font-size:0.8rem; color:var(--ink-muted);">${esc(t.title)}</span>
        </td>
        <td><span class="status-pill ${t.is_published ? 'status-published' : 'status-draft'}">${t.is_published ? 'Published' : 'Unpublished'}</span></td>
        <td style="white-space:nowrap;">
          <button type="button" class="btn btn-outline btn-sm" onclick="window.__jtwAdmin.editTestimonial('${t.id}')">Edit</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="window.__jtwAdmin.toggleTestimonialPublish('${t.id}', ${!t.is_published})">${t.is_published ? 'Unpublish' : 'Publish'}</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="window.__jtwAdmin.deleteTestimonial('${t.id}')">Delete</button>
        </td>
      </tr>
    `).join('');
  }

  /* ========================================================================
     CUSTOMER ENQUIRIES MANAGEMENT
     ======================================================================== */
  async function loadEnquiries() {
    const { data } = await sb
      .from('customer_enquiries')
      .select('*')
      .order('created_at', { ascending: false });
    cachedEnquiries = data || [];
    renderEnquiriesTable();
  }

  function renderEnquiriesTable() {
    const statusFilter = document.getElementById('enquiryStatusFilter').value;
    const q = (document.getElementById('enquirySearchInput').value || '').toLowerCase();
    const tbody = document.getElementById('enquiriesTableBody');

    const rows = cachedEnquiries.filter(e => {
      const okStatus = statusFilter === 'all' || e.status === statusFilter;
      const text = `${e.ticket_code} ${e.full_name} ${e.phone} ${e.email || ''} ${(e.services || []).join(' ')} ${e.notes || ''}`.toLowerCase();
      return okStatus && (!q || text.includes(q));
    });

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="6">No customer enquiries match the current filter.</td></tr>';
      return;
    }

    tbody.innerHTML = rows.map(e => `
      <tr>
        <td style="white-space:nowrap;">${esc(formatDateTime(e.created_at))}</td>
        <td><code>${esc(e.ticket_code)}</code></td>
        <td>
          <strong>${esc(e.full_name)}</strong><br/>
          <span>${esc(e.phone)}</span><br/>
          <span style="font-size:0.78rem; color:var(--ink-muted);">${esc(e.email || '')} ${e.location_desk ? '| ' + esc(e.location_desk) : ''}</span>
        </td>
        <td>
          <strong>${esc((e.services || []).join(', '))}</strong><br/>
          <span style="font-size:0.82rem; color:#334155;">${esc(e.notes || 'No extra notes')}</span>
        </td>
        <td>
          <select class="admin-select" style="width:auto;" onchange="window.__jtwAdmin.updateEnquiryStatus('${e.id}', this.value)">
            <option value="pending" ${e.status === 'pending' ? 'selected' : ''}>Pending</option>
            <option value="contacted" ${e.status === 'contacted' ? 'selected' : ''}>Contacted</option>
            <option value="resolved" ${e.status === 'resolved' ? 'selected' : ''}>Resolved</option>
          </select>
        </td>
        <td>
          <button type="button" class="btn btn-outline btn-sm" onclick="window.__jtwAdmin.deleteEnquiry('${e.id}')">Delete</button>
        </td>
      </tr>
    `).join('');
  }

  /* ========================================================================
     CONTENT & ANNOUNCEMENTS
     ======================================================================== */
  async function loadContentAndAnnouncements() {
    const [{ data: anns }, { data: promo }] = await Promise.all([
      sb.from('announcements').select('*').order('display_order', { ascending: true }).order('created_at', { ascending: false }),
      sb.from('site_content').select('*').eq('content_key', 'promo_banner').maybeSingle(),
    ]);

    const tbody = document.getElementById('announcementsTableBody');
    const list = anns || [];
    tbody.innerHTML = list.length ? list.map(a => `
      <tr>
        <td><strong>${esc(a.title)}</strong><br/><span style="font-size:0.76rem;">${esc(a.badge_label)}</span></td>
        <td>${esc(a.message)}</td>
        <td><span class="status-pill ${a.is_published ? 'status-published' : 'status-draft'}">${a.is_published ? 'Published' : 'Draft'}</span></td>
        <td style="white-space:nowrap;">
          <button type="button" class="btn btn-outline btn-sm" onclick="window.__jtwAdmin.toggleAnnouncement('${a.id}', ${!a.is_published})">${a.is_published ? 'Unpublish' : 'Publish'}</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="window.__jtwAdmin.deleteAnnouncement('${a.id}')">Delete</button>
        </td>
      </tr>
    `).join('') : '<tr><td colspan="4">No announcements created yet.</td></tr>';

    if (promo) {
      document.getElementById('promoTitle').value = promo.title || '';
      document.getElementById('promoBody').value = promo.body || '';
    }
  }

  /* ========================================================================
     BLOG & CATEGORIES
     ======================================================================== */
  async function loadBlogManager() {
    const [{ data: cats }, { data: arts }] = await Promise.all([
      sb.from('blog_categories').select('*').order('name', { ascending: true }),
      sb.from('blog_articles').select('*, blog_categories(name)').order('created_at', { ascending: false }),
    ]);

    cachedCategories = cats || [];
    cachedArticles = arts || [];

    const catChips = document.getElementById('categoriesChipsList');
    const catSelect = document.getElementById('artCategory');

    catChips.innerHTML = cachedCategories.map(c => `
      <span class="status-pill status-active" style="gap:8px;">
        ${esc(c.name)}
        <button type="button" onclick="window.__jtwAdmin.deleteCategory('${c.id}')" style="background:none; border:none; font-weight:900; cursor:pointer;" aria-label="Delete category">&times;</button>
      </span>
    `).join('');

    catSelect.innerHTML = '<option value="">Uncategorized</option>' + cachedCategories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('');

    const pageUrl = (window.JTW && window.JTW.pageUrl) ? window.JTW.pageUrl : (p => p);
    const tbody = document.getElementById('articlesTableBody');
    tbody.innerHTML = cachedArticles.length ? cachedArticles.map(a => `
      <tr>
        <td><strong>${esc(a.title)}</strong><br/><code>/blog/${esc(a.slug)}</code></td>
        <td>${esc(a.blog_categories ? a.blog_categories.name : '-')}</td>
        <td><span class="status-pill status-${esc(a.status)}">${esc(a.status)}</span></td>
        <td>${esc(formatDateTime(a.published_at || a.created_at))}</td>
        <td style="white-space:nowrap;">
          <button type="button" class="btn btn-outline btn-sm" onclick="window.__jtwAdmin.editArticle('${a.id}')">Edit</button>
          <a href="${esc(pageUrl('blog/' + a.slug + '/'))}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">View</a>
          <button type="button" class="btn btn-outline btn-sm" onclick="window.__jtwAdmin.deleteArticle('${a.id}')">Delete</button>
        </td>
      </tr>
    `).join('') : '<tr><td colspan="5">No articles yet.</td></tr>';
  }

  /* ========================================================================
     SEO MANAGEMENT
     ======================================================================== */
  function populateSeoForm(row) {
    if (!row) return;
    document.getElementById('seoCanonicalInput').value = row.canonical_url || '';
    document.getElementById('seoTitleInput').value = row.seo_title || '';
    document.getElementById('seoDescInput').value = row.meta_description || '';
    document.getElementById('seoOgUrl').value = row.og_image_url || '';
    document.getElementById('seoOgAlt').value = row.og_image_alt || '';
    document.getElementById('seoRobotsInput').value = row.robots_directive || 'index, follow';
    updateSeoCounters();
  }

  function updateSeoCounters() {
    const t = document.getElementById('seoTitleInput').value.length;
    const d = document.getElementById('seoDescInput').value.length;
    document.getElementById('seoTitleCount').textContent = `(${t} chars)`;
    document.getElementById('seoDescCount').textContent = `(${d} chars)`;
  }

  async function loadSeoManager() {
    const [{ data: seoRows }, { data: gRow }] = await Promise.all([
      sb.from('seo_metadata').select('*').order('page_path', { ascending: true }),
      sb.from('site_content').select('metadata').eq('content_key', 'google_integrations').maybeSingle(),
    ]);
    cachedSeoRows = seoRows || [];
    const sel = document.getElementById('seoPageSelect');
    sel.innerHTML = cachedSeoRows.map(r => `<option value="${esc(r.page_path)}">${esc(r.page_name)} (${esc(r.page_path)})</option>`).join('');
    if (cachedSeoRows.length) populateSeoForm(cachedSeoRows[0]);

    if (gRow && gRow.metadata) {
      document.getElementById('gscCodeInput').value = gRow.metadata.gsc_verification_code || '';
      document.getElementById('ga4IdInput').value = gRow.metadata.ga4_measurement_id || '';
    }
  }

  /* ========================================================================
     ADMINS & ACTIVITY LOGS
     ======================================================================== */
  async function loadAdminsManager() {
    const { data } = await sb.from('user_roles').select('*').order('created_at', { ascending: true });
    const rows = data || [];
    const tbody = document.getElementById('adminsTableBody');
    tbody.innerHTML = rows.map(u => `
      <tr>
        <td><strong>${esc(u.full_name || '-')}</strong></td>
        <td>${esc(u.email)}</td>
        <td><code>${esc(u.role)}</code></td>
        <td><span class="status-pill ${u.is_active ? 'status-active' : 'status-inactive'}">${u.is_active ? 'Active' : 'Revoked'}</span></td>
        <td>
          ${u.user_id !== currentUser.id && ['super_admin', 'admin'].includes(currentRole.role)
            ? `<button type="button" class="btn btn-outline btn-sm" onclick="window.__jtwAdmin.toggleAdminActive('${esc(u.email)}', '${esc(u.role)}', '${esc(u.full_name || '')}', ${!u.is_active})">${u.is_active ? 'Revoke Access' : 'Restore Access'}</button>`
            : '<span style="font-size:0.78rem; color:var(--ink-muted);">Protected</span>'}
        </td>
      </tr>
    `).join('');
  }

  async function loadActivityLogs() {
    const { data } = await sb.from('admin_activity_logs').select('*').order('created_at', { ascending: false }).limit(120);
    cachedLogs = data || [];

    const recentBody = document.getElementById('overviewRecentLogsBody');
    recentBody.innerHTML = cachedLogs.slice(0, 8).map(l => `
      <tr>
        <td style="white-space:nowrap;">${esc(formatDateTime(l.created_at))}</td>
        <td>${esc(l.admin_email || '-')}</td>
        <td><code>${esc(l.action_type)}</code></td>
        <td>${esc(l.summary)}</td>
      </tr>
    `).join('') || '<tr><td colspan="4">No admin activities logged yet.</td></tr>';

    renderFilteredLogs();
  }

  function renderFilteredLogs() {
    const filter = document.getElementById('logTypeFilter').value;
    const rows = cachedLogs.filter(l => filter === 'all' || l.entity_type === filter || l.action_type.includes(filter));
    const tbody = document.getElementById('activityLogsTableBody');
    tbody.innerHTML = rows.map(l => `
      <tr>
        <td style="white-space:nowrap;">${esc(formatDateTime(l.created_at))}</td>
        <td>${esc(l.admin_email || '-')}</td>
        <td><code>${esc(l.action_type)}</code></td>
        <td>${esc(l.entity_type)}</td>
        <td>${esc(l.summary)}</td>
      </tr>
    `).join('') || '<tr><td colspan="5">No matching activity logs.</td></tr>';
  }

  /* ========================================================================
     EVENT BINDINGS
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    // Tab switching
    document.querySelectorAll('.admin-nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.admin-nav-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const target = btn.getAttribute('data-tab');
        document.querySelectorAll('.admin-tab-pane').forEach(p => {
          p.style.display = p.id === 'tab-' + target ? 'block' : 'none';
        });
      });
    });

    // Auth forms
    document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!window.JTW.isConfigured()) return showAuthFeedback('Please configure Supabase credentials first.', true);
      sb = window.JTW.getClient();
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value;
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) return showAuthFeedback(error.message, true);
      await verifyAdminSession();
    });

    document.getElementById('showResetFormBtn').addEventListener('click', () => {
      document.getElementById('adminLoginForm').style.display = 'none';
      document.getElementById('adminResetForm').style.display = 'block';
    });
    document.getElementById('backToLoginBtn').addEventListener('click', () => {
      document.getElementById('adminResetForm').style.display = 'none';
      document.getElementById('adminLoginForm').style.display = 'block';
    });

    document.getElementById('adminResetForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!window.JTW.isConfigured()) return showAuthFeedback('Please configure Supabase credentials first.', true);
      sb = window.JTW.getClient();
      const email = document.getElementById('resetEmail').value.trim();
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: window.location.href.split('#')[0] });
      if (error) return showAuthFeedback(error.message, true);
      showAuthFeedback('Password reset link sent if the email is registered.', false);
    });

    document.getElementById('adminNewPasswordForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const pw = document.getElementById('newPasswordInput').value;
      const { error } = await sb.auth.updateUser({ password: pw });
      if (error) return showAuthFeedback(error.message, true);
      showAuthFeedback('Password updated! Loading dashboard...', false);
      document.getElementById('adminNewPasswordForm').style.display = 'none';
      document.getElementById('adminLoginForm').style.display = 'block';
      await verifyAdminSession();
    });

    document.getElementById('adminLogoutBtn').addEventListener('click', async () => {
      if (sb) await sb.auth.signOut();
      window.location.reload();
    });

    document.getElementById('refreshOverviewBtn').addEventListener('click', refreshAllDashboardData);

    // Analytics filters
    document.getElementById('analyticsRangeSelect').addEventListener('change', (e) => {
      const custom = e.target.value === 'custom';
      document.getElementById('analyticsFromDate').style.display = custom ? 'inline-block' : 'none';
      document.getElementById('analyticsToDate').style.display = custom ? 'inline-block' : 'none';
    });
    document.getElementById('applyAnalyticsFilterBtn').addEventListener('click', () => applyAnalyticsView());

    // Testimonials form
    document.getElementById('resetTestimonialFormBtn').addEventListener('click', () => {
      document.getElementById('testimonialForm').reset();
      document.getElementById('testId').value = '';
      document.getElementById('testIsPublished').checked = true;
    });

    document.getElementById('testimonialForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const id = document.getElementById('testId').value;
        const file = document.getElementById('testImageFile').files[0];
        let imageUrl = document.getElementById('testImageUrl').value.trim();
        if (file) {
          imageUrl = await uploadImageToBucket(file, 'testimonial-images', 'proofs');
          document.getElementById('testImageUrl').value = imageUrl;
        }
        const payload = {
          customer_name: document.getElementById('testCustomerName').value.trim(),
          location: document.getElementById('testLocation').value.trim(),
          service_tag: document.getElementById('testServiceTag').value.trim(),
          title: document.getElementById('testTitle').value.trim(),
          quote: document.getElementById('testQuote').value.trim(),
          rating: Number(document.getElementById('testRating').value) || 5,
          display_order: Number(document.getElementById('testOrder').value) || 0,
          image_url: imageUrl || 'assets/proofs/proof 1.webp',
          image_alt: document.getElementById('testImageAlt').value.trim(),
          is_published: document.getElementById('testIsPublished').checked,
        };
        if (id) {
          const { error } = await sb.from('testimonials').update(payload).eq('id', id);
          if (error) throw error;
          await logActivity('testimonial_updated', 'testimonial', id, `Updated testimonial for ${payload.customer_name}`);
        } else {
          payload.created_by = currentUser.id;
          const { data, error } = await sb.from('testimonials').insert([payload]).select().single();
          if (error) throw error;
          await logActivity('testimonial_created', 'testimonial', data.id, `Added testimonial for ${payload.customer_name}`);
        }
        document.getElementById('testimonialForm').reset();
        document.getElementById('testId').value = '';
        await Promise.all([loadTestimonials(), loadActivityLogs(), loadOverviewAndAnalytics()]);
        alert('Testimonial saved!');
      } catch (err) {
        alert('Error saving testimonial: ' + err.message);
      }
    });

    // Enquiries filter
    document.getElementById('enquiryStatusFilter').addEventListener('change', renderEnquiriesTable);
    document.getElementById('enquirySearchInput').addEventListener('input', renderEnquiriesTable);

    // Announcements & Promo Content
    document.getElementById('resetAnnouncementFormBtn').addEventListener('click', () => {
      document.getElementById('announcementForm').reset();
      document.getElementById('annId').value = '';
    });

    document.getElementById('announcementForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const id = document.getElementById('annId').value;
        const payload = {
          badge_label: document.getElementById('annBadge').value.trim() || 'Notice',
          title: document.getElementById('annTitle').value.trim(),
          message: document.getElementById('annMessage').value.trim(),
          link_label: document.getElementById('annLinkLabel').value.trim() || null,
          link_url: document.getElementById('annLinkUrl').value.trim() || null,
          is_published: document.getElementById('annPublished').checked,
        };
        if (id) {
          const { error } = await sb.from('announcements').update(payload).eq('id', id);
          if (error) throw error;
          await logActivity('announcement_updated', 'announcement', id, `Updated announcement: ${payload.title}`);
        } else {
          payload.created_by = currentUser.id;
          const { data, error } = await sb.from('announcements').insert([payload]).select().single();
          if (error) throw error;
          await logActivity('announcement_created', 'announcement', data.id, `Created announcement: ${payload.title}`);
        }
        document.getElementById('announcementForm').reset();
        document.getElementById('annId').value = '';
        await Promise.all([loadContentAndAnnouncements(), loadActivityLogs()]);
        alert('Announcement saved!');
      } catch (err) {
        alert('Error saving announcement: ' + err.message);
      }
    });

    document.getElementById('promoContentForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const title = document.getElementById('promoTitle').value.trim();
        const body = document.getElementById('promoBody').value.trim();
        const { error } = await sb.from('site_content').upsert({
          content_key: 'promo_banner',
          section_label: 'Promotional Highlight',
          title,
          body,
          is_published: true,
          updated_by: currentUser.id,
        }, { onConflict: 'content_key' });
        if (error) throw error;
        await logActivity('content_updated', 'content', 'promo_banner', 'Updated homepage promotional highlight block');
        await loadActivityLogs();
        alert('Homepage highlight updated!');
      } catch (err) {
        alert('Error updating highlight: ' + err.message);
      }
    });

    // Blog categories & articles
    document.getElementById('catName').addEventListener('input', (e) => {
      if (!document.getElementById('catSlug').value) {
        document.getElementById('catSlug').value = slugify(e.target.value);
      }
    });

    document.getElementById('categoryForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const name = document.getElementById('catName').value.trim();
        const slug = slugify(document.getElementById('catSlug').value || name);
        const { error } = await sb.from('blog_categories').insert([{ name, slug }]);
        if (error) throw error;
        await logActivity('category_created', 'blog', slug, `Created blog category: ${name}`);
        document.getElementById('categoryForm').reset();
        await Promise.all([loadBlogManager(), loadActivityLogs()]);
      } catch (err) {
        alert('Error creating category: ' + err.message);
      }
    });

    document.getElementById('artTitle').addEventListener('input', (e) => {
      if (!document.getElementById('artId').value) {
        document.getElementById('artSlug').value = slugify(e.target.value);
      }
    });

    document.getElementById('resetArticleFormBtn').addEventListener('click', () => {
      document.getElementById('articleForm').reset();
      document.getElementById('artId').value = '';
    });

    document.getElementById('articleForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const id = document.getElementById('artId').value;
        const file = document.getElementById('artFeaturedFile').files[0];
        let imgUrl = document.getElementById('artFeaturedUrl').value.trim();
        if (file) {
          imgUrl = await uploadImageToBucket(file, 'blog-images', 'articles');
          document.getElementById('artFeaturedUrl').value = imgUrl;
        }
        const status = document.getElementById('artStatus').value;
        const pubVal = document.getElementById('artPublishAt').value;
        const publishedAt = pubVal ? new Date(pubVal).toISOString() : (status === 'published' ? new Date().toISOString() : null);

        const payload = {
          title: document.getElementById('artTitle').value.trim(),
          slug: slugify(document.getElementById('artSlug').value),
          category_id: document.getElementById('artCategory').value || null,
          status,
          published_at: publishedAt,
          featured_image_url: imgUrl || 'assets/slide1_identity.jpg',
          featured_image_alt: document.getElementById('artFeaturedAlt').value.trim(),
          seo_title: document.getElementById('artSeoTitle').value.trim(),
          meta_description: document.getElementById('artMetaDesc').value.trim(),
          social_image_url: document.getElementById('artSocialImage').value.trim() || imgUrl || null,
          excerpt: document.getElementById('artExcerpt').value.trim(),
          content: document.getElementById('artContent').value,
        };

        if (id) {
          const { error } = await sb.from('blog_articles').update(payload).eq('id', id);
          if (error) throw error;
          await logActivity('article_updated', 'blog', id, `Updated article "${payload.title}" (${payload.status})`);
        } else {
          payload.author_id = currentUser.id;
          const { data, error } = await sb.from('blog_articles').insert([payload]).select().single();
          if (error) throw error;
          await logActivity('article_created', 'blog', data.id, `Created article "${payload.title}" (${payload.status})`);
        }
        document.getElementById('articleForm').reset();
        document.getElementById('artId').value = '';
        await Promise.all([loadBlogManager(), loadActivityLogs(), loadOverviewAndAnalytics()]);
        alert('Article saved!');
      } catch (err) {
        alert('Error saving article: ' + err.message);
      }
    });

    // SEO Management
    document.getElementById('seoPageSelect').addEventListener('change', (e) => {
      const found = cachedSeoRows.find(r => r.page_path === e.target.value);
      populateSeoForm(found);
    });
    document.getElementById('seoTitleInput').addEventListener('input', updateSeoCounters);
    document.getElementById('seoDescInput').addEventListener('input', updateSeoCounters);

    document.getElementById('seoPageForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const pagePath = document.getElementById('seoPageSelect').value;
        const file = document.getElementById('seoOgFile').files[0];
        let ogUrl = document.getElementById('seoOgUrl').value.trim();
        if (file) {
          ogUrl = await uploadImageToBucket(file, 'website-media', 'seo');
          document.getElementById('seoOgUrl').value = ogUrl;
        }
        const { error } = await sb.from('seo_metadata').update({
          seo_title: document.getElementById('seoTitleInput').value.trim(),
          meta_description: document.getElementById('seoDescInput').value.trim(),
          canonical_url: document.getElementById('seoCanonicalInput').value.trim() || null,
          og_image_url: ogUrl || null,
          og_image_alt: document.getElementById('seoOgAlt').value.trim() || null,
          robots_directive: document.getElementById('seoRobotsInput').value.trim() || 'index, follow',
          updated_by: currentUser.id,
        }).eq('page_path', pagePath);
        if (error) throw error;
        await logActivity('seo_updated', 'seo', pagePath, `Updated SEO metadata for ${pagePath}`);
        await Promise.all([loadSeoManager(), loadActivityLogs()]);
        alert('SEO metadata saved!');
      } catch (err) {
        alert('Error saving SEO metadata: ' + err.message);
      }
    });

    document.getElementById('googleIntegrationsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const gsc = document.getElementById('gscCodeInput').value.trim();
        const ga4 = document.getElementById('ga4IdInput').value.trim();
        const { error } = await sb.from('site_content').upsert({
          content_key: 'google_integrations',
          section_label: 'Google Search Console & Analytics Config',
          title: 'Search Console & GA4 Configuration',
          body: 'Configured via Admin Dashboard',
          metadata: { gsc_verification_code: gsc, ga4_measurement_id: ga4 },
          is_published: true,
          updated_by: currentUser.id,
        }, { onConflict: 'content_key' });
        if (error) throw error;
        await logActivity('seo_updated', 'seo', 'google_integrations', 'Updated Google Search Console / GA4 configuration');
        await loadActivityLogs();
        alert('Google integration settings saved!');
      } catch (err) {
        alert('Error saving Google integration settings: ' + err.message);
      }
    });

    // Admins & Roles
    document.getElementById('assignAdminForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const email = document.getElementById('adminTargetEmail').value.trim();
        const name = document.getElementById('adminTargetName').value.trim();
        const role = document.getElementById('adminTargetRole').value;
        const active = document.getElementById('adminTargetActive').value === 'true';
        const { error } = await sb.rpc('assign_admin_role', {
          target_email: email,
          target_role: role,
          target_name: name || email,
          target_active: active,
        });
        if (error) throw error;
        await logActivity('admin_role_updated', 'admin_role', email, `Assigned role "${role}" (active=${active}) to ${email}`);
        document.getElementById('assignAdminForm').reset();
        await Promise.all([loadAdminsManager(), loadActivityLogs()]);
        alert('Administrator role updated!');
      } catch (err) {
        alert('Role update failed: ' + err.message);
      }
    });

    document.getElementById('logTypeFilter').addEventListener('change', renderFilteredLogs);

    // Check password recovery hash
    if (window.location.hash && window.location.hash.includes('type=recovery')) {
      document.getElementById('adminLoginForm').style.display = 'none';
      document.getElementById('adminNewPasswordForm').style.display = 'block';
    }

    verifyAdminSession();
  });

  // Expose table row action handlers cleanly
  window.__jtwAdmin = {
    editTestimonial(id) {
      const t = cachedTestimonials.find(x => x.id === id);
      if (!t) return;
      document.getElementById('testId').value = t.id;
      document.getElementById('testCustomerName').value = t.customer_name || '';
      document.getElementById('testLocation').value = t.location || '';
      document.getElementById('testServiceTag').value = t.service_tag || '';
      document.getElementById('testTitle').value = t.title || '';
      document.getElementById('testQuote').value = t.quote || '';
      document.getElementById('testRating').value = t.rating || 5;
      document.getElementById('testOrder').value = t.display_order || 0;
      document.getElementById('testImageUrl').value = t.image_url || '';
      document.getElementById('testImageAlt').value = t.image_alt || '';
      document.getElementById('testIsPublished').checked = Boolean(t.is_published);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    async toggleTestimonialPublish(id, nextState) {
      const { error } = await sb.from('testimonials').update({ is_published: nextState }).eq('id', id);
      if (error) return alert(error.message);
      await logActivity('testimonial_published', 'testimonial', id, `${nextState ? 'Published' : 'Unpublished'} testimonial ${id}`);
      await Promise.all([loadTestimonials(), loadActivityLogs(), loadOverviewAndAnalytics()]);
    },
    async deleteTestimonial(id) {
      if (!confirm('Delete this testimonial permanently?')) return;
      const { error } = await sb.from('testimonials').delete().eq('id', id);
      if (error) return alert(error.message);
      await logActivity('testimonial_deleted', 'testimonial', id, `Deleted testimonial ${id}`);
      await Promise.all([loadTestimonials(), loadActivityLogs(), loadOverviewAndAnalytics()]);
    },
    async updateEnquiryStatus(id, status) {
      const { error } = await sb.from('customer_enquiries').update({ status }).eq('id', id);
      if (error) return alert(error.message);
      await logActivity('enquiry_updated', 'enquiry', id, `Marked enquiry ${id} as ${status}`);
      await Promise.all([loadEnquiries(), loadActivityLogs()]);
    },
    async deleteEnquiry(id) {
      if (!confirm('Delete this customer enquiry?')) return;
      const { error } = await sb.from('customer_enquiries').delete().eq('id', id);
      if (error) return alert(error.message);
      await logActivity('enquiry_deleted', 'enquiry', id, `Deleted enquiry ${id}`);
      await Promise.all([loadEnquiries(), loadActivityLogs(), loadOverviewAndAnalytics()]);
    },
    async toggleAnnouncement(id, nextState) {
      const { error } = await sb.from('announcements').update({ is_published: nextState }).eq('id', id);
      if (error) return alert(error.message);
      await logActivity('announcement_updated', 'announcement', id, `${nextState ? 'Published' : 'Unpublished'} announcement ${id}`);
      await Promise.all([loadContentAndAnnouncements(), loadActivityLogs()]);
    },
    async deleteAnnouncement(id) {
      if (!confirm('Delete this announcement?')) return;
      const { error } = await sb.from('announcements').delete().eq('id', id);
      if (error) return alert(error.message);
      await logActivity('announcement_deleted', 'announcement', id, `Deleted announcement ${id}`);
      await Promise.all([loadContentAndAnnouncements(), loadActivityLogs()]);
    },
    async deleteCategory(id) {
      if (!confirm('Delete this category?')) return;
      const { error } = await sb.from('blog_categories').delete().eq('id', id);
      if (error) return alert(error.message);
      await logActivity('category_deleted', 'blog', id, `Deleted blog category ${id}`);
      await Promise.all([loadBlogManager(), loadActivityLogs()]);
    },
    editArticle(id) {
      const a = cachedArticles.find(x => x.id === id);
      if (!a) return;
      document.getElementById('artId').value = a.id;
      document.getElementById('artTitle').value = a.title || '';
      document.getElementById('artSlug').value = a.slug || '';
      document.getElementById('artCategory').value = a.category_id || '';
      document.getElementById('artStatus').value = a.status || 'draft';
      document.getElementById('artPublishAt').value = a.published_at ? new Date(a.published_at).toISOString().slice(0, 16) : '';
      document.getElementById('artFeaturedUrl').value = a.featured_image_url || '';
      document.getElementById('artFeaturedAlt').value = a.featured_image_alt || '';
      document.getElementById('artSeoTitle').value = a.seo_title || '';
      document.getElementById('artMetaDesc').value = a.meta_description || '';
      document.getElementById('artSocialImage').value = a.social_image_url || '';
      document.getElementById('artExcerpt').value = a.excerpt || '';
      document.getElementById('artContent').value = a.content || '';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    async deleteArticle(id) {
      if (!confirm('Delete this article permanently?')) return;
      const { error } = await sb.from('blog_articles').delete().eq('id', id);
      if (error) return alert(error.message);
      await logActivity('article_deleted', 'blog', id, `Deleted blog article ${id}`);
      await Promise.all([loadBlogManager(), loadActivityLogs(), loadOverviewAndAnalytics()]);
    },
    async toggleAdminActive(email, role, fullName, nextActive) {
      const { error } = await sb.rpc('assign_admin_role', {
        target_email: email,
        target_role: role,
        target_name: fullName || email,
        target_active: nextActive,
      });
      if (error) return alert(error.message);
      await logActivity('admin_role_updated', 'admin_role', email, `${nextActive ? 'Restored' : 'Revoked'} admin access for ${email}`);
      await Promise.all([loadAdminsManager(), loadActivityLogs()]);
    },
  };
})();
