#!/usr/bin/env bash
# Test only: installs the APK on the emulator, waits for the test script to open the share sheet, takes screenshots.
set -u; PKG=$1; OUT=$2; mkdir -p "$OUT"; APK=$(ls app/android/app/build/outputs/apk/debug/*.apk | head -1)
adb install -r "$APK"; adb shell settings put secure immersive_mode_confirmations confirmed; adb logcat -c
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
for i in 1 2 3 4 5 6; do sleep 20; adb exec-out screencap -p > "$OUT/android-$i.png"; done
adb logcat -d | grep -E "Capacitor|FATAL|AndroidRuntime|FileProvider" | cut -c1-300 | grep -v "Loading app\|Handling local" | tail -80 > "$OUT/android_log.txt"
adb shell dumpsys activity activities | grep -E "ResumedActivity|topResumed" > "$OUT/android_top.txt"; adb shell pidof "$PKG" > "$OUT/android_pid.txt"; cat "$OUT/android_top.txt"; true
