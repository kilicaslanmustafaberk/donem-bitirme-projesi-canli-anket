// ortak.js - Taslaklardaki örnek veri ve ekranlar arası geçiş. Sunucuya bağlanmaz, hiçbir şey kaydetmez.
// durum: 1 = soru hazırlama, 2 = oylama açık, 3 = doğru şıkkı işaretleme, 4 = cevaplar gösterildi
const SIKLAR = [["A", "İstanbul", 6], ["B", "Ankara", 17], ["C", "İzmir", 2], ["D", "Bursa", 1]];
const TOPLAM = 26;
const EKRANLAR = { ogretmen: "Öğretmen paneli", projeksiyon: "Projeksiyon", ogrenci: "Öğrenci telefonu" };
const DURUMLAR = ["Soru hazırlanıyor", "Oylama açık", "Doğru şık işaretleniyor", "Cevaplar gösterildi"];
const adres = new URLSearchParams(location.hash.slice(1));
let ekran = EKRANLAR[adres.get("ekran")] ? adres.get("ekran") : "ogretmen";
let durum = Number(adres.get("durum")) || 1;
let dogru = null, cevabim = null;
const hepsi = (secici) => [...document.querySelectorAll(secici)];

// Tekrar eden parçaları çiz (içerikler sabit örnek veridir)
const parcalar = {
  sonuc: () => SIKLAR.map(([h, m, n]) => { const y = Math.round(n / TOPLAM * 100); return `<li class="sonuc" data-sik="${h}"><b class="harf">${h}</b><span class="metin">${m} <em class="dogru-yazi" hidden>✓ Doğru cevap</em></span><span class="sayi">${n} kişi (%${y})</span><span class="yol" aria-hidden="true"><i style="width:${y}%;--kisi:${n}"></i></span></li>`; }).join(""),
  sik: () => SIKLAR.map(([h, m]) => `<li class="sik" data-sik="${h}"><b class="harf">${h}</b><span class="metin">${m}</span></li>`).join(""),
  isaret: (i) => `<legend>Doğru şık hangisi?</legend>` + SIKLAR.map(([h, m, n]) => `<label class="isaret"><input type="radio" name="dogru${i}" value="${h}"><b class="harf">${h}</b><span class="metin">${m}</span><span class="sayi">${n} kişi</span></label>`).join(""),
  cevap: () => SIKLAR.map(([h, m]) => `<button type="button" class="cevap" data-cevap="${h}" data-sik="${h}" aria-pressed="false"><b class="harf">${h}</b><span class="metin">${m}</span><em class="etiket"></em></button>`).join(""),
  form: () => `<div class="alan"><label for="soru">Soru</label><textarea id="soru" rows="2">Türkiye'nin başkenti neresidir?</textarea></div>
    <fieldset class="alan tur"><legend>Soru türü</legend><label><input type="radio" name="tur" checked> Yarışma</label><label><input type="radio" name="tur"> Anket (puansız)</label><label><input type="radio" name="tur"> Açık uçlu</label></fieldset>
    <fieldset class="alan"><legend>Şıklar</legend><div class="sik-alanlari">` + SIKLAR.map(([h, m]) => `<div class="sik-alani"><label for="s${h}">${h}</label><input id="s${h}" value="${m}"></div>`).join("") + `</div></fieldset>
    <div class="alan sure"><label for="sure">Süre (saniye)</label><input id="sure" type="number" min="5" max="300" value="30"></div>`
};
hepsi("[data-ciz]").forEach((e, i) => { e.innerHTML = parcalar[e.dataset.ciz](i); });

// Üstteki taslak çubuğu
const dosya = location.pathname.split("/").pop();
document.body.insertAdjacentHTML("afterbegin", `<nav class="taslak-cubugu" aria-label="Taslak gezinme"><b>${document.title}</b>
  <label>Ekran <select id="ekranSec">${Object.entries(EKRANLAR).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
  <label>Aşama <select id="durumSec">${DURUMLAR.map((d, i) => `<option value="${i + 1}">${i + 1}. ${d}</option>`).join("")}</select></label>
  ${["a-adim-adim", "b-kumanda-masasi", "c-ders-tahtasi"].filter((t) => t + ".html" !== dosya).map((t) => `<a href="${t}.html">Taslak ${t[0].toUpperCase()}</a>`).join("")}</nav>`);

