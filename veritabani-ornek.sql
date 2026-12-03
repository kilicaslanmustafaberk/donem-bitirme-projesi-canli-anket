-- Canlı Anket: örnek veri tabanı (tablo yapıları + uydurma demo verisi)
-- Gerçek öğrenci verisi DEĞİLDİR: isimler, IP adresleri (10.0.0.x) ve tarayıcı kimlikleri uydurmadır.
-- Demo: 1 oda (kod 4821), 5 öğrenci, 2 anket + 2 yarışma sorusu, 3 soruluk 1 test, 3 güvenlik olayı.
-- Puanlar uygulamanın kendi kodu (db.js) ile hesaplandı: doğru cevap sırasına göre 100, 95, 90 ...
-- Yükleme: sqlite3 ornek.db < veritabani-ornek.sql  (ya da DB Browser for SQLite: File > Import > Database from SQL file)

PRAGMA foreign_keys = OFF;
BEGIN TRANSACTION;

CREATE TABLE odalar (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    kod      TEXT NOT NULL,                 -- 4 haneli kod (zamanla tekrar kullanılabilir)
    acilis   TEXT NOT NULL,                 -- açılış zamanı
    kapanis  TEXT                           -- kapanış zamanı (açıksa boş)
  );
INSERT INTO odalar (id, kod, acilis, kapanis) VALUES (1, '4821', '2026-12-03 08:18:38', '2026-12-03 08:18:38');

CREATE TABLE katilimcilar (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    oda_id      INTEGER NOT NULL REFERENCES odalar(id),
    isim        TEXT NOT NULL,
    tarayici_id TEXT NOT NULL,              -- tarayıcıya kaydettiğimiz rastgele kimlik
    ip          TEXT,                       -- IP adresi (14 gün sonra silinir, ekranda gösterilmez)
    katilma     TEXT NOT NULL,
    cihaz       TEXT                        -- "Android / Chrome" gibi (14 gün sonra silinir, ekranda gösterilmez)
  );
INSERT INTO katilimcilar (id, oda_id, isim, tarayici_id, ip, katilma, cihaz) VALUES (1, 1, 'Ayşe Yılmaz', 'ornek000000000000000000000000001', '10.0.0.11', '2026-12-03 08:18:38', 'Android / Chrome');
INSERT INTO katilimcilar (id, oda_id, isim, tarayici_id, ip, katilma, cihaz) VALUES (2, 1, 'Mehmet Demir', 'ornek000000000000000000000000002', '10.0.0.12', '2026-12-03 08:18:38', 'iOS / Safari');
INSERT INTO katilimcilar (id, oda_id, isim, tarayici_id, ip, katilma, cihaz) VALUES (3, 1, 'Zeynep Kaya', 'ornek000000000000000000000000003', '10.0.0.13', '2026-12-03 08:18:38', 'Android / Samsung Internet');
INSERT INTO katilimcilar (id, oda_id, isim, tarayici_id, ip, katilma, cihaz) VALUES (4, 1, 'Can Öztürk', 'ornek000000000000000000000000004', '10.0.0.14', '2026-12-03 08:18:38', 'iOS / Safari');
INSERT INTO katilimcilar (id, oda_id, isim, tarayici_id, ip, katilma, cihaz) VALUES (5, 1, 'Elif Şahin', 'ornek000000000000000000000000005', '10.0.0.15', '2026-12-03 08:18:38', 'Windows / Edge');

CREATE TABLE testler (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    oda_id   INTEGER NOT NULL REFERENCES odalar(id),
    zaman    TEXT NOT NULL,
    sure_sn  INTEGER                        -- testin toplam süresi, saniye (süresizse boş)
  );
INSERT INTO testler (id, oda_id, zaman, sure_sn) VALUES (1, 1, '2026-12-03 08:18:38', 90);

CREATE TABLE sorular (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    oda_id  INTEGER NOT NULL REFERENCES odalar(id),
    metin   TEXT NOT NULL,
    zaman   TEXT NOT NULL,
    dogru_secenek_id INTEGER,               -- doğru seçenek (anket sorusunda boş)
    sure_sn INTEGER,                        -- soru süresi, saniye (süresizse boş)
    test_id INTEGER REFERENCES testler(id)  -- testin sorusuysa testin numarası (hızlı soruda boş)
  );
