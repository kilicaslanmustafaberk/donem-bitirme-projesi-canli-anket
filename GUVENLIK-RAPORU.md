# Güvenlik Denetim Raporu - Canlı Anket

**Tarih:** 2 Aralık 2026
**Denetlenen sürüm:** Parça 8.5'in son commit'i (2 Aralık). Düzeltmeler bir sonraki commit'te.
**Kapsam:** `server.js`, `db.js`, `public/` klasöründeki bütün sayfalar ve betikler, npm bağımlılıkları, GitHub deposu
**Yöntem:** Kodu saldırgan gözüyle okuma (statik inceleme) ve kendi bilgisayarımızda çalışan sunucuya gerçek saldırı denemeleri (dinamik test). Testlerden önce veri tabanının yedeği alındı, testlerden sonra geri yüklendi. Kodda hiçbir değişiklik yapılmadı.

---

## 2. denetim: 31 Aralık 2026 (Parça 15, teslim öncesi)

**Neden yapıldı?** Parça 10-14'te uygulama çok değişti: öğretmen şifresi, geçmiş oturumlar, projeksiyon sayfası, sesle yazma, Excel/Word/Moodle dosyaları. Bütün sunucu kodu yeniden okundu. Sonra geçici bir kopyaya kolaydan zora saldırılar yapıldı. Aynı saldırılar düzeltmeden önceki ve sonraki sürümde denendi.

**Sonuç:** 34 saldırı kontrolünün 8'i eski sürümde açık verdi. Düzeltmeden sonra 34'ü de engellendi. `npm audit` (kütüphane açığı taraması): 0 açık.

### Bulunan ve düzeltilen açıklar

| No | Önem | Açık | Düzeltme | Öncesi | Sonrası |
|---|---|---|---|---|---|
| N1 | Kritik | Giriş yapmamış biri, ad yerine yazıya çevrilemeyen bir nesne (`{"toString":1}`) göndererek **sunucuyu tek mesajla kapatabiliyordu**. Bütün odalar kapanırdı. | Bütün Socket.IO mesajları `dinle()` içinden geçer; hata olursa sadece o mesaj reddedilir. | Sunucu kapandı | 544 bozuk mesajda ayakta |
| N2 | Orta | Tek cihaz sınırsız bağlantı açabiliyor, reddedilen her istek `olaylar` tablosuna yeni satır yazıyordu (veri tabanını şişirme). | Cihaz başına en fazla 20 bağlantı. Aynı cihazın aynı olayı dakikada bir kez yazılır. | 60 bağlantı, 150 satır | En fazla 20 bağlantı, 1 satır |
| N3 | Orta | Bir cihazın birçok IPv6 adresi olabilir. "Her IP adresinden bir kişi" kuralı (G1) böyle atlatılabilirdi. | Başka cihazlardan IPv6 bağlantısı kabul edilmez. QR koddaki adres zaten IPv4'tür. | Sayfa açıldı | 403 (reddedildi) |
| N4 | Orta (KVKK) | Öğretmen oturumu silince, odadan çıkarılan öğrencinin adı `olaylar` tablosunda kalıyordu. | Oturum silinince o derse ait olaylar da silinir. | Ad kaldı | Ad yok |
| N5 | Orta (KVKK) | SQLite silinen satırı dosyadan hemen temizlemez; ad, dosyanın içinde okunabiliyordu. Taşınan eski tabloların kalıntısı da duruyordu. | `secure_delete` (silinenin üstüne sıfır yazar) ve açılışta `VACUUM` (dosyayı baştan yazar). | Ad dosyada bulundu | Bulunmadı |
| N6 | Düşük | Mesaj adına gizli terminal komutları yazılarak sunucu ekranına sahte satır bastırılabiliyordu. | Olay kaydında kontrol karakterleri silinir. | Komut geçti | Geçmedi |

### Denenen ve sağlam çıkan yerler

| Konu | Deneme | Sonuç |
|---|---|---|
| Yetki | Girişsiz geçmiş, hazır sorular, silme ve çıkış; adresin farklı yazılışları (`/OGRETMEN/`, `//`, `%6f`) | Hepsi 401 (yetkin yok) |
| Şifre belirleme | Wi-Fi'dan, sahte `Host` başlığıyla | 403 |
| Şifre deneme | Aynı anda 12 yanlış deneme | 5'i denendi, kalanı 5 dakika bekletildi |
| Başka site | Girişli çerezle başka siteden istek; başka siteden Socket.IO bağlantısı | Reddedildi |
| Dosya kaçırma | `../veri/anket.db` ve benzeri 14 adres | Hiçbiri açılmadı |
| Doğru cevap | Cevaplar gösterilmeden öğrenciye ve projeksiyona giden bütün paketler | Doğru şık, IP ve kimlik yok |
| Öğrencinin öğretmen işi yapması | 9 olay (soru gönder, bitir, göster, oda kapat...) | Reddedildi |
| SQL enjeksiyonu | `x'); DROP TABLE cevaplar;--` açık uçlu cevap ve soru olarak | Düz yazı olarak kaydedildi |
| Zararlı HTML (XSS) | Soruda, şıkta, açık uçlu cevapta `<img onerror>` ve `<script>`; öğretmen, öğrenci, projeksiyon ve geçmiş sayfaları | Hiçbirinde çalışmadı |
| Soru dosyaları | Sahte, bozuk, büyük, yanlış türde; içinde kod olan; DOCTYPE'lı XML | Reddedildi ya da düz yazı oldu |
| Saklama süreleri | 15 günlük, 13 günlük ve 200 günlük uydurma oturum | IP 14 günden sonra, oturum 6 aydan sonra silindi |
| GitHub | Depoda ve geçmişinde veri tabanı, şifre dosyası | Yok |

