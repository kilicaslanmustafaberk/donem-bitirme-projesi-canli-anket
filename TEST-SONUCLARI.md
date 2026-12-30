# Test Sonuçları (Parça 8)

Testler 2 Aralık 2026'da yapıldı. Uygulama bilgisayarda çalıştırıldı (`npm start`), tarayıcıda gerçek öğretmen ve öğrenci sayfaları açıldı. Kalabalık sınıf ve hile denemeleri için sayfa içinden ayrı Socket.IO bağlantıları ("sahte öğrenciler") açıldı. Telefon testi Parça 7'de gerçek bir telefonla yapıldı.

Bu tablo teknik rapordaki "Test" bölümünde kullanılacak.

## 1. Oda açma ve katılım

| No | Durum | Beklenen | Gerçekleşen | Sonuç |
|---|---|---|---|---|
| 1 | Öğretmen "Oda aç"a basar | 4 haneli kod ve QR kod çıkar | Kod 4 kutuda, QR altında çıktı | Geçti |
| 2 | Yanlış oda koduyla katılma | "Böyle bir oda yok" uyarısı | Uyarı çıktı | Geçti |
| 3 | Ad boş ya da sadece boşluk | "Lütfen adını yaz." | Uyarı çıktı | Geçti |
| 4 | 21 karakterlik ad (sayfa sınırı atlatılarak) | Sunucu reddeder | "Ad en fazla 20 karakter olabilir." | Geçti |
| 5 | Odada olan adla katılma ("ayşe" / "Ayşe") | "Bu ad odada zaten var." | Uyarı çıktı | Geçti |
| 6 | Türkçe büyük harfli ad ("İSMAİL" varken "ismail") | Aynı ad sayılır, reddedilir | **İlk denemede ikisi de girdi (hata).** Düzeltmeden sonra reddedildi | Düzeltildi |
| 7 | KVKK kutusu işaretlenmeden katılma | Sayfa ve sunucu reddeder | İkisi de reddetti | Geçti |
| 8 | QR'dan gelince (`?kod=4881`) | Kod kutusu dolu gelir | Dolu geldi (gerçek telefonla da denendi) | Geçti |
| 9 | Oy verdikten sonra sayfayı yenileme | Form çıkmadan odaya ve soruya dönülür | Döndü, "zaten oy verdin" görünümü geldi | Geçti |
| 10 | "Odadan çık" | Form açılır, öğretmen listesinden silinir, yenileyince geri dönmez | Hepsi oldu | Geçti |
| 11 | Öğretmen sayfayı kapatır | Öğrencilere "Oda kapandı", oda koduyla tekrar girilemez | İkisi de oldu | Geçti |

## 2. Öğretmenin "Çıkar" düğmesi

| No | Durum | Beklenen | Gerçekleşen | Sonuç |
|---|---|---|---|---|
| 12 | "Çıkar"a basıp onay penceresinde vazgeçme | Kimse çıkarılmaz | Onay penceresi "Mehmet odadan çıkarılsın mı?" dedi, liste değişmedi | Geçti |
| 13 | "Çıkar"a basıp onaylama | Sadece o öğrenci çıkar, sayı azalır | Ayşe çıktı (3 → 2 kişi), diğerlerine haber gitmedi | Geçti |
| 14 | Çıkarılan öğrencinin ekranı | Form açılır, "Öğretmen seni odadan çıkardı.", ad ve kod dolu | Öyle oldu, oturum kaydı silindi | Geçti |
| 15 | Çıkarılan öğrenci F12 ile oy göndermeye çalışır | Reddedilir | "Odada değilsin." | Geçti |
| 16 | Çıkarıldıktan sonra yeni soru gönderilir | Çıkarılan öğrenciye hiçbir şey gitmez | Hiçbir olay almadı | Geçti |
| 17 | Çıkarılan öğrenci sayfayı yeniler | Odaya kendiliğinden dönmez | Form açıldı | Geçti |
| 18 | Çıkarılan öğrenci kodu elle yazıp tekrar katılır | Katılabilir (Parça 3 kararı) | Katıldı, aktif soruyu gördü | Geçti |
| 19 | Bir öğrenci F12 ile başka öğrenciyi çıkarmaya çalışır | Sunucu yok sayar | Kimse çıkarılmadı | Geçti |

