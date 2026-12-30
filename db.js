// db.js - Veri tabanı işleri.
// Node.js'in içinde hazır gelen SQLite'ı kullanıyoruz (ayrı kurulum gerekmez).
// Bütün veriler "veri/anket.db" adında tek bir dosyada durur.

const { DatabaseSync } = require("node:sqlite"); // Node'un hazır SQLite modülü
const fs = require("fs");                         // Dosya/klasör işlemleri için (Node'un kendi modülü)
const { eskiyiTasi } = require("./tasima");       // Eski tabloları yeni düzene bir kez taşır

// "veri" klasörü yoksa oluştur.
fs.mkdirSync("veri", { recursive: true });

// Veri tabanı dosyasını aç (yoksa otomatik oluşturulur).
const db = new DatabaseSync("veri/anket.db");

// KVKK saklama süreleri (öğrencinin onayladığı metinde de yazıyor).
const IP_SAKLAMA_GUN = 14;                        // IP, cihaz türü ve tarayıcı kimliği
const OTURUM_SAKLAMA_GUN = 180;                   // Adlar ve cevaplar: en fazla 6 ay

// ---------- TABLOLAR ----------
// "IF NOT EXISTS": tablo zaten varsa tekrar oluşturma.
// "REFERENCES": bu sütun başka bir tablonun satırına bağlı (yabancı anahtar).
function tablolariOlustur() {
  db.exec(`
    -- Oturum = açılan bir oda (bir ders)
    CREATE TABLE IF NOT EXISTS oturumlar (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      kod         TEXT NOT NULL,              -- 4 haneli kod (zamanla tekrar kullanılabilir)
      acilis      TEXT NOT NULL,
      kapanis     TEXT,                       -- kapanış zamanı (açıksa boş)
      saklama_gun INTEGER NOT NULL            -- adlar kaç gün saklanır (eski oturumlar 14, yeniler 180)
    );

    CREATE TABLE IF NOT EXISTS katilimcilar (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      oturum_id   INTEGER NOT NULL REFERENCES oturumlar(id),
      isim        TEXT NOT NULL,
      tarayici_id TEXT,                       -- kopan öğrenci aynı kişi olarak dönsün diye (14 gün sonra silinir)
      ip          TEXT,                       -- 14 gün sonra silinir, ekranda gösterilmez
      cihaz       TEXT,                       -- "Android / Chrome" gibi (14 gün sonra silinir)
      katilma     TEXT NOT NULL,
      UNIQUE (oturum_id, tarayici_id)
    );

    -- Soru havuzu: her soru metni bir kez yazılır, kaç derste sorulursa sorulsun
    CREATE TABLE IF NOT EXISTS sorular (
      id      INTEGER PRIMARY KEY AUTOINCREMENT,
      metin   TEXT NOT NULL,
      tur     TEXT NOT NULL CHECK (tur IN ('coktan', 'acik')),   -- çoktan seçmeli ya da açık uçlu
      zaman   TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS secenekler (
      id       INTEGER PRIMARY KEY AUTOINCREMENT,
      soru_id  INTEGER NOT NULL REFERENCES sorular(id),
      sira     INTEGER NOT NULL,              -- 0 = A, 1 = B, ...
      metin    TEXT NOT NULL
    );

    -- "Hazır sorular" listesi (Parça 13): dosyadan alınan, istenen derste sorulacak sorular.
    -- Metin burada tekrar yazılmaz, soru havuzundaki numarası durur.
    CREATE TABLE IF NOT EXISTS hazir_sorular (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      soru_id          INTEGER NOT NULL UNIQUE REFERENCES sorular(id),   -- aynı soru listede bir kez
      dogru_secenek_id INTEGER REFERENCES secenekler(id),                -- dosyada yazıyorsa
      zaman            TEXT NOT NULL
    );

    -- Çoklu soru (test) kayıtları. Tek sorularda test yoktur.
    CREATE TABLE IF NOT EXISTS testler (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      oturum_id INTEGER NOT NULL REFERENCES oturumlar(id),
      zaman     TEXT NOT NULL,
      sure_sn   INTEGER                       -- toplam süre, saniye (süresizse boş)
    );

    -- Hangi soru hangi derste soruldu
    CREATE TABLE IF NOT EXISTS oturum_sorulari (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      oturum_id        INTEGER NOT NULL REFERENCES oturumlar(id),
      soru_id          INTEGER NOT NULL REFERENCES sorular(id),
      test_id          INTEGER REFERENCES testler(id),
      puanli           INTEGER NOT NULL,      -- 1 = yarışma, 0 = anket ya da açık uçlu
      dogru_secenek_id INTEGER REFERENCES secenekler(id),  -- oylama bitince öğretmen işaretler
      sure_sn          INTEGER,
      gosterildi       INTEGER NOT NULL DEFAULT 0,         -- 1 = cevaplar açıklandı
      zaman            TEXT NOT NULL
    );

    -- Kim neyi işaretledi. Metin tekrar yazılmaz, numaralar saklanır.
    CREATE TABLE IF NOT EXISTS cevaplar (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      oturum_soru_id INTEGER NOT NULL REFERENCES oturum_sorulari(id),
      katilimci_id   INTEGER REFERENCES katilimcilar(id),  -- kimliği silinmiş eski cevaplarda boş
      secenek_id     INTEGER REFERENCES secenekler(id),    -- çoktan seçmelide dolu
      metin          TEXT CHECK (length(metin) <= 500),    -- açık uçluda dolu
      sure_ms        INTEGER,                 -- soru geldikten kaç milisaniye sonra cevapladı
      puan           INTEGER NOT NULL DEFAULT 0,           -- cevaplar gösterilince yazılır
      zaman          TEXT NOT NULL,
      UNIQUE (oturum_soru_id, katilimci_id),               -- Bir öğrencinin bir soruya TEK cevabı olur
      CHECK ((secenek_id IS NULL) <> (metin IS NULL))      -- Ya şık ya metin, ikisi birden değil
    );

    -- Güvenlik olayları (G13): öğrenci çıkarma, çok fazla yanlış kod ya da şifre, IP sınırı vb.
    -- 14 gün sonra silinir (içinde IP adresi var).
    CREATE TABLE IF NOT EXISTS olaylar (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      oda_kod   TEXT,                         -- olay bir odayla ilgiliyse oda kodu
      tur       TEXT NOT NULL,                -- olayın türü (örn. "ogrenci-cikarildi")
      ayrinti   TEXT,
      ip        TEXT,
      zaman     TEXT NOT NULL
    );

    -- Görünüm (VIEW) = kayıtlı sorgu. Numaraları ada ve yazıya çevirip cevapları tek listede gösterir.
    -- Veri kopyalamaz, her açılışta tablolardan okur. DB Browser'da elle bakmak içindir, uygulama kullanmaz.
    CREATE VIEW IF NOT EXISTS okunakli_cevaplar AS
    SELECT
      o.kod AS "Oda",
      datetime(c.zaman, 'localtime') AS "Tarih",
      COALESCE(k.isim, '(silinmiş)') AS "Katılımcı Adı",
      s.metin AS "Soru",
      COALESCE(sec.metin, c.metin) AS "Cevap",
      CASE
        WHEN os.puanli = 0 THEN 'Puansız'
        WHEN os.dogru_secenek_id IS NULL THEN 'Açıklanmadı'
        WHEN c.secenek_id = os.dogru_secenek_id THEN 'Doğru'
        ELSE 'Yanlış'
      END AS "Doğru/Yanlış",
      c.puan AS "Puan"
    FROM cevaplar c
    JOIN oturum_sorulari os ON os.id = c.oturum_soru_id
    JOIN oturumlar o ON o.id = os.oturum_id
    JOIN sorular s ON s.id = os.soru_id
    LEFT JOIN secenekler sec ON sec.id = c.secenek_id
    LEFT JOIN katilimcilar k ON k.id = c.katilimci_id
    ORDER BY c.id DESC;
  `);
}

