#!/usr/bin/env bash
# Runs on a booted Android emulator: installs the debug APK, opens the game, taps a few times, takes screenshots
# into app/smoke/ and fails when the app crashed or is no longer running.
set -u
PKG=$(python3 -c "import json;print(json.load(open('capacitor.config.json'))['appId'])")
APK=$(ls android/app/build/outputs/apk/debug/*.apk | head -1)
OUT=smoke; mkdir -p "$OUT"
adb install -r "$APK" || { echo "::error::install failed"; exit 1; }
# a fresh emulator covers the game with the one-time "Viewing full screen" hint; mark it as already seen
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
shot() { adb exec-out screencap -p > "$OUT/$1.png"; echo "screenshot $1 ($(stat -c %s "$OUT/$1.png") bytes)"; }
size=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1); W=${size%x*}; H=${size#*x}
echo "package $PKG, screen ${W}x${H}"
sleep 35; adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1; sleep 2; shot 1-acilis
tap() { adb shell input tap $((W*$1/100)) $((H*$2/100)); }
tap 50 50; sleep 7; shot 2-orta-dokunus
tap 50 75; sleep 7; shot 3-alt-dokunus
tap 50 71; sleep 7; shot 4-onay-dokunus
tap 50 50; sleep 4; tap 30 60; sleep 4; tap 70 60; sleep 6; shot 5-oyun
adb logcat -d > "$RUNNER_TEMP/logcat.txt" 2>/dev/null
grep -E "Capacitor/Console|chromium.*CONSOLE" "$RUNNER_TEMP/logcat.txt" | cut -c1-400 | tail -80 > "$OUT/console.txt"
echo "--- game console (last lines) ---"; tail -40 "$OUT/console.txt"
PID=$(adb shell pidof "$PKG" | tr -d '\r')
echo "--- app process: ${PID:-none}"
if grep -A6 "FATAL EXCEPTION" "$RUNNER_TEMP/logcat.txt" | grep -q "$PKG"; then
  echo "::error::The app crashed"; grep -A30 "FATAL EXCEPTION" "$RUNNER_TEMP/logcat.txt" | head -70; exit 1; fi
[ -n "$PID" ] || { echo "::error::The app is not running after the test"; exit 1; }
echo "SMOKE OK"
