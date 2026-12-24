"""Shared by ios_setup.py: adds <lang>.lproj/InfoPlist.strings and PrivacyInfo.xcprivacy to the fresh Capacitor Xcode project.
The App Store lists an app's languages from the .lproj folders inside the app, not from CFBundleLocalizations: without them
the store page shows a single language. Same code as Paty (which the store lists in all its languages)."""
import plistlib, re
PHOTO = {'tr': 'Paylaşım kartını fotoğraflarına kaydetmek için kullanılır.', 'en': 'This is used to save your card to your photos.',
         'es': 'Se usa para guardar tu tarjeta en tus fotos.', 'zh-Hans': '用于将您的分享卡片保存到照片中。', 'ar': 'يُستخدم هذا لحفظ بطاقتك في صورك.',
         'fr': 'Cela sert à enregistrer votre carte dans vos photos.', 'de': 'Damit wird deine Karte in deinen Fotos gespeichert.'}
ATT = {'tr': 'Reklamları sana daha uygun göstermek için kullanılır. Hayır dersen oyun aynı şekilde çalışır.',
       'en': 'This is used to show you more relevant ads. If you say no, the game works exactly the same.',
       'es': 'Se usa para mostrarte anuncios más relevantes. Si dices que no, el juego funciona exactamente igual.',
       'zh-Hans': '用于向您展示更相关的广告。如果您选择不允许，游戏的运行方式完全相同。', 'ar': 'يُستخدم هذا لعرض إعلانات أكثر ملاءمة لك. إذا رفضت، تعمل اللعبة بالطريقة نفسها تمامًا.',
       'fr': 'Cela sert à vous montrer des publicités plus pertinentes. Si vous refusez, le jeu fonctionne exactement de la même façon.',
       'de': 'Damit wird dir passendere Werbung angezeigt. Wenn du ablehnst, funktioniert das Spiel genau gleich.'}
def write_files(app_dir, langs, names):
    """app_dir: ios/App/App. langs: only the languages the game really has. names: {lang: name under the icon}."""
    for l in langs:
        d = app_dir / ('%s.lproj' % l); d.mkdir(exist_ok=True); esc = lambda t: t.replace('\\', '\\\\').replace('"', '\\"')
        (d / 'InfoPlist.strings').write_text('"NSUserTrackingUsageDescription" = "%s";\n"NSPhotoLibraryAddUsageDescription" = "%s";\n"CFBundleDisplayName" = "%s";\n' % (esc(ATT[l]), esc(PHOTO[l]), esc(names[l])), encoding='utf-8')
    p = app_dir / 'PrivacyInfo.xcprivacy'
    if not p.exists():
        with open(p, 'wb') as f: plistlib.dump({'NSPrivacyTracking': False, 'NSPrivacyTrackingDomains': [], 'NSPrivacyCollectedDataTypes': [], 'NSPrivacyAccessedAPITypes': [
            {'NSPrivacyAccessedAPIType': 'NSPrivacyAccessedAPICategoryUserDefaults', 'NSPrivacyAccessedAPITypeReasons': ['CA92.1']},
            {'NSPrivacyAccessedAPIType': 'NSPrivacyAccessedAPICategoryFileTimestamp', 'NSPrivacyAccessedAPITypeReasons': ['C617.1']}]}, f)
def plist(pl, langs):
    """langs[0] is the development language."""
    pl['NSPhotoLibraryAddUsageDescription'] = PHOTO[langs[0]]; pl['CFBundleDevelopmentRegion'] = langs[0]; pl['CFBundleLocalizations'] = list(langs)
def project(s, langs):
    """s: text of project.pbxproj, returns the new text. Safe to run twice."""
    if 'FA11C0DE0000000000000002' not in s:
        ids = {l: 'FA11C0DE00000000000001%02d' % i for i, l in enumerate(langs)}
        build = ('\t\tFA11C0DE0000000000000001 /* InfoPlist.strings in Resources */ = {isa = PBXBuildFile; fileRef = FA11C0DE0000000000000002 /* InfoPlist.strings */; };\n'
                 '\t\tFA11C0DE0000000000000003 /* PrivacyInfo.xcprivacy in Resources */ = {isa = PBXBuildFile; fileRef = FA11C0DE0000000000000004 /* PrivacyInfo.xcprivacy */; };\n')
        refs = ''.join('\t\t%s /* %s */ = {isa = PBXFileReference; lastKnownFileType = text.plist.strings; name = "%s"; path = "%s.lproj/InfoPlist.strings"; sourceTree = "<group>"; };\n' % (i, l, l, l) for l, i in ids.items())
        refs += '\t\tFA11C0DE0000000000000004 /* PrivacyInfo.xcprivacy */ = {isa = PBXFileReference; lastKnownFileType = text.xml; path = PrivacyInfo.xcprivacy; sourceTree = "<group>"; };\n'
        var = '\t\tFA11C0DE0000000000000002 /* InfoPlist.strings */ = {\n\t\t\tisa = PBXVariantGroup;\n\t\t\tchildren = (\n' + ''.join('\t\t\t\t%s /* %s */,\n' % (i, l) for l, i in ids.items()) + '\t\t\t);\n\t\t\tname = InfoPlist.strings;\n\t\t\tsourceTree = "<group>";\n\t\t};\n'
        def ins(s, mark, text, after=True):
            k = s.find(mark)
            if k < 0: raise RuntimeError('project.pbxproj: %r not found' % mark)
            k += len(mark) if after else 0; return s[:k] + text + s[k:]
        s = ins(s, '/* Begin PBXBuildFile section */\n', build); s = ins(s, '/* Begin PBXFileReference section */\n', refs)
        if '/* Begin PBXVariantGroup section */\n' in s: s = ins(s, '/* Begin PBXVariantGroup section */\n', var)
        else: s = ins(s, '/* Begin XCBuildConfiguration section */', '/* Begin PBXVariantGroup section */\n' + var + '/* End PBXVariantGroup section */\n\n', after=False)
        for rx, line in ((r'/\* App \*/ = \{\s*isa = PBXGroup;\s*children = \(\n', '\t\t\t\tFA11C0DE0000000000000002 /* InfoPlist.strings */,\n\t\t\t\tFA11C0DE0000000000000004 /* PrivacyInfo.xcprivacy */,\n'),
                         (r'isa = PBXResourcesBuildPhase;\s*buildActionMask = \d+;\s*files = \(\n', '\t\t\t\tFA11C0DE0000000000000001 /* InfoPlist.strings in Resources */,\n\t\t\t\tFA11C0DE0000000000000003 /* PrivacyInfo.xcprivacy in Resources */,\n')):
            m = re.search(rx, s)
            if not m: raise RuntimeError('project.pbxproj: %s not found' % rx)
            s = s[:m.end()] + line + s[m.end():]
    m = re.search(r'knownRegions = \(([^)]*)\);', s)
    if m:
        have = [x.strip().strip('"') for x in m.group(1).split(',') if x.strip()]; want = have + [l for l in langs if l not in have]
        s = s[:m.start()] + 'knownRegions = (\n' + ''.join('\t\t\t\t"%s",\n' % x for x in want) + '\t\t\t);' + s[m.end():]
    return s