// Verilen işi "ya hepsi ya hiçbiri" kuralıyla yapar: hata olursa yapılanlar geri alınır.
function hepsiYaDaHicbiri(is) {
  db.exec("BEGIN");
  try {
    const sonuc = is();
    db.exec("COMMIT");
    return sonuc;
  } catch (hata) {
    db.exec("ROLLBACK");
    throw hata;
  }
}

// Aynı metin ve aynı şıklarla kayıtlı bir soru varsa onu kullanır, yoksa yeni soru ekler.
// Böylece aynı soru tekrar tekrar yazılmaz. Sorunun bir harfi bile değiştiyse yeni kayıt oluşur;
// eski derslerin kaydı bozulmaz. Döndürdüğü: { id, secenekler: [{ id, metin }] }
function soruBulYaDaEkle(metin, tur, secenekMetinleri, zaman = null) {
  const secenekleriAl = db.prepare("SELECT id, metin FROM secenekler WHERE soru_id = ? ORDER BY sira");
  for (const aday of db.prepare("SELECT id FROM sorular WHERE metin = ? AND tur = ?").all(metin, tur)) {
    const secenekler = secenekleriAl.all(aday.id);
    if (secenekler.length === secenekMetinleri.length && secenekler.every((s, i) => s.metin === secenekMetinleri[i])) {
      return { id: aday.id, secenekler };
    }
  }
  const id = db.prepare("INSERT INTO sorular (metin, tur, zaman) VALUES (?, ?, COALESCE(?, datetime('now')))")
    .run(metin, tur, zaman).lastInsertRowid;
  const ekle = db.prepare("INSERT INTO secenekler (soru_id, sira, metin) VALUES (?, ?, ?)");
  secenekMetinleri.forEach((secenek, sira) => ekle.run(id, sira, secenek));
  return { id, secenekler: secenekleriAl.all(id) };
}

