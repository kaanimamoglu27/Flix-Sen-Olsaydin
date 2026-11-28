/* Flix Director ad service (Capacitor 8 + @capacitor-community/admob). Ids and switches: ads-config.js.
   Defines window.FlixAds only inside the iOS / Android app; in a browser or on GitHub Pages it does nothing
   (the game then uses its own FLIX toy ad), so no AdMob call can ever fail there.
   The game calls:
     FlixAds.showRewarded()     -> 'rewarded' | 'closed' | 'unavailable'  ('rewarded' only after AdMob's reward callback)
     FlixAds.showInterstitial() -> true when an ad was shown and closed; false right away when none is ready
     FlixAds.rewardedReady()    -> true when a rewarded ad is loaded
     FlixAds.setAdsRemoved(on)  -> "No Ads" bought / restored: interstitial and banner stop for good
     FlixAds.setScreen(name)    -> 'menu' | 'game' | 'over': the banner (if enabled) only shows on the menu
     FlixAds.privacyOptionsRequired() -> true when Google's consent message applies (EEA / UK / CH): Settings then shows "Gizlilik Seçenekleri"
     FlixAds.showPrivacyOptions() -> reopens Google's consent form so the player can change or withdraw consent
   A 'flixprivacy' event fires on window once the consent status is known (flix-privacy.js adds the Settings button).
   Every call resolves and never throws; a full-screen ad resolves only after it is closed. */
