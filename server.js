// server.js - Uygulamanın sunucusu.
// Görevi: sayfaları tarayıcıya göndermek, odaları yönetmek ve
// Socket.IO ile anlık mesajları doğru odaya dağıtmak.

// 1) Kullanacağımız kütüphaneleri projeye çağırıyoruz (require = "bunu getir").
const express = require("express");          // Web sunucusu kütüphanesi
const http = require("http");                // Node.js'in kendi HTTP modülü (kurulum gerekmez)
const { Server } = require("socket.io");     // Anlık mesajlaşma kütüphanesi

// 2) Sunucuyu oluşturuyoruz.
const app = express();                       // Express uygulaması
const server = http.createServer(app);       // Express'i bir HTTP sunucusunun içine koyuyoruz
const io = new Server(server);               // Socket.IO'yu aynı sunucuya bağlıyoruz

// Sunucunun çalışacağı kapı numarası (port). Tarayıcıda localhost:3000 yazacağız.
const PORT = 3000;

// 3) "public" klasöründeki dosyaları (html, css) tarayıcıya olduğu gibi gönder.
app.use(express.static("public"));

// 4) Açık odaları burada tutuyoruz (şimdilik sunucunun hafızasında).
//    Sunucu kapanınca odalar silinir. Parça 3'te veri tabanı gelecek.
//    Yapısı şöyle:
//    odalar = {
//      "4821": {
//        ogretmenId: "abc123",                    // öğretmenin bağlantı kimliği
//        katilimcilar: { "xyz789": "Ayşe", ... }   // bağlantı kimliği -> isim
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

// Bir odanın katılımcı listesini öğretmene gönderir.
function listeyiGonder(kod) {
  const oda = odalar[kod];
  if (!oda) return;
  // Object.entries: { "id1": "Ayşe" } yapısını [["id1", "Ayşe"]] listesine çevirir.
  const liste = Object.entries(oda.katilimcilar).map(([id, isim]) => ({ id, isim }));
  io.to(oda.ogretmenId).emit("katilimci-listesi", liste);
}

// 5) Bir tarayıcı Socket.IO ile bağlandığında bu fonksiyon çalışır.
//    "socket" = o tarayıcıyla kurulan bağlantı.
io.on("connection", (socket) => {
  console.log("Bağlandı:", socket.id);

  // ---------- ÖĞRETMEN: ODA AÇ ----------
  // "cevap" bir geri dönüş fonksiyonudur: sonucu, isteği gönderen tarayıcıya iletir.
  socket.on("oda-ac", (cevap) => {
    const kod = yeniKodUret();
    odalar[kod] = { ogretmenId: socket.id, katilimcilar: {} };

    socket.data.rol = "ogretmen";   // Bu bağlantının kim olduğunu not ediyoruz
    socket.data.odaKodu = kod;
    socket.join(kod);               // Socket.IO odasına gir

    console.log("Oda açıldı:", kod);
    cevap({ kod });                 // Kodu öğretmenin ekranına gönder
  });

  // ---------- ÖĞRENCİ: ODAYA KATIL ----------
  socket.on("odaya-katil", (bilgi, cevap) => {
    // Gelen veriyi temizle: baştaki/sondaki boşlukları sil.
    const kod = String(bilgi.kod || "").trim();
    const isim = String(bilgi.isim || "").trim();

    // Kontroller: hata varsa uyarı mesajıyla geri dön.
    if (isim === "") return cevap({ hata: "Lütfen adını yaz." });
    if (isim.length > 20) return cevap({ hata: "Ad en fazla 20 karakter olabilir." });
    if (!/^\d{4}$/.test(kod)) return cevap({ hata: "Oda kodu 4 rakamdan oluşmalı." });

    const oda = odalar[kod];
    if (!oda) return cevap({ hata: "Böyle bir oda yok. Kodu kontrol et." });

    // Aynı odada aynı isim varsa izin verme (öğretmen listede kimin kim olduğunu karıştırmasın).
    const isimler = Object.values(oda.katilimcilar).map((i) => i.toLowerCase());
    if (isimler.includes(isim.toLowerCase())) {
      return cevap({ hata: "Bu ad odada zaten var. Başka bir ad dene." });
    }

    // Her şey yolunda: öğrenciyi odaya ekle.
    oda.katilimcilar[socket.id] = isim;
    socket.data.rol = "ogrenci";
    socket.data.odaKodu = kod;
    socket.join(kod);

    console.log(isim, "odaya katıldı:", kod);
    cevap({ basarili: true, kod, isim });
    listeyiGonder(kod);             // Öğretmenin listesini güncelle
  });

  // ---------- ÖĞRETMEN: ÖĞRENCİYİ AT ----------
  socket.on("ogrenci-at", (ogrenciId) => {
    const kod = socket.data.odaKodu;
    const oda = odalar[kod];

    // Güvenlik: sadece o odanın öğretmeni atabilir.
    if (!oda || oda.ogretmenId !== socket.id) return;
    if (!oda.katilimcilar[ogrenciId]) return;

    console.log(oda.katilimcilar[ogrenciId], "odadan atıldı:", kod);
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
