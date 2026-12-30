# İlerleme

Her parçanın durumu burada tutulur. Bir parça bitince "bitti" olarak işaretlenir.

| Parça | Konu | Hedef tarih | Durum |
|---|---|---|---|
| Parça 0 | Hazırlık (Node.js, Git, GitHub deposu) | 3 Aralık | bitti |
| Parça 1 | Çalışan iskelet (sunucu + Socket.IO testi) | 6 Aralık | bitti |
| Parça 2 | Oda açma ve oda koduyla katılım | 9 Aralık | bitti |
| Parça 3 | Soru gönderme ve oy verme (+ veri tabanı) | 13 Aralık | bitti |
| Parça 4 | Anlık sonuç grafiği | 16 Aralık | bitti |
| Parça 5 | Puan tablosu | 19 Aralık | bitti |
| Ara demo | 1-3 dakikalık ekran kaydı (Parça 2-5) | 20 Aralık | yok (video çekilmeyecek) |
| Parça 6 | Geri sayım süresi | 22 Aralık | bitti |
| Parça 7 | QR kodla katılım | 24 Aralık | bitti |
| Parça 7.5 | Görsel tasarım (CSS) | 26 Aralık | bitti |
| Parça 8 | Test ve hata düzeltme | 27 Aralık | bitti |
| Parça 8.5 | Çoklu soru (test modu) | Parça 9 öncesi | bitti |
| Güvenlik | Güvenlik denetimi ve 13 düzeltme | Parça 9 öncesi | bitti |
| Parça 8.6 | Liderlik ekranı, giriş ekranı, cihaz bilgisi | Parça 9 öncesi | bitti |
| Parça 8.7 | Son 5 saniye sesi | Parça 9 öncesi | bitti |
| Parça 8.8 | Odayı kapat düğmesi, ankette cevap değiştirme | Parça 9 öncesi | bitti |
| Parça 9 | Teslim hazırlığı (MIT lisansı eklendi) | 1 Ocak | bitti |
| Hazırlık | 2. aşama hazırlığı: yedek, yeni dal, plan | 30 Aralık | bitti |
| Parça 10 | Tasarım (3 taslak, seçim, uygulama, erişilebilirlik) | 31 Aralık | bitti |
| Parça 11 | Veri tabanı ve cevap akışı, geçmiş oturumlar | 1 Ocak | bitti |
| Parça 12 | Sesle soru yazma | 2 Ocak | bitti (gerçek sesle deneme ekipte) |
| Parça 13 | Excel ve Word'den soru alma | 2 Ocak | bitti |
| Parça 14 | Moodle soru aktarımı | 3 Ocak öğlen | bitti (gerçek Moodle'da denenmedi) |
| Parça 15 | Son kontrol, belgeler, ana dala birleştirme | 3 Ocak 20.00 | bitti, ana dala birleştirildi (elle deneme ekipte) |

## Alınan kararlar
- Parça 1: Sunucu için Express + Socket.IO kullanılacak.
- 1 Aralık: Uygulama tamamen mobil uyumlu olacak. Bütün sayfalar telefonda rahat kullanılabilmeli (dar ekran, büyük düğmeler, yatay kaydırma yok).
- 1 Aralık: Kötüye kullanımı (argo, siyaset gibi derse uygun olmayan içerik) engellemek için katılımcıların IP adresi veri tabanında saklanacak, ekranda gösterilmeyecek. MAC adresi tarayıcıdan alınamadığı için toplanmayacak. Katılmadan önce KVKK aydınlatma metni ve onay ekranı gösterilecek. Parça 3'te (veri tabanıyla birlikte) yapılacak.
- 1 Aralık: Argo/siyaset için yasaklı kelime filtresi yapılmayacak. Onun yerine öğretmen ekranında her öğrencinin yanında "At" düğmesi olacak (Parça 2'de yapıldı).
- Parça 3: Veri tabanı olarak Node.js'in içindeki SQLite (node:sqlite) seçildi.
- Parça 3: Çift oy, tarayıcıya kaydedilen rastgele kimlikle (localStorage) engellenecek.
- Parça 3: IP adresleri oda kapandıktan 14 gün sonra otomatik silinecek.
- Parça 3: Atılan öğrenci tekrar katılabilecek (kalıcı engel yok).
- 2 Aralık: Tarihler sadece üst sınır. Parçalar mümkün olduğunca erken bitirilecek.
- 2 Aralık: Öğrenci sayfayı yenileyince otomatik olarak odasına dönecek. Öğrenciye "Odadan Çık" düğmesi eklenecek.
- 2 Aralık: CSS tasarımı en sona, Parça 7.5 olarak eklendi.
- 2 Aralık: Commit'lere Efe'nin satırına ek olarak Claude'un Co-Authored-By satırı da eklenecek. (30 Aralık'ta değişti: commit'lere Claude satırı eklenmez, sadece Berk ve Efe görünür.)
- Parça 4: Grafik için Chart.js seçildi (npm ile kuruldu, kendi sunucumuzdan veriliyor).
- Parça 4: Öğrenciler grafiği oy verdikten sonra görecek. Öğretmen her zaman canlı görür.
- Parça 5: Puan doğru cevap sırasına göre: 100, 95, 90 ... en az 5. Yanlış = 0.
- Parça 5: Doğru cevap soru yazılırken işaretlenir, isteğe bağlıdır (işaretlenmezse anket).
- Parça 5: Öğrenciler doğru cevabı ve puan tablosunu öğretmen "Cevabı Göster" deyince görür (ilk 10 + kendi sırası).
- Parça 6: Süre sıra puanını değiştirmez; süre bitince oylama kapanır ve cevap otomatik gösterilir.
- Parça 6: Süre kutusu 30 sn ile gelir, değiştirilen değer sonraki sorularda kalır. "Süresiz" işareti var.
- Parça 7: Telefonlar aynı Wi-Fi üzerinden bağlanır. QR kod sunucuda qrcode paketiyle üretilir.
- Parça 7.5: Renkler okul sitesinden (lacivert + altın), yazı tipi Lexend (projede), "optik form" tasarımı, aydınlık/karanlık tema (varsayılan aydınlık, kaydedilir).
- Parça 7.5: Öğretmen ekranında doğru cevap varsayılan olarak gizli (projeksiyonda görünmesin).
- Parça 8: 48 durum test edildi (TEST-SONUCLARI.md). 3 sunucu hatası bulundu ve düzeltildi (bozuk mesajla çökme, öğretmenin odasının sahipsiz kalması, Türkçe İ harfi).
- Parça 9 başı: MIT lisansı eklendi. KOD-ACIKLAMASI.md ve AI-KULLANIM.md sadece yerelde kalacak (.gitignore). Demo video yok. Zip adını ekip kendisi koyacak.
- Parça 8.5 (çoklu soru): tek sayfada alt alta sorular, sonda "Cevapları gönder", teste toplam süre (soru × 30 sn), her soruda sıra puanı (sıra = gönderme sırası), sonuçta her soru yeşil/kırmızı + toplam. Tek soru modu da kalacak. Testler kaydedilmeyecek. Parça 9 belgelerinden önce yapılacak.
- Güvenlik denetimi (2 Aralık): 13 bulgu düzeltildi (GUVENLIK-RAPORU.md). IP başına 1 kişi (istisnasız), öğretmen PIN'i yok, öğretmen puan tablosu soru açıkken gizli, isimler de 14 gün sonra anonimleşir. readme.md'ye yazılacak: öğretmen sayfası sunucu bilgisayarında açılmalı; test için farklı cihazlar gerekir.
- Parça 8.6 kararları: liderlik tablosu herkesin ekranında, podyum + liste; öğretmen "Kapat" der ya da yeni soruda kapanır; öğretmen panelindeki puan tablosu kaldırılır; "/" seçim ekranı, QR doğrudan öğrenci sayfasına; öğretmen PIN'i yok; cihaz bilgisi işletim sistemi + tarayıcı, sadece veri tabanında.
- Parça 8.6 sırasında: büyük QR sayfanın en üstünde ayrı katmanda açılıyor (form öğeleri üstüne biniyordu); mobil iyileştirmeler (44 px dokunma, 320-360 px ekranlar); KVKK metnine "ilk 10 isim sınıfa gösterilir" eklendi.
- Parça 8.7 kararları: son 5 saniyede kodla üretilen klasik bip (önizlemede A seçildi), sadece öğrenci telefonlarında, ses aç/kapat düğmesi var, hızlı soru ve test modunda çalışır.
- Parça 8.8 kararları: "Odayı kapat" düğmesi (onaylı; sonra "Yeni oda oluştur" / "Ana menüye dön"); cevap değiştirme sadece puansız anket sorularında; test modu değişmedi; öğrenciler grafiği oylama bitince görür.

### 2. aşama kararları (30 Aralık)
- Projeksiyon ayrı bir sayfa olacak; öğretmen paneli yansıtılmayacak.
- Puansız anket kalacak: öğretmen gönderirken "Yarışma" ya da "Anket" seçer. Ankette düğme "Sonuçları göster" olur.
- Çoklu soru testinde de doğru şıklar test bitince işaretlenecek.
- Açık uçlu cevaplar: öğretmenin seçtikleri projeksiyonda isimsiz gösterilir. Puansızdır.
- Bütün öğretmen girişi sabit bir şifreyle korunacak ("öğretmen PIN'i yok" kararının yerine geçer). Şifre koda yazılmaz, GitHub'a gitmez.
- Adlar ve cevaplar öğretmen silene kadar, en fazla 6 ay saklanır. IP ve cihaz türü 14 günde silinir. KVKK metni buna göre güncellenir.
- Geçmiş oturum tablosu (soru, öğrenci adı, cevabı, doğru/yanlış) telefonda da açılabilen bir dosya olarak dışa aktarılacak (PDF düşünülüyor). Yöntem Parça 11'de sorulacak.
- En sonda kolaydan zora kapsamlı güvenlik denetimi yapılacak (Parça 15'in ilk adımı).
- Süre bitince sadece oylama kapanır, cevap kendiliğinden açıklanmaz. Sıra puanı "Cevapları göster"e basılınca hesaplanır. Ad soyad sınırı 50 karakter olur.
- Tasarım seçimi: Taslak A (Adım adım) uygulanacak.
- Hosting (uygulamayı internete taşıma) teslimden sonraya bırakıldı.
- Parça 11: Öğretmen şifresi ilk açılışta, sadece sunucu bilgisayarında belirlenir. Geçmiş tablosunun PDF'i tarayıcının Yazdır özelliğiyle alınır (kütüphane yok).
- Parça 11: Eski oturumlarda 14 gün kuralı sürer (o öğrencilere öyle söylenmişti). 6 ay kuralı yeni oturumlar içindir.
- Parça 11: Kimliği daha önce silinmiş 158 eski oy geçmişte "Silinmiş kullanıcı" görünür; kimseye bağlanmadı.
- Parça 11'de Claude'un seçtiği ayrıntılar (istenirse değişir): 5 yanlış şifrede 5 dakika bekleme, giriş 12 saat geçerli, projeksiyonda en fazla 5 açık uçlu cevap, ad soyad en az iki kelime.
- Parça 12: İlk açılışta "tetik söz" seçili (bas-konuş Ayarlar'da). Sesle yazma hem tek soruda hem testte var.
- Parça 12'de Claude'un seçtiği ayrıntılar (istenirse değişir): soru hazırlanmayan ekranlarda mikrofon durur, forma dönünce sürer; formda gönderilmemiş soru varsa sesle üstüne yazılmaz; testte açık uçlu soru olmaz.
- Parça 13: Excel için `read-excel-file`, Word için `mammoth` kuruldu (ekip onayladı). Alınan sorular "Hazır sorular" listesinde kalıcı durur; derste tek soru ya da test olarak seçilir.
- Parça 13'te Claude'un seçtiği ayrıntılar (istenirse değişir): dosya en fazla 2 MB ve 100 soru; Excel'in sadece ilk sayfası okunur; dosyadaki resimler alınmaz; aynı soru listeye ikinci kez eklenmez; açık uçlu soru teste konmaz.
- 31 Aralık: Ekip, uygulamayı kendi gözüyle denemeyi en sona (Parça 15'e) bıraktı. Parça 10-14'ün kontrol listeleri o zaman yapılacak.
- Parça 14'te Claude'un seçtiği ayrıntılar (istenirse değişir): yeni kütüphane yok; doğru/yanlış, kısa cevap, eşleştirme gibi türler ve birden çok doğrulu sorular atlanıp listelenir; resimli soru uyarı alır; dışa aktarma listedeki bütün soruları verir, 100'den fazlası birkaç dosyaya bölünür.
- Parça 15: İkinci güvenlik denetiminde 6 yeni açık bulundu ve düzeltildi (GUVENLIK-RAPORU.md). Başka cihazdan IPv6 ile bağlanılamaz; QR koddaki adres zaten IPv4'tür.
- Parça 15 eki: Hoca projeksiyonu "Yinele" ile kullandığı için öğretmen paneline "Tek ekran modu" eklendi (seçenek A). Kapalı gelir, menüden açılır, tarayıcıda hatırlanır.
- Parça 15 eki: Veri tabanına `okunakli_cevaplar` görünümü eklendi (Katılımcı Adı, Soru, Cevap, Doğru/Yanlış). Tablolar ayrı kaldı, veri kopyalanmadı.
- Parça 10 uygulaması: öğretmen adımları şimdilik 3 tane (Hazırla, Oylat, Göster). "Doğru şıkkı işaretle" adımı yeni cevap akışıyla birlikte Parça 11'de eklenecek. Süre bitince cevabın kendiliğinden açıklanması da o zamana kadar eskisi gibi.
- GitHub geçmişi (30 Aralık): commit'lerden Claude satırı kaldırıldı, e-posta yerine GitHub'ın gizli adresi kullanıldı ve `main` yeniden gönderildi. Dosyalar değişmedi. Eski geçmişin yedeği `veri/yedek/` klasöründe (sadece yerelde).

## Sıradaki parça
**2. aşama (30 Aralık):** Proje hocaya sunuldu, hoca iyileştirme istedi. Final teslim 3 Ocak Pazar 23.00. Parça 10 (tasarım), Parça 11 (veri tabanı, cevap akışı, geçmiş oturumlar), Parça 12 (sesle soru yazma), Parça 13 (Excel ve Word'den soru alma) ve Parça 14 (Moodle soru aktarımı) bitti. Parça 15'in kod, test ve belge işleri de bitti. Yol haritasında başka parça yok.

Kalan işler (ekipte):
- Parça 10-15'in elle denemesi: gerçek telefon, projeksiyon (Yinele + tek ekran modu), mikrofon, Microsoft Excel ve Word ile kaydedilmiş dosya, gerçek Moodle.
- `iyilestirmeler` dalı 31 Aralık'ta ana dala birleştirildi ve GitHub'a gönderildi. Bundan sonraki commit'ler ayrıca gönderilir.
- 3 Ocak 23.00'e kadar teslim zip'ini gönderme.

Hazırlıkta yapılanlar:
- Çalışan son hal `main` dalında (22 Aralık'taki son commit). Yeni işler `iyilestirmeler` dalında yapılıyor.
- Veri tabanı yedeklendi: `veri/yedek/anket-2026-12-30-parca10-oncesi.db` (sadece yerelde, GitHub'a gitmez).
- Mevcut sürüm ayrı bir kopyada denendi: 16/16 kontrol geçti.
- Bulgu: 14 günlük KVKK temizliği eski oyların kişi bağını koparmış (165 oyun 158'i isimsiz). Bu oylar kimseye bağlanamaz; taşıma planı Parça 11'de gösterilecek.

### 1. aşamanın notları (Parça 9 ve sunum)
Parça 9 - Teslim hazırlığı. Plan onaylandı. 9a bitti (CLAUDE.md ve YOL-HARITASI.md GitHub'dan kaldırıldı, readme.md, veritabani-ornek.sql). 9b bitti (KOD-ACIKLAMASI.md, AI-KULLANIM.md, eskimiş kod yorumları düzeltildi). 9c bitti (teslim-belgeleri/: Teknik-Rapor.docx/.pdf 25 sayfa, Sunum.pptx/.pdf 16 slayt). 9d bitti (son tam test 40/40, teslim zip'i 25350158-25350105-NBP253.zip). PROJE BİTTİ.

Ek iş (22 Aralık): Sunum, hocanın gönderdiği şablon, yönerge ve rehbere göre yeniden yapıldı. Bitti. Yeni dosya: teslim-belgeleri/nbp253-p06-sunum.pptx/.pdf, 12 slayt, 10 dk + 5 dk soru. Eski Sunum.pptx/.pdf silindi, zip yeniden yapıldı.

Sunum kararları (22 Aralık): Dönem Projesi No 6. İş bölümünde bütün bölümler iki üyede ortak, ekip kendisi parça parça anlatacak. İçindekiler'deki süre kutusu ve "Ara demo videosu çekilmedi" satırı kaldırıldı. Yeni sunum eskisinin yerine geçecek. Yedek ekran görüntüsü slaytı eklenmeyecek (canlı gösterim yapılacak). Sonuç Tablosu slaytı silindi (uygulama projesi).

Parça 9d kararları (3 Aralık): Zip adı 25350158-25350105-NBP253.zip. Zip'e kaynak kod, readme.md, LICENSE, veritabani-ornek.sql, geliştirme belgeleri (ACIKLAMA, ILERLEME, TEST-SONUCLARI, GUVENLIK-RAPORU) ve rapor/sunumun PDF + Word/PowerPoint halleri girer. AI-KULLANIM.md, KOD-ACIKLAMASI.md, CLAUDE.md, YOL-HARITASI.md, node_modules ve gerçek veri tabanı girmez.

Parça 9c kararları (3 Aralık): Hocanın şablonu yok, düzeni Claude önerdi. Rapor ve sunum taslak değil, doğrudan kullanılacak. Sunum ~15 dk, 16 slayt. Ekran görüntüleri telefon + bilgisayar, uydurma demo verisiyle. Kütüphaneler geçici klasöre kuruldu. LibreOffice kuruldu. Kapak: Ankara Üniversitesi Nallıhan MYO, Ufuk Tanyeri, 25350158 Mustafa Berk Kılıçaslan, 25350105 Efe Bafralı, NBP253 Dönem Projesi.

Alınan kararlar (3 Aralık):
- CLAUDE.md ve YOL-HARITASI.md GitHub'dan kaldırılacak (güncel halden silinip .gitignore'a eklenecek), bilgisayarda kalacak. Eski commit'lerden silinmeyecek (ekip "GitHub'da gözükmesin yeter" dedi; geçmişten silmek istenirse ayrıca konuşulacak).
- Teknik rapor (Word) ve sunum (PowerPoint) taslaklarını Claude hazırlayacak; ekip düzenleyip PDF'e çevirecek. Hocanın şablonu/kuralları varsa 9c'den önce verilecek. Gerekirse kütüphane için izin istenecek.
- Veri tabanı dışa aktarımı: küçük demo (1 oda, 5 uydurma öğrenci, 10.0.0.x IP'ler, 2 anket + 2 yarışma sorusu, 1 kısa test, birkaç güvenlik olayı). Gerçek veri tabanına dokunulmayacak.

Plan (her adımdan sonra durulup onay beklenecek):
- 9a: CLAUDE.md ve YOL-HARITASI.md'yi GitHub'dan kaldır (atıfları düzelt), readme.md (Node sürümü, npm install, npm.cmd notu, node server.js, öğretmen sayfası sunucu bilgisayarında, aynı Wi-Fi, güvenlik duvarı izni, test için farklı cihazlar, giriş adresi "/"), veritabani-ornek.sql.
- 9b: KOD-ACIKLAMASI.md (dosya dosya, satır numaralı bloklar, "Hoca şunu sorarsa" soruları) ve AI-KULLANIM.md (sadece yerelde).
- 9c: Teknik rapor ve sunum taslakları (sadece yerelde).
- 9d: Son tam test ve nötr adlı teslim zip'i (node_modules ve gerçek veri tabanı hariç; PDF'leri ekip ekler).
