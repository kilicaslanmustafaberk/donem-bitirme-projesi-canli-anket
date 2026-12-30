// sesle-yaz.js - Öğretmen konuşarak soru yazar (Parça 12).
// Konuşmayı yazıya tarayıcının hazır özelliği çevirir (Web Speech API). Ses, bu iş için tarayıcının
// internetteki servisine gidebilir. Biz sesi KAYDETMEYİZ; sadece gelen yazıyı soru formuna koyarız.
// Soru kendiliğinden gönderilmez: öğretmen kontrol eder ve "Gönder"e kendisi basar.
// Not: soruFormu, testSorulari, HARFLER gibi isimler ogretmen.html, grafik.js ve ogretmen-test.js
// içinde tanımlı; bu dosya onlardan SONRA yüklenir.

// ---------- 1) KOMUTLARI TANIMA (sayfaya dokunmaz, sadece yazıyla çalışır) ----------

// Karşılaştırma için sadeleştirir: "Şıkkı," → "sikki". Böylece büyük/küçük harf, nokta, virgül ve
// ı-i, ş-s gibi küçük farklar komutun tanınmasını engellemez.
function sesSade(kelime) {
  return kelime.toLocaleLowerCase("tr").replace(/[^\p{L}\p{N}]/gu, "")
    .replace(/ı/g, "i").replace(/ş/g, "s").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o");
}
const sesKelimeler = (yazi) => yazi.split(/\s+/).filter((k) => k !== "");

// kelimeler[i]'den başlayarak tetik söz (örn. "yeni soru") geçiyor mu? Kaç kelime tuttuğunu döndürür (0 = yok).
function sesTetikMi(kelimeler, i, tetik) {
  const aranan = sesKelimeler(tetik).map(sesSade);
  if (sesSade(kelimeler[i]) === aranan.join("")) return 1;                       // Bitişik yazılmış: "yenisoru"
  return aranan.every((k, j) => i + j < kelimeler.length && sesSade(kelimeler[i + j]) === k) ? aranan.length : 0;
}

// Harflerin okunuşları: "be şıkkı" → B
const SES_HARFLERI = { a: 0, b: 1, be: 1, bi: 1, ve: 1, c: 2, ce: 2, ci: 2, d: 3, de: 3, di: 3, e: 4, f: 5, fe: 5, ef: 5 };

// kelimeler[i]'den başlayarak "A şıkkı" gibi bir söz var mı? Varsa { sik: 0, adet: 2 }, yoksa null.
function sesSikMi(kelimeler, i) {
  const ilk = sesSade(kelimeler[i]);
  const bitisik = /^(a|be?|ce?|de?|e|fe?)sikki$/.exec(ilk);                        // "aşıkkı"
  if (bitisik) return { sik: SES_HARFLERI[bitisik[1]], adet: 1 };
  if (SES_HARFLERI[ilk] === undefined || i + 1 >= kelimeler.length) return null;
  const ikinci = sesSade(kelimeler[i + 1]);
  // Tek başına "şık" sadece tek harften sonra kabul edilir ("evde sık" yanlışlıkla D şıkkı sayılmasın).
  const tamam = /^(sikk?i|secenegi)$/.test(ikinci) || (ilk.length === 1 && /^(sik|secenek)$/.test(ikinci));
  return tamam ? { sik: SES_HARFLERI[ilk], adet: 2 } : null;
}