eskiyiTasi(db, tablolariOlustur, soruBulYaDaEkle);   // Eski düzende bir veri tabanı varsa taşı
db.exec("PRAGMA secure_delete = ON");                // Silinen satırın üstüne sıfır yaz; ad dosyanın içinde kalmasın
db.exec("PRAGMA foreign_keys = ON");                 // Olmayan bir kayda bağlanmayı engelle
tablolariOlustur();

// ---------- SUNUCU AÇILIRKEN TEMİZLİK ----------
// Sunucu kapanınca hafızadaki odalar silinir. Veri tabanında "açık" görünen oturumları kapalı yap.
db.prepare("UPDATE oturumlar SET kapanis = datetime('now') WHERE kapanis IS NULL").run();

// KVKK (G12): süresi dolan kişisel verileri siler.
function suresiDolanlariTemizle() {
  hepsiYaDaHicbiri(() => {
    const gecen = "-" + IP_SAKLAMA_GUN + " days";
    // 1) 14 gün: IP, cihaz türü ve tarayıcı kimliği.
    const ipler = db.prepare(`
      UPDATE katilimcilar SET ip = NULL, cihaz = NULL, tarayici_id = NULL
      WHERE (ip IS NOT NULL OR cihaz IS NOT NULL OR tarayici_id IS NOT NULL)
        AND oturum_id IN (SELECT id FROM oturumlar WHERE kapanis < datetime('now', ?))
    `).run(gecen).changes;
    const olaylar = db.prepare("DELETE FROM olaylar WHERE zaman < datetime('now', ?)").run(gecen).changes;

    // 2) Eski oturumlar (14 gün sözü verilenler): ad silinir, cevabın kişiyle bağı kopar, isimsiz istatistik kalır.
    const eskiler = "SELECT id FROM oturumlar WHERE saklama_gun = 14 AND kapanis < datetime('now', '-14 days')";
    db.exec(`
      UPDATE cevaplar SET katilimci_id = NULL WHERE katilimci_id IS NOT NULL
        AND oturum_soru_id IN (SELECT id FROM oturum_sorulari WHERE oturum_id IN (${eskiler}));
      UPDATE katilimcilar SET isim = 'Silinmiş kullanıcı' WHERE oturum_id IN (${eskiler});
    `);

    // 3) Yeni oturumlar: 6 ay dolunca oturum, adlar ve cevaplarla birlikte tamamen silinir.
    const dolanlar = db.prepare(`
      SELECT id FROM oturumlar WHERE saklama_gun <> 14 AND kapanis < datetime('now', '-' || saklama_gun || ' days')
    `).all();
    dolanlar.forEach((oturum) => kayitlariSil(oturum.id));

    if (ipler + olaylar + dolanlar.length > 0) {
      console.log("KVKK temizliği:", ipler, "katılımcının IP bilgisi,", olaylar, "eski olay,", dolanlar.length, "oturum silindi.");
    }
  });
}

