// server.js - Uygulamanın sunucusu.
// Görevi: sayfaları tarayıcıya göndermek, odaları ve soruları yönetmek,
// oyları veri tabanına kaydetmek ve Socket.IO ile anlık mesajları doğru odaya dağıtmak.

// 1) Kullanacağımız kütüphaneleri ve kendi dosyalarımızı projeye çağırıyoruz.
const express = require("express");          // Web sunucusu kütüphanesi
const http = require("http");                // Node.js'in kendi HTTP modülü (kurulum gerekmez)
const { Server } = require("socket.io");     // Anlık mesajlaşma kütüphanesi
const vt = require("./db");                  // Bizim veri tabanı dosyamız (vt = veri tabanı)

// 2) Sunucuyu oluşturuyoruz.
const app = express();                       // Express uygulaması
const server = http.createServer(app);       // Express'i bir HTTP sunucusunun içine koyuyoruz
const io = new Server(server);               // Socket.IO'yu aynı sunucuya bağlıyoruz

// Sunucunun çalışacağı kapı numarası (port). Tarayıcıda localhost:3000 yazacağız.
const PORT = 3000;

// 3) "public" klasöründeki dosyaları (html, css, js) tarayıcıya olduğu gibi gönder.
app.use(express.static("public"));

// Chart.js'in tarayıcı dosyasını kendi sunucumuzdan veriyoruz (internete gerek kalmasın).
// Tarayıcı "/kutuphane/chart.umd.min.js" isteyince node_modules içindeki dosya gönderilir.
app.use("/kutuphane", express.static("node_modules/chart.js/dist"));

// 4) Açık odaların CANLI durumu sunucunun hafızasında tutulur (hızlı erişim için).
//    Kalıcı kayıtlar (soru, oy, katılımcı, IP) ayrıca veri tabanına yazılır.
//    Yapısı şöyle:
//    odalar = {
//      "4821": {
//        id: 7,                                   // veri tabanındaki oda numarası
//        ogretmenId: "abc123",                    // öğretmenin bağlantı kimliği
//        katilimcilar: { "xyz789": { isim: "Ayşe", tarayiciId: "k3j..." } },
//        aktifSoru: { id: 12, metin: "...", secenekler: [{ id: 30, metin: "..." }] } // ya da null
//      }
//    }
const odalar = {};

// Daha önce kullanılmamış, 4 haneli (1000-9999 arası) rastgele bir kod üretir.
function yeniKodUret() {
  let kod;
  do {
    // Math.random() 0 ile 1 arası sayı verir. 9000 ile çarpıp 1000 ekleyince 1000-9999 olur.
    kod = String(Math.floor(1000 + Math.random() * 9000));
  } while (odalar[kod]); // Bu kodla açık bir oda varsa tekrar üret
  return kod;
}

// Bir odanın katılımcı listesini öğretmene gönderir. (IP gönderilmez!)
function listeyiGonder(kod) {
  const oda = odalar[kod];
  if (!oda) return;
  // Object.entries: { "id1": {...} } yapısını [["id1", {...}]] listesine çevirir.
  const liste = Object.entries(oda.katilimcilar).map(([id, kisi]) => ({ id, isim: kisi.isim }));
  io.to(oda.ogretmenId).emit("katilimci-listesi", liste);
}

// Aktif sorunun oy sayılarını veri tabanından okur ve
// öğretmene + o soruya OY VERMİŞ öğrencilere gönderir.
// Oy vermeyen öğrenciye sonuç hiç gönderilmez (başkalarının oyundan etkilenmesin).
function sonuclariGonder(kod) {
  const oda = odalar[kod];
  if (!oda || !oda.aktifSoru) return;

  const paket = { soruId: oda.aktifSoru.id, sonuclar: vt.sonuclar(oda.aktifSoru.id) };
  io.to(oda.ogretmenId).emit("sonuclar", paket);

  const oyVerenler = vt.oyVerenler(oda.aktifSoru.id);  // Oy vermiş tarayıcı kimlikleri
  for (const [ogrenciSoketId, kisi] of Object.entries(oda.katilimcilar)) {
    if (oyVerenler.includes(kisi.tarayiciId)) {
      io.to(ogrenciSoketId).emit("sonuclar", paket);
    }
  }
}

// Öğrenciye gönderilecek soru bilgisini hazırlar (daha önce oy verdiyse hangi seçeneği seçtiği de eklenir).
function ogrenciIcinSoru(soru, tarayiciId) {
  return {
    id: soru.id,
    metin: soru.metin,
    secenekler: soru.secenekler,
    verilenOy: vt.verilenOy(soru.id, tarayiciId) // oy vermediyse null
  };
}

