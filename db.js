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
    katilma     TEXT NOT NULL,
    cihaz       TEXT                        -- "Android / Chrome" gibi (14 gün sonra silinir, ekranda gösterilmez)
  );

  -- Çoklu soru (test) kayıtları. Tek sorularda (Hızlı soru) test yoktur.
  CREATE TABLE IF NOT EXISTS testler (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    oda_id   INTEGER NOT NULL REFERENCES odalar(id),
    zaman    TEXT NOT NULL,
    sure_sn  INTEGER                        -- testin toplam süresi, saniye (süresizse boş)
  );

  CREATE TABLE IF NOT EXISTS sorular (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    oda_id  INTEGER NOT NULL REFERENCES odalar(id),
    metin   TEXT NOT NULL,
    zaman   TEXT NOT NULL,
    dogru_secenek_id INTEGER,               -- doğru seçenek (anket sorusunda boş)
    sure_sn INTEGER,                        -- soru süresi, saniye (süresizse boş)
    test_id INTEGER REFERENCES testler(id)  -- testin sorusuysa testin numarası (hızlı soruda boş)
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
    puan        INTEGER NOT NULL DEFAULT 0, -- bu oydan kazanılan puan (yanlış/anket = 0)
    UNIQUE (soru_id, tarayici_id)           -- Bir tarayıcı bir soruya sadece 1 oy verebilir
  );

  -- Güvenlik olayları (G13): öğrenci çıkarma, çok fazla yanlış kod, IP sınırı, hız sınırı vb.
  -- 14 gün sonra silinir (içinde IP adresi var).
  CREATE TABLE IF NOT EXISTS olaylar (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    oda_kod   TEXT,                         -- olay bir odayla ilgiliyse oda kodu
    tur       TEXT NOT NULL,                -- olayın türü (örn. "ogrenci-cikarildi")
    ayrinti   TEXT,
    ip        TEXT,
    zaman     TEXT NOT NULL
  );
