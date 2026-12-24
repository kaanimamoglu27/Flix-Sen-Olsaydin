// Test only: a pretend iPhone / Android app around the game (Capacitor, store, share sheet). Q.get('store')=none: a store without products.
(() => { const Q = new URLSearchParams(location.search), plat = Q.get('plat') || 'ios', none = Q.get('store') === 'none';
  const T = window.TEST = {calls: [], share: 'ok', files: {}, orders: []}; const log = (n, r) => (o) => { T.calls.push([n, o]); return Promise.resolve(r); };
  window.Capacitor = {isNativePlatform: () => true, getPlatform: () => plat, isPluginAvailable: () => true, convertFileSrc: x => x, Plugins: {
    Filesystem: {writeFile: async o => { T.calls.push(['writeFile', {path: o.path, directory: o.directory, n: o.data.length}]); T.files[o.path] = o.data; return {uri: 'file:///cache/' + o.path}; }},
    Share: {share: async o => { T.calls.push(['share', o]); if (T.share === 'cancel') throw new Error('Share canceled'); if (T.share === 'fail') throw new Error('no app'); return {activityType: ''}; }},
    Haptics: {impact: log('haptic'), notification: log('haptic'), vibrate: log('haptic'), selectionStart: log('h'), selectionChanged: log('h'), selectionEnd: log('h')}, StatusBar: {hide: log('hide'), setStyle: log('style'), show: log('show')},
    App: {addListener: async () => ({remove() {}}), exitApp: log('exit')}, SplashScreen: {hide: log('splash')}, InAppReview: {requestReview: log('review')}, Preferences: {get: async () => ({value: null}), set: log('set')}, Browser: {open: log('browser')}
  }};
  const P = window.PRICES || {}, products = id => none || !P[id] ? undefined : {id, pricing: {price: '₺' + P[id].toFixed(2).replace('.', ','), priceMicros: Math.round(P[id] * 1e6), currency: 'TRY'}, getOffer: () => ({order: async () => { T.orders.push(id); }})};
  const chain = new Proxy({}, {get: (_, k) => (f) => { (T.when = T.when || {})[k] = f; return chain; }});
  window.CdvPurchase = {ProductType: {CONSUMABLE: 'c', NON_CONSUMABLE: 'n', PAID_SUBSCRIPTION: 's'}, Platform: {APPLE_APPSTORE: 'a', GOOGLE_PLAY: 'g'}, LogLevel: {}, ErrorCode: {},
    store: {register() {}, when: () => chain, error() {}, initialize: async () => { setTimeout(() => T.when && T.when.productUpdated && T.when.productUpdated({}), 200); return []; }, update: async () => {}, ready(f) { setTimeout(f, 200); }, get: products, owned: () => false, localReceipts: [], products: [], restorePurchases: async () => undefined, applicationUsername: ''}};
  addEventListener('load', () => setTimeout(() => document.dispatchEvent(new Event('deviceready')), 100));
})();
