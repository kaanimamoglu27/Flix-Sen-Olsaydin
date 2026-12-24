// Test only: in the simulator / emulator a match result is opened, then the real share sheet
(() => { const ev = (f, t) => setTimeout(() => { try { f(); } catch (e) { console.error('TEST', e && e.message); } }, t);
  ev(() => { store.set('fdHow', 1); store.set('fdCoach', COACH); document.querySelectorAll('.sheet').forEach(x => x.remove()); home(); }, 14000);
  ev(() => { const list = squad('2324', 'GAL'), xi = bestXI(list), M = simToEnd(newMatch({season: '2324', h: 'GAL', a: 'FEN', you: 'h', seed: 5, xi, bench: benchFor(list, xi)})); M.dec = [{m: 70, t: 'Hücuma geç', pts: 81}];
    resultScreen({M, real: RESULTS['2324'].res['GAL-FEN'], title: 'Hafta 37 · 2023-24', onNext: home, onAgain: home}); }, 20000);
  ev(() => { console.log('TEST share button'); $('#rDare').click(); }, 32000);
  const s = FlixShare.send; FlixShare.send = (...a) => s(...a).then(r => { console.log('TEST share result ' + r); return r; }); })();
