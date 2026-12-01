// ogrenci-test.js - Öğrenci sayfasının ÇOKLU SORU (TEST) bölümü.
// Bütün sorular tek sayfada alt alta gösterilir (optik form gibi). Öğrenci cevaplarını
// "Cevapları gönder"e basana kadar değiştirebilir. Cevaplar gösterilince her soru yeşil/kırmızı olur.
// Not: "socket", "HARFLER", "sayaciBaslat", "bekleme", "soruBolumu", "puanBolumu", "puanMuhru"
// gibi isimler index.html, grafik.js ve sayac.js içinde tanımlı; bu dosya onlardan SONRA yüklenir.

// ---------- SAYFADAKİ ELEMANLAR ----------
const testBolumu = document.getElementById("testBolumu");
const testSayacOgrenci = document.getElementById("testSayac");
const testIlerleme = document.getElementById("testIlerleme");
const testOzet = document.getElementById("testOzet");
const testMuhur = document.getElementById("testMuhur");
const testSorulariAlani = document.getElementById("testSorulariAlani");
const testGonderDugmesi = document.getElementById("testGonderDugmesi");
const testMesaj = document.getElementById("testMesaj");
const testHataOgrenci = document.getElementById("testHata");

// Ekrandaki test ve öğrencinin seçimleri.
let gosterilenTest = null;         // Sunucudan gelen test bilgisi
let secimlerim = {};               // { soruId: secenekId } - öğrencinin işaretledikleri
let testKilitli = false;           // Gönderdiyse, süre dolduysa ya da test bittiyse true

// ---------- TEST GELİNCE ----------
// Sunucu bu olayı 3 durumda gönderir: test başladı, sayfa yenilendi, cevaplar gösterildi.
// Hepsinde testi, gelen bilgiye göre baştan çiziyoruz.
socket.on("yeni-test", (test) => {
  gosterilenTest = test;
  secimlerim = { ...test.cevaplarim };        // { ... } = nesnenin kopyasını al
  testKilitli = test.gonderdi || test.kapandi;

  // Diğer ekranları gizle, test ekranını göster.
  bekleme.classList.add("gizli");
  soruBolumu.classList.add("gizli");
  testBolumu.classList.remove("gizli");
  if (!test.kapandi) puanBolumu.classList.add("gizli");   // Tablo sadece cevaplar gösterilince
  testHataOgrenci.textContent = "";

  sorulariCiz(test);
  ilerlemeyiGuncelle();

  if (test.kapandi) {
    sonucuGoster(test);
  } else {
    testOzet.classList.add("gizli");
    testMuhur.classList.add("gizli");
    testGonderDugmesi.classList.toggle("gizli", test.gonderdi);
    testMesaj.classList.remove("olumsuz");
    testMesaj.textContent = test.gonderdi
      ? "Cevapların gönderildi. Sonuçlar, süre bitince ya da öğretmen gösterince açıklanacak."
      : "";
    // Geri sayım. Süre bitince sunucu işaretlediklerini kendisi gönderir; biz sadece kilitleriz.
    sayaciBaslat(testSayacOgrenci, test.kalanMs, () => {
      if (!testKilitli) {
        testKilitli = true;
        dugmeleriKapat();
        testGonderDugmesi.classList.add("gizli");
        testMesaj.textContent = "Süre doldu. İşaretlediğin cevaplar gönderiliyor...";
      }
    }, test.sureMs);
  }
});

