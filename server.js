// server.js - Uygulamanın sunucusu.
// Görevi: sayfaları tarayıcıya göndermek, odaları ve soruları yönetmek,
// oyları veri tabanına kaydetmek ve Socket.IO ile anlık mesajları doğru odaya dağıtmak.

// 1) Kullanacağımız kütüphaneleri ve kendi dosyalarımızı projeye çağırıyoruz.
const express = require("express");          // Web sunucusu kütüphanesi
const http = require("http");                // Node.js'in kendi HTTP modülü (kurulum gerekmez)
const { Server } = require("socket.io");     // Anlık mesajlaşma kütüphanesi
const vt = require("./db");                  // Bizim veri tabanı dosyamız (vt = veri tabanı)
const os = require("os");                    // Node'un kendi modülü: bilgisayarın ağ adreslerini verir
const QRCode = require("qrcode");            // Yazıyı (adresi) QR kod resmine çeviren kütüphane
const giris = require("./giris");            // Öğretmen şifresi ve girişi
const crypto = require("crypto");            // Node'un kendi modülü: tahmin edilemeyen rastgele değer üretir

// 2) Sunucuyu oluşturuyoruz.
const app = express();                       // Express uygulaması
const server = http.createServer(app);       // Express'i bir HTTP sunucusunun içine koyuyoruz
// Socket.IO'yu aynı sunucuya bağlıyoruz. İki güvenlik ayarıyla:
const io = new Server(server, {
  // Bir mesaj en fazla 100 KB olabilir (varsayılan 1 MB). Dev mesajlarla sunucu yorulmasın.
  maxHttpBufferSize: 100 * 1024,
  // GÜVENLİK (G5): Sadece KENDİ sayfalarımızdan gelen bağlantıları kabul et.
  // Tarayıcı her WebSocket bağlantısında "Origin" (köken) başlığıyla isteğin hangi siteden geldiğini söyler.
  // Başka bir site, onu ziyaret eden öğrencinin tarayıcısı üzerinden sunucumuza bağlanmaya çalışırsa reddedilir.
  allowRequest: (istek, karar) => {
    const ip = istekIpAdresi(istek);
    if (yabanciIpv6Mi(ip)) return karar(null, false);
    // GÜVENLİK (N2): Bir cihaz aynı anda en fazla 20 bağlantı açabilir. ("sid" varsa bağlantı zaten sayılmıştır.)
    if (!/[?&]sid=/.test(istek.url)) {
      const acik = Object.values(io.engine.clients).filter((b) => ipSade(b.remoteAddress) === ip).length;
      if (acik >= IP_BASINA_EN_FAZLA_BAGLANTI) {
        olayKaydet(null, "baglanti-siniri", acik + " açık bağlantı", ip);
        return karar(null, false);
      }
    }
    const koken = istek.headers.origin;
    if (!koken) return karar(null, true);   // Köken yoksa: kendi sayfamızdan normal istek ya da tarayıcı dışı bir araç
    const izinli = koken === "http://" + istek.headers.host;
    if (!izinli) olayKaydet(null, "koken-reddedildi", koken, ip);
    karar(null, izinli);
  }
});

// Sunucunun çalışacağı kapı numarası (port). Tarayıcıda localhost:3000 yazacağız.
const PORT = 3000;

// GÜVENLİK (G10): Yanıtlara güvenlik başlıkları ekle.
app.disable("x-powered-by");                 // "Bu sunucu Express ile yazıldı" bilgisini saldırgana verme
// GÜVENLİK (N3): Bir cihazın onlarca IPv6 adresi olabilir; "her IP adresinden bir kişi" kuralı böyle atlatılırdı.
// QR koddaki adres zaten IPv4'tür. Bilgisayarın kendi adresi (::1) serbest.
app.use((istek, yanit, devam) => {
  if (yabanciIpv6Mi(istekIpAdresi(istek))) return yanit.status(403).type("text/plain").send("Lütfen projeksiyondaki QR kodu ya da adresi kullan.");
  devam();
});
app.use((istek, yanit, devam) => {
  // CSP (İçerik Güvenlik Politikası): sayfa sadece kendi sunucumuzdaki dosyaları yükleyebilir,
  // sadece kendi sunucumuza bağlanabilir, başka bir sitenin çerçevesi (iframe) içinde açılamaz.
  // Not: Sayfalarımızda <script> içinde yazılmış kod olduğu için 'unsafe-inline' gerekiyor.
  yanit.setHeader("Content-Security-Policy", [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",                  // QR kod "data:image/png..." resmi olarak geliyor
    "font-src 'self'",
    "connect-src 'self' ws://" + istek.headers.host,   // Socket.IO bağlantısı
    "object-src 'none'",
    // Excel kütüphanesi büyük dosyayı arka planda (worker) açar; sadece soru alma sayfasında izinli.
    "worker-src 'self'" + (istek.path === "/sorular.html" ? " blob:" : ""),
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'"                 // Tıklama hilesi (clickjacking) engeli
  ].join("; "));
  yanit.setHeader("X-Frame-Options", "DENY");              // Eski tarayıcılar için çerçeve engeli
  yanit.setHeader("X-Content-Type-Options", "nosniff");    // Tarayıcı dosya türünü tahmin etmesin
  yanit.setHeader("Referrer-Policy", "no-referrer");       // Başka sitelere adresimizi gönderme
  // Mikrofon sadece öğretmen sayfasında açılabilir (sesle soru yazma); öteki sayfalarda kapalı.
  const mikrofon = istek.path === "/ogretmen.html" ? "(self)" : "()";
  yanit.setHeader("Permissions-Policy", "camera=(), microphone=" + mikrofon + ", geolocation=()");
  devam();
});

// 3) "public" klasöründeki dosyaları (html, css, js) tarayıcıya olduğu gibi gönder.
app.use(express.static("public"));

// ---------- ÖĞRETMEN GİRİŞİ VE GEÇMİŞ OTURUMLAR (Parça 11) ----------
// Bunlar normal web istekleridir (Socket.IO değil): tarayıcı fetch() ile sorar, sunucu JSON ile cevaplar.
// GÜVENLİK: Giriş anahtarı çerezde (cookie) durur:
//   HttpOnly        = sayfadaki JavaScript bu çerezi okuyamaz (çalınması zorlaşır)
//   SameSite=Strict = başka bir siteden gelen isteklere eklenmez
const ogretmenYolu = express.Router();
// Gelen JSON en fazla 2 KB. Sadece soru listesi büyük olabilir; o, giriş kontrolünden SONRA okunur (aşağıda).
const kucukJson = express.json({ limit: "2kb" });
ogretmenYolu.use((istek, yanit, devam) => istek.path === "/hazir-sorular" ? devam() : kucukJson(istek, yanit, devam));
ogretmenYolu.use((istek, yanit, devam) => {
  yanit.setHeader("Cache-Control", "no-store");       // Tarayıcı bu cevapları diske kaydetmesin
  // Başka bir sitenin gönderdiği istekleri reddet (Socket.IO'daki G5 kuralının aynısı).
  const koken = istek.headers.origin;
  if (koken && koken !== "http://" + istek.headers.host) return yanit.status(403).json({ hata: "İzin yok." });
  devam();
});

const istekAnahtari = (istek) => giris.anahtariOku(istek.headers.cookie);
// İstek, sunucunun çalıştığı bilgisayardan ve "localhost" adresiyle mi geldi?
function buBilgisayarMi(istek) {
  return ["127.0.0.1", "::1"].includes(istekIpAdresi(istek))
    && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(istek.headers.host || "");
}
function girisCerezi(yanit, anahtar, saniye) {
  yanit.setHeader("Set-Cookie", "ogretmen=" + anahtar + "; HttpOnly; SameSite=Strict; Path=/; Max-Age=" + saniye);
}
function girisiAc(yanit) {
  girisCerezi(yanit, giris.girisAc(), giris.GIRIS_SURESI_MS / 1000);
  yanit.json({ basarili: true });
}

// Sayfa açılınca: şifre belirlenmiş mi, bu tarayıcı giriş yapmış mı?
ogretmenYolu.get("/durum", (istek, yanit) => {
  yanit.json({
    sifreVar: giris.sifreVarMi(),
    girisYapildi: giris.girisGecerliMi(istekAnahtari(istek)),
    belirlenebilir: buBilgisayarMi(istek)
  });
});

// İlk şifre. GÜVENLİK: sadece sunucu bilgisayarında ve sadece BİR kez (öğrenci bizden önce belirleyemesin).
ogretmenYolu.post("/sifre-belirle", async (istek, yanit) => {
  if (!buBilgisayarMi(istek)) return yanit.status(403).json({ hata: "Şifre sadece sunucunun çalıştığı bilgisayarda belirlenebilir." });
  if (giris.sifreVarMi()) return yanit.status(409).json({ hata: "Şifre zaten belirlenmiş. Sayfayı yenile." });
  const sifre = String(guvenliNesne(istek.body).sifre || "");
  if (sifre.length < 8 || sifre.length > 100) return yanit.status(400).json({ hata: "Şifre en az 8 karakter olmalı." });
  await giris.sifreBelirle(sifre);
  girisiAc(yanit);
});

ogretmenYolu.post("/giris", async (istek, yanit) => {
  if (!giris.sifreVarMi()) return yanit.status(409).json({ hata: "Şifre henüz belirlenmemiş." });
  const ip = istekIpAdresi(istek);
  const bekle = giris.denemeSay(ip);                  // Çok yanlış deneme: 5 dakika bekle
  if (bekle > 0) return yanit.status(429).json({ hata: "Çok fazla yanlış deneme. " + Math.ceil(bekle / 60) + " dakika sonra tekrar dene." });
  const sifre = String(guvenliNesne(istek.body).sifre || "").slice(0, 100);
  if (!(await giris.sifreDogruMu(sifre))) {
    olayKaydet(null, "yanlis-ogretmen-sifresi", "-", ip);   // Denenen şifre KAYDEDİLMEZ
    return yanit.status(401).json({ hata: "Şifre yanlış." });
  }
  giris.denemeleriSil(ip);
  girisiAc(yanit);
});

// GÜVENLİK: Bu satırdan sonraki bütün adresler sadece giriş yapmış öğretmene açıktır.
ogretmenYolu.use((istek, yanit, devam) => {
  if (!giris.girisGecerliMi(istekAnahtari(istek))) return yanit.status(401).json({ hata: "Önce öğretmen girişi yapmalısın." });
  devam();
});