// Tetik sözden SONRA söylenenleri çözer.
// Döndürdüğü: { soru, siklar: { 0: "İstanbul", 1: "Ankara" }, bitis: null / "tamam" / "iptal" / "yeni", once, kalan }
//   once = bitiş komutundan önceki yazı, kalan = bitiş komutundan sonraki yazı
function sesCoz(yazi, tetik) {
  const kelimeler = sesKelimeler(yazi);
  const soru = [], siklar = {};
  let yer = soru;                                                                 // Kelimeler şu an nereye yazılıyor?
  let bitis = null, i = 0, bitisYeri = kelimeler.length;

  while (i < kelimeler.length) {
    const simdiki = sesSade(kelimeler[i]);
    const sonraki = i + 1 < kelimeler.length ? sesSade(kelimeler[i + 1]) : "";
    if (/^soru(yu|n)?$/.test(simdiki) && /^tamam(dir|la|landi)?$/.test(sonraki)) { bitis = "tamam"; bitisYeri = i; i += 2; break; }
    if (/^soru(yu|n)?$/.test(simdiki) && /^iptal(dir)?$/.test(sonraki)) {
      bitis = "iptal"; bitisYeri = i; i += 2;
      if (i < kelimeler.length && sesSade(kelimeler[i]) === "et") i++;            // "soru iptal et"
      break;
    }
    const tetikAdedi = sesTetikMi(kelimeler, i, tetik);
    if (tetikAdedi > 0) {
      if (i > 0) { bitis = "yeni"; bitisYeri = i; i += tetikAdedi; break; }
      i += tetikAdedi;                                                            // En baştaki tetik sözü yazma
      continue;
    }
    const sik = sesSikMi(kelimeler, i);
    if (sik) {
      yer = siklar[sik.sik] = [];                                                 // Aynı şık tekrar söylenirse yenisi geçerli
      i += sik.adet;
      continue;
    }
    yer.push(kelimeler[i]);
    i++;
  }

  const metinler = {};
  for (const [sira, liste] of Object.entries(siklar)) metinler[sira] = sesDuzelt(liste.join(" ")).replace(/[.;]+$/, "");
  return {
    soru: sesDuzelt(soru.join(" ")), siklar: metinler, bitis,
    once: kelimeler.slice(0, bitisYeri).join(" "), kalan: kelimeler.slice(i).join(" ")
  };
}

// Baştaki noktalama işaretlerini ve sondaki virgülü siler, ilk harfi büyütür.
function sesDuzelt(yazi) {
  const temiz = yazi.replace(/^[\s,.:;-]+/, "").replace(/[\s,:-]+$/, "");
  return temiz.charAt(0).toLocaleUpperCase("tr") + temiz.slice(1);
}

// Öğretmenin yazdığı yeni tetik söz uygun mu? Uygunsa null, değilse hata yazısı.
function sesTetikHatasi(tetik) {
  const kelimeler = sesKelimeler(tetik).map(sesSade);
  if (tetik.length < 4 || tetik.length > 30 || kelimeler.length > 3 || kelimeler.some((k) => k === "")) {
    return "Tetik söz 4-30 karakter ve en fazla 3 kelime olmalı.";
  }
  // Öteki komutlarla karışmasın.
  if (kelimeler.join(" ") === "soru" || kelimeler.some((k) => /^(tamam|iptal|sikki?|secenegi)$/.test(k))) {
    return "Bu söz öteki komutlarla karışır. Başka bir söz seç.";
  }
  return null;
}

// ---------- 2) AYARLAR (tarayıcıda hatırlanır) ----------
const sesAyar = { mod: "tetik", tetik: "Yeni soru" };       // mod: "tetik" ya da "bas" (bas-konuş)
try {
  const kayitli = JSON.parse(localStorage.getItem("sesAyarlari")) || {};
  if (kayitli.mod === "bas") sesAyar.mod = "bas";
  if (typeof kayitli.tetik === "string" && !sesTetikHatasi(kayitli.tetik)) sesAyar.tetik = kayitli.tetik;
} catch (e) { /* Kayıt yoksa ya da bozuksa varsayılan ayarlar kalır */ }

function sesAyariniKaydet() {
  try { localStorage.setItem("sesAyarlari", JSON.stringify(sesAyar)); } catch (e) { /* Kaydedilemezse bu sayfada geçerli */ }
}

// ---------- 3) HANGİ FORMA YAZILACAK? ----------
const sesAl = (id) => document.getElementById(id);
const sesDolu = (kutular) => [...kutular].some((k) => k.value.trim() !== "");
let sesSonCoktanTur = "yarisma";                             // Açık uçludan sonra şıklı soru gelirse dönülecek tür

function sesTurSec(tur) {
  soruFormu.querySelector('input[name="tur"][value="' + tur + '"]').checked = true;
  turuUygula();                                              // ogretmen.html: açık uçluda şık kutularını gizler
}

