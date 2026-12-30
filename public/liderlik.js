// liderlik.js - Öğretmen ve öğrenci sayfalarının ORTAK liderlik ekranı.
// Öğretmen "Liderlik tablosunu göster"e basınca sunucu "liderlik" olayını gönderir;
// bu dosya ekranın üstüne tam ekran bir liderlik görünümü açar ve animasyonu oynatır:
//   1) Ekran alttan kayarak gelir.
//   2) Podyum basamakları yükselir.
//   3) İsimler 3. → 2. → 1. sırayla belirir, puanlar 0'dan sayarak artar.
//   4) 4-10. sıralar tek tek kayarak gelir.
// Telefonda "hareketi azalt" ayarı açıksa animasyon olmadan doğrudan son hali gösterilir.

let liderlikEkrani = null;           // Açık olan liderlik ekranı (yoksa null)
let liderlikZamanlayicilari = [];    // Puan sayma zamanlayıcıları (ekran kapanınca iptal edilir)
let liderlikKlavyeDinleyicisi = null;

let liderliktenOnceOdak = null;      // Ekran kapanınca klavye odağı buraya döner

// Üstte tam ekran bir katman varken arkadaki sayfayı kilitler: "inert" olan yere tıklanamaz,
// klavyeyle (Tab) geçilemez, ekran okuyucu okumaz.
function arkayiKilitle(kilitli) {
  document.querySelectorAll("body > header, body > main, body > .perde").forEach((e) => (e.inert = kilitli));
}

// "Hareketi azalt" ayarı açık mı?
function hareketAzaltilmisMi() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Bir puan yazısını belli bir gecikmeden sonra 0'dan hedefe doğru saydırır.
function puaniSaydir(eleman, hedef, gecikmeMs) {
  if (hareketAzaltilmisMi() || hedef === 0) {
    eleman.textContent = hedef;
    return;
  }
  eleman.textContent = "0";
  const zamanlayici = setTimeout(() => {
    const baslangic = performance.now();
    const sure = 800;                                   // 0.8 saniyede say
    function adim(simdi) {
      const oran = Math.min((simdi - baslangic) / sure, 1);
      // Sona doğru yavaşlayan sayma (ease-out): 1 - (1 - oran)^3
      eleman.textContent = Math.round(hedef * (1 - Math.pow(1 - oran, 3)));
      if (oran < 1 && liderlikEkrani) requestAnimationFrame(adim);
    }
    requestAnimationFrame(adim);
  }, gecikmeMs);
  // Güvence: Sayfa görünmüyorsa (arka plan sekmesi, kapalı ekran) animasyon kareleri çalışmayabilir.
  // Ne olursa olsun, sayma süresi bitince son değeri yaz.
  const guvence = setTimeout(() => { eleman.textContent = hedef; }, gecikmeMs + 900);
  liderlikZamanlayicilari.push(zamanlayici, guvence);
}

// Yazılı içerikli küçük bir eleman oluşturur (textContent: HTML kodu çalışmaz, güvenli).
function liderlikElemani(etiket, sinif, yazi) {
  const eleman = document.createElement(etiket);
  if (sinif) eleman.className = sinif;
  if (yazi !== undefined) eleman.textContent = yazi;
  return eleman;
}

// Podyumda tek bir sütun (bir kişi + basamak) oluşturur.
// yer: 1, 2 ya da 3 (podyumdaki yeri). kisi yoksa boş basamak çizilir.
function podyumSutunu(kisi, yer, belirmeMs) {
  const sutun = liderlikElemani("div", "podyum-sutun yer-" + yer);
  sutun.style.setProperty("--belirme", belirmeMs + "ms");   // CSS animasyon gecikmesi

  const kisiKutusu = liderlikElemani("div", "podyum-kisi");
  if (kisi) {
    if (kisi.ben) sutun.classList.add("ben");
    kisiKutusu.appendChild(liderlikElemani("span", "podyum-isim", kisi.isim));
    const puan = liderlikElemani("span", "podyum-puan", "0");
    kisiKutusu.appendChild(puan);
    kisiKutusu.appendChild(liderlikElemani("span", "podyum-puan-etiket", "puan"));
    puaniSaydir(puan, kisi.puan, belirmeMs);
  }

  const basamak = liderlikElemani("div", "podyum-basamak");
  basamak.appendChild(liderlikElemani("span", "podyum-sira", kisi ? kisi.sira : yer));

  sutun.appendChild(kisiKutusu);
  sutun.appendChild(basamak);
  return sutun;
}

