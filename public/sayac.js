// sayac.js - Öğretmen ve öğrenci sayfalarının ORTAK geri sayım kodu.
// Sunucudan gelen "kalan süre"yi (milisaniye) alır; ekrandaki sayıyı azaltır ve çubuğu kısaltır.
// Sayacın HTML yapısı:  <div class="sayac"> <span class="sayac-sayi"></span>
//                                          <span class="sayac-cubuk"><span></span></span> </div>

let sayacZamanlayicisi = null; // setInterval'in numarası (durdurmak için saklıyoruz)

// Sayacı başlatır.
// eleman:   sayacın HTML elemanı (class="sayac")
// kalanMs:  sunucunun söylediği kalan süre (milisaniye). null ise soru süresizdir.
// bitince:  süre 0 olunca çalışacak fonksiyon (isteğe bağlı)
// toplamMs: sorunun toplam süresi; çubuğun ne kadar dolu olacağını hesaplamak için (isteğe bağlı)
function sayaciBaslat(eleman, kalanMs, bitince, toplamMs) {
  sayaciDurdur(eleman);              // Önceki sorunun sayacı çalışıyorsa durdur
  if (kalanMs === null || kalanMs === undefined) return;  // Süresiz soru: sayaç gösterilmez

  // Bitiş anını KENDİ saatimize göre hesaplıyoruz.
  // (Telefonun saati yanlış olsa bile "şimdi + kalan süre" doğru sonuç verir.)
  const bitis = Date.now() + kalanMs;
  const toplam = toplamMs || kalanMs;  // Toplam bilinmiyorsa kalan süreyi tam kabul et
  const sayi = eleman.querySelector(".sayac-sayi");
  const cubuk = eleman.querySelector(".sayac-cubuk span");
  eleman.classList.remove("gizli");
  let oncekiSaniye = null;             // Ekrandaki son sayı (sayı değişince ses çalmak için)

  function guncelle() {
    const kalan = Math.max(bitis - Date.now(), 0);
    // Kalan saniye (yukarı yuvarlıyoruz: 0.3 saniye kaldıysa ekranda 1 yazsın).
    const kalanSaniye = Math.ceil(kalan / 1000);
    sayi.textContent = kalanSaniye;
    // Sayı değiştiyse ses fonksiyonuna haber ver. Bu fonksiyon sadece öğrenci sayfasında
    // (ses.js içinde) var; öğretmen sayfasında yok, orada ses çalmaz.
    if (kalanSaniye !== oncekiSaniye && typeof geriSayimSesi === "function") {
      geriSayimSesi(kalanSaniye);
    }
    oncekiSaniye = kalanSaniye;
    cubuk.style.width = (kalan / toplam) * 100 + "%";       // Çubuk kalan süre oranında dolu
    eleman.classList.toggle("az-kaldi", kalanSaniye <= 5);   // Son 5 saniyede kırmızı

    if (kalanSaniye === 0) {
      clearInterval(sayacZamanlayicisi);
      sayacZamanlayicisi = null;
      if (bitince) bitince();
    }
  }

  guncelle();                                      // Hemen bir kere yaz
  sayacZamanlayicisi = setInterval(guncelle, 250); // Sonra saniyede 4 kez güncelle (çubuk akıcı kısalsın)
}

// Sayacı durdurur ve gizler.
function sayaciDurdur(eleman) {
  clearInterval(sayacZamanlayicisi);
  sayacZamanlayicisi = null;
  eleman.classList.add("gizli");
  eleman.classList.remove("az-kaldi");
}
