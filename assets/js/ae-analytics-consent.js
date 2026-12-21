(function () {
  'use strict';

  var GA_ID = 'G-JDTCDRWJB4';
  var DISABLE_KEY = 'ga-disable-' + GA_ID;
  var STORAGE_KEY = 'ae_cookie_analytics';
  var YEAR_SECONDS = 365 * 24 * 60 * 60;
  var memory = null;
  var expiryTimer;
  var analyticsLoaded = false;
  window[DISABLE_KEY] = true;

  function readChoice() {
    var saved = memory;
    if (!saved) {
      try {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (raw === 'rejected') return { choice: 'rejected' };
        saved = JSON.parse(raw);
      } catch (error) {
        // No analytics if storage is disabled and no choice was made in this tab.
      }
    }
    return saved && saved.expires > Date.now() ? saved : null;
  }

  function deleteAnalyticsCookies() {
    var host = location.hostname;
    var domains = ['', host, host.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (entry) {
      var name = entry.split('=')[0].trim();
      if (!/^_ga(?:_[A-Za-z0-9_]+)?$/.test(name)) return;
      domains.forEach(function (domain) {
        document.cookie = name + '=; Max-Age=0; Path=/' + (domain ? '; Domain=' + domain : '');
      });
    });
  }

  function applyChoice() {
    clearTimeout(expiryTimer);
    var saved = readChoice();
    var allowed = saved && saved.choice === 'accepted';
    window[DISABLE_KEY] = !allowed;
    if (!allowed) {
      deleteAnalyticsCookies();
      return;
    }
    expiryTimer = setTimeout(applyChoice, Math.min(saved.expires - Date.now() + 1, 2147483647));
    if (analyticsLoaded) return;
    analyticsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: YEAR_SECONDS,
      cookie_update: false
    });
    var tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(tag);
  }

  function choose(choice) {
    memory = { choice: choice, expires: Date.now() + YEAR_SECONDS * 1000 };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(memory)); } catch (error) { /* session only */ }
    applyChoice();
  }

  function openSettings(invoker, modal) {
    var existing = document.getElementById('cookie-banner');
    if (existing && existing.tagName === 'DIALOG' && existing.open) return;
    if (existing) existing.remove();
    var panel = document.createElement(modal ? 'dialog' : 'section');
    panel.id = 'cookie-banner';
    panel.setAttribute('aria-labelledby', 'ae-cookie-title');
    panel.setAttribute('aria-describedby', 'ae-cookie-desc');
    panel.style.cssText = 'box-sizing:border-box;width:calc(100% - 32px);max-width:620px;border:1px solid #d6cbb7;border-radius:16px;background:#fffdf8;color:#182330;padding:20px;font:inherit;';
    panel.style.cssText += modal
      ? 'position:fixed;inset:auto 0 16px;margin:0 auto;max-height:calc(100vh - 32px);overflow:auto;box-shadow:0 10px 30px rgba(0,0,0,.2);'
      : 'position:relative;margin:16px auto;';
    panel.innerHTML =
      '<h2 id="ae-cookie-title" style="font:inherit;font-weight:700;margin:0 0 8px">Configurar cookies</h2>' +
      '<p id="ae-cookie-desc" style="margin:0 0 12px;font-size:14px;line-height:1.55">Solo cargamos Google Analytics si lo aceptas. Puedes usar toda la web sin analítica y cambiar tu elección en el pie de página.</p>' +
      '<p data-status style="margin:0 0 12px;font-size:14px" hidden></p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button id="reject-analytics" type="button">Rechazar analíticas</button>' +
      '<button id="accept-analytics" type="button">Aceptar analíticas</button>' +
      '</div><div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-top:12px">' +
      '<a href="/cookies/" style="text-decoration:underline;font-size:14px">Política de cookies</a>' +
      '<button type="button" data-close style="background:none;border:0;text-decoration:underline;cursor:pointer;color:inherit;font:inherit;font-size:14px">Cerrar sin cambiar</button></div>';
    var saved = readChoice();
    if (saved) {
      var status = panel.querySelector('[data-status]');
      status.textContent = saved.choice === 'accepted' ? 'Estado actual: analítica permitida.' : 'Estado actual: analítica desactivada.';
      status.hidden = false;
    }
    function dismiss() {
      if (modal) {
        panel.close();
      } else {
        panel.remove();
      }
    }

    panel.querySelectorAll('#reject-analytics,#accept-analytics').forEach(function (button) {
      button.style.cssText = 'background:#263947;color:#fff;border:1px solid #263947;border-radius:999px;padding:9px 14px;min-height:44px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;';
      button.addEventListener('click', function () {
        choose(button.id === 'accept-analytics' ? 'accepted' : 'rejected');
        dismiss();
      });
    });
    panel.querySelector('[data-close]').addEventListener('click', dismiss);
    if (modal) {
      panel.addEventListener('close', function () {
        panel.remove();
        if (invoker && !document.getElementById('cookie-banner')) invoker.focus();
      });
      document.body.appendChild(panel);
      panel.showModal();
    } else {
      // The first notice must not cover the page or make its navigation inert.
      var nav = document.querySelector('body > nav');
      if (nav) nav.after(panel);
      else document.body.prepend(panel);
    }
  }

  document.addEventListener('click', function (event) {
    var el = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!el) return;
    if (el.hasAttribute('data-ae-cookie-settings') && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      openSettings(el, true);
      return;
    }
    var saved = readChoice();
    if (!analyticsLoaded || !saved || saved.choice !== 'accepted') return;
    var destination = new URL(el.href, location.href);
    if (destination.protocol === 'https:' && destination.hostname === 'cal.eu' &&
        destination.pathname.indexOf('/alonso-espinosa/') === 0) {
      window.gtag('event', 'agendar_llamada', { tipo: 'click_salida_cal' });
    }
  });

  window.addEventListener('storage', function (event) {
    if (event.key === STORAGE_KEY || event.key === null) {
      memory = null;
      applyChoice();
    }
  });

  document.addEventListener('DOMContentLoaded', function () {
    // Migrate old rejections, but do not assume past acceptances cover the new flow.
    if (readChoice() && !readChoice().expires) choose('rejected');
    applyChoice();
    if (location.hash === '#configurar-cookies') openSettings(null, true);
    else if (!readChoice()) openSettings(null, false);
  });
})();