INSERT INTO sorular (id, oda_id, metin, zaman, dogru_secenek_id, sure_sn, test_id) VALUES (1, 1, 'Bugünkü dersin hızı nasıldı?', '2026-12-03 08:18:38', NULL, NULL, NULL);
INSERT INTO sorular (id, oda_id, metin, zaman, dogru_secenek_id, sure_sn, test_id) VALUES (2, 1, 'HTML''de en büyük başlık etiketi hangisidir?', '2026-12-03 08:18:38', 5, 30, NULL);
INSERT INTO sorular (id, oda_id, metin, zaman, dogru_secenek_id, sure_sn, test_id) VALUES (3, 1, 'Bir sonraki derste hangi konu işlensin?', '2026-12-03 08:18:38', NULL, NULL, NULL);
INSERT INTO sorular (id, oda_id, metin, zaman, dogru_secenek_id, sure_sn, test_id) VALUES (4, 1, 'Socket.IO ne işe yarar?', '2026-12-03 08:18:38', 11, NULL, NULL);
INSERT INTO sorular (id, oda_id, metin, zaman, dogru_secenek_id, sure_sn, test_id) VALUES (5, 1, 'CSS''te yazı rengini hangi özellik belirler?', '2026-12-03 08:18:38', 14, NULL, 1);
INSERT INTO sorular (id, oda_id, metin, zaman, dogru_secenek_id, sure_sn, test_id) VALUES (6, 1, 'JavaScript''te değişken tanımlayan anahtar kelime hangisidir?', '2026-12-03 08:18:38', 17, NULL, 1);
INSERT INTO sorular (id, oda_id, metin, zaman, dogru_secenek_id, sure_sn, test_id) VALUES (7, 1, 'SQL''de veri okuma komutu hangisidir?', '2026-12-03 08:18:38', 21, NULL, 1);

CREATE TABLE secenekler (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    soru_id  INTEGER NOT NULL REFERENCES sorular(id),
    sira     INTEGER NOT NULL,              -- 0 = A, 1 = B, ...
    metin    TEXT NOT NULL
  );
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (1, 1, 0, 'Çok hızlı');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (2, 1, 1, 'Tam iyi');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (3, 1, 2, 'Yavaş');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (4, 2, 0, '<h6>');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (5, 2, 1, '<h1>');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (6, 2, 2, '<head>');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (7, 2, 3, '<title>');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (8, 3, 0, 'CSS Grid');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (9, 3, 1, 'JavaScript olayları');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (10, 3, 2, 'Veri tabanı');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (11, 4, 0, 'Anlık haberleşme');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (12, 4, 1, 'Resim sıkıştırma');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (13, 4, 2, 'Veri tabanı yedekleme');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (14, 5, 0, 'color');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (15, 5, 1, 'font');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (16, 5, 2, 'margin');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (17, 6, 0, 'let');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (18, 6, 1, 'div');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (19, 6, 2, 'src');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (20, 7, 0, 'INSERT');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (21, 7, 1, 'SELECT');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (22, 7, 2, 'DELETE');

