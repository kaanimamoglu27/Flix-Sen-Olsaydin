"""First start, first success, welcome back, gift, season, shop shortcut. Uses class P of tur.py."""
S0="window.__flixGunShift=%d;"
def shift(iso):  # clock of the new part only
    import datetime; d=datetime.datetime.fromisoformat(iso+'T10:00:00+00:00').timestamp()*1000; return int(d-time.time()*1000)
def G(g): return g.ev("()=>FlixGun._()")
def yeni(b,l,d):
    g=P(b,l,d,None,None,S0%shift('2027-01-05')); g.ready(); time.sleep(2); g.scan('01-ilk'); assert G(g).get('old') in (None,0),G(g)
    assert g.ev("()=>!document.querySelector('.fgb')"),'panel before first game'
    g.ev("()=>document.querySelector('.fgp').click()"); time.sleep(.7); g.scan('02-adimlar'); g.box(); time.sleep(.6)
    g.first(); g.p.wait_for_selector('.fgc div',timeout=90000,state='attached'); time.sleep(.7); g.scan('03-ilk-basari'); time.sleep(3.2); assert g.ev("()=>!document.querySelector('.fgc')")
    g.ev("()=>{for(const s of %s)FlixGun.step(s,99);FlixGun.round()}"%json.dumps(IDS)); g.menu(); g.p.wait_for_selector('.fgb',timeout=30000); time.sleep(.6); g.scan('04-uc-adim'); v=g.val(); g.box(); time.sleep(.9); assert g.val()-v==FIRST,('gift',v,g.val())
    if DAYS:
        g.p.wait_for_selector('.fgb',timeout=15000); time.sleep(.6); g.scan('05-gunun-hediyesi'); v=g.val(); g.box(); time.sleep(.9); assert g.val()-v==DAYS[0],('day',v,g.val())
    time.sleep(1.5); assert g.ev("()=>!document.querySelector('.fgb')"),'extra panel'; g.scan('06-donem'); g.ev("()=>document.querySelector('.fgp').click()"); time.sleep(.6); g.scan('07-donem-pencere'); g.box(); time.sleep(.5)
    assert g.ev("()=>FlixGun._().fin")==1; g.end()
def donen(b,l,d):
    g=P(b,l,d,KEY,OLD,S0%shift('2027-04-01')+"if(!localStorage.getItem('flix_gun_v1'))localStorage.setItem('flix_gun_v1',JSON.stringify({old:1,st:{},rounds:9,last:Date.now()+__flixGunShift-9*864e5}));"); g.ready(); g.p.wait_for_selector('.fgb',timeout=30000); time.sleep(.6); g.scan('10-hosgeldin'); v=g.val(); g.box(); time.sleep(.9); assert g.val()-v==BACK,(v,g.val()); time.sleep(3.5)
    assert g.ev("()=>!document.querySelector('.fgb')"); assert g.ev("()=>document.querySelector('.fgp').hidden"),'season pill outside a season'; assert g.ev("()=>!document.querySelector('.fgs')"); g.scan('11-donem-disi'); g.end()
def eski(b,l,d): # updated from the version in the store: no first steps, no gift for being new
    g=P(b,l,d,KEY,OLD,S0%shift('2027-04-20')); g.ready(); time.sleep(3); assert G(g).get('old')==1,G(g)
    g.scan('12-eski-oyuncu'); g.end()
def donemler(b,l,d):
    for q,iso in (('yaz','2027-07-10'),('sonbahar','2027-10-20')):
        g=P(b,l,d,KEY,OLD,S0%shift(iso)); g.ready(); time.sleep(1); g.ev("()=>{FlixGun._().seenDay=1}"); 
        if g.ev("()=>!!document.querySelector('.fgb')"): g.box()
        time.sleep(3); g.scan('13-'+q); g.end()
def kart(b,l,d):
    if d=='se': return
    g=P(b,l,d,KEY,OLD,S0%shift('2027-01-05')); g.ready(); g.kart(); g.card('donem'); g.end()
class P(P):
    def ready(s): s.p.wait_for_function("()=>window.FlixGun&&FlixGun._()&&FlixGun._().last",timeout=60000); READY(s)
    def box(s): time.sleep(.3); s.ev("()=>{const b=document.querySelector('.fgb button');if(!b)throw new Error('kutu yok');b.click()}")
    def val(s): return s.ev(VAL)
    def first(s): FIRSTDO(s)
    def menu(s): MENU(s)
    def kart(s): KART(s)
READY=lambda g:None
STEPS=[yeni,donen,eski,donemler,kart]
