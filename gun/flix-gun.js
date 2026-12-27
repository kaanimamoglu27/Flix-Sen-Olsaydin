/* FLIX GÜN: first steps, welcome back, a small daily gift and the short seasonal look. The same file in every FLIX game.
   Rules: every gift is a fixed amount shown before the tap, never random, never for money or for sharing. Nothing is lost by staying
   away: first steps never expire, the gift calendar never starts over. No push, no countdown, no "last chance".
   FlixGun.start(cfg)   once, when the menu is ready
   FlixGun.step(id, n)  something was done (id of cfg.steps); the very first one is celebrated on screen without stopping the game
   FlixGun.round()      a level / match / run has ended
   FlixGun.seal(ctx, x, y, r)  season stamp on the share card (draws nothing outside a season) */
(function () {
  'use strict';
  if (window.FlixGun) return;
  var KEY = 'flix_gun_v1', DAY = 864e5, C = null, D, box = null, pill = null, snow = null, open = false, timer = 0;
  var T = {
    tr: {steps: 'İlk adımların', left: 'Üçü de bitince +{n} senin.', next: 'Devam et, sırada: {s}', all: 'İlk adımların tamam!', allT: 'Üç adımı da bitirdin. Hediyen hazır.', hi: 'Tekrar hoş geldin!', hiT: 'Her şey bıraktığın gibi duruyor. Bu da senden önce gelen küçük hediyen.', gift: 'Bugünün hediyesi', giftT: 'Yarın gelirsen: +{n}. Bir gün gelmezsen sıran bozulmaz.', take: 'AL', go: 'DEVAM', until: '{d} tarihine kadar', on: 'Süsleri kapat', off: 'Süsleri aç', seaT: 'Menü ve sonuç kartın bu döneme özel. {d} günü kendiliğinden biter.', first: 'İLKİ TAMAM!',
      winter: 'Kar şenliği', spring: 'Çiçek şenliği', summer: 'Deniz şenliği', autumn: 'Fener şenliği'},
    en: {steps: 'Your first steps', left: 'Finish all three and +{n} is yours.', next: 'Keep going, next: {s}', all: 'First steps done!', allT: 'You finished all three. Your gift is ready.', hi: 'Welcome back!', hiT: 'Everything is just as you left it. Here is a small gift to start with.', gift: 'Today\'s gift', giftT: 'If you come tomorrow: +{n}. Missing a day never resets it.', take: 'CLAIM', go: 'CONTINUE', until: 'until {d}', on: 'Turn decorations off', off: 'Turn decorations on', seaT: 'The menu and your result card have a special look. It ends by itself on {d}.', first: 'FIRST ONE DONE!',
      winter: 'Snow days', spring: 'Blossom days', summer: 'Sea days', autumn: 'Lantern days'},
    fr: {steps: 'Tes premiers pas', left: 'Termine les trois et +{n} est à toi.', next: 'Continue, ensuite : {s}', all: 'Premiers pas réussis !', allT: 'Tu as terminé les trois. Ton cadeau est prêt.', hi: 'Content de te revoir !', hiT: 'Tout est resté comme tu l\'as laissé. Voici un petit cadeau pour reprendre.', gift: 'Cadeau du jour', giftT: 'Si tu viens demain : +{n}. Un jour manqué ne remet rien à zéro.', take: 'PRENDRE', go: 'CONTINUER', until: 'jusqu\'au {d}', on: 'Masquer le décor', off: 'Afficher le décor', seaT: 'Le menu et ta carte de résultat ont un style spécial. Il se termine tout seul le {d}.', first: 'ET DE UN !',
      winter: 'Fête de la neige', spring: 'Fête des fleurs', summer: 'Fête de la mer', autumn: 'Fête des lanternes'},
    de: {steps: 'Deine ersten Schritte', left: 'Schaff alle drei und +{n} gehört dir.', next: 'Weiter so, als Nächstes: {s}', all: 'Erste Schritte geschafft!', allT: 'Du hast alle drei geschafft. Dein Geschenk ist da.', hi: 'Schön, dass du wieder da bist!', hiT: 'Alles ist so, wie du es verlassen hast. Hier ist ein kleines Geschenk zum Start.', gift: 'Geschenk des Tages', giftT: 'Kommst du morgen: +{n}. Ein verpasster Tag setzt nichts zurück.', take: 'HOLEN', go: 'WEITER', until: 'bis {d}', on: 'Deko ausschalten', off: 'Deko einschalten', seaT: 'Menü und Ergebniskarte sehen besonders aus. Das endet von selbst am {d}.', first: 'GUTER START!',
      winter: 'Schneefest', spring: 'Blütenfest', summer: 'Meerfest', autumn: 'Laternenfest'},
    es: {steps: 'Tus primeros pasos', left: 'Completa los tres y +{n} es tuyo.', next: 'Sigue así, ahora: {s}', all: '¡Primeros pasos listos!', allT: 'Has completado los tres. Tu regalo está listo.', hi: '¡Qué bueno verte de nuevo!', hiT: 'Todo está como lo dejaste. Aquí tienes un pequeño regalo para empezar.', gift: 'Regalo de hoy', giftT: 'Si vienes mañana: +{n}. Faltar un día no reinicia nada.', take: 'RECOGER', go: 'CONTINUAR', until: 'hasta el {d}', on: 'Quitar adornos', off: 'Poner adornos', seaT: 'El menú y tu tarjeta de resultado tienen un estilo especial. Termina solo el {d}.', first: '¡LA PRIMERA, LISTA!',
      winter: 'Fiesta de la nieve', spring: 'Fiesta de las flores', summer: 'Fiesta del mar', autumn: 'Fiesta de los faroles'},
    ar: {steps: 'خطواتك الأولى', left: 'أكمل الثلاث واحصل على +{n}.', next: 'واصل، التالي: {s}', all: 'اكتملت خطواتك الأولى!', allT: 'أكملت الخطوات الثلاث. هديتك جاهزة.', hi: 'أهلًا بعودتك!', hiT: 'كل شيء كما تركته. وهذه هدية صغيرة للبداية.', gift: 'هدية اليوم', giftT: 'إذا عدت غدًا: +{n}. تفويت يوم لا يعيد شيئًا من البداية.', take: 'خذ', go: 'متابعة', until: 'حتى {d}', on: 'إخفاء الزينة', off: 'إظهار الزينة', seaT: 'للقائمة وبطاقة نتيجتك مظهر خاص. ينتهي وحده في {d}.', first: 'أول نجاح لك!',
      winter: 'مهرجان الثلج', spring: 'مهرجان الزهور', summer: 'مهرجان البحر', autumn: 'مهرجان الفوانيس'},
    zh: {steps: '最初三步', left: '完成三步即可获得 +{n}。', next: '继续，下一步：{s}', all: '最初三步完成！', allT: '三步都完成了，礼物已准备好。', hi: '欢迎回来！', hiT: '一切都和你离开时一样。先收下这份小礼物。', gift: '今日礼物', giftT: '明天再来：+{n}。漏掉一天也不会重新开始。', take: '领取', go: '继续', until: '至 {d}', on: '关闭装饰', off: '打开装饰', seaT: '菜单和成绩卡片换上了特别装扮，将在 {d} 自动结束。', first: '首次成功！',
      winter: '冰雪节', spring: '花朵节', summer: '海洋节', autumn: '灯笼节'}
  };
  T.tr.hiT = 'Her şey bıraktığın gibi duruyor. Başlarken bu küçük hediye senin.';
  // [name, first day, last day, icon, colours of the pieces]
  var SEA = [['winter', 1215, 215, '❄️', ['#ffffff', '#e6f3ff', '#cfe6ff']], ['spring', 415, 510, '🌸', ['#ffc2d9', '#ff9ebf', '#fff0f6']], ['summer', 701, 810, '🫧', ['#d8f4ff', '#ffffff', '#a9e4ff']], ['autumn', 1015, 1105, '🏮', ['#ffb347', '#ff8a2a', '#ffd98a']]];

  function now() { return Date.now() + (window.__flixGunShift || 0); }
  function lang() { var l = String((C && C.lang && C.lang()) || document.documentElement.lang || 'en').slice(0, 2); return T[l] ? l : 'en'; }
  function t(k, v) { var s = T[lang()][k]; if (v) for (var q in v) s = s.replace('{' + q + '}', v[q]); return s; }
  function pick(o) { return typeof o === 'string' ? o : o[lang()] || o.en; }
  function num(n) { return Number(n).toLocaleString(lang() === 'en' ? 'en-US' : lang() === 'ar' || lang() === 'tr' ? 'tr-TR' : lang()); }
  function amt(n) { return num(n) + ' ' + C.ic; }
  function key(ms) { var d = new Date(ms); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function put() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} }
  function season() {
    var d = new Date(now()), m = (d.getMonth() + 1) * 100 + d.getDate();
    for (var i = 0; i < SEA.length; i++) { var s = SEA[i], in_ = s[1] > s[2] ? m >= s[1] || m <= s[2] : m >= s[1] && m <= s[2];
      if (in_) { var y = d.getFullYear() + (s[1] > s[2] && m >= s[1] ? 1 : 0); return {id: s[0], ic: s[3], col: s[4], year: y, end: new Date(y, Math.floor(s[2] / 100) - 1, s[2] % 100)}; } }
    return null;
  }
  function date(d) { try { return d.toLocaleDateString(lang() === 'ar' ? 'ar-u-nu-latn' : lang(), {day: 'numeric', month: 'long'}); } catch (e) { return d.getDate() + '.' + (d.getMonth() + 1); } }
  function menu() { try { if (open || document.hidden || !C.menu()) return false; var p = document.querySelector(C.probe), r = p.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && p.contains(h); } catch (e) { return false; } } // the play button is there and nothing lies over it
  function el(tag, cls, html) { var e = document.createElement(tag); e.className = cls; e.setAttribute('data-noi18n', ''); if (html != null) e.innerHTML = html; return e; }
  function root() { return document.querySelector(C.root || 'body'); }
  function css() {
    var c = Object.assign({ink: '#022753', bg: '#fff8ea', acc: '#ffc20e', accInk: '#022753', mute: '#5b6a85', font: 'inherit', disp: 'inherit'}, C.look || {}), st = document.createElement('style');
    st.textContent = '.fgb,.fgp,.fgc{--i:' + c.ink + ';--b:' + c.bg + ';--a:' + c.acc + ';--ai:' + c.accInk + ';--m:' + c.mute + ';font-family:' + c.font + ';box-sizing:border-box;-webkit-tap-highlight-color:transparent}.fgb *,.fgp *,.fgc *{box-sizing:border-box}' +
      '.fgb{position:absolute;inset:0;z-index:99990;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(2,16,40,.62);animation:fgf .2s both}' +
      '.fgb>div{width:min(330px,100%);max-height:100%;overflow:auto;background:var(--b);color:var(--i);border:3px solid var(--i);border-radius:22px;padding:18px 18px 16px;text-align:center;box-shadow:0 7px 0 rgba(0,0,0,.35);animation:fgu .32s cubic-bezier(.3,1.45,.5,1) both}' +
      '.fgb h3{font-family:' + c.disp + ';font-size:25px;line-height:1.08;font-weight:800;margin:0 0 8px;color:var(--i);text-wrap:balance;letter-spacing:0;text-transform:none;text-shadow:none}.fgb p{font-size:15px;line-height:1.38;margin:0;color:var(--m);text-wrap:pretty}' +
      '.fgb .fg-n{font-size:30px;font-weight:800;line-height:1;margin:12px 0 4px;color:var(--i)}.fgb .fg-i{font-size:40px;line-height:1;margin:0 0 8px}' +
      '.fgb button{font-family:' + c.disp + ';display:block;width:100%;min-height:50px;margin:14px 0 0;border:3px solid var(--i);border-radius:16px;background:var(--a);color:var(--ai);font-size:20px;font-weight:800;box-shadow:0 4px 0 var(--i);cursor:pointer;padding:6px 12px}.fgb button:active{transform:translateY(3px);box-shadow:0 1px 0 var(--i)}.fgb button.fg-g{background:transparent;color:var(--i);box-shadow:none;border-width:2px;font-size:15px;min-height:44px;font-family:inherit}' +
      '.fgb ul{list-style:none;margin:10px 0 10px;padding:0;text-align:start}.fgb li{display:flex;align-items:center;gap:10px;font-size:15px;font-weight:700;line-height:1.2;padding:7px 0;color:var(--i)}.fgb li i{flex:none;width:26px;height:26px;border-radius:50%;border:2.5px solid var(--i);display:grid;place-items:center;font-style:normal;font-size:15px;font-weight:900}.fgb li.ok i{background:#2fa84f;border-color:#2fa84f;color:#fff}.fgb li.ok span{opacity:.55}.fgb li em{margin-inline-start:auto;font-style:normal;font-size:13px;color:var(--m)}' +
      '.fgb .fg-d{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:12px 0 10px}.fgb .fg-d span{border-radius:9px;border:2px solid rgba(2,39,83,.18);font-size:13px;font-weight:800;padding:8px 0;color:var(--m)}.fgb .fg-d .on{background:var(--a);color:var(--ai);border-color:var(--i)}.fgb .fg-d .ok{background:#2fa84f;border-color:#2fa84f;color:#fff}' +
      '.fgp{position:relative;pointer-events:auto;z-index:2;display:inline-flex;align-items:center;gap:6px;min-height:36px;max-width:calc(100% - 16px);padding:5px 13px;border-radius:999px;border:2.5px solid var(--i);background:var(--b);color:var(--i);font-size:14px;font-weight:800;line-height:1.1;white-space:nowrap;cursor:pointer;box-shadow:0 3px 0 rgba(0,0,0,.28);margin:0;width:auto;height:auto;text-shadow:none;letter-spacing:0;text-transform:none}.fgp::before{content:"";position:absolute;inset:-6px}.fgp b{background:var(--a);color:var(--ai);border-radius:99px;padding:2px 8px;font-weight:900}.fgp[hidden]{display:none}' +
      '.fgc{position:absolute;inset:0;z-index:99980;pointer-events:none;overflow:hidden}.fgc canvas{position:absolute;inset:0;width:100%;height:100%}.fgc div{position:absolute;left:50%;top:' + (C.firstTop || '15%') + ';transform:translateX(-50%);width:max-content;max-width:calc(100% - 28px);background:var(--i);color:#fff;border:3px solid var(--a);border-radius:18px;padding:11px 20px;text-align:center;animation:fgr 3.4s both}.fgc div b{display:block;font-family:' + c.disp + ';font-size:25px;line-height:1.08;color:var(--a);font-weight:800}.fgc div span{display:block;font-size:14px;margin-top:4px;font-weight:700}' +
      '.fgs{position:absolute!important;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1!important}' +
      '@media (max-height:360px){.fgb>div{padding:12px 16px;width:min(400px,100%)}.fgb h3{font-size:21px;margin-bottom:4px}.fgb button{min-height:44px;margin-top:8px;font-size:18px}.fgb ul{margin:4px 0}.fgb li{padding:4px 0;font-size:14px}.fgb .fg-n{margin:8px 0 2px;font-size:26px}.fgb .fg-i{font-size:28px;margin-bottom:4px}.fgb p{font-size:14px}.fgc div b{font-size:21px}}' +
      '@keyframes fgf{from{opacity:0}}@keyframes fgu{from{transform:translateY(26px) scale(.92);opacity:0}}@keyframes fgr{0%{opacity:0;transform:translateX(-50%) scale(.6)}9%{opacity:1;transform:translateX(-50%) scale(1.06)}14%,84%{opacity:1;transform:translateX(-50%) scale(1)}100%{opacity:0;transform:translateX(-50%) translateY(-14px)}}@media (prefers-reduced-motion:reduce){.fgb,.fgb>div,.fgc div{animation-duration:.01s}.fgc div{animation:none}}';
    if (!C.root) st.textContent += '.fgb,.fgc{position:fixed}'; document.head.appendChild(st);
  }
  // one panel, one main button; ghost: a second, quiet button
  function panel(html, label, done, ghost, ghostDone) {
    open = true; box = el('div', 'fgb', '<div role="dialog" aria-modal="true">' + html + '</div>'); if (lang() === 'ar') box.dir = 'rtl';
    var t0 = Date.now(), fin = false, stop = function (e) { e.stopPropagation(); };
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click'].forEach(function (n) { box.addEventListener(n, stop); });
    function add(txt, cls, f) { var b = document.createElement('button'); b.type = 'button'; b.textContent = txt; if (cls) b.className = cls; b.addEventListener('click', function () { if (fin || Date.now() - t0 < 350) return; fin = true; box.remove(); box = null; open = false; if (C.sound) try { C.sound('ok'); } catch (e) {} f && f(); refresh(); }); box.firstChild.appendChild(b); }
    add(label, '', done); if (ghost) add(ghost, 'fg-g', ghostDone); root().appendChild(box);
  }
  function give(n) { try { C.give(n); } catch (e) { console.warn('gun', e); } }
  function doneN() { return C.steps.filter(function (s) { return (D.st[s.id] || 0) >= s.n; }).length; }
  function stepsOpen() { return !D.old && !D.fin; }

  function showSteps() {
    panel('<h3>' + t('steps') + '</h3><ul>' + C.steps.map(function (s, i) { var v = Math.min(s.n, D.st[s.id] || 0), ok = v >= s.n; return '<li class="' + (ok ? 'ok' : '') + '"><i>' + (ok ? '✓' : i + 1) + '</i><span>' + pick(s.t) + '</span>' + (s.n > 1 && !ok ? '<em>' + v + ' / ' + s.n + '</em>' : '') + '</li>'; }).join('') + '</ul><p>' + t('left', {n: '<bdi>' + amt(C.first) + '</bdi>'}) + '</p>', t('go'));
  }
  function showSeason() { var s = season(); if (!s) return;
    panel('<div class="fg-i">' + s.ic + '</div><h3>' + t(s.id) + '</h3><p>' + t('seaT', {d: date(s.end)}) + '</p>', t('go'), null, D.snowOff ? t('off') : t('on'), function () { D.snowOff = !D.snowOff; put(); }); }
  function gifts() { return C.days && C.days.length ? C.days : null; }
  // what the menu shows next, one thing at a time
  function auto() {
    if (!menu()) return;
    if (D.back) { var n = C.back; panel('<div class="fg-i">👋</div><h3>' + t('hi') + '</h3><p>' + t('hiT') + '</p><div class="fg-n"><bdi>+' + amt(n) + '</bdi></div>', t('take'), function () { D.back = 0; put(); give(n); }); return; }
    if (stepsOpen() && doneN() >= C.steps.length) { panel('<div class="fg-i">🎉</div><h3>' + t('all') + '</h3><p>' + t('allT') + '</p><div class="fg-n"><bdi>+' + amt(C.first) + '</bdi></div>', t('take'), function () { D.fin = 1; put(); give(C.first); }); return; }
    var g = gifts(), k = key(now()); // the gift waits until a new player has finished one round: nothing stands before the first game
    if (g && D.day !== k && (D.old || D.rounds > 0) && !D.seenDay) { D.seenDay = 1; var i = (D.dayN || 0) % g.length, m = g[i];
      panel('<h3>' + t('gift') + '</h3><div class="fg-d">' + g.map(function (v, j) { return '<span class="' + (j < i ? 'ok' : j === i ? 'on' : '') + '">' + (j < i ? '✓' : num(v)) + '</span>'; }).join('') + '</div><div class="fg-n"><bdi>+' + amt(m) + '</bdi></div><p>' + t('giftT', {n: '<bdi>' + amt(g[(i + 1) % g.length]) + '</bdi>'}) + '</p>', t('take'), function () { D.day = k; D.dayN = (D.dayN || 0) + 1; put(); give(m); }); }
  }
  function refresh() {
    if (!C) return; var on = menu(), s = season(), h = '';
    if (stepsOpen()) h = '⭐ ' + t('steps') + ' <b>' + doneN() + '/' + C.steps.length + '</b>'; else if (s) h = s.ic + ' ' + t(s.id) + ' <small style="font-weight:700;opacity:.7;font-size:12px;white-space:normal;text-align:start">' + t('until', {d: date(s.end)}) + '</small>';
    var host = document.querySelector(C.at[0]); if (!host) return;
    if (!pill) { pill = el('button', 'fgp'); pill.type = 'button'; pill.style.cssText = C.pill || ''; pill.addEventListener('click', function (e) { e.stopPropagation(); if (!menu()) return; if (C.sound) try { C.sound('ui'); } catch (x) {} if (stepsOpen()) showSteps(); else showSeason(); }); ['pointerdown', 'touchstart', 'mousedown'].forEach(function (n) { pill.addEventListener(n, function (e) { e.stopPropagation(); }); }); }
    if (!pill.isConnected) host.insertAdjacentElement(C.at[1], pill);
    if (pill.__h !== h) { pill.__h = h; pill.innerHTML = h; } pill.hidden = !h; pill.dir = lang() === 'ar' ? 'rtl' : 'ltr';
    if (on && s && !D.snowOff) fall(s); else if (snow && !open) { snow.stop = 1; snow.c.remove(); snow = null; }
  }
  // the season on the menu: a few soft pieces behind the buttons, 30 frames a second, only while the menu is on screen
  function draw(g, id, x, y, r, a, col) {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = g.strokeStyle = col;
    if (id === 'winter') { g.lineWidth = Math.max(1, r * .2); g.lineCap = 'round'; g.beginPath(); if (r < 4) { g.arc(0, 0, r * .75, 0, 7); g.fill(); } else { for (var i = 0; i < 6; i++) { var c = Math.cos(i * Math.PI / 3), s = Math.sin(i * Math.PI / 3); g.moveTo(0, 0); g.lineTo(c * r, s * r); for (var k = -1; k < 2; k += 2) { g.moveTo(c * r * .58, s * r * .58); g.lineTo(c * r * .58 + Math.cos(i * Math.PI / 3 + k * .9) * r * .34, s * r * .58 + Math.sin(i * Math.PI / 3 + k * .9) * r * .34); } } g.stroke(); } }
    else if (id === 'spring') { g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * .95, -r * .3, 0, r); g.quadraticCurveTo(-r * .95, -r * .3, 0, -r); g.fill(); }
    else if (id === 'summer') { g.lineWidth = Math.max(1, r * .16); g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.beginPath(); g.arc(-r * .35, -r * .35, r * .2, 0, 7); g.fill(); }
    else { g.beginPath(); g.ellipse(0, 0, r * .75, r, 0, 0, 7); g.fill(); g.fillRect(-r * .35, -r * 1.2, r * .7, r * .22); g.fillRect(-r * .35, r * .98, r * .7, r * .22); }
    g.restore();
  }
  function fall(s) {
    var host = document.querySelector(C.snow); if (!host || snow) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var c = document.createElement('canvas'); c.className = 'fgs'; host.style.isolation = 'isolate'; host.insertBefore(c, host.firstChild); var me = snow = {c: c, stop: 0}, g = c.getContext('2d'), P = [], W = 0, H = 0, last = 0, up = s.id === 'summer' || s.id === 'autumn' ? -1 : 1;
    for (var i = 0; i < 46; i++) P.push({x: Math.random(), y: Math.random(), r: i % 4 ? 1.6 + Math.random() * 2.2 : 6 + Math.random() * 5, v: .025 + Math.random() * .045, w: Math.random() * 7, a: Math.random() * 7, c: s.col[i % s.col.length]});
    (function f(ms) { if (me.stop) return; requestAnimationFrame(f); if (ms - last < 32) return; var dt = Math.min(.1, (ms - last) / 1000 || 0); last = ms;
      var w = c.clientWidth, h = c.clientHeight, q = Math.min(2, window.devicePixelRatio || 1); if (!w || !h) return; if (w !== W || h !== H) { W = w; H = h; c.width = w * q; c.height = h * q; }
      g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H);
      for (var i = 0; i < P.length; i++) { var p = P[i]; p.y += p.v * dt * up * (p.r > 4 ? 1.25 : 1); p.a += dt * .5; if (p.y > 1.04) p.y = -.04; if (p.y < -.04) p.y = 1.04; g.globalAlpha = p.r > 4 ? .8 : .9; draw(g, s.id, (p.x + Math.sin(ms / 1900 + p.w) * .02) * W, p.y * H, s.id === 'winter' ? p.r : p.r * 1.5, p.a, p.c); } })(0);
  }
  function party(title, sub) {
    var o = el('div', 'fgc', '<canvas></canvas><div><b></b><span></span></div>'); if (lang() === 'ar') o.dir = 'rtl'; o.querySelector('b').textContent = title; o.querySelector('span').textContent = sub; root().appendChild(o);
    var c = o.firstChild, g = c.getContext('2d'), W = c.clientWidth, H = c.clientHeight, q = Math.min(2, window.devicePixelRatio || 1), P = [], col = ['#e22511', '#ffc20e', '#1f6fd1', '#2fa84f', '#ffffff'], t0 = 0; c.width = W * q; c.height = H * q;
    for (var i = 0; i < 90; i++) { var side = i % 2 ? 1 : -1; P.push({x: side < 0 ? -8 : W + 8, y: H * (.3 + Math.random() * .25), vx: -side * W * (.35 + Math.random() * .75), vy: -H * (.35 + Math.random() * .7), a: Math.random() * 7, s: 5 + Math.random() * 6, c: col[i % 5]}); }
    if (C.sound) try { C.sound('win'); } catch (e) {}
    (function f(ms) { if (!t0) t0 = ms; var s = (ms - t0) / 1000; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H); if (s < 3) { for (var i = 0; i < P.length; i++) { var p = P[i], y = p.y + p.vy * s + H * .85 * s * s; if (y > H + 20) continue; g.save(); g.translate(p.x + p.vx * s * (1 - s * .12), y); g.rotate(p.a + s * 5); g.scale(1, Math.cos(p.a + s * 9)); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); g.restore(); } } if (s < 3.4) requestAnimationFrame(f); else o.remove(); })(performance.now());
  }

  window.FlixGun = {
    start: function (cfg) {
      if (C) return; C = cfg; var had = false; try { D = JSON.parse(localStorage.getItem(KEY) || 'null'); had = !!D; } catch (e) {}
      D = Object.assign({st: {}, rounds: 0, last: 0}, D && typeof D === 'object' ? D : {}); D.seenDay = 0; if (!D.st || typeof D.st !== 'object') D.st = {};
      var n = now(), seen = D.last; if (!had) { try { D.old = cfg.old && cfg.old() ? 1 : 0; seen = D.old && cfg.seen ? +cfg.seen() || 0 : 0; } catch (e) {} }
      if (seen && n - seen >= 7 * DAY && n - seen < 3650 * DAY) { D.back = 1; D.seenDay = 1; } D.last = Math.max(n, 0); put(); css();
      document.addEventListener('visibilitychange', function () { var m = now(); if (document.hidden) { D.last = m; put(); } else { if (D.last && m - D.last >= 7 * DAY) D.back = 1; if (D.day !== key(m) && key(D.last) !== key(m)) D.seenDay = 0; D.last = m; put(); } });
      timer = setInterval(function () { refresh(); auto(); }, 600);
      setInterval(function () { if (!document.hidden) { D.last = now(); put(); } }, 60000);
    },
    step: function (id, n) {
      if (!C || !D || D.old) return; var s = C.steps.filter(function (q) { return q.id === id; })[0]; if (!s) return; var was = (D.st[id] || 0) >= s.n; D.st[id] = Math.min(s.n, (D.st[id] || 0) + (n || 1)); var ok = D.st[id] >= s.n; put();
      if (ok && !was && !D.party) { D.party = 1; put(); var nx = C.steps.filter(function (q) { return (D.st[q.id] || 0) < q.n; })[0]; setTimeout(function () { party(pick(C.firstT || {}) || t('first'), nx ? t('next', {s: pick(nx.t)}) : t('all')); }, C.partyDelay || 0); }
    },
    round: function () { if (!C || !D) return; D.rounds++; put(); },
    busy: function () { return open; },
    season: season, name: function () { var s = season(); return s ? t(s.id) : ''; },
    // round stamp on the share card: season name around the icon and the year, so a card from this winter can only be made this winter
    seal: function (g, x, y, r) {
      var s = season(); if (!C || !s) return; var B = {winter: ['#0b5cad', '#ffffff'], spring: ['#c2407a', '#ffffff'], summer: ['#0a7d9c', '#ffffff'], autumn: ['#b4470a', '#fff1d6']}[s.id];
      g.save(); g.translate(x, y); g.rotate(-.14); g.beginPath(); for (var i = 0; i < 32; i++) { var a = i * Math.PI / 16, q = i % 2 ? r : r * .92; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = B[0]; g.fill(); g.lineWidth = r * .045; g.strokeStyle = B[1]; g.beginPath(); g.arc(0, 0, r * .8, 0, 7); g.stroke();
      draw(g, s.id, 0, -r * .3, r * .3, 0, B[1]); g.fillStyle = B[1]; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; var w = t(s.id).split(' '), L = w.length > 2 ? [w.slice(0, -1).join(' '), w[w.length - 1]] : w, f = r * .27; if (lang() === 'zh' || lang() === 'ar' && L.length < 2) L = [t(s.id)];
      var ff = (C.look && C.look.canvas) || 'sans-serif'; g.font = '800 ' + f + 'px ' + ff; var mw = Math.max.apply(null, L.map(function (q) { return g.measureText(q).width; })); if (mw > r * 1.32) { f *= r * 1.32 / mw; g.font = '800 ' + f + 'px ' + ff; }
      L.forEach(function (q, i) { g.fillText(q, 0, r * .22 + i * f * 1.02); }); g.font = '700 ' + r * .17 + 'px ' + ff; g.fillText(String(s.year), 0, r * .67); g.restore();
    },
    _: function () { return D; }
  };
})();
