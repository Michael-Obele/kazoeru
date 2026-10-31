/**
 * The tracker, served as text at GET /kazo.js?k=<site key>.
 * Kept as a string so the Worker has no bundling step for it.
 *
 * Behaviour:
 * - reads the site key from its own script URL
 * - sends one pageview on load (pathname + referrer only)
 * - exposes window.kazo.track(name, props) for named events
 * - uses sendBeacon where it exists so a closing tab does not lose the event
 */
export const TRACKER_SCRIPT = `(function () {
  var script = document.currentScript;
  if (!script) return;
  var site = new URL(script.src).searchParams.get('k');
  if (!site) return;
  var endpoint = new URL('/collect', script.src).toString();

  function send(body) {
    var payload = JSON.stringify(body);
    if (navigator.sendBeacon) {
      navigator.sendBeacon(endpoint, new Blob([payload], { type: 'application/json' }));
      return;
    }
    fetch(endpoint, {
      method: 'POST',
      body: payload,
      headers: { 'content-type': 'application/json' },
      keepalive: true,
      mode: 'cors'
    }).catch(function () {});
  }

  function track(name, props) {
    if (!name) return;
    send({ k: site, t: 'event', n: String(name).slice(0, 300), p: props || null });
  }

  window.kazo = { track: track };
  send({ k: site, t: 'pageview', n: location.pathname + location.search, r: document.referrer || '' });
})();`;