function ciz() {
  hepsi("[data-ekran]").forEach((e) => (e.hidden = e.dataset.ekran !== ekran));
  hepsi("[data-goster]").forEach((e) => (e.hidden = !e.dataset.goster.includes(durum)));
  hepsi("[data-adim]").forEach((e) => {
    const n = Number(e.dataset.adim);
    e.classList.toggle("bitti", n < durum);
    if (n === durum) e.setAttribute("aria-current", "step"); else e.removeAttribute("aria-current");
  });
  // Doğru şık: yalnızca 4. aşamada açıklanır. Renk + işaret + yazı birlikte kullanılır.
  const acik = durum === 4 ? (dogru || "B") : null;
  hepsi("[data-sik]").forEach((e) => e.classList.toggle("dogru", e.dataset.sik === acik));
  hepsi(".dogru-yazi").forEach((e) => (e.hidden = e.closest("[data-sik]").dataset.sik !== acik));
  hepsi("[data-cevap]").forEach((e) => {
    const benim = e.dataset.cevap === cevabim, dogruMu = e.dataset.cevap === acik;
    e.setAttribute("aria-pressed", benim);
    e.classList.toggle("yanlis", acik !== null && benim && !dogruMu);
    e.disabled = durum !== 2 || cevabim !== null;
    e.querySelector(".etiket").textContent = dogruMu ? (benim ? "✓ Doğru, senin cevabın" : "✓ Doğru cevap") : benim ? (acik ? "✗ Senin cevabın" : "Seçtin") : "";
  });
  hepsi("[data-mesaj]").forEach((e) => (e.textContent =
    durum === 2 ? (cevabim ? "Cevabın kaydedildi. Sonucu öğretmenin açıklayacak." : "Bir şıkka dokun. Cevabın adınla kaydedilir.")
    : durum === 3 ? "Oylama bitti. Öğretmenin cevabı açıklamasını bekle."
    : durum === 4 ? (cevabim === null ? "Bu soruya cevap vermedin." : cevabim === acik ? "Doğru! 95 puan kazandın." : "Yanlış cevap. Bu sorudan puan alamadın.") : ""));
  // Doğru şık işaretlenmeden "Cevapları göster" çalışmaz; sebebi yazar.
  hepsi("[data-kilitli]").forEach((e) => e.setAttribute("aria-disabled", dogru === null));
  hepsi("[data-sebep]").forEach((e) => (e.textContent = dogru ? `${dogru} şıkkı işaretlendi.` : "Önce doğru şıkkı işaretle."));
  ekranSec.value = ekran; durumSec.value = durum;
  history.replaceState(null, "", `#ekran=${ekran}&durum=${durum}`);
}
const ekranSec = document.getElementById("ekranSec"), durumSec = document.getElementById("durumSec");
function git(yeni) {
  durum = yeni;
  if (durum === 1) { dogru = cevabim = null; hepsi('[name^="dogru"]').forEach((e) => (e.checked = false)); }
  ciz();
  hepsi("h1").find((e) => e.offsetParent)?.focus();   // Klavye ve ekran okuyucu yeni adımın başlığından devam etsin
}
ekranSec.addEventListener("change", () => { ekran = ekranSec.value; ciz(); });
durumSec.addEventListener("change", () => git(Number(durumSec.value)));
hepsi("h1").forEach((e) => (e.tabIndex = -1));
hepsi("[data-git]").forEach((e) => e.addEventListener("click", () => { if (e.getAttribute("aria-disabled") !== "true") git(Number(e.dataset.git)); }));
hepsi('[name^="dogru"]').forEach((e) => e.addEventListener("change", () => { dogru = e.value; ciz(); }));
hepsi("[data-cevap]").forEach((e) => e.addEventListener("click", () => { cevabim = e.dataset.cevap; ciz(); }));
// Adresteki #ekran=...&durum=... elle değişirse ona geç
window.addEventListener("hashchange", () => location.reload());
ciz();
