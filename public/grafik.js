// grafik.js - Öğretmen ve öğrenci sayfalarının ORTAK grafik kodu.
// Chart.js kütüphanesini kullanarak oy sonuçlarını yatay çubuk grafik olarak çizer.
// Bu dosya, Chart.js dosyasından SONRA sayfaya eklenmelidir.

// Seçeneklerin başına yazılacak harfler (en fazla 6 seçenek).
const HARFLER = ["A", "B", "C", "D", "E", "F"];

// Her seçeneğin çubuğu için bir renk (sırayla kullanılır).
const RENKLER = ["#2f6fed", "#e8833a", "#2e9e5b", "#c94f7c", "#7a5af8", "#d4a72c"];

// Telefonda grafiğin yan yazıları çok uzamasın diye seçenek metnini kısaltır.
function kisalt(metin, enFazla) {
  return metin.length > enFazla ? metin.slice(0, enFazla - 1) + "…" : metin;
}

// Verilen <canvas> elemanının içine boş bir grafik oluşturur ve grafiği döndürür.
// (canvas = tarayıcının üzerine çizim yapılabilen alanı)
function grafikOlustur(canvas) {
  return new Chart(canvas, {
    type: "bar",                     // Çubuk grafik
    data: {
      labels: [],                    // Çubukların yazıları (A) Ankara (2) gibi)
      datasets: [{ data: [], backgroundColor: [], borderRadius: 6 }] // Çubukların uzunlukları ve renkleri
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
          ticks: { precision: 0 }    // Oy sayısı küsuratlı olamaz: 1, 2, 3...
        },
        y: {
          ticks: { font: { size: 14 } }
        }
      }
    }
  });
}

// Sunucudan gelen sonuçlarla grafiği günceller.
// sonuclar örneği: [{ id: 1, metin: "Ankara", sayi: 2 }, { id: 2, metin: "İstanbul", sayi: 1 }]
function grafigiGuncelle(grafik, sonuclar) {
  grafik.data.labels = sonuclar.map((s, sira) => HARFLER[sira] + ") " + kisalt(s.metin, 18) + " (" + s.sayi + ")");
  grafik.data.datasets[0].data = sonuclar.map((s) => s.sayi);
  grafik.data.datasets[0].backgroundColor = sonuclar.map((s, sira) => RENKLER[sira]);

  // Her seçenek için 48 piksel + eksen yazıları için 40 piksel yükseklik ver.
  grafik.canvas.parentNode.style.height = (sonuclar.length * 48 + 40) + "px";

  grafik.update();                   // Grafiği yeni verilerle yeniden çiz (animasyonlu)
}
