// giris.js - Öğretmen şifresi ve girişi (Parça 11).
// Şifrenin KENDİSİ hiçbir yere yazılmaz. "Özet"i saklanır: şifreden hesaplanan ama şifreye geri
// çevrilemeyen bir değer. Dosya "veri" klasöründedir; bu klasör GitHub'a gitmez.

const crypto = require("crypto");             // Node'un kendi modülü: özet ve rastgele değer
const fs = require("fs");
const { promisify } = require("util");
const ozetHesapla = promisify(crypto.scrypt); // scrypt: bilerek yavaş özet; şifre denemeyi zorlaştırır

const DOSYA = "veri/ogretmen-sifre.json";
const GIRIS_SURESI_MS = 12 * 60 * 60 * 1000;  // Giriş 12 saat geçerli
const DENEME_SINIRI = 5;                      // 5 yanlış denemeden sonra...
const BEKLEME_MS = 5 * 60 * 1000;             // ...5 dakika bekleme

function sifreVarMi() {
  return fs.existsSync(DOSYA);
}

// Şifreyi ilk kez belirler. "wx": dosya zaten varsa üstüne yazma, hata ver.
async function sifreBelirle(sifre) {
  const tuz = crypto.randomBytes(16);         // Tuz: aynı şifre bile her kurulumda farklı özet versin
  const ozet = await ozetHesapla(sifre, tuz, 64);
  fs.writeFileSync(DOSYA, JSON.stringify({ tuz: tuz.toString("hex"), ozet: ozet.toString("hex") }), { flag: "wx" });
}

async function sifreDogruMu(sifre) {
  const kayit = JSON.parse(fs.readFileSync(DOSYA, "utf8"));
  const beklenen = Buffer.from(kayit.ozet, "hex");
  const gelen = await ozetHesapla(sifre, Buffer.from(kayit.tuz, "hex"), 64);
  // timingSafeEqual: karşılaştırma süresinden ipucu çıkmasın diye her zaman aynı sürede bakar.
  return crypto.timingSafeEqual(beklenen, gelen);
}

// ---------- GİRİŞ ANAHTARLARI ----------
// Doğru şifreyi giren tarayıcıya rastgele bir anahtar verilir, tarayıcı bunu çerezde (cookie) taşır.
// Sunucu kapanınca hepsi geçersiz olur.
const girisler = new Map();                   // anahtar → bitiş zamanı

function girisAc() {
  const anahtar = crypto.randomBytes(32).toString("hex");
  girisler.set(anahtar, Date.now() + GIRIS_SURESI_MS);
  return anahtar;
}
function girisGecerliMi(anahtar) {
  const bitis = girisler.get(anahtar);
  if (!bitis) return false;
  if (Date.now() > bitis) { girisler.delete(anahtar); return false; }
  return true;
}
function girisKapat(anahtar) {
  girisler.delete(anahtar);
}

// "a=1; ogretmen=abc" gibi çerez yazısından öğretmen anahtarını bulur.
function anahtariOku(cerezYazisi) {
  const bulunan = /(?:^|;\s*)ogretmen=([0-9a-f]{64})(?:;|$)/.exec(cerezYazisi || "");
  return bulunan ? bulunan[1] : null;
}

// ---------- YANLIŞ DENEME SINIRI ----------
const denemeler = new Map();                  // ip → { sayi, baslangic }

// Denemeyi ŞİFREYE BAKMADAN ÖNCE sayar (aynı anda yüzlerce deneme gönderilip sınır aşılmasın).
// Kalan bekleme süresini saniye olarak döndürür; 0 = deneyebilir.
function denemeSay(ip) {
  let kayit = denemeler.get(ip);
  if (!kayit || Date.now() - kayit.baslangic > BEKLEME_MS) kayit = { sayi: 0, baslangic: Date.now() };
  denemeler.set(ip, kayit);
  if (kayit.sayi >= DENEME_SINIRI) return Math.ceil((kayit.baslangic + BEKLEME_MS - Date.now()) / 1000);
  kayit.sayi++;
  if (kayit.sayi === DENEME_SINIRI) kayit.baslangic = Date.now();   // Bekleme son denemeden başlasın
  return 0;
}
function denemeleriSil(ip) {
  denemeler.delete(ip);
}

module.exports = {
  sifreVarMi, sifreBelirle, sifreDogruMu, girisAc, girisGecerliMi, girisKapat, anahtariOku,
  denemeSay, denemeleriSil, GIRIS_SURESI_MS
};