// Bir oturumu bütün kayıtlarıyla siler. (Önce bağlı satırlar, en son oturumun kendisi.)
// Başka hiçbir derste sorulmamış (ve hazır listesinde olmayan) sorular da gider; veri tabanı gereksiz büyümez.
function kayitlariSil(oturumId) {
  // O derste yazılmış güvenlik olayları da gider (içinde çıkarılan öğrencinin adı ve IP adresi var).
  db.prepare(`
    DELETE FROM olaylar WHERE EXISTS (
      SELECT 1 FROM oturumlar o WHERE o.id = ? AND o.kod = olaylar.oda_kod
        AND olaylar.zaman BETWEEN o.acilis AND COALESCE(o.kapanis, datetime('now')))
  `).run(oturumId);
  db.prepare("DELETE FROM cevaplar WHERE oturum_soru_id IN (SELECT id FROM oturum_sorulari WHERE oturum_id = ?)").run(oturumId);
  db.prepare("DELETE FROM oturum_sorulari WHERE oturum_id = ?").run(oturumId);
  db.prepare("DELETE FROM testler WHERE oturum_id = ?").run(oturumId);
  db.prepare("DELETE FROM katilimcilar WHERE oturum_id = ?").run(oturumId);
  db.prepare("DELETE FROM oturumlar WHERE id = ?").run(oturumId);
  kullanilmayanSorulariSil();
}

// Ne bir derste sorulmuş ne de hazır listesinde duran soruları siler.
function kullanilmayanSorulariSil() {
  const kullanilan = "SELECT soru_id FROM oturum_sorulari UNION SELECT soru_id FROM hazir_sorular";
  db.exec(`
    DELETE FROM secenekler WHERE soru_id NOT IN (${kullanilan});
    DELETE FROM sorular WHERE id NOT IN (${kullanilan});
  `);
}

suresiDolanlariTemizle();                                    // Sunucu açılınca bir kez çalıştır
// Silinen satırlardan boş sayfa kaldıysa dosyayı baştan yaz (VACUUM): eski adlar ve IP'ler dosyanın içinde kalmasın.
if (db.prepare("PRAGMA freelist_count").get().freelist_count > 0) db.exec("VACUUM");
setInterval(suresiDolanlariTemizle, 24 * 60 * 60 * 1000);    // Sonra her 24 saatte bir tekrar çalıştır

// ---------- FONKSİYONLAR ----------
// "?" işaretleri yerine gelen değerler güvenli şekilde konur (SQL enjeksiyonunu önler).

// Yeni oturum kaydı oluşturur, numarasını (id) döndürür.
function oturumAc(kod) {
  return db.prepare("INSERT INTO oturumlar (kod, acilis, saklama_gun) VALUES (?, datetime('now'), ?)")
    .run(kod, OTURUM_SAKLAMA_GUN).lastInsertRowid;
}

function oturumKapat(oturumId) {
  db.prepare("UPDATE oturumlar SET kapanis = datetime('now') WHERE id = ?").run(oturumId);
}

// Katılan öğrenciyi kaydeder, numarasını döndürür.
// GÜVENLİK (G4): Aynı kişi (aynı tarayıcı kimliği) daha önce katıldıysa yeni satır eklemez, mevcut
// satırını günceller. Böylece bağlantısı kopan öğrenci AYNI kişi olarak döner.
function katilimciEkle(oturumId, isim, tarayiciId, ip, cihaz) {
  const mevcut = db.prepare("SELECT id FROM katilimcilar WHERE oturum_id = ? AND tarayici_id = ?")
    .get(oturumId, tarayiciId);
  if (mevcut) {
    db.prepare("UPDATE katilimcilar SET isim = ?, ip = ?, cihaz = ? WHERE id = ?").run(isim, ip, cihaz, mevcut.id);
    return mevcut.id;
  }
  return db.prepare(`
    INSERT INTO katilimcilar (oturum_id, isim, tarayici_id, ip, cihaz, katilma)
    VALUES (?, ?, ?, ?, ?, datetime('now'))
  `).run(oturumId, isim, tarayiciId, ip, cihaz).lastInsertRowid;
}