// LİDERLİK EKRANINI AÇAR.
// paket: { liste: [{ sira, isim, puan, ben }], ben: { sira, isim, puan } ya da null }
// kapat: öğretmen sayfasında "Kapat" düğmesine basınca çalışacak fonksiyon (öğrencide null).
function liderligiGoster(paket, kapat) {
  liderligiEkrandanKaldir(true);       // Önceki açık ekran varsa hemen kaldır

  const ekran = liderlikElemani("section", "liderlik-ekrani");
  ekran.setAttribute("role", "dialog");
  ekran.setAttribute("aria-modal", "true");
  ekran.setAttribute("aria-label", "Liderlik tablosu");
  const icerik = liderlikElemani("div", "liderlik-icerik");

  icerik.appendChild(liderlikElemani("h2", "liderlik-baslik", "Liderlik tablosu"));

  // PODYUM: ekranda soldan sağa 2. - 1. - 3. sırası (gerçek podyum düzeni).
  // Belirme sırası: 3. (0.9 sn) → 2. (1.4 sn) → 1. (1.9 sn).
  const [birinci, ikinci, ucuncu] = paket.liste;
  const podyum = liderlikElemani("div", "podyum");
  podyum.appendChild(podyumSutunu(ikinci, 2, 1400));
  podyum.appendChild(podyumSutunu(birinci, 1, 1900));
  podyum.appendChild(podyumSutunu(ucuncu, 3, 900));
  icerik.appendChild(podyum);

  // 4-10. SIRALAR: podyumdan sonra (2.5 sn'den itibaren) tek tek kayarak gelir.
  const kalanlar = paket.liste.slice(3);
  if (kalanlar.length > 0) {
    const liste = liderlikElemani("ol", "liderlik-liste");
    kalanlar.forEach((kisi, i) => {
      const satir = liderlikElemani("li");
      if (kisi.ben) satir.classList.add("ben");
      satir.style.setProperty("--belirme", (2500 + i * 120) + "ms");
      satir.appendChild(liderlikElemani("span", "liderlik-sira", kisi.sira + "."));
      satir.appendChild(liderlikElemani("span", "liderlik-isim", kisi.isim));
      const puan = liderlikElemani("b", "liderlik-puan", "0");
      satir.appendChild(puan);
      puaniSaydir(puan, kisi.puan, 2500 + i * 120);
      liste.appendChild(satir);
    });
    icerik.appendChild(liste);
  }

  if (paket.liste.length === 0) {
    icerik.appendChild(liderlikElemani("p", "liderlik-not", "Henüz puan alan kimse yok."));
  }

  // ÖĞRENCİNİN KENDİ SIRASI (öğretmende paket.ben = null).
  if (paket.ben) {
    const ilk10daMiyim = paket.liste.some((k) => k.ben);
    const yazi = ilk10daMiyim
      ? "Sen " + paket.ben.sira + ". sıradasın."
      : "Senin sıran: " + paket.ben.sira + ". (" + paket.ben.puan + " puan)";
    const not = liderlikElemani("p", "liderlik-not ben-notu", yazi);
    not.style.setProperty("--belirme", "2300ms");
    icerik.appendChild(not);
  }

  // ÖĞRETMEN: "Kapat" düğmesi ve Esc tuşu.
  if (kapat) {
    const dugme = liderlikElemani("button", "liderlik-kapat", "Kapat");
    dugme.type = "button";
    dugme.addEventListener("click", kapat);
    icerik.appendChild(dugme);
    liderlikKlavyeDinleyicisi = (olay) => { if (olay.key === "Escape") kapat(); };
    document.addEventListener("keydown", liderlikKlavyeDinleyicisi);
    setTimeout(() => dugme.focus(), 50);   // Klavyeyle kullananlar için odak düğmeye gelsin
  }

  ekran.appendChild(icerik);
  liderliktenOnceOdak = document.activeElement;
  document.body.appendChild(ekran);
  arkayiKilitle(true);
  document.body.classList.add("liderlik-acik");   // Arkadaki sayfa kaymasın
  liderlikEkrani = ekran;
  // "acik" sınıfını ekle → CSS geçişi (alttan kayarak gelme) başlar.
  // Önce "offsetWidth" okuyarak tarayıcıyı ekranın ilk halini (aşağıda) hesaplamaya zorluyoruz;
  // yoksa tarayıcı iki hali birleştirir ve kayma animasyonu görünmez. Bu yöntem, sekme arka plandayken
  // ya da telefon ekranı kapalıyken de çalışır (requestAnimationFrame o durumlarda bekler).
  void ekran.offsetWidth;
  ekran.classList.add("acik");
}

// LİDERLİK EKRANINI KAPATIR (kayarak aşağı iner, sonra sayfadan silinir).
// hemen = true ise animasyonsuz siler.
function liderligiEkrandanKaldir(hemen) {
  if (!liderlikEkrani) return;
  const ekran = liderlikEkrani;
  liderlikEkrani = null;
  liderlikZamanlayicilari.forEach(clearTimeout);
  liderlikZamanlayicilari = [];
  if (liderlikKlavyeDinleyicisi) {
    document.removeEventListener("keydown", liderlikKlavyeDinleyicisi);
    liderlikKlavyeDinleyicisi = null;
  }
  document.body.classList.remove("liderlik-acik");
  arkayiKilitle(false);
  if (liderliktenOnceOdak && document.contains(liderliktenOnceOdak)) liderliktenOnceOdak.focus();
  if (hemen || hareketAzaltilmisMi()) {
    ekran.remove();
    return;
  }
  ekran.classList.remove("acik");
  setTimeout(() => ekran.remove(), 500);
}

// Sunucu tabloyu kapatınca (öğretmen "Kapat" dedi ya da yeni soru başladı) iki sayfada da kapat.
// Not: "socket" değişkeni sayfanın kendi kodunda tanımlı; bu dosya ondan SONRA yüklenir.
socket.on("liderlik-kapandi", () => liderligiEkrandanKaldir(false));
