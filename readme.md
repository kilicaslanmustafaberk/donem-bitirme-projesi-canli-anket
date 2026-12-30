# Canlı Anket: Canlı Sınıf Anketi ve Yarışma Uygulaması

NBP253 dönem projesi. Öğretmen bir oda açar, öğrenciler telefonlarından 4 haneli kodla ya da QR kodu okutarak katılır.
Öğretmen anket ya da yarışma sorusu gönderir; cevaplar anında grafikte görünür, doğru cevap verenler sıra puanı kazanır.

**Hazırlayanlar:** Mustafa Berk Kılıçaslan, Efe Bafralı

## Özellikler

- **Oda ve katılım:** 4 haneli oda kodu, QR kod, KVKK aydınlatma metni ve onay kutusu.
- **Öğretmen girişi:** Oda açmak ve geçmişi görmek şifre ister.
- **Hızlı soru:** Yarışma (puanlı), anket (puansız) ya da açık uçlu (öğrenci cevabını yazar). Öğretmen doğru şıkkı oylama bitince işaretler; "Cevapları göster"e basana kadar öğrenciler ve projeksiyon görmez.
- **Geçmiş oturumlar:** Kim hangi soruya ne cevap verdi; soruya ve öğrenciye göre süzme, PDF olarak kaydetme, oturum silme.
- **Sesle soru yazma:** Öğretmen "Yeni soru ... A şıkkı ... Soru tamam" diyerek soruyu yazdırır, kontrol edip kendisi gönderir. Tek soruda ve testte çalışır. Bas-konuş seçeneği vardır.
- **Dosyadan soru alma:** Excel (.xlsx) ve Word (.docx) dosyasındaki sorular önizlenir, hatalılar sebebiyle gösterilir, düzeltilip "Hazır sorular" listesine kaydedilir. Örnek şablonlar uygulamanın içindedir.
- **Moodle ile soru alışverişi:** Moodle XML ve GIFT dosyalarından çoktan seçmeli ve açık uçlu sorular alınır; hazır sorular Moodle XML dosyası olarak indirilir.
- **Test modu:** Birden fazla soru tek seferde gönderilir, öğrenci hepsini cevaplayıp "Cevapları gönder"e basar.
- **Canlı grafik:** Öğretmen cevapları anında görür; öğrenciler öğretmen "Cevapları göster"e basınca görür.
- **Puan ve liderlik ekranı:** Doğru cevap sırasına göre 100, 95, 90 ... (en az 5) puan. Öğretmen isterse herkesin ekranında animasyonlu podyum açılır.
- **Geri sayım:** Soruya süre konabilir; öğrenci telefonunda son 5 saniyede bip sesi çalar (kapatılabilir).
- **Odayı kapat**, öğrenciyi odadan çıkarma, aydınlık/karanlık tema, telefona uygun tasarım.
- **Güvenlik:** Aynı IP'den bir odaya tek kişi, çift oy engeli, yanlış kod denemesine bekleme, hız ve bağlantı sınırı, güvenlik başlıkları. Ayrıntılar: [GUVENLIK-RAPORU.md](GUVENLIK-RAPORU.md).

## Kullanılan teknolojiler