const SES_FORMLARI = {
  // Tek soru ekranı
  gorunumSoru: {
    form: soruFormu,
    // Yazmaya başla. Olmazsa hata yazısı döndürür. (Gönderilmemiş soru sessizce silinmesin.)
    basla() {
      if (sesDolu(soruFormu.querySelectorAll('textarea, input[type="text"]'))) return "Formda gönderilmemiş bir soru var. Önce gönder ya da \"Formu temizle\"ye bas.";
      this.soru = soruMetni;
      if (seciliTur() !== "acik") sesSonCoktanTur = seciliTur();
      return null;
    },
    sikKutulari: () => secenekKutulari.querySelectorAll("input"),
    sikEkle: () => secenekKutusuEkle(),
    sikGeldi() { if (seciliTur() === "acik") sesTurSec(sesSonCoktanTur); },
    // "Soru tamam": hiç şık yoksa soru açık uçlu olur.
    tamamla(sikVar) { if (!sikVar) sesTurSec("acik"); return null; },
    sil() { formuSifirla(); }
  },
  // Çoklu soru testi
  gorunumTest: {
    form: testFormu,
    basla() {
      let blok = testSorulari.lastElementChild;
      if (sesDolu(blok.querySelectorAll('textarea, input[type="text"]'))) {        // Son soru doluysa yeni soru ekle
        if (testSorulari.children.length >= EN_FAZLA_TEST_SORUSU) return "Testte en fazla " + EN_FAZLA_TEST_SORUSU + " soru olabilir.";
        testSorusuEkle();
        blok = testSorulari.lastElementChild;
      }
      this.blok = blok;
      this.soru = blok.querySelector(".test-soru-metni");
      blok.scrollIntoView({ block: "center" });
      return null;
    },
    sikKutulari() { return this.blok.querySelectorAll('.test-secenekleri input[type="text"]'); },
    sikEkle() { testSecenegiEkle(this.blok); },
    sikGeldi() {},
    tamamla: (sikVar) => sikVar ? null : "Testte açık uçlu soru olmaz. Şıkları da söyle, sonra \"Soru tamam\" de.",
    sil() {
      if (testSorulari.children.length === 1) return testFormunuSifirla();
      this.blok.remove();
      testFormunuGuncelle();
    }
  }
};

// ---------- 4) GELEN YAZIYI FORMA YERLEŞTİRME ----------
let sesTampon = "";        // İşlenmeyi bekleyen yazı. Tetik sözden önce sadece son 1-2 kelime tutulur, gerisi atılır.
let sesTaslak = null;      // Yazılmakta olan soru: { form, soru, siklar } (en son yazdıklarımız). null = bekliyor
let sesForm = null;        // Ekrandaki form (SES_FORMLARI'ndan biri) ya da null

