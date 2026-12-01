// tema.js - Aydınlık / karanlık tema.
// Bu dosya <head> içinde, sayfa çizilmeden ÖNCE yüklenir. Böylece sayfa açılırken
// bir anlığına yanlış temanın görünmesi (göz kırpması) engellenir.

// 1) Kayıtlı temayı hemen uygula. Kayıt yoksa varsayılan: aydınlık.
//    <html data-tema="acik"> ya da <html data-tema="koyu"> olur; renkleri stil.css bu bilgiye göre seçer.
(function () {
  let kayitliTema = null;
  try {
    kayitliTema = localStorage.getItem("tema");
  } catch (e) { /* Gizli sekme gibi durumlarda depo kapalı olabilir */ }
  document.documentElement.dataset.tema = kayitliTema === "koyu" ? "koyu" : "acik";
})();

// 2) Temayı tersine çevirir ve seçimi kaydeder (sayfa yenilense de değişmesin).
function temayiDegistir() {
  const yeniTema = document.documentElement.dataset.tema === "koyu" ? "acik" : "koyu";
  document.documentElement.dataset.tema = yeniTema;
  try {
    localStorage.setItem("tema", yeniTema);
  } catch (e) { /* Kaydedilemezse sadece bu sayfa açıkken geçerli olur */ }
  temaDugmesiniGuncelle();

  // Grafik gibi renklerini JavaScript ile alan parçalar da güncellensin diye haber ver.
  document.dispatchEvent(new Event("temadegisti"));
}

// Düğmenin ekran okuyucu yazısını o anki temaya göre ayarlar.
function temaDugmesiniGuncelle() {
  const dugme = document.getElementById("temaDugmesi");
  if (!dugme) return;
  const koyuMu = document.documentElement.dataset.tema === "koyu";
  dugme.setAttribute("aria-label", koyuMu ? "Aydınlık temaya geç" : "Karanlık temaya geç");
  dugme.title = koyuMu ? "Aydınlık tema" : "Karanlık tema";
}

// 3) Sayfa hazır olunca tema düğmesine tıklama olayını bağla.
document.addEventListener("DOMContentLoaded", () => {
  const dugme = document.getElementById("temaDugmesi");
  if (!dugme) return;
  dugme.addEventListener("click", temayiDegistir);
  temaDugmesiniGuncelle();
});