### Kalan riskler (bilerek kabul edilenler)
- **Bağlantı şifresiz (HTTP).** Aynı Wi-Fi'ı dinleyebilen biri öğrenci adlarını ve cevaplarını okuyabilir. Öğretmen sayfası sunucu bilgisayarında açıldığı sürece şifre ağa çıkmaz. Tam çözüm HTTPS'tir (uygulama internete taşınırsa yapılmalı).
- **İki cihazı olan iki kez katılabilir.** IP adresini elle değiştirmeyi bilen biri de bunu yapabilir.
- **Bütün sınıf tek adres arkasındaysa** (bazı ağlarda) yalnızca bir kişi katılabilir. Aynı Wi-Fi'da bu durum olmaz.
- **CSP'de `'unsafe-inline'`** duruyor, çünkü sayfalarda `<script>` içinde kod var.
- **Projeksiyonun adres çubuğunda gizli anahtar görünür.** Bunu yazan biri projeksiyonu kendi cihazında izleyebilir; orada zaten sınıfa gösterilenden fazlası yoktur. Projeksiyonu tam ekran (F11) açmak bunu da önler.
- **Ekran "Yinele" ile yansıtılırsa sınıf öğretmen panelini görür.** "Tek ekran modu" oylama sırasında oy dağılımını, açık uçlu soruda da adları gizler. Mod elle açılır; açılmazsa bunlar görünür. Açık uçlu cevapların hepsi seçim adımında adsız olarak görünür. "Geçmiş oturumlar" sayfasında adlar her zaman vardır, derste açılmamalıdır.
- **Yedek dosyaları** (`veri/yedek/`) kendiliğinden silinmez. İçlerinde ad ve IP olabilir; teslimden sonra elle silinmelidir.

Aşağısı ilk denetimin (2-3 Aralık) raporudur. Oradaki "öğretmen PIN'i yok" gibi kararların bir kısmı Parça 11'de değişti: öğretmen girişi artık şifreli, adlar en fazla 6 ay saklanıyor.

---

## 0. Düzeltme durumu (2 Aralık 2026, aynı gün)

Aşağıdaki 13 bulgunun **hepsi düzeltildi** ve saldırılar **yeniden denendi**. Yeni paket kurulmadı. Kararlar ekip tarafından verildi: IP başına 1 kişi (istisnasız), öğretmen PIN'i yok, öğretmen puan tablosu varsayılan gizli, isimler 14 gün sonra anonim.

| Bulgu | Düzeltme | Yeniden test sonucu |
|---|---|---|
| G1 Oy şişirme | Her IP adresinden odaya **1 kişi** (sayfa yenileyen aynı kişi serbest) | 20 sahte kimlikten **0 oy** kabul edildi. Çıkıp başka kimlikle girmek de reddedildi. |
| G2 Sunucunun donması | Kod üretme en fazla 100 deneme; bir cihaz en fazla **3 oda** açabilir | 3. odadan sonrası reddedildi |
| G3 Kaba kuvvet | IP başına **5 yanlış kod → 1 dakika bekleme** | 6. denemede kilitlendi, 101 denemede oda bulunamadı |
| G4 Hız sınırı | Bağlantı başına saniyede **20 mesaj**; oda başına en fazla 100 kişi; aynı kişi tekrar katılınca yeni satır eklenmiyor | 100 mesajdan 20'si işlendi |
| G5 Başka siteden bağlantı | Socket.IO `allowRequest`: `Origin` başlığı kendi adresimiz değilse red | Kötü site ve benzer isimli site **400**, kendi sayfamız 101 |
| G6 Şifresiz trafik | Öğretmen sayfası sunucu bilgisayarı dışından açılınca **uyarı** gösteriliyor | Uyarı Wi-Fi adresinden açınca göründü, localhost'ta görünmedi |
| G7 Projeksiyon sızıntısı | Öğretmen puan tablosu soru/test açıkken **gizli** + "Tabloyu gör"; cevaplar gösterilince kendiliğinden açılıyor | Hızlı soruda ve testte doğrulandı |
| G8 İsim taklidi | `normalize("NFKC")`, görünmez karakterleri silme, sadece Latin harfleri + rakam + `. ' -` | Sıfır genişlikli "Ayşe" → "Bu ad odada zaten var"; Kiril "Аyşe" reddedildi; Türkçe isimler kabul |
| G9 Öğretmen girişi | PIN eklenmedi (ekip kararı); G2'deki oda sınırıyla korunuyor | - |
| G10 Güvenlik başlıkları | `X-Powered-By` kapatıldı; CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy eklendi | Başlıklar doğrulandı, CSP hiçbir dosyayı engellemiyor |
| G11 Tahmin edilebilir kimlik | `crypto.getRandomValues` ile 32 karakterlik rastgele kimlik | Kimlik 32 onaltılık karakter |
| G12 KVKK | 14 gün sonra isim, IP ve tarayıcı kimliği (katılım + oylar) anonimleşiyor; KVKK metni güncellendi | Veri tabanı kopyasında: 15 günlük oda anonimleşti, 13 günlük oda olduğu gibi kaldı |
| G13 Olay kaydı | Yeni `olaylar` tablosu (çıkarma, çok yanlış kod, IP sınırı, hız sınırı, oda sınırı, köken reddi), 14 gün sonra siliniyor | Testlerde 5 türde olay kaydedildi |