function sesYaziGeldi(yazi) {
  sesTampon = (sesTampon + " " + yazi).trim();
  // Döngü: tek seferde "... soru tamam. Yeni soru ..." gelebilir; her turda bir soru işlenir.
  while (sesTampon !== "") {
    if (!sesTaslak) {
      const kelimeler = sesKelimeler(sesTampon);
      if (sesAyar.mod === "tetik") {
        const yer = kelimeler.findIndex((k, i) => sesTetikMi(kelimeler, i, sesAyar.tetik) > 0);
        if (yer < 0) {
          // Tetik söz yok: duyulanı at. (Söz ikiye bölünmüş gelebilir diye son kelimeler kalır.)
          const adet = sesKelimeler(sesAyar.tetik).length - 1;
          sesTampon = adet > 0 ? kelimeler.slice(-adet).join(" ") : "";
          return;
        }
        sesTampon = kelimeler.slice(yer + sesTetikMi(kelimeler, yer, sesAyar.tetik)).join(" ");
      }
      const hata = sesForm.basla();
      sesMesaj(hata || "", Boolean(hata));
      if (hata) {
        if (sesAyar.mod === "bas") { sesTampon = ""; return; }
        continue;                                            // Tetikte: sonraki tetik söze kadar atılır
      }
      sesTaslak = { form: sesForm, soru: "", siklar: {} };
    }

    const sonuc = sesCoz(sesTampon, sesAyar.tetik);
    sesFormaYaz(sonuc);
    if (!sonuc.bitis) return;                                // Soru sürüyor: tampon kalsın, devamı eklenecek
    const sikVar = Object.values(sonuc.siklar).some((s) => s !== "");

    if (sonuc.bitis === "iptal") {
      sesTaslak.form.sil();
      sesTaslak = null;
      sesMesaj("Taslak silindi.");
    } else if (sonuc.soru === "") {
      sesTampon = (sonuc.once + " " + sonuc.kalan).trim();
      sesMesaj("Önce soruyu söyle.", true);
      continue;
    } else if (sonuc.bitis === "yeni" && sesForm !== SES_FORMLARI.gorunumTest) {
      sesTampon = (sonuc.once + " " + sonuc.kalan).trim();
      sesMesaj("Bu soru bitmedi. Önce \"Soru tamam\" ya da \"Soru iptal\" de.", true);
      continue;
    } else {
      const hata = sesTaslak.form.tamamla(sikVar);
      if (hata) {
        sesTampon = (sonuc.once + " " + sonuc.kalan).trim();
        sesMesaj(hata, true);
        continue;
      }
      sesTaslak = null;
      sesMesaj("Soru yazıldı. Kontrol et, düzelt ve gönder.");
    }
    // "Yeni soru" ile bitirildiyse yeni soru da başlasın: tetik sözü geri koy.
    sesTampon = ((sonuc.bitis === "yeni" ? sesAyar.tetik + " " : "") + sonuc.kalan).trim();
  }
}

// Sadece DEĞİŞEN kutulara yazar; öğretmenin bu arada elle düzelttiği kutular bozulmasın.
function sesFormaYaz(sonuc) {
  const { form } = sesTaslak;
  const yaz = (kutu, yazi) => {
    if (yazi.length > kutu.maxLength) sesMesaj("Yazı uzun olduğu için " + kutu.maxLength + " karakterde kesildi.", true);
    kutu.value = yazi.slice(0, kutu.maxLength);
  };
  if (sonuc.soru !== sesTaslak.soru) yaz(form.soru, sesTaslak.soru = sonuc.soru);
  for (const [sira, yazi] of Object.entries(sonuc.siklar)) {
    if (sesTaslak.siklar[sira] === yazi) continue;
    form.sikGeldi();
    while (form.sikKutulari().length <= Number(sira)) form.sikEkle();
    yaz(form.sikKutulari()[sira], sesTaslak.siklar[sira] = yazi);
  }
}

// ---------- 5) MİKROFON ----------
let sesTanici = null;          // Çalışan tanıyıcı (tarayıcının nesnesi)
let sesAcik = false;           // Tetik modunda öğretmen mikrofonu açtı mı?
let sesBasili = false;         // Bas-konuş düğmesi şu an basılı mı?
let sesDeneniyor = false;      // Ayarlardaki mikrofon denemesi sürüyor mu?
let sesHizliBitis = 0;         // Art arda hemen kapanan dinleme sayısı

const sesDinlenmeli = () => sesDeneniyor || (sesForm !== null && (sesAcik || sesBasili));

