# Yol Haritası

Her parça ayrı bir oturumda yapılır. Bir parça bitmeden diğerine geçilmez.
Tarihler ders takvimine göre hedeftir.

## Parça 0 - Hazırlık (hedef: 3 Aralık)
- Node.js'in kurulu olup olmadığını kontrol et, yoksa bize sorarak kur.
- Proje klasörü, Git ve GitHub deposu (public) kurulumu. İkimizin de adı commit'lerde görünecek şekilde ayarla.
- Bitti sayılır: boş proje klasörü GitHub'da görünüyor.

## Parça 1 - Çalışan iskelet (hedef: 6 Aralık, 3. sunum)
- Sunucu çalışıyor, tarayıcıda bir sayfa açılıyor, Socket.IO bağlantısı test ediliyor (bir mesaj sunucuya gidip geri geliyor).
- Bitti sayılır: iki tarayıcı sekmesi açınca birine yazılan mesaj ötekinde anında görünüyor.

## Parça 2 - Oda açma ve oda koduyla katılım (hedef: 9 Aralık) [Asgari özellik 1]
- Öğretmen "oda aç" der, 4 haneli oda kodu çıkar.
- Öğrenci kodu girip katılır. Yanlış kod uyarısı verir.
- Bitti sayılır: kod ile katılan herkes öğretmen ekranında listede görünüyor.

## Parça 3 - Soru gönderme ve oy verme (hedef: 13 Aralık, ara kod kontrolü) [Asgari özellik 2]
- Öğretmen soru ve seçenekleri girer, gönderir. Soru odadaki herkesin ekranında çıkar.
- Öğrenci oy verir, aynı soruya ikinci kez oy veremez.
- Veri tabanı seçimini BİZE SOR (seçenekleri anlat). Soru ve oylar saklanacak.
- Bitti sayılır: 3 sekmeyle oy verince sunucu oyları doğru sayıyor.

## Parça 4 - Anlık sonuç grafiği (hedef: 16 Aralık) [Asgari özellik 3]
- Oylar geldikçe grafik sayfa yenilenmeden güncellenir.
- Grafik kütüphanesini BİZE SOR.
- Bitti sayılır: oy verilince grafik herkesin ekranında anında değişiyor.

## Parça 5 - Puan tablosu (hedef: 19 Aralık) [Ek özellik]
- Doğru cevaba puan, hızlı cevaba daha çok puan. Soru için doğru cevabı öğretmen belirler.
- Puan hesabını nasıl yapacağını BİZE SOR.
- Sıralama tablosu herkesin ekranında güncellenir.
- Bitti sayılır: yarışma sonunda doğru sıralama görünüyor.

## Ara demo videosu (20 Aralık)
- Parça 2-5 çalışır halde, 1-3 dakikalık ekran kaydı.

## Parça 6 - Geri sayım süresi (hedef: 22 Aralık) [Bonus]
- Her soruya süre konur, süre bitince oy kapanır. Süre puan hesabına bağlanır.

## Parça 7 - QR kodla katılım (hedef: 24 Aralık) [Bonus]
- Oda ekranında QR kod çıkar, telefonla okutunca katılım sayfası oda koduyla açılır.
- Uygulama telefondan erişilebilir olmalı (aynı Wi-Fi ya da yayına alma). Seçenekleri BİZE SOR.

## Parça 7.5 - Görsel tasarım (hedef: 26 Aralık)
- Bütün sayfaların CSS tasarımı baştan elden geçirilir (renkler, yazı tipi, düzen). Mobil uyum korunur.
- Tasarım tarzını BİZE SOR.
- Bitti sayılır: öğretmen ve öğrenci ekranları yeni tasarımla telefonda ve bilgisayarda düzgün görünüyor.

## Parça 8 - Test ve hata düzeltme (hedef: 27 Aralık)
- Denenen durumları tablo halinde yaz: durum, beklenen, gerçekleşen, sonuç.
- Bulunan hataları düzelt. Bu tablo teknik rapordaki "Test" bölümünde kullanılacak.

## Parça 8.5 - Çoklu soru (test modu) (Parça 9'dan önce)
- Öğretmen tek seferde birden fazla soru yazar (soru sayısı değişebilir, "+ Soru ekle"), her sorunun doğru cevabını işaretler ve testi başlatır.
- Öğretmen ekranında iki sekme olur: "Hızlı soru" (şimdiki tek soru modu aynen kalır) ve "Test" (çoklu soru).
- Öğrenci bütün soruları tek sayfada alt alta görür (optik form gibi), üstte "7/10 cevaplandı" sayacı olur.
- Öğrenci "Cevapları gönder"e basana kadar cevaplarını değiştirebilir. Boş soru varsa "X soru boş, yine de gönderilsin mi?" diye sorulur. Gönderince kilitlenir.
- Teste toplam süre konur (varsayılan: soru sayısı × 30 sn, değiştirilebilir, "Süresiz" de seçilebilir). Süre bitince gönderilmemiş cevaplar otomatik gönderilir ve cevaplar gösterilir. Öğretmen erken de bitirebilir ("Cevapları göster").
- Puan: her soruda şimdiki gibi sıra puanı (100, 95, 90 ... en az 5). Sıra, o soruyu doğru cevaplayanlar arasında **testi gönderme sırasıdır**.
- Cevaplar gösterilince öğrenci her sorunun doğru cevabını yeşil, kendi yanlışını kırmızı görür; en üstte "8/10 doğru" ve mühürde toplam puan, altında puan tablosu olur. Öğretmen her sorunun grafiğini görür.
- Testler kaydedilip tekrar kullanılmaz (şimdilik). Gönderilen sorular ve cevaplar yine veri tabanına kaydedilir.
- Bitti sayılır: 10 soruluk bir test 3 öğrenciyle çözülüyor, puanlar ve sonuç ekranı doğru, tek soru modu hâlâ çalışıyor.

