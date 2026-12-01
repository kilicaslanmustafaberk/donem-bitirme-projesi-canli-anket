// db.js - Veri tabanı işleri.
// Node.js'in içinde hazır gelen SQLite'ı kullanıyoruz (ayrı kurulum gerekmez).
// Bütün veriler "veri/anket.db" adında tek bir dosyada durur.

const { DatabaseSync } = require("node:sqlite"); // Node'un hazır SQLite modülü
const fs = require("fs");                         // Dosya/klasör işlemleri için (Node'un kendi modülü)

// "veri" klasörü yoksa oluştur.
fs.mkdirSync("veri", { recursive: true });

// Veri tabanı dosyasını aç (yoksa otomatik oluşturulur).
const db = new DatabaseSync("veri/anket.db");

// IP adreslerinin oda kapandıktan sonra kaç gün saklanacağı (KVKK metninde de yazıyor).
const IP_SAKLAMA_GUN = 14;

// ---------- TABLOLAR ----------
// "IF NOT EXISTS": tablo zaten varsa tekrar oluşturma.
// "REFERENCES": bu sütun başka bir tablonun satırına bağlı (yabancı anahtar).
db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS odalar (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    kod      TEXT NOT NULL,                 -- 4 haneli kod (zamanla tekrar kullanılabilir)
    acilis   TEXT NOT NULL,                 -- açılış zamanı
    kapanis  TEXT                           -- kapanış zamanı (açıksa boş)
  );

  CREATE TABLE IF NOT EXISTS katilimcilar (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    oda_id      INTEGER NOT NULL REFERENCES odalar(id),
    isim        TEXT NOT NULL,
    tarayici_id TEXT NOT NULL,              -- tarayıcıya kaydettiğimiz rastgele kimlik
    ip          TEXT,                       -- IP adresi (14 gün sonra silinir, ekranda gösterilmez)
    katilma     TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sorular (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    oda_id  INTEGER NOT NULL REFERENCES odalar(id),
    metin   TEXT NOT NULL,
    zaman   TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS secenekler (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    soru_id  INTEGER NOT NULL REFERENCES sorular(id),
    sira     INTEGER NOT NULL,              -- 0 = A, 1 = B, ...
    metin    TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS oylar (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    soru_id     INTEGER NOT NULL REFERENCES sorular(id),
    secenek_id  INTEGER NOT NULL REFERENCES secenekler(id),
    tarayici_id TEXT NOT NULL,
    zaman       TEXT NOT NULL,
    UNIQUE (soru_id, tarayici_id)           -- Bir tarayıcı bir soruya sadece 1 oy verebilir
  );
`);

// ---------- SUNUCU AÇILIRKEN TEMİZLİK ----------
// Sunucu kapanınca hafızadaki odalar silinir. Veri tabanında "açık" görünen odaları kapalı yap.
db.prepare("UPDATE odalar SET kapanis = datetime('now') WHERE kapanis IS NULL").run();

// Kapanalı 14 günü geçen odaların IP adreslerini sil (KVKK).
function eskiIpleriSil() {
  const sonuc = db.prepare(`
    UPDATE katilimcilar SET ip = NULL
    WHERE ip IS NOT NULL
      AND oda_id IN (SELECT id FROM odalar
                     WHERE kapanis IS NOT NULL
                       AND kapanis < datetime('now', ?))
  `).run("-" + IP_SAKLAMA_GUN + " days");
  if (sonuc.changes > 0) console.log(sonuc.changes, "eski IP adresi silindi.");
}
eskiIpleriSil();                                      // Sunucu açılınca bir kez çalıştır
setInterval(eskiIpleriSil, 24 * 60 * 60 * 1000);      // Sonra her 24 saatte bir tekrar çalıştır

// ---------- FONKSİYONLAR ----------
// "?" işaretleri yerine gelen değerler güvenli şekilde konur (SQL enjeksiyonunu önler).

// Yeni oda kaydı oluşturur, veri tabanındaki numarasını (id) döndürür.
function odaOlustur(kod) {
  const sonuc = db.prepare("INSERT INTO odalar (kod, acilis) VALUES (?, datetime('now'))").run(kod);
  return sonuc.lastInsertRowid;
}

// Odayı kapalı olarak işaretler.
function odaKapat(odaId) {
  db.prepare("UPDATE odalar SET kapanis = datetime('now') WHERE id = ?").run(odaId);
}

// Katılan öğrenciyi kaydeder.
function katilimciEkle(odaId, isim, tarayiciId, ip) {
  db.prepare(`
    INSERT INTO katilimcilar (oda_id, isim, tarayici_id, ip, katilma)
    VALUES (?, ?, ?, ?, datetime('now'))
  `).run(odaId, isim, tarayiciId, ip);
}

// Soruyu ve seçeneklerini kaydeder. Kaydedilen soruyu id'leriyle birlikte döndürür.
function soruEkle(odaId, metin, secenekMetinleri) {
  // BEGIN ... COMMIT: ya hepsi kaydedilir ya hiçbiri (yarım soru kalmasın).
  db.exec("BEGIN");
  try {
    const soruId = db.prepare("INSERT INTO sorular (oda_id, metin, zaman) VALUES (?, ?, datetime('now'))")
      .run(odaId, metin).lastInsertRowid;

    const ekle = db.prepare("INSERT INTO secenekler (soru_id, sira, metin) VALUES (?, ?, ?)");
    const secenekler = secenekMetinleri.map((secenekMetni, sira) => {
      const id = ekle.run(soruId, sira, secenekMetni).lastInsertRowid;
      return { id, metin: secenekMetni };
    });

    db.exec("COMMIT");
    return { id: soruId, metin, secenekler };
  } catch (hata) {
    db.exec("ROLLBACK"); // Hata olursa yapılanları geri al
    throw hata;
  }
}

// Oyu kaydeder. Bu tarayıcı bu soruya daha önce oy verdiyse false döner.
function oyEkle(soruId, secenekId, tarayiciId) {
  // "OR IGNORE": UNIQUE kuralına takılırsa hata verme, sadece ekleme.
  const sonuc = db.prepare(`
    INSERT OR IGNORE INTO oylar (soru_id, secenek_id, tarayici_id, zaman)
    VALUES (?, ?, ?, datetime('now'))
  `).run(soruId, secenekId, tarayiciId);
  return sonuc.changes === 1; // 1 satır eklendiyse oy kabul edildi
}

// Bu tarayıcı bu soruya oy verdi mi? Verdiyse seçtiği seçeneğin id'sini, vermediyse null döndürür.
function verilenOy(soruId, tarayiciId) {
  const satir = db.prepare("SELECT secenek_id FROM oylar WHERE soru_id = ? AND tarayici_id = ?")
    .get(soruId, tarayiciId);
  return satir ? satir.secenek_id : null;
}

// Bir soruya oy vermiş bütün tarayıcı kimliklerini liste olarak döndürür.
function oyVerenler(soruId) {
  return db.prepare("SELECT tarayici_id FROM oylar WHERE soru_id = ?")
    .all(soruId)
    .map((satir) => satir.tarayici_id);
}

// Bir sorunun her seçeneğine kaç oy geldiğini sayar.
// LEFT JOIN: hiç oy almayan seçenek de 0 olarak listede çıksın.
function sonuclar(soruId) {
  return db.prepare(`
    SELECT s.id, s.metin, COUNT(o.id) AS sayi
    FROM secenekler s
    LEFT JOIN oylar o ON o.secenek_id = s.id
    WHERE s.soru_id = ?
    GROUP BY s.id
    ORDER BY s.sira
  `).all(soruId);
}

// Bu fonksiyonları server.js kullanabilsin diye dışarı açıyoruz.
module.exports = { odaOlustur, odaKapat, katilimciEkle, soruEkle, oyEkle, verilenOy, oyVerenler, sonuclar };
