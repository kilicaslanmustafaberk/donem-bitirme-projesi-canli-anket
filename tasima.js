// tasima.js - Eski veri tabanını (Parça 10 ve öncesi) yeni tablolara BİR KEZ taşır (Parça 11).
// Yeni kurulumda ya da daha önce taşınmışsa hiçbir şey yapmaz. db.js, tabloları oluşturmadan önce çağırır.
//
// Eski → yeni:
//   odalar  → oturumlar
//   sorular → sorular (metin bir kez) + oturum_sorulari (hangi derste, kaç saniye, doğrusu hangisi)
//   oylar   → cevaplar (öğrenci artık tarayıcı kimliğiyle değil, numarasıyla bağlı)

const fs = require("fs");

const ESKI_TABLOLAR = ["odalar", "katilimcilar", "testler", "sorular", "secenekler", "oylar"];

// db: açık veri tabanı, tablolariOlustur: yeni tabloları kuran fonksiyon,
// soruBulYaDaEkle: aynı soru varsa numarasını veren, yoksa ekleyen fonksiyon (ikisi de db.js'te).
function eskiyiTasi(db, tablolariOlustur, soruBulYaDaEkle) {
  const tabloVarMi = (ad) => db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(ad);
  if (!tabloVarMi("odalar")) return;          // Eski tablo yok: taşınacak bir şey de yok

  // 1) Önce yedek al. "VACUUM INTO": veri tabanının tam kopyasını başka bir dosyaya yazar.
  fs.mkdirSync("veri/yedek", { recursive: true });
  const yedek = "veri/yedek/tasima-oncesi-" + new Date().toISOString().replace(/[:.]/g, "-") + ".db";
  db.prepare("VACUUM INTO ?").run(yedek);
  console.log("Eski veri tabanı yedeklendi:", yedek);

  // Çok eski veri tabanlarında sonradan eklenen sütunlar olmayabilir; eksikse ekle.
  const sutunEkle = (tablo, sutun, tanim) => {
    const sutunlar = db.prepare("PRAGMA table_info(" + tablo + ")").all().map((s) => s.name);
    if (!sutunlar.includes(sutun)) db.exec("ALTER TABLE " + tablo + " ADD COLUMN " + sutun + " " + tanim);
  };

  const say = (tablo) => db.prepare("SELECT COUNT(*) AS sayi FROM " + tablo).get().sayi;

  // Tabloların adını değiştirirken bağ (yabancı anahtar) kontrolünü kısa süre kapatıyoruz.
  db.exec("PRAGMA foreign_keys = OFF");
  // 2) BEGIN ... COMMIT: ya hepsi taşınır ya da hiçbir şey değişmez.
  db.exec("BEGIN");
  try {
    sutunEkle("sorular", "dogru_secenek_id", "INTEGER");
    sutunEkle("sorular", "sure_sn", "INTEGER");
    sutunEkle("sorular", "test_id", "INTEGER");
    sutunEkle("oylar", "puan", "INTEGER NOT NULL DEFAULT 0");
    sutunEkle("katilimcilar", "cihaz", "TEXT");
    if (!tabloVarMi("testler")) {
      db.exec("CREATE TABLE testler (id INTEGER PRIMARY KEY, oda_id INTEGER, zaman TEXT, sure_sn INTEGER)");
    }

    // 3) Eski tabloların adını "eski_..." yap, yenilerini oluştur.
    for (const ad of ESKI_TABLOLAR) db.exec("ALTER TABLE " + ad + " RENAME TO eski_" + ad);
    tablolariOlustur();

    // 4) Oturumlar, katılımcılar ve testler numaraları değişmeden geçer.
    // saklama_gun = 14: bu öğrencilere "adın 14 gün sonra silinir" denmişti, sözümüzü koruyoruz.
    db.exec(`
      INSERT INTO oturumlar (id, kod, acilis, kapanis, saklama_gun)
        SELECT id, kod, acilis, kapanis, 14 FROM eski_odalar;
      INSERT INTO katilimcilar (id, oturum_id, isim, tarayici_id, ip, cihaz, katilma)
        SELECT id, oda_id, isim, CASE WHEN tarayici_id LIKE 'silindi-%' THEN NULL ELSE tarayici_id END,
               ip, cihaz, katilma
        FROM eski_katilimcilar;
      INSERT INTO testler (id, oturum_id, zaman, sure_sn) SELECT id, oda_id, zaman, sure_sn FROM eski_testler;
    `);

    // 5) Sorular: aynı soru birçok derste sorulduysa metni bir kez yazılır.
    const yeniSecenek = new Map();             // eski seçenek numarası → yeni seçenek numarası
    for (const soru of db.prepare("SELECT * FROM eski_sorular ORDER BY id").all()) {
      const eskiler = db.prepare("SELECT id, metin FROM eski_secenekler WHERE soru_id = ? ORDER BY sira").all(soru.id);
      const yeni = soruBulYaDaEkle(soru.metin, "coktan", eskiler.map((s) => s.metin), soru.zaman);
      eskiler.forEach((s, i) => yeniSecenek.set(s.id, yeni.secenekler[i].id));
      const dogru = yeniSecenek.get(soru.dogru_secenek_id) ?? null;
      db.prepare(`
        INSERT INTO oturum_sorulari (id, oturum_id, soru_id, test_id, puanli, dogru_secenek_id, sure_sn, gosterildi, zaman)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
      `).run(soru.id, soru.oda_id, yeni.id, soru.test_id, dogru === null ? 0 : 1, dogru, soru.sure_sn, soru.zaman);
    }

    // 6) Oylar. Kimliği daha önce silinmiş oyların sahibi bilinmiyor: katılımcı boş kalır, tahmin YAPILMAZ.
    const sahibi = db.prepare(`
      SELECT k.id FROM eski_katilimcilar k JOIN eski_sorular s ON s.oda_id = k.oda_id
      WHERE s.id = ? AND k.tarayici_id = ? ORDER BY k.id DESC LIMIT 1
    `);
    for (const oy of db.prepare("SELECT * FROM eski_oylar ORDER BY id").all()) {
      const kisi = oy.tarayici_id.startsWith("silindi-") ? null : sahibi.get(oy.soru_id, oy.tarayici_id);
      db.prepare(`
        INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, puan, zaman) VALUES (?, ?, ?, ?, ?, ?)
      `).run(oy.id, oy.soru_id, kisi ? kisi.id : null, yeniSecenek.get(oy.secenek_id), oy.puan, oy.zaman);
    }

    // 7) Kontrol: sayılar tutmuyorsa ya da bozuk bir bağ varsa HER ŞEYİ geri al.
    for (const [eski, yeni] of [["odalar", "oturumlar"], ["katilimcilar", "katilimcilar"], ["testler", "testler"],
      ["sorular", "oturum_sorulari"], ["oylar", "cevaplar"]]) {
      if (say("eski_" + eski) !== say(yeni)) throw new Error("Taşıma sayısı tutmadı: " + eski);
    }
    // Önce bağlı olanı, sonra bağlandığı tabloyu sil.
    for (const ad of ["oylar", "secenekler", "sorular", "testler", "katilimcilar", "odalar"]) {
      db.exec("DROP TABLE eski_" + ad);
    }
    if (db.prepare("PRAGMA foreign_key_check").all().length > 0) throw new Error("Taşımada bozuk bağ var.");
    db.exec("COMMIT");
  } catch (hata) {
    db.exec("ROLLBACK");                       // Eski veri tabanı olduğu gibi kalır
    throw hata;
  }
  db.exec("PRAGMA foreign_keys = ON");
  console.log("Veri tabanı yeni düzene taşındı:", say("oturumlar"), "oturum,", say("oturum_sorulari"),
    "sorulmuş soru,", say("cevaplar"), "cevap.");
}

module.exports = { eskiyiTasi };
