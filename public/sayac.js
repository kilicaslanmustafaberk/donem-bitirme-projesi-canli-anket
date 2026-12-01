// sayac.js - Öğretmen ve öğrenci sayfalarının ORTAK geri sayım kodu.
// Sunucudan gelen "kalan süre"yi (milisaniye) alır ve ekrandaki sayacı her saniye azaltır.

let sayacZamanlayicisi = null; // setInterval'in numarası (durdurmak için saklıyoruz)

// Sayacı başlatır.
// eleman:   sayının yazılacağı HTML elemanı
// kalanMs:  sunucunun söylediği kalan süre (milisaniye). null ise soru süresizdir.
// bitince:  süre 0 olunca çalışacak fonksiyon (isteğe bağlı)
function sayaciBaslat(eleman, kalanMs, bitince) {
  sayaciDurdur(eleman);              // Önceki sorunun sayacı çalışıyorsa durdur
  if (kalanMs === null) return;      // Süresiz soru: sayaç gösterilmez

  // Bitiş anını KENDİ saatimize göre hesaplıyoruz.
  // (Telefonun saati yanlış olsa bile "şimdi + kalan süre" doğru sonuç verir.)
  const bitis = Date.now() + kalanMs;
  eleman.classList.remove("gizli");

  function guncelle() {
    // Kalan saniye (yukarı yuvarlıyoruz: 0.3 saniye kaldıysa ekranda 1 yazsın).
    const kalanSaniye = Math.max(Math.ceil((bitis - Date.now()) / 1000), 0);
    eleman.textContent = "⏱ " + kalanSaniye;
    eleman.classList.toggle("az-kaldi", kalanSaniye <= 5); // Son 5 saniyede kırmızı

    if (kalanSaniye === 0) {
      clearInterval(sayacZamanlayicisi);
      sayacZamanlayicisi = null;
      if (bitince) bitince();
    }
  }

  guncelle();                                    // Hemen bir kere yaz
  sayacZamanlayicisi = setInterval(guncelle, 250); // Sonra saniyede 4 kez kontrol et (akıcı görünsün)
}

// Sayacı durdurur ve gizler.
function sayaciDurdur(eleman) {
  clearInterval(sayacZamanlayicisi);
  sayacZamanlayicisi = null;
  eleman.classList.add("gizli");
  eleman.classList.remove("az-kaldi");
}
