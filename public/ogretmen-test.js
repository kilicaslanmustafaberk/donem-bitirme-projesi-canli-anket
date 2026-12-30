// ogretmen-test.js - Öğretmen sayfasının ÇOKLU SORU (TEST) bölümü.
// Öğretmen birden fazla soru yazar ve testi başlatır. Test bitince doğru şıkları işaretler, sonra gösterir.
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
const testGosterDugmesi = document.getElementById("testGosterDugmesi");
const testIsaretListesi = document.getElementById("testIsaretListesi");
const testIsaretNotu = document.getElementById("testIsaretNotu");
const testSirasi = document.getElementById("testSirasi");
const testSoruMetni = document.getElementById("testSoruMetni");
const oncekiSoru = document.getElementById("oncekiSoru");
const sonrakiSoru = document.getElementById("sonrakiSoru");
const testGrafigi = grafikOlustur(document.getElementById("testGrafigi"));   // Tek grafik: o an bakılan soru

const EN_FAZLA_TEST_SORUSU = 30;
const SORU_BASINA_SANIYE = 30;     // Varsayılan süre: soru sayısı × 30 saniye

// Aktif testin bilgileri (sunucudan gelen) ve o an bakılan soru.
let aktifTestBilgisi = null;       // { testId, sorular: [{ id, metin, secenekler }] }
let testGosterildi = false;
let testDogrulari = {};            // { soruId: secenekId } - öğretmenin işaretledikleri (gösterilene kadar SADECE bu sayfada)
let testSonuclari = [];            // Her sorunun oy sayıları (soru sırasıyla)
let bakilanSira = 0;               // Ekranda sonucu görünen soru (0 = 1. soru)
let sureElleDegisti = false;       // Öğretmen süreyi kendisi yazdıysa otomatik güncellemeyi bırak

// ---------- SORU BLOKLARI ----------
// Bir soru bloğuna seçenek satırı ekler: (A) [yazı kutusu]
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

  satir.appendChild(harf);
  satir.appendChild(kutu);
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
}

