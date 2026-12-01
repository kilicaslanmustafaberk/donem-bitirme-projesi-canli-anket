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

## Parça 9 - Teslim hazırlığı (hedef: 1 Ocak)
- KOD-ACIKLAMASI.md, readme.md, AI-KULLANIM.md hazırla (CLAUDE.md'deki "Proje sonunda" bölümü).
- Veri tabanı dışa aktarımını hazırla.
- Teslim paketi: kaynak kod, veri tabanı dışa aktarımı, teknik rapor (PDF), sunum dosyası, demo video linki, readme.md.
- Zip adı: nbp253-p06-<sozcu-ogrenci-no>-<ad-soyad>.zip (Türkçe karakter ve boşluk yok).
