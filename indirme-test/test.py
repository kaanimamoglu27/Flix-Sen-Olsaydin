import base64, http.server, json, pathlib, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright
out = pathlib.Path(sys.argv[1]); H = lambda *a, **k: type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *x: None})(*a, directory='.', **k)
srv = socketserver.ThreadingTCPServer(('', 8123), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = pathlib.Path(__file__).with_name('mock.js').read_text(); ok = bad = 0
def check(n, v, x=''):
    global ok, bad; ok += bool(v); bad += not v; print('ok  ' if v else 'FAIL', n, x, flush=True)
PR = 'window.PRICES=' + json.dumps({'director_coins_500': 29.99, 'director_coins_1200': 59.99, 'director_coins_2800': 119.99, 'director_coins_6500': 249.99, 'director_coins_15000': 499.99, 'director_starter': 79.99}) + ';'
RES = """([h,a,you,seed,real,score,dec])=>{const list=squad('2324',you==='h'?h:a),xi=bestXI(list),M=simToEnd(newMatch({season:'2324',h,a,you,seed,xi,bench:benchFor(list,xi)}));
  if(score){M.gh=score[0];M.ga=score[1];} M.dec=dec; document.querySelectorAll('.sheet').forEach(x=>x.remove()); resultScreen({M,real:real?RESULTS['2324'].res[h+'-'+a]:undefined,title:real?'Hafta 12 · 2023-24':'Rüya maçı',onNext:home,nextLabel:'Devam',onAgain:home}); return [M.gh,M.ga,RESULTS['2324'].res[h+'-'+a]]}"""
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    def page(w, h, url, mock=True, lang='tr-TR', new=False):
        c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, locale=lang, accept_downloads=True); pg = c.new_page(); pg.errs = []
        pg.on('pageerror', lambda e: pg.errs.append(str(e)[:300])); pg.on('console', lambda m: pg.errs.append(m.text[:300]) if m.type == 'error' and not any(k in m.text for k in ('Failed to load', 'CORS', 'WebSocket')) else None)
        if mock: pg.add_init_script(PR + MOCK)
        pg.set_default_timeout(45000); pg.goto('http://localhost:8123/' + url); pg.wait_for_function('typeof resultScreen==="function"&&typeof coinShop==="function"'); pg.wait_for_selector('#flixIntro', state='detached'); time.sleep(1.2)
        if not new: pg.evaluate("()=>{store.set('fdHow',1);store.set('fdCoach',COACH);store.set('fdDay',new Date().toDateString());document.querySelectorAll('.sheet').forEach(x=>x.remove());home()}"); time.sleep(.6)
        return pg
    shot = lambda pg, n: pg.screenshot(path=str(out / (n + '.png')), timeout=120000)
    def tap(pg, sel):
        e = pg.locator(sel).first; e.wait_for(state='visible'); e.evaluate("e=>e.scrollIntoView({block:'nearest'})"); time.sleep(.15); bx = e.bounding_box(); pg.touchscreen.tap(bx['x'] + bx['width'] / 2, bx['y'] + bx['height'] / 2)
    box = lambda pg, sel: pg.locator(sel).first.bounding_box()
    S = ((320, 568, 's'), (390, 844, 'm'), (430, 932, 'l')); APP = 'app/www/index.html'
    # 1. first start
    for w, h, n in S[:2]:
        pg = page(w, h, APP, new=True); time.sleep(.5); shot(pg, f'{n}-1-ilk'); check(n + ' ilk acilista anlatim', pg.locator('.howsh').count() == 1 and 'Hocanın yerine geç' in pg.locator('.howsh').text_content())
        for i in range(5): tap(pg, '.howsh [data-n]'); time.sleep(.25)
        time.sleep(.4); shot(pg, f'{n}-2-hoca'); tap(pg, '#coachSave'); time.sleep(1.2); shot(pg, f'{n}-3-ana'); check(n + ' ana ekrana gelir', pg.locator('#mPlay').is_visible()); check(n + ' acilis hatasiz', not pg.errs, pg.errs[:3]); pg.context.close()
    # 2. a real match, played by touch to the end
    pg = page(390, 844, APP); tap(pg, '#hTicket'); time.sleep(.8); shot(pg, 'm-4-taraf'); pg.evaluate("()=>{const b=[...document.querySelectorAll('.sheet button')].find(b=>!b.matches('[data-x]'));b&&b.click()}")
    t0 = time.time(); seen = 0
    while time.time() - t0 < 300 and pg.locator('#rDare').count() == 0:
        r = pg.evaluate("""()=>{const v=e=>e&&!e.disabled&&e.offsetParent; const s=document.querySelector('.sheet [data-n]'); if(v(s)){s.click();return 'devam'} const so=[...document.querySelectorAll('.sheet button.card,.sheet .card button,.sheet button.talk')].filter(v)[0]; if(so){so.click();return 'soyunma'} const tp=document.querySelector('.tipb button'); if(tp)tp.click();
          const c=[...document.querySelectorAll('#hand button,#hand .pcard')].filter(v); if(c[1]&&!window.__p){window.__p=1;c[1].click();return 'kart'} const d=document.querySelector('#bDecide'); if(v(d)){window.__p=0;d.click();return 'karar'} return ''}""")
        if r == 'kart' and not seen: seen = 1; time.sleep(.4); shot(pg, 'm-5-karar')
        time.sleep(.5)
    check('gercek mac sonuna kadar oynandi', pg.locator('#rDare').count() == 1, round(time.time() - t0)); time.sleep(1.6); shot(pg, 'm-6-gercek-sonuc'); print('   ', pg.inner_text('#app')[:300].replace(chr(10), ' | ')); tap(pg, '#rDare'); pg.wait_for_function("TEST.calls.some(c=>c[0]==='share')"); print('   ', pg.evaluate("TEST.calls.find(c=>c[0]==='share')[1].text"))
    (out / 'kart-gercek.png').write_bytes(base64.b64decode(pg.evaluate("TEST.files['flix-director.png']"))); check('gercek mac hatasiz', not pg.errs, pg.errs[:3]); pg.context.close()
    # 3. result screens and cards
    D = [{'m': 46, 't': 'Hücuma geç', 'pts': 71}, {'m': 70, 't': 'Senin kartın: Kerem Aktavuk', 'pts': 88}]
    CASES = (('kazandi', ['GAL', 'BEŞ', 'h', 7, 1, [4, 0], D]), ('kaybetti', ['FEN', 'GAL', 'h', 8, 1, [0, 3], D[:1]]), ('ruya', ['ADS', 'KAR', 'a', 9, 0, [2, 2], []]))
    for w, h, n in S:
        for nm, a in CASES:
            if n != 's' and nm != 'kazandi' and n != 'l': continue
            pg = page(w, h, APP); r = pg.evaluate(RES, a); time.sleep(.2); bx = box(pg, '#rDare'); pg.touchscreen.tap(bx['x'] + 20, bx['y'] + 20); time.sleep(.4); check(f'{n} {nm} ilk 1 saniye kilitli', not pg.evaluate("TEST.calls.some(c=>c[0]==='share')")); time.sleep(3)
            shot(pg, f'{n}-7-sonuc-{nm}'); d, nx = box(pg, '#rDare'), box(pg, '#rNext'); check(f'{n} {nm} dugme ekranda, 44px, Devamdan uzak', d['x'] >= 0 and d['x'] + d['width'] <= w and d['height'] >= 44 and nx['y'] - d['y'] - d['height'] > 200, [d, nx['y']])
            pg.evaluate("()=>{window.FlixAds={showInterstitial:()=>{TEST.calls.push(['ad']);return Promise.resolve(true)},showRewarded:()=>{TEST.calls.push(['ad']);return Promise.resolve('rewarded')}}}")
            tap(pg, '#rDare'); pg.wait_for_function("TEST.calls.some(c=>c[0]==='share')"); time.sleep(.3); s = pg.evaluate("TEST.calls.find(c=>c[0]==='share')[1]"); print('   ', r, s['text']); check(f'{n} {nm} paylasim, reklam yok', s['files'] == ['file:///cache/flix-director.png'] and '/indir/director/' in s['text'] and not pg.evaluate("TEST.calls.some(c=>c[0]==='ad')"))
            if n == 'l': (out / f'kart-{nm}.png').write_bytes(base64.b64decode(pg.evaluate("TEST.files['flix-director.png']")))
            if nm == 'kazandi':
                pg.evaluate("TEST.share='cancel'"); tap(pg, '#rDare'); time.sleep(1); check(n + ' vazgecince sessiz', pg.locator('.toast').count() == 0)
                pg.evaluate("TEST.share='fail'"); tap(pg, '#rDare'); pg.wait_for_selector('.toast'); time.sleep(.5); tb = box(pg, '.toast'); shot(pg, f'{n}-8-hata'); check(n + ' hata yazisi ekrana sigiyor', tb['x'] >= 0 and tb['x'] + tb['width'] <= w, tb)
                pg.evaluate("TEST.share='ok'"); time.sleep(2.4); tap(pg, '#rNext'); time.sleep(.6); check(n + ' Devam calisiyor', pg.locator('#home').is_visible())
            check(f'{n} {nm} hatasiz', not pg.errs, pg.errs[:3]); pg.context.close()
    # 4. shop
    for w, h, n in S[:2]:
        pg = page(w, h, APP); tap(pg, '#mShop'); time.sleep(1); shot(pg, f'{n}-9-magaza'); t = pg.inner_text('#shopBody'); check(n + ' magaza fiyati', '₺79,99' in t and ' TL' not in t and '…' not in t); check(n + ' geri yukle', pg.locator('#shopBody [data-restore]').count() == 1)
        tap(pg, '#shCoin'); pg.wait_for_selector('.cpk'); time.sleep(.6); shot(pg, f'{n}-10-coin'); t = pg.inner_text('.sheet'); print(t); check(n + ' coin etiketleri gercek', '₺29,99' in t and '%39 fazla' in t and '%80' not in t and 'En avantajlı' in t and 'En çok alınan' not in t and 'Demo' not in t and 'App Store' in t)
        tap(pg, '.cpack[data-i="1"]'); time.sleep(.5); check(n + ' satin alma acilir', pg.evaluate('TEST.orders.join()') == 'director_coins_1200'); g = pg.evaluate('coins()'); pg.evaluate("TEST.when.approved({products:[{id:'director_coins_1200'}],transactionId:'t1',verify(){},finish(){}})"); time.sleep(.4); check(n + ' coin geldi', pg.evaluate('coins()') == g + 1200)
        pg.evaluate("store.set('fdCoin',100);shopScreen()"); tap(pg, '#shArch'); time.sleep(.5); tap(pg, '.sheet [data-c]'); pg.wait_for_selector('.cneed'); time.sleep(.5); shot(pg, f'{n}-11-eksik'); check(n + ' kac coin eksik yaziyor', '4.400 coin' in pg.inner_text('.cneed'))
        pg.evaluate("document.querySelectorAll('.sheet').forEach(x=>x.remove());seasonUnlock(SEASON_KEYS.find(k=>!ownSeason(k)))"); time.sleep(.5); shot(pg, f'{n}-12-sezon'); print(pg.inner_text('.sheet')); check(n + ' magaza hatasiz', not pg.errs, pg.errs[:3]); pg.context.close()
        pg = page(w, h, APP + '?plat=android&store=none'); tap(pg, '#hCoin'); time.sleep(.6); shot(pg, f'{n}-13-play-urunsuz'); t = pg.inner_text('.sheet'); check(n + ' urunsuz: paket yok, aciklama var', pg.locator('.cpack').count() == 0 and 'satışta değil' in t and 'App Store' not in t, t)
        pg.evaluate("document.querySelectorAll('.sheet').forEach(x=>x.remove())"); tap(pg, '#mShop'); time.sleep(.5); t = pg.inner_text('#shopBody'); check(n + ' urunsuz magazada bos fiyat yok', '…' not in t and 'null' not in t and pg.locator('#shStart').count() == 0 and pg.locator('[data-restore]').count() == 0); shot(pg, f'{n}-14-play-magaza'); check(n + ' play hatasiz', not pg.errs, pg.errs[:3]); pg.context.close()
    # 5. web page
    pg = page(390, 844, 'index.html', mock=False, lang='en-US'); pg.evaluate(RES, CASES[0][1]); time.sleep(3)
    try:
        with pg.expect_download(timeout=20000) as d: tap(pg, '#rDare')
        d.value.save_as(out / 'web-kart.png'); check('web: kart iniyor', d.value.suggested_filename == 'flix-director.png')
    except Exception as e: check('web: kart iniyor', False, str(e)[:200])
    check('web hatasiz', not pg.errs, pg.errs[:3])
print(f'\n{ok} ok, {bad} FAIL')
