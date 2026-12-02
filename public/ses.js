// ses.js - Geri sayımın son 5 saniyesindeki "bip" sesleri (SADECE öğrenci sayfası yükler).
// Ses dosyası kullanmıyoruz: tarayıcının kendi ses motoru (Web Audio API) ile sesi kodda üretiyoruz.
// sayac.js, sayı her değiştiğinde "geriSayimSesi(kalanSaniye)" fonksiyonunu çağırır.
// Öğretmen sayfası bu dosyayı yüklemez; orada fonksiyon olmadığı için ses de çalmaz.

let sesMotoru = null;   // Tarayıcının ses motoru (AudioContext). İlk dokunuşta oluşturulur.

// Ses açık mı? Seçim tarayıcıda "ses" adıyla saklanır. Kayıt yoksa ses açıktır.
function sesAcikMi() {
  try {
    return localStorage.getItem("ses") !== "kapali";
  } catch (e) {
    return true;   // Depo kapalıysa (gizli sekme gibi) varsayılan: açık
  }
}

// Tek bir ton çalar.
// frekans: sesin inceliği (Hz; büyük sayı = daha ince ses), sure: kaç saniye çalacağı
function tonCal(frekans, sure) {
  const osilator = sesMotoru.createOscillator();   // Ses dalgası üreten parça
  const kazanc = sesMotoru.createGain();           // Ses yüksekliğini ayarlayan parça
  osilator.type = "sine";                          // Yumuşak, temiz dalga
  osilator.frequency.value = frekans;
  const simdi = sesMotoru.currentTime;
  kazanc.gain.setValueAtTime(0.4, simdi);                          // Başlangıç yüksekliği
  kazanc.gain.exponentialRampToValueAtTime(0.001, simdi + sure);   // Yavaşça kıs ("çıt" sesi olmasın)
  osilator.connect(kazanc).connect(sesMotoru.destination);         // Dalga → yükseklik → hoparlör
  osilator.start(simdi);
  osilator.stop(simdi + sure);
}

// sayac.js çağırır: kalanSaniye 5, 4, 3, 2, 1 iken kısa bip; 0 olunca uzun ve tiz ton.
function geriSayimSesi(kalanSaniye) {
  if (kalanSaniye > 5) return;                                  // Sadece son 5 saniye
  if (!sesAcikMi() || !sesMotoru) return;                       // Ses kapalı ya da henüz dokunulmadı
  if (sesMotoru.state !== "running") return;                    // Tarayıcı sesi henüz açmadı
  if (kalanSaniye > 0) tonCal(880, 0.15);
  else tonCal(1320, 0.6);
}

// Tarayıcılar, kullanıcı sayfaya dokunmadan ses çalmaya izin vermez (özellikle iPhone).
// Bu yüzden ses motorunu öğrencinin İLK dokunuşunda (Katıl, şık seçme vb.) hazırlıyoruz.
function sesiHazirla() {
  const Motor = window.AudioContext || window.webkitAudioContext;   // Eski iPhone'lar "webkit" adını kullanır
  if (!Motor) return;                                               // Tarayıcı desteklemiyorsa sessiz kal
  if (!sesMotoru) sesMotoru = new Motor();
  if (sesMotoru.state !== "running") sesMotoru.resume();
}
document.addEventListener("pointerdown", sesiHazirla);
document.addEventListener("keydown", sesiHazirla);

// SES DÜĞMESİ (üst şeritte): sesi açar/kapatır ve seçimi kaydeder.
function sesDugmesiniGuncelle() {
  const dugme = document.getElementById("sesDugmesi");
  if (!dugme) return;
  const acik = sesAcikMi();
  dugme.dataset.ses = acik ? "acik" : "kapali";        // Hangi simgenin görüneceğini CSS seçer
  dugme.setAttribute("aria-label", acik ? "Sesi kapat" : "Sesi aç");
  dugme.title = acik ? "Sesi kapat" : "Sesi aç";
}

document.addEventListener("DOMContentLoaded", () => {
  const dugme = document.getElementById("sesDugmesi");
  if (!dugme) return;
  dugme.addEventListener("click", () => {
    try {
      localStorage.setItem("ses", sesAcikMi() ? "kapali" : "acik");
    } catch (e) { /* Kaydedilemezse değişmez */ }
    sesDugmesiniGuncelle();
  });
  sesDugmesiniGuncelle();
});
