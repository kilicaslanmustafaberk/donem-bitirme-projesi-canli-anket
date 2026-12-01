// server.js - Uygulamanın sunucusu.
// Görevi: tarayıcıya sayfayı göndermek ve Socket.IO ile anlık mesajları dağıtmak.

// 1) Kullanacağımız kütüphaneleri projeye çağırıyoruz (require = "bunu getir").
const express = require("express");          // Web sunucusu kütüphanesi
const http = require("http");                // Node.js'in kendi HTTP modülü (kurulum gerekmez)
const { Server } = require("socket.io");     // Anlık mesajlaşma kütüphanesi

// 2) Sunucuyu oluşturuyoruz.
const app = express();                       // Express uygulaması
const server = http.createServer(app);      // Express'i bir HTTP sunucusunun içine koyuyoruz
const io = new Server(server);               // Socket.IO'yu aynı sunucuya bağlıyoruz

// Sunucunun çalışacağı kapı numarası (port). Tarayıcıda localhost:3000 yazacağız.
const PORT = 3000;

// 3) "public" klasöründeki dosyaları (index.html gibi) tarayıcıya olduğu gibi gönder.
app.use(express.static("public"));

// 4) Bir tarayıcı Socket.IO ile bağlandığında bu fonksiyon çalışır.
//    "socket" = o tarayıcıyla kurulan bağlantı.
io.on("connection", (socket) => {
  console.log("Bir kullanıcı bağlandı. Kimlik:", socket.id);

  // Tarayıcıdan "mesaj" adında bir olay gelince:
  socket.on("mesaj", (metin) => {
    console.log("Gelen mesaj:", metin);

    // Mesajı bağlı olan HERKESE (gönderen dahil) geri yolla.
    io.emit("mesaj", metin);
  });

  // Tarayıcı kapanınca ya da bağlantı kopunca:
  socket.on("disconnect", () => {
    console.log("Bir kullanıcı ayrıldı. Kimlik:", socket.id);
  });
});

// 5) Sunucuyu başlat ve belirlediğimiz portu dinlemeye başla.
server.listen(PORT, () => {
  console.log("Sunucu çalışıyor: http://localhost:" + PORT);
});