`);

// ---------- ESKİ VERİ TABANINI GÜNCELLEME ----------
// Parça 5'ten önce oluşturulmuş veri tabanında yeni sütunlar yok.
// "CREATE TABLE IF NOT EXISTS" var olan tabloyu değiştirmediği için eksik sütunları burada ekliyoruz.
function sutunEkle(tablo, sutun, tanim) {
  // PRAGMA table_info: tablonun sütunlarını listeler.
  const sutunlar = db.prepare("PRAGMA table_info(" + tablo + ")").all().map((s) => s.name);
  if (!sutunlar.includes(sutun)) {
    db.exec("ALTER TABLE " + tablo + " ADD COLUMN " + sutun + " " + tanim);
    console.log("Veri tabanı güncellendi:", tablo + "." + sutun, "eklendi.");
  }
}
sutunEkle("sorular", "dogru_secenek_id", "INTEGER");
sutunEkle("oylar", "puan", "INTEGER NOT NULL DEFAULT 0");
sutunEkle("sorular", "sure_sn", "INTEGER");
sutunEkle("sorular", "test_id", "INTEGER REFERENCES testler(id)");
sutunEkle("katilimcilar", "cihaz", "TEXT");

// ---------- SUNUCU AÇILIRKEN TEMİZLİK ----------
// Sunucu kapanınca hafızadaki odalar silinir. Veri tabanında "açık" görünen odaları kapalı yap.
db.prepare("UPDATE odalar SET kapanis = datetime('now') WHERE kapanis IS NULL").run();

// KVKK (G12): Kapanalı 14 günü geçen odaların kişisel verilerini anonimleştir.
// IP silinir, isim "Silinmiş kullanıcı" olur, tarayıcı kimliği (hem katılımda hem oylarda)
// rastgele olmayan bir yer tutucuyla değişir. Cevaplar ve puanlar isimsiz istatistik olarak kalır.
// 14 günü geçen güvenlik olayları da (içlerinde IP var) silinir.
function eskiVerileriAnonimlestir() {
  const sure = "-" + IP_SAKLAMA_GUN + " days";
  const eskiOdalar = `SELECT id FROM odalar WHERE kapanis IS NOT NULL AND kapanis < datetime('now', ?)`;

  const kisiler = db.prepare(`
    UPDATE katilimcilar
    SET ip = NULL, cihaz = NULL, isim = 'Silinmiş kullanıcı', tarayici_id = 'silindi-' || id
    WHERE tarayici_id NOT LIKE 'silindi-%' AND oda_id IN (${eskiOdalar})
  `).run(sure);

  const oylar = db.prepare(`
    UPDATE oylar SET tarayici_id = 'silindi-' || id
    WHERE tarayici_id NOT LIKE 'silindi-%'
      AND soru_id IN (SELECT id FROM sorular WHERE oda_id IN (${eskiOdalar}))
  `).run(sure);

  const olaylar = db.prepare("DELETE FROM olaylar WHERE zaman < datetime('now', ?)").run(sure);

  if (kisiler.changes + oylar.changes + olaylar.changes > 0) {
    console.log("KVKK temizliği:", kisiler.changes, "katılımcı ve", oylar.changes, "oy anonimleştirildi,",
      olaylar.changes, "eski olay silindi.");
  }
}
eskiVerileriAnonimlestir();                                      // Sunucu açılınca bir kez çalıştır
setInterval(eskiVerileriAnonimlestir, 24 * 60 * 60 * 1000);      // Sonra her 24 saatte bir tekrar çalıştır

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
// GÜVENLİK (G4): Aynı kişi (aynı tarayıcı kimliği) bu odaya daha önce katıldıysa yeni satır
// eklemek yerine mevcut satırını günceller. Böylece katıl-çık döngüsüyle veri tabanı şişirilemez.
// cihaz: "Android / Chrome" gibi kısa özet (server.js'teki cihazBilgisi fonksiyonu üretir).
function katilimciEkle(odaId, isim, tarayiciId, ip, cihaz) {
  const mevcut = db.prepare("SELECT id FROM katilimcilar WHERE oda_id = ? AND tarayici_id = ?")
    .get(odaId, tarayiciId);
  if (mevcut) {
    db.prepare("UPDATE katilimcilar SET isim = ?, ip = ?, cihaz = ?, katilma = datetime('now') WHERE id = ?")
      .run(isim, ip, cihaz, mevcut.id);
  } else {
    db.prepare(`
      INSERT INTO katilimcilar (oda_id, isim, tarayici_id, ip, cihaz, katilma)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `).run(odaId, isim, tarayiciId, ip, cihaz);
  }
}

// GÜVENLİK (G13): Bir güvenlik olayını kaydeder.
function olayKaydet(odaKodu, tur, ayrinti, ip) {
  db.prepare("INSERT INTO olaylar (oda_kod, tur, ayrinti, ip, zaman) VALUES (?, ?, ?, ?, datetime('now'))")
    .run(odaKodu, tur, ayrinti, ip);
}

// Soruyu ve seçeneklerini kaydeder. Kaydedilen soruyu id'leriyle birlikte döndürür.
// dogruSira: doğru seçeneğin sırası (0 = A, 1 = B...). Anket sorusunda null.
// sureSn: sorunun süresi (saniye). Süresiz soruda null.
// testId: soru bir testin parçasıysa testin numarası, hızlı soruda null (verilmezse null).
function soruEkle(odaId, metin, secenekMetinleri, dogruSira, sureSn, testId = null) {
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

    // Doğru seçenek işaretlendiyse onun id'sini soruya yaz.
    const dogruSecenekId = dogruSira === null ? null : secenekler[dogruSira].id;
    db.prepare("UPDATE sorular SET dogru_secenek_id = ?, sure_sn = ?, test_id = ? WHERE id = ?")
      .run(dogruSecenekId, sureSn, testId, soruId);

    db.exec("COMMIT");
    return { id: soruId, metin, secenekler, dogruSecenekId };
  } catch (hata) {
    db.exec("ROLLBACK"); // Hata olursa yapılanları geri al
    throw hata;
  }
}

// Yeni test kaydı oluşturur, veri tabanındaki numarasını (id) döndürür.
// (Testin soruları ayrıca soruEkle ile, bu numarayla kaydedilir.)
function testEkle(odaId, sureSn) {
  return db.prepare("INSERT INTO testler (oda_id, zaman, sure_sn) VALUES (?, datetime('now'), ?)")
    .run(odaId, sureSn).lastInsertRowid;
}

// Doğru cevap verenler arasındaki sıraya göre puan hesaplar.
// 1. doğru = 100, 2. doğru = 95, 3. doğru = 90 ... en az 5.
function puanHesapla(dogruSirasi) {
  return Math.max(100 - 5 * (dogruSirasi - 1), 5);
}

// Oyu kaydeder ve puanını hesaplar.
// Döndürdüğü: { kabul: true/false, puan: sayı }. Daha önce oy verdiyse kabul = false.
function oyEkle(soruId, secenekId, tarayiciId, dogruSecenekId) {
  let puan = 0;                                   // Yanlış cevap ya da anket sorusu = 0 puan
  if (dogruSecenekId !== null && secenekId === dogruSecenekId) {
    // Bu oydan önce kaç kişi doğru cevap vermiş? Bu kişi onlardan bir sonraki sıradadır.
    const oncekiDogrular = db.prepare("SELECT COUNT(*) AS sayi FROM oylar WHERE soru_id = ? AND secenek_id = ?")
      .get(soruId, dogruSecenekId).sayi;
    puan = puanHesapla(oncekiDogrular + 1);
  }

  // "OR IGNORE": UNIQUE kuralına takılırsa hata verme, sadece ekleme.
  const sonuc = db.prepare(`
    INSERT OR IGNORE INTO oylar (soru_id, secenek_id, tarayici_id, zaman, puan)
    VALUES (?, ?, ?, datetime('now'), ?)
  `).run(soruId, secenekId, tarayiciId, puan);
  return { kabul: sonuc.changes === 1, puan }; // 1 satır eklendiyse oy kabul edildi
}

// Anket (puansız) sorusunda öğrencinin VAR OLAN oyunu yeni şıkla değiştirir.
// Yeni satır eklenmez, eski satır güncellenir: aynı kişinin çift oyu olmaz.
// Puanlı sorularda KULLANILMAZ (sunucu kontrol eder); puan zaten 0'dır.
function oyDegistir(soruId, secenekId, tarayiciId) {
  db.prepare("UPDATE oylar SET secenek_id = ?, zaman = datetime('now') WHERE soru_id = ? AND tarayici_id = ?")
    .run(secenekId, soruId, tarayiciId);
}

// Bu tarayıcının bu soruya verdiği oyu döndürür: { secenekId, puan }. Oy vermediyse null.
function verilenOy(soruId, tarayiciId) {
  const satir = db.prepare("SELECT secenek_id, puan FROM oylar WHERE soru_id = ? AND tarayici_id = ?")
    .get(soruId, tarayiciId);
  return satir ? { secenekId: satir.secenek_id, puan: satir.puan } : null;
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

// Odanın puan tablosu: odaya katılmış her tarayıcının toplam puanı, büyükten küçüğe.
// Eşit puanlılar aynı sırayı alır (örnek: 1, 2, 2, 4).
function puanTablosu(odaId) {
  const satirlar = db.prepare(`
    SELECT
      k.tarayici_id,
      -- Kişinin bu odada kullandığı EN SON ad (sayfayı yenileyip farklı ad yazmış olabilir)
      (SELECT k2.isim FROM katilimcilar k2
        WHERE k2.oda_id = k.oda_id AND k2.tarayici_id = k.tarayici_id
        ORDER BY k2.id DESC LIMIT 1) AS isim,
      -- Bu odadaki bütün sorulardan kazandığı puanların toplamı (hiç yoksa 0)
      (SELECT COALESCE(SUM(o.puan), 0) FROM oylar o
        JOIN sorular s ON s.id = o.soru_id
        WHERE s.oda_id = k.oda_id AND o.tarayici_id = k.tarayici_id) AS puan
    FROM katilimcilar k
    WHERE k.oda_id = ?
    GROUP BY k.tarayici_id          -- Her kişi bir kez listelensin
    ORDER BY puan DESC, isim
  `).all(odaId);

  // Sıra numaralarını ver: puanı bir öncekiyle aynıysa aynı sırayı al.
  satirlar.forEach((satir, i) => {
    satir.sira = (i > 0 && satir.puan === satirlar[i - 1].puan) ? satirlar[i - 1].sira : i + 1;
  });
  return satirlar;
}

// Bu fonksiyonları server.js kullanabilsin diye dışarı açıyoruz.
module.exports = {
  odaOlustur, odaKapat, katilimciEkle, olayKaydet, soruEkle, testEkle, oyEkle,
  oyDegistir, verilenOy, sonuclar, puanTablosu
};