## 3. Soru, oy, grafik

| No | Durum | Beklenen | Gerçekleşen | Sonuç |
|---|---|---|---|---|
| 20 | Boş soru / tek seçenek / 7 seçenek / 201 karakter soru / 101 karakter seçenek | Hepsi reddedilir | Her biri kendi uyarısıyla reddedildi | Geçti |
| 21 | Doğru işaretli seçenek boş ya da sıra dışı (99, -1) | Reddedilir | "Doğru olarak işaretlenen seçenek boş olamaz." | Geçti |
| 22 | Öğrenci F12 ile soru göndermeye / cevabı göstermeye çalışır | Reddedilir | "Önce oda açmalısın." | Geçti |
| 23 | Aynı öğrenci ikinci kez oy verir (F12 ile de) | Reddedilir | "Bu soruya zaten oy verdin." | Geçti |
| 24 | Oy vermeyen öğrenci sonuç alır mı? | Almaz | 0 sonuç paketi | Geçti |
| 25 | Oy verince grafik | Herkesin ekranında sayfa yenilenmeden değişir | 4 ekranda aynı anda değişti | Geçti |
| 26 | 25 kişilik sınıfta 23 doğru oy | Grafik 23 gösterir | "B şıkkı (23)" | Geçti |

## 4. Puan tablosu

| No | Durum | Beklenen | Gerçekleşen | Sonuç |
|---|---|---|---|---|
| 27 | Öğrenciye giden soruda doğru cevap var mı? | Yok (cevap gösterilene kadar) | `dogruSecenekId: null` | Geçti |
| 28 | Doğru cevap sırasına göre puan | 100, 95, 90 ... | 1. doğru 100, 2. doğru 95, 3. doğru 90 | Geçti |
| 29 | 20. doğrudan sonrakiler | En az 5 puan | 20., 21., 22., 23. doğru: hepsi 5 puan | Geçti |
| 30 | Eşit puanlılar | Aynı sırayı alır | 5 puanlı 4 kişi hep birlikte 20. | Geçti |
| 31 | Yanlış cevap / oy vermeme | 0 puan | 0 puan, ikisi de 24. sırada | Geçti |
| 32 | Cevap gösterilmeden öğrenciye tablo gider mi? | Gitmez | 0 tablo paketi | Geçti |
| 33 | 10 kişiden sonra gelen öğrenci | İlk 10 + "Senin sıran: 24. (0 puan)" | Öyle göründü | Geçti |
| 34 | Tabloda başkalarının tarayıcı kimliği sızar mı? | Sızmaz | Pakette kimlik yok | Geçti |
| 35 | Öğretmen ekranında doğru cevap (projeksiyon) | Varsayılan gizli, "Doğru cevabı gör" ile açılır | Öyle | Geçti |

## 5. Süre

| No | Durum | Beklenen | Gerçekleşen | Sonuç |
|---|---|---|---|---|
| 36 | 5 sn'lik yarışma sorusu | Süre bitince otomatik kapanır, cevap ve puanlar gösterilir | Kapandı, öğretmene "soru-kapandi" gitti | Geçti |
| 37 | Süre dolduktan sonra oy | Reddedilir | "Oylama bitti." | Geçti |
| 38 | Geçersiz süre (2, 301, "abc", 10.5) | Reddedilir | "Süre 5 ile 300 saniye arasında bir tam sayı olmalı." | Geçti |
| 39 | Soru sürerken sayfayı yenileme | Sayaç kaldığı yerden devam eder | 20 → 15'ten devam etti (Parça 6) | Geçti |

## 6. Güvenlik ve dayanıklılık

