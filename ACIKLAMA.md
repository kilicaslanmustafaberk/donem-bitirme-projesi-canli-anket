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
- `CLAUDE.md`, `YOL-HARITASI.md`: Bizim yazdığımız kurallar ve plan.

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
- Atılan öğrenci tekrar katılabilir. Kalıcı engelleme, IP kaydıyla birlikte Parça 3'te değerlendirilecek.