function sesBaslat() {
  const Tanima = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Tanima) return sesHataOldu("Bu tarayıcı sesle yazmayı desteklemiyor. Chrome ya da Edge kullan. Elle yazmaya devam edebilirsin.");
  if (!window.isSecureContext) return sesHataOldu("Mikrofon sadece sunucu bilgisayarında, http://localhost:3000 adresinde çalışır.");

  const tanici = sesTanici = new Tanima();
  const baslangic = Date.now();
  tanici.lang = "tr-TR";
  tanici.continuous = true;                                  // İlk duraklamada bitirme
  tanici.interimResults = true;                              // Cümle bitmeden ara sonuçları da ver

  tanici.onresult = (olay) => {
    if (tanici !== sesTanici) return;                        // Kapatılmış eski dinleme
    sesHizliBitis = 0;
    let ara = "";
    for (let i = olay.resultIndex; i < olay.results.length; i++) {
      const yazi = olay.results[i][0].transcript;
      if (!olay.results[i].isFinal) ara += " " + yazi;
      else if (sesDeneniyor) sesDenemeYaz(yazi);
      else sesYaziGeldi(yazi);
    }
    if (sesDeneniyor) { if (ara) sesDenemeYaz(ara); } else sesDurumYaz(ara);
  };

  tanici.onerror = (olay) => {
    if (tanici !== sesTanici) return;
    const hatalar = {
      "not-allowed": "Mikrofon izni verilmedi. Adres çubuğundaki mikrofon simgesinden izin ver.",
      "service-not-allowed": "Bu tarayıcı ses servisine izin vermiyor. Chrome ya da Edge kullan.",
      "audio-capture": "Mikrofon bulunamadı. Takılı ve açık olduğunu kontrol et.",
      "network": "Ses servisine ulaşılamadı. İnternet bağlantını kontrol et.",
      "language-not-supported": "Bu tarayıcı Türkçe konuşmayı tanımıyor. Chrome ya da Edge kullan."
    };
    // "no-speech" (kimse konuşmadı) hata sayılmaz; onend içinde yeniden başlar.
    if (hatalar[olay.error]) sesHataOldu(hatalar[olay.error] + " Elle yazmaya devam edebilirsin.");
  };

  // Tarayıcı dinlemeyi zaman zaman kendisi bitirir. Gerekiyorsa yeniden başlat.
  tanici.onend = () => {
    if (tanici !== sesTanici) return;
    sesTanici = null;
    sesHizliBitis = Date.now() - baslangic < 1000 ? sesHizliBitis + 1 : 0;
    if (sesDinlenmeli() && sesHizliBitis >= 5) return sesHataOldu("Dinleme sürekli kesiliyor. Mikrofonu ve interneti kontrol edip yeniden aç.");
    if (sesDinlenmeli()) setTimeout(sesAyarla, 300);
    else if (sesTaslak) sesBirakildi();
    sesDurumYaz();
  };
  try { tanici.start(); } catch (e) { sesHataOldu("Mikrofon açılamadı. Yeniden dene."); }
}

// Dinlemeyi hemen keser; o ana kadar söylenip yazıya çevrilmemiş ses atılır.
function sesKes() {
  const tanici = sesTanici;
  sesTanici = null;                                          // Eski tanıyıcının geç gelen olayları yok sayılsın
  if (tanici) tanici.abort();
}

function sesHataOldu(yazi) {
  sesAcik = sesBasili = false;
  const denemedeydi = sesDeneniyor;
  sesDenemeyiBitir();
  sesKes();
  sesHizliBitis = 0;
  if (denemedeydi) sesAl("sesDenemeSonuc").textContent = yazi;
  else sesMesaj(yazi, true);
  sesDurumYaz();
}

// Dinleme gerekiyorsa başlatır, gerekmiyorsa keser.
function sesAyarla() {
  if (sesDinlenmeli() && !sesTanici) sesBaslat();
  if (!sesDinlenmeli() && sesTanici) sesKes();
  sesDurumYaz();
}

// Düğme bırakıldı ya da mikrofon kapatıldı, son sözler de yazıldı.
// Hiç şık söylenmediyse soruyu açık uçlu yap. Bas-konuşta yeniden basınca aynı soru devam eder.
function sesBirakildi() {
  const sikVar = Object.values(sesTaslak.siklar).some((s) => s !== "");
  if (sesTaslak.soru !== "" && !sikVar) sesTaslak.form.tamamla(false);
  if (sesAyar.mod === "tetik") { sesTaslak = null; sesTampon = ""; }
}