| No | Durum | Beklenen | Gerçekleşen | Sonuç |
|---|---|---|---|---|
| 40 | F12 ile bozuk mesaj: `socket.emit("odaya-katil", null)` | Sunucu çökmez | **İlk denemede SUNUCU ÇÖKTÜ (hata).** Düzeltmeden sonra 7 olaya 252 bozuk mesaj gönderildi, sunucu ayakta kaldı | Düzeltildi |
| 41 | Öğretmen bağlantısı F12 ile "odadan-cik", "odaya-katil" ya da ikinci "oda-ac" gönderir | Öğretmenin odası bozulmaz | **İlk denemede oda sahipsiz kaldı (hata).** Düzeltmeden sonra üçü de reddedildi, öğretmen soru göndermeye devam edebildi | Düzeltildi |
| 42 | Öğrenci bir odadayken başka odaya katılır | Eski odada "hayalet" kayıt kalmaz | Eski odanın listesi boşaldı | Geçti |
| 43 | Ada HTML kodu yazma (`<img src=x>`, `<b>Kalın</b>`) | Kod çalışmaz, düz yazı görünür | Düz yazı göründü, sayfada etiket oluşmadı | Geçti |
| 44 | KVKK: 14 gün önce kapanan odanın IP'leri | Silinir; 13 gün önceki silinmez | Veri tabanı kopyasında: 15 günlük 4 IP silindi, 13 günlük 2 IP kaldı | Geçti |
| 45 | IP ekranda görünür mü? | Görünmez | Hiçbir pakette ve ekranda yok | Geçti |

## 7. Görünüm

| No | Durum | Beklenen | Gerçekleşen | Sonuç |
|---|---|---|---|---|
| 46 | Telefon genişliği (375 px), öğrenci ve öğretmen sayfaları | Yana taşma yok | **Parça 7.5'te öğretmen sayfası taştı (hata).** Düzeltmeden sonra taşma yok | Düzeltildi |
| 47 | Tema düğmesi | Koyu temaya geçer, yenileyince kalır | Öyle | Geçti |
| 48 | Gerçek telefonla QR okutup katılma ve oy verme | Çalışır | Çalıştı (IP 172.20.10.1 kaydedildi) | Geçti |

## Bulunan ve düzeltilen hatalar