// Teste yeni bir soru bloğu ekler (4 boş seçenekle; boş bırakılanlar gönderilmez).
function testSorusuEkle() {
  if (testSorulari.children.length >= EN_FAZLA_TEST_SORUSU) return;

  const blok = document.createElement("div");
  blok.className = "test-sorusu";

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

  // Her soru bloğundan { metin, secenekler } bilgisini topla.
  const sorular = [...testSorulari.children].map((blok) => ({
    metin: blok.querySelector(".test-soru-metni").value,
    secenekler: [...blok.querySelectorAll('.test-secenekleri input[type="text"]')].map((k) => k.value)
  }));
  // Hazır sorulardan gelen doğru cevaplar (soru sonradan değiştirildiyse kullanılmaz).
  const hazirDogrular = [...testSorulari.children].map((blok, i) =>
    blok.hazirDogru && blok.hazirDogru.soru === sorular[i].metin.trim() ? blok.hazirDogru.sik : null);
  const sure = testSuresizIsareti.checked ? null : Number(testSureKutusu.value);

  onayliGonder("test-baslat", { sorular, sure }, (cevap) => {   // ogretmen.html içinde tanımlı
    if (cevap.hata) {
      testHata.textContent = cevap.hata;   // Örn: "3. soru: En az 2 seçenek yazmalısın."
      return;
    }
    aktifTestBilgisi = cevap;
    testGosterildi = false;
    testDogrulari = {};
    // Doğru cevabı kayıtlı sorular "İşaretle" adımında işaretli gelsin; öğretmen isterse değiştirir.
    cevap.sorular.forEach((soru, i) => {
      const sik = soru.secenekler.find((s) => s.metin === hazirDogrular[i]);
      if (sik) testDogrulari[soru.id] = sik.id;
    });
    testSonucEkraniniHazirla(cevap);
    sayaciBaslat(testSayac, cevap.kalanMs, null, cevap.sureMs);
    adimSec(gorunumTest, 2);               // "Çözdür" adımına geç (ogretmen.html)
    adimSec(gorunumSoru, 1);               // Önceki hızlı soru varsa onun ekranı sıfırlansın
    liderlikDugmesiniAyarla(false);        // G7: Cevaplar gösterilene kadar liderlik tablosu açılamaz (ogretmen.html)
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
  testBitirDugmesi.disabled = testGosterDugmesi.disabled = false;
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
  // Cevaplar gösterildiyse projeksiyon da aynı soruyu göstersin (öğretmen soruları tek tek açıklar).
  if (testGosterildi) socket.emit("test-sorusu-goster", sira);
}
oncekiSoru.addEventListener("click", () => testSorusunaGit(bakilanSira - 1));
sonrakiSoru.addEventListener("click", () => testSorusunaGit(bakilanSira + 1));

// Bakılan sorunun grafiğini ve işaretleme listesini çizer.
function testGrafiginiCiz() {
  if (!testSonuclari[bakilanSira]) return;                // Sonuçlar henüz gelmedi
  const { sonuclar } = testSonuclari[bakilanSira];
  const soruId = aktifTestBilgisi.sorular[bakilanSira].id;
  const isaretli = testDogrulari[soruId] ?? null;
  // 2. ve 4. adımda grafik; doğru çubuk sadece cevaplar gösterilince yeşil olur.
  grafigiGuncelle(testGrafigi, sonuclar, testGosterildi ? isaretli : null);
  // 3. adımda işaretleme listesi (ogretmen.html içinde tanımlı).
  isaretListesiCiz(testIsaretListesi, sonuclar, isaretli, (secenekId) => {
    testDogrulari[soruId] = secenekId;
    testHata.textContent = "";
    testGrafiginiCiz();
  });
  testIsaretNotu.textContent = "Her sorunun doğru şıkkına dokun. İşaretlenen: " +
    Object.keys(testDogrulari).length + " / " + aktifTestBilgisi.sorular.length;
}

// Sunucu her gönderimde canlı durumu yollar: kaç kişi gönderdi + her sorunun oy sayıları.
socket.on("test-sonuclari", (paket) => {
  if (!aktifTestBilgisi || paket.testId !== aktifTestBilgisi.testId) return;
  testGonderen.textContent = paket.gonderenSayisi + " kişi gönderdi, odada " + katilimciSayisi + " kişi var.";
  testSonuclari = paket.sorular;
  testGrafiginiCiz();
});

// ---------- TESTİ BİTİR ----------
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

// Test bitti: öğretmen düğmeye bastı ya da süre doldu. Sıradaki iş: doğru şıkları işaretlemek.
socket.on("test-kapandi", () => {
  sayaciDurdur(testSayac);
  adimSec(gorunumTest, 3);               // "İşaretle" adımı
  testSorusunaGit(0);
});

// ---------- CEVAPLARI GÖSTER ----------
testGosterDugmesi.addEventListener("click", () => {
  testHata.textContent = "";
  // İşaretlenmemiş ilk soruya git; hangilerinin eksik olduğunu yaz.
  const eksikler = aktifTestBilgisi.sorular.map((s, i) => (testDogrulari[s.id] === undefined ? i : -1)).filter((i) => i >= 0);
  if (eksikler.length > 0) {
    testSorusunaGit(eksikler[0]);
    testHata.textContent = "Doğru şıkkı işaretlenmeyen sorular: " + eksikler.map((i) => i + 1).join(", ");
    return;
  }
  testGosterDugmesi.disabled = true;
  socket.emit("test-cevaplarini-goster", { dogrular: testDogrulari }, (cevap) => {
    testGosterDugmesi.disabled = false;
    if (cevap.hata) testHata.textContent = cevap.hata;
  });
});

socket.on("test-cevaplari-gosterildi", () => {
  testGosterildi = true;
  liderlikDugmesiniAyarla(true);         // Cevaplar açıklandı: öğretmen isterse tabloyu açabilir
  adimSec(gorunumTest, 4);               // "Göster" adımı: sorular tek tek gezilir
  testSorusunaGit(0);
});

// "Yeni test": boş test formuna dön.
document.getElementById("yeniTestDugmesi").addEventListener("click", () => adimSec(gorunumTest, 1));
