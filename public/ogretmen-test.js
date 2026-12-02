// ogretmen-test.js - Öğretmen sayfasının ÇOKLU SORU (TEST) bölümü.
// Öğretmen birden fazla soru yazar, her birinin doğru cevabını işaretler ve testi başlatır.
// Öğrenciler soruları tek sayfada çözüp "Cevapları gönder"e basar; öğretmen canlı durumu görür.
// Not: "socket", "HARFLER", "grafikOlustur", "sayaciBaslat" gibi isimler ogretmen.html,
// grafik.js ve sayac.js içinde tanımlı; bu dosya onlardan SONRA yüklenir.

// ---------- SAYFADAKİ ELEMANLAR ----------
const hizliSekme = document.getElementById("hizliSekme");
const testSekme = document.getElementById("testSekme");
const hizliSoruFormu = document.getElementById("soruFormu");
const testFormu = document.getElementById("testFormu");
const testSorulari = document.getElementById("testSorulari");
const testSoruEkleDugmesi = document.getElementById("testSoruEkleDugmesi");
const testSureKutusu = document.getElementById("testSureKutusu");
const testSuresizIsareti = document.getElementById("testSuresizIsareti");
const testHata = document.getElementById("testHata");
const testSayac = document.getElementById("testSayac");
const testBaslik = document.getElementById("testBaslik");
const testGonderen = document.getElementById("testGonderen");
const testBitirDugmesi = document.getElementById("testBitirDugmesi");
const testGrafikleri = document.getElementById("testGrafikleri");

const EN_FAZLA_TEST_SORUSU = 30;
const SORU_BASINA_SANIYE = 30;     // Varsayılan süre: soru sayısı × 30 saniye

// Aktif testin bilgileri (sunucudan gelen) ve her sorunun grafiği.
let aktifTestBilgisi = null;       // { testId, sorular: [{ id, metin, secenekler, dogruSecenekId }] }
let testKapandi = false;
let testGrafikListesi = [];        // Her soru için bir Chart.js grafiği (soru sırasıyla)
let sureElleDegisti = false;       // Öğretmen süreyi kendisi yazdıysa otomatik güncellemeyi bırak
let soruSayaci = 0;                // Her soru bloğuna benzersiz numara (radio grupları karışmasın)

// ---------- SEKMELER ----------
// "Hızlı soru" ve "Test" formları arasında geçiş yapar.
function sekmeSec(testMi) {
  hizliSoruFormu.classList.toggle("gizli", testMi);
  testFormu.classList.toggle("gizli", !testMi);
  hizliSekme.classList.toggle("secili", !testMi);
  testSekme.classList.toggle("secili", testMi);
  hizliSekme.setAttribute("aria-selected", String(!testMi));
  testSekme.setAttribute("aria-selected", String(testMi));
}
hizliSekme.addEventListener("click", () => sekmeSec(false));
testSekme.addEventListener("click", () => sekmeSec(true));

// ---------- SORU BLOKLARI ----------
// Bir soru bloğuna seçenek satırı ekler: (A) [yazı kutusu] (o) Doğru
function testSecenegiEkle(blok) {
  const secenekAlani = blok.querySelector(".test-secenekleri");
  const sira = secenekAlani.children.length;
  if (sira >= HARFLER.length) return;

  const satir = document.createElement("div");
  satir.className = "secenek-satiri";

  const harf = document.createElement("span");
  harf.className = "balon";
  harf.textContent = HARFLER[sira];

  const kutu = document.createElement("input");
  kutu.type = "text";
  kutu.maxLength = 100;
  kutu.placeholder = HARFLER[sira] + " seçeneği";

  // Her soru bloğunun kendi radio grubu var (name="dogru-<blok numarası>"),
  // böylece bir sorunun doğrusunu seçmek diğer sorununkini silmez.
  const etiket = document.createElement("label");
  etiket.className = "onay dogru-isaret";
  const isaret = document.createElement("input");
  isaret.type = "radio";
  isaret.name = "dogru-" + blok.dataset.no;
  isaret.value = sira;
  etiket.appendChild(isaret);
  etiket.appendChild(document.createTextNode("Doğru"));

  satir.appendChild(harf);
  satir.appendChild(kutu);
  satir.appendChild(etiket);
  secenekAlani.appendChild(satir);

  // 6 seçeneğe ulaşınca bu sorunun "+ Seçenek" düğmesini gizle.
  blok.querySelector(".secenek-ekle").classList.toggle("gizli", sira + 1 >= HARFLER.length);
}

