exec((HERE / "tur_gun.py").read_text(encoding="utf-8"))
KEY='fdCoin'; OLD=300; IDS=['gol','mac','kazan']; FIRST=60; BACK=60; DAYS=[]; VAL="()=>coins()"
_P=P
class P(_P):
    def __init__(s,b,l,d,key=None,sv=None,init=''): super().__init__(b,l,d,key,sv,("" if key is None else "if(!localStorage.fdDay){localStorage.setItem('fdDay',JSON.stringify('Mon Dec 21 2026'));localStorage.setItem('fdHow','1')}")+init)
def READY(g): g.p.wait_for_selector('#flixIntro',state='detached'); g.ev("()=>{store.set('fdHow',1);if(!store.get('fdCoach',null))store.set('fdCoach',COACH);document.querySelectorAll('.sheet').forEach(x=>x.remove());home()}"); time.sleep(1.2)
def FIRSTDO(g): g.ev("()=>{const list=squad('2324','GAL'),xi=bestXI(list);const M=newMatch({season:'2324',h:'GAL',a:'BEŞ',you:'h',seed:7,xi,bench:benchFor(list,xi)});quickMatch0('2324','GAL','BEŞ')}"); time.sleep(3); g.ev("()=>{document.querySelectorAll('.sheet').forEach(x=>x.remove());if(!LIVE)LIVE={M:{o:{you:'h'},gh:1,ga:0}};else{const M=LIVE.M,y=M.o.you;y==='h'?M.gh++:M.ga++}goalFx('GAL','İcardi',true)}")
def MENU(g): g.ev("()=>{LIVE=null;document.querySelectorAll('.sheet').forEach(x=>x.remove());home()}")
def KART(g):
    g.ev("""()=>{const list=squad('2324','GAL'),xi=bestXI(list),M=simToEnd(newMatch({season:'2324',h:'GAL',a:'BEŞ',you:'h',seed:7,xi,bench:benchFor(list,xi)}));M.gh=4;M.ga=0;M.dec=[{m:46,t:'Hücuma geç',pts:71}];document.querySelectorAll('.sheet').forEach(x=>x.remove());resultScreen({M,real:RESULTS['2324'].res['GAL-BEŞ'],title:'Hafta 12 · 2023-24',onNext:home})}"""); time.sleep(1.8); g.tap('#rDare')
