// ogretmen-test.js - Öğretmen sayfasının ÇOKLU SORU (TEST) bölümü.
// Öğretmen birden fazla soru yazar, her birinin doğru cevabını işaretler ve testi başlatır.
// Öğrenciler soruları tek sayfada çözüp "Cevapları gönder"e basar; öğretmen canlı durumu görür.
// Not: "socket", "HARFLER", "grafikOlustur", "sayaciBaslat" gibi isimler ogretmen.html,
// grafik.js ve sayac.js içinde tanımlı; bu dosya onlardan SONRA yüklenir.

// ---------- SAYFADAKİ ELEMANLAR ----------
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
const testSirasi = document.getElementById("testSirasi");
const testSoruMetni = document.getElementById("testSoruMetni");
const oncekiSoru = document.getElementById("oncekiSoru");
const sonrakiSoru = document.getElementById("sonrakiSoru");
const testGrafigi = grafikOlustur(document.getElementById("testGrafigi"));   // Tek grafik: o an bakılan soru

const EN_FAZLA_TEST_SORUSU = 30;
const SORU_BASINA_SANIYE = 30;     // Varsayılan süre: soru sayısı × 30 saniye

// Aktif testin bilgileri (sunucudan gelen) ve o an bakılan soru.
let aktifTestBilgisi = null;       // { testId, sorular: [{ id, metin, secenekler, dogruSecenekId }] }
let testKapandi = false;
let testSonuclari = [];            // Her sorunun oy sayıları (soru sırasıyla)
let bakilanSira = 0;               // Ekranda sonucu görünen soru (0 = 1. soru)
let sureElleDegisti = false;       // Öğretmen süreyi kendisi yazdıysa otomatik güncellemeyi bırak
let soruSayaci = 0;                // Her soru bloğuna benzersiz numara (radio grupları karışmasın)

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
  etiket.className = "onay";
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

  etiketleriYaz(blok);
  // 6 seçeneğe ulaşınca bu sorunun "+ Seçenek" düğmesini gizle.
  blok.querySelector(".secenek-ekle").classList.toggle("gizli", sira + 1 >= HARFLER.length);
}

// Ekran okuyucu etiketleri: "Soru 2, A seçeneği" gibi. Soru silinince numaralar değiştiği için yeniden yazılır.
function etiketleriYaz(blok) {
  const no = "Soru " + ([...testSorulari.children].indexOf(blok) + 1);
  blok.querySelector(".test-soru-metni").setAttribute("aria-label", no + " metni");
  blok.querySelector(".kucuk-dugme").setAttribute("aria-label", "Sil: " + no);
  blok.querySelectorAll('.test-secenekleri input[type="text"]').forEach((kutu, i) => {
    kutu.setAttribute("aria-label", no + ", " + HARFLER[i] + " seçeneği");
  });
  blok.querySelectorAll('input[type="radio"]').forEach((isaret, i) => {
    isaret.setAttribute("aria-label", no + ", Doğru cevap: " + HARFLER[i]);
  });
}

// Teste yeni bir soru bloğu ekler (4 boş seçenekle; boş bırakılanlar gönderilmez).
function testSorusuEkle() {
  if (testSorulari.children.length >= EN_FAZLA_TEST_SORUSU) return;

  const blok = document.createElement("div");
  blok.className = "test-sorusu";
  blok.dataset.no = ++soruSayaci;

  // Başlık satırı: "Soru 3" + "Sil" düğmesi
  const baslik = document.createElement("div");
  baslik.className = "satir";
  const numara = document.createElement("h2");
  numara.className = "soru-numarasi";
  const silDugmesi = document.createElement("button");
  silDugmesi.type = "button";
  silDugmesi.className = "kucuk-dugme";
  silDugmesi.textContent = "Sil";
  silDugmesi.addEventListener("click", () => {
    if (testSorulari.children.length === 1) return;   // En az bir soru kalsın
    blok.remove();
    testFormunuGuncelle();
    testSoruEkleDugmesi.focus();                      // Silinen düğmedeki klavye odağı kaybolmasın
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
    etiketleriYaz(blok);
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

testSoruEkleDugmesi.addEventListener("click", () => {
  testSorusuEkle();
  testSorulari.lastChild.querySelector("textarea").focus();   // Hemen yazmaya başlanabilsin
});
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
    adimSec(gorunumTest, 2);               // "Çözdür" adımına geç (ogretmen.html)
    adimSec(gorunumSoru, 1);               // Önceki hızlı soru varsa onun ekranı sıfırlansın
    liderlikDugmesiniAyarla(false);        // G7: Test bitene kadar liderlik tablosu açılamaz (ogretmen.html)
    testFormunuSifirla();
    sureElleDegisti = false;
    testFormunuGuncelle();
  });
});