// Bu odada adı BAŞKA biri kullanmış mı? (Şu an bağlı olmayanlar da sayılır: geçmişte iki kişi karışmasın.)
// toLocaleLowerCase("tr"): "İSMAİL" ile "ismail" aynı sayılsın.
function isimKullaniliyorMu(oturumId, isim, tarayiciId) {
  return db.prepare("SELECT isim FROM katilimcilar WHERE oturum_id = ? AND tarayici_id IS NOT ?")
    .all(oturumId, tarayiciId)
    .some((k) => k.isim.toLocaleLowerCase("tr") === isim.toLocaleLowerCase("tr"));
}

// GÜVENLİK (G13): Bir güvenlik olayını kaydeder.
function olayKaydet(odaKodu, tur, ayrinti, ip) {
  db.prepare("INSERT INTO olaylar (oda_kod, tur, ayrinti, ip, zaman) VALUES (?, ?, ?, ?, datetime('now'))")
    .run(odaKodu, tur, ayrinti, ip);
}

// Derste sorulan soruyu kaydeder. soru: { metin, tur: "coktan"/"acik", puanli, secenekler: ["...", ...] }
// Döndürdüğü id, sorunun BU DERSTEKİ numarasıdır (oturum_sorulari).
function soruEkle(oturumId, soru, sureSn, testId = null) {
  return hepsiYaDaHicbiri(() => {
    const kayit = soruBulYaDaEkle(soru.metin, soru.tur, soru.secenekler);
    const id = db.prepare(`
      INSERT INTO oturum_sorulari (oturum_id, soru_id, test_id, puanli, sure_sn, zaman)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `).run(oturumId, kayit.id, testId, soru.puanli ? 1 : 0, sureSn).lastInsertRowid;
    return {
      id, metin: soru.metin, tur: soru.tur, puanli: soru.puanli,
      secenekler: kayit.secenekler.map((s) => ({ id: s.id, metin: s.metin }))
    };
  });
}

// Yeni test kaydı oluşturur, numarasını döndürür. (Soruları ayrıca soruEkle ile eklenir.)
function testEkle(oturumId, sureSn) {
  return db.prepare("INSERT INTO testler (oturum_id, zaman, sure_sn) VALUES (?, datetime('now'), ?)")
    .run(oturumId, sureSn).lastInsertRowid;
}

// Cevabı kaydeder. cevap: { secenekId } ya da { metin }. Daha önce cevapladıysa false döner.
// "OR IGNORE": UNIQUE kuralına takılırsa hata verme, sadece ekleme.
// Puan burada HESAPLANMAZ: doğru şık henüz belli değildir.
function cevapEkle(soruId, katilimciId, cevap, sureMs) {
  return db.prepare(`
    INSERT OR IGNORE INTO cevaplar (oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, zaman)
    VALUES (?, ?, ?, ?, ?, datetime('now'))
  `).run(soruId, katilimciId, cevap.secenekId ?? null, cevap.metin ?? null, sureMs).changes === 1;
}

// Puansız soruda (anket, açık uçlu) öğrencinin VAR OLAN cevabını değiştirir; yeni satır eklenmez.
function cevapDegistir(soruId, katilimciId, cevap, sureMs) {
  db.prepare(`
    UPDATE cevaplar SET secenek_id = ?, metin = ?, sure_ms = ?, zaman = datetime('now')
    WHERE oturum_soru_id = ? AND katilimci_id = ?
  `).run(cevap.secenekId ?? null, cevap.metin ?? null, sureMs, soruId, katilimciId);
}

// Bu öğrencinin bu soruya cevabı: { secenekId, metin, puan }. Cevaplamadıysa null.
function verilenCevap(soruId, katilimciId) {
  const satir = db.prepare("SELECT secenek_id, metin, puan FROM cevaplar WHERE oturum_soru_id = ? AND katilimci_id = ?")
    .get(soruId, katilimciId);
  return satir ? { secenekId: satir.secenek_id, metin: satir.metin, puan: satir.puan } : null;
}

function cevapSayisi(soruId) {
  return db.prepare("SELECT COUNT(*) AS sayi FROM cevaplar WHERE oturum_soru_id = ?").get(soruId).sayi;
}