| Hata | Sebep | Düzeltme |
|---|---|---|
| Tek bir bozuk mesaj sunucuyu çökertiyordu (no. 40) | Sunucu gelen verinin nesne olduğunu ve cevap fonksiyonunun gönderildiğini kontrol etmiyordu | `guvenliNesne()` ve `guvenliCevap()` fonksiyonları her olayın başına eklendi |
| Öğretmen bağlantısı kendi odasını sahipsiz bırakabiliyordu (no. 41) | Olaylar bağlantının rolünü (öğretmen/öğrenci) kontrol etmiyordu | Rol kontrolleri eklendi; öğrenciyi odadan çıkarma işi tek fonksiyonda toplandı (`ogrenciyiOdadanCikar`) |
| "İSMAİL" ve "ismail" farklı kişi sayılıyordu (no. 6) | `toLowerCase()` Türkçe "İ" harfini "i" yapmıyor | `toLocaleLowerCase("tr")` kullanan `kucukHarf()` fonksiyonu |
| Telefonda öğretmen sayfası yana taşıyordu (no. 46, Parça 7.5'te) | CSS Grid sütunu grafikten daha dar olamıyordu | `minmax(0, 1fr)` ve `min-width: 0` |

## Bilinen sınırlar (hata değil, bilerek böyle)

- Aynı tarayıcının sekmeleri aynı öğrenci sayılır. Farklı tarayıcı ya da gizli pencere farklı öğrenci sayılır.
- Çıkarılan öğrenci tekrar katılabilir (Parça 3 kararı).
- Odalar sunucunun hafızasında tutulur. Sunucu yeniden başlarsa ya da öğretmen sayfayı yenilerse oda kapanır.
- Telefonlar bilgisayarla aynı Wi-Fi'da olmalı. Bazı okul ağları cihazların birbirini görmesini engelleyebilir.

## 8. Çoklu soru (test modu) - Parça 8.5

| No | Durum | Beklenen | Gerçekleşen | Sonuç |
|---|---|---|---|---|
| 49 | Test sekmesine geçme, 10 soru ekleme | Süre kendiliğinden 10 × 30 = 300 sn olur | 300 oldu | Geçti |
| 50 | 5. sorunun doğrusu işaretlenmeden başlatma | Soru numaralı uyarı | "5. soru: Doğru cevabı işaretlemelisin." | Geçti |
| 51 | Boş test / 31 soruluk test / öğrencinin test başlatması | Reddedilir | Üçü de kendi uyarısıyla reddedildi | Geçti |
| 52 | Öğrenciye giden testte doğru cevaplar | Gizli (null) | Gizli | Geçti |
| 53 | Öğrenci cevabını değiştirir (A → B) | İşaret taşınır, sayaç doğru kalır | Taşındı, "2/10 cevaplandı" | Geçti |
| 54 | Boş soruyla gönderme | "8 soru boş. Yine de gönderilsin mi?" sorulur, sonra kilitlenir | Öyle oldu | Geçti |
| 55 | Aynı testi ikinci kez gönderme | Reddedilir | "Bu testi zaten gönderdin." | Geçti |
| 56 | Gönderdikten sonra sayfayı yenileme | Cevaplar ve kilitli hal geri gelir, sayaç devam eder | Geri geldi | Geçti |
| 57 | Puanlar (Mehmet önce hepsini doğru gönderdi, Ayşe sonra 1 doğru, Zeynep göndermedi ama 3 işaretledi) | Mehmet 1000, Zeynep 90+95+95 = 280, Ayşe 95 | Aynen öyle | Geçti |
| 58 | "Gönder"e basmayan öğrencinin işaretledikleri | Test kapanınca otomatik gönderilir | Gönderildi (Zeynep 280) | Geçti |
| 59 | Öğretmen grafiklerinde doğru çubuk | Test bitene kadar yeşil değil, bitince yeşil | Öyle | Geçti |
| 60 | Sonuç ekranı (öğrenci) | Doğru yeşil, yanlışı kırmızı, "1/10 doğru", mühür "+95", soru başına puan | Öyle (telefon boyutunda da) | Geçti |
| 61 | 6 sn'lik test, öğrenci 1 soruyu işaretleyip göndermiyor | Süre bitince otomatik kapanır, işaretlediği puanlanır | Kapandı, +100 | Geçti |
| 62 | Test açıkken hızlı soru gönderme | Test kapanır (sonuçlar gösterilir), öğrenci hızlı soruya geçer | Öyle oldu | Geçti |
| 63 | Hızlı soru modu (tek soru) hâlâ çalışıyor mu? | Evet, puan tabloya eklenir | +100, tablo toplamı doğru | Geçti |
| 64 | Yeni test olaylarına bozuk veri (96 mesaj) | Sunucu çökmez | Ayakta kaldı | Geçti |
| 65 | Telefonda öğretmen test formu ve öğrenci test ekranı | Taşma yok | Taşma yok | Geçti |

## 9. Liderlik ekranı, giriş ekranı, cihaz bilgisi - Parça 8.6

| No | Durum | Beklenen | Gerçekleşen | Sonuç |
|---|---|---|---|---|
| 66 | "/" adresi | Öğrenci/öğretmen seçim ekranı | Açıldı (telefon boyutunda düzgün) | Geçti |
| 67 | `/?kod=1234` (eski QR/link) | `ogrenci.html?kod=1234`'e gider | Gitti | Geçti |
| 68 | `/?kod=//kotu-site.example`, `javascript:alert(1)`, 5 haneli kod | Yönlendirme yok, seçim ekranı kalır | Kaldı | Geçti |
| 69 | QR adresi | `/ogrenci.html?kod=...` | Öyle; elle yazılacak adres kısa (`http://ip:3000`) | Geçti |
| 70 | Cevap gösterilince öğrencide tablo | Soruların altında tablo yok, kendiliğinden açılmaz | Yok | Geçti |
| 71 | Soru/test açıkken liderlik düğmesi | Kapalı | Kapalı | Geçti |
| 72 | Öğretmen F12 ile soru/test açıkken tabloyu açmaya çalışır | Sunucu reddeder | "Önce cevapları göster..." (hızlı soruda ve testte) | Geçti |
| 73 | Öğrenci F12 ile tabloyu açmaya/kapatmaya çalışır | Reddedilir | "Önce oda açmalısın." | Geçti |
| 74 | Öğretmen "Liderlik tablosunu göster" (gerçek tıklama) | Öğretmen ve öğrenci ekranlarında animasyonlu podyum | Açıldı; Ayşe 1. (100), öğrencide "Sen 1. sıradasın." | Geçti |
| 75 | Tablo açıkken sayfayı yenileyen öğrenci | Tablo yeniden gelir | Geldi ("Sen 2. sıradasın.") | Geçti |
| 76 | Öğretmen "Kapat" | Herkeste kapanır | Kapandı | Geçti |
| 77 | Tablo açıkken yeni soru | Tablo kendiliğinden kapanır, düğme kapalı olur | Öyle | Geçti |
| 78 | 3 kez aç/kapat (sekme arka plandayken) | Her seferinde açılır, artık öğe kalmaz | **İlk denemede 3. açılış olmadı (hata)**: arka plandaki sayfada `requestAnimationFrame` çalışmıyordu. Düzeltmeden sonra 3/3 açıldı | Düzeltildi |
| 79 | Test modu bitince tablo | Açılır, puanlar doğru | Mehmet 295, Ayşe 100 | Geçti |
| 80 | 10 kişilik tablo görünümü (telefon) | Podyum + 4-10. sıralar + "Senin sıran" | Düzgün, yana taşma yok | Geçti |
| 81 | Büyük QR (geniş ekran) | Arkadaki form öğeleri QR'ın üstünde görünmez | **Önce görünüyordu (hata, ekip bildirdi).** Düzeltmeden sonra temiz | Düzeltildi |
| 82 | Büyük QR Esc ile kapatma | Kapanır | Kapandı | Geçti |
| 83 | 320 px telefon (öğretmen sayfası) | Taşma yok, oda kodu sığar, düğmeler ≥ 44 px | Taşma yok, kod 263/296 px, 44 px altı düğme yok | Geçti |
| 84 | Cihaz bilgisi (10 farklı User-Agent) | Doğru işletim sistemi / tarayıcı | 10/10 doğru; zararlı metin "Diğer / Diğer" | Geçti |
| 85 | 1,6 MB uzun User-Agent | Sunucu yorulmaz (ReDoS yok) | 0,4 ms | Geçti |
| 86 | Veri tabanında cihaz | "Android / Chrome" gibi, ham User-Agent yok | Öyle | Geçti |
| 87 | Güvenlik regresyonu (G1, G3, G4, G5, G8, G10, dosya yolu, bozuk veri) | Hepsi hâlâ engellenir | Hepsi engellendi, sunucu ayakta | Geçti |

## 10. Son tam test - Parça 9d (3 Aralık 2026)

Projenin GitHub'daki son hali temiz bir klasöre indirildi, readme.md'deki adımlarla kuruldu (`npm install`: 0 güvenlik açığı) ve `node server.js` ile çalıştırıldı. Gerçek veri tabanına dokunulmadı. Deneme otomatik yapıldı: görünmez bir Chrome tarayıcısında 1 öğretmen ve 3 öğrenci sayfası açıldı. Öğrenciler **üç farklı ağ adresinden** bağlandı (127.0.0.1, ::1 ve bilgisayarın Wi-Fi adresi); böylece "her cihazdan bir kişi" kuralı açıkken denenebildi.

| No | Durum | Sonuç | Ayrıntı |
|---|---|---|---|
| 1 | Sayfa açılıyor: / | Geçti | 200 |
| 2 | Sayfa açılıyor: /ogretmen.html | Geçti | 200 |
| 3 | Sayfa açılıyor: /ogrenci.html | Geçti | 200 |
| 4 | Sayfa açılıyor: /kutuphane/chart.umd.min.js | Geçti | 200 |
| 5 | Güvenlik başlıkları (CSP, X-Frame-Options) var, X-Powered-By yok | Geçti |  |
| 6 | Oda açıldı, 4 haneli kod | Geçti | 1703 |
| 7 | QR kod resmi oluştu | Geçti |  |
| 8 | Ayşe katıldı (bekleme ekranı) | Geçti |  |
| 9 | Mehmet katıldı (bekleme ekranı) | Geçti |  |
| 10 | Zeynep katıldı (bekleme ekranı) | Geçti |  |
| 11 | Öğretmen listesinde 3 kişi | Geçti | 3 |
| 12 | KVKK onayı olmadan katılma reddedildi | Geçti | Katılmak için aydınlatma metnini onaylamalısın. |
| 13 | Aynı IP'den ikinci öğrenci reddedildi | Geçti | Bu cihazdan bu odaya zaten başka biri katıldı. Her cihazdan bir kişi katılabilir. |
| 14 | Soru öğrencilere ulaştı | Geçti |  |
| 15 | Ankette cevap değiştirilebildi (Ayşe B seçili) | Geçti |  |
| 16 | Öğretmende 3 oy (değiştirme yeni oy sayılmadı) | Geçti | 3 oy geldi, odada 3 kişi var. |
| 17 | Öğrenci grafiği oylama bitmeden görmüyor | Geçti |  |
| 18 | Öğrenci odayı kapatamaz | Geçti | Kapatılacak bir odan yok. |
| 19 | Öğrenci soru gönderemez | Geçti | Önce oda açmalısın. |
| 20 | Öğrenci liderlik tablosunu açamaz | Geçti | Önce oda açmalısın. |
| 21 | Oylama bitince öğrenci grafiği görüyor | Geçti |  |
| 22 | Oylama bitince şıklar kilitlendi | Geçti |  |
| 23 | Yarışma sorusu açıkken öğrenciye giden mesajda doğru cevap yok | Geçti | "yeni-soru",{"id":7,"metin":"HTML'de en büyük başlık hangisi?","secenekler":{"id":17,"meti |
| 24 | Yarışma sorusunda ilk seçim kesin (şıklar kilitli) | Geçti |  |
| 25 | Puanlar: 1. doğru 100, 2. doğru 95, yanlış 0 | Geçti | Zeynep "+100", Ayşe "+95", Mehmet "" |
| 26 | Liderlik ekranı öğrencide açıldı, birinci Zeynep | Geçti | Canlı AnketLiderlik tablosuAyşe95puan2Zeynep100puan1Mehmet0puan3Sen 1. sıradasın |
| 27 | Öğretmen kapatınca öğrencide de kapandı | Geçti |  |
| 28 | Test öğrencilere ulaştı | Geçti |  |
| 29 | Öğretmende 3 kişi gönderdi | Geçti | 3 kişi gönderdi, odada 3 kişi var. |
| 30 | Testi ikinci kez gönderme reddedildi | Geçti | Bu test artık aktif değil. |
| 31 | Test sonucu: Ayşe 2/2 doğru | Geçti | 2/2 doğru |
| 32 | Test sonucu: Zeynep 1/2 doğru (bir soru boş) | Geçti | 1/2 doğru |
| 33 | Sayfa yenilenince öğrenci odaya geri döndü | Geçti |  |
| 34 | Tema düğmesi karanlık temaya geçirdi | Geçti |  |
| 35 | Çıkarılan öğrenci katılma formuna döndü | Geçti |  |
| 36 | Öğretmen listesinde 2 kişi | Geçti | 2 |
| 37 | Odayı kapat: öğretmende seçim ekranı | Geçti |  |
| 38 | Odayı kapat: öğrenciler katılma formuna döndü | Geçti |  |
| 39 | 6. yanlış kodda 1 dakika kilit | Geçti | Çok fazla yanlış kod denendi. 1 dakika sonra tekrar dene. |
| 40 | Hiçbir sayfada JavaScript hatası yok | Geçti |  |

**Sonuç: 40/40 geçti.** İlk çalıştırmada 3 durum test betiğinin kendi hatası yüzünden kaldı (iki olaya fazladan veri gönderilmişti; bir kontrol sayfadaki sabit bir yazıyı yakalıyordu). Betik düzeltilip yeniden çalıştırıldı; uygulamada değişiklik gerekmedi.

## 11. İkinci aşamanın son testi - Parça 15 (31 Aralık 2026)

Bütün testler geçici kopyalarda, uydurma isimlerle yapıldı. Gerçek veri tabanında test yapılmadı. Yukarıdaki eski tablolarda kaldırılan davranışlar da var (örneğin süre bitince cevabın kendiliğinden açıklanması, 20 karakterlik ad sınırı); güncel davranış bu bölümdedir.

| Grup | Nasıl denendi? | Kontrol | Geçen |
|---|---|---|---|
| Sunucu: giriş, oda, soru, test, puan, geçmiş, silme | Otomatik betik, gerçek Socket.IO bağlantıları | 91 | 91 |
| Güvenlik saldırıları | Otomatik betik (GUVENLIK-RAPORU.md) | 34 | 34 |
| Zararlı HTML (4 sayfa) | Tarayıcıda gerçek sayfalar | 9 | 9 |
| Ekran düzeni: taşma, küçük düğme, renk kontrastı | 360-1920 piksel, açık ve koyu tema | 450 | 450 |
| Sesli komut tanıma | 25 hazır cümle | 25 | 25 |
| Sesle yazma ekranı | Sahte ses tanıyıcıyla | 42 | 42 |
| Excel, Word ve hazır sorular | Tarayıcıda, iyi ve bozuk dosyalarla | 43 | 43 |
| Moodle XML ve GIFT | Tarayıcıda, dışa aktarıp geri alma dahil | 28 | 28 |
| Tek ekran modu | Tarayıcıda; mod açık ve kapalı, bütün soru türleri ve test | 51 | 51 |
| Okunaklı cevap listesi (`okunakli_cevaplar`) | Boş, dolu ve eski düzendeki veri tabanı kopyalarıyla | 15 | 15 |

Ekran taramasında projeksiyon için iki uyarı çıktı; pencere boyutu değişirken ölçüm erken alındığı için oldu, beklenince yazı sığıyor (hata değil).

**Kalabalık sınıf (60 öğrenci, aynı anda, tek bilgisayarda):**

| Durum | Sonuç |
|---|---|
| 60 öğrencinin aynı anda katılması | 0,3 saniye, hepsi katıldı |
| Sorunun en son öğrenciye ulaşması | 11 milisaniye |
| 60 cevabın aynı anda gelmesi | 0,3 saniye, 60'ı kaydedildi |
| İkinci cevap denemesi | 60'ı da reddedildi |
| Sayılar ve puanlar | 20-20-20; doğru yapan 20 kişi 100, 95, 90 ... 5 |

(Süreler aynı bilgisayar içinde ölçüldü; Wi-Fi'da biraz daha uzun olur.)

**Bulunan hatalar:** 6 güvenlik açığı (en önemlisi: tek mesajla sunucunun kapanması). Hepsi düzeltildi ve yeniden denendi.

**Otomatik denenemeyen, ekibin deneyeceği durumlar:**

| Durum | Sonuç |
|---|---|
| Gerçek telefonlarla QR'dan katılma ve cevap verme | bekliyor |
| Gerçek projeksiyon (Genişlet modu) | bekliyor |
| Gerçek projeksiyon (Yinele + tek ekran modu) | bekliyor |
| Gerçek mikrofonla sesle soru yazma | bekliyor |
| Microsoft Excel ve Word ile kaydedilmiş dosya | bekliyor |
| Dışa aktarılan dosyayı gerçek Moodle'a yükleme | bekliyor |