| Parça | Ne işe yarıyor |
|---|---|
| [Node.js](https://nodejs.org) | Sunucuyu çalıştırır |
| Express | Sayfaları (HTML, CSS, JS) tarayıcıya gönderir |
| Socket.IO | Sunucu ile telefonlar arasında anlık (canlı) haberleşme |
| SQLite (`node:sqlite`, Node.js'in içinde) | Veri tabanı; tek bir dosya: `veri/anket.db` |
| Chart.js | Sonuç grafiği |
| qrcode | Katılım QR kodu |
| read-excel-file | Excel dosyasını tarayıcıda okur |
| mammoth | Word dosyasını tarayıcıda okur |
| Lexend yazı tipi | Okunaklı yazı tipi (projenin içinden verilir, internet gerekmez) |

## Kurulum

1. **Node.js kurun:** [nodejs.org](https://nodejs.org) adresinden **24 veya daha yeni** bir sürüm (biz 26 ile test ettik). Veri tabanı için Node.js'in içindeki SQLite kullanıldığı için eski sürümler çalışmaz. Kontrol etmek için:
   ```
   node -v
   ```
2. **Projeyi indirin:** GitHub'da "Code → Download ZIP" ile indirip açın ya da:
   ```
   git clone https://github.com/kilicaslanmustafaberk/donem-bitirme-projesi-canli-anket.git
   cd donem-bitirme-projesi-canli-anket
   ```
3. **Kütüphaneleri indirin** (proje klasöründeyken):
   ```
   npm install
   ```
   > **Windows PowerShell notu:** "betik çalıştırma devre dışı" (execution policy) hatası alırsanız `npm` yerine `npm.cmd` yazın: `npm.cmd install`

## Çalıştırma

```
node server.js
```

Ekranda üç adres yazar (ilk çalıştırmada önce öğretmen şifresi belirlenir, aşağıya bakın):

```
Sunucu çalışıyor: http://localhost:3000
Öğretmen sayfası: http://localhost:3000/ogretmen.html
Telefondan (aynı Wi-Fi): http://192.168.1.25:3000
```

- **Öğretmen:** Sunucunun çalıştığı bilgisayarda `http://localhost:3000` adresini açıp "Öğretmen girişi"ni seçer ve "Oda aç"a basar. Sonra üstteki "Projeksiyonu aç" bağlantısına basar. Açılan yeni pencere projeksiyona taşınır; öğretmen paneli yansıtılmaz. (Windows'ta ekranı "Genişlet" moduna almak için Windows + P tuşlarına basılır.)
- **Projeksiyon "Yinele" ile çalışıyorsa:** Sınıf öğretmen panelini görür. Menüden "Tek ekran modu" açılır. Oylama sürerken oy dağılımı, açık uçlu soruda da öğrenci adları gizlenir. Seçim o tarayıcıda hatırlanır. "Geçmiş oturumlar" sayfası derste açılmamalıdır, orada adlar görünür.
- **Öğrenciler:** Telefonları **bilgisayarla aynı Wi-Fi'a** bağlıyken QR kodu okutur ya da üçüncü satırdaki adresi açıp "Öğrenci girişi"ni seçer ve oda kodunu yazar.
- Sunucuyu durdurmak için terminalde `Ctrl + C`.

İlk çalıştırmada `veri/` klasörü ve veri tabanı kendiliğinden oluşturulur.

### Öğretmen şifresi

- **İlk açılış:** Sunucunun çalıştığı bilgisayarda `http://localhost:3000/ogretmen.html` adresini açın ve en az 8 karakterlik bir şifre belirleyin. Başka cihazdan şifre belirlenemez. Şifrenin kendisi saklanmaz, yalnızca geri çevrilemeyen özeti saklanır.
- **Şifre unutulursa:** Sunucuyu durdurun, `veri/ogretmen-sifre.json` dosyasını silin, sunucuyu yeniden başlatıp yeni şifre belirleyin. Oturum kayıtları silinmez.
- 5 yanlış denemeden sonra o cihaz 5 dakika bekletilir. Giriş 12 saat geçerlidir; sunucu yeniden başlarsa tekrar giriş yapılır.

## Bilinmesi gerekenler

- **Windows güvenlik duvarı:** İlk çalıştırmada Windows "Node.js'e ağ erişimi verilsin mi?" diye sorabilir. Telefonların bağlanabilmesi için **Özel ağlar** için izin verin.
- **Öğretmen sayfasını sunucu bilgisayarında açın.** Bağlantı şifresiz (HTTP) olduğu için öğretmen sayfası başka bir cihazdan açılırsa şifre, sorular ve öğrenci cevapları Wi-Fi'da korumasız gider. Sayfa bu durumda uyarı gösterir.
- **Sesle yazma** için Chrome ya da Edge, internet ve mikrofon izni gerekir; öğretmen sayfası `http://localhost:3000` adresinden açılmalıdır. Konuşma, yazıya çevrilmek için tarayıcının internetteki servisine gidebilir. Uygulama ses kaydetmez.
- **Dosyadan soru alma:** Dosya sunucuya yüklenmez, öğretmenin tarayıcısında okunur. En fazla 2 MB ve 100 soru. Eski .xls ve .doc dosyaları önce .xlsx / .docx olarak kaydedilmelidir.
- **Moodle dosyaları:** Moodle'a bağlanılmaz, sadece dosya okunur ve yazılır. Desteklenmeyen soru türleri atlanır ve listelenir, resimler alınmaz.
- **Denemek için farklı cihazlar gerekir.** Hile olmasın diye aynı IP adresinden bir odaya yalnızca bir öğrenci katılabilir. Aynı bilgisayarda iki sekmeyle iki öğrenci olunamaz; her öğrenci için ayrı bir telefon kullanın. Bağlantı için ekrandaki `192.168...` biçimindeki adres kullanılmalıdır; IPv6 adresleri kabul edilmez.
- **Okul/kampüs Wi-Fi'ı** cihazların birbirini görmesini engelliyorsa telefonlar bağlanamaz. Bu durumda telefondan açılan bir erişim noktası (hotspot) kullanılabilir.
- **Kişisel veriler (KVKK):** IP adresi ve cihaz türü oda kapandıktan 14 gün sonra kendiliğinden silinir. Adlar ve cevaplar öğretmen silene kadar, en fazla 6 ay saklanır; süre dolunca oturum tamamen silinir. (Temizlik sunucu çalışırken yapılır.) Gerçek veri tabanı (`veri/`) GitHub'a gönderilmez.

## Örnek veri tabanı

[veritabani-ornek.sql](veritabani-ornek.sql) dosyası tabloların yapısını ve uydurma bir demo dersini (uydurma isimler ve IP adresleri) içerir. İçine bakmak için:

- [DB Browser for SQLite](https://sqlitebrowser.org) ile: **File → Import → Database from SQL file** menüsünden dosyayı seçip yeni bir veri tabanı olarak kaydedin.
- Ya da `sqlite3` komut satırı aracıyla: `sqlite3 ornek.db < veritabani-ornek.sql`

Tablolar birbirine numaralarla bağlıdır. Cevapları ad ve yazıyla okumak için **Browse Data** sekmesinde `okunakli_cevaplar` görünümünü seçin: Oda, Tarih, Katılımcı Adı, Soru, Cevap, Doğru/Yanlış, Puan.

## Klasör yapısı

```
server.js            Sunucu: odalar, sorular, oylar, güvenlik kontrolleri
db.js                Veri tabanı: tablolar ve sorgular
giris.js             Öğretmen şifresi ve girişi
tasima.js            Eski sürümün veri tabanını yeni tablolara bir kez taşır
public/              Tarayıcıya giden dosyalar
  index.html           Giriş ekranı (öğrenci / öğretmen seçimi)
  ogrenci.html         Öğrenci sayfası
  ogretmen.html        Öğretmen paneli
  gecmis.html          Geçmiş oturumlar (sadece giriş yapmış öğretmen)
  sorular.html         Hazır sorular ve dosyadan soru alma (sadece giriş yapmış öğretmen)
  sablonlar/           Örnek Excel ve Word soru şablonları
  projeksiyon.html     Sınıfa yansıtılan sayfa (öğretmen panelinden açılır)
  ogrenci-test.js      Öğrenci tarafında test modu
  ogretmen-test.js     Öğretmen tarafında test modu
  soru-oku.js          Excel ve Word dosyasını soruya çevirir, hataları bulur
  moodle.js            Moodle XML ve GIFT dosyasını okur, Moodle XML yazar
  hazir-sorular.js     Derste hazır sorulardan seçme
  sesle-yaz.js         Öğretmenin sesle soru yazması
  grafik.js            Sonuç grafiği (Chart.js)
  liderlik.js          Animasyonlu liderlik ekranı
  sayac.js             Geri sayım
  ses.js               Son 5 saniye bip sesi
  tema.js              Aydınlık / karanlık tema
  stil.css             Bütün tasarım
veri/                Veri tabanı ve şifre özeti (otomatik oluşur, GitHub'da yok)
```

Diğer belgeler: [ACIKLAMA.md](ACIKLAMA.md) (her parçada ne yapıldı), [ILERLEME.md](ILERLEME.md) (parçaların durumu ve kararlar), [TEST-SONUCLARI.md](TEST-SONUCLARI.md), [GUVENLIK-RAPORU.md](GUVENLIK-RAPORU.md).

## Lisans

[MIT](LICENSE)