// Bir sorunun her seçeneğine kaç cevap geldiğini sayar. Toplam saklanmaz, her seferinde hesaplanır.
// LEFT JOIN: hiç seçilmeyen şık da 0 olarak listede çıksın.
function sonuclar(soruId) {
  return db.prepare(`
    SELECT s.id, s.metin, COUNT(c.id) AS sayi
    FROM oturum_sorulari os
    JOIN secenekler s ON s.soru_id = os.soru_id
    LEFT JOIN cevaplar c ON c.secenek_id = s.id AND c.oturum_soru_id = os.id
    WHERE os.id = ?
    GROUP BY s.id
    ORDER BY s.sira
  `).all(soruId);
}

// Açık uçlu sorunun cevapları, yazanın adıyla (SADECE öğretmene gönderilir).
function acikCevaplar(soruId) {
  return db.prepare(`
    SELECT c.id, c.metin, k.isim FROM cevaplar c JOIN katilimcilar k ON k.id = c.katilimci_id
    WHERE c.oturum_soru_id = ? ORDER BY c.id
  `).all(soruId);
}

// Doğru cevap verenler arasındaki sıraya göre puan: 1. doğru = 100, 2. = 95, 3. = 90 ... en az 5.
function puanHesapla(dogruSirasi) {
  return Math.max(100 - 5 * (dogruSirasi - 1), 5);
}

// "Cevapları göster": doğru şıkkı yazar ve sıra puanlarını ŞİMDİ hesaplar.
// Cevaplar geldikleri sırayla numaralandığı için ORDER BY id = cevaplama sırası.
function cevaplariAcikla(soruId, dogruSecenekId) {
  hepsiYaDaHicbiri(() => {
    db.prepare("UPDATE oturum_sorulari SET dogru_secenek_id = ?, gosterildi = 1 WHERE id = ?").run(dogruSecenekId, soruId);
    const dogrular = db.prepare("SELECT id FROM cevaplar WHERE oturum_soru_id = ? AND secenek_id = ? ORDER BY id")
      .all(soruId, dogruSecenekId);
    const puanYaz = db.prepare("UPDATE cevaplar SET puan = ? WHERE id = ?");
    dogrular.forEach((cevap, i) => puanYaz.run(puanHesapla(i + 1), cevap.id));
  });
}

// Oturumun puan tablosu, büyükten küçüğe. Eşit puanlılar aynı sırayı alır (örnek: 1, 2, 2, 4).
function puanTablosu(oturumId) {
  const satirlar = db.prepare(`
    SELECT k.id, k.isim, COALESCE(SUM(c.puan), 0) AS puan
    FROM katilimcilar k
    LEFT JOIN cevaplar c ON c.katilimci_id = k.id
    WHERE k.oturum_id = ?
    GROUP BY k.id
    ORDER BY puan DESC, k.isim
  `).all(oturumId);
  satirlar.forEach((satir, i) => {
    satir.sira = (i > 0 && satir.puan === satirlar[i - 1].puan) ? satirlar[i - 1].sira : i + 1;
  });
  return satirlar;
}

// ---------- GEÇMİŞ OTURUMLAR (sadece şifreyle giren öğretmene) ----------
// Kimsenin katılmadığı ve soru sorulmayan boş oturumlar listelenmez.
function gecmisOturumlar() {
  return db.prepare(`
    SELECT * FROM (
      SELECT o.id, o.kod, o.acilis, o.kapanis IS NULL AS acik,
        (SELECT COUNT(*) FROM katilimcilar k WHERE k.oturum_id = o.id) AS ogrenciSayisi,
        (SELECT COUNT(*) FROM oturum_sorulari s WHERE s.oturum_id = o.id) AS soruSayisi
      FROM oturumlar o
    ) WHERE ogrenciSayisi + soruSayisi > 0
    ORDER BY id DESC
  `).all();
}

