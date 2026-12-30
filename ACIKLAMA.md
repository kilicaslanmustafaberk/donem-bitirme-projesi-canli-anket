# Açıklama Notları

Her parça bitince buraya kısa bir not eklenir: hangi dosyalar, ne işe yarıyor, nasıl çalışıyor.

## Parça 0 - Hazırlık

**Kurulan programlar (winget ile):**
- **Node.js** (v26.14.0, LTS): JavaScript'i tarayıcı dışında, sunucuda çalıştırır. Yanında **npm** gelir (kütüphane indirme aracı).
- **Git** (2.56.1): Kodun her halini "commit" olarak kaydeder, eski hallere dönmeyi sağlar.
- **GitHub CLI** (`gh`, 2.106.0): GitHub işlerini (repo açma, ortak davet etme) komut satırından yapar.

**Dosyalar:**
- `.gitignore`: Git'in takip etmeyeceği dosyaların listesi. `node_modules`, `.env` (gizli bilgiler) ve veri tabanı dosyaları GitHub'a gitmez.
- `ILERLEME.md`: Parçaların durumu (yapılacak / bitti).
- `ACIKLAMA.md`: Bu dosya. Her parçanın kısa notu.
- `CLAUDE.md`, `YOL-HARITASI.md`: Bizim yazdığımız kurallar ve plan. (Parça 9: GitHub'dan kaldırıldı, sadece bizim bilgisayarımızda duruyor.)

**Nasıl çalışıyor:**
- `git init` ile klasör bir Git deposu yapıldı. Ana dal: `main`.
- Yazar adı sadece bu proje için `Mustafa Berk Kılıçaslan` olarak ayarlandı (`git config`).
- Her commit mesajının sonuna `Co-authored-by: Efe Bafralı <efebafrali08@gmail.com>` satırı eklenir. GitHub bu satırı görünce commit'i Efe'nin hesabına da bağlar ve iki profil resmini yan yana gösterir.
- `gh repo create` ile public repo açıldı ve ilk commit gönderildi (push).
- Efe, repoya "push" (yazma) yetkisiyle ortak (collaborator) olarak davet edildi.

**Repo:** https://github.com/kilicaslanmustafaberk/donem-bitirme-projesi-canli-anket

## Parça 1 - Çalışan iskelet

**Kurulan kütüphaneler (npm ile):**
- **express** (5.x): Web sunucusu yazmayı kolaylaştırır. Bizde `public` klasöründeki dosyaları tarayıcıya göndermek için kullanılıyor.
- **socket.io** (4.x): Sunucu ile tarayıcı arasında sürekli açık bir bağlantı kurar. Mesajlar sayfa yenilenmeden anında gider ve gelir.

**Dosyalar:**
- `package.json`: Projenin kimlik kartı. Kütüphanelerin listesi (`dependencies`) ve `npm start` komutunun ne yapacağı burada yazar.
- `package-lock.json`: Kurulan kütüphanelerin tam sürümleri. npm kendisi oluşturur, elle değiştirilmez.
- `server.js`: Sunucu. Sayfayı gönderir, gelen mesajı bağlı olan herkese dağıtır.
- `public/index.html`: Tarayıcıda açılan test sayfası. Bir mesaj kutusu ve gelen mesajların listesi var.

**Nasıl çalışıyor (mesajın yolculuğu):**
1. `npm start` yazınca `server.js` çalışır ve 3000 numaralı portu dinlemeye başlar.
2. Tarayıcı `http://localhost:3000` adresini açar. Express, `public/index.html` dosyasını gönderir.
3. Sayfadaki `io()` satırı sunucuyla Socket.IO bağlantısı kurar. Sunucu tarafında `connection` olayı çalışır.
4. Kullanıcı mesaj yazıp Gönder'e basınca `socket.emit("mesaj", metin)` ile mesaj sunucuya gider.
5. Sunucu `socket.on("mesaj", ...)` ile mesajı alır ve `io.emit("mesaj", metin)` ile bağlı olan HERKESE gönderir.
6. Her sekmedeki `socket.on("mesaj", ...)` mesajı alır ve listeye ekler.

**Not:** `emit` = olay göndermek, `on` = olayı dinlemek. Socket.IO'nun bütün mantığı bu iki kelimeye dayanıyor.

## Parça 2 - Oda açma ve oda koduyla katılım

Yeni kütüphane kurulmadı. Parça 1'deki mesaj testi sayfası kaldırıldı, yerine öğrenci sayfası geldi.

**Dosyalar:**
- `server.js`: Odaları yönetir. Oda açar, öğrenciyi odaya alır, öğretmenin isteğiyle öğrenciyi atar, ayrılanları listeden siler.
- `public/ogretmen.html`: Öğretmen ekranı. "Oda Aç" düğmesi, büyük oda kodu, katılanlar listesi ve her ismin yanında "At" düğmesi.
- `public/index.html`: Öğrenci ekranı. Ad ve oda kodu girilip katılınır, hata varsa kırmızı uyarı çıkar.
- `public/stil.css`: İki sayfanın ortak görünümü. Önce telefona göre yazıldı (tam genişlik, en az 48px yüksekliğinde düğmeler, yana taşma yok).

**Nasıl çalışıyor:**
1. Öğretmen "Oda Aç"a basar → `oda-ac` olayı sunucuya gider. Sunucu 1000-9999 arası, kullanılmayan bir kod üretir ve `odalar` nesnesine kaydeder.
2. Öğrenci ad ve kod girer → `odaya-katil` olayı gider. Sunucu kontrol eder: ad boş mu, 20 karakterden uzun mu, kod 4 rakam mı, oda var mı, aynı ad odada var mı. Hata varsa uyarı mesajını geri yollar.
3. Katılım başarılıysa öğrenci Socket.IO odasına girer (`socket.join(kod)`) ve sunucu öğretmene güncel listeyi gönderir (`katilimci-listesi`).
4. Öğretmen "At"a basınca `ogrenci-at` gider. Sunucu bu isteği gönderenin gerçekten o odanın öğretmeni olup olmadığına bakar, sonra öğrenciyi listeden siler ve öğrenciye `atildin` mesajı yollar.
5. Öğrenci sayfayı kapatırsa listeden silinir. Öğretmen sayfayı kapatırsa oda kapanır ve öğrencilere `oda-kapandi` gider.

**Yeni kavramlar:**
- **Geri dönüş fonksiyonu (callback / acknowledgement):** `socket.emit("oda-ac", (cevap) => {...})`. Sunucu işini bitirince bu fonksiyonu çağırıp sonucu yollar. "Mektup gönder, cevabını bekle" gibi.
- **Socket.IO odası (room):** `socket.join(kod)` ile bağlantılar gruplanır. `io.to(kod).emit(...)` sadece o odadakilere gider. Böylece iki sınıf aynı anda kullansa da mesajlar karışmaz.

**Bilinen sınırlar (sonraki parçalarda çözülecek):**
- Odalar sunucunun hafızasında. Sunucu yeniden başlarsa ya da öğretmen sayfayı yenilerse oda kapanır.
- Atılan öğrenci tekrar katılabilir (Parça 3'te bu şekilde kalmasına karar verildi).

## Parça 3 - Soru gönderme, oy verme, veri tabanı, KVKK

Yeni kütüphane kurulmadı. Veri tabanı olarak Node.js'in içinde hazır gelen SQLite (`node:sqlite`) kullanıldı.

**Dosyalar:**
- `db.js` (yeni): Veri tabanı işleri. Tabloları oluşturur, kayıt ekleyen ve oy sayan fonksiyonları içerir.
- `veri/anket.db`: Veri tabanı dosyası. İlk çalıştırmada kendiliğinden oluşur. İçinde IP adresleri olduğu için `.gitignore`'da, GitHub'a gitmez.
- `server.js`: Soru gönderme (`soru-gonder`) ve oy verme (`oy-ver`) olayları eklendi. Katılımda KVKK onayı ve IP kaydı eklendi.
- `public/ogretmen.html`: Soru formu (2-6 seçenek) ve oy sayıları bölümü eklendi.
- `public/index.html`: KVKK aydınlatma metni + onay kutusu, tarayıcı kimliği, soru ve oy düğmeleri eklendi.
- `public/stil.css`: Yeni bölümlerin telefona uygun stilleri eklendi.

**Tablolar:**
| Tablo | Ne tutar |
|---|---|
| odalar | oda kodu, açılış ve kapanış zamanı |
| katilimcilar | ad, tarayıcı kimliği, IP, katılma zamanı (her katılış ayrı satır) |
| sorular | soru metni, hangi odada sorulduğu |
| secenekler | seçenek metni, sırası (A, B, C...) |
| oylar | hangi tarayıcı hangi soruda hangi seçeneği seçti |

**Nasıl çalışıyor:**
1. Öğrenci sayfası ilk açılışta tarayıcıya rastgele bir kimlik yazar (`localStorage`). Sayfa yenilense de aynı kalır.
2. KVKK kutusu işaretli değilse sayfa katılmaya izin vermez. Sunucu da ayrıca kontrol eder, yani sayfa kurcalanarak bu adım atlanamaz.
3. Katılımda sunucu IP adresini `socket.handshake.address` ile alır ve sadece veri tabanına yazar. Öğretmene giden listede IP yoktur.
4. Öğretmen soru gönderince soru ve seçenekler veri tabanına kaydedilir (`BEGIN/COMMIT` ile: ya hepsi kaydedilir ya hiçbiri). Sonra odadaki herkese `yeni-soru` gider. Sonradan katılan öğrenci de aktif soruyu görür.
5. Öğrenci oy verince sunucu kontrol eder: odada mı, soru hâlâ aktif mi, seçenek bu soruya mı ait? Sonra `INSERT OR IGNORE` ile oyu yazar. `oylar` tablosundaki `UNIQUE (soru_id, tarayici_id)` kuralı ikinci oyu veri tabanı seviyesinde engeller.
6. Oylar SQL ile sayılır (`LEFT JOIN` + `COUNT` + `GROUP BY`) ve öğretmen ekranına gönderilir.
7. Sunucu açılınca ve her 24 saatte bir, kapanalı 14 günü geçen odaların IP adresleri silinir.

**Bilinen sınırlar:**
- Aynı tarayıcının sekmeleri aynı kişi sayılır. Farklı tarayıcı ya da gizli sekme farklı kişi sayılır.
- Bilgisayarda test ederken IP `::1` görünür. Bu, "bu bilgisayarın kendisi" demek. Telefondan bağlanınca gerçek yerel IP görünecek.

## Ek düzeltme (Parça 3 sonrası) - Sayfa yenilenince odaya dönme ve "Odadan Çık"

**Değişen dosyalar:** `server.js`, `public/index.html`, `public/ogretmen.html`, `YOL-HARITASI.md` (Parça 7.5 eklendi; bu dosya artık sadece bilgisayarımızda).

**Nasıl çalışıyor:**
1. Öğrenci katılınca oda kodu ve adı `localStorage`'a `oturum` adıyla yazılır (JSON olarak).
2. Sayfa açılınca `oturum` varsa form gizlenir, "Odaya geri bağlanılıyor..." yazar. Socket.IO'nun `connect` olayında öğrenci otomatik olarak tekrar katılır. `connect`, internet kısa süre kopup geri geldiğinde de çalışır, yani telefonda bağlantı gidip gelse bile öğrenci odasına döner.
3. Sunucu, aynı tarayıcı kimliğiyle gelen kişiyi "geri dönen öğrenci" sayar ve eski kaydını siler. Bu sayede "Bu ad odada zaten var" hatası çıkmaz, öğretmen listesinde de isim iki kez görünmez. Aynı tarayıcıda ikinci sekme açılırsa eski sekmeye "Bu oda başka bir sekmede açıldı" yazısı gider.
4. "Odadan Çık" düğmesi `odadan-cik` olayını gönderir. Sunucu öğrenciyi listeden siler ama verdiği oyları silmez. Tarayıcıdaki `oturum` silinir, böylece sayfa yenilense de odaya otomatik dönülmez.
5. Oda kapanırsa, öğrenci atılırsa ya da otomatik katılım başarısız olursa da `oturum` silinir ve form açılır. Adı form kutusuna hazır yazılı gelir.
6. Öğretmen ekranındaki yazı "Toplam X oy · Odada Y kişi" olarak değişti, çünkü odadan çıkanların oyları da sayılmaya devam ediyor.

## Parça 4 - Anlık sonuç grafiği

**Kurulan kütüphane (npm ile):**
- **chart.js** (4.6.x): Verilen sayılardan tarayıcıda animasyonlu grafik çizer. Dosyası internetten değil kendi sunucumuzdan verilir (`/kutuphane/chart.umd.min.js`), böylece internet olmasa da çalışır.

**Dosyalar:**
- `public/grafik.js` (yeni): İki sayfanın ortak grafik kodu. `grafikOlustur(canvas)` boş grafiği kurar, `grafigiGuncelle(grafik, sonuclar)` yeni sayılarla çubukları günceller. `HARFLER` listesi de artık burada.
- `server.js`: `node_modules/chart.js/dist` klasörü `/kutuphane` adresinden verilir. `sonuclariGonder` artık sonuçları öğretmene ve **sadece oy vermiş** öğrencilere gönderir.
- `db.js`: `oyVerenler(soruId)` eklendi. Bir soruya oy vermiş tarayıcı kimliklerini listeler.
- `public/ogretmen.html`: Düz yazılı oy listesinin yerine grafik geldi.
- `public/index.html`: Oy verince açılan "Anlık sonuçlar" grafiği eklendi.
- `public/stil.css`: Grafik kutusunun stili eklendi.

**Nasıl çalışıyor:**
1. Sayfa açılınca boş bir grafik bir kez oluşturulur (`new Chart(...)`).
2. Biri oy verince sunucu SQL ile oyları sayar ve `sonuclar` olayıyla `{ soruId, sonuclar }` paketini gönderir.
3. Tarayıcı paketi alınca `grafik.data` içindeki sayıları değiştirir ve `grafik.update()` çağırır. Chart.js çubukları sayfa yenilenmeden, kayarak yeni boyuna getirir.
4. Grafik yatay çubuklu (`indexAxis: "y"`), çünkü telefonda uzun seçenek yazıları yan yana daha rahat sığar. Yüksekliği seçenek sayısına göre ayarlanır (seçenek başına 48 piksel).
5. Oy vermemiş öğrenciye sonuç **sunucu tarafında** hiç gönderilmez. Yani F12 ile bakılsa bile sonuç görülemez. Yeni soru gelince öğrencinin grafiği tekrar gizlenir.
6. Öğrenci oy verdikten sonra sayfayı yenilerse grafik hemen geri gelir.

## Parça 5 - Puan tablosu

Yeni kütüphane kurulmadı.

**Puan kuralı (bizim seçimimiz):** Doğru cevap verenler arasındaki sıraya göre: 1. doğru = 100, 2. doğru = 95, 3. doğru = 90 ... en az 5 puan. Yanlış cevap ve anket sorusu = 0 puan.
Formül: `puan = max(100 − 5 × (doğru sırası − 1), 5)` → `db.js` içindeki `puanHesapla` fonksiyonu.

**Dosyalar:**
- `db.js`: `sorular` tablosuna `dogru_secenek_id`, `oylar` tablosuna `puan` sütunu eklendi. Eski veri tabanı silinmeden `sutunEkle` ile güncellenir (`PRAGMA table_info` + `ALTER TABLE`). Yeni fonksiyonlar: `puanHesapla`, `puanTablosu`. `oyEkle` artık puanı da hesaplayıp kaydeder.
- `server.js`: Soru gönderirken doğru seçenek alınır. Yeni olay: `cevabi-goster` (soruyu kapatır). Yeni yardımcılar: `puanTablosunuGonder`, `soruyuOgrenciyeGonder`.
- `public/ogretmen.html`: Her seçeneğin yanında "Doğru" işareti, "Doğru cevap yok (anket)" işareti, "Cevabı Göster / Oylamayı Bitir" düğmesi ve canlı puan tablosu.
- `public/index.html`: Yarışma sorusu etiketi, cevap gösterilince yeşil/kırmızı düğmeler, "+95 puan" mesajı, puan tablosu (ilk 10 + kendi sıram).
- `public/stil.css`: Yeşil/kırmızı düğme, puan tablosu ve "Doğru" işareti stilleri.

**Nasıl çalışıyor:**
1. Öğretmen soru yazarken bir seçeneğin yanındaki "Doğru"yu seçerse soru yarışma sorusu olur. Seçmezse anket olur.
2. Doğru cevabın id'si sadece sunucuda (`oda.aktifSoru.dogruSecenekId`) ve veri tabanında durur. Öğrencilere giden pakette `dogruSecenekId: null` olur, yani F12 ile de görülemez.
3. Öğrenci oy verince sunucu, bu sorunun doğru seçeneğine daha önce kaç oy geldiğini sayar (`COUNT`). Öğrenci bir sonraki sıradadır ve puanı ona göre hesaplanıp `oylar.puan` sütununa yazılır. Öğrenciye o an doğru mu yanlış mı olduğu söylenmez.
4. Öğretmen puan tablosunu her oyda canlı görür.
5. Öğretmen "Cevabı Göster"e basınca `kapandi = true` olur: artık oy kabul edilmez. Sunucu her öğrenciye sorunun son halini (doğru cevap + kendi puanı) ve puan tablosunu gönderir.
6. Puan tablosu SQL ile hesaplanır: odaya katılan her tarayıcı için bütün sorulardaki `puan` toplamı (`SUM`). Eşit puanlılar aynı sırayı alır (1, 2, 2, 4).
7. Öğrencilere ilk 10 kişi + kendi sırası gönderilir. Tarayıcı kimlikleri hiç gönderilmez (başkasının yerine geçilmesin diye). Kendi satırı sunucunun koyduğu `ben: true` işaretiyle vurgulanır.
8. Sayfa yenilenirse ya da cevap gösterildikten sonra katılınırsa aynı kapalı görünüm tekrar gelir.

## Parça 6 - Geri sayım süresi

Yeni kütüphane kurulmadı.

**Kararlarımız:** Puan yine sıraya göre (100, 95, 90...). Süre bitince oylama kapanır ve cevap **otomatik** gösterilir. Süre kutusunda 30 saniye hazır gelir, öğretmen değiştirirse sonraki sorularda da aynı kalır. "Süresiz" işareti de var.

**Dosyalar:**
- `public/sayac.js` (yeni): İki sayfanın ortak geri sayım kodu. `sayaciBaslat(eleman, kalanMs, bitince)` ve `sayaciDurdur(eleman)`.
- `db.js`: `sorular` tablosuna `sure_sn` sütunu eklendi (süresizse boş).
- `server.js`: Soru gönderilirken süre alınır (5-300 sn ya da süresiz). Zamanlayıcı kurulur (`setTimeout`). "Cevabı Göster" işi `soruyuKapat(kod)` fonksiyonuna taşındı, böylece hem düğme hem zamanlayıcı aynı fonksiyonu kullanır. `kalanSure(soru)` eklendi.
- `public/ogretmen.html`: Süre kutusu + "Süresiz" işareti, sonuçların üstünde geri sayım.
- `public/index.html`: Sorunun üstünde geri sayım. Süre bitince oy vermediyse düğmeler kilitlenir.
- `public/stil.css`: Sayaç stili (son 5 saniye kırmızı), süre satırı.

**Nasıl çalışıyor:**
1. Öğretmen soruyu gönderince sunucu bitiş anını hesaplar (`Date.now() + sure * 1000`) ve `setTimeout(() => soruyuKapat(kod), sure * 1000)` ile zamanlayıcı kurar.
2. Tarayıcılara bitiş saati değil **kalan süre** (`kalanMs`) gönderilir. Tarayıcı kendi saatine göre "şimdi + kalan süre" hesaplar. Böylece telefonun saati yanlış olsa da sayaç doğru çalışır.
3. Sayaç saniyede 4 kez güncellenir (`setInterval` 250 ms), son 5 saniyede kırmızı olur.
4. Süre bitince sunucu `soruyuKapat`ı çalıştırır: oylama kapanır, doğru cevap ve puan tablosu herkese gider, öğretmene `soru-kapandi` haberi gider.
5. Süre dolduktan sonra gelen oy, zamanlayıcı henüz çalışmamış olsa bile reddedilir (`Date.now() > soru.bitis`).
6. Öğretmen süreyi beklemeden "Cevabı Göster"e basabilir. `soruyuKapat` zamanlayıcıyı `clearTimeout` ile iptal eder. Yeni soru gönderilince ya da öğretmen çıkınca da eski zamanlayıcı iptal edilir.
7. Sayfayı yenileyen öğrenci sayacı kaldığı yerden görür, çünkü sunucu o anki kalan süreyi gönderir.

## Parça 7 - QR kodla katılım

**Kurulan kütüphane (npm ile):**
- **qrcode** (1.5.x): Bir yazıyı (bizde katılım adresini) QR kod resmine çevirir. Sunucuda çalışır, internet gerektirmez.

**Kararımız:** Telefonlar bilgisayara **aynı Wi-Fi** üzerinden bağlanır (`http://<bilgisayarın-wifi-adresi>:3000`). Hesap, ücret ya da internet gerekmez, veriler bilgisayarda kalır.

**Dosyalar:**
- `server.js`: `yerelAdresBul()` fonksiyonu Node'un `os` modülüyle bilgisayarın Wi-Fi adresini bulur (sanal ağ kartlarını ve 127.x / 169.254.x adreslerini atlar). Oda açılınca `http://<adres>:3000/?kod=4821` adresi için `QRCode.toDataURL` ile QR resmi üretilip öğretmene gönderilir. Sunucu açılınca terminale "Telefondan (aynı Wi-Fi): ..." adresi yazılır. IP kaydındaki `::ffff:` öneki silindi.
- `public/ogretmen.html`: Oda kodunun altında QR kod ve elle yazılabilecek adres. QR'a dokununca tam ekran büyür (projeksiyon için), tekrar dokununca küçülür.
- `public/index.html`: Adresteki `?kod=` bilgisi `URLSearchParams` ile okunup oda kodu kutusuna yazılır. Öğrenci daha önce başka bir odadaysa eski odaya otomatik dönmez.
- `public/stil.css`: QR kutusu ve tam ekran (`position: fixed; inset: 0`) stilleri.

**Nasıl çalışıyor:**
1. Sunucu `server.listen(3000)` ile bütün ağ kartlarını dinler, yani aynı Wi-Fi'daki telefonlar da bağlanabilir.
2. Öğretmen oda açınca sunucu o anki Wi-Fi adresini bulur, katılım adresini oluşturur ve QR'a çevirir. QR resmi `data:image/png;base64,...` biçiminde bir yazı olarak gider ve doğrudan `<img src>` içine konur, ayrı bir dosya gerekmez.
3. Öğrenci telefon kamerasıyla QR'ı okutunca tarayıcı `http://<adres>:3000/?kod=4821` adresini açar. Kod kutusu dolu gelir, öğrenci sadece adını yazar.

**Dikkat:**
- Bilgisayar ile telefonlar **aynı Wi-Fi'da** olmalı. Bazı okul/kurum ağları cihazların birbirini görmesini engeller (buna "istemci izolasyonu" denir). O zaman telefonun hotspot'u kullanılabilir.
- Windows Güvenlik Duvarı Node.js'i engelliyorsa telefon bağlanamaz. Node.js için "Özel ağ" izni verilmiş olmalı.

## Parça 7.5 - Görsel tasarım

**Kurulan paket (npm ile):**
- **@fontsource-variable/lexend** (5.3.0, OFL lisansı): Lexend yazı tipinin dosyaları. Lexend okumayı kolaylaştırmak için tasarlanmış, Türkçe karakterleri destekler. Dosyalar `/fontlar` adresinden kendi sunucumuzdan verilir; internet gerekmez, Google'a istek gitmez.

**Kararlarımız:**
- Renk paleti okulumuzun web sitesinden (nallihanmyo.ankara.edu.tr): lacivert `#0B2346`, altın `#C99B3B`, koyu lacivert `#071A34`, açık zemin `#F5F7FA`, arduvaz yazı `#44526A`.
- Aydınlık ve karanlık tema; varsayılan aydınlık. Üstteki düğmeyle değişir, seçim `localStorage`'a kaydedilir.
- Tasarım fikri: **optik form**. Seçenekler A-B-C-D yuvarlakları olan satırlar; dokununca yuvarlak kurşun kalemle karalanmış gibi dolar.
- Öğretmen ekranındaki doğru cevap yazısı **varsayılan olarak gizli** ("Doğru cevabı gör" ile açılır), çünkü öğretmen ekranı projeksiyona yansıtılabilir.

**Dosyalar:**
- `public/stil.css` (baştan yazıldı): Renkler en üstte değişken olarak (`--zemin`, `--ana`, `--altin`...). `:root[data-tema="koyu"]` bölümü aynı değişkenlere koyu tema değerlerini verir; sayfanın geri kalanı sadece değişken isimlerini kullandığı için tema tek satırla değişir.
- `public/tema.js` (yeni): `<head>` içinde, sayfa çizilmeden önce çalışır. Kayıtlı temayı `<html data-tema="...">` olarak uygular (açılışta yanlış tema görünmesin diye). Düğmeye basınca temayı değiştirir, kaydeder ve `temadegisti` olayı yayar.
- `public/grafik.js`: Grafik renklerini CSS değişkenlerinden okur (`renkOku`), `temadegisti` olayında yeniden boyar. Soru kapandıysa doğru çubuğu yeşil yapar. Kutu boyu değişince `grafik.resize()` çağırır. Puan tablosu satırını oluşturan ortak `puanSatiriOlustur` buraya taşındı.
- `public/sayac.js`: Sayaç artık büyük sayı + kısalan altın çubuk. Çubuk oranı için sunucu toplam süreyi (`sureMs`) de gönderir.
- `public/index.html`: Üst şerit (logo + tema düğmesi), optik form satırları, puan mührü, "Doğru cevap / Senin cevabın" etiketleri.
- `public/ogretmen.html`: Üst şerit, geniş ekranda iki sütun (solda kod-QR-katılanlar, sağda sonuçlar-soru formu-puan tablosu), oda kodu 4 ayrı kutu, gizli doğru cevap.
- `server.js`: `/fontlar` yolu ve sayaç için `sureMs`.

**Animasyonlar (hepsi stil.css'te, `@keyframes` ile):**
- `rakam-cevir`: Oda açılınca kodun rakamları sırayla dönerek belirir (`animation-delay: calc(var(--sira) * 120ms)`).
- `karala`: Seçilen seçeneğin yuvarlağı düzensiz bir lekeyle dolar.
- `muhur-bas`: Cevap gösterilince puan, büyükten küçülerek altın mühür gibi basılır.
- `nabiz`: Son 5 saniyede sayaç sayısı her saniye atar.
- `prefers-reduced-motion`: Telefonda "hareketi azalt" açıksa bütün animasyonlar kapanır.

**Mobil uyum:** Öğretmen sayfasındaki iki sütun `grid-template-columns: 360px minmax(0, 1fr)` ile yapıldı. `minmax(0, 1fr)` ve `min-width: 0` olmadan grafik sütunu daraltmıyordu ve telefonda sayfa yana taşıyordu (test sırasında bulundu ve düzeltildi).

## Parça 8 - Test ve hata düzeltme

Yeni paket kurulmadı. 48 durum denendi, sonuçlar `TEST-SONUCLARI.md` dosyasında tablo halinde (durum, beklenen, gerçekleşen, sonuç).

**Nasıl test edildi:**
- Gerçek öğretmen ve öğrenci sayfalarında gerçek tıklamalarla ("Çıkar", "Odadan çık", tema düğmesi...).
- Kalabalık sınıf (25 öğrenci) ve hile denemeleri için tarayıcının konsolunda `io({ forceNew: true })` ile ayrı Socket.IO bağlantıları açıldı. Her bağlantı ayrı bir öğrenci gibi davrandı.
- KVKK'daki 14 günlük IP silme kuralı, veri tabanının **kopyası** üzerinde tarihler geriye alınarak denendi (gerçek veriye dokunulmadı).

**Bulunan ve düzeltilen hatalar (server.js):**
1. **Sunucu çöküyordu:** F12 konsolundan `socket.emit("odaya-katil", null)` gönderilince `bilgi.kod` satırı hata veriyor ve bütün sunucu kapanıyordu. Çözüm: `guvenliNesne(veri)` (nesne değilse `{}` kullan) ve `guvenliCevap(cevap)` (fonksiyon değilse boş fonksiyon kullan). Bu ikisi her olayın ilk satırında çağrılıyor.
2. **Öğretmenin odası sahipsiz kalabiliyordu:** Öğretmen bağlantısı "odadan-cik" ya da "odaya-katil" gönderirse oda öğretmensiz kalıyor, hiç kapanmıyordu. Çözüm: rol kontrolleri (`socket.data.rol`). Öğrenciyi odadan çıkarma işi `ogrenciyiOdadanCikar(socket)` fonksiyonunda toplandı. Başka odaya geçen öğrenci de önce eski odasından çıkarılıyor.
3. **Türkçe büyük/küçük harf:** "İSMAİL".toLowerCase() → "i̇smai̇l" (noktalı i) olduğu için "ismail" ile eşleşmiyordu. Çözüm: `kucukHarf()` → `toLocaleLowerCase("tr")`.

**Öğrenilen ders:** Sayfadaki kontroller (maxlength, disabled düğme, onay kutusu) sadece kolaylık içindir. Asıl kontrol sunucuda olmalı, çünkü tarayıcıdaki her şey değiştirilebilir.

## Parça 8.5 - Çoklu soru (test modu)

Yeni paket kurulmadı.

**Kararlarımız:** Öğretmen ekranında "Hızlı soru" ve "Test" sekmeleri. Öğrenci bütün soruları tek sayfada alt alta görür, "Cevapları gönder"e basana kadar değiştirebilir. Teste toplam süre (varsayılan soru sayısı × 30 sn, "Süresiz" de olur). Puan her soruda sıra puanı (100, 95, 90...), sıra = testi gönderme sırası. Sonuçta her soru yeşil/kırmızı + "8/10 doğru" + toplam puan mührü. Testler kaydedilip tekrar kullanılmaz.

**Dosyalar:**
- `db.js`: Yeni `testler` tablosu (oda, zaman, süre). `sorular` tablosuna `test_id` sütunu (hızlı soruda boş). Yeni fonksiyon `testEkle`. `soruEkle` artık isteğe bağlı `testId` alıyor.
- `server.js`:
  - `soruyuDogrula(bilgi, dogruZorunlu)`: soru kontrolleri tek fonksiyona taşındı; hem hızlı soru hem test kullanır (testte doğru cevap zorunlu).
  - `sureyiDogrula`, `tabloAcikMi`, `acikOlaniKapat` (yeni soru/test başlarken açık olanı kapatır, sahipsiz kalmasın).
  - Test fonksiyonları: `ogrenciIcinTest`, `testiOgrenciyeGonder`, `testSonuclariniGonder`, `testCevaplariniTemizle`, `testCevaplariniKaydet`, `testiKapat`.
  - Yeni olaylar: `test-baslat` (öğretmen), `test-taslak` (öğrenci her işaretlemede), `testi-gonder` (öğrenci), `testi-bitir` (öğretmen).
- `public/ogretmen-test.js` (yeni): Sekmeler, "+ Soru ekle" ile büyüyen test formu, her soru için ayrı grafik, "Cevapları göster".
- `public/ogrenci-test.js` (yeni): Alt alta sorular, "3/10 cevaplandı", seçim değiştirme, "Cevapları gönder", sonuç ekranı.
- `public/ogretmen.html`, `public/index.html`: Yeni bölümler ve iki yeni script. Puan tablosu öğrenci sayfasında soru bölümünün dışına taşındı (hızlı soru ve test ortak kullanır).
- `public/grafik.js`: `grafigiSil` (yeni test başlayınca eski grafikleri temizler).
- `public/stil.css`: Sekmeler, test soru blokları, öğrencide üstte sabit duran sayaç + ilerleme (`position: sticky`).

**Nasıl çalışıyor:**
1. Öğretmen soruları yazıp "Testi başlat"a basar → `test-baslat` ile hepsi tek mesajda gider. Sunucu her soruyu `soruyuDogrula` ile kontrol eder; hata varsa "3. soru: Doğru cevabı işaretlemelisin." gibi soru numaralı uyarı döner.
2. Sunucu önce `testler` tablosuna, sonra her soruyu `sorular` tablosuna (`test_id` ile) kaydeder. Öğrencilere `yeni-test` gider; doğru cevaplar `null` olarak gider (F12 ile görülemez).
3. Öğrenci her işaretlemede `test-taslak` gönderir; sunucu taslağı hafızada tutar. Sayfa yenilenirse cevaplar taslaktan geri gelir.
4. "Cevapları gönder" → `testi-gonder`. Sunucu cevapları temizler (`testCevaplariniTemizle`: sadece bu testin soruları ve geçerli seçenekler) ve her soru için mevcut `oyEkle`'yi çağırır. Puan, o soruyu daha önce doğru cevaplayıp gönderenlerin sayısına göre hesaplanır; gönderimler sırayla işlendiği için "gönderme sırası" kendiliğinden oluşur.
5. Süre bitince ya da öğretmen "Cevapları göster"e basınca `testiKapat` çalışır: "Gönder"e basmamış ama işaretlemiş öğrencilerin taslakları (son değişiklik zamanına göre sırayla) otomatik gönderilir, sonra herkese sonuç ve puan tablosu gider.
6. Hızlı soru ve test aynı `oylar` tablosunu kullandığı için puan tablosu ikisinin toplamını gösterir.

## Güvenlik denetimi ve düzeltmeler (Parça 9 öncesi)

Ayrıntılı rapor: `GUVENLIK-RAPORU.md` (13 bulgu, OWASP Top 10 tablosu, saldırı denemeleri ve yeniden test sonuçları). Yeni paket kurulmadı.

**Neler değişti:**
- `server.js`:
  - **Köken kontrolü (`allowRequest`):** Socket.IO bağlantısının `Origin` başlığı kendi adresimiz değilse reddedilir. Başka bir site, öğrencinin tarayıcısını kullanarak bağlanamaz.
  - **Güvenlik başlıkları:** `app.disable("x-powered-by")` ve CSP, X-Frame-Options gibi başlıkları ekleyen küçük bir ara katman (middleware).
  - **Sınırlar:** Her cihaz (IP) bir odaya 1 kişi olarak katılabilir (`oda.ipKimlikleri`). 5 yanlış koddan sonra 1 dakika bekleme (`yanlisKodDenemeleri`). Bağlantı başına saniyede 20 mesaj (`socket.use`). Cihaz başına 3 açık oda. Oda başına 100 kişi. Kod üretme döngüsü en fazla 100 deneme yapar (sunucu donmasın).
  - **İsim temizleme (`isimTemizle`, `ISIM_KURALI`):** Görünmez karakterler silinir, sadece Latin harfleri, rakamlar ve `. ' -` kabul edilir.
  - **`olayKaydet`:** Güvenlik olayları `olaylar` tablosuna yazılır.
- `db.js`: `olaylar` tablosu. `eskiVerileriAnonimlestir` (eski adı `eskiIpleriSil`): 14 günü geçen odalarda isim, IP ve tarayıcı kimliği anonimleşir, eski olaylar silinir. `katilimciEkle` aynı kişi için yeni satır eklemiyor, var olanı güncelliyor.
- `public/ogretmen.html`: Puan tablosu soru/test açıkken gizli, yanında "Tabloyu gör" düğmesi. Sayfa sunucu bilgisayarı dışından açılınca ağ uyarısı çıkıyor.
- `public/ogretmen-test.js`: Test başlayınca tablo gizleniyor, test bitince açılıyor.
- `public/index.html`: Tarayıcı kimliği `crypto.getRandomValues` ile üretiliyor. KVKK metni güncellendi (14 gün sonra isim de silinir, IP tek başına kanıt değildir).

**Önemli (test ederken):** Her cihazdan bir kişi kuralı yüzünden aynı bilgisayardan birden fazla sekmeyle öğrenci olarak girilemez. Test için farklı cihazlar gerekir. Ya da aynı bilgisayarın farklı adreslerini kullanın: `localhost`, `127.0.0.1` ve Wi-Fi adresi farklı cihaz sayılır.

## Parça 8.6 - Liderlik ekranı, giriş ekranı, cihaz bilgisi

Yeni paket kurulmadı.

**Kararlarımız:** Puan tablosu soruların altından ve öğretmen panelinden kaldırıldı. Öğretmen cevapları gösterdikten sonra (soruları tek tek açıklayabilsin diye) "Liderlik tablosunu göster"e kendisi basar; herkesin ekranında podyumlu liderlik ekranı açılır. "/" adresi giriş seçim ekranı oldu. Öğretmen PIN'i yok. Cihaz bilgisi (işletim sistemi + tarayıcı) sadece veri tabanında tutulur.

**Dosyalar:**
- `public/index.html` (yeni): Giriş ekranı. "A: Öğrenci girişi" ve "B: Öğretmen girişi" kartları (optik form teması). Eski `/?kod=4821` linkleri ve odada kayıtlı öğrenciler `ogrenci.html`'e yönlendirilir. GÜVENLİK: kod sadece 4 rakamsa kullanılır, hedef her zaman kendi sayfamızdır (açık yönlendirme açığı yok).
- `public/ogrenci.html`: Eski `index.html` bu ada taşındı (`git mv`, geçmişi korundu). Soruların altındaki puan tablosu kaldırıldı. KVKK metnine cihaz türü ve "ilk 10'a girersen adın ve puanın sınıfa gösterilir" eklendi.
- `public/liderlik.js` (yeni): İki sayfanın ortak liderlik ekranı. `liderligiGoster(paket, kapat)` ekranı oluşturur; `liderligiEkrandanKaldir()` kapatır. Animasyon: alttan kayarak açılma, podyum basamaklarının yükselmesi, isimlerin 3. → 2. → 1. sırayla belirmesi, puanların 0'dan sayması (`requestAnimationFrame`), 4-10. sıraların kayarak gelmesi. "Hareketi azalt" ayarında animasyonsuz.
- `server.js`: `liderligiGonder`, `acikSoruVarMi`, `liderligiKapat`; yeni olaylar `liderlik-goster` ve `liderlik-kapat`; `cihazBilgisi(userAgent)`. QR adresi `/ogrenci.html?kod=...` oldu. Eski `puanTablosunuGonder` kaldırıldı.
- `db.js`: `katilimcilar.cihaz` sütunu; 14 gün sonra silinir.
- `public/ogretmen.html`: Sol sütunda "Liderlik tablosu" kartı (soru/test açıkken düğme kapalı). Büyük QR artık `<main>`'in dışında ayrı tam ekran katman (`qrTamEkran`).
- `public/stil.css`: Giriş ekranı, liderlik ekranı, yeni QR katmanı ve mobil iyileştirmeler (44 px dokunma alanı, 360 px altı ekranlar, uzun kelime kırma).
- `public/grafik.js`: Artık kullanılmayan `puanSatiriOlustur` silindi.

**Nasıl çalışıyor (liderlik):**
1. Öğretmen düğmeye basar → `liderlik-goster`. Sunucu iki şeyi kontrol eder: istek o odanın öğretmeninden mi geliyor ve **açık soru/test yok mu** (`acikSoruVarMi`). Açık soru varken tablo açılsaydı, puanı artanın doğru cevap verdiği anlaşılırdı.
2. Sunucu `oda.liderlikAcik = true` yapar ve `liderlik` paketini gönderir: öğretmene ilk 10, her öğrenciye ilk 10 + kendi sırası (tarayıcı kimlikleri gönderilmez). Tablo açıkken katılan ya da sayfayı yenileyen öğrenci de tabloyu alır.
3. Öğretmen "Kapat"a (ya da Esc'ye) basınca ya da yeni soru/test başlayınca `liderligiKapat` herkese `liderlik-kapandi` gönderir.

**Cihaz bilgisi:** `cihazBilgisi` User-Agent'ı 300 karaktere kısaltır, basit kalıplarla işletim sistemini (iOS, Android, Windows, ChromeOS, macOS, Linux, Diğer) ve tarayıcıyı (Edge, Opera, Samsung Internet, Firefox, Chrome, Safari, Diğer) bulur. Sonuç her zaman bu sabit listelerden biridir; ham User-Agent kaydedilmez. 1,6 MB'lık zararlı bir yazı 0,4 ms'de işlenir (ReDoS yok).

**QR düzeltmesi:** Büyük QR eskiden sol sütunun içinde büyüyordu. Sol sütun geniş ekranda `position: sticky` olduğu için kendi katmanını (stacking context) oluşturuyor; bu yüzden sağ sütundaki form öğeleri QR'ın üstünde görünüyor ve QR okunmuyordu. Artık QR sayfanın en üst seviyesindeki ayrı bir katmanda (`z-index: 40`, opak zemin) açılıyor.

## Parça 8.7 - Son 5 saniye sesi

Yeni paket kurulmadı, ses dosyası eklenmedi.

**Kararlarımız:** Önizlemede 3 ses dinlendi, "A: Klasik bip" seçildi. Ses sadece öğrenci telefonlarında çalar; öğretmen ekranı sessizdir. Hızlı soruda ve test modunda çalışır. Öğrenci sesi kapatabilir.

**Dosyalar:**
- `public/ses.js` (yeni): Sesi kodda üretir (Web Audio API = tarayıcının içindeki ses motoru). `tonCal(frekans, sure)` bir "osilatör" (ses dalgası üreten parça) ve bir "kazanç" (ses yüksekliği) parçası oluşturup hoparlöre bağlar; ses yavaşça kısılarak biter ("çıt" sesi olmasın). `geriSayimSesi(kalanSaniye)`: 5-4-3-2-1'de 880 Hz kısa bip, 0'da 1320 Hz uzun ton. Ses düğmesi seçimi `localStorage`'da `ses` adıyla saklanır (tema gibi).
- `public/sayac.js`: Ekrandaki sayı değişince, sayfada `geriSayimSesi` fonksiyonu varsa onu çağırır. Öğretmen sayfası `ses.js`'i yüklemediği için orada fonksiyon yoktur ve ses çalmaz. Test modu da aynı sayacı kullandığı için ses orada da çalar.
- `public/ogrenci.html`: Üst şeride ses aç/kapat düğmesi (hoparlör simgesi) eklendi; `ses.js` yüklendi.
- `public/stil.css`: Üst şeritteki iki düğmenin yan yana durması ve ses simgesinin açık/kapalı haline göre değişmesi.

**Neden ilk dokunuşta hazırlanıyor?** Tarayıcılar (özellikle iPhone Safari), kullanıcı sayfaya dokunmadan ses çalmaya izin vermez; yoksa reklamlar kendiliğinden ses çıkarırdı. Bu yüzden ses motoru öğrencinin sayfadaki ilk dokunuşunda (Katıl, şık seçme, herhangi bir yer) açılır. Sayfa yenilenip öğrenci hiçbir yere dokunmazsa o soruda ses çalmayabilir. iPhone sessiz moddaysa ses hiç çalmaz (telefonun kuralı).

## Parça 8.8 - Odayı kapat düğmesi, ankette cevap değiştirme

Yeni paket kurulmadı.

**Kararlarımız:** Öğretmen odayı sayfadan çıkmadan kapatabilir; sonra "Yeni oda oluştur" ya da "Ana menüye dön" seçer. Cevap değiştirme SADECE hızlı sorudaki puansız anket sorularında var. Puanlı sorular ilk seçimde kilitlenir, test modu değişmedi ("Cevapları gönder" kilitler). Öğrenciler grafiği oylama bitince görür.

**Dosyalar:**
- `server.js`:
  - `odayiKapat(kod)` (yeni): Odayı kapatmanın tek yeri. Öğrencilere `oda-kapandi` gönderir, zamanlayıcıları durdurur, kapanış zamanını kaydeder (`vt.odaKapat`), herkesi Socket.IO odasından çıkarır (`socketsLeave`) ve odayı siler. Hem öğretmen sekmeyi kapatınca (`disconnect`) hem de yeni `oda-kapat` olayında çalışır.
  - `oda-kapat` olayı (yeni): GÜVENLİK: sadece o odanın öğretmeni kapatabilir (öğrenci gönderirse "Kapatılacak bir odan yok." cevabı gelir). Kapatınca bağlantının oda bilgisi silinir.
  - `oy-ver`: Öğrencinin önceki oyu varsa: soru puanlıysa reddedilir ("Bu soruya zaten oy verdin."); puansız anketse `vt.oyDegistir` ile eski oy güncellenir ve öğretmenin grafiği yenilenir.
  - `sonuclariGonder` ve `soruyuOgrenciyeGonder`: Öğrencilere grafik artık sadece soru kapanınca gider.
- `db.js`: `oyDegistir(soruId, secenekId, tarayiciId)` (yeni): `UPDATE` ile var olan oy satırının şıkkını değiştirir; yeni satır eklenmez, yani aynı kişinin çift oyu olmaz. Artık kullanılmayan `oyVerenler` silindi.
- `public/ogretmen.html`: Sol sütunun altında "Odayı kapat" kartı (önce `confirm` ile onay sorulur). Kapanınca "Oda kapatıldı" kartı: "Yeni oda oluştur" sayfayı yeniden yükler (temiz "Yeni oda" ekranı), "Ana menüye dön" `/` adresine gider.
- `public/ogrenci.html`: `oyKaydedildiMesaji()`: puanlı soruda düğmeleri kilitler; ankette düğmeleri açık bırakır ve "Oylama bitene kadar değiştirebilirsin" yazar. Yeni şık seçilince eski karalama silinir. Süre bitince düğmeler her durumda kilitlenir.

**Neden grafik oylama bitince?** Cevap değiştirilebilen bir ankette öğrenci grafiği görürse çoğunluğa bakıp cevabını ona çevirebilir. Grafik kapanışta gösterilince herkes kendi fikrini verir.

**Test (ayrı kopya, 3001 portu):** Ankette A → B değişikliği sonrası öğretmen grafiği [1, 1, 0] gösterdi, veri tabanında öğrenci başına tek satır vardı. Sayfa yenilenince seçim ve değiştirme hakkı korundu. Oylama bitince değiştirme reddedildi ve grafik göründü. Puanlı soruda ikinci oy reddedildi. Öğrencinin `oda-kapat` göndermesi reddedildi. Odayı kapatınca iki öğrenci de katılma formuna döndü, kapanış zamanı kaydedildi; "Yeni oda oluştur" ve "Ana menüye dön" çalıştı. 5 saniyelik ankette süre bitince düğmeler kilitlendi.

## Parça 9a - GitHub temizliği, readme ve örnek veri tabanı

Yeni paket kurulmadı.

- `CLAUDE.md` ve `YOL-HARITASI.md`: GitHub'dan kaldırıldı (`git rm --cached`: dosya Git'in takibinden çıkar ama bilgisayardan silinmez) ve `.gitignore`'a eklendi. Bilgisayarımızda duruyorlar. Not: Eski commit'lerin içinde hâlâ bulunuyorlar (geçmiş yeniden yazılmadı).
- `readme.md` (yeni): Projenin ne olduğu, özellikler, kullanılan teknolojiler, kurulum (Node.js 24 ve üstü, `npm install`, PowerShell için `npm.cmd` notu), çalıştırma (`node server.js`), bilinmesi gerekenler (güvenlik duvarı izni, öğretmen sayfası sunucu bilgisayarında, IP başına 1 öğrenci olduğu için farklı cihazlarla deneme, okul Wi-Fi'ı, KVKK), örnek veri tabanının nasıl açılacağı, klasör yapısı.
- `veritabani-ornek.sql` (yeni): Tablo yapıları + uydurma demo dersi: 1 oda (4821), 5 öğrenci (IP'ler 10.0.0.11-15), 2 anket + 2 yarışma sorusu, 3 soruluk 1 test, 3 güvenlik olayı. Veri, uygulamanın kendi `db.js` fonksiyonlarıyla (oyEkle, oyDegistir...) ayrı, geçici bir veri tabanında üretildi; bu yüzden puanlar gerçek kurala göre hesaplandı. Gerçek veri tabanımıza (`veri/anket.db`) dokunulmadı. Dosya boş bir veri tabanına yüklenerek denendi: bütün tablolar doldu, puan sıralaması doğru (Elif 485, Zeynep 370, Can 345, Ayşe 285, Mehmet 280).

## Parça 9b - Kod açıklaması ve yapay zekâ kullanımı belgeleri

Yeni paket kurulmadı.

- `KOD-ACIKLAMASI.md` (yeni, sadece bilgisayarımızda, `.gitignore`'da): Bütün dosyaların satır numaralı bloklar hâlinde basit Türkçe açıklaması (genel resim, server.js, db.js, üç HTML sayfası, test modu dosyaları, grafik.js, liderlik.js, sayac.js, ses.js, tema.js, stil.css, package.json ve diğerleri). Her bölümün sonunda "Hoca şunu sorarsa ne cevap veririz?" soruları var.
- `AI-KULLANIM.md` (yeni, sadece bilgisayarımızda): Her parçada Claude Code'un ne yaptığı, bizim hangi kararları verdiğimiz.
- Açıklama yazılırken eskimiş birkaç kod yorumu bulundu ve düzeltildi (kodun çalışması değişmedi, satır sayıları aynı kaldı):
  - `server.js` (satır 221-224)
  - `public/ogrenci.html` (satır 103, 105, 146, 219)
  - `public/grafik.js` (satır 2)
  - `public/ogrenci-test.js` (satır 5)

  Bu yorumlar, artık olmayan davranışları (örnek: öğrencinin grafiği oy verince görmesi) anlatıyordu.

## Parça 9c - Teknik rapor ve sunum

Projeye yeni paket kurulmadı. Belgeleri üretmek için `docx` (Word dosyası üretir) ve `pptxgenjs` (PowerPoint dosyası üretir) kütüphaneleri, projeye değil, geçici bir çalışma klasörüne kuruldu; `package.json` değişmedi. Belgeleri açıp PDF yapmak için bilgisayara LibreOffice kuruldu (ekip izniyle).

- `teslim-belgeleri/` klasörü (yeni, sadece bilgisayarımızda, `.gitignore`'da):
  - `Teknik-Rapor.docx` ve `Teknik-Rapor.pdf`: 25 sayfa. Kapak, özet, içindekiler, 10 bölüm (giriş, teknolojiler, mimari, veri tabanı, özellikler, güvenlik ve KVKK, test, sorunlar ve çözümler, yapay zekâ kullanımı, sonuç), kaynakça, kurulum eki. 12 şekil (mimari ve veri tabanı şeması, ekran görüntüleri), 7 tablo. Yazı tipi Times New Roman 12, satır aralığı 1,5.
  - `Sunum.pptx` ve `Sunum.pdf`: 16 slayt, yaklaşık 15 dakika (3 dakikası canlı demo). (Sonradan hocanın şablonuyla yeniden yapıldı: bkz. "Sunum hocanın şablonuyla yeniden yapıldı".) Her slaytın konuşmacı notlarında kimin konuşacağı ve ne söyleneceği yazıyor (PowerPoint/LibreOffice'te "Notlar" bölümü).
- Ekran görüntüleri, uydurma isimlerle (Ayşe, Mehmet, Zeynep, Can, Elif) yapılan bir deneme dersinden alındı. Deneme dersi, projenin geçici bir kopyasında (3001 portu) yapıldı; gerçek veri tabanına dokunulmadı. Bu bilgisayardaki sahte öğrencilerin hepsi aynı IP adresinden bağlandığı için "her cihazdan bir kişi" kuralı SADECE o geçici kopyada kapatıldı; projenin kodu değişmedi.
- Yanlış bilgi düzeltmesi: `KOD-ACIKLAMASI.md` grafik bölümünde `grafik.resize()` için yazılan "Parça 8'de bulunan hata buydu" ifadesi kanıtlanamadığı için "söylenmezse grafik eski boyutta kalır" olarak değiştirildi.

## Parça 9d - Son tam test ve teslim zip'i

Yeni paket kurulmadı.

- **Son tam test:** Projenin GitHub'daki son hali temiz bir geçici klasöre indirildi ve readme.md'deki adımlarla kuruldu: `npm install` hatasız çalıştı, 0 güvenlik açığı çıktı. Sunucu `node server.js` ile başlatıldı. Otomatik bir deneme dersinde 40 durum denendi, 40'ı da geçti (TEST-SONUCLARI.md, bölüm 10). Bu kez "her cihazdan bir kişi" kuralı açıktı. Öğrenciler üç farklı ağ adresinden bağlandı: 127.0.0.1, ::1 ve Wi-Fi adresi. Uygulamada değişiklik gerekmedi.
- **Teslim zip'i:** `25350158-25350105-NBP253.zip` proje klasöründe duruyor (`.gitignore`'daki `*.zip` kuralıyla GitHub'a gitmez). İçinde aynı adlı tek bir klasör var:
  - Kod: `server.js`, `db.js`, `public/`, `package.json` ve `package-lock.json`
  - Belgeler: `readme.md`, `LICENSE`, `veritabani-ornek.sql`, ACIKLAMA, ILERLEME, TEST-SONUCLARI, GUVENLIK-RAPORU
  - `teslim-belgeleri/`: rapor ve sunum, PDF ile Word/PowerPoint halleri

  Zip, Windows'un kendi `tar` aracıyla yapıldı. (`Compress-Archive` klasör ayracını `\` yazıyor; zip Mac'te ya da Linux'ta açılırsa klasörler bozulabilirdi.) Zip boş bir klasöre açılıp `npm install` + `node server.js` ile denendi: bütün sayfalar açıldı. Dosyalar Git'in kayıtlı halinden alındı (`git archive`); böylece yereldeki gizli ya da kişisel dosyalar karışmadı. Zip'e girmeyenler: `node_modules`, gerçek veri tabanı (`veri/`), `.git`, CLAUDE.md, YOL-HARITASI.md, KOD-ACIKLAMASI.md, AI-KULLANIM.md.

## Sunum hocanın şablonuyla yeniden yapıldı (22 Aralık)

Hoca sunum şablonu (nbp253-sunum-sablonu.pptx), yönergesi ve kullanım rehberini gönderdi. Sunum bunlara göre baştan yapıldı. Yeni paket kurulmadı.

- `teslim-belgeleri/`: eski `Sunum.pptx` ve `Sunum.pdf` silindi. Yerine `nbp253-p06-sunum.pptx` ve `nbp253-p06-sunum.pdf` geldi. Dosya adı rehbere uygun: Türkçe karakter yok, boşluk yok.
- Sunum hocanın şablon dosyasının içine yazıldı. Düzenler, renkler ve yazı tipleri değişmedi; yalnızca yönlendirme yazılarının yerine bizim içeriğimiz kondu.
- 12 slayt: Kapak, İçindekiler, Problem ve Amaç, Yapılan İş, Gösterim, Teknik Yapı (sağda veri modeli çizimi), Önemli Kod Parçası, Sonuç, İş Bölümü, Kaynakça, Yapay Zekâ Kullanım Beyanı, Sorular.
- Şablondaki "Sonuç Tablosu" slaytı silindi. Rehbere göre bu slayt araştırma ve inceleme projeleri içindir; bizimki bir uygulama projesi.
- Yönergenin kurallarına uyuldu:
  - Bir slaytta en çok 6 satır metin var (Kaynakça bu sınırın dışında).
  - Kod slaytında 14 satır var (sınır 15). Kod `db.js` dosyasındaki `oyEkle()` fonksiyonu. Slaytta okunabilsin diye uzun satırlar bölündü ve yorumlar kısaltıldı.
  - Sunum yaklaşık 10 dakika, ardından 5 dakika soru.
- Her slaytın Notlar bölümünde ne kadar süreceği ve ne söyleneceği yazıyor.
- İş bölümü slaytında bütün bölümler (problem ve amaç, yapılan iş, teknik yapı, gösterim, sonuç) iki üyede ortak; ekip her bölümü kendisi parça parça anlatacak (ekip kararı).
- Ekip isteğiyle sonradan: İçindekiler'deki "Süre: 10 dakika sunum, 5 dakika soru" kutusu ve Yapılan İş'teki "Ara demo videosu çekilmedi" satırı kaldırıldı.
- Yapay zekâ beyanı tablosu üç sütunlu: Araç, Nerede kullanıldı, Çıktı nasıl denetlendi. Kodu Claude Code yazdı. Özellik, teknoloji ve tasarım kararları, denemeler ve denetim ekibe ait.
- Yedek ekran görüntüsü slaytı eklenmedi (ekip kararı: canlı gösterim yapılacak).
- Teslim zip'i (`25350158-25350105-NBP253.zip`, masaüstünde) yeni sunumla yeniden yapıldı.

## Parça 10 - Yeni tasarım ve projeksiyon sayfası (30 Aralık)

Yeni paket kurulmadı. Üç taslaktan (sadece bizim bilgisayarımızda duruyor) ekip "A - Adım adım"ı seçti ve bütün sayfalara uygulandı.

**Neden değişti?** Eski öğretmen ekranında aynı anda 6 kart ve 10 düğme vardı; telefonda sayfa yaklaşık 3,5 ekran boyundaydı. Bazı yazı ve çerçevelerin rengi zeminden yeterince ayrılmıyordu.

- `public/projeksiyon.html` (yeni): sınıfa yansıtılan ayrı sayfa. Katılım kodu ve QR'ı, soruyu, kalan süreyi, kaç cevap geldiğini, sonuçları ve liderlik tablosunu büyük yazıyla gösterir. Düğmesi yoktur, öğretmen panelinden yönetilir.
- `server.js`: projeksiyon için üç ekleme.
  - `perdeDurumu()`: projeksiyonda görünecek bilgiyi hazırlar. Oylama sürerken doğru cevabı ve oy dağılımını **hiç koymaz**; sadece "kaç cevap geldi" sayısı gider.
  - `perde-baglan`: oda açılınca sunucu 32 karakterlik rastgele bir **anahtar** (tahmin edilemeyen gizli yazı) üretir ve yalnız öğretmene verir. Projeksiyon sayfası bu anahtarla bağlanır. Oda kodunu bilen öğrenci bu sayfaya bağlanamaz.
  - `test-sorusu-goster`: test bitince öğretmen "Önceki / Sonraki" ile hangi soruya bakıyorsa projeksiyon da onu gösterir.
- `public/ogretmen.html` ve `ogretmen-test.js`: ekranda her an tek iş var. Üstte adımlar (Hazırla, Oylat, Göster), altta hep aynı yerde duran tek ana düğme. Diğer işler sağ üstteki "Menü"de. `gorunumSec()` hangi bölümün, `adimSec()` hangi adımın görüneceğini ayarlar. Testin sonuçları alt alta değil, tek tek gezilir.
- `public/ogrenci.html`, `ogrenci-test.js`, `index.html`: aynı görünüm. Üstte öğrencinin adı ve oda kodu yazar. KVKK metninin kısa özeti hep görünür, tamamı tıklayınca açılır.
- `public/grafik.js`: çubukları yine Chart.js çiziyor. Yazılar (harf, seçenek, "17 kişi (%65)", "✓ Doğru cevap") artık resmin içinde değil, sayfada gerçek yazı; ekran okuyucu da okuyabiliyor.
- `public/liderlik.js`: tablo açıkken arkadaki sayfa kilitlenir (`inert`), kapanınca klavye odağı eski yerine döner.
- `public/stil.css`: baştan yazıldı. Renkler yine okulun lacivert ve altını.

**Erişilebilirlik (herkesin kullanabilmesi):** hedef WCAG 2.2 AA (uluslararası erişilebilirlik ölçütü). Yazı-zemin kontrastı en az 4,5; düğmeler en az 44 piksel; bütün kutuların etiketi var; menü ve pencereler klavyeyle kullanılıyor; doğru/yanlış yalnız renkle değil ✓ / ✗ ve yazıyla da belli; "hareketi azalt" ayarına uyuluyor.

**Test (geçici bir kopyada; gerçek veri tabanına dokunulmadı):**
- Sunucu: 3 farklı ağ adresinden 3 deneme öğrencisi ve bir projeksiyonla 39 kontrol, 39'u geçti. Oylama ve test sürerken projeksiyona doğru cevap gitmediği, yanlış anahtarın reddedildiği, öğrencinin öğretmen işlemi yapamadığı da bunların içinde.
- Ekran: öğretmen, öğrenci ve projeksiyon sayfaları farklı hallerde, 360 ile 1920 piksel arası genişliklerde, açık ve koyu temada otomatik tarandı (404 kontrol). İlk taramada projeksiyonda ve dar ekranda taşmalar bulundu, düzeltildi; son taramada sorun yok.
- Denenmeyenler: gerçek telefon, gerçek projeksiyon ve gerçek ekran okuyucu.

## Parça 11 - Yeni veri tabanı, cevap akışı, geçmiş oturumlar (30 Aralık)

Yeni paket kurulmadı.

**Yeni cevap akışı.** Eskiden doğru şık soru yazılırken işaretleniyordu ve süre bitince kendiliğinden açıklanıyordu. Şimdi adımlar: Hazırla, Oylat, İşaretle, Göster. "Oylama bitti" ile "cevaplar gösterildi" iki ayrı durumdur (`kapandi` ve `gosterildi`). Doğru şık, öğretmen "Cevapları göster"e basana kadar sadece öğretmenin sayfasında durur; sunucuya bile gitmez. Puan da o an hesaplanır.

**Soru türleri:** yarışma (puanlı), anket (puansız; "Sonuçları göster" düğmesi oylamayı da bitirir), açık uçlu (en fazla 500 karakter, puansız). Açık uçluda öğretmenin seçtiği en fazla 5 cevap projeksiyonda isimsiz görünür.

**Dosyalar:**
- `db.js`: tablolar yeniden düzenlendi.
  - `oturumlar`: açılan odalar. `katilimcilar`: odaya girenler.
  - `sorular` ve `secenekler`: soru havuzu. Aynı soru on derste sorulsa da metni bir kez yazılır. Bir harfi değişirse yeni kayıt olur, eski dersin kaydı bozulmaz.
  - `oturum_sorulari`: hangi soru hangi derste soruldu, doğrusu hangisi.
  - `cevaplar`: kim, hangi soruya, hangi şıkkı, kaç milisaniyede işaretledi. Metin değil numara saklanır. `UNIQUE` kuralı bir öğrencinin bir soruya ikinci cevabını engeller. Toplamlar saklanmaz, `COUNT` ile hesaplanır.
- `tasima.js` (yeni): eski tabloları yeni tablolara bir kez taşır. Önce yedek alır; sayılar tutmazsa her şeyi geri alır (transaction = ya hepsi ya hiçbiri).
- `giris.js` (yeni): öğretmen şifresi. Şifre değil, tuzlu özeti (`scrypt`) `veri/ogretmen-sifre.json` dosyasında durur. Doğru şifreyi giren tarayıcıya rastgele bir anahtar verilir ve çerezde saklanır.
- `server.js`: oda açmak giriş ister. `/ogretmen/...` adresleri (geçmiş, silme) giriş yapmayana 401 (yetkin yok) cevabı verir.
- `public/gecmis.html` (yeni): oturum listesi; SORU, ÖĞRENCİ ADI, CEVABI, DOĞRU/YANLIŞ tablosu; süzgeçler; PDF ve silme. Tabloyu `gecmisOturum()` içindeki JOIN sorgusu hazırlar.
- Öğretmen, öğrenci ve projeksiyon sayfaları yeni akışa göre güncellendi. Ad soyad sınırı 50 karakter oldu, aynı odada aynı ad kullanılamaz, KVKK metni yenilendi.

**Saklama süreleri:** IP, cihaz türü ve tarayıcı kimliği 14 gün; adlar ve cevaplar en fazla 6 ay. Eski oturumlarda 14 gün kuralı sürer.

**Taşımanın sonucu:** 85 oturum, 145 katılımcı, 71 sorulmuş soru, 165 cevap; hepsi yerinde. 158 cevabın sahibi daha önce silinmişti, "Silinmiş kullanıcı" görünür. Yedek: `veri/yedek/anket-2026-12-30-parca11-oncesi.db`.

**Dikkat:** `main` dalındaki eski kod yeni veri tabanıyla çalışmaz. Eski sürüme dönülürse bu yedek `veri/anket.db` olarak geri konmalıdır.

**Test (geçici kopyada):**
- Sunucu: 91 kontrol, 91'i geçti. Girişsiz geçmişe erişimin reddi, şifre deneme sınırı, cevabın erken sızmaması, kopan öğrencinin aynı kişi olarak dönmesi ve silme bunların içinde.
- Ekran: 450 otomatik kontrol (360-1920 piksel, açık ve koyu tema). Tek uyarı, projeksiyonda pencere boyutu değişince açık uçlu cevapların taşmasıydı; düzeltildi ve ayrıca denendi.
- PDF: 40 satırlık uydurma tabloyla üretildi, bakıldı.
- Denenmeyenler: gerçek telefonlar ve gerçek projeksiyon.

## Parça 12 - Sesle soru yazma (30 Aralık)

Yeni paket kurulmadı. Konuşmayı yazıya tarayıcının hazır özelliği (Web Speech API) çevirir.

**Kullanımı:** Öğretmen "Yeni soru, Türkiye'nin başkenti neresidir, A şıkkı İstanbul, B şıkkı Ankara, soru tamam" der; yazı forma dolar. "Soru iptal" siler. Soru kendiliğinden gönderilmez. Doğru cevap için sesli komut yoktur, çünkü sınıf duyar.

- `public/sesle-yaz.js` (yeni): bütün iş burada.
  - `sesCoz()`: duyulan yazıyı kelimelere böler, komutları bulur, soru ve şıkları ayırır. Büyük/küçük harf, noktalama, ş-s, ı-i farkları ve "be şıkkı" gibi okunuşlar sorun olmaz (`sesSade()`).
  - `sesYaziGeldi()`: tetik sözden önce duyulanı atar. Tetik sözden sonra gelenleri forma yazdırır.
  - `SES_FORMLARI`: tek soru ve test ekranlarının farkları (nereye yazılacak, nasıl silinecek).
  - `sesBaslat()`: mikrofonu dinler. Tarayıcı dinlemeyi keserse yeniden başlatır; izin, mikrofon ya da internet yoksa sebebini yazar.
- `ogretmen.html`: ses paneli ve menüde "Ses ayarları" (tetik söz / bas-konuş, tetik sözü değiştirme, mikrofon denemesi). Ayarlar `localStorage`'da (tarayıcının küçük deposu) durur.
- `server.js`: mikrofon izni sadece öğretmen sayfası için açıldı (`Permissions-Policy`).
- `ogrenci.html`: KVKK metnine, sınıf sesinin tarayıcının ses servisine gidebileceği eklendi.

**Bilinmesi gereken:** Tetik söz seçiliyken mikrofon açık olduğu sürece sınıftaki sesler de tarayıcının servisine gider; biz sadece yazıya dökmeyiz. Bunu istemeyen bas-konuşu seçer. Mikrofon, soru hazırlama ekranı dışında kendiliğinden durur.

**Test (geçici kopyada):**
- Komut tanıma: 25 hazır cümle, 25'i doğru.
- Ekran: sahte bir ses tanıyıcıyla 42 kontrol, 42'si geçti (tek soru, test, ayarlar, bas-konuş, izin ve internet hataları).
- Eski özellikler: sunucu testi (91 kontrol) ve ekran taraması yeniden yapıldı, bozulan bir şey yok.
- Denenmeyen: gerçek mikrofon ve gerçek konuşma.

## Parça 13 - Excel ve Word'den soru alma (31 Aralık)

İki kütüphane kuruldu: `read-excel-file` (Excel'i okur) ve `mammoth` (Word'ü okur). Güvenlik taramasında (`npm audit`) açık çıkmadı.

**Kullanımı:** Menü > Hazır sorular > "Dosyadan soru al". Şablon indirilir, doldurulur, dosya seçilir. Önizlemede hatalı sorular sebebiyle görünür; düzeltilir ya da çıkarılır. "Kaydet" sadece hatasız soruları alır. Derste "Hazır sorular"dan seçilen soru forma dolar; kendiliğinden gönderilmez.

**Nasıl çalışıyor:** Dosya sunucuya gitmez. Öğretmenin tarayıcısı dosyayı okur, sunucuya sadece soruların yazısını gönderir.

- `public/sorular.html` (yeni): dosya seçme, önizleme, kayıtlı soruların listesi ve silme.
- `public/soru-oku.js` (yeni):
  - `dosyadanSorular()`: türü, boyutu ve dosyanın ilk iki harfini ("PK" = zip paketi) kontrol eder. Adı değiştirilmiş sahte dosya burada yakalanır.
  - `excelCoz()`: başlık satırını bulur, her satırı bir soruya çevirir.
  - `wordCoz()`: "Soru:", "A)", "Doğru:" ile başlayan satırları ayırır. Word'ün kendiliğinden yaptığı madde listesini de tanır.
  - `soruHatalari()`: sorudaki hataları yazı olarak verir.
- `public/hazir-sorular.js` (yeni): derste listeden seçilen soruyu tek soru ya da test formuna koyar.
- `public/sablonlar/` (yeni): örnek Excel ve Word dosyaları.
- `db.js`: `hazir_sorular` tablosu. Sorunun numarasını ve varsa doğru şıkkı tutar. Bir oturum silinince hazır sorular silinmez.
- `server.js`: `/ogretmen/hazir-sorular` adresleri giriş ister. Gelen her soru sunucuda yeniden kontrol edilir, çünkü tarayıcıdaki kontrol atlatılabilir.

**Doğru cevabın gizliliği:** Dosyada doğru cevap varsa "İşaretle" adımında o şık hazır işaretli gelir. "Cevapları göster"e basılana kadar bu bilgi sadece öğretmenin sayfasındadır; öğrenciye ve projeksiyona gönderilmez.

**Test (geçici kopyada):**
- Yeni özellik: 43 kontrol, 43'ü geçti. İki şablon, 10 satırlık hatalı dosya, sahte, bozuk, büyük ve yanlış türde dosyalar, girişsiz istek, tek soruda ve testte kullanma bunların içinde.
- Eski özellikler: sunucu (91), sesle yazma (42) ve ekran taraması (450) yeniden yapıldı, bozulan bir şey yok.
- Denenmeyen: gerçek Microsoft Excel ve Word ile kaydedilmiş dosyalar (deneme dosyaları LibreOffice ile üretildi).

## Parça 14 - Moodle soru aktarımı (31 Aralık)

Moodle, okulların kullandığı ders sitesidir. Moodle'a bağlanmıyoruz; sadece onun soru dosyalarını okuyup yazıyoruz. Yeni paket kurulmadı, sunucu ve veri tabanı değişmedi.

**Kullanımı:** Hazır sorular sayfasında Moodle dosyası (.xml, .gift, .txt) seçilir, sorular Parça 13'teki önizlemeye gelir. "Moodle dosyası olarak indir" düğmesi kayıtlı soruların hepsini Moodle XML dosyası yapar.

- `public/moodle.js` (yeni):
  - `moodleXmlCoz()`: XML dosyasını okur. XML, bilgiyi etiketlerle yazan bir dosya biçimidir; HTML'e benzer.
  - `giftCoz()`: GIFT dosyasını okur. GIFT'te `=` doğru şık, `~` yanlış şık, `{}` açık uçlu demektir.
  - `duzYazi()`: Moodle'dan gelen HTML'li yazıyı düz yazıya çevirir. İçindeki kod çalışmaz.
  - `soruyuKur()`: iki okuyucunun ortak kısmı; şıkları ve doğru cevabı yerleştirir.
  - `moodleXmlYaz()`: hazır soruları Moodle XML yazısına çevirir.
- `public/soru-oku.js`: yeni dosya türlerini tanır; sonuçla birlikte atlanan soruları da verir.
- `public/sorular.html`: atlanan sorular listesi ve indirme düğmesi.

**Neler alınmaz:** doğru/yanlış, kısa cevap, eşleştirme, sayısal ve boşluk doldurma soruları ile birden çok doğru cevabı olanlar. Hepsi sebebiyle listelenir. Resimli soru uyarıyla gelir.

**Güvenlik:** İçinde DOCTYPE olan XML kabul edilmez; küçük bir dosya bununla bilgisayarı kilitleyecek kadar büyüyebilir (XML bombası). İndirilen dosyada öğrenci bilgisi yoktur.

**Test (geçici kopyada):**
- Moodle: 28 kontrol, 28'i geçti. Dışa aktarılan 9 soru (içinde `<`, `&`, tırnak, emoji, satır sonu, en uzun yazılar olanlar da var) geri alınınca birebir aynı geldi.
- Parça 13 testi (43) yeniden yapıldı, bozulan bir şey yok.
- Denenmeyen: gerçek bir Moodle sitesi. Doğru cevabı kayıtlı olmayan çoktan seçmeli soruları Moodle kabul etmeyebilir; sayfa bunu söyler.

## Parça 15 - Son kontrol (31 Aralık)

**1. Güvenlik denetimi:** Uygulamaya kolaydan zora doğru 34 saldırı denendi. 6 yeni açık bulundu, hepsi düzeltildi. Ayrıntılar `GUVENLIK-RAPORU.md` içinde.

- `server.js`:
  - `dinle()`: gelen her mesajı hata yakalayıcı içinde işler. Özel hazırlanmış bir mesaj artık bütün sunucuyu kapatamaz (en ciddi bulgu buydu).
  - `allowRequest`: bir cihaz aynı anda en fazla 20 bağlantı açabilir. Başka cihazdan IPv6 ile gelen bağlantı kabul edilmez, çünkü bir cihazın onlarca IPv6 adresi olabilir ve "her IP'den bir kişi" kuralı atlatılırdı.
  - `olayKaydet()`: aynı cihazın aynı olayını dakikada bir kez yazar; terminali bozan gizli karakterleri siler.
- `db.js`:
  - Silinen satırın üstüne sıfır yazılır (`secure_delete`). Eskiden silinen adlar dosyanın içinde okunabiliyordu.
  - Bir oturum silinince güvenlik kayıtlarındaki öğrenci adı da silinir.

**2. Test:** Eski ve yeni bütün testler yeniden yapıldı, hepsi geçti. Aynı anda 60 öğrenciyle de denendi. Tablo: `TEST-SONUCLARI.md`, 11. bölüm.

**3. Örnek veri tabanı:** `veritabani-ornek.sql` yeni tablolarla ve uydurma 5 öğrenciyle yeniden hazırlandı.

**4. Belgeler:** readme, ILERLEME ve bu dosya güncellendi. Yalnız bizim bilgisayarımızda duran KOD-ACIKLAMASI, AI-KULLANIM, teknik rapor ve sunum da yeni sürüme göre yenilendi.

**Denenmeyenler:** gerçek telefon, projeksiyon, mikrofon, Microsoft Excel ve Word ile kaydedilmiş dosya, gerçek Moodle. Bunları ekip deneyecek.

### Parça 15 eki: Tek ekran modu

**Neden?** Projeksiyon sınıfta "Yinele" ile çalışıyor, yani sınıf öğretmenin ekranını aynen görüyor. Oylama sürerken grafik görünürse öğrenciler çoğunluğa bakıp cevap verebilir.

**Nasıl çalışır?**
- `public/ogretmen.html`: Menüye "Tek ekran modu" düğmesi eklendi. Basınca sayfanın `body` etiketine `tek-ekran` sınıfı eklenir, tekrar basınca kaldırılır. Seçim `localStorage`'da (tarayıcının küçük deposu) saklanır.
- `adimSec()`: Bulunulan adımı bölüme `data-su-an="2"` gibi yazar.
- `public/stil.css`: `tek-ekran` sınıfı varken ve adım 2 (oylama) iken grafik ile açık uçlu cevapları gizler. Açık uçlu cevapların altındaki adları her adımda gizler.
- Sunucu ve veri tabanı değişmedi. Mod sadece öğretmenin ekranında neyin göründüğünü değiştirir.

**Test (geçici kopyada):** Mod açık ve kapalıyken anket, yarışma, açık uçlu soru ve test denendi: 51 kontrol, 51'i geçti. Gerçek projeksiyonla denenmedi.

### Parça 15 eki: Okunaklı cevap listesi

**Neden?** `cevaplar` tablosunda ad ve soru yerine numaralar var. Veri tabanını elle açan biri kimin ne cevap verdiğini okuyamıyordu.

**Nasıl çalışır?**
- `db.js`: `okunakli_cevaplar` adında bir **görünüm** (VIEW) eklendi. Görünüm, kayıtlı bir sorgudur; tablo gibi açılır ama veri saklamaz. Her açılışta `JOIN` ile numaraları kullanıp adı, soruyu ve cevabı yan yana getirir.
- Sütunlar: Oda, Tarih, Katılımcı Adı, Soru, Cevap, Doğru/Yanlış, Puan. En yeni cevap en üsttedir.
- Sahibi silinmiş cevaplarda "(silinmiş)" yazar. Ankette ve açık uçluda "Puansız", doğru şık işaretlenmediyse "Açıklanmadı" yazar.
- Tablolar ve kayıtlar değişmedi. Bir oturum silinince listeden de kendiliğinden çıkar. Uygulama bu görünümü kullanmaz, öğrencilere ve projeksiyona bir şey gitmez.
- `veritabani-ornek.sql`: aynı görünüm eklendi.

**Nasıl açılır?** Sunucu bir kez başlatılır. Sonra DB Browser'da Browse Data sekmesinde `okunakli_cevaplar` seçilir.

**Test (geçici kopyada):** 15 kontrol, 15'i geçti. Liste, "Geçmiş oturumlar" sayfasıyla aynı sonucu verdi.