// Bütün soruları alt alta çizer. Her soru: başlık + optik form satırları.
function sorulariCiz(test) {
  testSorulariAlani.innerHTML = "";
  test.sorular.forEach((soru, soruSirasi) => {
    const blok = document.createElement("div");
    blok.className = "test-ogrenci-sorusu";

    const baslik = document.createElement("h3");
    const baslikMetni = document.createElement("span");
    baslikMetni.textContent = (soruSirasi + 1) + ". " + soru.metin;   // textContent: güvenli
    baslik.appendChild(baslikMetni);
    // Cevaplar gösterildiyse sorunun yanına kazanılan puanı yaz.
    if (test.kapandi && soru.kazanilanPuan > 0) {
      const puan = document.createElement("small");
      puan.textContent = "+" + soru.kazanilanPuan;
      baslik.appendChild(puan);
    }
    blok.appendChild(baslik);

    const secenekAlani = document.createElement("div");
    secenekAlani.className = "oy-dugmeleri";
    soru.secenekler.forEach((secenek, sira) => {
      const dugme = document.createElement("button");
      dugme.type = "button";
      const balon = document.createElement("span");
      balon.className = "balon";
      balon.innerHTML = "<span></span>";
      balon.firstChild.textContent = HARFLER[sira];
      const metin = document.createElement("span");
      metin.textContent = secenek.metin;
      dugme.appendChild(balon);
      dugme.appendChild(metin);
      dugme.dataset.secenekId = secenek.id;
      dugme.addEventListener("click", () => secenekSec(soru.id, secenek.id, secenekAlani));
      if (secimlerim[soru.id] === secenek.id) dugme.classList.add("secildi");
      if (testKilitli) dugme.disabled = true;

      // Cevaplar gösterildiyse: doğru seçenek yeşil, öğrencinin yanlışı kırmızı (+ küçük etiket).
      if (test.kapandi) {
        if (secenek.id === soru.dogruSecenekId) satirEtiketiEkle(dugme, "dogru", "Doğru cevap");
        else if (secenek.id === secimlerim[soru.id]) satirEtiketiEkle(dugme, "yanlis", "Senin cevabın");
      }
      secenekAlani.appendChild(dugme);
    });
    blok.appendChild(secenekAlani);
    testSorulariAlani.appendChild(blok);
  });
}

// ---------- SEÇENEK İŞARETLEME ----------
// Öğrenci bir seçeneğe dokununca: o sorudaki eski işareti kaldır, yenisini işaretle,
// sayacı güncelle ve taslağı sunucuya yaz (sayfa yenilenirse ya da süre biterse kaybolmasın).
function secenekSec(soruId, secenekId, secenekAlani) {
  if (testKilitli) return;
  secimlerim[soruId] = secenekId;
  secenekAlani.querySelectorAll("button").forEach((d) => {
    d.classList.toggle("secildi", Number(d.dataset.secenekId) === secenekId);
  });
  ilerlemeyiGuncelle();
  socket.emit("test-taslak", { testId: gosterilenTest.id, cevaplar: secimlerim });
}

// "7/10 cevaplandı" yazısını günceller.
function ilerlemeyiGuncelle() {
  const cevaplanan = Object.keys(secimlerim).length;
  testIlerleme.textContent = cevaplanan + "/" + gosterilenTest.sorular.length + " cevaplandı";
}

// Bütün seçenek düğmelerini kilitler.
function dugmeleriKapat() {
  testSorulariAlani.querySelectorAll("button").forEach((d) => (d.disabled = true));
}

// ---------- CEVAPLARI GÖNDER ----------
testGonderDugmesi.addEventListener("click", () => {
  const bosSayisi = gosterilenTest.sorular.length - Object.keys(secimlerim).length;
  if (bosSayisi > 0 && !confirm(bosSayisi + " soru boş. Yine de gönderilsin mi?")) return;

  testHataOgrenci.textContent = "";
  testGonderDugmesi.disabled = true;     // Sunucu cevap verene kadar tekrar basılmasın
  socket.emit("testi-gonder", { testId: gosterilenTest.id, cevaplar: secimlerim }, (cevap) => {
    testGonderDugmesi.disabled = false;
    if (cevap.hata) {
      testHataOgrenci.textContent = cevap.hata;
      return;
    }
    testKilitli = true;
    dugmeleriKapat();
    testGonderDugmesi.classList.add("gizli");
    testMesaj.textContent = "Cevapların gönderildi. Sonuçlar, süre bitince ya da öğretmen gösterince açıklanacak.";
  });
});

// ---------- SONUÇ ----------
// Cevaplar gösterilince: "8/10 doğru", toplam puan mührü ve mesaj.
function sonucuGoster(test) {
  sayaciDurdur(testSayacOgrenci);
  testGonderDugmesi.classList.add("gizli");

  const dogruSayisi = test.sorular.filter((s) => secimlerim[s.id] === s.dogruSecenekId).length;
  const toplamPuan = test.sorular.reduce((toplam, s) => toplam + s.kazanilanPuan, 0);

  testOzet.textContent = dogruSayisi + "/" + test.sorular.length + " doğru";
  testOzet.classList.remove("gizli");
  testMuhur.textContent = "+" + toplamPuan;
  testMuhur.classList.toggle("gizli", toplamPuan === 0);

  const cevapladigim = Object.keys(secimlerim).length;
  testMesaj.classList.toggle("olumsuz", toplamPuan === 0);
  testMesaj.textContent = cevapladigim === 0
    ? "Bu teste cevap vermedin."
    : "Bu testten " + toplamPuan + " puan kazandın.";
  testIlerleme.textContent = "Test bitti";
}