**Normal kullanım tekrar denendi:** hızlı soru, test modu, sayfa yenileyip geri dönme, "Çıkar" ve tekrar katılma, QR kodlu katılım, Lexend yazı tipi ve tema. Hepsi çalışıyor.

### Kalan riskler (bilerek kabul edilenler)
- **HTTP hâlâ şifresiz (G6):** Öğretmen sayfası sunucu bilgisayarında açıldığı sürece doğru cevaplar ağa çıkmıyor. Öğrenci isimleri ve cevapları ağda açık. Tam çözüm HTTPS.
- **IP başına 1 kişi (G1):** İki telefonu olan biri iki kez katılabilir. Aynı bilgisayardan birden fazla sekmeyle test yapılamaz, test için farklı cihazlar gerekir.
- **Latin alfabesi kuralı (G8):** Latin olmayan isimler (örneğin Arapça) kabul edilmiyor. Bu öğrenciler adlarını Latin harfleriyle yazmalı.
- **CSP'de `'unsafe-inline'` (G10):** Sayfalarımızda `<script>` içinde kod olduğu için gerekiyor. Satır içi kodlar ayrı `.js` dosyalarına taşınırsa kaldırılabilir.
- **Öğretmen PIN'i yok (G9):** Aynı ağdaki herkes oda açabilir (en fazla 3).

### Ek inceleme: Parça 8.6 (3 Aralık 2026)

Liderlik ekranı, giriş ekranı ve cihaz bilgisi eklendikten sonra yeni ve değişen kod tekrar incelendi, saldırılar tekrar denendi (TEST-SONUCLARI.md, 66-87).

