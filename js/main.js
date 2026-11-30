/* COIL — page behaviour. No dependencies. */
(function () {
  'use strict';

  var doc = document;
  var cfg = window.COIL_CONFIG || {};
  var $ = function (sel, root) { return (root || doc).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); };

  /* ---------- Header: shadow once the page has scrolled ---------- */
  var header = $('.site-header');
  var onScroll = function () {
    header.classList.toggle('is-stuck', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('.menu-btn');
  var nav = $('#site-nav');

  function setMenu(open) {
    if (open) {
      nav.style.setProperty('--nav-top', header.getBoundingClientRect().bottom + 'px');
    }
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.firstElementChild.textContent = open ? 'Close' : 'Menu';
    doc.body.style.overflow = open ? 'hidden' : '';
  }
  menuBtn.addEventListener('click', function () {
    setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuBtn.focus();
    }
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 1060 && nav.classList.contains('is-open')) setMenu(false);
  });

  /* ---------- Current section in the nav ---------- */
  var navLinks = $$('.nav__list a');
  var spied = navLinks
    .map(function (a) { return $(a.getAttribute('href')); })
    .filter(Boolean);

  if ('IntersectionObserver' in window && spied.length) {
    var current = null;
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) current = entry.target.id;
      });
      navLinks.forEach(function (a) {
        if (a.getAttribute('href') === '#' + current) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    spied.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Theme details ---------- */
  var themes = $$('.theme');

  function setTheme(theme, open) {
    var btn = $('.theme__toggle', theme);
    theme.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    $('[data-label]', btn).textContent = open ? 'Hide theme details' : 'View theme details';
  }

  themes.forEach(function (theme) {
    $('.theme__toggle', theme).addEventListener('click', function () {
      setTheme(theme, !theme.classList.contains('is-open'));
    });
  });

  // A link to #theme-3 (from the deadline table, or shared) opens that theme.
  function openFromHash() {
    var match = /^#theme-([1-5])$/.exec(window.location.hash);
    if (!match) return;
    var theme = $('#theme-' + match[1]);
    if (!theme) return;
    theme.classList.add('is-in');
    setTheme(theme, true);
  }
  window.addEventListener('hashchange', openFromHash);
  openFromHash();

  /* ---------- In-page links ---------- */
  // Scroll by script rather than by URL hash, so links also work when the page
  // sits inside a Google Sites embed (where hash navigation is not available).
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  doc.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    var target = id ? doc.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    if (/^theme-[1-5]$/.test(id)) {
      target.classList.add('is-in');
      setTheme(target, true);
    }
    target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    try { window.history.replaceState(null, '', '#' + id); } catch (err) { /* sandboxed frame */ }
  });

  /* ---------- Registration ---------- */
  var themeNames = {
    1: 'Algorithmic Governance & Management Across Borders',
    2: 'Occupational Health, Safety & Environmental Sustainability',
    3: 'The Ethics of a Tap: Convenience at What Cost?',
    4: 'Affective Labour, Subjectivity and the Self',
    5: 'Postcolonialism, Empire & Digital Labour Geography'
  };

  function embedUrl(url) {
    if (/docs\.google\.com\/forms/.test(url) && !/embedded=true/.test(url)) {
      return url + (url.indexOf('?') === -1 ? '?' : '&') + 'embedded=true';
    }
    return url;
  }

  var perTheme = cfg.themeFormUrls || {};
  var hasPerTheme = Object.keys(perTheme).some(function (k) { return perTheme[k]; });
  var registrationOpen = Boolean(cfg.formUrl) || hasPerTheme;

  $$('[data-registration-status]').forEach(function (pill) {
    pill.textContent = registrationOpen
      ? (cfg.openLabel || 'Registrations are open')
      : (cfg.closedLabel || pill.textContent);
  });

  if (registrationOpen) {
    var panel = $('.reg-panel');
    var frame = $('[data-reg-frame]');
    var link = $('[data-reg-link]');
    var hint = $('[data-reg-hint]');
    var picker = null;

    panel.classList.add('reg-panel--open');
    $('.registration__grid').classList.add('is-open');
    $('[data-reg-closed]').hidden = true;
    $('[data-reg-open]').hidden = false;

    var show = function (themeId) {
      var url = (themeId && perTheme[themeId]) || cfg.formUrl || '';
      if (!url) {
        frame.innerHTML = '';
        hint.textContent = 'Registration for this theme is not open yet.';
        link.parentNode.hidden = true;
        return;
      }
      hint.textContent = themeId && perTheme[themeId]
        ? 'You are registering for Theme 0' + themeId + ': ' + themeNames[themeId] + '.'
        : 'Choose your theme in the form. Each theme takes a maximum of 50 students.';
      link.parentNode.hidden = false;
      link.href = url;
      var iframe = doc.createElement('iframe');
      iframe.src = embedUrl(url);
      iframe.title = 'COIL registration form';
      iframe.loading = 'lazy';
      frame.innerHTML = '';
      frame.appendChild(iframe);
      if (picker && themeId) picker.value = String(themeId);
    };

    if (hasPerTheme) {
      picker = doc.createElement('select');
      picker.className = 'reg-panel__picker';
      picker.setAttribute('aria-label', 'Theme to register for');
      Object.keys(themeNames).forEach(function (id) {
        var opt = doc.createElement('option');
        opt.value = id;
        opt.textContent = '0' + id + ' — ' + themeNames[id];
        picker.appendChild(opt);
      });
      picker.addEventListener('change', function () { show(Number(picker.value)); });
      frame.parentNode.insertBefore(picker, frame);
      show(Number(Object.keys(perTheme).filter(function (k) { return perTheme[k]; })[0]) || 1);
    } else {
      show(null);
    }

    $$('[data-register]').forEach(function (a) {
      a.textContent = 'Register for this theme';
      a.addEventListener('click', function () {
        if (hasPerTheme) show(Number(a.getAttribute('data-register')));
      });
    });
  }

  /* ---------- Footer ---------- */
  var year = $('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  if (cfg.contactEmail) {
    var contact = $('[data-contact]');
    var contactLink = $('[data-contact-link]');
    contactLink.href = 'mailto:' + cfg.contactEmail;
    contactLink.textContent = cfg.contactEmail;
    contact.hidden = false;
  }
})();
