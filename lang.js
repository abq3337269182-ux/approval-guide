/* Bilingual ZH/JA Controller for Lark Approval Guides */
(function () {
  'use strict';
  var KEY = 'approvalGuideLang';
  var root = document.documentElement;

  function defaultBrowserLang() {
    try {
      var nav = (navigator.language || navigator.userLanguage || '').toLowerCase();
      if (nav === 'ja' || nav.indexOf('ja-') === 0) return 'ja';
    } catch (e) {}
    return 'zh';
  }

  function detectInitialLang() {
    // Clear legacy localStorage trap from earlier version so bare URLs never stay stuck in JA for ZH users
    try { localStorage.removeItem(KEY); } catch (e) {}
    try {
      var q = new URLSearchParams(location.search).get('lang');
      if (q === 'ja' || q === 'zh') return q;
      var saved = sessionStorage.getItem(KEY);
      if (saved === 'ja' || saved === 'zh') return saved;
    } catch (e) {}
    return defaultBrowserLang();
  }

  function applyLang(lang, isManual) {
    lang = lang === 'ja' ? 'ja' : 'zh';
    root.setAttribute('data-lang', lang);
    root.setAttribute('lang', lang === 'ja' ? 'ja' : 'zh-CN');
    root.setAttribute('translate', 'no');
    if (root.classList) root.classList.add('notranslate');
    if (document.body) {
      document.body.setAttribute('translate', 'no');
      if (document.body.classList) document.body.classList.add('notranslate');
    }
    if (isManual) {
      try { sessionStorage.setItem(KEY, lang); } catch (e) {}
    }

    // Update document title
    var t = root.getAttribute('data-title-' + lang);
    if (t) document.title = t;

    // Update toggle buttons
    var btns = document.querySelectorAll('[data-set-lang]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-set-lang') === lang ? 'true' : 'false');
    }

    // Update elements with data-ja / data-zh text swaps (including SVG <text>, <tspan>, <desc>, <title>)
    var swapText = document.querySelectorAll('[data-ja]');
    for (var j = 0; j < swapText.length; j++) {
      var el = swapText[j];
      if (!el.hasAttribute('data-zh')) {
        // Capture direct text nodes only if element has child tspans, otherwise textContent
        if (el.children && el.children.length > 0 && el.namespaceURI === 'http://www.w3.org/2000/svg') {
          var firstText = '';
          for (var c = 0; c < el.childNodes.length; c++) {
            if (el.childNodes[c].nodeType === 3) { firstText = el.childNodes[c].nodeValue; break; }
          }
          el.setAttribute('data-zh', firstText);
          el.setAttribute('data-first-text-only', '1');
        } else {
          el.setAttribute('data-zh', el.textContent);
        }
      }
      var val = el.getAttribute('data-' + lang);
      if (val !== null) {
        if (el.getAttribute('data-first-text-only') === '1') {
          for (var k = 0; k < el.childNodes.length; k++) {
            if (el.childNodes[k].nodeType === 3) { el.childNodes[k].nodeValue = val; break; }
          }
        } else {
          el.textContent = val;
        }
      }
      // Optional SVG font-size / x tuning per language
      if (el.hasAttribute('data-ja-size')) {
        if (!el.hasAttribute('data-zh-size')) el.setAttribute('data-zh-size', el.style.fontSize || '');
        el.style.fontSize = lang === 'ja' ? el.getAttribute('data-ja-size') : el.getAttribute('data-zh-size');
      }
      if (el.hasAttribute('data-ja-x')) {
        if (!el.hasAttribute('data-zh-x')) el.setAttribute('data-zh-x', el.getAttribute('x') || '');
        el.setAttribute('x', lang === 'ja' ? el.getAttribute('data-ja-x') : el.getAttribute('data-zh-x'));
      }
    }

    // Update aria-label & alt attributes
    var ariaEls = document.querySelectorAll('[data-aria-ja]');
    for (var a = 0; a < ariaEls.length; a++) {
      var ae = ariaEls[a];
      if (!ae.hasAttribute('data-aria-zh')) ae.setAttribute('data-aria-zh', ae.getAttribute('aria-label') || '');
      ae.setAttribute('aria-label', ae.getAttribute('data-aria-' + lang) || '');
    }
    var altEls = document.querySelectorAll('[data-alt-ja]');
    for (var b = 0; b < altEls.length; b++) {
      var be = altEls[b];
      if (!be.hasAttribute('data-alt-zh')) be.setAttribute('data-alt-zh', be.getAttribute('alt') || '');
      be.setAttribute('alt', be.getAttribute('data-alt-' + lang) || '');
    }

    // Update bilingual videos & posters
    var vids = document.querySelectorAll('video[data-src-ja]');
    for (var v = 0; v < vids.length; v++) {
      var vid = vids[v];
      var nextSrc = vid.getAttribute('data-src-' + lang);
      var nextPoster = vid.getAttribute('data-poster-' + lang);
      if (nextPoster && vid.getAttribute('poster') !== nextPoster) {
        vid.setAttribute('poster', nextPoster);
      }
      if (nextSrc && vid.getAttribute('src') !== nextSrc) {
        try { vid.pause(); } catch (e) {}
        vid.setAttribute('src', nextSrc);
        var sourceEl = vid.querySelector('source');
        if (sourceEl) sourceEl.setAttribute('src', nextSrc);
        var fbLink = vid.querySelector('a');
        if (fbLink) fbLink.setAttribute('href', nextSrc);
        try { vid.load(); } catch (e) {}
      }
    }

    // Propagate ?lang= on internal site links (works across GitHub Pages & file://)
    var defLang = defaultBrowserLang();
    var links = document.querySelectorAll('a[href]');
    for (var l = 0; l < links.length; l++) {
      var href = links[l].getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^https?:\/\//i.test(href) || /^mailto:/i.test(href) || /\.mp4($|\?)/i.test(href)) continue;
      if (!links[l].hasAttribute('data-base-href')) links[l].setAttribute('data-base-href', href);
      var base = links[l].getAttribute('data-base-href');
      var parts = base.split('#');
      var pathOnly = parts[0].replace(/([?&])lang=(zh|ja)(&|$)/, function (_, p1, _p2, p3) { return p3 ? p1 : ''; }).replace(/[?&]$/, '');
      var sep = pathOnly.indexOf('?') >= 0 ? '&' : '?';
      var nextHref = (lang !== defLang ? pathOnly + sep + 'lang=' + lang : pathOnly) + (parts[1] ? '#' + parts[1] : '');
      links[l].setAttribute('href', nextHref);
    }

    // Update dynamic guide-nav "正在查看 / 閲覧中" label if present
    var reading = document.querySelector('.reading');
    if (reading) reading.textContent = lang === 'ja' ? '閲覧中' : '正在查看';

    // Update mobile TOC active chapter label
    var curEl = document.querySelector('[data-guide-current]');
    var activeLink = document.querySelector('.side-toc a[aria-current="location"], .mobile-toc a[aria-current="location"]');
    if (curEl && activeLink) {
      var targetId = (activeLink.getAttribute('href') || '').replace(/^#/, '');
      var art = targetId ? document.getElementById(targetId) : null;
      var h2 = art && art.querySelector('h2');
      if (h2) {
        var ord = h2.querySelector('.ordinal');
        var activeSpan = h2.querySelector('.l-' + lang);
        if (ord && activeSpan) curEl.textContent = ord.textContent.trim() + ' ' + activeSpan.textContent.trim();
      }
    }

    if (isManual && window.history && history.replaceState) {
      try {
        var u = new URL(location.href);
        if (lang !== defLang) u.searchParams.set('lang', lang);
        else u.searchParams.delete('lang');
        history.replaceState(history.state, '', u.pathname + u.search + u.hash);
      } catch (e) {}
    }

    try {
      window.dispatchEvent(new CustomEvent('approval-guide:langchange', { detail: { lang: lang } }));
    } catch (e) {}
  }

  function bind() {
    var btns = document.querySelectorAll('[data-set-lang]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        applyLang(this.getAttribute('data-set-lang'), true);
      });
    }
    applyLang(detectInitialLang(), false);
  }

  // Apply data-lang immediately to avoid flash before DOMContentLoaded
  root.setAttribute('data-lang', detectInitialLang());

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }

  window.__approvalGuideSetLang = applyLang;
})();