// Bir oturumun bütün cevapları: SORU | ÖĞRENCİ ADI | CEVABI | DOĞRU/YANLIŞ.
// JOIN: numaraları kullanıp farklı tablolardaki bilgileri yan yana getirir.
function gecmisOturum(oturumId) {
  const oturum = db.prepare("SELECT id, kod, acilis, kapanis IS NULL AS acik FROM oturumlar WHERE id = ?").get(oturumId);
  if (!oturum) return null;
  oturum.cevaplar = db.prepare(`
    SELECT os.id AS soruNo, s.metin AS soru, k.isim AS ogrenci,
      sec.sira AS secenekSirasi, COALESCE(sec.metin, c.metin) AS cevap,
      CASE
        WHEN os.puanli = 0 THEN 'puansiz'
        WHEN os.dogru_secenek_id IS NULL THEN 'isaretsiz'
        WHEN c.secenek_id = os.dogru_secenek_id THEN 'dogru'
        ELSE 'yanlis'
      END AS durum
    FROM cevaplar c
    JOIN oturum_sorulari os ON os.id = c.oturum_soru_id
    JOIN sorular s ON s.id = os.soru_id
    LEFT JOIN katilimcilar k ON k.id = c.katilimci_id
    LEFT JOIN secenekler sec ON sec.id = c.secenek_id
    WHERE os.oturum_id = ?
    ORDER BY os.id, k.isim, c.id
  `).all(oturumId);
  return oturum;
}

// Kapanmış bir oturumu siler. Silindiyse true.
function oturumSil(oturumId) {
  if (!db.prepare("SELECT 1 FROM oturumlar WHERE id = ? AND kapanis IS NOT NULL").get(oturumId)) return false;
  hepsiYaDaHicbiri(() => kayitlariSil(oturumId));
  return true;
}

// ---------- HAZIR SORULAR (Parça 13, sadece şifreyle giren öğretmene) ----------
// sorular: [{ metin, tur, secenekler: ["...", ...], dogruSira: 1 ya da null }]
// Soru listede zaten varsa ikinci kez eklenmez; dosyada doğru cevap yazıyorsa o güncellenir.
function hazirSorulariKaydet(sorular) {
  return hepsiYaDaHicbiri(() => {
    let yeni = 0;
    for (const soru of sorular) {
      const kayit = soruBulYaDaEkle(soru.metin, soru.tur, soru.secenekler);
      const dogruId = soru.dogruSira === null ? null : kayit.secenekler[soru.dogruSira].id;
      const eklendi = db.prepare(`
        INSERT OR IGNORE INTO hazir_sorular (soru_id, dogru_secenek_id, zaman) VALUES (?, ?, datetime('now'))
      `).run(kayit.id, dogruId).changes;
      yeni += eklendi;
      if (!eklendi && dogruId !== null) {
        db.prepare("UPDATE hazir_sorular SET dogru_secenek_id = ? WHERE soru_id = ?").run(dogruId, kayit.id);
      }
    }
    return { yeni, zatenVar: sorular.length - yeni };
  });
}

// Listedeki sorular, en son eklenen en üstte: [{ id, metin, tur, secenekler: ["..."], dogruSira }]
function hazirSorular() {
  const sorular = db.prepare(`
    SELECT h.id, h.soru_id, h.dogru_secenek_id, s.metin, s.tur
    FROM hazir_sorular h JOIN sorular s ON s.id = h.soru_id ORDER BY h.id DESC
  `).all();
  const secenekleriAl = db.prepare("SELECT id, metin FROM secenekler WHERE soru_id = ? ORDER BY sira");
  return sorular.map((soru) => {
    const secenekler = secenekleriAl.all(soru.soru_id);
    const dogruSira = secenekler.findIndex((s) => s.id === soru.dogru_secenek_id);
    return {
      id: soru.id, metin: soru.metin, tur: soru.tur,
      secenekler: secenekler.map((s) => s.metin), dogruSira: dogruSira < 0 ? null : dogruSira
    };
  });
}

// Soruyu listeden çıkarır. Daha önce bir derste sorulduysa o dersin kaydı bozulmaz.
function hazirSoruSil(id) {
  return hepsiYaDaHicbiri(() => {
    const silindi = db.prepare("DELETE FROM hazir_sorular WHERE id = ?").run(id).changes === 1;
    if (silindi) kullanilmayanSorulariSil();
    return silindi;
  });
}

// Bu fonksiyonları server.js kullanabilsin diye dışarı açıyoruz.
module.exports = {
  oturumAc, oturumKapat, katilimciEkle, isimKullaniliyorMu, olayKaydet, soruEkle, testEkle,
  cevapEkle, cevapDegistir, verilenCevap, cevapSayisi, sonuclar, acikCevaplar, cevaplariAcikla,
  puanTablosu, gecmisOturumlar, gecmisOturum, oturumSil,
  hazirSorulariKaydet, hazirSorular, hazirSoruSil
};
