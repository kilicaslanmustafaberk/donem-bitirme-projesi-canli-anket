-- Canlı Anket: örnek veri tabanı (tablo yapıları + uydurma demo verisi)
-- Gerçek öğrenci verisi DEĞİLDİR: isimler, IP adresleri (10.0.0.x) ve tarayıcı kimlikleri uydurmadır.
-- Demo: 1 oturum (oda kodu 4821), 5 öğrenci, 1 anket + 1 yarışma + 1 açık uçlu soru, 3 soruluk 1 test,
--       3 hazır soru, 2 güvenlik olayı.
-- Kayıtlar uygulamanın kendi kodu (db.js) ile oluşturuldu; puanlar doğru cevap sırasına göre 100, 95, 90 ...
-- Yükleme: sqlite3 ornek.db < veritabani-ornek.sql  (ya da DB Browser for SQLite: File > Import > Database from SQL file)
--
-- Kim, hangi soruya ne cevap verdi (okunaklı liste, dosyanın sonundaki görünüm):
--   SELECT * FROM okunakli_cevaplar;

PRAGMA foreign_keys = OFF;
BEGIN TRANSACTION;

CREATE TABLE oturumlar (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  kod         TEXT NOT NULL,              -- 4 haneli kod (zamanla tekrar kullanılabilir)
  acilis      TEXT NOT NULL,
  kapanis     TEXT,                       -- kapanış zamanı (açıksa boş)
  saklama_gun INTEGER NOT NULL            -- adlar kaç gün saklanır (eski oturumlar 14, yeniler 180)
);
INSERT INTO oturumlar (id, kod, acilis, kapanis, saklama_gun) VALUES (1, '4821', '2026-12-31 08:00:00', '2026-12-31 08:40:00', 180);

CREATE TABLE katilimcilar (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  oturum_id   INTEGER NOT NULL REFERENCES oturumlar(id),
  isim        TEXT NOT NULL,
  tarayici_id TEXT,                       -- kopan öğrenci aynı kişi olarak dönsün diye (14 gün sonra silinir)
  ip          TEXT,                       -- 14 gün sonra silinir, ekranda gösterilmez
  cihaz       TEXT,                       -- "Android / Chrome" gibi (14 gün sonra silinir)
  katilma     TEXT NOT NULL,
  UNIQUE (oturum_id, tarayici_id)
);
INSERT INTO katilimcilar (id, oturum_id, isim, tarayici_id, ip, cihaz, katilma) VALUES (1, 1, 'Ayşe Yılmaz', 'ornek000000000000000000000000001', '10.0.0.11', 'Android / Chrome', '2026-12-31 08:02:00');
INSERT INTO katilimcilar (id, oturum_id, isim, tarayici_id, ip, cihaz, katilma) VALUES (2, 1, 'Mehmet Demir', 'ornek000000000000000000000000002', '10.0.0.12', 'iOS / Safari', '2026-12-31 08:02:00');
INSERT INTO katilimcilar (id, oturum_id, isim, tarayici_id, ip, cihaz, katilma) VALUES (3, 1, 'Zeynep Kaya', 'ornek000000000000000000000000003', '10.0.0.13', 'Android / Samsung Internet', '2026-12-31 08:02:00');
INSERT INTO katilimcilar (id, oturum_id, isim, tarayici_id, ip, cihaz, katilma) VALUES (4, 1, 'Can Öztürk', 'ornek000000000000000000000000004', '10.0.0.14', 'iOS / Safari', '2026-12-31 08:02:00');
INSERT INTO katilimcilar (id, oturum_id, isim, tarayici_id, ip, cihaz, katilma) VALUES (5, 1, 'Elif Şahin', 'ornek000000000000000000000000005', '10.0.0.15', 'Windows / Edge', '2026-12-31 08:02:00');