// Teste yeni bir soru bloğu ekler (4 boş seçenekle; boş bırakılanlar gönderilmez).
function testSorusuEkle() {
  if (testSorulari.children.length >= EN_FAZLA_TEST_SORUSU) return;

  const blok = document.createElement("div");
  blok.className = "test-sorusu";
  blok.dataset.no = ++soruSayaci;

  // Başlık satırı: "Soru 3" + "Sil" düğmesi
  const baslik = document.createElement("div");
  baslik.className = "test-sorusu-baslik";
  const numara = document.createElement("b");
  numara.className = "soru-numarasi";
  const silDugmesi = document.createElement("button");
  silDugmesi.type = "button";
  silDugmesi.className = "kucuk-dugme";
  silDugmesi.textContent = "Sil";
  silDugmesi.addEventListener("click", () => {
    if (testSorulari.children.length === 1) return;   // En az bir soru kalsın
    blok.remove();
    testFormunuGuncelle();
  });
  baslik.appendChild(numara);
  baslik.appendChild(silDugmesi);

  const metin = document.createElement("textarea");
  metin.className = "test-soru-metni";
  metin.maxLength = 200;
  metin.placeholder = "Soruyu yaz";

  const secenekAlani = document.createElement("div");
  secenekAlani.className = "test-secenekleri";

  const secenekEkle = document.createElement("button");
  secenekEkle.type = "button";
  secenekEkle.className = "ikincil secenek-ekle";
  secenekEkle.textContent = "+ Seçenek";
  secenekEkle.addEventListener("click", () => testSecenegiEkle(blok));

  blok.appendChild(baslik);
  blok.appendChild(metin);
  blok.appendChild(secenekAlani);
  blok.appendChild(secenekEkle);
  testSorulari.appendChild(blok);

  for (let i = 0; i < 4; i++) testSecenegiEkle(blok);   // Testlerde genelde 4 şık olur
  testFormunuGuncelle();
}

// Soru numaralarını (Soru 1, Soru 2...), "+ Soru ekle" düğmesini ve varsayılan süreyi günceller.
function testFormunuGuncelle() {
  const bloklar = [...testSorulari.children];
  bloklar.forEach((blok, i) => {
    blok.querySelector(".soru-numarasi").textContent = "Soru " + (i + 1);
    blok.querySelector(".kucuk-dugme").classList.toggle("gizli", bloklar.length === 1);
  });
  testSoruEkleDugmesi.classList.toggle("gizli", bloklar.length >= EN_FAZLA_TEST_SORUSU);
  // Öğretmen süreyi elle değiştirmediyse: soru sayısı × 30 saniye (en fazla 30 dakika).
  if (!sureElleDegisti) testSureKutusu.value = Math.min(bloklar.length * SORU_BASINA_SANIYE, 1800);
}

// Formu sıfırlar: tek boş soru.
function testFormunuSifirla() {
  testSorulari.innerHTML = "";
  testSorusuEkle();
}

testSoruEkleDugmesi.addEventListener("click", testSorusuEkle);
testSureKutusu.addEventListener("input", () => { sureElleDegisti = true; });
testSuresizIsareti.addEventListener("change", () => {
  testSureKutusu.disabled = testSuresizIsareti.checked;
});
testFormunuSifirla();                  // Sayfa açılınca bir boş soru hazır olsun