// Ekran değişince (ogretmen.html haber verir): soru hazırlanmıyorsa dinleme durur, forma dönülünce sürer.
document.addEventListener("ekran-degisti", () => {
  const acik = odaBolumu.classList.contains("gizli") ? undefined
    : Object.keys(SES_FORMLARI).find((id) => !sesAl(id).classList.contains("gizli"));
  const yeni = acik && !SES_FORMLARI[acik].form.classList.contains("gizli") ? SES_FORMLARI[acik] : null;
  if (yeni !== sesForm) {
    sesForm = yeni;
    sesTaslak = null;
    sesTampon = "";
    sesBasili = false;
    sesKes();
    sesMesaj("");
    if (yeni) yeni.form.firstElementChild.after(sesAl("sesPaneli"));   // Panel tek; açık olan forma taşınır
  }
  if (sesAl("gorunumAyar").classList.contains("gizli")) sesDenemeyiBitir();
  sesAyarla();
});

// ---------- 6) PANEL ----------
const sesDugmesi = sesAl("sesDugmesi");

function sesMesaj(yazi, uyariMi = false) {
  sesAl("sesMesaj").textContent = yazi;
  sesAl("sesMesaj").classList.toggle("hata", uyariMi);
  // Formda soru kaldıysa temizleme düğmesini de göster.
  sesAl("sesTemizle").classList.toggle("gizli", !yazi.includes("Formu temizle"));
}

// ara: henüz kesinleşmemiş yazı. Tetik sözden önce duyulanlar ekranda da GÖSTERİLMEZ.
function sesDurumYaz(ara = "") {
  const bas = sesAyar.mod === "bas";
  const kelimeler = sesKelimeler(sesTampon + " " + ara);
  const basliyor = !sesTaslak && !bas && kelimeler.some((k, i) => sesTetikMi(kelimeler, i, sesAyar.tetik) > 0);
  const durum = !sesDinlenmeli() || sesDeneniyor ? "kapali" : sesTaslak || basliyor || bas ? "dinliyor" : "bekliyor";
  sesAl("sesPaneli").dataset.durum = durum;
  const yazi = {
    kapali: "Mikrofon kapalı",
    bekliyor: "Bekliyor: \"" + sesAyar.tetik + "\" de",
    dinliyor: "Dinliyor"
  }[durum];
  if (sesAl("sesDurum").textContent !== yazi) sesAl("sesDurum").textContent = yazi;   // Ekran okuyucu boşuna tekrar etmesin
  sesAl("sesDuyulan").textContent = durum === "dinliyor" && ara ? "Duyulan: " + ara.trim() : "";
  sesDugmesi.textContent = bas ? (sesBasili ? "Konuş, bitince bırak" : "Basılı tut ve konuş")
    : sesAcik ? "Mikrofonu kapat" : "Mikrofonu aç";
}

// Ayar değişince panel yazılarını günceller.
function sesPaneliniYenile() {
  const bas = sesAyar.mod === "bas";
  document.querySelectorAll(".ses-tetik").forEach((e) => (e.textContent = "\"" + sesAyar.tetik + "\""));
  sesAl("sesTetikSatiri").classList.toggle("gizli", bas);
  sesAl("sesNot").textContent = bas
    ? "Ses, yazıya çevrilmek için tarayıcının internetteki servisine gider. Uygulama sesi kaydetmez."
    : "Mikrofon açıkken sınıftaki sesler de yazıya çevrilmek için tarayıcının internetteki servisine gider. Uygulama sesi kaydetmez.";
  sesDurumYaz();
}

// Tetik modu: düğme mikrofonu açar / kapatır.
sesDugmesi.addEventListener("click", () => {
  if (sesAyar.mod !== "tetik") return;
  sesAcik = !sesAcik;
  if (sesAcik) { sesMesaj(""); sesAyarla(); }
  else if (sesTanici) { sesTanici.stop(); sesDurumYaz(); }   // stop: son sözleri de yazıp bitir
  else sesAyarla();
});