CREATE TABLE sorular (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  metin   TEXT NOT NULL,
  tur     TEXT NOT NULL CHECK (tur IN ('coktan', 'acik')),   -- çoktan seçmeli ya da açık uçlu
  zaman   TEXT NOT NULL
);
INSERT INTO sorular (id, metin, tur, zaman) VALUES (1, 'HTML''de en büyük başlık etiketi hangisidir?', 'coktan', '2026-12-31 08:10:00');
INSERT INTO sorular (id, metin, tur, zaman) VALUES (2, 'HTTP''nin güvenli hali hangisidir?', 'coktan', '2026-12-31 08:10:00');
INSERT INTO sorular (id, metin, tur, zaman) VALUES (3, 'Web sitelerinde en çok neye dikkat edersin?', 'acik', '2026-12-31 08:10:00');
INSERT INTO sorular (id, metin, tur, zaman) VALUES (4, 'Bugünkü dersin hızı nasıldı?', 'coktan', '2026-12-31 08:10:00');
INSERT INTO sorular (id, metin, tur, zaman) VALUES (5, 'Bu derste en çok hangi konuyu sevdin?', 'acik', '2026-12-31 08:10:00');
INSERT INTO sorular (id, metin, tur, zaman) VALUES (6, 'CSS''te yazı rengini hangi özellik belirler?', 'coktan', '2026-12-31 08:10:00');
INSERT INTO sorular (id, metin, tur, zaman) VALUES (7, 'JavaScript''te değişken tanımlayan anahtar kelime hangisidir?', 'coktan', '2026-12-31 08:10:00');
INSERT INTO sorular (id, metin, tur, zaman) VALUES (8, 'SQL''de veri okuma komutu hangisidir?', 'coktan', '2026-12-31 08:10:00');

CREATE TABLE secenekler (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  soru_id  INTEGER NOT NULL REFERENCES sorular(id),
  sira     INTEGER NOT NULL,              -- 0 = A, 1 = B, ...
  metin    TEXT NOT NULL
);
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (1, 1, 0, '<h6>');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (2, 1, 1, '<h1>');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (3, 1, 2, '<head>');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (4, 1, 3, '<title>');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (5, 2, 0, 'FTP');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (6, 2, 1, 'HTTPS');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (7, 2, 2, 'SMTP');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (8, 4, 0, 'Çok hızlı');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (9, 4, 1, 'Tam iyi');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (10, 4, 2, 'Yavaş');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (11, 6, 0, 'color');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (12, 6, 1, 'font');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (13, 6, 2, 'margin');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (14, 7, 0, 'let');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (15, 7, 1, 'div');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (16, 7, 2, 'src');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (17, 8, 0, 'INSERT');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (18, 8, 1, 'SELECT');
INSERT INTO secenekler (id, soru_id, sira, metin) VALUES (19, 8, 2, 'DELETE');

CREATE TABLE hazir_sorular (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  soru_id          INTEGER NOT NULL UNIQUE REFERENCES sorular(id),   -- aynı soru listede bir kez
  dogru_secenek_id INTEGER REFERENCES secenekler(id),                -- dosyada yazıyorsa
  zaman            TEXT NOT NULL
);
INSERT INTO hazir_sorular (id, soru_id, dogru_secenek_id, zaman) VALUES (1, 1, 2, '2026-12-31 08:10:00');
INSERT INTO hazir_sorular (id, soru_id, dogru_secenek_id, zaman) VALUES (2, 2, 6, '2026-12-31 08:10:00');
INSERT INTO hazir_sorular (id, soru_id, dogru_secenek_id, zaman) VALUES (3, 3, NULL, '2026-12-31 08:10:00');

CREATE TABLE testler (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  oturum_id INTEGER NOT NULL REFERENCES oturumlar(id),
  zaman     TEXT NOT NULL,
  sure_sn   INTEGER                       -- toplam süre, saniye (süresizse boş)
);
INSERT INTO testler (id, oturum_id, zaman, sure_sn) VALUES (1, 1, '2026-12-31 08:10:00', 90);

