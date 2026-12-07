/*
 * Cookie consent + analytics loader.
 *
 * No analytics, advertising or session-recording script is requested until the
 * visitor accepts. Essential checkout/form scripts stay outside this file.
 */
(() => {
  const STORAGE_KEY = 'cp-consent';
  const GRANTED = 'granted';
  const DENIED = 'denied';

  let choice = null;
  try {
    choice = localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    choice = null;
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  // Google Consent Mode: deny everything sensitive until the visitor opts in.
  window.gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted'
  });

  function loadScript(src, options) {
    const config = options || {};
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      if (config.type) script.type = config.type;
      if (config.crossOrigin) script.crossOrigin = config.crossOrigin;
      if (config.id) script.id = config.id;
      script.addEventListener('load', () => resolve(script));
      script.addEventListener('error', () => reject(new Error('Failed to load ' + src)));
      document.head.appendChild(script);
    });
  }

  function schedule(task) {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(task, { timeout: 2000 });
    } else {
      window.setTimeout(task, 1);
    }
  }

  let analyticsLoaded = false;

  function loadAnalytics() {
    if (analyticsLoaded) return;
    analyticsLoaded = true;

    window.gtag('consent', 'update', {
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      analytics_storage: 'granted'
    });

    // Google Tag Manager
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    loadScript('https://www.googletagmanager.com/gtm.js?id=GTM-M7RG9GK3').catch(() => {});

    // Meta / Facebook pixel
    (function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.agent = 'plwebflow';
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', '2471552419682297');
    window.fbq('track', 'PageView');

    // ChartPrime attribution + LeadDyno / Refersion affiliates
    loadScript('https://t.chartprime.com/v1/lst/universal-script?ph=c11f72b0aeeb47211c0e3c318aca81c9cf95cfef32f9be959c7bda83ae257ab5&tag=!clicked&ref_url=' + encodeURI(document.URL)).catch(() => {});
    loadScript('https://static.leaddyno.com/js').catch(() => {});
    loadScript('https://chartprime.refersion.com/tracker/v3/pub_7f5f5233cae3f2579fad.js')
      .then(() => {
        if (typeof window._refersion === 'function') {
          window._refersion(function () {
            window._rfsn._setSource('CHARGEBEE');
          });
        }
      })
      .catch(() => {});

    // Hotjar
    (function (h, o, t, j, a, r) {
      h.hj = h.hj || function () { (h.hj.q = h.hj.q || []).push(arguments); };
      h._hjSettings = { hjid: 3017820, hjsv: 6 };
      a = o.getElementsByTagName('head')[0];
      r = o.createElement('script');
      r.async = 1;
      r.src = t + h._hjSettings.hjid + j + h._hjSettings.hjsv;
      a.appendChild(r);
    })(window, document, 'https://static.hotjar.com/c/hotjar-', '.js?sv=');

    // HubSpot tracking script (forms load independently)
    loadScript('https://js.hs-scripts.com/21653408.js', { id: 'hs-script-loader' }).catch(() => {});

    // Reddit pixel
    (function (w, d) {
      if (!w.rdt) {
        var p = w.rdt = function () {
          p.sendEvent ? p.sendEvent.apply(p, arguments) : p.callQueue.push(arguments);
        };
        p.callQueue = [];
        var t = d.createElement('script');
        t.src = 'https://www.redditstatic.com/ads/pixel.js';
        t.async = true;
        var s = d.getElementsByTagName('script')[0];
        s.parentNode.insertBefore(t, s);
      }
    })(window, document);
    window.rdt('init', 't2_ikfcarzw', {
      optOut: false,
      useDecimalCurrencyValues: true,
      aaid: '<AAID-HERE>',
      email: '<EMAIL-HERE>',
      externalId: '<EXTERNAL-ID-HERE>',
      idfa: '<IDFA-HERE>'
    });
    window.rdt('track', 'PageVisit');

    // Google Ads
    loadScript('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9826276595135214', { crossOrigin: 'anonymous' }).catch(() => {});

    // Twitter / X conversion tracking
    (function (e, t, n, s, u, a) {
      e.twq || (s = e.twq = function () {
        s.exe ? s.exe.apply(s, arguments) : s.queue.push(arguments);
      }, s.version = '1.1', s.queue = [], u = t.createElement(n), u.async = !0, u.src = 'https://static.ads-twitter.com/uwt.js',
        a = t.getElementsByTagName(n)[0], a.parentNode.insertBefore(u, a));
    })(window, document, 'script');
    window.twq('config', 'omiau');

    // Store the Facebook click id as a first-party attribution cookie.
    const fbclid = new URLSearchParams(window.location.search).get('fbclid');
    if (fbclid) {
      const fbc = 'fb.1.' + Math.floor(Date.now() / 1000) + '.' + fbclid;
      document.cookie = '_fbc=' + fbc + '; path=/; domain=chartprime.com; max-age=' + (60 * 60 * 24 * 90);
    }
  }

  function renderBanner() {
    if (document.getElementById('cp-consent-banner')) return;
    const banner = document.createElement('div');
    banner.id = 'cp-consent-banner';
    banner.className = 'cp-consent';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-modal', 'false');
    banner.setAttribute('aria-labelledby', 'cp-consent-title');
    banner.setAttribute('aria-describedby', 'cp-consent-desc');
    banner.innerHTML = [
      '<div class="cp-consent__inner">',
      '<p id="cp-consent-title" class="cp-consent__title">Cookies &amp; privacy</p>',
      '<p id="cp-consent-desc" class="cp-consent__copy">We use analytics and advertising cookies to understand how the site is used and to measure our campaigns. You can accept all cookies or continue with essential cookies only. <a href="privacypolicy.html">Privacy policy</a>.</p>',
      '<div class="cp-consent__actions">',
      '<button type="button" class="cp-consent__btn cp-consent__btn--primary" data-cp-consent="granted">Accept all</button>',
      '<button type="button" class="cp-consent__btn" data-cp-consent="denied">Essential only</button>',
      '</div>',
      '</div>'
    ].join('');
    document.body.appendChild(banner);
    banner.hidden = false;

    banner.addEventListener('click', event => {
      const button = event.target.closest('[data-cp-consent]');
      if (!button) return;
      setChoice(button.getAttribute('data-cp-consent'));
    });
  }

  function hideBanner() {
    const banner = document.getElementById('cp-consent-banner');
    if (banner) banner.hidden = true;
  }

  function setChoice(value) {
    choice = value;
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch (error) {
      // Storage can be unavailable in private modes; keep the session choice.
    }
    hideBanner();
    if (value === GRANTED) schedule(loadAnalytics);
  }

  function openPreferences() {
    renderBanner();
  }

  window.cpConsent = {
    get choice() { return choice; },
    accept() { setChoice(GRANTED); },
    decline() { setChoice(DENIED); },
    open: openPreferences
  };

  document.addEventListener('DOMContentLoaded', () => {
    if (choice !== GRANTED && choice !== DENIED) renderBanner();
    document.querySelectorAll('[data-cp-consent-open]').forEach(trigger => {
      trigger.addEventListener('click', event => {
        event.preventDefault();
        openPreferences();
      });
    });
  });

  if (choice === GRANTED) schedule(loadAnalytics);
})();