ogretmenYolu.post("/cikis", (istek, yanit) => {
  const anahtar = istekAnahtari(istek);
  giris.girisKapat(anahtar);
  // Bu girişle açılmış öğretmen bağlantılarını da kes (açık oda varsa kapanır).
  for (const socket of io.sockets.sockets.values()) {
    if (socket.data.girisAnahtari === anahtar) socket.disconnect(true);
  }
  girisCerezi(yanit, "", 0);
  yanit.json({ basarili: true });
});

ogretmenYolu.get("/oturumlar", (istek, yanit) => yanit.json(vt.gecmisOturumlar()));

ogretmenYolu.get("/oturumlar/:id", (istek, yanit) => {
  const oturum = vt.gecmisOturum(Number(istek.params.id) || 0);
  if (!oturum) return yanit.status(404).json({ hata: "Oturum bulunamadı." });
  yanit.json(oturum);
});

ogretmenYolu.post("/oturumlar/:id/sil", (istek, yanit) => {
  if (!vt.oturumSil(Number(istek.params.id) || 0)) return yanit.status(409).json({ hata: "Bu oturum silinemedi. Oda hâlâ açık olabilir." });
  console.log("Oturum silindi:", istek.params.id);
  yanit.json({ basarili: true });
});

// ---------- HAZIR SORULAR (Parça 13) ----------
// Excel/Word dosyası sunucuya GELMEZ; öğretmenin tarayıcısında okunur. Buraya sadece soruların yazısı gelir.
const EN_FAZLA_HAZIR = 100;                           // Tek seferde kaydedilebilecek soru
ogretmenYolu.get("/hazir-sorular", (istek, yanit) => yanit.json(vt.hazirSorular()));

ogretmenYolu.post("/hazir-sorular", express.json({ limit: "500kb" }), (istek, yanit) => {
  const gelenler = guvenliNesne(istek.body).sorular;
  if (!Array.isArray(gelenler) || gelenler.length < 1 || gelenler.length > EN_FAZLA_HAZIR) {
    return yanit.status(400).json({ hata: "Tek seferde 1 ile " + EN_FAZLA_HAZIR + " arasında soru kaydedilebilir." });
  }
  // Sayfadaki kontrole güvenme, her soruyu burada da kontrol et.
  const sorular = [];
  for (let i = 0; i < gelenler.length; i++) {
    const ham = guvenliNesne(gelenler[i]);
    const acikMi = !Array.isArray(ham.secenekler) || ham.secenekler.length === 0;
    const soru = soruyuDogrula(ham, acikMi ? "acik" : "yarisma");
    if (soru.hata) return yanit.status(400).json({ hata: (i + 1) + ". soru: " + soru.hata });
    const dogruSira = ham.dogruSira ?? null;
    // Boş şık atıldıysa sıra kayar; bu yüzden şık sayısı da aynı kalmış olmalı.
    if (dogruSira !== null && (!Number.isInteger(dogruSira) || dogruSira < 0 || dogruSira >= soru.secenekler.length
      || ham.secenekler.length !== soru.secenekler.length)) {
      return yanit.status(400).json({ hata: (i + 1) + ". soru: Doğru şık geçersiz." });
    }
    sorular.push({ ...soru, dogruSira });
  }
  yanit.json(vt.hazirSorulariKaydet(sorular));
});

ogretmenYolu.post("/hazir-sorular/:id/sil", (istek, yanit) => {
  if (!vt.hazirSoruSil(Number(istek.params.id) || 0)) return yanit.status(404).json({ hata: "Soru bulunamadı. Sayfayı yenile." });
  yanit.json({ basarili: true });
});

// Bozuk istek ya da beklenmeyen hata: ayrıntıyı terminale yaz, tarayıcıya söyleme.
ogretmenYolu.use((hata, istek, yanit, devam) => {
  console.error("İstek hatası:", hata.message);
  yanit.status(hata.status || 500).json({ hata: "İstek işlenemedi." });
});
app.use("/ogretmen", ogretmenYolu);

// Chart.js'in tarayıcı dosyasını kendi sunucumuzdan veriyoruz (internete gerek kalmasın).
// Tarayıcı "/kutuphane/chart.umd.min.js" isteyince node_modules içindeki dosya gönderilir.
app.use("/kutuphane", express.static("node_modules/chart.js/dist"));
// Excel ve Word dosyalarını okuyan iki kütüphane (sorular.html kullanır).
app.use("/kutuphane/excel", express.static("node_modules/read-excel-file/bundle"));
app.get("/kutuphane/mammoth.browser.min.js", (istek, yanit) => {
  yanit.sendFile("node_modules/mammoth/mammoth.browser.min.js", { root: __dirname });
});

// Lexend yazı tipi dosyalarını da kendi sunucumuzdan veriyoruz (Google'a istek gitmesin, internet gerekmesin).
app.use("/fontlar", express.static("node_modules/@fontsource-variable/lexend/files"));

// 4) Açık odaların CANLI durumu sunucunun hafızasında tutulur (hızlı erişim için).
//    Kalıcı kayıtlar (soru, oy, katılımcı, IP) ayrıca veri tabanına yazılır.
//    Yapısı şöyle:
//    odalar = {
//      "4821": {
//        id: 7,                                   // veri tabanındaki oda numarası
//        ogretmenId: "abc123",                    // öğretmenin bağlantı kimliği
//        katilimcilar: { "xyz789": { isim: "Ayşe Yılmaz", tarayiciId: "k3j...", katilimciId: 41 } },
//        aktifSoru: {                             // ya da null
//          id: 12, metin: "...", tur: "coktan" / "acik", puanli: true,
//          secenekler: [{ id: 30, metin: "..." }],
//          kapandi: false,                        // oylama bitti mi?
//          gosterildi: false,                     // öğretmen "Cevapları göster"e bastı mı?
//          dogruSecenekId: null,                  // gosterildi olana kadar null
//          gosterilenCevaplar: []                 // açık uçluda öğretmenin seçtiği metinler (isimsiz)
//        },
//        aktifTest: {                             // çoklu soru (test) ya da null
//          id: 3, sorular: [ { id, metin, secenekler, dogruSecenekId }, ... ],
//          kapandi: false, gosterildi: false, bitis: 1767..., sureMs: 300000,
//          gonderenler: Map { katilimciId → gönderme sırası (1, 2, 3...) },
//          taslaklar:   Map { katilimciId → { cevaplar: { soruId: secenekId }, zaman } }
//        }
//      }
//    }
// Aynı anda ya bir hızlı soru ya da bir test açık olur; yenisi başlayınca eskisi kapatılır.
const odalar = {};

// Bilgisayarın Wi-Fi (yerel ağ) adresini bulur, örneğin "192.168.1.5".
// Telefonlar aynı Wi-Fi'dan bu adresle bağlanır. Bulamazsa "localhost" döner.
function yerelAdresBul() {
  const arayuzler = os.networkInterfaces();  // { "Wi-Fi": [ {address, family, internal}, ... ], ... }
  for (const [arayuzAdi, adresler] of Object.entries(arayuzler)) {
    // Sanal ağ kartlarını atla (VirtualBox, VMware, WSL vb. gerçek Wi-Fi değil).
    if (/virtual|vmware|vethernet|wsl/i.test(arayuzAdi)) continue;
    for (const adres of adresler) {
      // IPv4 olsun, bilgisayarın kendi iç adresi (127.0.0.1) olmasın,
      // 169.254 ile başlamasın (bu, ağa bağlanamayınca Windows'un verdiği geçici adres).
      if (adres.family === "IPv4" && !adres.internal && !adres.address.startsWith("169.254.")) {
        return adres.address;
      }
    }
  }
  return "localhost";
}

// Daha önce kullanılmamış, 4 haneli (1000-9999 arası) rastgele bir kod üretir.
// GÜVENLİK (G2): En fazla 100 kez dener. Kodların neredeyse hepsi doluysa sonsuza kadar
// dönüp sunucuyu kilitlemek yerine null döner ("şu an oda açılamıyor").
function yeniKodUret() {
  for (let deneme = 0; deneme < 100; deneme++) {
    // Math.random() 0 ile 1 arası sayı verir. 9000 ile çarpıp 1000 ekleyince 1000-9999 olur.
    const kod = String(Math.floor(1000 + Math.random() * 9000));
    if (!odalar[kod]) return kod;            // Bu kodla açık oda yoksa kullan
  }
  return null;
}

// ---------- GÜVENLİK YARDIMCILARI ----------
// Güvenlik sınırları (sayılar tek yerde dursun, kolay değiştirilsin).
const IP_BASINA_EN_FAZLA_ODA = 3;            // G2: Bir cihaz aynı anda en fazla 3 oda açabilir
const ODA_BASINA_EN_FAZLA_KISI = 100;        // G4: Bir odaya en fazla 100 öğrenci
const YANLIS_KOD_SINIRI = 5;                 // G3: 5 yanlış oda kodu denemesinden sonra...
const YANLIS_KOD_BEKLEME_MS = 60 * 1000;     //     ...1 dakika bekleme
const IP_BASINA_EN_FAZLA_BAGLANTI = 20;      // N2: Bir cihaz aynı anda en fazla 20 bağlantı açabilir
const SANIYEDE_EN_FAZLA_OLAY = 20;           // G4: Bir bağlantı saniyede en fazla 20 mesaj gönderebilir

// Node bazen IPv4 adresini IPv6 biçiminde verir ("::ffff:192.168.1.5"), baştaki "::ffff:" kısmını siliyoruz.
function ipSade(adres) {
  return String(adres || "").replace(/^::ffff:/, "");
}
// Bağlantının IP adresi.
function ipAdresi(socket) {
  return ipSade(socket.handshake.address);
}
// Henüz Socket.IO bağlantısı kurulmamış bir HTTP isteğinin IP adresi (köken kontrolü için).
function istekIpAdresi(istek) {
  return ipSade(istek.socket.remoteAddress);
}
// Başka bir cihazdan gelen IPv6 adresi mi? (IPv6 adreslerinde ":" bulunur; ::1 bu bilgisayarın kendisidir.)
function yabanciIpv6Mi(ip) {
  return ip.includes(":") && ip !== "::1";
}

