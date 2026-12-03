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
  // One Google Form per theme. Links and closing dates live in js/config.js.
  var themeNames = {
    1: 'Algorithmic Governance & Management Across Borders',
    2: 'Occupational Health, Safety & Environmental Sustainability',
    3: 'The Ethics of a Tap: Convenience at What Cost?',
    4: 'Affective Labour, Subjectivity and the Self',
    5: 'Postcolonialism, Empire & Digital Labour Geography'
  };
  var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  var themeCfg = cfg.themes || {};
  var now = Date.now();

  var themesState = Object.keys(themeNames).map(function (id) {
    var c = themeCfg[id] || {};
    var parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(c.closes || '');
    // A theme closes at the end of its closing day, India time.
    var end = parts ? Date.parse(c.closes + 'T23:59:59+05:30') : NaN;
    return {
      id: id,
      name: themeNames[id],
      url: c.formUrl || '',
      dateText: parts ? Number(parts[3]) + ' ' + months[Number(parts[2]) - 1] + ' ' + parts[1] : '',
      closed: !isNaN(end) && now > end
    };
  });

  var anyOpen = themesState.some(function (t) { return t.url && !t.closed; });
  var anyForm = themesState.some(function (t) { return t.url; });

  $$('[data-registration-status]').forEach(function (pill) {
    pill.textContent = anyOpen
      ? (cfg.openLabel || 'Registrations are open')
      : (anyForm ? 'Registrations are closed' : (cfg.closedLabel || pill.textContent));
  });

  themesState.forEach(function (t) {
    // Dates on the page follow js/config.js.
    if (t.dateText) {
      var line = $('[data-deadline="' + t.id + '"] strong');
      if (line) line.textContent = t.dateText;
      var dd = $('[data-deadline-date="' + t.id + '"]');
      if (dd) dd.textContent = t.dateText;
      var cell = $('[data-deadline-row="' + t.id + '"] td');
      if (cell) cell.textContent = t.dateText;
    }
    if (t.closed) {
      var bar = $('[data-deadline="' + t.id + '"]');
      if (bar) bar.innerHTML = 'Registration closed on <strong>' + t.dateText + '</strong>';
      var row = $('[data-deadline-row="' + t.id + '"]');
      if (row) {
        row.classList.add('is-closed');
        $('td', row).innerHTML = t.dateText + ' <span class="closed-tag">Closed</span>';
      }
    }

    // The button inside each theme's details.
    $$('[data-register="' + t.id + '"]').forEach(function (a) {
      if (t.closed) {
        a.textContent = 'Registration closed';
        a.removeAttribute('href');
        a.setAttribute('aria-disabled', 'true');
        a.classList.add('is-disabled');
      } else if (t.url) {
        a.textContent = 'Register for this theme';
        a.href = t.url;
        a.target = '_blank';
        a.rel = 'noopener';
      } else {
        a.textContent = 'Registration details';
      }
    });
  });

  // The Register window: every theme with its date, and "Closed" once the date has passed.
  var dialog = $('#register-dialog');
  var list = $('[data-reg-list]');
  var openBtn = $('[data-open-register]');

  if (dialog && list && anyForm) {
    themesState.forEach(function (t) {
      var li = doc.createElement('li');
      if (t.closed || !t.url) li.className = 'is-closed';

      var num = doc.createElement('span');
      num.className = 'reg-list__num';
      num.textContent = '0' + t.id;

      var title = doc.createElement('strong');
      title.className = 'reg-list__title';
      title.textContent = t.name;

      var date = doc.createElement('span');
      date.className = 'reg-list__date';
      date.textContent = t.closed ? 'Closed on ' + t.dateText : 'Register by ' + t.dateText;

      var action;
      if (t.url && !t.closed) {
        action = doc.createElement('a');
        action.className = 'btn btn--navy';
        action.href = t.url;
        action.target = '_blank';
        action.rel = 'noopener';
        action.textContent = 'Register';
        action.setAttribute('aria-label', 'Register for Theme 0' + t.id + ': ' + t.name);
      } else {
        action = doc.createElement('span');
        action.className = 'closed-tag';
        action.textContent = t.closed ? 'Closed' : 'Opening soon';
      }

      li.appendChild(num);
      li.appendChild(title);
      li.appendChild(date);
      li.appendChild(action);
      list.appendChild(li);
    });

    var title3 = $('[data-reg-title]');
    if (title3) title3.textContent = anyOpen ? 'Register your team' : 'Registration is closed';

    var openDialog = function () {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    };
    var closeDialog = function () {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    };
    if (openBtn) {
      openBtn.hidden = false;
      openBtn.addEventListener('click', openDialog);
    }
    $$('[data-close-register]').forEach(function (b) { b.addEventListener('click', closeDialog); });
    // A click on the dimmed area outside the window closes it.
    dialog.addEventListener('click', function (e) { if (e.target === dialog) closeDialog(); });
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
