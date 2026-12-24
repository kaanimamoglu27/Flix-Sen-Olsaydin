/* Flix rating prompt: the official system prompt only (Apple StoreKit / Google Play In-App Review) through the plugin
   @capacitor-community/in-app-review. The same file is used in every Flix game.
   The game calls, at the end of a finished round (won or lost, never based on the result):
     FlixReview.roundFinished()          counts the round
     FlixReview.maybeAsk(stillPaused)    asks after a short pause if every rule below is met; stillPaused() must still be true
                                         then (the result screen or menu is still showing)
   Rules (store guidelines): no reward, no own stars, no question before it, never from a button that promises it.
     - at least MIN_ROUNDS finished rounds, on at least MIN_DAYS different days, not in the first session
     - once per app version, at least GAP_DAYS between two requests, at most 3 in 365 days
     - not soon after an ad or a purchase; the break that asks shows no ad
   The stores decide whether the prompt really appears and never tell the app what the player did.
   On the web, without the plugin or on any error it does nothing. State: localStorage 'flix_review_v1'. Never throws. */
(function () {
  const MIN_ROUNDS = 5, MIN_DAYS = 2, GAP_DAYS = 120, MAX_PER_YEAR = 3, RETRY_DAYS = 3;
  const DELAY = 2000, AFTER_AD = 60e3, AFTER_BUY = 300e3, DAY = 864e5, KEY = 'flix_review_v1';
  const Cap = window.Capacitor;
  let native = false;
  try { native = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform()); } catch (e) {}
  if (!native) { window.FlixReview = {roundFinished() {}, maybeAsk() { return false; }}; return; }

  const tag = document.currentScript, VERSION = (tag && tag.dataset && tag.dataset.version) || '';   // written by the app build
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || {}; } catch (e) { return {}; } };
  // rounds, days (different days with a finished round), day (the last of them), sessions, asks (times), ver (asked in), wait (retry after)
  const S = Object.assign({rounds: 0, days: 0, day: '', sessions: 0, asks: [], ver: '', wait: 0}, read(KEY));
  if (!Array.isArray(S.asks)) S.asks = [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  // versions before this file asked from ads.js: that request counts too
  const old = +read('flix_growth_v1').askAt || 0;
  if (old && !S.asks.length) S.asks.push(old);
  S.sessions++; save();

  let timer = 0, armedAt = 0, askedAt = 0, adBusy = 0, adAt = 0, buyBusy = 0, buyAt = 0;
  const plugin = () => Cap.Plugins && Cap.Plugins.InAppReview;

  function due(now) {
    if (!plugin() || S.sessions < 2 || S.rounds < MIN_ROUNDS || S.days < MIN_DAYS || now < S.wait) return false;
    if (VERSION && S.ver === VERSION) return false;
    if (S.asks.length && now - Math.max.apply(null, S.asks) < GAP_DAYS * DAY) return false;
    if (S.asks.filter((t) => now - t < 365 * DAY).length >= MAX_PER_YEAR) return false;
    return !adBusy && !buyBusy && !(adAt && now - adAt < AFTER_AD) && !(buyAt && now - buyAt < AFTER_BUY);
  }
  function cancel() { clearTimeout(timer); timer = 0; }

  function roundFinished() {
    try {
      S.rounds++;
      const today = new Date(Date.now()).toDateString();
      if (S.day !== today) { S.day = today; S.days++; }
      save();
    } catch (e) {}
  }

  function maybeAsk(stillPaused) {
    try {
      cancel();
      if (!due(Date.now())) return false;
      armedAt = Date.now();
      timer = setTimeout(() => {
        timer = 0;
        try {
          if (document.visibilityState !== 'visible' || !due(Date.now()) || (stillPaused && !stillPaused())) return;
          ask();
        } catch (e) { console.warn('review', e && e.message); }
      }, DELAY);
      return true;
    } catch (e) { return false; }
  }

  function ask() {
    const now = Date.now(), ver = S.ver;
    askedAt = now; S.asks.push(now); S.asks = S.asks.slice(-MAX_PER_YEAR); S.ver = VERSION; save();   // saved first: never asks twice, even after a crash
    const failed = (e) => {   // e.g. no Play Store on the device: nothing was shown, so try again in a few days
      console.warn('review', e && e.message);
      S.asks = S.asks.filter((t) => t !== now); S.ver = ver; S.wait = now + RETRY_DAYS * DAY; save();
    };
    try { Promise.resolve(plugin().requestReview()).catch(failed); } catch (e) { failed(e); }
  }

  // Ads and purchases: remember when they ran, so the prompt never follows one
  const FA = window.FlixAds, FN = window.FlixNative;
  if (FA) {
    const inter = FA.showInterstitial, rew = FA.showRewarded;
    const watch = (p) => { const t = Date.now(); adBusy++; const end = (r) => { adBusy--; if (r === true || r === 'rewarded' || r === 'closed' || Date.now() - t > 500) adAt = Date.now(); return r; };
      return Promise.resolve(p).then(end, (e) => { end(); throw e; }); };
    if (inter) FA.showInterstitial = function () {
      const now = Date.now();
      // the prompt was just shown, or this very moment (same result screen, no tap in between) is about to ask: no ad on this break
      if ((askedAt && now - askedAt < AFTER_AD) || (timer && now - armedAt < 300)) return Promise.resolve(false);
      cancel(); return watch(inter.apply(FA, arguments));
    };
    if (rew) FA.showRewarded = function () { cancel(); return watch(rew.apply(FA, arguments)); };
  }
  if (FN && FN.buy) {
    const buy = FN.buy;
    FN.buy = function () {
      cancel(); buyBusy++; const end = () => { buyBusy--; buyAt = Date.now(); };
      return Promise.resolve(buy.apply(FN, arguments)).then((r) => { end(); return r; }, (e) => { end(); throw e; });
    };
  }

  window.FlixReview = {roundFinished, maybeAsk};
})();