// GÜVENLİK (G13): Önemli güvenlik olaylarını veri tabanına ve terminale yazar.
// tur örnekleri: "ogrenci-cikarildi", "cok-yanlis-kod", "ip-siniri", "hiz-siniri", "koken-reddedildi"
// N2: Aynı cihazın aynı olayı dakikada bir kez yazılır; saldırgan veri tabanını olayla dolduramaz.
// (Öğrenci çıkarma her zaman yazılır, onu öğretmen yapar.)
const sonOlaylar = new Map();                // "tur ip" → son yazılma zamanı
function olayKaydet(odaKodu, tur, ayrinti, ip) {
  const anahtar = tur + " " + ip, simdi = Date.now();
  if (tur !== "ogrenci-cikarildi" && simdi - (sonOlaylar.get(anahtar) || 0) < 60 * 1000) return;
  if (sonOlaylar.size > 1000) sonOlaylar.clear();             // Hafıza dolmasın
  sonOlaylar.set(anahtar, simdi);
  // Kontrol karakterlerini sil: terminali bozan ya da sahte satır yazdıran gizli komut olmasın.
  ayrinti = String(ayrinti).slice(0, 200).replace(/\p{Cc}/gu, "");
  vt.olayKaydet(odaKodu, tur, ayrinti, ip);
  console.log("[GÜVENLİK]", tur, odaKodu || "-", ayrinti, ip);
}

// GÜVENLİK (G3): Yanlış oda kodu denemelerini IP adresine göre sayar.
// Kaba kuvvetle (bütün kodları sırayla deneyerek) oda bulunmasını engeller.
const yanlisKodDenemeleri = new Map();       // ip → { sayi, baslangic }
function yanlisKodEngelliMi(ip) {
  const kayit = yanlisKodDenemeleri.get(ip);
  if (!kayit) return false;
  if (Date.now() - kayit.baslangic > YANLIS_KOD_BEKLEME_MS) {   // Süre dolduysa sayacı sıfırla
    yanlisKodDenemeleri.delete(ip);
    return false;
  }
  return kayit.sayi >= YANLIS_KOD_SINIRI;
}
function yanlisKodEkle(ip, kod) {
  const kayit = yanlisKodDenemeleri.get(ip) || { sayi: 0, baslangic: Date.now() };
  kayit.sayi++;
  yanlisKodDenemeleri.set(ip, kayit);
  if (kayit.sayi === YANLIS_KOD_SINIRI) olayKaydet(null, "cok-yanlis-kod", "son denenen kod: " + kod, ip);
}

