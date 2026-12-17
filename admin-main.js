/* ==========================================================================
   JATTO TECH WORLD - ADMIN HAMBURGER MENU
   Load on admin.html AFTER /js/admin.js. Only adds a menu button, an overlay
   and open/close behaviour. It never changes tabs, data or any admin logic:
   the existing tab buttons keep working exactly as before.
   ========================================================================== */
(function () {
  'use strict';

  function init() {
    var shell = document.getElementById('adminDashboardShell');
    var sidebar = document.querySelector('.admin-sidebar');
    var actions = document.getElementById('adminHeaderActions');
    if (!shell || !sidebar || !actions) return;

    if (!sidebar.id) sidebar.id = 'adminSidebar';
    document.body.classList.add('has-mobile-menu');

    // Hamburger button (top right, after the existing header buttons)
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'admin-menu-toggle';
    toggle.setAttribute('aria-label', 'Open menu');
    toggle.setAttribute('aria-controls', sidebar.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '<span></span><span></span><span></span>';
    actions.appendChild(toggle);

    // Dark overlay behind the drawer
    var overlay = document.createElement('div');
    overlay.className = 'admin-menu-overlay';
    document.body.appendChild(overlay);

    // Close (X) button shown on top of the open drawer
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'admin-drawer-close';
    closeBtn.setAttribute('aria-label', 'Close menu');
    closeBtn.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';
    document.body.appendChild(closeBtn);

    function isOpen() {
      return sidebar.classList.contains('is-open');
    }

    function openMenu() {
      sidebar.classList.add('is-open');
      overlay.classList.add('is-open');
      closeBtn.classList.add('is-open');
      document.body.classList.add('admin-menu-open');
      toggle.setAttribute('aria-expanded', 'true');
    }

    function closeMenu() {
      sidebar.classList.remove('is-open');
      overlay.classList.remove('is-open');
      closeBtn.classList.remove('is-open');
      document.body.classList.remove('admin-menu-open');
      toggle.setAttribute('aria-expanded', 'false');
    }

    toggle.addEventListener('click', function () {
      if (isOpen()) closeMenu(); else openMenu();
    });
    overlay.addEventListener('click', closeMenu);
    closeBtn.addEventListener('click', closeMenu);

    // Picking a tab closes the drawer (capture phase so it always runs;
    // the tab switch itself is still done by admin.js)
    sidebar.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.admin-nav-btn')) {
        closeMenu();
        window.scrollTo(0, 0);
      }
    }, true);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) closeMenu();
    });

    // Only show the hamburger once the dashboard is visible (after sign in)
    function syncVisibility() {
      var shown = window.getComputedStyle(shell).display !== 'none';
      toggle.classList.toggle('is-visible', shown);
      if (!shown) closeMenu();
    }
    new MutationObserver(syncVisibility).observe(shell, {
      attributes: true,
      attributeFilter: ['style', 'class', 'hidden']
    });
    syncVisibility();

    // Rotating the phone / resizing to desktop closes the drawer
    var mq = window.matchMedia('(max-width: 1024px)');
    var onChange = function (ev) { if (!ev.matches) closeMenu(); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();