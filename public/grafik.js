// grafik.js - Öğretmen ve öğrenci sayfalarının ORTAK kodu:
// Chart.js ile sonuç grafiği + puan tablosu satırı.
// Bu dosya, Chart.js dosyasından SONRA sayfaya eklenmelidir.

// Seçeneklerin başına yazılacak harfler (en fazla 6 seçenek).
const HARFLER = ["A", "B", "C", "D", "E", "F"];

// Bu sayfada oluşturulan grafikler (tema değişince hepsini yeniden boyamak için).
const grafikler = [];

// stil.css'teki bir renk değişkeninin o anki değerini okur. Örnek: renkOku("--cizgi") → "#DCE3EB"
function renkOku(degisken) {
  return getComputedStyle(document.documentElement).getPropertyValue(degisken).trim();
}

// Telefonda grafiğin yan yazıları çok uzamasın diye seçenek metnini kısaltır.
function kisalt(metin, enFazla) {
  return metin.length > enFazla ? metin.slice(0, enFazla - 1) + "…" : metin;
}

// Grafiğin yazı ve çizgi renklerini o anki temaya göre ayarlar.
function grafikRenkleriniAyarla(grafik) {
  const yazi = renkOku("--yazi");
  const cizgi = renkOku("--cizgi");
  grafik.options.scales.x.ticks.color = yazi;
  grafik.options.scales.y.ticks.color = yazi;
  grafik.options.scales.x.grid.color = cizgi;
  grafik.options.scales.y.grid.color = cizgi;
}

// Verilen <canvas> elemanının içine boş bir grafik oluşturur ve grafiği döndürür.
// (canvas = tarayıcının üzerine çizim yapılabilen alanı)
function grafikOlustur(canvas) {
  const grafik = new Chart(canvas, {
    type: "bar",                     // Çubuk grafik
    data: {
      labels: [],                    // Çubukların yazıları ("A  Ankara (2)" gibi)
      datasets: [{ data: [], backgroundColor: [], borderRadius: 4, barPercentage: 0.8 }]
    },
    options: {
      indexAxis: "y",                // Çubuklar yatay olsun (telefonda uzun yazılar daha rahat sığar)
      responsive: true,              // Ekran boyutu değişince grafik de büyüsün/küçülsün
      maintainAspectRatio: false,    // Yüksekliği biz belirleyeceğiz (seçenek sayısına göre)
      animation: { duration: 400 },  // Çubuklar 0.4 saniyede kayarak büyüsün
      plugins: {
        legend: { display: false }   // Üstteki açıklama kutusunu gizle (tek veri seti var)
      },
      scales: {
        x: {
          beginAtZero: true,         // Sayılar 0'dan başlasın
          ticks: { precision: 0, font: { family: "Lexend" } },  // Oy sayısı küsuratlı olamaz
          grid: {}
        },
        y: {
          ticks: { font: { family: "Lexend", size: 14 } },
          grid: { display: false }
        }
      }
    }
  });
  grafikRenkleriniAyarla(grafik);
  grafikler.push(grafik);
  return grafik;
}

// Sunucudan gelen sonuçlarla grafiği günceller.
// sonuclar örneği: [{ id: 1, metin: "Ankara", sayi: 2 }, { id: 2, metin: "İstanbul", sayi: 1 }]
// dogruSecenekId: soru kapandıysa doğru seçeneğin id'si (o çubuk yeşil olur), değilse null.
function grafigiGuncelle(grafik, sonuclar, dogruSecenekId = null) {
  // Son çizilen bilgileri sakla (tema değişince aynı verilerle yeniden boyamak için).
  grafik.sonVeri = { sonuclar, dogruSecenekId };

  const cubukRengi = renkOku("--grafik-cubuk");
  const dogruRengi = renkOku("--dogru");

  grafik.data.labels = sonuclar.map((s, sira) => HARFLER[sira] + "  " + kisalt(s.metin, 18) + " (" + s.sayi + ")");
  grafik.data.datasets[0].data = sonuclar.map((s) => s.sayi);
  grafik.data.datasets[0].backgroundColor = sonuclar.map((s) => (s.id === dogruSecenekId ? dogruRengi : cubukRengi));

  // Her seçenek için 46 piksel + eksen yazıları için 40 piksel yükseklik ver.
  const yeniYukseklik = (sonuclar.length * 46 + 40) + "px";
  if (grafik.canvas.parentNode.style.height !== yeniYukseklik) {
    grafik.canvas.parentNode.style.height = yeniYukseklik;
    grafik.resize();                 // Kutu boyu değişti: grafiğe yeni boyu ölçmesini söyle
  }

  grafik.update();                   // Grafiği yeni verilerle yeniden çiz (animasyonlu)
}

// Artık kullanılmayan bir grafiği siler (yeni test başlayınca eski testin grafikleri için).
function grafigiSil(grafik) {
  grafik.destroy();                                  // Chart.js'in kendi temizleme fonksiyonu
  grafikler.splice(grafikler.indexOf(grafik), 1);    // Tema listesinden de çıkar
}

// Tema değişince (tema.js haber verir) bütün grafiklerin renklerini yenile.
document.addEventListener("temadegisti", () => {
  grafikler.forEach((grafik) => {
    grafikRenkleriniAyarla(grafik);
    if (grafik.sonVeri) {
      grafigiGuncelle(grafik, grafik.sonVeri.sonuclar, grafik.sonVeri.dogruSecenekId);
    } else {
      grafik.update();
    }
  });
});

// Puan tablosunun bir satırını oluşturur (öğretmen ve öğrenci aynı görünümü kullanır):
//  (1)  Zeynep                      195 puan
// kisi örneği: { sira: 1, isim: "Zeynep", puan: 195 }
function puanSatiriOlustur(kisi) {
  const satir = document.createElement("li");
  if (kisi.sira === 1 && kisi.puan > 0) satir.classList.add("birinci");  // Birinci altın yuvarlak alır

  const sira = document.createElement("span");
  sira.className = "sira";
  sira.textContent = kisi.sira;

  const ad = document.createElement("span");
  ad.textContent = kisi.isim;                // textContent: HTML kodu çalıştırılmaz, güvenli

  const puan = document.createElement("b");
  puan.textContent = kisi.puan + " puan";

  satir.appendChild(sira);
  satir.appendChild(ad);
  satir.appendChild(puan);
  return satir;
}
