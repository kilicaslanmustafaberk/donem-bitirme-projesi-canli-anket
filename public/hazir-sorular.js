// hazir-sorular.js - Oda açıkken "Hazır sorular" görünümü (Parça 13).
// Daha önce dosyadan kaydedilen soruları listeler; öğretmen birini tek soru formuna,
// ya da birkaçını test formuna koyar. Soru kendiliğinden gönderilmez.
// Doğru cevap: dosyada yazıyorsa "İşaretle" adımında hazır işaretli gelir. O ana kadar SADECE bu sayfada durur.
// Not: soruFormu, testSorulari, ogretmenIstegi gibi isimler ogretmen.html ve ogretmen-test.js içinde tanımlı.

const hazirListe = document.getElementById("hazirListe");
const hazirNot = document.getElementById("hazirNot");
const hazirHata = document.getElementById("hazirHata");
const testeKoyDugmesi = document.getElementById("testeKoyDugmesi");
let hazirlar = [];                          // Sunucudan gelen liste
const secilenHazirlar = new Set();          // Teste konacak soruların numaraları

// Görünüm her açıldığında listeyi yeniden iste (öteki sekmede yeni soru eklenmiş olabilir).
document.querySelectorAll('[data-gorunum="gorunumHazir"]').forEach((dugme) => dugme.addEventListener("click", async () => {
  hazirHata.textContent = "";
  const cevap = await ogretmenIstegi("hazir-sorular");
  if (cevap.hata) { hazirHata.textContent = cevap.hata; return; }
  hazirlar = cevap;
  secilenHazirlar.clear();
  hazirListesiniCiz();
}));

function hazirListesiniCiz() {
  hazirNot.textContent = hazirlar.length === 0
    ? "Henüz hazır soru yok. Excel, Word ya da Moodle dosyasından soru alınca burada görünür."
    : "Bir soruyu tek başına sor ya da birkaçını işaretleyip teste koy.";
  hazirListe.replaceChildren(...hazirlar.map((soru) => {
    const satir = document.createElement("li");
    const etiket = document.createElement("label");
    etiket.className = "onay acik-cevap";
    const kutu = document.createElement("input");
    kutu.type = "checkbox";
    kutu.disabled = soru.tur === "acik";    // Test soruları puanlıdır; açık uçlu soru teste konmaz
    kutu.addEventListener("change", () => {
      if (kutu.checked) secilenHazirlar.add(soru.id); else secilenHazirlar.delete(soru.id);
      testeKoyDugmesiniAyarla();
    });
    const yazi = document.createElement("span");
    yazi.textContent = soru.metin;          // textContent: dosyadan gelen HTML kodu çalışmaz
    const bilgi = document.createElement("small");
    bilgi.textContent = soru.tur === "acik" ? "Açık uçlu, teste konmaz"
      : soru.secenekler.length + " şık, " + (soru.dogruSira === null ? "doğru cevabı yazılmamış" : "doğru cevabı kayıtlı");
    yazi.appendChild(bilgi);
    etiket.append(kutu, yazi);

    const dugme = document.createElement("button");
    dugme.type = "button";
    dugme.className = "ikincil";
    dugme.textContent = "Tek soru yap";
    dugme.setAttribute("aria-label", "Tek soru yap: " + soru.metin);
    dugme.addEventListener("click", () => tekSoruYap(soru));
    satir.append(etiket, dugme);
    return satir;
  }));
  testeKoyDugmesiniAyarla();
}

function testeKoyDugmesiniAyarla() {
  testeKoyDugmesi.disabled = secilenHazirlar.size === 0;
  testeKoyDugmesi.textContent = "Seçilenleri teste koy (" + secilenHazirlar.size + ")";
}

// Doğru cevap bilgisi forma yazıyla bağlanır: öğretmen soruyu ya da o şıkkı değiştirirse eşleşmez ve kullanılmaz.
function dogruBilgisi(soru) {
  return soru.dogruSira === null ? null : { soru: soru.metin, sik: soru.secenekler[soru.dogruSira] };
}
const kutulariDolu = (kutular) => [...kutular].some((k) => k.value.trim() !== "");

// ---------- TEK SORU ----------
function tekSoruYap(soru) {
  hazirHata.textContent = "";
  if (soruAdimi === 2 || soruAdimi === 3) {
    hazirHata.textContent = "Şu an açık bir soru var. Önce onun cevaplarını göster.";
    return;
  }
  if (kutulariDolu(soruFormu.querySelectorAll('textarea, input[type="text"]')) &&
    !confirm("Soru formunda gönderilmemiş bir soru var. Silinip yerine bu soru konsun mu?")) return;

  formuSifirla();
  soruMetni.value = soru.metin;
  while (secenekKutulari.children.length < soru.secenekler.length) secenekKutusuEkle();
  secenekKutulari.querySelectorAll("input").forEach((kutu, i) => (kutu.value = soru.secenekler[i] || ""));
  // Doğru cevabı kayıtlıysa yarışma sorusudur. Yazılmamışsa öğretmenin son seçtiği tür (yarışma/anket) kalır.
  const tur = soru.tur === "acik" ? "acik" : soru.dogruSira !== null || seciliTur() === "acik" ? "yarisma" : seciliTur();
  soruFormu.querySelector('input[name="tur"][value="' + tur + '"]').checked = true;
  turuUygula();
  hazirDogru = dogruBilgisi(soru);          // ogretmen.html kullanır
  adimSec(gorunumSoru, 1);
  gorunumSec("gorunumSoru");
}

// ---------- TEST ----------
testeKoyDugmesi.addEventListener("click", () => {
  hazirHata.textContent = "";
  if (aktifTestBilgisi && !testGosterildi) {
    hazirHata.textContent = "Şu an açık bir test var. Önce onun cevaplarını göster.";
    return;
  }
  const secilenler = hazirlar.filter((s) => secilenHazirlar.has(s.id)).reverse();   // Dosyadaki sırayla
  const bloguDolu = (blok) => kutulariDolu(blok.querySelectorAll('textarea, input[type="text"]'));
  const doluSayisi = [...testSorulari.children].filter(bloguDolu).length;
  if (doluSayisi + secilenler.length > EN_FAZLA_TEST_SORUSU) {
    hazirHata.textContent = "Bir testte en fazla " + EN_FAZLA_TEST_SORUSU + " soru olabilir. Testte şu an " + doluSayisi + " soru var.";
    return;
  }
  for (const soru of secilenler) {
    let blok = [...testSorulari.children].find((b) => !bloguDolu(b));               // Önce boş soruları doldur
    if (!blok) {
      testSorusuEkle();
      blok = testSorulari.lastElementChild;
    }
    blok.querySelector(".test-soru-metni").value = soru.metin;
    const kutular = () => blok.querySelectorAll('.test-secenekleri input[type="text"]');
    while (kutular().length < soru.secenekler.length) testSecenegiEkle(blok);
    soru.secenekler.forEach((secenek, i) => (kutular()[i].value = secenek));
    blok.hazirDogru = dogruBilgisi(soru);   // ogretmen-test.js kullanır
  }
  adimSec(gorunumTest, 1);
  gorunumSec("gorunumTest");
});