// GÜVENLİK (G8): İsmi temizler. Benzer görünen özel karakterleri standart hale getirir,
// görünmez karakterleri (örneğin sıfır genişlikli boşluk) siler, fazla boşlukları teke indirir.
function isimTemizle(ham) {
  return String(ham || "")
    .normalize("NFKC")                       // Örn: tam genişlikli "Ａ" → normal "A"
    .replace(/[\p{Cc}\p{Cf}]/gu, "")         // Görünmez ve kontrol karakterlerini sil
    .replace(/\s+/g, " ")                    // Birden fazla boşluğu teke indir
    .trim();
}
// CİHAZ BİLGİSİ: Tarayıcının gönderdiği "User-Agent" yazısından işletim sistemi ve tarayıcıyı çıkarır.
// Örnek sonuç: "Android / Chrome", "iOS / Safari", "Windows / Edge".
// GÜVENLİK:
//  - User-Agent tarayıcıdan gelir, değiştirilebilir: kesin kanıt değildir.
//  - İşlemeden önce 300 karaktere kısaltılır; sadece basit "içinde geçiyor mu?" kalıpları kullanılır
//    (iç içe tekrarlar yok), böylece özel hazırlanmış uzun bir yazı sunucuyu yoramaz (ReDoS).
//  - Sonuç her zaman aşağıdaki SABİT listelerden biridir; dışarıdan gelen metin veri tabanına yazılmaz.
//  - Ham User-Agent kaydedilmez (KVKK: gereğinden fazla veri tutmama).
function cihazBilgisi(userAgent) {
  const ua = String(userAgent || "").slice(0, 300);

  let sistem = "Diğer";
  if (/iPhone|iPad|iPod/.test(ua)) sistem = "iOS";
  else if (/Android/.test(ua)) sistem = "Android";
  else if (/Windows/.test(ua)) sistem = "Windows";
  else if (/CrOS/.test(ua)) sistem = "ChromeOS";
  else if (/Macintosh|Mac OS X/.test(ua)) sistem = "macOS";
  else if (/Linux/.test(ua)) sistem = "Linux";

  // Sıra önemli: Edge ve Opera'nın yazısında "Chrome" da geçer, Chrome'unkinde "Safari" de geçer.
  let tarayici = "Diğer";
  if (/Edg\//.test(ua)) tarayici = "Edge";
  else if (/OPR\/|Opera/.test(ua)) tarayici = "Opera";
  else if (/SamsungBrowser/.test(ua)) tarayici = "Samsung Internet";
  else if (/Firefox\/|FxiOS/.test(ua)) tarayici = "Firefox";
  else if (/Chrome\/|CriOS/.test(ua)) tarayici = "Chrome";
  else if (/Safari\//.test(ua)) tarayici = "Safari";

  return sistem + " / " + tarayici;
}

// İzin verilen karakterler: Latin alfabesi harfleri (Türkçe dahil), rakamlar, boşluk ve . ' -
// (Kiril "А" gibi Latin "A"ya benzeyen harflerle başkasının adının taklit edilmesini engeller.)
const ISIM_KURALI = /^[\p{Script=Latin}\p{N} .'-]+$/u;

// Bir odanın katılımcı listesini öğretmene gönderir. (IP gönderilmez!)
function listeyiGonder(kod) {
  const oda = odalar[kod];
  if (!oda) return;
  // Object.entries: { "id1": {...} } yapısını [["id1", {...}]] listesine çevirir.
  const liste = Object.entries(oda.katilimcilar).map(([id, kisi]) => ({ id, isim: kisi.isim }));
  io.to(oda.ogretmenId).emit("katilimci-listesi", liste);
  perdeyeGonder(kod);                        // Projeksiyondaki kişi sayısı da güncellensin
}

// Aktif sorunun oy sayılarını veri tabanından okur ve SADECE öğretmene gönderir.
// Öğrenciler oylama sürerken grafiği görmez (başkalarının oyundan etkilenmesinler).
// Öğretmen "Cevapları göster"e basınca grafik öğrencilere soruyuOgrenciyeGonder ile gider.
function sonuclariGonder(kod) {
  const oda = odalar[kod];
  if (!oda || !oda.aktifSoru) return;

  const soru = oda.aktifSoru;
  if (soru.tur === "acik") io.to(oda.ogretmenId).emit("acik-cevaplar", { soruId: soru.id, cevaplar: vt.acikCevaplar(soru.id) });
  else io.to(oda.ogretmenId).emit("sonuclar", { soruId: soru.id, sonuclar: vt.sonuclar(soru.id) });
  // Öğrenciler grafiği oylama SÜRERKEN görmez (Parça 8.8): çoğunluğa bakıp cevap seçilmesin.
  perdeyeGonder(kod);            // Projeksiyona sadece "kaç cevap geldi" sayısı gider
}

// ---------- PROJEKSİYON EKRANI (Parça 10) ----------
// Projeksiyon (kodda "perde") ayrı bir sayfadır: projeksiyon.html. Öğretmen paneli sınıfa yansıtılmaz.
// Odadaki projeksiyonlar kendi Socket.IO odasında durur: "perde-4821".
// GÜVENLİK: "Cevapları göster"e basılana kadar projeksiyona doğru cevap da oy dağılımı da HİÇ gönderilmez.
// Kim ne cevap verdi bilgisi hiçbir zaman gönderilmez; açık uçlu cevaplar isimsizdir.
function perdeDurumu(kod) {
  const oda = odalar[kod];
  const durum = { kod, kisiSayisi: Object.keys(oda.katilimcilar).length, asama: "katilim" };

  if (oda.aktifSoru) {
    const soru = oda.aktifSoru;
    durum.asama = "soru";
    durum.soru = {
      id: soru.id,
      metin: soru.metin,
      secenekler: soru.secenekler,
      tur: soru.tur,
      kapandi: soru.kapandi,
      gosterildi: soru.gosterildi,
      cevapSayisi: vt.cevapSayisi(soru.id),
      sonuclar: soru.gosterildi && soru.tur === "coktan" ? vt.sonuclar(soru.id) : null,   // Gösterilmeden gizli!
      dogruSecenekId: soru.gosterildi ? soru.dogruSecenekId : null,                       // Gösterilmeden gizli!
      acikCevaplar: soru.gosterildi ? soru.gosterilenCevaplar : null,
      kalanMs: kalanSure(soru),
      sureMs: soru.sureMs
    };
  } else if (oda.aktifTest) {
    const test = oda.aktifTest;
    durum.asama = "test";
    durum.test = {
      id: test.id,
      soruSayisi: test.sorular.length,
      gonderenSayisi: test.gonderenler.size,
      kapandi: test.kapandi,
      gosterildi: test.gosterildi,
      kalanMs: kalanSure(test),
      sureMs: test.sureMs
    };
    if (test.gosterildi) {                    // Cevaplar açıklandı: öğretmenin açtığı soruyu göster
      const soru = test.sorular[test.gosterilenSira];
      durum.test.sira = test.gosterilenSira;
      durum.test.metin = soru.metin;
      durum.test.sonuclar = vt.sonuclar(soru.id);
      durum.test.dogruSecenekId = soru.dogruSecenekId;
    }
  } else {
    durum.katilimAdresi = oda.katilimAdresi;
    durum.qrResmi = oda.qrResmi;
  }
  return durum;
}

// Projeksiyonun son halini gönderir. tekSoketId verilirse sadece o bağlantıya gönderir.
function perdeyeGonder(kod, tekSoketId = null) {
  if (!odalar[kod]) return;
  if (!tekSoketId && !io.sockets.adapter.rooms.has("perde-" + kod)) return;   // Açık projeksiyon yok
  io.to(tekSoketId || "perde-" + kod).emit("perde", perdeDurumu(kod));
}

// ---------- LİDERLİK EKRANI ----------
// Liderlik tablosunu (ilk 10 kişi) gönderir. Öğretmen "Liderlik tablosunu göster"e basınca çalışır.
// Öğretmene sadece ilk 10 gider; her öğrenciye ilk 10 + kendi sırası gider.
// Kişi numaraları ve tarayıcı kimlikleri ASLA gönderilmez. tekSoketId verilirse sadece o kişiye gönderir
// (tablo açıkken odaya yeni katılan ya da sayfayı yenileyen öğrenci için).
function liderligiGonder(kod, tekSoketId = null) {
  const oda = odalar[kod];
  if (!oda) return;

  const tablo = vt.puanTablosu(oda.id);
  // Sadece ekranda gereken bilgileri al (numaralar gizli kalsın).
  const temizle = (satir) => ({ sira: satir.sira, isim: satir.isim, puan: satir.puan });
  const ilk10 = tablo.slice(0, 10);

  // Öğretmene ve projeksiyona aynı paket gider ("ben" yok).
  if (!tekSoketId) io.to(oda.ogretmenId).to("perde-" + kod).emit("liderlik", { liste: ilk10.map(temizle), ben: null });

  for (const [ogrenciSoketId, kisi] of Object.entries(oda.katilimcilar)) {
    if (tekSoketId && ogrenciSoketId !== tekSoketId) continue;
    const benimSatirim = tablo.find((satir) => satir.id === kisi.katilimciId);
    io.to(ogrenciSoketId).emit("liderlik", {
      // "ben: true" → bu satır, tabloyu alan öğrencinin kendi satırı (ekranda vurgulanır).
      liste: ilk10.map((satir) => ({ ...temizle(satir), ben: satir.id === kisi.katilimciId })),
      ben: benimSatirim ? temizle(benimSatirim) : null
    });
  }
  // Liderlik açıkken bağlanan bir projeksiyonsa sadece ona gönder.
  if (tekSoketId && !oda.katilimcilar[tekSoketId]) io.to(tekSoketId).emit("liderlik", { liste: ilk10.map(temizle), ben: null });
}

// Odada cevapları henüz gösterilmemiş bir soru ya da test var mı?
// GÜVENLİK: Liderlik tablosu bu durumda AÇILAMAZ. Yoksa puanı artan öğrencilerin
// doğru cevap verdiği, cevaplar açıklanmadan anlaşılırdı.
function acikSoruVarMi(oda) {
  return (oda.aktifSoru !== null && !oda.aktifSoru.gosterildi) || (oda.aktifTest !== null && !oda.aktifTest.gosterildi);
}

// Açık liderlik ekranını herkes için kapatır (öğretmen "Kapat" dediğinde ya da yeni soru başlarken).
function liderligiKapat(kod) {
  const oda = odalar[kod];
  if (!oda || !oda.liderlikAcik) return;
  oda.liderlikAcik = false;
  io.to(kod).to("perde-" + kod).emit("liderlik-kapandi");   // Odadaki herkese (öğretmen ve projeksiyon dahil)
}

// Öğrenciye gönderilecek soru bilgisini hazırlar.
// Doğru cevap ve kazanılan puan SADECE öğretmen "Cevapları göster"e bastıktan sonra eklenir.
function ogrenciIcinSoru(soru, katilimciId) {
  const benim = vt.verilenCevap(soru.id, katilimciId);   // { secenekId, metin, puan } ya da null
  return {
    id: soru.id,
    metin: soru.metin,
    tur: soru.tur,
    secenekler: soru.secenekler,
    puanli: soru.puanli,                              // Yarışma sorusu mu?
    verilenOy: benim ? benim.secenekId : null,        // çoktan seçmelide işaretlediği şık
    verilenMetin: benim ? benim.metin : null,         // açık uçluda yazdığı cevap
    kapandi: soru.kapandi,
    gosterildi: soru.gosterildi,
    dogruSecenekId: soru.gosterildi ? soru.dogruSecenekId : null,
    kazanilanPuan: soru.gosterildi && benim ? benim.puan : null,
    kalanMs: kalanSure(soru),                         // Geri sayım için kalan süre (süresizse null)
    sureMs: soru.sureMs                               // Toplam süre (sayaç çubuğu için; süresizse null)
  };
}

// Sorunun (ya da testin) bitmesine kaç milisaniye kaldığını hesaplar.
// Süresiz ya da kapanmış soruda null döner.
// Not: Tarayıcılara "bitiş saati" değil "kalan süre" gönderiyoruz,
// çünkü öğrencinin telefonunun saati yanlış olabilir.
function kalanSure(soru) {
  if (soru.kapandi || soru.bitis === null) return null;
  return Math.max(soru.bitis - Date.now(), 0);
}

// Oylamayı bitirir: artık cevap kabul edilmez. Doğru cevap ve puanlar AÇIKLANMAZ.
// Hem öğretmen "Oylamayı bitir"e basınca hem de süre bitince (zamanlayıcı) çalışır.
function soruyuKapat(kod) {
  const oda = odalar[kod];
  if (!oda || !oda.aktifSoru || oda.aktifSoru.kapandi) return; // Oda kapanmış ya da soru zaten kapalı

  clearTimeout(oda.aktifSoru.zamanlayici);  // Öğretmen erken bitirdiyse zamanlayıcıyı iptal et
  oda.aktifSoru.kapandi = true;             // Artık oy kabul edilmez
  console.log("Oylama bitti:", kod, "-", oda.aktifSoru.metin);
  soruyuHerkeseGonder(oda);
  io.to(oda.ogretmenId).emit("soru-kapandi");
  perdeyeGonder(kod);
}

// Sorunun son halini odadaki her öğrenciye gönderir (herkesin kendi cevabı farklı, tek tek gider).
function soruyuHerkeseGonder(oda) {
  for (const [ogrenciSoketId, kisi] of Object.entries(oda.katilimcilar)) {
    soruyuOgrenciyeGonder(oda, ogrenciSoketId, kisi.katilimciId);
  }
}

// Öğrenciyi bulunduğu odadan çıkarır: listeden siler, Socket.IO odasından ayırır,
// öğretmenin listesini günceller. Verdiği oylar silinmez.
// "Odadan Çık" düğmesi ve başka odaya katılma bu fonksiyonu kullanır.
function ogrenciyiOdadanCikar(socket) {
  const kod = socket.data.odaKodu;
  const oda = odalar[kod];
  if (oda && oda.katilimcilar[socket.id]) {
    console.log(oda.katilimcilar[socket.id].isim, "odadan çıktı:", kod);
    delete oda.katilimcilar[socket.id];
    listeyiGonder(kod);
  }
  if (kod) socket.leave(kod);
  socket.data.odaKodu = null;
}

// Aktif soruyu tek bir öğrenciye, onun durumuna göre gönderir:
// soru + (cevaplar gösterildiyse) grafik. Başkalarının açık uçlu cevapları öğrencilere GÖNDERİLMEZ.
function soruyuOgrenciyeGonder(oda, ogrenciSoketId, katilimciId) {
  const soru = ogrenciIcinSoru(oda.aktifSoru, katilimciId);
  io.to(ogrenciSoketId).emit("yeni-soru", soru);

  if (soru.gosterildi && soru.tur === "coktan") {   // Grafik sadece cevaplar gösterilince
    io.to(ogrenciSoketId).emit("sonuclar", { soruId: soru.id, sonuclar: vt.sonuclar(soru.id) });
  }
}

// Odayı kapatır: öğrencilere haber verir, zamanlayıcıları durdurur, kapanış zamanını kaydeder.
// Hem öğretmen sekmeyi kapatınca (disconnect) hem "Odayı kapat" düğmesine basınca çalışır.
function odayiKapat(kod) {
  const oda = odalar[kod];
  if (!oda) return;
  io.to(kod).to("perde-" + kod).emit("oda-kapandi");
  if (oda.aktifSoru) clearTimeout(oda.aktifSoru.zamanlayici); // Bekleyen zamanlayıcı kalmasın
  if (oda.aktifTest) clearTimeout(oda.aktifTest.zamanlayici);
  vt.oturumKapat(oda.id);          // Kapanış zamanını kaydet (IP silme süresi buradan başlar)
  // Öğrencileri Socket.IO odasından çıkar (artık bu odanın mesajlarını almasınlar).
  io.in(kod).socketsLeave(kod);
  io.in("perde-" + kod).socketsLeave("perde-" + kod);
  delete odalar[kod];
  console.log("Oda kapandı:", kod);
}

// ---------- GELEN VERİYİ GÜVENLİ HALE GETİRME ----------
// Tarayıcıdan gelen her şey değiştirilebilir (F12 konsolu). Biri bozuk veri gönderirse
// (örneğin nesne yerine null) sunucu çökmesin diye her olayın başında bu iki fonksiyonu kullanıyoruz.

// Gelen veri bir nesne değilse boş nesne {} kullan.
function guvenliNesne(veri) {
  return veri !== null && typeof veri === "object" ? veri : {};
}

// Cevap fonksiyonu gönderilmediyse hiçbir şey yapmayan boş bir fonksiyon kullan.
function guvenliCevap(cevap) {
  return typeof cevap === "function" ? cevap : () => {};
}

// Öğretmenden gelen bir soruyu kontrol eder ve temizler. Hem hızlı soru hem test bunu kullanır.
// tur: "yarisma" (puanlı), "anket" (puansız) ya da "acik" (öğrenci cevabı yazar, puansız).
// Doğru cevap burada YOKTUR: öğretmen onu oylama bitince işaretler.
// Hata varsa { hata: "..." }, yoksa { metin, tur, puanli, secenekler } döndürür.
function soruyuDogrula(bilgi, tur) {
  bilgi = guvenliNesne(bilgi);
  if (!["yarisma", "anket", "acik"].includes(tur)) return { hata: "Soru türünü seç." };
  const metin = String(bilgi.metin || "").trim();
  if (metin === "") return { hata: "Soru boş olamaz." };
  if (metin.length > 200) return { hata: "Soru en fazla 200 karakter olabilir." };
  if (tur === "acik") return { metin, tur: "acik", puanli: false, secenekler: [] };

  // Boş seçenekleri at, kalanların boşluklarını temizle.
  const hamSecenekler = Array.isArray(bilgi.secenekler) ? bilgi.secenekler : [];
  const secenekler = hamSecenekler.map((s) => String(s).trim()).filter((s) => s !== "");
  if (secenekler.length < 2) return { hata: "En az 2 seçenek yazmalısın." };
  if (secenekler.length > 6) return { hata: "En fazla 6 seçenek olabilir." };
  if (secenekler.some((s) => s.length > 100)) return { hata: "Bir seçenek en fazla 100 karakter olabilir." };

  // Aynı şık iki kez yazılırsa hangisinin doğru olduğu karışır.
  if (new Set(secenekler).size < secenekler.length) return { hata: "İki seçenek aynı olamaz." };
  return { metin, tur: "coktan", puanli: tur === "yarisma", secenekler };
}

// Açık uçlu cevabı temizler: görünmez karakterleri siler (satır sonu kalır), en fazla 500 karakter.
// Geçersizse null döner.
const ACIK_CEVAP_SINIRI = 500;
function acikCevabiTemizle(ham) {
  if (typeof ham !== "string") return null;
  const temiz = ham.normalize("NFKC").replace(/\r\n?/g, "\n").replace(/[^\P{C}\n]/gu, "").replace(/\n{3,}/g, "\n\n").trim();
  return temiz === "" || temiz.length > ACIK_CEVAP_SINIRI ? null : temiz;
}

// Gelen süreyi kontrol eder. null = süresiz.
// Geçerliyse sayıyı (ya da null'ı), geçersizse undefined döndürür.
function sureyiDogrula(sure, enFazla) {
  if (sure === null) return null;
  const sayi = Number(sure);
  if (!Number.isInteger(sayi) || sayi < 5 || sayi > enFazla) return undefined;
  return sayi;
}


// =====================================================================
// ÇOKLU SORU (TEST) YARDIMCI FONKSİYONLARI
// =====================================================================

// Öğrenciye gönderilecek test bilgisini hazırlar.
// Doğru cevaplar ve puanlar SADECE cevaplar gösterildikten sonra eklenir.
function ogrenciIcinTest(test, katilimciId) {
  const gonderdi = test.gonderenler.has(katilimciId);

  // Öğrencinin cevapları: gönderdiyse (ya da test kapandıysa) veri tabanından,
  // henüz göndermediyse sunucudaki taslaktan (sayfayı yenilerse cevapları kaybolmasın).
  let cevaplarim = {};
  const puanlar = {};
  if (gonderdi || test.kapandi) {
    for (const soru of test.sorular) {
      const benim = vt.verilenCevap(soru.id, katilimciId);
      if (benim) {
        cevaplarim[soru.id] = benim.secenekId;
        puanlar[soru.id] = benim.puan;
      }
    }
  } else if (test.taslaklar.has(katilimciId)) {
    cevaplarim = test.taslaklar.get(katilimciId).cevaplar;
  }

  return {
    id: test.id,
    sorular: test.sorular.map((soru) => ({
      id: soru.id,
      metin: soru.metin,
      secenekler: soru.secenekler,
      dogruSecenekId: test.gosterildi ? soru.dogruSecenekId : null,   // Gösterilmeden önce gizli!
      kazanilanPuan: test.gosterildi ? (puanlar[soru.id] || 0) : null
    })),
    cevaplarim,
    gonderdi,
    kapandi: test.kapandi,
    gosterildi: test.gosterildi,
    kalanMs: kalanSure(test),
    sureMs: test.sureMs
  };
}

// Testi tek bir öğrenciye, onun durumuna göre gönderir.
function testiOgrenciyeGonder(oda, ogrenciSoketId, katilimciId) {
  io.to(ogrenciSoketId).emit("yeni-test", ogrenciIcinTest(oda.aktifTest, katilimciId));
}
function testiHerkeseGonder(oda) {
  for (const [ogrenciSoketId, kisi] of Object.entries(oda.katilimcilar)) {
    testiOgrenciyeGonder(oda, ogrenciSoketId, kisi.katilimciId);
  }
}

// Öğretmene testin canlı durumunu gönderir: kaç kişi gönderdi + her sorunun oy sayıları.
function testSonuclariniGonder(kod) {
  const oda = odalar[kod];
  if (!oda || !oda.aktifTest) return;
  io.to(oda.ogretmenId).emit("test-sonuclari", {
    testId: oda.aktifTest.id,
    gonderenSayisi: oda.aktifTest.gonderenler.size,
    sorular: oda.aktifTest.sorular.map((soru) => ({ soruId: soru.id, sonuclar: vt.sonuclar(soru.id) }))
  });
  perdeyeGonder(kod);            // Projeksiyonda "kaç kişi gönderdi" sayısı (bittiyse sonuçlar)
}

// Öğrencinin gönderdiği cevapları temizler: sadece bu testin sorularına ait
// geçerli seçenekleri bırakır. Sonuç örneği: { "41": 120, "42": 125 } (soruId: secenekId)
function testCevaplariniTemizle(test, hamCevaplar) {
  hamCevaplar = guvenliNesne(hamCevaplar);
  const temiz = {};
  for (const soru of test.sorular) {
    const secenekId = hamCevaplar[soru.id];
    if (soru.secenekler.some((s) => s.id === secenekId)) temiz[soru.id] = secenekId;
  }
  return temiz;
}

// Bir öğrencinin test cevaplarını veri tabanına kaydeder. Puan burada hesaplanmaz.
// Gönderimler sırayla işlendiği için cevap numaraları gönderme sırasını da gösterir;
// "Cevapları göster"de sıra puanı buna göre verilir.
function testCevaplariniKaydet(test, katilimciId, cevaplar, zaman) {
  test.gonderenler.set(katilimciId, test.gonderenler.size + 1);   // Gönderme sırası: 1, 2, 3...
  test.taslaklar.delete(katilimciId);
  for (const soru of test.sorular) {
    if (cevaplar[soru.id] !== undefined) {
      vt.cevapEkle(soru.id, katilimciId, { secenekId: cevaplar[soru.id] }, zaman - test.baslangic);
    }
  }
}

// Testi bitirir: "Gönder"e basmayanların taslakları otomatik gönderilir. Cevaplar AÇIKLANMAZ.
// Hem "Testi bitir" düğmesi hem süre bitince çalışır.
function testiKapat(kod) {
  const oda = odalar[kod];
  if (!oda || !oda.aktifTest || oda.aktifTest.kapandi) return;
  const test = oda.aktifTest;
  clearTimeout(test.zamanlayici);

  // Taslakları son değişiklik zamanına göre sırala ve gönder (sayfayı kapatmış olsalar bile).
  const bekleyenler = [...test.taslaklar.entries()].sort((a, b) => a[1].zaman - b[1].zaman);
  for (const [katilimciId, taslak] of bekleyenler) {
    testCevaplariniKaydet(test, katilimciId, taslak.cevaplar, taslak.zaman);
  }

  test.kapandi = true;
  console.log("Test bitti:", kod, "-", test.sorular.length, "soru,", test.gonderenler.size, "gönderen");
  testiHerkeseGonder(oda);
  io.to(oda.ogretmenId).emit("test-kapandi");
  testSonuclariniGonder(kod);
}

// Yeni soru ya da test başlarken açık olanı kapatır. Cevapları gösterilmemişse önce öğretmene sorulur:
// ilk istek geri çevrilir, öğretmen onaylarsa sayfa aynı isteği "yineDe: true" ile tekrar gönderir.
function yeniSoruEngeli(oda, bilgi) {
  if (!acikSoruVarMi(oda) || bilgi.yineDe === true) return null;
  return { onayGerekli: "Önceki sorunun cevapları gösterilmedi. Devam edersen o sorudan puan verilmez. Devam edilsin mi?" };
}
function acikOlaniKapat(kod) {
  soruyuKapat(kod);                         // İkisi de zaten kapalıysa bir şey yapmaz
  testiKapat(kod);
}

// 5) Bir tarayıcı Socket.IO ile bağlandığında bu fonksiyon çalışır.
//    "socket" = o tarayıcıyla kurulan bağlantı.
io.on("connection", (socket) => {
  console.log("Bağlandı:", socket.id);

  // GÜVENLİK (G4): Hız sınırı. socket.use, bu bağlantıdan gelen HER mesajdan önce çalışır.
  // Bir saniyede 20'den fazla mesaj gelirse fazlası yok sayılır (sunucuyu mesaj yağmuruna boğmasın).
  socket.use((paket, devam) => {
    const simdi = Date.now();
    if (simdi - (socket.data.pencereBaslangici || 0) >= 1000) {   // Yeni bir saniye başladı
      socket.data.pencereBaslangici = simdi;
      socket.data.olaySayisi = 0;
    }
    socket.data.olaySayisi++;
    if (socket.data.olaySayisi > SANIYEDE_EN_FAZLA_OLAY) {
      if (!socket.data.hizUyarisiYazildi) {   // Aynı bağlantı için bir kez kaydet
        socket.data.hizUyarisiYazildi = true;
        olayKaydet(socket.data.odaKodu, "hiz-siniri", "olay: " + paket[0], ipAdresi(socket));
      }
      return;                                 // devam() çağrılmıyor → mesaj yok sayılır
    }
    devam();
  });

  // GÜVENLİK (N1): Bütün mesajlar "dinle" ile dinlenir. Biri özel hazırlanmış bir veriyle hataya yol açarsa
  // (örneğin yazıya çevrilemeyen bir nesne) sadece o mesaj reddedilir; sunucu kapanmaz.
  const dinle = (olay, is) => socket.on(olay, async (...veriler) => {
    try {
      await is(...veriler);
    } catch (hata) {
      console.error("Mesaj hatası:", olay, hata.message);
      guvenliCevap(veriler.at(-1))({ hata: "İstek işlenemedi." });
    }
  });

  // ---------- ÖĞRETMEN: ODA AÇ ----------
  // "cevap" bir geri dönüş fonksiyonudur: sonucu, isteği gönderen tarayıcıya iletir.
  // "async": içinde "await" ile bir işin bitmesini bekleyebileceğimiz fonksiyon.
  dinle("oda-ac", async (cevap) => {
    cevap = guvenliCevap(cevap);
    // GÜVENLİK: Sadece şifreyle giriş yapmış öğretmen oda açabilir. (Diğer öğretmen işlemleri
    // zaten odayı açmış olmayı gerektiriyor.) Çerez, bağlantı kurulurken bir kez gönderilir.
    const girisAnahtari = giris.anahtariOku(socket.handshake.headers.cookie);
    if (!giris.girisGecerliMi(girisAnahtari)) return cevap({ hata: "Önce öğretmen girişi yapmalısın." });
    // Bu bağlantı zaten bir odadaysa (öğretmen ya da öğrenci) ikinci oda açılmasın.
    // Yoksa eski oda sahipsiz kalır ve hiç kapanmaz.
    if (socket.data.odaKodu && odalar[socket.data.odaKodu]) return cevap({ hata: "Zaten bir odadasın." });

    // GÜVENLİK (G2): Bir cihaz aynı anda en fazla 3 oda açabilir (bütün kodları doldurmasın).
    const ip = ipAdresi(socket);
    const buIpninOdalari = Object.values(odalar).filter((o) => o.ogretmenIp === ip).length;
    if (buIpninOdalari >= IP_BASINA_EN_FAZLA_ODA) {
      olayKaydet(null, "oda-siniri", buIpninOdalari + " açık oda", ip);
      return cevap({ hata: "Bu cihazdan çok fazla oda açık. Eski odaları kapatıp tekrar dene." });
    }
    const kod = yeniKodUret();
    if (kod === null) return cevap({ hata: "Şu an yeni oda açılamıyor. Biraz sonra tekrar dene." });

    const id = vt.oturumAc(kod);    // Veri tabanına kaydet
    odalar[kod] = {
      id, ogretmenId: socket.id, ogretmenIp: ip, katilimcilar: {}, aktifSoru: null, aktifTest: null,
      liderlikAcik: false,           // Liderlik ekranı şu an herkese açık mı?
      // GÜVENLİK (G1): Bu odaya hangi IP adresinden kimin (tarayıcı kimliği) katıldığı.
      // Her IP adresinden sadece BİR kişi katılabilir → tek kişi kimlik uydurup çok oy veremez.
      ipKimlikleri: new Map(),       // ip → tarayiciId
      // GÜVENLİK: Projeksiyon sayfası bu gizli anahtarla bağlanır (sadece öğretmene verilir).
      // Oda kodunu bilen bir öğrenci bununla projeksiyonu açamaz.
      perdeAnahtari: crypto.randomBytes(16).toString("hex")
    };

    socket.data.girisAnahtari = girisAnahtari;
    socket.data.rol = "ogretmen";     // Bu bağlantının kim olduğunu not ediyoruz
    socket.data.odaKodu = kod;
    socket.join(kod);                 // Socket.IO odasına gir

    // Telefonların açacağı katılım adresi. "?kod=4821" sayesinde sayfa oda koduyla açılır.
    // (Adresi her oda açılışında yeniden buluyoruz, çünkü bilgisayar başka Wi-Fi'a geçmiş olabilir.)
    const katilimAdresi = "http://" + yerelAdresBul() + ":" + PORT + "/ogrenci.html?kod=" + kod;

    // QR kod resmini üret. toDataURL resmi yazı olarak verir ("data:image/png;base64,...");
    // bu yazı doğrudan <img src="..."> içine konabilir, ayrı bir resim dosyası gerekmez.
    const qrResmi = await QRCode.toDataURL(katilimAdresi, { width: 400, margin: 1 });

    // QR hazırlanırken öğretmen sayfayı kapattıysa oda artık yoktur.
    if (!odalar[kod]) return;
    odalar[kod].katilimAdresi = katilimAdresi;   // Projeksiyon da göstersin
    odalar[kod].qrResmi = qrResmi;

    console.log("Oda açıldı:", kod, "- katılım adresi:", katilimAdresi);
    cevap({ kod, katilimAdresi, qrResmi, perdeAnahtari: odalar[kod].perdeAnahtari }); // Kodu, adresi ve QR resmini öğretmenin ekranına gönder
  });

  // ---------- PROJEKSİYON: BAĞLAN ----------
  // projeksiyon.html, adresindeki gizli anahtarı gönderir. Bu bağlantı sadece izler; soru soramaz, oy veremez.
  dinle("perde-baglan", (anahtar, cevap) => {
    cevap = guvenliCevap(cevap);
    if (socket.data.odaKodu) return cevap({ hata: "Bu bağlantı zaten bir odada." });
    const kod = Object.keys(odalar).find((k) => typeof anahtar === "string" && odalar[k].perdeAnahtari === anahtar);
    if (!kod) return cevap({ hata: "Oda bulunamadı ya da kapandı. Projeksiyonu öğretmen panelinden yeniden aç." });
    socket.join("perde-" + kod);
    cevap({ basarili: true });
    perdeyeGonder(kod, socket.id);
    if (odalar[kod].liderlikAcik) liderligiGonder(kod, socket.id);   // Liderlik açıkken bağlandıysa o da görünsün
  });

  // ---------- ÖĞRENCİ: ODAYA KATIL ----------
  dinle("odaya-katil", (bilgi, cevap) => {
    bilgi = guvenliNesne(bilgi);
    cevap = guvenliCevap(cevap);
    // Öğretmen bağlantısı öğrenci olarak katılamaz (kendi odası sahipsiz kalırdı).
    if (socket.data.rol === "ogretmen") return cevap({ hata: "Öğretmen bağlantısıyla öğrenci olarak katılamazsın." });
    // Öğrenci zaten başka bir odadaysa önce oradan çıkar (eski odada hayalet kayıt kalmasın).
    ogrenciyiOdadanCikar(socket);
    // Gelen veriyi temizle: kodun boşluklarını sil, ismi isimTemizle ile temizle (G8).
    const kod = String(bilgi.kod || "").trim();
    const isim = isimTemizle(bilgi.isim);
    const tarayiciId = String(bilgi.tarayiciId || "");
    // Bağlanan cihazın IP adresi. Sadece veri tabanına yazılır, hiçbir ekranda gösterilmez.
    const ip = ipAdresi(socket);

    // GÜVENLİK (G3): Bu IP çok fazla yanlış kod denediyse bir süre beklesin.
    if (yanlisKodEngelliMi(ip)) return cevap({ hata: "Çok fazla yanlış kod denendi. 1 dakika sonra tekrar dene." });

    // Kontroller: hata varsa uyarı mesajıyla geri dön.
    if (bilgi.kvkkOnay !== true) return cevap({ hata: "Katılmak için aydınlatma metnini onaylamalısın." });
    if (isim === "") return cevap({ hata: "Lütfen adını ve soyadını yaz." });
    if (isim.length > 50) return cevap({ hata: "Ad soyad en fazla 50 karakter olabilir." });
    if (!ISIM_KURALI.test(isim)) return cevap({ hata: "Ad sadece harf, rakam, boşluk ve . - ' içerebilir." });
    if (!isim.includes(" ")) return cevap({ hata: "Adını ve soyadını birlikte yaz. Örnek: Ayşe Yılmaz" });
    if (!/^\d{4}$/.test(kod)) return cevap({ hata: "Oda kodu 4 rakamdan oluşmalı." });
    if (tarayiciId.length < 8 || tarayiciId.length > 64) return cevap({ hata: "Sayfayı yenileyip tekrar dene." });

    const oda = odalar[kod];
    if (!oda) {
      yanlisKodEkle(ip, kod);        // G3: Yanlış denemeyi say
      return cevap({ hata: "Böyle bir oda yok. Kodu kontrol et." });
    }

    // GÜVENLİK (G1): Bu IP adresinden odaya daha önce BAŞKA bir kimlik katıldıysa reddet.
    // (Aynı kişinin sayfayı yenileyip geri dönmesi serbest: tarayıcı kimliği aynıdır.)
    const buIpninKimligi = oda.ipKimlikleri.get(ip);
    if (buIpninKimligi && buIpninKimligi !== tarayiciId) {
      olayKaydet(kod, "ip-siniri", "ad: " + isim, ip);
      return cevap({ hata: "Bu cihazdan bu odaya zaten başka biri katıldı. Her cihazdan bir kişi katılabilir." });
    }
    // GÜVENLİK (G4): Oda dolu mu?
    if (Object.keys(oda.katilimcilar).length >= ODA_BASINA_EN_FAZLA_KISI) {
      return cevap({ hata: "Oda dolu (en fazla " + ODA_BASINA_EN_FAZLA_KISI + " kişi)." });
    }

    // Aynı tarayıcı bu odada zaten kayıtlıysa (örneğin sayfayı yeniledi ya da ikinci sekme açtı)
    // bu "aynı öğrencinin geri dönmesi" demektir: eski kaydını sil, yeni bağlantı onun yerini alsın.
    for (const [eskiSoketId, kisi] of Object.entries(oda.katilimcilar)) {
      if (kisi.tarayiciId === tarayiciId && eskiSoketId !== socket.id) {
        delete oda.katilimcilar[eskiSoketId];
        const eskiSoket = io.sockets.sockets.get(eskiSoketId);
        if (eskiSoket) {
          // Eski sekme hâlâ açıksa ona haber ver ve odadan çıkar.
          eskiSoket.emit("baska-sekmede-acildi");
          eskiSoket.leave(kod);
          eskiSoket.data.odaKodu = null;
        }
      }
    }

    // Aynı odada aynı ad varsa izin verme (geçmişte iki kişinin cevapları karışmasın).
    if (vt.isimKullaniliyorMu(oda.id, isim, tarayiciId)) {
      return cevap({ hata: "Bu ad kullanılıyor, ayırt edici bir şey ekleyin. Örnek: " + isim.slice(0, 40) + " 2" });
    }

    // Her şey yolunda: öğrenciyi hafızaya ve veri tabanına ekle.
    oda.ipKimlikleri.set(ip, tarayiciId);   // G1: Bu IP artık bu kişiye ait
    // Cihaz bilgisi ("Android / Chrome" gibi) IP ile birlikte sadece veri tabanına yazılır.
    // Dönen numara, cevaplarını bu kişiye bağlar. Bağlantısı kopup dönen öğrenci aynı numarayı alır.
    const katilimciId = vt.katilimciEkle(oda.id, isim, tarayiciId, ip, cihazBilgisi(socket.handshake.headers["user-agent"]));
    oda.katilimcilar[socket.id] = { isim, tarayiciId, katilimciId };
    socket.data.rol = "ogrenci";
    socket.data.odaKodu = kod;
    socket.data.katilimciId = katilimciId;
    socket.join(kod);

    console.log(isim, "odaya katıldı:", kod);
    cevap({ basarili: true, kod, isim });
    listeyiGonder(kod);             // Öğretmenin listesini güncelle

    // Odada şu an bir soru ya da test varsa, sonradan katılan (ya da sayfayı yenileyen) öğrenci de görsün.
    if (oda.aktifSoru) soruyuOgrenciyeGonder(oda, socket.id, katilimciId);
    if (oda.aktifTest) testiOgrenciyeGonder(oda, socket.id, katilimciId);

    // Liderlik ekranı şu an açıksa, yeni katılan (ya da sayfayı yenileyen) öğrenci de görsün.
    if (oda.liderlikAcik) liderligiGonder(kod, socket.id);
  });

  // ---------- ÖĞRETMEN: SORU GÖNDER ----------
  dinle("soru-gonder", (bilgi, cevap) => {
    bilgi = guvenliNesne(bilgi);
    cevap = guvenliCevap(cevap);
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];

    // Güvenlik: sadece o odanın öğretmeni soru gönderebilir.
    if (!oda || oda.ogretmenId !== socket.id) return cevap({ hata: "Önce oda açmalısın." });

    // Soruyu kontrol et. bilgi.tur: "yarisma", "anket" ya da "acik".
    const soru = soruyuDogrula(bilgi, bilgi.tur);
    if (soru.hata) return cevap({ hata: soru.hata });
    // sure: sorunun süresi (saniye). null = süresiz.
    const sure = sureyiDogrula(bilgi.sure, 300);
    if (sure === undefined) return cevap({ hata: "Süre 5 ile 300 saniye arasında bir tam sayı olmalı." });
    const engel = yeniSoruEngeli(oda, bilgi);
    if (engel) return cevap(engel);

    // Önceki soru ya da test hâlâ açıksa önce onu kapat.
    acikOlaniKapat(kod);
    oda.aktifTest = null;
    liderligiKapat(kod);            // Liderlik ekranı açıksa yeni soru gelmeden kapansın

    // Veri tabanına kaydet ve odanın aktif sorusu yap.
    oda.aktifSoru = vt.soruEkle(oda.id, soru, sure);
    Object.assign(oda.aktifSoru, {
      kapandi: false, gosterildi: false, dogruSecenekId: null, gosterilenCevaplar: [], baslangic: Date.now()
    });

    // Süreli soruysa: bitiş anını not et ve süre bitince soruyu otomatik kapatacak zamanlayıcıyı kur.
    // Date.now() = şu anki zaman (milisaniye). setTimeout = "şu kadar milisaniye sonra şunu yap".
    oda.aktifSoru.sureMs = sure === null ? null : sure * 1000;  // Toplam süre (sayaç çubuğu için)
    if (sure !== null) {
      oda.aktifSoru.bitis = Date.now() + sure * 1000;
      oda.aktifSoru.zamanlayici = setTimeout(() => soruyuKapat(kod), sure * 1000);
    } else {
      oda.aktifSoru.bitis = null;
    }
    console.log("Soru gönderildi:", kod, "-", soru.metin, "(" + bilgi.tur + ")",
      sure === null ? "süresiz" : sure + " sn");

    soruyuHerkeseGonder(oda);

    cevap({
      basarili: true,
      soruId: oda.aktifSoru.id,
      kalanMs: kalanSure(oda.aktifSoru),
      sureMs: oda.aktifSoru.sureMs
    });
    sonuclariGonder(kod);           // Öğretmen ekranında sayılar 0'dan başlasın
  });

  // ---------- ÖĞRETMEN: OYLAMAYI BİTİR ----------
  // (Süreli sorularda süre bitince aynı işi zamanlayıcı yapar.) Cevap açıklanmaz.
  dinle("oylamayi-bitir", (cevap) => {
    cevap = guvenliCevap(cevap);
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];
    // Güvenlik: sadece o odanın öğretmeni yapabilir.
    if (!oda || oda.ogretmenId !== socket.id) return cevap({ hata: "Önce oda açmalısın." });
    if (!oda.aktifSoru) return cevap({ hata: "Aktif bir soru yok." });
    soruyuKapat(kod);
    cevap({ basarili: true });
  });

  // ---------- ÖĞRETMEN: CEVAPLARI GÖSTER ----------
  // bilgi = { dogruSecenekId } (yarışma), {} (anket) ya da { secilenler: [cevap numaraları] } (açık uçlu)
  // Doğru cevap ve puanlar öğrencilere ve projeksiyona İLK KEZ burada gider.
  dinle("cevaplari-goster", (bilgi, cevap) => {
    bilgi = guvenliNesne(bilgi);
    cevap = guvenliCevap(cevap);
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];
    if (!oda || oda.ogretmenId !== socket.id) return cevap({ hata: "Önce oda açmalısın." });
    const soru = oda.aktifSoru;
    if (!soru) return cevap({ hata: "Aktif bir soru yok." });
    if (soru.gosterildi) return cevap({ hata: "Bu sorunun cevapları zaten gösterildi." });

    if (soru.puanli) {
      if (!soru.kapandi) return cevap({ hata: "Önce oylamayı bitir." });
      if (!soru.secenekler.some((s) => s.id === bilgi.dogruSecenekId)) return cevap({ hata: "Önce doğru şıkkı işaretle." });
      soru.dogruSecenekId = bilgi.dogruSecenekId;
    } else {
      soruyuKapat(kod);                      // Ankette tek düğme: oylamayı bitirir ve sonucu gösterir
    }
    if (soru.tur === "acik") {
      const secilenler = Array.isArray(bilgi.secilenler) ? bilgi.secilenler : [];
      if (secilenler.length > 5) return cevap({ hata: "Projeksiyonda en fazla 5 cevap gösterilebilir." });
      // Sadece metin alınır; yazanın adı projeksiyona GİTMEZ.
      soru.gosterilenCevaplar = vt.acikCevaplar(soru.id).filter((c) => secilenler.includes(c.id)).map((c) => c.metin);
    }

    vt.cevaplariAcikla(soru.id, soru.dogruSecenekId);   // Doğru şıkkı kaydet, puanları hesapla
    soru.gosterildi = true;
    console.log("Cevaplar gösterildi:", kod, "-", soru.metin);
    soruyuHerkeseGonder(oda);
    io.to(oda.ogretmenId).emit("cevaplar-gosterildi", { dogruSecenekId: soru.dogruSecenekId });
    perdeyeGonder(kod);
    cevap({ basarili: true });
  });

  // ---------- ÖĞRETMEN: TEST BAŞLAT (çoklu soru) ----------
  // bilgi = { sorular: [ { metin, secenekler }, ... ], sure }. Testin bütün soruları çoktan seçmeli ve puanlıdır.
  dinle("test-baslat", (bilgi, cevap) => {
    bilgi = guvenliNesne(bilgi);
    cevap = guvenliCevap(cevap);
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];
    if (!oda || oda.ogretmenId !== socket.id) return cevap({ hata: "Önce oda açmalısın." });

    const hamSorular = Array.isArray(bilgi.sorular) ? bilgi.sorular : [];
    if (hamSorular.length < 1) return cevap({ hata: "En az 1 soru yazmalısın." });
    if (hamSorular.length > 30) return cevap({ hata: "Bir testte en fazla 30 soru olabilir." });

    // Her soruyu kontrol et.
    const sorular = [];
    for (let i = 0; i < hamSorular.length; i++) {
      const soru = soruyuDogrula(hamSorular[i], "yarisma");
      if (soru.hata) return cevap({ hata: (i + 1) + ". soru: " + soru.hata });
      sorular.push(soru);
    }
    // Testin toplam süresi: 5 saniye ile 30 dakika arası ya da süresiz.
    const sure = sureyiDogrula(bilgi.sure, 1800);
    if (sure === undefined) return cevap({ hata: "Süre 5 ile 1800 saniye (30 dk) arasında bir tam sayı olmalı." });

    const engel = yeniSoruEngeli(oda, bilgi);
    if (engel) return cevap(engel);

    // Açık hızlı soru ya da test varsa önce kapat.
    acikOlaniKapat(kod);
    oda.aktifSoru = null;
    liderligiKapat(kod);            // Liderlik ekranı açıksa test gelmeden kapansın

    // Veri tabanına kaydet: önce test, sonra her soru bu testin numarasıyla.
    const testId = vt.testEkle(oda.id, sure);
    oda.aktifTest = {
      id: testId,
      sorular: sorular.map((s) => ({ ...vt.soruEkle(oda.id, s, null, testId), dogruSecenekId: null })),
      kapandi: false,
      gosterildi: false,
      baslangic: Date.now(),
      sureMs: sure === null ? null : sure * 1000,
      bitis: sure === null ? null : Date.now() + sure * 1000,
      gonderenler: new Map(),   // Map = anahtar → değer listesi (burada katilimciId → gönderme sırası)
      taslaklar: new Map(),     // katilimciId → { cevaplar, zaman }
      gosterilenSira: 0         // Cevaplar gösterilince projeksiyondaki soru (0 = 1. soru)
    };
    if (sure !== null) oda.aktifTest.zamanlayici = setTimeout(() => testiKapat(kod), sure * 1000);
    console.log("Test başladı:", kod, "-", sorular.length, "soru,", sure === null ? "süresiz" : sure + " sn");

    testiHerkeseGonder(oda);

    // Öğretmene soruları (numaralarıyla) ve süreyi geri gönder.
    cevap({
      basarili: true,
      testId,
      sorular: oda.aktifTest.sorular,
      kalanMs: kalanSure(oda.aktifTest),
      sureMs: oda.aktifTest.sureMs
    });
    testSonuclariniGonder(kod);
  });

  // ---------- ÖĞRENCİ: TEST TASLAĞI ----------
  // Öğrenci her cevap işaretlediğinde (henüz "Gönder"e basmadan) seçimleri sunucuya yazılır.
  // Böylece sayfa yenilenirse cevaplar kaybolmaz; süre biterse taslak otomatik gönderilir.
  dinle("test-taslak", (bilgi) => {
    bilgi = guvenliNesne(bilgi);
    const oda = odalar[socket.data.odaKodu];
    if (!oda || !oda.katilimcilar[socket.id] || !oda.aktifTest) return;
    const test = oda.aktifTest;
    const katilimciId = socket.data.katilimciId;
    if (test.id !== bilgi.testId || test.kapandi || test.gonderenler.has(katilimciId)) return;
    if (test.bitis !== null && Date.now() > test.bitis) return;
    test.taslaklar.set(katilimciId, { cevaplar: testCevaplariniTemizle(test, bilgi.cevaplar), zaman: Date.now() });
  });

  // ---------- ÖĞRENCİ: TESTİ GÖNDER ----------
  dinle("testi-gonder", (bilgi, cevap) => {
    bilgi = guvenliNesne(bilgi);
    cevap = guvenliCevap(cevap);
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];
    if (!oda || !oda.katilimcilar[socket.id]) return cevap({ hata: "Odada değilsin." });
    const test = oda.aktifTest;
    const katilimciId = socket.data.katilimciId;
    if (!test || test.id !== bilgi.testId) return cevap({ hata: "Bu test artık aktif değil." });
    if (test.kapandi) return cevap({ hata: "Test bitti." });
    if (test.bitis !== null && Date.now() > test.bitis) return cevap({ hata: "Süre doldu." });
    if (test.gonderenler.has(katilimciId)) return cevap({ hata: "Bu testi zaten gönderdin." });

    const cevaplar = testCevaplariniTemizle(test, bilgi.cevaplar);
    testCevaplariniKaydet(test, katilimciId, cevaplar, Date.now());
    console.log(oda.katilimcilar[socket.id].isim, "testi gönderdi:", kod, "-",
      Object.keys(cevaplar).length + "/" + test.sorular.length, "cevap, sıra", test.gonderenler.get(katilimciId));

    // Öğrenciye puanını şimdi söylemiyoruz; cevaplar gösterilince görecek.
    cevap({ basarili: true });
    testSonuclariniGonder(kod);
  });

  // ---------- ÖĞRETMEN: TESTİ BİTİR ----------
  // (Süreli testte süre bitince aynı işi zamanlayıcı yapar.) Cevaplar açıklanmaz.
  dinle("testi-bitir", (cevap) => {
    cevap = guvenliCevap(cevap);
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];
    if (!oda || oda.ogretmenId !== socket.id) return cevap({ hata: "Önce oda açmalısın." });
    if (!oda.aktifTest) return cevap({ hata: "Aktif bir test yok." });
    testiKapat(kod);
    cevap({ basarili: true });
  });

  // ---------- ÖĞRETMEN: TESTİN CEVAPLARINI GÖSTER ----------
  // bilgi = { dogrular: { soruId: secenekId } }: öğretmenin test bitince işaretlediği doğru şıklar.
  dinle("test-cevaplarini-goster", (bilgi, cevap) => {
    cevap = guvenliCevap(cevap);
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];
    if (!oda || oda.ogretmenId !== socket.id) return cevap({ hata: "Önce oda açmalısın." });
    const test = oda.aktifTest;
    if (!test) return cevap({ hata: "Aktif bir test yok." });
    if (!test.kapandi) return cevap({ hata: "Önce testi bitir." });
    if (test.gosterildi) return cevap({ hata: "Bu testin cevapları zaten gösterildi." });

    // Her sorunun doğru şıkkı işaretli olmalı (geçersiz şıklar temizlenir, eksik sayılır).
    const dogrular = testCevaplariniTemizle(test, guvenliNesne(bilgi).dogrular);
    const eksikler = test.sorular.map((s, i) => (dogrular[s.id] === undefined ? i + 1 : 0)).filter((no) => no > 0);
    if (eksikler.length > 0) return cevap({ hata: "Doğru şıkkı işaretlenmeyen sorular: " + eksikler.join(", ") });

    for (const soru of test.sorular) {
      soru.dogruSecenekId = dogrular[soru.id];
      vt.cevaplariAcikla(soru.id, soru.dogruSecenekId);
    }
    test.gosterildi = true;
    console.log("Testin cevapları gösterildi:", kod);
    testiHerkeseGonder(oda);
    io.to(oda.ogretmenId).emit("test-cevaplari-gosterildi", { dogrular });
    testSonuclariniGonder(kod);
    cevap({ basarili: true });
  });

  // ---------- ÖĞRETMEN: TESTTE SORULAR ARASINDA GEZ ----------
  // Cevaplar gösterilince öğretmen soruları tek tek açıklar; projeksiyon da aynı soruyu gösterir.
  dinle("test-sorusu-goster", (sira) => {
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];
    if (!oda || oda.ogretmenId !== socket.id || !oda.aktifTest || !oda.aktifTest.gosterildi) return;
    if (!Number.isInteger(sira) || sira < 0 || sira >= oda.aktifTest.sorular.length) return;
    oda.aktifTest.gosterilenSira = sira;
    perdeyeGonder(kod);
  });

  // ---------- ÖĞRENCİ: OY VER ----------
  dinle("oy-ver", (bilgi, cevap) => {
    bilgi = guvenliNesne(bilgi);
    cevap = guvenliCevap(cevap);
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];

    // Kontroller: öğrenci gerçekten odada mı, soru hâlâ aktif mi, seçenek bu soruya mı ait?
    if (!oda || !oda.katilimcilar[socket.id]) return cevap({ hata: "Odada değilsin." });
    const soru = oda.aktifSoru;
    if (!soru || soru.id !== bilgi.soruId) return cevap({ hata: "Bu soru artık aktif değil." });
    if (soru.kapandi) return cevap({ hata: "Oylama bitti." });
    // Süre dolduysa (zamanlayıcı henüz çalışmamış olsa bile) oyu kabul etme.
    if (soru.bitis !== null && Date.now() > soru.bitis) return cevap({ hata: "Süre doldu." });

    // Cevabın kendisi: çoktan seçmelide şık numarası, açık uçluda yazılan metin.
    const yeniCevap = {};
    if (soru.tur === "acik") {
      yeniCevap.metin = acikCevabiTemizle(bilgi.metin);
      if (yeniCevap.metin === null) return cevap({ hata: "Cevap boş olamaz ve en fazla " + ACIK_CEVAP_SINIRI + " karakter olabilir." });
    } else {
      if (!soru.secenekler.some((s) => s.id === bilgi.secenekId)) return cevap({ hata: "Geçersiz seçenek." });
      yeniCevap.secenekId = bilgi.secenekId;
    }

    // İlk cevap: veri tabanına yazmayı dene. UNIQUE kuralı ikinci cevabı eklemez.
    const katilimciId = socket.data.katilimciId;
    const sureMs = Date.now() - soru.baslangic;
    if (!vt.cevapEkle(soru.id, katilimciId, yeniCevap, sureMs)) {
      // Daha önce cevaplamış. Puansız soruda değiştirebilir; puanlıda değiştiremez (sıra puanı ilk cevaba göre).
      if (soru.puanli) return cevap({ hata: "Bu soruya zaten cevap verdin." });
      vt.cevapDegistir(soru.id, katilimciId, yeniCevap, sureMs);
    }
    console.log(oda.katilimcilar[socket.id].isim, "cevap verdi:", kod);
    cevap({ basarili: true, metin: yeniCevap.metin });
    sonuclariGonder(kod);           // Öğretmenin ekranını güncelle
  });

  // ---------- ÖĞRETMEN: LİDERLİK TABLOSUNU GÖSTER ----------
  // Öğretmen cevapları gösterdikten (ve isterse soruları tek tek açıkladıktan) sonra kendisi basar.
  // Herkesin ekranı liderlik ekranına geçer.
  dinle("liderlik-goster", (cevap) => {
    cevap = guvenliCevap(cevap);
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];
    // GÜVENLİK: Sadece o odanın öğretmeni açabilir.
    if (!oda || oda.ogretmenId !== socket.id) return cevap({ hata: "Önce oda açmalısın." });
    // GÜVENLİK: Cevaplanmakta olan soru/test varken açılamaz (erken cevap sızıntısı olmasın).
    if (acikSoruVarMi(oda)) return cevap({ hata: "Önce cevapları göster, sonra liderlik tablosunu aç." });

    oda.liderlikAcik = true;
    liderligiGonder(kod);
    console.log("Liderlik tablosu açıldı:", kod);
    cevap({ basarili: true });
  });

  // ---------- ÖĞRETMEN: LİDERLİK TABLOSUNU KAPAT ----------
  dinle("liderlik-kapat", (cevap) => {
    cevap = guvenliCevap(cevap);
    const oda = odalar[socket.data.odaKodu];
    if (!oda || oda.ogretmenId !== socket.id) return cevap({ hata: "Önce oda açmalısın." });
    liderligiKapat(socket.data.odaKodu);
    cevap({ basarili: true });
  });

  // ---------- ÖĞRENCİ: ODADAN ÇIK ----------
  dinle("odadan-cik", (cevap) => {
    cevap = guvenliCevap(cevap);
    // Sadece öğrenciler çıkabilir (öğretmen çıkarsa oda sahipsiz kalırdı; öğretmen sayfayı kapatınca oda kapanır).
    if (socket.data.rol !== "ogrenci") return cevap({ hata: "Sadece öğrenciler odadan çıkabilir." });
    ogrenciyiOdadanCikar(socket);
    cevap({ basarili: true });
  });

  // ---------- ÖĞRETMEN: ODAYI KAPAT ----------
  // Öğretmen sayfadan çıkmadan odayı kapatabilsin (Parça 8.8).
  dinle("oda-kapat", (cevap) => {
    cevap = guvenliCevap(cevap);
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];
    // GÜVENLİK: Sadece o odanın öğretmeni kapatabilir.
    if (!oda || oda.ogretmenId !== socket.id) return cevap({ hata: "Kapatılacak bir odan yok." });
    odayiKapat(kod);
    // Bu bağlantı artık hiçbir odada değil: öğretmen aynı sayfadan yeni oda açabilir.
    socket.data.odaKodu = null;
    socket.data.rol = null;
    cevap({ basarili: true });
  });

  // ---------- ÖĞRETMEN: ÖĞRENCİYİ AT ----------
  dinle("ogrenci-at", (ogrenciId) => {
    if (typeof ogrenciId !== "string") return;  // Bozuk veri: yok say
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];

    // Güvenlik: sadece o odanın öğretmeni atabilir.
    if (!oda || oda.ogretmenId !== socket.id) return;
    if (!oda.katilimcilar[ogrenciId]) return;

    // Atılan öğrencinin bağlantısını bul (IP'sini kaydetmek ve haber vermek için).
    const ogrenciSoketi = io.sockets.sockets.get(ogrenciId);
    // GÜVENLİK (G13): Kimin, hangi IP'den çıkarıldığını kaydet (sorun olursa sonradan bakılabilsin).
    olayKaydet(kod, "ogrenci-cikarildi", "ad: " + oda.katilimcilar[ogrenciId].isim,
      ogrenciSoketi ? ipAdresi(ogrenciSoketi) : "?");
    delete oda.katilimcilar[ogrenciId];       // Listeden sil

    if (ogrenciSoketi) {
      ogrenciSoketi.emit("atildin");
      ogrenciSoketi.leave(kod);
      ogrenciSoketi.data.odaKodu = null;
    }
    listeyiGonder(kod);
  });

  // ---------- BAĞLANTI KOPUNCA ----------
  dinle("disconnect", () => {
    console.log("Ayrıldı:", socket.id);
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];
    if (!oda) return;

    if (socket.data.rol === "ogretmen") {
      // Öğretmen çıkarsa (sekmeyi kapatırsa) oda kapanır.
      odayiKapat(kod);
    } else {
      // Öğrenci çıkarsa listeden silinir.
      delete oda.katilimcilar[socket.id];
      listeyiGonder(kod);
    }
  });
});

// 6) Sunucuyu başlat ve belirlediğimiz portu dinlemeye başla.
server.listen(PORT, () => {
  console.log("Sunucu çalışıyor: http://localhost:" + PORT);
  console.log("Öğretmen sayfası: http://localhost:" + PORT + "/ogretmen.html");
  console.log("Telefondan (aynı Wi-Fi): http://" + yerelAdresBul() + ":" + PORT);
});