| Konu | Önlem | Sonuç |
|---|---|---|
| Liderlik tablosu açılarak erken cevap sızıntısı (G7'nin yeni hali) | Sunucu, açık soru/test varken `liderlik-goster`'i reddeder (`acikSoruVarMi`); öğretmen düğmesi de kapalı | Öğretmen bile F12 ile açamadı |
| Öğrencinin tabloyu açması/kapatması | Sadece o odanın öğretmeni | Reddedildi |
| Giriş ekranında açık yönlendirme (open redirect) | `?kod=` sadece 4 rakamsa kullanılır, hedef sabit (`ogrenci.html`) | `//kotu-site.example`, `javascript:` reddedildi |
| User-Agent ile ReDoS / veri tabanına zararlı metin | 300 karaktere kısaltma, basit kalıplar, sonuç sabit listeden | 1,6 MB yazı 0,4 ms; zararlı metin "Diğer / Diğer" |
| Liderlik ve QR katmanlarında XSS | Bütün yazılar `textContent` | Kod çalıştırılamıyor |
| KVKK: isimlerin sınıfa gösterilmesi | Aydınlatma metnine eklendi: "ilk 10'a girersen adın ve puanın herkesin ekranında gösterilir"; cihaz türü de metne eklendi, 14 gün sonra siliniyor | - |
| Önceki düzeltmeler (G1, G3, G4, G5, G8, G10, dosya yolu, bozuk veri) | - | Hepsi hâlâ çalışıyor |

**Kalan risk güncellemesi:** Giriş ekranında "Öğretmen girişi" artık herkese görünüyor ve PIN yok (ekip kararı). Herhangi biri oda açabilir (cihaz başına en fazla 3). Başka birinin odasını yönetmek mümkün değil.

---

Aşağıdaki bölümler denetimin **ilk halidir** (düzeltmelerden önce bulunanlar).

---

## 1. Özet

| Önem | Sayı | Bulgular |
|---|---|---|
| 🔴 Yüksek | 2 | G1 Oy şişirme (çoklu kimlik), G2 Oda kodları tükenince sunucunun donması |
| 🟠 Orta | 5 | G3 Oda kodunu kaba kuvvetle bulma, G4 Hız sınırı yok, G5 Başka sitelerden bağlantı, G6 Şifrelenmemiş trafik, G7 Projeksiyonda dolaylı cevap sızıntısı |
| 🟡 Düşük | 5 | G8 İsim taklidi, G9 Öğretmen girişi yok, G10 Güvenlik başlıkları eksik, G11 Tahmin edilebilir kimlik, G12 IP kanıtının güvenilmezliği ve isimlerin süresiz saklanması |
| ⚪ Bilgi | 1 | G13 Güvenlik olay kaydı yok |

**En çok merak ettiğimiz soru: öğrenci doğru cevabı konsoldan ya da başka bir yolla görebilir mi?**
**Doğrudan bir yol bulunamadı.** Doğru cevap, cevap gösterilene kadar öğrenciye giden hiçbir pakette yok. Sayfanın kaynak kodunda da yok. Öğrenci, öğretmene ait olayları tetikleyemiyor. Ama **üç dolaylı yol** var: şifrelenmemiş trafik (G6), projeksiyondaki canlı puan tablosu (G7) ve çoklu kimlik (G1). Ayrıntılar Bölüm 3'te.

**Sağlam bulunanlar:**
- SQL enjeksiyonu
- XSS (sayfaya zararlı kod sokma)
- Dosya yolu saldırısı (path traversal)
- Yetki kontrolleri
- Bozuk veriyle sunucuyu çökertme
- Bağımlılıklar (0 bilinen açık)
- Depoda gizli bilgi olmaması

Ayrıntılar Bölüm 5'te.

---

## 2. Bulgular

### 🔴 G1 - Oy şişirme: tek kişi istediği kadar oy verebilir
- **OWASP:** A04 Güvensiz Tasarım, A07 Kimlik Doğrulama Hataları
- **Nerede:** [server.js:443](server.js:443). Öğrencinin kimliği (`tarayiciId`) tarayıcının kendisinin uydurduğu bir metin. Sunucu bunu olduğu gibi kabul ediyor.
- **Nasıl denendi:** Tek bir bağlantı, her seferinde yeni bir `tarayiciId` ve isim uydurarak 20 kez odaya katıldı ve oy verdi.
- **Sonuç:** **20 oyun 20'si de kabul edildi.** Öğretmen grafiği "B: 20" gösterdi.
- **Etkisi:**
  - Anket sonuçları tek kişi tarafından değiştirilebilir.
  - Yarışmada bir öğrenci birden fazla kimlikle puan tablosuna girebilir.
  - Gizli pencere ya da farklı tarayıcı açmak bile yeni kimlik demek. Bu, Parça 3'te "bilinen sınır" olarak yazmıştık, ama etkisi küçümsenmemeli.
- **Öneri:**
  1. Aynı IP adresinden aynı odaya en fazla 1-2 kişi katılabilsin. Sınıfta her telefonun kendi IP'si olur.
  2. Bir bağlantı (socket) sadece bir kez katılabilsin. Yeni kimlik için bağlantıyı koparıp yeniden kurmak gereksin.
  3. Kesin çözüm öğrenci numarasıyla giriş olur, ama bu kapsamı büyütür.

### 🔴 G2 - Oda kodları tükenirse sunucu tamamen donar
- **OWASP:** A04 Güvensiz Tasarım (hizmet dışı bırakma / DoS)
- **Nerede:** [server.js:74-79](server.js:74). `yeniKodUret()` boş kod bulana kadar `do { ... } while (odalar[kod])` döngüsünde kalıyor.
- **Sorun:** Toplam 9000 kod var (1000-9999). Herkes oda açabildiği için (öğretmen girişi yok, bkz. G9) bir saldırgan 9000 bağlantıyla bütün kodları doldurabilir. Ondan sonra gelen ilk "Oda aç" isteğinde döngü **hiç bitmez**. Node.js tek iş parçacıklı çalıştığı için **sunucu tamamen kilitlenir**, bütün sınıfların dersi durur.
- **Nasıl denendi:** Kod incelemesiyle bulundu. Sunucuyu kilitleyeceği için canlı denenmedi. 9000 bağlantı açmak tek bir bilgisayardan dakikalar içinde yapılabilir.
- **Öneri:**
  1. Döngüye en fazla deneme sayısı koyun (örneğin 50). Bulamazsa "Şu an yeni oda açılamıyor" hatası dönsün.
  2. Aynı IP'den açılabilecek oda sayısını sınırlayın (örneğin 3).
  3. Öğretmen girişi ekleyin (G9).

### 🟠 G3 - Oda kodu 1 saniyede kaba kuvvetle bulunabiliyor
- **OWASP:** A07 Kimlik Doğrulama Hataları
- **Nerede:** [server.js](server.js) `odaya-katil` olayında yanlış kod denemelerine hiçbir sınır yok.
- **Nasıl denendi:** Kodu bilmeyen bir "saldırgan" bağlantısı 1000'den başlayarak bütün kodları sırayla denedi.
- **Sonuç:** **Gerçek kod (6927), 5928 denemede, 0,8 saniyede bulundu.** Hiç engellenmedi.
- **Etkisi:** Aynı ağdaki herhangi biri (örneğin başka bir sınıftan biri) koda ihtiyaç duymadan odaya girebilir, uygunsuz isimle katılabilir ya da oy şişirebilir (G1).
- **Öneri:**
  1. Bağlantı ve IP başına yanlış kod denemesini sınırlayın (örneğin dakikada 5 yanlış denemeden sonra 1 dakika bekletme).
  2. İsteğe bağlı olarak kodu 6 haneye çıkarın.
  3. Öğretmene "Odayı kilitle" (yeni katılım kapalı) düğmesi ekleyin.

### 🟠 G4 - Hız sınırı ve kaynak sınırı yok
- **OWASP:** A04 Güvensiz Tasarım, A05 Güvenlik Yanlış Yapılandırması
- **Nerede:** Bütün Socket.IO olayları. [server.js:482](server.js:482): her başarılı katılım veri tabanına yeni satır ekliyor.
- **Sorun:** Bir bağlantı saniyede binlerce mesaj gönderebiliyor. Katıl-çık döngüsüyle `katilimcilar` tablosuna sınırsız satır eklenebiliyor (G1 testinde 20 katılım 20 satır ekledi). `test-taslak` sürekli gönderilebiliyor. Bir odaya katılabilecek kişi sayısının da üst sınırı yok.
- **Etkisi:** Sunucu yavaşlar, veri tabanı dosyası şişer, öğretmenin katılımcı listesi çöple dolar.
- **Öneri:**
  1. Her bağlantı için basit bir sayaç kullanın (örneğin saniyede en fazla 10 olay, fazlası yok sayılsın).
  2. Oda başına en fazla katılımcı koyun (örneğin 100).
  3. Aynı tarayıcı kimliği tekrar katıldığında yeni satır eklemek yerine var olanı güncelleyin.

### 🟠 G5 - Başka bir web sitesi, öğrencinin tarayıcısı üzerinden sunucumuza bağlanabiliyor
- **OWASP:** A01 Bozuk Erişim Kontrolü, A05 Güvenlik Yanlış Yapılandırması. Bu saldırının adı Cross-Site WebSocket Hijacking.
- **Nerede:** [server.js:16](server.js:16). `new Server(server)` köken (Origin) kontrolü olmadan oluşturulmuş.
- **Nasıl denendi:** Sunucuya `Origin: http://kotu-site.example` başlığıyla WebSocket bağlantısı açıldı.
- **Sonuç:** **Bağlantı kabul edildi (101 Switching Protocols).**
- **Etkisi:** Kötü niyetli birinin hazırladığı bir sayfayı açan öğrencinin tarayıcısı, öğrencinin haberi olmadan odaya **uygunsuz bir isimle** katılabilir. Bu durumda veri tabanına **o öğrencinin IP'si** yazılır ve yanlış kişi suçlanır. IP kaydı tutmamızın asıl amacı (G12) da boşa düşer.
- **Öneri:** Socket.IO'nun `allowRequest` ayarıyla sadece kendi adresimizden gelen bağlantıları kabul edin: `Origin` başlığı, isteğin geldiği `Host` ile aynı olmalı. Paket kurulumu gerekmez, 5-6 satırlık bir iş.

### 🟠 G6 - Trafik şifrelenmiyor (HTTP): aynı Wi-Fi'daki biri okuyabilir
- **OWASP:** A02 Kriptografik Hatalar
- **Nerede:** [server.js:766](server.js:766). Sunucu düz HTTP ile çalışıyor (`http://172.20.10.x:3000`).
- **Sorun:** Bütün mesajlar ağda açık metin olarak gidiyor: isimler, cevaplar, tarayıcı kimlikleri.
  - **Doğru cevap sızıntısı:** Öğretmen soruyu gönderirken `dogruSira` bilgisi de gidiyor ([ogretmen.html:334](public/ogretmen.html:334), [ogretmen-test.js:175](public/ogretmen-test.js:175)). Öğretmen sayfası sunucunun çalıştığı bilgisayarda (`localhost`) açıksa bu trafik Wi-Fi'a hiç çıkmaz ve sorun yoktur. Ama öğretmen **başka bir cihazdan** (telefon, ikinci bilgisayar) bağlanırsa, aynı ağdaki ve uygun araçları olan biri doğru cevabı **öğrenciler cevaplamadan önce** görebilir.
  - **Kimlik çalma:** Tarayıcı kimliği ağdan okunursa saldırgan o öğrencinin yerine geçebilir. O öğrenciyi "başka sekmede açıldı" diye odadan düşürebilir, verdiği cevapları görebilir.
- **Öneri:**
  1. **En kolayı:** Öğretmen sayfasını her zaman sunucunun çalıştığı bilgisayarda açın. Bunu readme.md'ye kural olarak yazın.
  2. HTTPS kullanın (kendi imzaladığımız sertifikayla). Eksisi: telefonlar "güvenli değil" uyarısı verir.
  3. İnternete yayınlarsanız HTTPS veren bir hizmet kullanın.

### 🟠 G7 - Projeksiyonda dolaylı cevap sızıntısı
- **OWASP:** A04 Güvensiz Tasarım (bilgi sızıntısı)
- **Nerede:** [server.js:707](server.js:707). Her oyda öğretmenin puan tablosu güncelleniyor. Ayrıca [server.js:101](server.js:101): öğretmen grafiği canlı.
- **Sorun:** Öğretmen ekranı sınıfa yansıtıldığında:
  - **Canlı puan tablosu:** Bir öğrenci oy verdiği anda puanı 0'dan 100'e çıkarsa, bütün sınıf onun **doğru cevap verdiğini** anlar. Öğrencinin ne seçtiğini bilen biri (örneğin yanındaki) doğru cevabı öğrenmiş olur.
  - **Canlı grafik:** Henüz oy vermemiş öğrenciler çoğunluğun hangi şıkkı seçtiğini görür. Parça 4'te verdiğimiz "öğrenciler grafiği oy verdikten sonra görsün" kararı projeksiyon yüzünden fiilen delinmiş oluyor.
  - "Doğru cevabı gör" düğmesi varsayılan olarak gizli, bu iyi (Parça 7.5). Ama yansıtma açıkken basılırsa cevap görünür.
- **Öneri:**
  1. Öğretmen puan tablosu, soru ya da test açıkken **güncellenmesin** ya da varsayılan olarak gizli olsun. "Doğru cevabı gör" düğmesindeki gibi "Tabloyu göster" düğmesi eklenebilir.
  2. İsteğe bağlı: öğretmene "Grafiği cevaplar gösterilene kadar gizle" seçeneği.

### 🟡 G8 - Görünmez karakterlerle başkasının adını taklit etme
- **OWASP:** A04 Güvensiz Tasarım
- **Nerede:** [server.js:448-472](server.js:448). İsim kontrolü sadece uzunluğa ve büyük/küçük harfe bakıyor.
- **Nasıl denendi:** Odaya "Ayşe", "Ayşe" + sıfır genişlikli boşluk (U+200B, görünmez) ve "Аyşe" (baştaki A Kiril alfabesinden) adlarıyla üç kişi katıldı.
- **Sonuç:** **Üçü de kabul edildi.** Öğretmen listesinde ve puan tablosunda üç tane aynı görünen "Ayşe" var.
- **Etkisi:** Bir öğrenci başkası gibi görünebilir. Öğretmen yanlış kişiyi odadan çıkarabilir.
- **Öneri:**
  1. İsmi `normalize("NFKC")` ile normalleştirin.
  2. Görünmez ve kontrol karakterlerini silin (`/[\p{Cc}\p{Cf}]/gu`).
  3. Sadece harf, rakam, boşluk ve `. - '` karakterlerine izin verin (`/^[\p{L}\p{N} .'-]+$/u`).

### 🟡 G9 - Öğretmen için giriş yok
- **OWASP:** A07 Kimlik Doğrulama Hataları
- **Nerede:** [server.js:407](server.js:407). `oda-ac` olayını herkes çağırabiliyor, `/ogretmen.html` sayfası herkese açık.
- **Etkisi:** Başka birinin odasını yönetmek **mümkün değil** (Parça 8'de rol kontrolleri eklendi). Ama aynı ağdaki herkes sınırsız oda açabilir. Bu da G2'deki sunucunun donması saldırısının kapısını açıyor.
- **Öneri:** `.env` dosyasında bir öğretmen PIN'i tutun (`.env` zaten `.gitignore`'da). Oda açarken bu PIN sorulsun.

### 🟡 G10 - Güvenlik başlıkları eksik, sunucu kendini tanıtıyor
- **OWASP:** A05 Güvenlik Yanlış Yapılandırması
- **Nerede:** [server.js:22](server.js:22). Express varsayılan ayarlarla çalışıyor.
- **Nasıl denendi:** Ana sayfanın yanıt başlıklarına bakıldı (`curl -I`).
- **Sonuç:**
  - `X-Powered-By: Express` var: saldırgana hangi yazılımın kullanıldığını söylüyor.
  - `Content-Security-Policy` yok.
  - `X-Frame-Options` / `frame-ancestors` yok: öğretmen sayfası başka bir sitede çerçeve içinde açılıp tıklamalar kandırılabilir (clickjacking).
  - `X-Content-Type-Options` yok.
  - `Referrer-Policy` yok.
- **Öneri:**
  1. `app.disable("x-powered-by")`
  2. Bu başlıkları ekleyen 6-7 satırlık küçük bir ara katman (middleware) yazın. Paket kurmaya gerek yok. İsterseniz `helmet` paketi de kullanılabilir.

### 🟡 G11 - Tarayıcı kimliği tahmin edilebilir yöntemle üretiliyor
- **OWASP:** A02 Kriptografik Hatalar
- **Nerede:** [index.html:154](public/index.html:154): `Date.now()` ile `Math.random()` birleştiriliyor.
- **Sorun:** Bu kimlik bir tür "oturum anahtarı" gibi kullanılıyor: sahibi odaya geri dönebiliyor, cevaplarını görebiliyor. `Math.random()` ise güvenlik için tasarlanmamış. Uzaktan tahmin etmek pratikte çok zor olduğu için önemi düşük.
- **Öneri:** `crypto.getRandomValues()` kullanın. Bu fonksiyon HTTP'de de çalışır.

### 🟡 G12 - IP kaydı kanıt olarak güvenilmez, isimler süresiz saklanıyor (KVKK)
- **OWASP:** A04 Güvensiz Tasarım, A09 Kayıt Hataları
- **Nerede:** [server.js:478](server.js:478), [db.js:15](db.js:15), [db.js:98](db.js:98).
- **Sorun:**
  - IP kaydının amacı "uygunsuz kullanımı tespit etmek". Ama telefonun hotspot'unda ya da okul ağında birden fazla kişi aynı IP'yi paylaşabilir. G5 yüzünden de **başkasının IP'siyle** katılım yaptırılabiliyor. Yani IP tek başına "bunu o yaptı" kanıtı değil.
  - KVKK metni IP'nin 14 gün sonra silineceğini söylüyor ve bu çalışıyor (Parça 8, test 44). Ama **isimler, tarayıcı kimlikleri ve cevaplar süresiz** saklanıyor. Metinde de bu konuda bir şey yazmıyor.
  - Veri tabanı dosyası şifresiz. Bilgisayara erişen herkes IP'leri okuyabilir.
- **Öneri:**
  1. KVKK metnine isimlerin ve cevapların ne kadar saklanacağını yazın ya da onlar için de bir silme süresi koyun.
  2. IP'nin sadece **destekleyici** bir bilgi olduğunu metinde belirtin.
  3. G5'i kapatın.

### ⚪ G13 - Güvenlik olaylarının kaydı tutulmuyor
- **OWASP:** A09 Güvenlik Kaydı ve İzleme Hataları
- **Sorun:** Yanlış kod denemeleri, odadan çıkarılan öğrenciler ve reddedilen hileli istekler sadece terminale yazılıyor ya da hiç yazılmıyor. Sunucu kapanınca hepsi kayboluyor. Bir sorun olduğunda "ne oldu?" sorusunun cevabı yok.
- **Öneri:** Önemli olayları (çıkarma, çok sayıda yanlış kod, reddedilen istek) tarih, oda ve IP ile birlikte veri tabanındaki bir `olaylar` tablosuna yazın. Bu tablo için de 14 gün silme kuralı uygulanmalı.

---

## 3. Doğru cevap sızıntısı: ayrıntılı inceleme

Öğrencinin doğru cevabı, öğretmen "Cevabı göster"e basmadan (ya da süre bitmeden) öğrenebileceği bütün yollar denendi:

| Yol | Nasıl denendi | Sonuç |
|---|---|---|
| Hızlı soru paketi (`yeni-soru`) | Öğrencinin aldığı her paket kaydedildi, bütün alanlar listelendi | `dogruSecenekId: null`, `kazanilanPuan: null` → **sızıntı yok** |
| Oy verdikten sonra gelen paketler | Oy verildi, gelen `sonuclar` paketi incelendi | Sadece oy sayıları var, doğru bilgisi yok → **sızıntı yok** |
| Oy verince sunucunun cevabı | `oy-ver` cevabı incelendi | Sadece `{ basarili: true }`. Puan ya da doğru/yanlış söylenmiyor → **sızıntı yok** |
| Test paketi (`yeni-test`) | Paket alan alan incelendi | Her soruda `dogruSecenekId: null`. Doğru numaralar (151, 152) sadece test kapanınca geldi → **sızıntı yok** |
| Testi gönderince | Gönderildikten sonra gelen her olay kaydedildi | Hiçbir ek bilgi gelmedi → **sızıntı yok** |
| Sayfanın kaynak kodu (F12 → Kaynaklar) | `public/` klasöründeki bütün dosyalar incelendi | Doğru cevap ya da gizli bilgi yok → **sızıntı yok** |
| Öğretmen olaylarını öğrenciden tetiklemek | Öğrenci bağlantısından `cevabi-goster`, `testi-bitir`, `soru-gonder` gönderildi | Hepsi "Önce oda açmalısın." → **sızıntı yok** |
| Veri tabanı dosyasını indirmek | 10 farklı dosya yolu saldırısı (`/veri/anket.db`, `../`, `%2e%2e` vb.) | Hepsi 404 → **sızıntı yok** |
| Çoklu kimlikle deneme | Bir kimlikle A'yı, diğeriyle B'yi seçip hangisinin puan aldığına bakmak | Puan, cevap gösterilene kadar öğrenciye söylenmiyor → **bu yoldan öğrenilemiyor** |
| **Wi-Fi trafiğini dinlemek** | Kod incelemesi | **Öğretmen başka bir cihazdan bağlanırsa sızabilir** → G6 |
| **Projeksiyondaki canlı puan tablosu** | Kod incelemesi + Parça 5 testleri | **Dolaylı sızıntı var** → G7 |

**Sonuç:** Konsoldan ya da paketleri inceleyerek doğru cevabı öğrenmenin bir yolu yok, çünkü doğru cevap sadece sunucuda duruyor. Riskler ağ trafiği ve projeksiyon gibi **uygulamanın dışındaki** kanallarda.

---

## 4. OWASP Top 10 (2021) kontrol listesi

| Kategori | Durum | Not |
|---|---|---|
| A01 Bozuk Erişim Kontrolü | ⚠️ Kısmen | Rol kontrolleri sağlam (öğrenci öğretmen işlemi yapamıyor, başka odanın öğretmeni olamıyor). Ama Origin kontrolü yok (G5). |
| A02 Kriptografik Hatalar | ⚠️ Var | HTTP şifresiz (G6), kimlik `Math.random` ile üretiliyor (G11). |
| A03 Enjeksiyon (SQL, XSS) | ✅ Sağlam | Bütün SQL'ler `?` yer tutuculu. Bütün kullanıcı verisi `textContent` ile basılıyor. Denemelerde açık bulunamadı. |
| A04 Güvensiz Tasarım | ⚠️ Var | Oy şişirme (G1), oda kodlarının tükenmesi (G2), hız sınırı yok (G4), projeksiyon (G7), isim taklidi (G8). |
| A05 Güvenlik Yanlış Yapılandırması | ⚠️ Var | Güvenlik başlıkları yok, `X-Powered-By` açık (G10), CORS/Origin kontrolü yok (G5). |
| A06 Güvenlik Açığı Olan Bileşenler | ✅ Sağlam | `npm audit`: 118 paket, 0 açık. `npm outdated`: eskimiş paket yok. |
| A07 Kimlik Doğrulama Hataları | ⚠️ Var | Oda kodu kaba kuvvetle bulunuyor (G3), öğretmen girişi yok (G9), öğrenci kimliği istemcide üretiliyor (G1). |
| A08 Yazılım ve Veri Bütünlüğü | ✅ Sağlam | Kütüphaneler npm'den kilit dosyasıyla geliyor ve kendi sunucumuzdan veriliyor (CDN yok). Puan ve süre sunucuda hesaplanıyor, istemciye güvenilmiyor. |
| A09 Kayıt ve İzleme Hataları | ⚠️ Var | Güvenlik olayları kaydedilmiyor (G13), IP kanıtı güvenilmez (G12). |
| A10 Sunucu Taraflı İstek Sahteciliği (SSRF) | ✅ Yok | Sunucu dışarıya hiç istek göndermiyor. |

---

## 5. Sağlam bulunan noktalar (denemeleri geçenler)

| Konu | Ne denendi | Sonuç |
|---|---|---|
| SQL enjeksiyonu | İsim, tarayıcı kimliği, oda kodu, soru metni ve seçeneklere `'; DROP TABLE oylar; --`, `" OR 1=1 --`, `1; UPDATE oylar SET puan=9999` gibi komutlar yazıldı. Sayı beklenen alanlara da SQL metni gönderildi. | Bütün tablolar yerinde, hiçbir satır silinmedi, puan 9999 olmadı. Komutlar **düz metin olarak** kaydedildi. Sayı alanlarına gönderilenler reddedildi. |
| XSS | İsim ve soru metinlerine HTML ve JavaScript yazıldı (Parça 8'de ve bu denetimde). | Düz yazı olarak göründü, hiçbir kod çalışmadı. Koddaki bütün `innerHTML` kullanımları sadece boş ya da sabit metin içeriyor. |
| Dosya yolu saldırısı | `/veri/anket.db`, `/../veri/anket.db`, `%2e%2e` kodlamaları, `/kutuphane/../../`, `/server.js`, `/package.json`, `/.claude/launch.json` | 10 denemenin hepsi 404 döndü. Sadece `public/` klasörü ve iki kütüphane klasörü dışarı açık. |
| Bozuk veri ile çökertme | Parça 8 ve 8.5'te 348 bozuk mesaj gönderildi. | Sunucu ayakta kaldı. |
| Yetki | Öğrencinin soru ve test göndermesi, cevap göstermesi, başkasını çıkarması, öğretmenin odasını bozması denendi. | Hepsi reddedildi. |
| Gizli bilgiler | Git geçmişi tarandı, kodda şifre/anahtar arandı. | Veri tabanı, `.env` ya da yerel belgeler hiç commit edilmemiş. Kodda şifre veya anahtar yok. |
| Bağımlılıklar | `npm audit`, `npm outdated` | 0 açık, güncel. |

---

## 6. Önerilen düzeltme sırası

Düzeltmelerin hepsi **yeni paket kurmadan** yapılabilir.

| Sıra | Bulgu | Zorluk | Neden önce |
|---|---|---|---|
| 1 | G2 Kod döngüsüne sınır | Çok kolay (3-4 satır) | Tek saldırıyla bütün sunucu donuyor |
| 2 | G5 Origin kontrolü | Kolay (5-6 satır) | IP kaydının anlamı buna bağlı |
| 3 | G3 + G4 Hız sınırı (yanlış kod denemesi, olay sayısı, oda/katılımcı üst sınırı) | Orta | Kaba kuvvet ve çöp veriyi birlikte keser |
| 4 | G1 IP başına katılımcı sınırı | Orta | Oy şişirmeyi büyük ölçüde engeller |
| 5 | G7 Öğretmen puan tablosunu gizle | Kolay | Projeksiyonda cevap sızıntısını keser |
| 6 | G8 İsim temizleme | Kolay | Taklidi engeller |
| 7 | G10 Güvenlik başlıkları | Kolay | Standart sağlamlaştırma |
| 8 | G9 Öğretmen PIN'i | Orta | G2'yi kökten kapatır |
| 9 | G6 Kural: öğretmen sayfası sunucu bilgisayarında açılsın (readme) | Çok kolay | HTTPS'e geçmeden en büyük riski kapatır |
| 10 | G11, G12, G13 | Kolay-orta | Kalite ve KVKK uyumu |
