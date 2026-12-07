// Nothing here may store or send anything until the visitor clicks Accept.
// The only exception is the cookie that remembers their choice.
(function () {
  'use strict';

  var ENDPOINT  = 'https://gtccctajvobfvhlonaot.supabase.co/functions/v1/track-event';
  var ARTIST_ID = 5;
  var PFX       = 'le_';
  var PIXEL_ID  = '748592908289811';

  function getConsent() {
    var m = document.cookie.match(new RegExp('(?:^|;\\s*)' + PFX + 'consent=([^;]*)'));
    return m ? m[1] : null;
  }

  function setConsent(val) {
    var exp = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toUTCString();
    document.cookie = PFX + 'consent=' + val + '; expires=' + exp + '; path=/; SameSite=Lax';
  }

  function loadMetaPixel() {
    !function(f,b,e,v,n,t,s)
    {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
    n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t,s)}(window, document,'script',
    'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', PIXEL_ID);
    window.fbq('track', 'PageView');
  }

  // Called once, and only with consent.
  function startTracking() {
    var sessionToken = sessionStorage.getItem(PFX + 'sess');
    if (!sessionToken) {
      sessionToken = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem(PFX + 'sess', sessionToken);
    }

    var isReturning = !!document.cookie.match(new RegExp('(?:^|;\\s*)' + PFX + 'ret=1'));
    if (!isReturning) {
      var retExp = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toUTCString();
      document.cookie = PFX + 'ret=1; expires=' + retExp + '; path=/; SameSite=Lax';
    }

    var urlParams    = new URLSearchParams(window.location.search);
    var sessionStart = Date.now();
    var pageSlug = window.location.pathname.replace(/^\//, '').replace(/\.html$/, '').replace(/\/$/, '') || 'index';

    function send(payload) {
      var body = Object.assign({
        artist_id:       ARTIST_ID,
        session_token:   sessionToken,
        page_slug:       pageSlug,
        referrer_url:    document.referrer ? document.referrer.slice(0, 500) : null,
        utm_source:      urlParams.get('utm_source'),
        utm_medium:      urlParams.get('utm_medium'),
        utm_campaign:    urlParams.get('utm_campaign'),
        utm_content:     urlParams.get('utm_content'),
        utm_term:        urlParams.get('utm_term'),
        screen_width_px: window.screen ? window.screen.width : null,
        language:        navigator.language || null,
        consent_given:   true,
        is_returning:    isReturning,
      }, payload);
      try {
        fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true }).catch(function () {});
      } catch (e) {}
    }

    function track(eventType, props) { send(Object.assign({ event_type: eventType }, props || {})); }
    window.LemonEyeTrack = track;

    loadMetaPixel();
    track('pageview');

    document.addEventListener('click', function (e) {
      var el = e.target;
      while (el && el !== document.body) {
        if (el.dataset && el.dataset.trackType) {
          track('click_' + el.dataset.trackType, {
            link_label:       el.dataset.trackLabel    || (el.textContent || '').trim().slice(0, 100),
            link_destination: el.dataset.trackDest     || el.href         || null,
            link_platform:    el.dataset.trackPlatform || null,
            link_category:    el.dataset.trackCategory || el.dataset.trackType || null,
          });
          return;
        }
        el = el.parentElement;
      }
    });

    function patchDuration() {
      send({ event_type: '_session_end', duration_seconds: Math.round((Date.now() - sessionStart) / 1000) });
    }
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') patchDuration(); });
    window.addEventListener('pagehide', patchDuration);

    var scrollFired = {};
    window.addEventListener('scroll', function () {
      var pct = Math.round(((window.scrollY + window.innerHeight) / (document.documentElement.scrollHeight || 1)) * 100);
      [25, 50, 75, 90].forEach(function (m) {
        if (!scrollFired[m] && pct >= m) { scrollFired[m] = true; track('scroll_milestone', { scroll_depth_pct: m }); }
      });
    }, { passive: true });

    [15, 30, 60, 120].forEach(function (s) {
      setTimeout(function () { if (document.visibilityState !== 'hidden') track('engagement', { time_on_page_seconds: s }); }, s * 1000);
    });
  }

  if (getConsent() === 'true') startTracking();

  if (getConsent() === null) {
    var banner = document.createElement('div');
    banner.id = PFX + 'consent-banner';
    banner.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:99999;background:rgba(10,10,10,0.97);border-top:1px solid rgba(255,255,255,0.15);padding:1rem 1.5rem;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;font-size:0.8rem;color:#f8f8f8;font-family:sans-serif';
    banner.innerHTML = '<span>With your OK, we use cookies and similar tech, including the Meta Pixel, to measure visits and our advertising. <a href="/privacy" style="color:#aaa;text-decoration:underline">Privacy policy</a></span><span style="display:flex;gap:0.6rem;flex-shrink:0"><button id="' + PFX + 'decline" style="padding:0.4rem 0.9rem;border:1px solid rgba(255,255,255,0.3);background:transparent;color:#f8f8f8;cursor:pointer;font-size:0.75rem;border-radius:3px">Essential only</button><button id="' + PFX + 'accept" style="padding:0.4rem 0.9rem;border:1px solid #fff;background:#fff;color:#000;cursor:pointer;font-size:0.75rem;border-radius:3px;font-weight:bold">Accept</button></span>';
    document.body.appendChild(banner);

    document.getElementById(PFX + 'accept').addEventListener('click', function () {
      setConsent('true'); banner.remove();
      startTracking();
      window.LemonEyeTrack('consent_granted');
      window.dispatchEvent(new Event('le:consent'));
    });
    document.getElementById(PFX + 'decline').addEventListener('click', function () { setConsent('false'); banner.remove(); });
  }
})();