// ---------- TEST SONUÇ EKRANI ----------
// Her an TEK sorunun sonucu görünür; "Önceki / Sonraki" ile gezilir (10 grafik alt alta dizilmesin).
function testSonucEkraniniHazirla(test) {
  testSonuclari = [];
  testBaslik.textContent = "Test: " + test.sorular.length + " soru";
  testGonderen.textContent = "Henüz kimse göndermedi.";
  testBitirDugmesi.disabled = false;
  testSorusunaGit(0);
}

// Verilen sıradaki sorunun metnini ve grafiğini gösterir.
function testSorusunaGit(sira) {
  const sorular = aktifTestBilgisi.sorular;
  bakilanSira = sira;
  testSirasi.textContent = "Soru " + (sira + 1) + " / " + sorular.length;
  testSoruMetni.textContent = sorular[sira].metin;        // textContent: HTML kodu çalışmaz, güvenli
  oncekiSoru.disabled = sira === 0;
  sonrakiSoru.disabled = sira === sorular.length - 1;
  testGrafiginiCiz();
  // Test bittiyse projeksiyon da aynı soruyu göstersin (öğretmen soruları tek tek açıklar).
  if (testKapandi) socket.emit("test-sorusu-goster", sira);
}
oncekiSoru.addEventListener("click", () => testSorusunaGit(bakilanSira - 1));
sonrakiSoru.addEventListener("click", () => testSorusunaGit(bakilanSira + 1));

function testGrafiginiCiz() {
  if (!testSonuclari[bakilanSira]) return;                // Sonuçlar henüz gelmedi
  // Doğru seçenek sadece test bitince işaretlenir.
  const dogruId = testKapandi ? aktifTestBilgisi.sorular[bakilanSira].dogruSecenekId : null;
  grafigiGuncelle(testGrafigi, testSonuclari[bakilanSira].sonuclar, dogruId);
}

// Sunucu her gönderimde canlı durumu yollar: kaç kişi gönderdi + her sorunun oy sayıları.
socket.on("test-sonuclari", (paket) => {
  if (!aktifTestBilgisi || paket.testId !== aktifTestBilgisi.testId) return;
  testGonderen.textContent = paket.gonderenSayisi + " kişi gönderdi, odada " + katilimciSayisi + " kişi var.";
  testSonuclari = paket.sorular;
  testGrafiginiCiz();
});

// ---------- CEVAPLARI GÖSTER (testi bitir) ----------
testBitirDugmesi.addEventListener("click", () => {
  testBitirDugmesi.disabled = true;      // İki kez basılmasın
  socket.emit("testi-bitir", (cevap) => {
    if (cevap.hata) {
      testHata.textContent = cevap.hata;
      testBitirDugmesi.disabled = false;
    }
    // Başarılıysa ekranı "test-kapandi" ve "test-sonuclari" olayları günceller.
  });
});

// Test bitti: öğretmen düğmeye bastı ya da süre doldu.
// (Sunucu hemen ardından son "test-sonuclari"nı gönderir; doğru seçenek o zaman işaretlenir.)
socket.on("test-kapandi", () => {
  testKapandi = true;
  liderlikDugmesiniAyarla(true);         // Cevaplar açıklandı: öğretmen isterse tabloyu açabilir
  sayaciDurdur(testSayac);
  adimSec(gorunumTest, 3);               // "Göster" adımı: sorular tek tek gezilir
  testSorusunaGit(0);
});

// "Yeni test": boş test formuna dön.
document.getElementById("yeniTestDugmesi").addEventListener("click", () => adimSec(gorunumTest, 1));
