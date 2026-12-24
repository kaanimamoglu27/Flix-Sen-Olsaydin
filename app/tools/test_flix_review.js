// Unit tests for flix-review.js (rating prompt rules). No packages needed.   Usage: node tools/test_flix_review.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const file = ['native', 'www'].map((d) => path.join(__dirname, '..', d, 'flix-review.js')).find((f) => fs.existsSync(f));
const code = fs.readFileSync(file, 'utf8'), DAY = 864e5, T0 = Date.UTC(2027, 0, 4, 12);

// one device: clock, storage and the store plugin stay between launches
function device(o = {}) {
  const d = {now: T0, store: {...o.store}, calls: 0, version: '1.0', native: true, plugin: true, fail: false, visible: true, warns: 0, ...o};
  if (o.store) d.store = {...o.store};
  d.launch = () => {
    let timers = [], id = 0;
    class FakeDate extends Date { constructor(...a) { super(...(a.length ? a : [d.now])); } static now() { return d.now; } }
    const w = {
      console: {warn() { d.warns++; }}, Date: FakeDate, JSON, Math, Object, Array, Promise,
      setTimeout: (f, ms) => { timers.push({id: ++id, at: d.now + ms, f}); return id; }, clearTimeout: (i) => { timers = timers.filter((t) => t.id !== i); },
      localStorage: {getItem: (k) => (k in d.store ? d.store[k] : null), setItem: (k, v) => { if (d.full) throw new Error('quota'); d.store[k] = String(v); }},
      document: {get visibilityState() { return d.visible ? 'visible' : 'hidden'; }, currentScript: {dataset: {version: d.version}}},
      FlixAds: {showInterstitial: async () => { d.inter = (d.inter || 0) + 1; return true; }, showRewarded: async () => 'rewarded'},
      FlixNative: {buy: async () => true}
    };
    if (d.native !== null) w.Capacitor = {isNativePlatform: () => d.native, Plugins: d.plugin ? {InAppReview: {requestReview: async () => { d.calls++; if (d.fail) throw new Error('no Play Store'); }}} : {}};
    w.window = w; vm.createContext(w); vm.runInContext(code, w);
    d.w = w; d.R = w.FlixReview;
    d.pass = async (ms) => { const end = d.now + ms; for (;;) { const t = timers.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!t) break; timers = timers.filter((x) => x !== t); d.now = Math.max(d.now, t.at); t.f(); await 0; } d.now = end; for (let i = 0; i < 6; i++) await 0; };
    return d;
  };
  d.round = async (still = () => true, wait = 3000) => { await d.pass(120e3); d.R.roundFinished(); const r = d.R.maybeAsk(still); await d.pass(wait); return r; };
  return d.launch();
}
// a player who is ready to be asked at the next finished round: 5 rounds, first session, the day before
async function ready(o) { const d = device(o); for (let i = 0; i < 5; i++) await d.round(); assert.equal(d.calls, 0); d.now += DAY; return d.launch(); }

