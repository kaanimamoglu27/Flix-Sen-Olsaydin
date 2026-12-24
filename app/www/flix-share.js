/* FLIX share card bridge. The game draws a 1080x1350 canvas and calls FlixShare.send(canvas, {game, text}).
   App: the picture is written to the cache folder and goes to the phone's own share sheet (@capacitor/filesystem + @capacitor/share).
   Web: the browser's share window, or a download. Rules: nothing is given for sharing (App Store 3.2.2, Google Play incentives),
   the card shows only what the player really did, and nothing about the player.
   Returns 'sent', 'cancelled', 'saved' (web download), 'busy' or 'failed'. Never throws. */
(function () {
  const Cap = window.Capacitor, native = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  const LINK = 'https://www.flixgamestudios.com/indir/';   // one address for everybody: opens the App Store or Google Play
  let busy = false;
  async function send(cv, o) {
    if (busy) return 'busy'; busy = true;
    const text = o.text + ' ' + LINK + o.game + '/', name = 'flix-' + o.game + '.png';
    try {
      if (native) {
        const P = Cap.Plugins || {}; if (!P.Filesystem || !P.Share) return 'failed';
        const f = await P.Filesystem.writeFile({path: name, data: cv.toDataURL('image/png').split(',')[1], directory: 'CACHE'});
        await P.Share.share({title: o.title || 'Flix', text, dialogTitle: o.title || 'Flix', files: [f.uri]}); return 'sent';
      }
      const blob = await new Promise(r => cv.toBlob(r, 'image/png')), file = new File([blob], name, {type: 'image/png'});
      if (navigator.canShare && navigator.canShare({files: [file]})) { await navigator.share({files: [file], text}); return 'sent'; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'saved';
    } catch (e) { const m = String((e && (e.name + ' ' + e.message)) || e); if (/abort|cancel/i.test(m)) return 'cancelled'; console.warn('share', m); return 'failed'; }
    finally { busy = false; }
  }
  window.FlixShare = {send, link: g => LINK + g + '/'};
})();