// 5) Bir tarayıcı Socket.IO ile bağlandığında bu fonksiyon çalışır.
//    "socket" = o tarayıcıyla kurulan bağlantı.
io.on("connection", (socket) => {
  console.log("Bağlandı:", socket.id);

  // ---------- ÖĞRETMEN: ODA AÇ ----------
  // "cevap" bir geri dönüş fonksiyonudur: sonucu, isteği gönderen tarayıcıya iletir.
  socket.on("oda-ac", (cevap) => {
    const kod = yeniKodUret();
    const id = vt.odaOlustur(kod);    // Veri tabanına kaydet
    odalar[kod] = { id, ogretmenId: socket.id, katilimcilar: {}, aktifSoru: null };

    socket.data.rol = "ogretmen";     // Bu bağlantının kim olduğunu not ediyoruz
    socket.data.odaKodu = kod;
    socket.join(kod);                 // Socket.IO odasına gir

    console.log("Oda açıldı:", kod);
    cevap({ kod });                   // Kodu öğretmenin ekranına gönder
  });

  // ---------- ÖĞRENCİ: ODAYA KATIL ----------
  socket.on("odaya-katil", (bilgi, cevap) => {
    // Gelen veriyi temizle: baştaki/sondaki boşlukları sil.
    const kod = String(bilgi.kod || "").trim();
    const isim = String(bilgi.isim || "").trim();
    const tarayiciId = String(bilgi.tarayiciId || "");

    // Kontroller: hata varsa uyarı mesajıyla geri dön.
    if (bilgi.kvkkOnay !== true) return cevap({ hata: "Katılmak için aydınlatma metnini onaylamalısın." });
    if (isim === "") return cevap({ hata: "Lütfen adını yaz." });
    if (isim.length > 20) return cevap({ hata: "Ad en fazla 20 karakter olabilir." });
    if (!/^\d{4}$/.test(kod)) return cevap({ hata: "Oda kodu 4 rakamdan oluşmalı." });
    if (tarayiciId.length < 8 || tarayiciId.length > 64) return cevap({ hata: "Sayfayı yenileyip tekrar dene." });

    const oda = odalar[kod];
    if (!oda) return cevap({ hata: "Böyle bir oda yok. Kodu kontrol et." });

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

    // Aynı odada aynı isim varsa izin verme (öğretmen listede kimin kim olduğunu karıştırmasın).
    const isimler = Object.values(oda.katilimcilar).map((k) => k.isim.toLowerCase());
    if (isimler.includes(isim.toLowerCase())) {
      return cevap({ hata: "Bu ad odada zaten var. Başka bir ad dene." });
    }

    // Bağlanan cihazın IP adresi. Sadece veri tabanına yazılır, hiçbir ekranda gösterilmez.
    const ip = socket.handshake.address;

    // Her şey yolunda: öğrenciyi hafızaya ve veri tabanına ekle.
    oda.katilimcilar[socket.id] = { isim, tarayiciId };
    vt.katilimciEkle(oda.id, isim, tarayiciId, ip);
    socket.data.rol = "ogrenci";
    socket.data.odaKodu = kod;
    socket.data.tarayiciId = tarayiciId;
    socket.join(kod);

    console.log(isim, "odaya katıldı:", kod);
    cevap({ basarili: true, kod, isim });
    listeyiGonder(kod);             // Öğretmenin listesini güncelle

    // Odada şu an bir soru varsa, sonradan katılan öğrenci de görsün.
    if (oda.aktifSoru) {
      const soru = ogrenciIcinSoru(oda.aktifSoru, tarayiciId);
      socket.emit("yeni-soru", soru);
      // Bu soruya daha önce oy verdiyse (örneğin sayfayı yeniledi) grafiği de hemen göster.
      if (soru.verilenOy !== null) {
        socket.emit("sonuclar", { soruId: soru.id, sonuclar: vt.sonuclar(soru.id) });
      }
    }
  });

  // ---------- ÖĞRETMEN: SORU GÖNDER ----------
  socket.on("soru-gonder", (bilgi, cevap) => {
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];

    // Güvenlik: sadece o odanın öğretmeni soru gönderebilir.
    if (!oda || oda.ogretmenId !== socket.id) return cevap({ hata: "Önce oda açmalısın." });

    const metin = String(bilgi.metin || "").trim();
    // Boş seçenekleri at, kalanların boşluklarını temizle.
    const secenekler = (Array.isArray(bilgi.secenekler) ? bilgi.secenekler : [])
      .map((s) => String(s).trim())
      .filter((s) => s !== "");

    if (metin === "") return cevap({ hata: "Soru boş olamaz." });
    if (metin.length > 200) return cevap({ hata: "Soru en fazla 200 karakter olabilir." });
    if (secenekler.length < 2) return cevap({ hata: "En az 2 seçenek yazmalısın." });
    if (secenekler.length > 6) return cevap({ hata: "En fazla 6 seçenek olabilir." });
    if (secenekler.some((s) => s.length > 100)) return cevap({ hata: "Bir seçenek en fazla 100 karakter olabilir." });

    // Veri tabanına kaydet ve odanın aktif sorusu yap.
    oda.aktifSoru = vt.soruEkle(oda.id, metin, secenekler);
    console.log("Soru gönderildi:", kod, "-", metin);

    // Odadaki her öğrenciye soruyu gönder.
    // (Herkesin kendi tarayıcı kimliği farklı olduğu için tek tek gönderiyoruz.)
    for (const [ogrenciSoketId, kisi] of Object.entries(oda.katilimcilar)) {
      io.to(ogrenciSoketId).emit("yeni-soru", ogrenciIcinSoru(oda.aktifSoru, kisi.tarayiciId));
    }

    cevap({ basarili: true });
    sonuclariGonder(kod);           // Öğretmen ekranında sayılar 0'dan başlasın
  });

  // ---------- ÖĞRENCİ: OY VER ----------
  socket.on("oy-ver", (bilgi, cevap) => {
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];

    // Kontroller: öğrenci gerçekten odada mı, soru hâlâ aktif mi, seçenek bu soruya mı ait?
    if (!oda || !oda.katilimcilar[socket.id]) return cevap({ hata: "Odada değilsin." });
    const soru = oda.aktifSoru;
    if (!soru || soru.id !== bilgi.soruId) return cevap({ hata: "Bu soru artık aktif değil." });
    if (!soru.secenekler.some((s) => s.id === bilgi.secenekId)) return cevap({ hata: "Geçersiz seçenek." });

    // Veri tabanına yazmayı dene. Daha önce oy verdiyse UNIQUE kuralı yüzünden eklenmez.
    const kabul = vt.oyEkle(soru.id, bilgi.secenekId, socket.data.tarayiciId);
    if (!kabul) return cevap({ hata: "Bu soruya zaten oy verdin." });

    console.log(oda.katilimcilar[socket.id].isim, "oy verdi:", kod);
    cevap({ basarili: true });
    sonuclariGonder(kod);           // Öğretmen ekranındaki sayıları güncelle
  });

  // ---------- ÖĞRENCİ: ODADAN ÇIK ----------
  socket.on("odadan-cik", (cevap) => {
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];

    if (oda && oda.katilimcilar[socket.id]) {
      console.log(oda.katilimcilar[socket.id].isim, "odadan çıktı:", kod);
      delete oda.katilimcilar[socket.id];     // Listeden sil (verdiği oylar silinmez)
      listeyiGonder(kod);                     // Öğretmenin listesini güncelle
    }
    socket.leave(kod);
    socket.data.odaKodu = null;
    cevap({ basarili: true });
  });

  // ---------- ÖĞRETMEN: ÖĞRENCİYİ AT ----------
  socket.on("ogrenci-at", (ogrenciId) => {
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];

    // Güvenlik: sadece o odanın öğretmeni atabilir.
    if (!oda || oda.ogretmenId !== socket.id) return;
    if (!oda.katilimcilar[ogrenciId]) return;

    console.log(oda.katilimcilar[ogrenciId].isim, "odadan atıldı:", kod);
    delete oda.katilimcilar[ogrenciId];       // Listeden sil

    // Atılan öğrencinin bağlantısını bul, haber ver ve odadan çıkar.
    const ogrenciSoketi = io.sockets.sockets.get(ogrenciId);
    if (ogrenciSoketi) {
      ogrenciSoketi.emit("atildin");
      ogrenciSoketi.leave(kod);
      ogrenciSoketi.data.odaKodu = null;
    }
    listeyiGonder(kod);
  });

  // ---------- BAĞLANTI KOPUNCA ----------
  socket.on("disconnect", () => {
    console.log("Ayrıldı:", socket.id);
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];
    if (!oda) return;

    if (socket.data.rol === "ogretmen") {
      // Öğretmen çıkarsa oda kapanır, öğrencilere haber verilir.
      io.to(kod).emit("oda-kapandi");
      vt.odaKapat(oda.id);          // Kapanış zamanını kaydet (IP silme süresi buradan başlar)
      delete odalar[kod];
      console.log("Oda kapandı:", kod);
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
});