## Parça 8.6 - Liderlik ekranı, giriş ekranı, cihaz bilgisi (Parça 9'dan önce)
- **Liderlik ekranı:** Puan tablosu soruların altından ve öğretmen panelinden kaldırılır. Öğretmen cevapları gösterdikten sonra (soruları tek tek açıklayabilsin diye) "Liderlik tablosunu göster"e kendisi basar. Herkesin ekranı (öğretmen + öğrenciler) animasyonla liderlik ekranına geçer: ilk 3 kişi podyumda (basamaklar yükselir, 3. → 2. → 1. sırayla belirir, puanlar sayarak artar), altında 4-10. sıralar. Öğrenci kendi sırasını da görür. Öğretmen "Kapat" ile herkesi geri döndürür; yeni soru/test başlarsa tablo kendiliğinden kapanır.
- **Giriş ekranı:** "/" adresi "Öğrenci girişi / Öğretmen girişi" seçim ekranı olur. Öğrenci sayfası "/ogrenci.html" olur. QR kod ve "?kod=" linkleri doğrudan öğrenci sayfasını açar. Odada olan öğrenci "/" adresini açarsa odasına döner. Öğretmen PIN'i yok (önceki karar).
- **Cihaz bilgisi:** IP'nin yanına işletim sistemi + tarayıcı (örn. "Android / Chrome") kaydedilir. Sunucu User-Agent'tan çıkarır; ham User-Agent kaydedilmez. Sadece veri tabanında durur, 14 gün sonra silinir, KVKK metnine eklenir.
- **Güvenlik:** Liderlik tablosu sadece o odanın öğretmeni tarafından ve sadece açık soru/test yokken açılabilir (sunucu kontrol eder). Öğrencilere tarayıcı kimlikleri gitmez.
- Bitti sayılır: öğretmen cevapları gösterip tabloyu açınca öğretmen ve öğrenci ekranlarında animasyonlu liderlik ekranı çıkıyor; "/" seçim ekranı ve QR çalışıyor; veri tabanında cihaz bilgisi var.

## Parça 8.7 - Son 5 saniye sesi (Parça 9'dan önce)
- Geri sayımın son 5 saniyesinde (5-4-3-2-1) her saniye kısa bir "bip", süre bitince daha uzun ve tiz bir ton çalar ("A: Klasik bip", önizlemede seçildi).
- Ses dosyası ya da kütüphane yok: ses tarayıcının kendi ses özelliğiyle (Web Audio API) kodda üretilir.
- Sadece öğrenci telefonlarında çalar; öğretmen ekranı sessizdir. Hızlı soruda ve test modunda çalışır.
- Öğrenci sayfasının üst şeridinde ses aç/kapat düğmesi olur; seçim tarayıcıda hatırlanır (tema gibi).
- Tarayıcılar dokunmadan ses çalmaya izin vermediği için ses, öğrencinin sayfadaki ilk dokunuşunda hazırlanır. iPhone sessiz moddaysa ses çalmaz (telefonun kuralı).
- Bitti sayılır: öğrenci telefonunda son 5 saniyede bip duyuluyor, ses kapatılınca duyulmuyor, öğretmen ekranı sessiz.

## Parça 8.8 - Odayı kapat düğmesi, ankette cevap değiştirme (Parça 9'dan önce)
- **Odayı kapat:** Öğretmen panelinde "Odayı kapat" düğmesi. Önce "Emin misiniz?" sorulur. Oda, öğretmen sekmeyi kapatmış gibi kapanır (öğrencilere haber gider, kapanış zamanı kaydedilir). Sonra öğretmene "Ana menüye dön" ve "Yeni oda oluştur" seçenekleri gösterilir. Sunucu isteğin o odanın öğretmeninden geldiğini kontrol eder.
- **Cevap değiştirme:** Sadece hızlı sorudaki puansız (doğru cevabı işaretlenmemiş) anket sorularında öğrenci, oylama bitene kadar cevabını değiştirebilir. Eski oy güncellenir (çift oy olmaz). Puanlı sorular ilk seçimde kilitlenir; test modu şimdiki gibi kalır ("Cevapları gönder" kilitler).
- **Grafik:** Öğrenciler hızlı soruların grafiğini oylama bitince görür (çoğunluğa bakıp cevap seçilmesin). Öğretmen her zaman canlı görür.
- Bitti sayılır: öğretmen odayı kapatınca öğrenciler haber alıyor ve öğretmen seçim ekranını görüyor; anket sorusunda cevap değişince grafik doğru sayıyı gösteriyor; puanlı soruda değiştirme reddediliyor.

## Parça 9 - Teslim hazırlığı (hedef: 1 Ocak)
- KOD-ACIKLAMASI.md, readme.md, AI-KULLANIM.md hazırla (CLAUDE.md'deki "Proje sonunda" bölümü). KOD-ACIKLAMASI.md ve AI-KULLANIM.md sadece bizim bilgisayarımızda kalır, GitHub'a gönderilmez.
- Veri tabanı dışa aktarımını hazırla: temiz demo verisi (uydurma IP'lerle) + .sql dosyası.
- MIT lisansı eklendi (Parça 9 başında).
- Teslim paketi: kaynak kod, veri tabanı dışa aktarımı, teknik rapor (PDF), sunum dosyası, readme.md. Demo video yok.
- Zip adını (nbp253-p06-<sozcu-ogrenci-no>-<ad-soyad>.zip) biz kendimiz koyacağız; Claude nötr bir adla hazırlar.
