"""Language tour: every game's main screens in every language, on a small and a large phone. python3 tur.py <repo name> <out>
Prints: texts still Turkish on screen, buttons whose text is cut, page errors; saves screenshots and share cards."""
import base64, functools, http.server, json, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright
R, OUT = sys.argv[1].lower(), pathlib.Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True); HERE = pathlib.Path(__file__).resolve().parent
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory='.')); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/index.html' % srv.server_port
LOC = {'en': 'en-US', 'de': 'de-DE', 'fr': 'fr-FR', 'es': 'es-MX', 'ar': 'ar-SA', 'pt': 'pt-BR', 'tr': 'tr-TR'}
SIZE = {'se': (320, 568), 'max': (430, 932)} if R in ('flix-bomba', 'flix-atis', 'flix-jump', 'flix-sen-olsaydin') else {'se': (568, 320), 'max': (932, 430)}
SCAN = r"""()=>{const vis=e=>{if(!e.offsetParent&&getComputedStyle(e).position!=='fixed')return false;const r=e.getBoundingClientRect();if(r.width<2||r.height<2||r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)return false;for(let p=e;p&&p.nodeType===1;p=p.parentElement){const s=getComputedStyle(p);if(s.visibility==='hidden'||+s.opacity<.05||s.display==='none')return false;}return true;};
 const tr=new Set(),cut=new Set(),L=document.documentElement.lang;const OK=/^(Türkçe|FLIX.*|Kaan İmamoğlu.*)$/;
 const W=document.createTreeWalker(document.body,4);let n;while(n=W.nextNode()){const t=n.data.replace(/\s+/g,' ').trim();if(t.length<2||!n.parentElement||/SCRIPT|STYLE/.test(n.parentElement.nodeName)||n.parentElement.closest('[data-flixlang]')||!vis(n.parentElement))continue;
  if((/[ğışİĞŞ]/.test(t)||(/[çöüÇÖÜ]/.test(t)&&(L==='en'||L==='ar'))||/\b(ve|bir|için|oyna|kazan|tekrar|devam|al|bölüm)\b/i.test(t))&&!OK.test(t))tr.add(t);}
 document.querySelectorAll('button,.btn,.it,h1,h2,h3').forEach(b=>{if(!vis(b))return;const t=b.textContent.replace(/\s+/g,' ').trim();if(!t||b.closest('[data-flixlang]'))return;const r=b.getBoundingClientRect();if(b.scrollWidth>b.clientWidth+3&&b.clientWidth)cut.add('genis '+(b.scrollWidth-b.clientWidth)+': '+t.slice(0,60));if(b.nodeName==='BUTTON'&&b.scrollHeight>b.clientHeight+6)cut.add('yuksek '+(b.scrollHeight-b.clientHeight)+': '+t.slice(0,60));if(b.nodeName==='BUTTON'&&(r.right>innerWidth+3||r.left<-3))cut.add('ekran disi: '+t.slice(0,60));});
 return {tr:[...tr],cut:[...cut]};}"""
TOT = {'tr': {}, 'cut': {}, 'miss': {}, 'err': {}, 'adim': []}
class P:
    def __init__(s, b, lang, dev, key=None, sv=None, init=''):
        s.l, s.d = lang, dev; w, h = SIZE[dev]; s.c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, locale=LOC[lang], accept_downloads=True); s.p = s.c.new_page(); s.p.set_default_timeout(45000); s.errs = []
        s.p.on('pageerror', lambda e: s.errs.append(str(e)[:200]))
        if key: s.c.add_init_script("if(!localStorage.getItem('%s'))localStorage.setItem('%s',%s);" % (key, key, json.dumps(json.dumps(sv))))
        if sv is not None: s.c.add_init_script("if(!localStorage.getItem('flixLang'))localStorage.setItem('flixLang','%s');" % ('en' if lang == 'pt' else lang))
        s.c.add_init_script("(()=>{const set=()=>{if(window.FlixShare&&!FlixShare.__t){FlixShare.__t=1;const I=window.FlixI18n;FlixShare.send=async(c,o)=>{window.__card=[c.toDataURL('image/png'),I?I.t(o.text):o.text];return 'cancelled'}}};setInterval(set,50)})();" + init)
        s.p.goto(URL); time.sleep(4)
    def ev(s, j, *a): return s.p.evaluate(j, *a)
    def scan(s, n):
        time.sleep(.3); s.p.screenshot(path=str(OUT / ('%s-%s-%s.png' % (n, s.l, s.d))), timeout=90000); r = s.ev(SCAN)
        for k in ('tr', 'cut'):
            for t in r[k]: TOT[k].setdefault('%s | %s' % (s.l, t), []).append(n + '-' + s.d)
    def tap(s, q, w=.8): s.ev("q=>{const e=document.querySelector(q);if(!e)throw new Error('yok '+q);e.click();}", q); time.sleep(w)
    def card(s, n):
        s.p.wait_for_function("window.__card", timeout=30000); d, t = s.ev("()=>window.__card"); s.ev("()=>{window.__card=null}"); (OUT / ('kart-%s-%s-%s.png' % (n, s.l, s.d))).write_bytes(base64.b64decode(d.split(',')[1])); print('   metin', s.l, n, '|', t, flush=True)
    def end(s):
        for m in s.ev("()=>window.FlixI18n?[...FlixI18n.miss]:[]"): TOT['miss'].setdefault(m, []).append(s.l)
        if s.errs: TOT['err'].setdefault(s.l, []).extend(s.errs[:3])
        s.c.close()
exec((HERE / (R + '.py')).read_text(encoding='utf-8'))
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    WANT = sys.argv[3].split(',') if len(sys.argv) > 3 else ['de', 'ar', 'fr', 'es', 'en', 'pt']
    for l in WANT:
        for d in ('se', 'max'):
            for f in STEPS:
                if l == 'pt' and f is not STEPS[0]: continue
                try: f(b, l, d); TOT['adim'].append('ok %s %s %s' % (f.__name__, l, d))
                except Exception as e: TOT['adim'].append('HATA %s %s %s: %s' % (f.__name__, l, d, str(e)[:300]))
                print(TOT['adim'][-1], flush=True)
    b.close()
for k in ('err', 'tr', 'cut', 'miss'):
    print('==', k, len(TOT[k]))
    for t, w in TOT[k].items(): print('  ', t, w if k != 'miss' else ''.join(sorted(set(w)))[:12])
(OUT / 'tur.json').write_text(json.dumps(TOT, ensure_ascii=False, indent=1))