// ---------- TESTİ BAŞLAT ----------
testFormu.addEventListener("submit", (olay) => {
  olay.preventDefault();               // Sayfanın yenilenmesini engelle
  testHata.textContent = "";

  // Her soru bloğundan { metin, secenekler, dogruSira } bilgisini topla.
  const sorular = [...testSorulari.children].map((blok) => {
    const secili = blok.querySelector('input[type="radio"]:checked');
    return {
      metin: blok.querySelector(".test-soru-metni").value,
      secenekler: [...blok.querySelectorAll('.test-secenekleri input[type="text"]')].map((k) => k.value),
      dogruSira: secili ? Number(secili.value) : null
    };
  });
  const sure = testSuresizIsareti.checked ? null : Number(testSureKutusu.value);

  socket.emit("test-baslat", { sorular, sure }, (cevap) => {
    if (cevap.hata) {
      testHata.textContent = cevap.hata;   // Örn: "3. soru: Doğru cevabı işaretlemelisin."
      return;
    }
    aktifTestBilgisi = cevap;
    testKapandi = false;
    testSonucEkraniniHazirla(cevap);
    sayaciBaslat(testSayac, cevap.kalanMs, null, cevap.sureMs);
    sonucBolumu.classList.add("gizli");    // Hızlı soru sonuçları varsa gizle
    puanBolumu.classList.remove("gizli");  // Testte her soru yarışma sorusu: puan tablosu kartı görünsün...
    puanTablosunuGizle();                  // ...ama test bitene kadar listesi gizli (G7, ogretmen.html)
    testFormunuSifirla();
    sureElleDegisti = false;
    testFormunuGuncelle();
  });
});

// ---------- TEST SONUÇ EKRANI ----------
// Her soru için başlık + boş grafik oluşturur.
function testSonucEkraniniHazirla(test) {
  testGrafikListesi.forEach((grafik) => grafigiSil(grafik));   // Önceki testin grafiklerini temizle
  testGrafikListesi = [];
  testGrafikleri.innerHTML = "";

  test.sorular.forEach((soru, i) => {
    const baslik = document.createElement("h3");
    baslik.textContent = (i + 1) + ". " + soru.metin;     // textContent: HTML kodu çalışmaz, güvenli
    const kutu = document.createElement("div");
    kutu.className = "grafik-kutusu";
    const canvas = document.createElement("canvas");
    kutu.appendChild(canvas);
    testGrafikleri.appendChild(baslik);
    testGrafikleri.appendChild(kutu);
    testGrafikListesi.push(grafikOlustur(canvas));
  });

  testBaslik.textContent = "Test: " + test.sorular.length + " soru";
  testGonderen.textContent = "Henüz kimse göndermedi.";
  testBitirDugmesi.disabled = false;
  testBitirDugmesi.textContent = "Cevapları göster";
  testSonucBolumu.classList.remove("gizli");
}

// Sunucu her gönderimde canlı durumu yollar: kaç kişi gönderdi + her sorunun oy sayıları.
socket.on("test-sonuclari", (paket) => {
  if (!aktifTestBilgisi || paket.testId !== aktifTestBilgisi.testId) return;
  testGonderen.textContent = paket.gonderenSayisi + " kişi gönderdi, odada " + katilimciSayisi + " kişi var.";
  paket.sorular.forEach((soruSonucu, i) => {
    // Doğru çubuk sadece test bitince yeşil olur (projeksiyonda erken görünmesin).
    const dogruId = testKapandi ? aktifTestBilgisi.sorular[i].dogruSecenekId : null;
    grafigiGuncelle(testGrafikListesi[i], soruSonucu.sonuclar, dogruId);
  });
});

// ---------- CEVAPLARI GÖSTER (testi bitir) ----------
testBitirDugmesi.addEventListener("click", () => {
  testBitirDugmesi.disabled = true;      // İki kez basılmasın
  socket.emit("testi-bitir", (cevap) => {
    if (cevap.hata) testHata.textContent = cevap.hata;
    // Başarılıysa ekranı "test-kapandi" ve "test-sonuclari" olayları günceller.
  });
});

// Test bitti: öğretmen düğmeye bastı ya da süre doldu.
// (Sunucu hemen ardından son "test-sonuclari"nı gönderir; grafikler o zaman yeşillenir.)
socket.on("test-kapandi", () => {
  testKapandi = true;
  puanTablosunuGoster();                 // G7: Cevaplar açıklandı, tablo artık herkese açık
  sayaciDurdur(testSayac);
  testBitirDugmesi.disabled = true;
  testBitirDugmesi.textContent = "Test bitti";
});
