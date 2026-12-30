// grafik.js - Öğretmen, öğrenci ve projeksiyon sayfalarının ORTAK sonuç grafiği.
// Yazıları (harf, seçenek, "17 kişi (%65)", "✓ Doğru cevap") HTML listesi olarak yazarız:
// ekran okuyucu da okuyabilsin. Çubukları Chart.js, listenin üstündeki saydam katmana çizer.
// Bu dosya, Chart.js dosyasından SONRA sayfaya eklenmelidir.

// Seçeneklerin başına yazılacak harfler (en fazla 6 seçenek).
const HARFLER = ["A", "B", "C", "D", "E", "F"];

// Bu sayfada oluşturulan grafikler (tema değişince hepsini yeniden boyamak için).
const grafikler = [];

// stil.css'teki bir renk değişkeninin o anki değerini okur. Örnek: renkOku("--ana") → "#0B2346"
function renkOku(degisken) {
  return getComputedStyle(document.documentElement).getPropertyValue(degisken).trim();
}

// Verilen kutunun (class="grafik-kutusu") içine boş liste + boş Chart.js grafiği koyar.
function grafikOlustur(kutu) {
  const liste = document.createElement("ol");
  const katman = document.createElement("div");
  katman.className = "grafik-cubuklari";
  katman.setAttribute("aria-hidden", "true");   // Çubuklar süs: aynı bilgi listede yazıyor
  const canvas = document.createElement("canvas");
  katman.appendChild(canvas);
  kutu.replaceChildren(liste, katman);

  const hareketAz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const grafik = new Chart(canvas, {
    type: "bar",
    data: { labels: [], datasets: [{ data: [], backgroundColor: [], borderRadius: 99, borderSkipped: false }] },
    options: {
      indexAxis: "y",                                  // Çubuklar yatay
      responsive: true,                                // Ekran boyutu değişince grafik de değişsin
      maintainAspectRatio: false,                      // Yüksekliği biz veriyoruz (satır sayısı × satır boyu)
      animation: hareketAz ? false : { duration: 400 },
      events: [],                                      // Fareyle etkileşim yok
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: { x: { display: false, min: 0, max: 1 }, y: { display: false } }   // Eksen yok, sayılar listede
    }
  });
  grafikler.push(grafik);
  grafik.kutu = kutu;
  grafik.liste = liste;
  return grafik;
}

// Sunucudan gelen sonuçlarla grafiği günceller.
// sonuclar örneği: [{ id: 1, metin: "Ankara", sayi: 2 }, { id: 2, metin: "İstanbul", sayi: 1 }]
// dogruSecenekId: cevap açıklandıysa doğru seçeneğin id'si, değilse null.
function grafigiGuncelle(grafik, sonuclar, dogruSecenekId = null) {
  grafik.sonVeri = { sonuclar, dogruSecenekId };       // Tema değişince yeniden çizmek için sakla
  const toplam = sonuclar.reduce((t, s) => t + s.sayi, 0);

  // 1) YAZILAR
  grafik.liste.replaceChildren(...sonuclar.map((s, sira) => {
    const dogruMu = s.id === dogruSecenekId;
    const satir = document.createElement("li");
    satir.classList.toggle("dogru", dogruMu);
    const balon = document.createElement("span");
    balon.className = "balon";
    const harf = document.createElement("span");
    harf.textContent = HARFLER[sira];
    balon.appendChild(harf);
    const metin = document.createElement("span");
    metin.className = "grafik-metni";
    metin.textContent = s.metin;                       // textContent: HTML kodu çalışmaz, güvenli
    metin.title = s.metin;                             // Kısaltıldıysa fareyle üstüne gelince tamamı görünür
    const sayi = document.createElement("span");
    sayi.className = "grafik-sayisi";
    if (dogruMu) {
      const isaret = document.createElement("b");
      isaret.className = "grafik-dogru";
      isaret.textContent = "✓ Doğru cevap ";
      sayi.appendChild(isaret);
    }
    const yuzde = toplam === 0 ? 0 : Math.round((s.sayi / toplam) * 100);
    sayi.appendChild(document.createTextNode(s.sayi + " kişi (%" + yuzde + ")"));
    satir.append(balon, metin, sayi);
    return satir;
  }));
  grafik.kutu.classList.toggle("cok", sonuclar.length > 4);   // Projeksiyonda satırlar alçalsın

  // 2) ÇUBUKLAR
  cubuklariCiz(grafik);
}

// Çubukları listenin satırlarına denk gelecek şekilde çizer.
function cubuklariCiz(grafik) {
  const { sonuclar, dogruSecenekId } = grafik.sonVeri;
  const satirBoyu = grafik.liste.firstChild ? grafik.liste.firstChild.offsetHeight : 0;
  if (satirBoyu === 0) return;                         // Grafik şu an gizli: görününce yeniden çizilir

  const veri = grafik.data.datasets[0];
  grafik.data.labels = sonuclar.map((s) => s.id);
  veri.data = sonuclar.map((s) => s.sayi || null);     // 0 oy = hiç çubuk çizme
  veri.backgroundColor = sonuclar.map((s) => renkOku(s.id === dogruSecenekId ? "--dogru" : "--ana"));
  veri.barThickness = satirBoyu * 0.14;
  // Çubuğun tamamı = bütün oylar (yani uzunluk, yüzdeyi gösterir).
  grafik.options.scales.x.max = Math.max(sonuclar.reduce((t, s) => t + s.sayi, 0), 1);

  const katman = grafik.canvas.parentNode;
  const boy = satirBoyu * sonuclar.length + "px";
  if (katman.style.height !== boy) {
    katman.style.height = boy;
    grafik.resize();                                   // Kutu boyu değişti: Chart.js yeniden ölçsün
  }
  grafik.update();
}

// Artık kullanılmayan bir grafiği siler (yeni test başlayınca eskisi için).
function grafigiSil(grafik) {
  grafik.destroy();
  grafikler.splice(grafikler.indexOf(grafik), 1);
}

// Tema ya da pencere boyu değişince bütün çubukları yenile.
function hepsiniYenile() {
  grafikler.forEach((grafik) => { if (grafik.sonVeri) cubuklariCiz(grafik); });
}
document.addEventListener("temadegisti", hepsiniYenile);
window.addEventListener("resize", hepsiniYenile);
