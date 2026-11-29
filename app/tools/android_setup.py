#!/usr/bin/env python3
"""Prepares the Android project after `npx cap add android` / `npx cap sync android`.
- AdMob app id in AndroidManifest.xml (the AdMob SDK crashes at launch without it). The id comes from env ADMOB_ANDROID_APP_ID
  or ANDROID_APP_ID in ads-config.js; when neither is a real id, Google's TEST app id is used (test ads only).
- orientation as on iOS (landscape when the iOS setup script allows only landscape, portrait otherwise),
  version name and code from env APP_VERSION / BUILD_NUMBER
- full screen: status and navigation bars hidden (swipe from the edge shows them briefly), black behind the game
- launcher icon from the store icon (icon-1024.png): legacy icons and the adaptive-icon foreground"""
import json, os, pathlib, re
from PIL import Image
app = pathlib.Path(__file__).resolve().parent.parent
main = app / 'android' / 'app' / 'src' / 'main'
cfg = ''
for p in (app / 'www' / 'ads-config.js', app / 'native' / 'ads-config.js'):
    if p.exists(): cfg = p.read_text(encoding='utf-8'); break
m = re.search(r"\bANDROID_APP_ID:\s*'([^']*)'", cfg)
app_id = (os.environ.get('ADMOB_ANDROID_APP_ID') or (m.group(1) if m else '')).strip()
if not re.fullmatch(r'ca-app-pub-\d{16}~\d{10}', app_id):
    app_id = 'ca-app-pub-3940256099942544~3347511713'; print('AdMob: no real Android app id, using the TEST app id')
mf = main / 'AndroidManifest.xml'; s = mf.read_text(encoding='utf-8')
if 'com.google.android.gms.ads.APPLICATION_ID' not in s:
    s = s.replace('</application>', '    <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="%s"/>\n    </application>' % app_id, 1)
ios = ''.join(q.read_text(encoding='utf-8') for q in sorted((app / 'tools').glob('ios_*.py')))
o = re.search(r"UISupportedInterfaceOrientations'\]\s*=\s*([^\n]*)", ios); o = o.group(1) if o else ''
if 'land' in o and 'Landscape' not in o: o = ios   # the list sits in a variable (land = [...])
orient = 'sensorLandscape' if 'Landscape' in o and 'OrientationPortrait' not in o else 'portrait'
if 'android:screenOrientation' not in s:
    s = s.replace('<activity', '<activity android:screenOrientation="%s"' % orient, 1)
mf.write_text(s, encoding='utf-8')
pkg = json.load(open(app / 'capacitor.config.json', encoding='utf-8'))['appId']
act = main / 'java' / pathlib.Path(*pkg.split('.')) / 'MainActivity.java'
act.parent.mkdir(parents=True, exist_ok=True)
act.write_text('''package %s;

import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        hideBars();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    private void hideBars() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }
}
''' % pkg, encoding='utf-8')
st = main / 'res' / 'values' / 'styles.xml'; x = st.read_text(encoding='utf-8')
if 'android:windowBackground' not in x.split('AppTheme.NoActionBar"', 1)[-1].split('</style>', 1)[0]:
    head, tail = x.split('AppTheme.NoActionBar"', 1); body, rest = tail.split('</style>', 1)
    x = head + 'AppTheme.NoActionBar"' + body + '    <item name="android:windowBackground">@android:color/black</item>\n    </style>' + rest
    st.write_text(x, encoding='utf-8')
g = app / 'android' / 'app' / 'build.gradle'; t = g.read_text(encoding='utf-8')
t = re.sub(r'versionCode \d+', 'versionCode %d' % int(os.environ.get('BUILD_NUMBER') or 1), t, count=1)
t = re.sub(r'versionName "[^"]*"', 'versionName "%s"' % (os.environ.get('APP_VERSION') or '1.0'), t, count=1)
g.write_text(t, encoding='utf-8')
src = next((p for p in (app / 'store' / 'icon-1024.png', app.parent / 'store' / 'icon-1024.png') if p.exists()), None)
if src:
    icon = Image.open(src).convert('RGBA')
    for d, px in (('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)):
        out = main / 'res' / ('mipmap-' + d); out.mkdir(parents=True, exist_ok=True)
        small = icon.resize((px, px), Image.LANCZOS); small.save(out / 'ic_launcher.png'); small.save(out / 'ic_launcher_round.png')
        side = px * 108 // 48; inner = side * 72 // 108   # the adaptive icon shows the middle 72 of 108 dp
        fg = Image.new('RGBA', (side, side), (0, 0, 0, 0)); fg.paste(icon.resize((inner, inner), Image.LANCZOS), ((side - inner) // 2, (side - inner) // 2)); fg.save(out / 'ic_launcher_foreground.png')
    r, gg, b, _ = icon.getpixel((40, 40))
    (main / 'res' / 'values' / 'ic_launcher_background.xml').write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#%02X%02X%02X</color>\n</resources>\n' % (r, gg, b), encoding='utf-8')
else: print('Android: no store icon found, the default Capacitor icon stays')
print('Android: AdMob app id', app_id, '| version', os.environ.get('APP_VERSION'), 'code', os.environ.get('BUILD_NUMBER'), '| icon', src, '| orientation', orient)
