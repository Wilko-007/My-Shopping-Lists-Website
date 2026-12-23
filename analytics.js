/* Optional website analytics; load providers only after explicit consent. */
(function () {
  'use strict';
  var measurementId = 'G-M7FTCPVLHX';
  var key = 'msl_analytics_consent_v4'; // Ask again before measuring App Store clicks.
  var previousKeys = ['msl_analytics_consent_v3', 'msl_analytics_consent_v2', 'msl_analytics_consent_v1'];
  var sessionChoice = null;
  function getChoice() {
    if (sessionChoice) return sessionChoice;
    try {
      var choice = localStorage.getItem(key);
      if (choice === 'accepted' || choice === 'rejected') return choice;
      // Preserve an earlier refusal; previous acceptances need a fresh choice.
      for (var i = 0; i < previousKeys.length; i++) {
        if (localStorage.getItem(previousKeys[i]) === 'rejected') return 'rejected';
      }
    } catch (_) {}
    return null;
  }
  function saveChoice(value) {
    sessionChoice = value;
    try { localStorage.setItem(key, value); } catch (_) {}
  }
  // Metricool is optional and only runs after explicit analytics consent.
  // Retry temporary network/script failures, but never retry without consent.
  var metricoolAttempts = 0;
  var metricoolRetryTimer = null;
  var maxMetricoolAttempts = 3;
  function scheduleMetricoolRetry() {
    if (getChoice() !== 'accepted' || window.__mslMetricoolLoaded ||
        metricoolAttempts >= maxMetricoolAttempts || metricoolRetryTimer) return;
    var delay = Math.min(30000, 2000 * Math.pow(2, metricoolAttempts - 1));
    metricoolRetryTimer = setTimeout(function () {
      metricoolRetryTimer = null;
      enableMetricool();
    }, delay);
  }
  function enableMetricool() {
    if (getChoice() !== 'accepted' || window.__mslMetricoolLoaded ||
        window.__mslMetricoolLoading || metricoolAttempts >= maxMetricoolAttempts) return;
    window.__mslMetricoolLoading = true;
    metricoolAttempts++;
    function fail(message, error) {
      window.__mslMetricoolLoading = false;
      console.warn(message, error || '');
      scheduleMetricoolRetry();
    }
    function startTracking() {
      if (getChoice() !== 'accepted') {
        window.__mslMetricoolLoading = false;
        return;
      }
      if (window.beTracker && typeof window.beTracker.t === 'function') {
        try {
          window.beTracker.t({ hash: '5b314e2c47695d33e79e4903c0640631' });
          window.__mslMetricoolLoaded = true;
          window.__mslMetricoolLoading = false;
        } catch (error) {
          fail('Metricool tracker initialization failed.', error);
        }
      } else {
        fail('Metricool tracker unavailable after script load.');
      }
    }
    if (window.beTracker && typeof window.beTracker.t === 'function') {
      startTracking();
      return;
    }
    var script = document.createElement('script');
    script.type = 'text/javascript';
    script.async = true;
    script.src = 'https://tracker.metricool.com/resources/be.js';
    script.onload = startTracking;
    script.onerror = function () {
      script.remove();
      fail('Metricool tracker could not load.');
    };
    document.head.appendChild(script);
  }
  function enableCloudflare() {
    if (getChoice() !== 'accepted' || document.getElementById('msl-cloudflare-beacon')) return;
    var script = document.createElement('script');
    script.id = 'msl-cloudflare-beacon';
    script.type = 'module';
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    script.setAttribute('data-cf-beacon', JSON.stringify({ token: '6fdd2af92918427dba5b30b603f78f5d' }));
    script.onerror = function () { script.remove(); };
    document.head.appendChild(script);
  }
  function enableAnalytics() {
    if (getChoice() !== 'accepted') return;
    enableCloudflare();
    enableMetricool();
    if (window.__mslAnalyticsLoaded) return;
    window.__mslAnalyticsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', measurementId, { send_page_view: true });
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
    document.head.appendChild(script);
  }
  function setChoice(value) {
    saveChoice(value);
    if (value === 'accepted') enableAnalytics();
    if (value === 'rejected' && metricoolRetryTimer) {
      clearTimeout(metricoolRetryTimer);
      metricoolRetryTimer = null;
    }
    if (value === 'rejected' && window.__mslAnalyticsLoaded) {
      window.location.reload(); // stop tracking already loaded during this page visit
      return;
    }
    var banner = document.getElementById('analytics-consent');
    if (banner) banner.remove();
  }
  function showChoice() {
    if (document.getElementById('analytics-consent')) return;
    var banner = document.createElement('aside');
    banner.id = 'analytics-consent';
    banner.setAttribute('aria-label', 'Analytics preferences');
    banner.innerHTML = '<div><strong>Help us improve My Shopping Lists</strong><p>May we use optional Google Analytics, Metricool and Cloudflare Web Analytics to understand website visits, pages viewed and clicks on Google Play and App Store download links? You can say no and still use the site. <a href="/privacy">Privacy Policy</a></p></div><div class="analytics-buttons"><button type="button" id="analytics-decline">No thanks</button><button type="button" id="analytics-accept">Allow analytics</button></div>';
    document.body.appendChild(banner);
    document.getElementById('analytics-decline').addEventListener('click', function () { setChoice('rejected'); });
    document.getElementById('analytics-accept').addEventListener('click', function () { setChoice('accepted'); });
  }
  function init() {
    var choice = getChoice();
    if (choice === 'accepted') enableAnalytics();
    else if (!choice) showChoice();
    var privacyButton = document.getElementById('analytics-preferences');
    if (privacyButton) privacyButton.addEventListener('click', function () { showChoice(); });
    document.querySelectorAll('a[href]').forEach(function (link) {
      var url;
      try { url = new URL(link.href); } catch (_) { return; }
      // Count download links, not App Store review links or unrelated external URLs.
      var event = url.hostname === 'play.google.com' && url.pathname === '/store/apps/details' && url.searchParams.get('id') === 'com.wilko.myshoppinglists'
        ? 'play_store_click'
        : url.hostname === 'apps.apple.com' && /\/app\/(?:[^/]+\/)?id6838605319\/?$/.test(url.pathname) && url.searchParams.get('action') !== 'write-review'
          ? 'app_store_click' : null;
      if (!event) return;
      link.addEventListener('click', function () {
        if (getChoice() === 'accepted' && typeof window.gtag === 'function') {
          // Do not send the full query string, fragment, invites, or other values.
          var destination = event === 'play_store_click' ? url.origin + url.pathname + '?id=com.wilko.myshoppinglists' : url.origin + url.pathname;
          window.gtag('event', event, { link_url: destination, transport_type: 'beacon' });
        }
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