// Bas-konuş: düğme (fare, parmak ya da boşluk tuşu) basılıyken dinler.
function sesBas(basildi) {
  if (sesAyar.mod !== "bas" || basildi === sesBasili) return;
  sesBasili = basildi;
  if (basildi) { sesMesaj(""); sesAyarla(); }
  else { if (sesTanici) sesTanici.stop(); sesDurumYaz(); }
}
sesDugmesi.addEventListener("pointerdown", (olay) => {
  if (olay.button === 0) { try { sesDugmesi.setPointerCapture(olay.pointerId); } catch (e) { /* önemli değil */ } sesBas(true); }
});
["pointerup", "pointercancel", "blur"].forEach((ad) => sesDugmesi.addEventListener(ad, () => sesBas(false)));
sesDugmesi.addEventListener("keydown", (olay) => {
  if (sesAyar.mod === "bas" && (olay.key === " " || olay.key === "Enter")) { olay.preventDefault(); sesBas(true); }
});
sesDugmesi.addEventListener("keyup", () => sesBas(false));
sesDugmesi.addEventListener("contextmenu", (olay) => olay.preventDefault());   // Uzun basınca menü açılmasın

sesAl("sesTemizle").addEventListener("click", () => {
  formuSifirla();
  sesMesaj("Form temizlendi.");
});

// ---------- 7) SES AYARLARI EKRANI ----------
document.querySelectorAll('input[name="sesModu"]').forEach((isaret) => {
  isaret.checked = isaret.value === sesAyar.mod;
  isaret.addEventListener("change", () => {
    sesAyar.mod = isaret.value;
    sesAcik = false;                                         // Şekil değişince mikrofon kapalı başlasın
    sesAyariniKaydet();
    sesPaneliniYenile();
  });
});
sesAl("tetikKutusu").value = sesAyar.tetik;
sesAl("tetikFormu").addEventListener("submit", (olay) => {
  olay.preventDefault();
  const yeni = sesKelimeler(sesAl("tetikKutusu").value).join(" ");
  const hata = sesTetikHatasi(yeni);
  sesAl("tetikMesaj").textContent = hata || "Kaydedildi.";
  sesAl("tetikMesaj").classList.toggle("hata", Boolean(hata));
  if (hata) return;
  sesAyar.tetik = yeni;
  sesAyariniKaydet();
  sesPaneliniYenile();
});

// Mikrofon denemesi: 10 saniye dinler, duyduğunu ve tetik sözü tanıyıp tanımadığını yazar. Forma bir şey yazmaz.
let sesDenemeSayaci = null;
sesAl("sesDeneDugmesi").addEventListener("click", () => {
  if (sesDeneniyor) { sesDenemeyiBitir(); return sesAyarla(); }
  sesDeneniyor = true;
  sesAl("sesDeneDugmesi").textContent = "Denemeyi bitir";
  sesAl("sesDenemeSonuc").textContent = "Dinliyor. \"" + sesAyar.tetik + "\" de.";
  sesDenemeSayaci = setTimeout(() => {
    if (sesAl("sesDenemeSonuc").textContent.startsWith("Dinliyor")) sesAl("sesDenemeSonuc").textContent = "Ses duyulmadı. Mikrofonu kontrol et.";
    sesDenemeyiBitir();
    sesAyarla();
  }, 10000);
  sesAyarla();
});
function sesDenemeyiBitir() {
  clearTimeout(sesDenemeSayaci);
  sesDeneniyor = false;
  sesAl("sesDeneDugmesi").textContent = "Mikrofonu dene";
}
function sesDenemeYaz(yazi) {
  const kelimeler = sesKelimeler(yazi);
  const tanindi = kelimeler.some((k, i) => sesTetikMi(kelimeler, i, sesAyar.tetik) > 0);
  sesAl("sesDenemeSonuc").textContent = "Duyulan: " + yazi.trim() + (tanindi ? " (✓ tetik söz tanındı)" : "");
}

// Sayfa açılınca: destek yoksa düğmeyi kapat ve sebebini yaz. Elle yazma her zaman çalışır.
sesPaneliniYenile();
if (!(window.SpeechRecognition || window.webkitSpeechRecognition) || !window.isSecureContext) {
  sesDugmesi.disabled = sesAl("sesDeneDugmesi").disabled = true;
  sesAl("sesNot").textContent = window.isSecureContext
    ? "Bu tarayıcı sesle yazmayı desteklemiyor. Chrome ya da Edge kullanabilirsin."
    : "Sesle yazma için bu sayfayı sunucu bilgisayarında http://localhost:3000 adresinden aç.";
}