const tests = {
  'asks once, on the 2nd day after enough rounds': async () => { const d = await ready(); for (let i = 0; i < 10; i++) await d.round(); assert.equal(d.calls, 1); },
  'never in the first session, even over two days': async () => { const d = device(); for (let i = 0; i < 20; i++) { await d.round(); d.now += DAY / 4; } assert.equal(d.calls, 0); },
  'never on one single day, however many rounds and launches': async () => { const d = device(); for (let k = 0; k < 4; k++) { for (let i = 0; i < 6; i++) await d.round(); d.launch(); } assert.equal(d.calls, 0); },
  'needs 5 finished rounds': async () => { const d = device(); await d.round(); d.now += DAY; d.launch(); await d.round(); await d.round(); await d.round(); assert.equal(d.calls, 0); await d.round(); assert.equal(d.calls, 1); },
  'not on launch: only after a finished round asks for it': async () => { const d = await ready(); await d.pass(600e3); assert.equal(d.calls, 0); },
  'waits 2 seconds': async () => { const d = await ready(); await d.round(undefined, 1900); assert.equal(d.calls, 0); await d.pass(200); assert.equal(d.calls, 1); },
  'not if the player already moved on; asks at a later pause': async () => { const d = await ready(); await d.round(() => false); assert.equal(d.calls, 0); await d.round(); assert.equal(d.calls, 1); },
  'not while the app is in the background': async () => { const d = await ready(); d.visible = false; await d.round(); assert.equal(d.calls, 0); },
  '120 days apart and only in a new version': async () => {
    const d = await ready(); await d.round(); assert.equal(d.calls, 1);
    d.version = '1.1'; d.now += 100 * DAY; d.launch(); await d.round(); assert.equal(d.calls, 1);   // new version, too early
    d.version = '1.0'; d.now += 60 * DAY; d.launch(); await d.round(); assert.equal(d.calls, 1);    // long enough, same version
    d.version = '1.1'; d.launch(); await d.round(); assert.equal(d.calls, 2); },
  'at most 3 requests in any 365 days': async () => {
    const d = await ready(), at = []; for (let k = 0; k < 900; k++) { d.version = '2.' + k; d.launch(); const c = d.calls; await d.round(); if (d.calls > c) at.push(d.now); d.now += DAY; }
    assert(at.length >= 6); for (const t of at) assert(at.filter((x) => x >= t && x < t + 365 * DAY).length <= 3); },
  'unknown version (local build): the 120 days still hold': async () => { const d = await ready({version: ''}); await d.round(); d.now += 119 * DAY; d.launch(); await d.round(); assert.equal(d.calls, 1); d.now += 2 * DAY; d.launch(); await d.round(); assert.equal(d.calls, 2); },
  'a request made by the older ads.js counts': async () => { const d = await ready({store: {flix_growth_v1: JSON.stringify({askAt: T0 - 30 * DAY, askN: 1})}}); await d.round(); assert.equal(d.calls, 0); d.now += 100 * DAY; d.launch(); await d.round(); assert.equal(d.calls, 1); },
  'not within a minute after an interstitial or a rewarded ad': async () => {
    for (const k of ['showInterstitial', 'showRewarded']) { const d = await ready(); await d.w.FlixAds[k](); await d.pass(30e3); d.R.roundFinished(); d.R.maybeAsk(() => true); await d.pass(5000); assert.equal(d.calls, 0); await d.round(); assert.equal(d.calls, 1); } },
  'an ad started during the 2 seconds cancels the request': async () => { const d = await ready(); await d.round(undefined, 1000); await d.w.FlixAds.showInterstitial(); await d.pass(5000); assert.equal(d.inter, 1); assert.equal(d.calls, 0); },
  'the break that asks shows no ad, the next one does': async () => {
    const d = await ready(); await d.pass(120e3); d.R.roundFinished(); d.R.maybeAsk(() => true); assert.equal(await d.w.FlixAds.showInterstitial(), false); await d.pass(3000); assert.equal(d.calls, 1);
    assert.equal(await d.w.FlixAds.showInterstitial(), false); assert.equal(d.inter, undefined); await d.pass(61e3); assert.equal(await d.w.FlixAds.showInterstitial(), true); },
  'not within 5 minutes after a purchase': async () => { const d = await ready(); assert.equal(await d.w.FlixNative.buy('x'), true); await d.round(); assert.equal(d.calls, 0); await d.pass(300e3); await d.round(); assert.equal(d.calls, 1); },
  'ad and purchase results pass through unchanged': async () => { const d = device(); assert.equal(await d.w.FlixAds.showInterstitial(), true); assert.equal(await d.w.FlixAds.showRewarded(), 'rewarded'); assert.equal(await d.w.FlixNative.buy('x'), true); },
  'a failed request is not counted and waits 3 days': async () => { const d = await ready({fail: true}); await d.round(); await d.round(); assert.equal(d.calls, 1); d.fail = false; d.now += 3 * DAY; await d.round(); assert.equal(d.calls, 2); await d.round(); assert.equal(d.calls, 2); },
  'web, missing Capacitor and missing plugin: silent no-op': async () => { for (const o of [{native: false}, {native: null}, {plugin: false}]) { const d = device(o); for (let k = 0; k < 3; k++) { for (let i = 0; i < 6; i++) assert.equal(await d.round(), false); d.now += DAY; d.launch(); } assert.equal(d.calls, 0); assert.equal(d.warns, 0); if (o.native !== undefined) assert.deepEqual(d.store, {}); } },
  'damaged or full storage never throws': async () => { const d = device({store: {flix_review_v1: '{broken', flix_growth_v1: '7'}}); await d.round(); const e = device({store: {flix_review_v1: '{"asks":5}'}, full: true}); await e.round(); assert.equal(d.calls + e.calls, 0); }
};
(async () => {
  let bad = 0;
  for (const [name, f] of Object.entries(tests)) { try { await f(); console.log('ok   ' + name); } catch (e) { bad++; console.log('FAIL ' + name + '\n     ' + e.message.split('\n').slice(0, 6).join('\n     ')); } }
  console.log((Object.keys(tests).length - bad) + '/' + Object.keys(tests).length + ' passed'); process.exit(bad ? 1 : 0);
})();
