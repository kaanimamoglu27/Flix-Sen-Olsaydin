# Flix Sen Olsaydın

Hocanın yerine geç, kararını ver, gerçekte ne olduğunu gör.

- **Oyna (Safari / tarayıcı):** https://kaanimamoglu27.github.io/Flix-Sen-Olsaydin/
- **Çember** artık kendi reposunda: kaanimamoglu27/Flix-Cember. Bu repo sadece Flix Sen Olsaydın içindir.
- **Eski sürümler:** [`eski/`](eski/) klasöründe (v2 … v30)
- **iOS uygulaması (TestFlight):** [flix-kick-up/direktor/app](https://github.com/kaanimamoglu27/flix-kick-up/tree/main/direktor/app) · yükleme rehberi: [TESTFLIGHT_REHBERI.md](https://github.com/kaanimamoglu27/flix-kick-up/blob/main/TESTFLIGHT_REHBERI.md)
- **Canlı veri:** `flix-kick-up/tools/direktor-live.mjs`, GitHub Actions ile 20 dakikada bir çalışır (flix-kick-up reposunda `.github/workflows/direktor-live.yml`) ve flix-kick-up `gh-pages` dalındaki `direktor/live.json` dosyasını günceller. "Bu haftanın maçları" bu veriden her hafta kendiliğinden kurulur.

## 1.5 (2026-12-24)
Dal `guncelleme-indirme`: 1.4 (aşağıda) + yorum penceresi yaması + bu sürüm. Mağazaya gönderilmedi.
- **"Ben hocası olsaydım" kartı:** her sonuç ekranının sağ üstünde **Arkadaşına sor**. Biten maçtan 1080x1350 bir maç afişi çizilir: senin skorun, gerçek skor, oyundaki takım adları ve formalar (gerçek arma ve fotoğraf yok), en yüksek puanlı kararın ve hocanın yüzü. Telefonun paylaşım penceresi açılır (`@capacitor/filesystem` + `@capacitor/share`), web'de kart iner. Paylaşana ödül yok. Kod: `index.html` içinde `dareReady` / `dareDraw`; köprü `app/native/flix-share.js` (web için aynısı `index.html` içinde, `build_www.py` iki kopyanın aynı olduğunu denetler).
- **Mağaza:** elle yazılmış "+%20", "En çok alınan", "%50 ucuz" etiketleri kalktı; "%39 fazla", "En avantajlı" ve arşivdeki "tek tek almaktan %.. ucuz" o anki fiyatlardan hesaplanır. Mağazanın fiyat vermediği paket gösterilmez (önce "…" yazıyordu): Google Play'de ürün olmadığı için yalnızca oynayarak ve reklamla coin kazanma yazar. Coin yetmezse kaç coin eksik olduğu yazılır. Ürünler ve fiyatlar değişmedi.
- **Uzun uyarılar** (örneğin "Satın alımlar kontrol ediliyor…") 64 punto tek satırda ekrandan taşıyordu; artık sığıyor ve daha uzun kalıyor.
- **Android reklamları:** gerçek AdMob kimlikleri `app/native/ads-config.js` içinde (1.4'te eklendi). Play'deki 1.3.3 paketi bunlar olmadan derlenmişti, test reklamı gösteriyor; 1.5 ile düzelir. `python3 app/tools/ads_audit.py` ve Android iş akışının günlüğü ("AdMob app id") gösterir.
- **Yorum penceresi:** `app/native/flix-review.js`; gerçek maç sonuçları da sayılır.
- **App Store dili:** `app/tools/ios_langs.py` projeye `tr.lproj` ve `PrivacyInfo.xcprivacy` ekler. Arayüz yalnızca Türkçe olduğu için liste de yalnızca Türkçe.
- Sürüm 1.5 bütün iş akışlarının varsayılanı.
- **Test:** `guncelleme-indirme-test` dalı, sonuçlar `guncelleme-indirme-sonuc` dalında.

## 1.4 (2026-12-12)
- **Müzik ve yeni sesler:** bip sesleri kalktı. Stadyum orgu, kanun ve davulla on zamanlı bir curcuna; menü, kariyer ofisi, maç ve karar anı için ayrı parça. Tribün sesi olduğu gibi duruyor. Kod: `index.html` içinde ilk `<script>` (motor + `SEN_KIT`) ve `beep()`.
- Ana ekranın altında **Ses** ve **Müzik** düğmeleri (maçta "Bağır" menüsünde de var).
- **Donma düzeldi:** "Geri al · reklam" reklam yokken ya da yarıda kapatılınca maçı kilitliyordu; artık karar penceresi açık kalıyor, hak da yanmıyor.
- Sonuç ekranının düğmeleri ilk 1 saniye kilitli.
- Henüz olmayan ligler (1. Lig, Premier Lig, La Liga) "Yakında" diye fiyatıyla gösterilmiyor.

## Nasıl oynanır
1. **Hemen oyna** ile bu haftanın gerçek Süper Lig maçını aç, hangi takımın hocası olacağını seç.
2. Üstte maç canlı oynanır. 30, 46, 60, 70 ve 80. dakikalarda oyun durur, altta karar kartları açılır.
3. Bir kart seç (oyuncu değiştir, hücuma geç, kapan ya da devam) ve **Kararı ver**e bas. Kartın altındaki yüzdeler gol şansını ve gol yeme riskini gösterir.
4. Takımın karşı karşıya kalınca nişangah çıkar: boş köşedeyken ekrana dokun.
5. Maç bitince skorun gerçek skorla karşılaştırılır. Gerçek hocadan iyi sonuç alırsan ekstra yıldız ve Flix Coin kazanırsın.

Oyun ilk açılışta bu adımları kısa bir ekranla anlatır, ana ekrandaki **Nasıl oynanır?** ile tekrar açılır.

## Klasörler
- `index.html`: oyun (tek dosya, her şey içinde)
- `eski/`: önceki sürümler
- iOS uygulaması ve canlı veri flix-kick-up reposunda (`direktor/app/`, `direktor/live.json`).

## Modlar
- **Kariyer:** 2010-11'den bugüne bir sezon ve takım seç, sadece maçları yönet: kadro, taktik ve maç içi kararlar. Transfer ve kulüp işleri yok.
- **Gerçek maçlar:** bu haftanın Süper Lig maçları ve efsane maçlar. Gerçek hocanın kararlarıyla kendi kararlarını karşılaştır.
- **Canlı bülten:** Avrupa ve Türkiye'den maçlar, skor tahmini, biten maçı yönetme.
- **Online düello:** arkadaşınla aynı maçı yönet.

## Yasal Bilgiler / Legal & Information (2026-11-09)

Ayarlar'da (Sen Olsaydın'da ana ekranın altında) **Yasal Bilgiler** ve **Hakkında** düğmeleri var. Panel TR/EN, dili cihaz diline göre seçer, üstteki TR/EN ile değişir.
Belgeler flixtoysofficial.com'daki resmi sayfalar; uygulamada Safari'de, web'de yeni sekmede açılır (oyun içinde WebView yok). İnternet yoksa uyarı ve adres gösterilir.
Hakkında: geliştiriciler, %50/%50 telif sahipliği, yayıncı FLIX TOYS, destek e-postası, açık kaynak bileşenler.
Kod oyunun içinde tek bir `<script>/* FLIX legal */` bloğu (FlixLegal), düğmeler `data-flixlegal="legal|about"`. Oynanış, reklam, satın alma ve kayıtlar değişmedi.