(function () {
  const Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;
  const A = Cap.Plugins && Cap.Plugins.AdMob;
  if (!A) { console.warn('AdMob plugin missing'); return; }
  const CFG = window.FLIX_ADS_CONFIG || {};
  const ios = Cap.getPlatform() === 'ios';

  // Google's public test ad units (https://developers.google.com/admob/ios/test-ads)
  const TEST = ios
    ? {REWARDED: 'ca-app-pub-3940256099942544/1712485313', INTERSTITIAL: 'ca-app-pub-3940256099942544/4411468910', BANNER: 'ca-app-pub-3940256099942544/2435281174'}
    : {REWARDED: 'ca-app-pub-3940256099942544/5224354917', INTERSTITIAL: 'ca-app-pub-3940256099942544/1033173712', BANNER: 'ca-app-pub-3940256099942544/9214589741'};
  const UNIT = /^ca-app-pub-\d{16}\/\d{10}$/;
  function unit(kind) {
    const real = ((CFG.ids || {})[(ios ? 'IOS_' : 'ANDROID_') + kind] || '').trim();
    const test = CFG.forceTestAds === true || !UNIT.test(real);
    return {adId: test ? TEST[kind] : real, isTesting: test};
  }
  const units = {rewarded: unit('REWARDED'), inter: unit('INTERSTITIAL'), banner: unit('BANNER')};

  const EXPIRE_MS = 50 * 60 * 1000;      // AdMob full-screen ads expire after an hour; reload a bit before
  const RETRY_MS = [5000, 15000, 30000, 60000, 120000, 300000];  // backoff after a failed load
  const SHOW_GUARD_MS = 5 * 60 * 1000;   // a dismiss event that never comes must not freeze the game
  const fmt = {
    rewarded: {prepare: 'prepareRewardVideoAd', show: 'showRewardVideoAd', ev: {dismissed: 'onRewardedVideoAdDismissed', failed: 'onRewardedVideoAdFailedToShow', reward: 'onRewardedVideoAdReward'}},
    inter: {prepare: 'prepareInterstitial', show: 'showInterstitial', ev: {dismissed: 'interstitialAdDismissed', failed: 'interstitialAdFailedToShow'}}
  };
  for (const k in fmt) Object.assign(fmt[k], {state: 'idle', loadedAt: 0, p: null, fails: 0, timer: 0});

  let started = false, canRequest = true, removed = false, showing = false, screen = 'menu', bannerOn = false, bannerMade = false;
  let privacyRequired = false;
  const startedP = init();

  // Google UMP consent: whether ads may be requested and whether the privacy options entry point must be shown
  function consentInfo(c) {
    if (!c) return;
    canRequest = c.canRequestAds !== false;
    privacyRequired = c.privacyOptionsRequirementStatus === 'REQUIRED';
  }
  function announcePrivacy() { try { window.dispatchEvent(new Event('flixprivacy')); } catch (e) {} }

  // Reopens Google's consent form (EEA / UK / CH). Resolves after it is closed; ads start or stop to match the new choice.
  async function showPrivacyOptions() {
    const could = canRequest;
    try { await A.showPrivacyOptionsForm(); } catch (e) { console.warn('privacy options', e && e.message); }
    try { consentInfo(await A.requestConsentInfo()); } catch (e) {}
    announcePrivacy();
    if (started && canRequest && !could) { load('rewarded'); if (CFG.interstitial !== false) load('inter'); syncBanner(); }
    if (!canRequest) hideBanner();
    return true;
  }

  // iOS silently ignores the tracking request while the app is still launching (not yet "active"): no question
  // appears and the status stays notDetermined. ads.js runs during launch, so wait until the page has loaded,
  // is on screen, and a moment has passed. (Apple rejected FLIX Kick Up 1.5 (13) for this, Guideline 2.1.)
  function whenActive() {
    return new Promise((resolve) => {
      const go = () => {
        if (document.readyState !== 'complete') { window.addEventListener('load', go, {once: true}); return; }
        if (document.visibilityState !== 'visible') { document.addEventListener('visibilitychange', go, {once: true}); return; }
        setTimeout(resolve, 1000);
      };
      go();
    });
  }
  function trackingStatus() { return A.trackingAuthorizationStatus().then((t) => t && t.status, () => null); }
  function pause(ms) { return new Promise((r) => setTimeout(r, ms)); }
  // Apple's "Allow tracking?" question. Asked after Google's consent message and BEFORE AdMob starts, so no ad SDK collects anything first.
  async function askTracking() {
    for (let tries = 0; tries < 4; tries++) {
      if ((await trackingStatus()) !== 'notDetermined') return;   // answered before, or tracking turned off in Settings
      await whenActive();
      try { await A.requestTrackingAuthorization(); } catch (e) { return; }
      if ((await trackingStatus()) !== 'notDetermined') return;   // the user answered
      await pause(1500);                                          // the question did not show: try again a little later
    }
  }

  async function init() {
    // Order matters (Apple rejected FLIX Jump 1.3.5 under Guideline 5.1.1(iv), 17 Nov 2026): Google's consent message
    // (EU / UK / CH only) comes FIRST, then Apple's "Allow tracking?" question, then AdMob starts. Asking Google's
    // tracking question after the player already chose "Ask App Not to Track" read as asking twice.
    try {
      let c = await A.requestConsentInfo();
      if (c && c.isConsentFormAvailable && c.status === 'REQUIRED') { if (ios) await whenActive(); c = await A.showConsentForm(); }
      consentInfo(c);
    } catch (e) {}
    if (ios && CFG.requestTracking) await askTracking();
    announcePrivacy();
    try {
      await A.initialize({initializeForTesting: units.rewarded.isTesting || units.inter.isTesting || (CFG.testDevices || []).length > 0, testingDevices: CFG.testDevices || []});
    } catch (e) { console.warn('admob init', e); return; }
    started = true;
    if (!canRequest) return;
    load('rewarded'); if (CFG.interstitial !== false) load('inter'); syncBanner();
  }

  function load(kind) {
    const f = fmt[kind];
    if (!started || !canRequest || showing) return Promise.resolve(false);
    if (kind === 'inter' && (removed || CFG.interstitial === false)) return Promise.resolve(false);
    if (f.state === 'ready' && Date.now() - f.loadedAt > EXPIRE_MS) f.state = 'idle';
    if (f.state !== 'idle') return f.p;
    clearTimeout(f.timer); f.state = 'loading';
    const u = units[kind === 'inter' ? 'inter' : 'rewarded'];
    f.p = A[f.prepare]({adId: u.adId, isTesting: u.isTesting}).then(() => {
      f.state = 'ready'; f.loadedAt = Date.now(); f.fails = 0; return true;
    }, (e) => {
      f.state = 'idle';
      const wait = RETRY_MS[Math.min(f.fails++, RETRY_MS.length - 1)];
      f.timer = setTimeout(() => load(kind), wait);
      console.warn('ad load failed (' + kind + '), retry in ' + wait / 1000 + 's', e && e.message);
      return false;
    });
    return f.p;
  }

  // Presents a loaded ad and resolves after it is closed: {shown, rewarded}
  function present(kind) {
    const f = fmt[kind];
    return new Promise((resolve) => {
      let done = false, rewarded = false, guard = 0; const hs = [];
      const finish = (shown) => {
        if (done) return; done = true; clearTimeout(guard);
        for (const h of hs) { try { h.remove(); } catch (e) {} }
        showing = false; f.state = 'idle'; syncBanner();
        resolve({shown, rewarded});
        load(kind);
      };
      // Capacitor's iOS bridge returns the listener handle directly (not a promise): calling .then on it threw, so no loaded ad was ever shown
      const listen = (ev, fn) => Promise.resolve(A.addListener(ev, fn)).then((h) => { if (done) { try { h.remove(); } catch (e) {} } else hs.push(h); });
      showing = true; hideBanner();
      Promise.all([
        listen(f.ev.dismissed, () => finish(true)),
        listen(f.ev.failed, () => finish(false)),
        f.ev.reward ? listen(f.ev.reward, () => { rewarded = true; }) : null
      ]).then(() => {
        guard = setTimeout(() => finish(true), SHOW_GUARD_MS);
        // showRewardVideoAd resolves on the reward itself, showInterstitial as soon as the ad is on screen
        return A[f.show]().then((r) => { if (f.ev.reward && r) rewarded = true; });
      }).catch((e) => { console.warn('ad show failed (' + kind + ')', e && e.message); finish(false); });
    });
  }

  async function showRewarded(waitMs) {
    try {
      await Promise.race([startedP, sleep(waitMs || 0)]);
      if (!started || !canRequest || showing) return 'unavailable';
      const ok = await Promise.race([load('rewarded'), sleep(waitMs || 0).then(() => false)]);
      if (!ok || fmt.rewarded.state !== 'ready') return 'unavailable';
      const r = await present('rewarded');
      return r.rewarded ? 'rewarded' : r.shown ? 'closed' : 'unavailable';
    } catch (e) { console.warn('rewarded', e); showing = false; return 'unavailable'; }
  }

  async function showInterstitial() {
    try {
      if (removed || !started || !canRequest || showing) return false;
      const f = fmt.inter;
      if (f.state !== 'ready' || Date.now() - f.loadedAt > EXPIRE_MS) { load('inter'); return false; }  // never make the player wait
      return (await present('inter')).shown;
    } catch (e) { console.warn('interstitial', e); showing = false; return false; }
  }

  // first time a banner is requested it loads; after that it is only hidden and shown again
  function syncBanner() {
    const want = CFG.bannerEnabled && started && canRequest && !removed && !showing && screen === 'menu';
    if (want && !bannerOn) {
      bannerOn = true;
      const p = bannerMade ? A.resumeBanner() : A.showBanner({adId: units.banner.adId, isTesting: units.banner.isTesting, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0});
      bannerMade = true;
      p.catch((e) => { bannerOn = bannerMade = false; console.warn('banner', e && e.message); });
    } else if (!want) hideBanner();
  }
  function hideBanner() {
    if (removed && bannerMade) { bannerOn = bannerMade = false; A.removeBanner().catch(() => {}); return; }
    if (!bannerOn) return;
    bannerOn = false; A.hideBanner().catch(() => {});
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  window.FlixAds = {
    showRewarded,
    showInterstitial,
    rewardedReady: () => started && canRequest && fmt.rewarded.state === 'ready',
    setAdsRemoved(on) {
      removed = !!on;
      if (removed) { clearTimeout(fmt.inter.timer); hideBanner(); }
      else { load('inter'); syncBanner(); }
    },
    setScreen(name) { screen = name; syncBanner(); },
    privacyOptionsRequired: () => privacyRequired,
    showPrivacyOptions
  };
})();

/* ---- Flix growth: App Store rating prompt and a card with the other Flix games ----
   Lives in this file because every Flix game already loads ads.js. Both ride on FlixAds.showInterstitial(),
   which the game calls between rounds, so neither can interrupt play:
     - rating: the system prompt (plugin @capacitor-community/in-app-review), from the 2nd session and the 3rd break on,
       at most 3 times and never twice within 60 days. The break that asks shows no ad.
     - other games: one card per session at most, never two days in a row, not for players who bought "No Ads".
   FlixAds.showMoreGames() opens the card from a menu button. State: localStorage 'flix_growth_v1'. Never throws. */
(function () {
  const FA = window.FlixAds, Cap = window.Capacitor;
  if (!FA || !Cap) return;
  const SELF = 'director', ios = Cap.getPlatform() === 'ios', DAY = 864e5, KEY = 'flix_growth_v1';
  // and: Google Play package once that game is published there; a game without a store id on this platform is not listed
  const GAMES = [
    {"k": "321", "n": "Flix 3 2 1", "ios": "6811194863", "and": "", "c": "#e2231a", "tr": "Futbol bilgi düellosu", "en": "Football quiz duels", "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/bd/14/6e/bd146e86-d101-f7a8-82b1-abbfcaafa68c/AppIcon-0-0-1x_U007ephone-0-1-85-220.png/128x128bb.png"},
    {"k": "director", "n": "Flix Director", "ios": "6832984532", "and": "", "c": "#14285a", "tr": "Hocanın yerine geç, kararı sen ver", "en": "Take the coach’s seat and make the call", "icon": "data:image/jpeg;base64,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"},
    {"k": "arkana", "n": "Flix Arkana", "ios": "6832984202", "and": "", "c": "#7b2ff7", "tr": "Kıyamet ordusuna karşı tek kahraman", "en": "One hero against the doom army", "icon": "data:image/jpeg;base64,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"},
    {"k": "bomb", "n": "Flix Bomb", "ios": "6833514002", "and": "", "c": "#ff7a1a", "tr": "3D bomba labirenti, 4 kişilik", "en": "3D bomb maze for up to 4 players", "icon": "data:image/jpeg;base64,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"},
    {"k": "jump", "n": "Flix Jump", "ios": "6834959552", "and": "", "c": "#1d74d8", "tr": "Zıpla, yüksel, patronları yen", "en": "Jump, climb and beat the bosses", "icon": "data:image/jpeg;base64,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"},
    {"k": "atis", "n": "Flix Atış", "ios": "6832637118", "and": "", "c": "#2f9e44", "tr": "Fırlat, süzül, kovaya sok", "en": "Launch, glide and land in the bucket", "icon": "data:image/jpeg;base64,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"},
    {"k": "fabrika", "n": "Flix Fabrika", "ios": "6832984831", "and": "", "c": "#ffc20e", "tr": "Üret, paketle, sat, büyü", "en": "Make, pack, sell and grow", "icon": "data:image/jpeg;base64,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"},
    {"k": "rush", "n": "Flix Rush", "ios": "6795291439", "and": "", "c": "#e2231a", "tr": "Hızlı ve basit eğlence", "en": "Fast, simple fun", "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/5f/50/f9/5f50f9c7-2e30-d0de-1603-5bca2520f86c/AppIcon-0-0-1x_U007epad-0-1-85-220.png/128x128bb.png"}
  ];
  const T = {
    tr: ['Diğer Flix oyunları', 'İndir', 'Kapat'], en: ['More Flix games', 'Get', 'Close'], fr: ['Autres jeux Flix', 'Obtenir', 'Fermer'],
    de: ['Mehr Flix-Spiele', 'Laden', 'Schließen'], es: ['Más juegos Flix', 'Obtener', 'Cerrar'], ar: ['ألعاب Flix أخرى', 'تنزيل', 'إغلاق']
  };
  let S = {first: Date.now(), sessions: 0, breaks: 0, askN: 0, askAt: 0, promoAt: 0, seen: 0};
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  S.sessions++; save();
  let removed = false, promoShown = false, open = false;
  const lang = () => { const l = (document.documentElement.lang || navigator.language || 'tr').slice(0, 2).toLowerCase(); return T[l] ? l : 'en'; };
  const storeUrl = (g) => (ios ? (g.ios ? 'https://apps.apple.com/app/id' + g.ios : '') : (g.and ? 'https://play.google.com/store/apps/details?id=' + g.and : ''));
  const others = () => GAMES.filter((g) => g.k !== SELF && storeUrl(g));

  function showCard() {
    const list = others();
    if (open || !list.length) return Promise.resolve(false);
    // three games per card; the list rotates so every game gets its turn
    const pick = []; for (let i = 0; i < Math.min(3, list.length); i++) pick.push(list[(S.seen + i) % list.length]);
    S.seen = (S.seen + 3) % Math.max(1, list.length); save(); open = true;
    return new Promise((resolve) => {
      const L = lang(), t = T[L], rtl = L === 'ar', el = document.createElement('div');
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', t[0]); el.dir = rtl ? 'rtl' : 'ltr';
      el.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(8,12,34,.78);display:flex;align-items:center;justify-content:center;padding:max(16px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;-webkit-user-select:none;user-select:none;opacity:0;transition:opacity .18s';
      const card = document.createElement('div');
      card.style.cssText = 'width:100%;max-width:360px;background:#fffaf0;border:3px solid #14285a;border-radius:22px;box-shadow:0 6px 0 #14285a;padding:16px 14px 12px;color:#14285a;position:relative;transform:scale(.94);transition:transform .18s';
      const h = document.createElement('div'); h.textContent = t[0]; h.style.cssText = 'font-weight:800;font-size:20px;text-align:center;margin:0 34px 10px';
      const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', t[2]);
      x.style.cssText = 'position:absolute;top:8px;' + (rtl ? 'left' : 'right') + ':8px;width:36px;height:36px;border-radius:50%;border:3px solid #14285a;background:#fff;color:#14285a;font-family:inherit;font-weight:800;font-size:16px;line-height:1;padding:0';
      card.appendChild(h); card.appendChild(x);
      const close = () => { if (!open) return; open = false; el.style.opacity = '0'; setTimeout(() => { try { el.remove(); } catch (e) {} resolve(true); }, 180); };
      for (const g of pick) {
        const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:10px;padding:8px 0;border-top:2px dashed rgba(20,40,90,.18)';
        const ic = document.createElement('div'); ic.textContent = g.n.replace('Flix ', '').slice(0, 1);
        ic.style.cssText = 'flex:none;width:56px;height:56px;border-radius:13px;border:2px solid #14285a;background:' + g.c + ' center/cover no-repeat;color:#fff;font-weight:800;font-size:26px;line-height:52px;text-align:center;overflow:hidden';
        if (g.icon) { const im = new Image(); im.onload = () => { ic.textContent = ''; ic.style.backgroundImage = 'url("' + g.icon + '")'; }; im.src = g.icon; }
        const tx = document.createElement('div'); tx.style.cssText = 'flex:1;min-width:0';
        const nm = document.createElement('div'); nm.textContent = g.n; nm.style.cssText = 'font-weight:800;font-size:16px;line-height:1.2';
        const ds = document.createElement('div'); ds.textContent = g[L] || g.en; ds.style.cssText = 'font-size:13px;line-height:1.25;opacity:.8';
        tx.appendChild(nm); tx.appendChild(ds);
        const b = document.createElement('button'); b.type = 'button'; b.textContent = t[1];
        b.style.cssText = 'flex:none;border:3px solid #14285a;border-radius:999px;background:#e2231a;color:#fff;font-family:inherit;font-weight:800;font-size:14px;line-height:1;padding:9px 14px;box-shadow:0 3px 0 #14285a';
        b.addEventListener('click', () => { try { window.open(storeUrl(g), '_blank'); } catch (e) {} close(); });
        row.appendChild(ic); row.appendChild(tx); row.appendChild(b); card.appendChild(row);
      }
      x.addEventListener('click', close); el.addEventListener('click', (e) => { if (e.target === el) close(); });
      el.appendChild(card); document.body.appendChild(el);
      requestAnimationFrame(() => { el.style.opacity = '1'; card.style.transform = 'scale(1)'; });
    });
  }

  // called at every break between rounds; resolves 'review', 'promo' or null (then the normal interstitial runs)
  async function atBreak() {
    S.breaks++; save();
    const now = Date.now(), R = Cap.Plugins && Cap.Plugins.InAppReview;
    if (S.sessions < 2 || S.breaks < 3) return null;
    if (R && S.askN < 3 && now - S.askAt > 60 * DAY) {
      S.askN++; S.askAt = now; save();
      try { await R.requestReview(); } catch (e) { console.warn('review', e && e.message); }
      return 'review';
    }
    if (!removed && !promoShown && now - S.promoAt > DAY && others().length) {
      promoShown = true; S.promoAt = now; save();
      await showCard(); return 'promo';
    }
    return null;
  }

  const showInter = FA.showInterstitial, setRemoved = FA.setAdsRemoved;
  FA.showInterstitial = async function () {
    try { if (await atBreak()) return false; } catch (e) { console.warn('growth', e && e.message); }
    return showInter.apply(FA, arguments);
  };
  FA.setAdsRemoved = function (on) { removed = !!on; return setRemoved.apply(FA, arguments); };
  FA.showMoreGames = showCard;
})();