CREATE TABLE oylar (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    soru_id     INTEGER NOT NULL REFERENCES sorular(id),
    secenek_id  INTEGER NOT NULL REFERENCES secenekler(id),
    tarayici_id TEXT NOT NULL,
    zaman       TEXT NOT NULL,
    puan        INTEGER NOT NULL DEFAULT 0, -- bu oydan kazanılan puan (yanlış/anket = 0)
    UNIQUE (soru_id, tarayici_id)           -- Bir tarayıcı bir soruya sadece 1 oy verebilir
  );
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (1, 1, 2, 'ornek000000000000000000000000001', '2026-12-03 08:18:38', 0);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (2, 1, 2, 'ornek000000000000000000000000002', '2026-12-03 08:18:38', 0);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (3, 1, 2, 'ornek000000000000000000000000003', '2026-12-03 08:18:38', 0);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (4, 1, 3, 'ornek000000000000000000000000004', '2026-12-03 08:18:38', 0);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (5, 1, 2, 'ornek000000000000000000000000005', '2026-12-03 08:18:38', 0);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (6, 2, 5, 'ornek000000000000000000000000003', '2026-12-03 08:18:38', 100);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (7, 2, 5, 'ornek000000000000000000000000001', '2026-12-03 08:18:38', 95);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (8, 2, 6, 'ornek000000000000000000000000004', '2026-12-03 08:18:38', 0);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (9, 2, 5, 'ornek000000000000000000000000005', '2026-12-03 08:18:38', 90);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (10, 2, 7, 'ornek000000000000000000000000002', '2026-12-03 08:18:38', 0);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (11, 3, 9, 'ornek000000000000000000000000001', '2026-12-03 08:18:38', 0);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (12, 3, 10, 'ornek000000000000000000000000002', '2026-12-03 08:18:38', 0);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (13, 3, 9, 'ornek000000000000000000000000003', '2026-12-03 08:18:38', 0);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (14, 3, 8, 'ornek000000000000000000000000005', '2026-12-03 08:18:38', 0);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (15, 4, 11, 'ornek000000000000000000000000002', '2026-12-03 08:18:38', 100);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (16, 4, 11, 'ornek000000000000000000000000005', '2026-12-03 08:18:38', 95);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (17, 4, 11, 'ornek000000000000000000000000004', '2026-12-03 08:18:38', 90);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (18, 4, 12, 'ornek000000000000000000000000001', '2026-12-03 08:18:38', 0);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (19, 4, 11, 'ornek000000000000000000000000003', '2026-12-03 08:18:38', 85);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (20, 5, 14, 'ornek000000000000000000000000005', '2026-12-03 08:18:38', 100);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (21, 6, 17, 'ornek000000000000000000000000005', '2026-12-03 08:18:38', 100);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (22, 7, 21, 'ornek000000000000000000000000005', '2026-12-03 08:18:38', 100);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (23, 5, 14, 'ornek000000000000000000000000001', '2026-12-03 08:18:38', 95);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (24, 6, 17, 'ornek000000000000000000000000001', '2026-12-03 08:18:38', 95);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (25, 7, 20, 'ornek000000000000000000000000001', '2026-12-03 08:18:38', 0);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (26, 5, 14, 'ornek000000000000000000000000003', '2026-12-03 08:18:38', 90);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (27, 6, 18, 'ornek000000000000000000000000003', '2026-12-03 08:18:38', 0);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (28, 7, 21, 'ornek000000000000000000000000003', '2026-12-03 08:18:38', 95);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (29, 5, 16, 'ornek000000000000000000000000002', '2026-12-03 08:18:38', 0);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (30, 6, 17, 'ornek000000000000000000000000002', '2026-12-03 08:18:38', 90);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (31, 7, 21, 'ornek000000000000000000000000002', '2026-12-03 08:18:38', 90);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (32, 5, 14, 'ornek000000000000000000000000004', '2026-12-03 08:18:38', 85);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (33, 6, 17, 'ornek000000000000000000000000004', '2026-12-03 08:18:38', 85);
INSERT INTO oylar (id, soru_id, secenek_id, tarayici_id, zaman, puan) VALUES (34, 7, 21, 'ornek000000000000000000000000004', '2026-12-03 08:18:38', 85);

CREATE TABLE olaylar (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    oda_kod   TEXT,                         -- olay bir odayla ilgiliyse oda kodu
    tur       TEXT NOT NULL,                -- olayın türü (örn. "ogrenci-cikarildi")
    ayrinti   TEXT,
    ip        TEXT,
    zaman     TEXT NOT NULL
  );
INSERT INTO olaylar (id, oda_kod, tur, ayrinti, ip, zaman) VALUES (1, NULL, 'cok-yanlis-kod', 'son denenen kod: 1234', '10.0.0.99', '2026-12-03 08:18:38');
INSERT INTO olaylar (id, oda_kod, tur, ayrinti, ip, zaman) VALUES (2, '4821', 'ip-siniri', 'ad: Ayşe 2', '10.0.0.11', '2026-12-03 08:18:38');
INSERT INTO olaylar (id, oda_kod, tur, ayrinti, ip, zaman) VALUES (3, '4821', 'ogrenci-cikarildi', 'ad: Deneme', '10.0.0.20', '2026-12-03 08:18:38');

COMMIT;