CREATE TABLE oturum_sorulari (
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
INSERT INTO oturum_sorulari (id, oturum_id, soru_id, test_id, puanli, dogru_secenek_id, sure_sn, gosterildi, zaman) VALUES (1, 1, 4, NULL, 0, NULL, NULL, 1, '2026-12-31 08:10:00');
INSERT INTO oturum_sorulari (id, oturum_id, soru_id, test_id, puanli, dogru_secenek_id, sure_sn, gosterildi, zaman) VALUES (2, 1, 1, NULL, 1, 2, 30, 1, '2026-12-31 08:10:00');
INSERT INTO oturum_sorulari (id, oturum_id, soru_id, test_id, puanli, dogru_secenek_id, sure_sn, gosterildi, zaman) VALUES (3, 1, 5, NULL, 0, NULL, 60, 1, '2026-12-31 08:10:00');
INSERT INTO oturum_sorulari (id, oturum_id, soru_id, test_id, puanli, dogru_secenek_id, sure_sn, gosterildi, zaman) VALUES (4, 1, 6, 1, 1, 11, NULL, 1, '2026-12-31 08:10:00');
INSERT INTO oturum_sorulari (id, oturum_id, soru_id, test_id, puanli, dogru_secenek_id, sure_sn, gosterildi, zaman) VALUES (5, 1, 7, 1, 1, 14, NULL, 1, '2026-12-31 08:10:00');
INSERT INTO oturum_sorulari (id, oturum_id, soru_id, test_id, puanli, dogru_secenek_id, sure_sn, gosterildi, zaman) VALUES (6, 1, 8, 1, 1, 18, NULL, 1, '2026-12-31 08:10:00');

CREATE TABLE cevaplar (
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
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (1, 1, 1, 9, NULL, 3200, 0, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (2, 1, 2, 9, NULL, 4650, 0, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (3, 1, 3, 9, NULL, 6100, 0, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (4, 1, 4, 10, NULL, 7550, 0, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (5, 1, 5, 9, NULL, 9000, 0, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (6, 2, 3, 2, NULL, 3200, 100, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (7, 2, 1, 2, NULL, 4650, 95, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (8, 2, 4, 3, NULL, 6100, 0, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (9, 2, 5, 2, NULL, 7550, 90, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (10, 2, 2, 4, NULL, 9000, 0, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (11, 3, 1, NULL, 'Socket.IO ile anlık mesajlaşmayı sevdim.', 3200, 0, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (12, 3, 3, NULL, 'CSS ile renkleri değiştirmek.', 4650, 0, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (13, 3, 5, NULL, 'Veri tabanı sorguları', 6100, 0, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (14, 4, 5, 11, NULL, 3200, 100, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (15, 4, 1, 11, NULL, 4650, 95, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (16, 4, 3, 11, NULL, 6100, 90, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (17, 4, 2, 13, NULL, 7550, 0, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (18, 4, 4, 11, NULL, 9000, 85, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (19, 5, 5, 14, NULL, 3200, 100, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (20, 5, 1, 14, NULL, 4650, 95, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (21, 5, 3, 15, NULL, 6100, 0, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (22, 5, 2, 14, NULL, 7550, 90, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (23, 5, 4, 14, NULL, 9000, 85, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (24, 6, 5, 18, NULL, 3200, 100, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (25, 6, 1, 17, NULL, 4650, 0, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (26, 6, 3, 18, NULL, 6100, 95, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (27, 6, 2, 18, NULL, 7550, 90, '2026-12-31 08:10:00');
INSERT INTO cevaplar (id, oturum_soru_id, katilimci_id, secenek_id, metin, sure_ms, puan, zaman) VALUES (28, 6, 4, 18, NULL, 9000, 85, '2026-12-31 08:10:00');

CREATE TABLE olaylar (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  oda_kod   TEXT,                         -- olay bir odayla ilgiliyse oda kodu
  tur       TEXT NOT NULL,                -- olayın türü (örn. "ogrenci-cikarildi")
  ayrinti   TEXT,
  ip        TEXT,
  zaman     TEXT NOT NULL
);
INSERT INTO olaylar (id, oda_kod, tur, ayrinti, ip, zaman) VALUES (1, NULL, 'cok-yanlis-kod', 'son denenen kod: 1234', '10.0.0.99', '2026-12-31 08:10:00');
INSERT INTO olaylar (id, oda_kod, tur, ayrinti, ip, zaman) VALUES (2, '4821', 'ip-siniri', 'ad: Ayşe İki', '10.0.0.11', '2026-12-31 08:10:00');

-- Görünüm (VIEW) = kayıtlı sorgu. Numaraları ada ve yazıya çevirip cevapları tek listede gösterir.
-- Veri kopyalamaz, her açılışta tablolardan okur. DB Browser'da elle bakmak içindir, uygulama kullanmaz.
CREATE VIEW okunakli_cevaplar AS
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

COMMIT;
