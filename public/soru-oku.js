// soru-oku.js - Excel ve Word dosyasından gelen bilgiyi soru listesine çevirir (Parça 13).
// Dosyanın içini iki hazır kütüphane açar: Excel'i read-excel-file, Word'ü mammoth.
// Moodle dosyalarını moodle.js okur (Parça 14).
// Bu dosya onların verdiği satırları okur ve hataları bulur. Sayfa kısmı sorular.html içindedir.
//
// Her soru şu şekle çevrilir:
//   { yer: "Satır 5", metin: "...", secenekler: ["", "", "", "", "", ""] (A-F), dogru: "B" ya da "", not: "" }

const SIKLAR = ["A", "B", "C", "D", "E", "F"];
const DOSYA_SINIRI = 2 * 1024 * 1024;        // En fazla 2 MB
const SORU_SINIRI = 100;                     // Bir dosyada en fazla 100 soru

// Soruya not ekler; önceki notun üstüne yazmaz.
function notEkle(soru, yazi) {
  soru.not = (soru.not + " " + yazi).trim();
}
function bosSoru(yer) {
  return { yer, metin: "", secenekler: SIKLAR.map(() => ""), dogru: "", not: "" };
}

// ---------- DOSYAYI AÇ ----------
// Döndürdüğü: { sorular, atlananlar }. atlananlar sadece Moodle dosyalarında dolu olabilir. Dosya uygun değilse, öğretmene gösterilecek yazıyla hata fırlatır.
async function dosyadanSorular(dosya) {
  const uzanti = dosya.name.split(".").pop().toLowerCase();
  if (uzanti === "xls" || uzanti === "doc") throw new Error("Bu eski bir dosya türü. Dosyayı ." + uzanti + "x olarak kaydedip yeniden seç.");
  if (!["xlsx", "docx", "xml", "gift", "txt"].includes(uzanti)) throw new Error("Sadece Excel (.xlsx), Word (.docx) ve Moodle (.xml, .gift, .txt) dosyası seçilebilir.");
  if (dosya.size > DOSYA_SINIRI) throw new Error("Dosya çok büyük. En fazla 2 MB olabilir.");

  const icerik = await dosya.arrayBuffer();
  if (uzanti === "xml" || uzanti === "gift" || uzanti === "txt") {
    const yazi = dosyaYazisi(icerik);                            // moodle.js
    return sinirKontrolu(uzanti === "xml" ? moodleXmlCoz(yazi) : giftCoz(yazi));
  }
  // .xlsx ve .docx aslında zip paketidir; bütün zip dosyaları "PK" harfleriyle başlar.
  // Uzantısı değiştirilmiş başka bir dosyayı böyle yakalarız.
  const ilk = new Uint8Array(icerik.slice(0, 2));
  const tamamMi = ilk[0] === 0x50 && ilk[1] === 0x4B;
  let sorular = null;
  if (tamamMi) {
    try {
      sorular = uzanti === "xlsx" ? await excelAc(icerik) : wordCoz(wordSatirlari(await wordAc(icerik)));
    } catch (hata) {
      if (hata.anlasilir) throw hata;        // Bizim yazdığımız açıklama
      console.error(hata);
    }
  }
  if (!sorular) throw new Error("Dosya açılamadı. Bozuk, şifreli ya da başka türde bir dosya olabilir.");
  return sinirKontrolu({ sorular, atlananlar: [] });
}
function sinirKontrolu(sonuc) {
  const sayi = sonuc.sorular.length;
  if (sayi > SORU_SINIRI) throw new Error("Dosyada " + sayi + " soru var. En fazla " + SORU_SINIRI + " soru alınabilir; dosyayı böl.");
  return sonuc;
}
function anlasilirHata(yazi) {
  return Object.assign(new Error(yazi), { anlasilir: true });
}
async function excelAc(icerik) {
  const sayfalar = await readXlsxFile(icerik);                  // [{ sheet: "Sorular", data: [[hücre, ...], ...] }]
  return excelCoz(sayfalar[0].data);                            // Sadece ilk sayfa okunur
}
async function wordAc(icerik) {
  // Resimler alınmaz; sadece yazı gerekli.
  const ayar = { convertImage: mammoth.images.imgElement(async () => ({ src: "" })) };
  return (await mammoth.convertToHtml({ arrayBuffer: icerik }, ayar)).value;
}

// ---------- EXCEL ----------
// Karşılaştırma için: "DOĞRU " → "dogru"
function sadelestir(yazi) {
  return String(yazi ?? "").trim().toLocaleLowerCase("tr").replace(/ğ/g, "g").replace(/ı/g, "i");
}
// Hücre sayı ya da doğru/yanlış da olabilir; yazıya çevir. (0.5 → "0,5")
function hucreYazisi(hucre) {
  if (hucre === null || hucre === undefined) return "";
  if (typeof hucre === "number") return String(hucre).replace(".", ",");
  if (typeof hucre === "boolean") return hucre ? "Doğru" : "Yanlış";
  return String(hucre).trim();
}

// satirlar: [[hücre, hücre, ...], ...]. İlk dolu satır başlıktır: Soru | A | B | C | D | E | F | Doğru
function excelCoz(satirlar) {
  const baslikNo = satirlar.findIndex((satir) => satir.some((h) => hucreYazisi(h) !== ""));
  const basliklar = baslikNo < 0 ? [] : satirlar[baslikNo].map(sadelestir);
  const soruSutunu = basliklar.indexOf("soru");
  const sikSutunlari = SIKLAR.map((harf) => basliklar.indexOf(harf.toLowerCase()));
  const dogruSutunu = basliklar.findIndex((b) => ["dogru", "dogru cevap", "cevap"].includes(b));
  if (soruSutunu < 0) throw anlasilirHata("İlk satırda \"Soru, A, B, C, D, E, F, Doğru\" başlıkları olmalı. Örnek şablona bak.");

  const sorular = [];
  satirlar.forEach((satir, i) => {
    if (i <= baslikNo || satir.every((h) => hucreYazisi(h) === "")) return;      // Başlık ve boş satırlar
    const al = (sutun) => (sutun < 0 ? "" : hucreYazisi(satir[sutun]));
    const soru = bosSoru("Satır " + (i + 1));
    soru.metin = al(soruSutunu);
    soru.secenekler = sikSutunlari.map(al);
    soru.dogru = dogruyuBul(al(dogruSutunu), soru.secenekler);
    // Excel "1/2" yazınca onu tarihe çevirir; asıl yazıyı bilemeyiz, öğretmen düzeltsin.
    const tarihVar = [soruSutunu, ...sikSutunlari].some((s) => s >= 0 && satir[s] instanceof Date);
    if (tarihVar) {
      soru.secenekler = sikSutunlari.map((s) => (s >= 0 && satir[s] instanceof Date ? "" : al(s)));
      if (satir[soruSutunu] instanceof Date) soru.metin = "";
      soru.not = "Excel bir hücreyi tarihe çevirmiş. O kutuyu elle doldur.";
    }
    sorular.push(soru);
  });
  if (sorular.length === 0) throw anlasilirHata("Dosyada başlık satırından sonra soru bulunamadı.");
  return sorular;
}

// "B", "b)", "B) Ankara" ya da şıkkın kendi yazısı → "B". Anlaşılmazsa yazılanı olduğu gibi bırakır (hata olarak görünür).
function dogruyuBul(yazi, secenekler) {
  const temiz = yazi.trim();
  if (temiz === "") return "";
  if (/^[A-F]$/i.test(temiz)) return temiz.toUpperCase();
  const ayni = secenekler.findIndex((s) => s !== "" && sadelestir(s) === sadelestir(temiz));
  if (ayni >= 0) return SIKLAR[ayni];
  const harf = /^([A-F])\s*[).:-]/i.exec(temiz);
  return harf ? harf[1].toUpperCase() : temiz;
}

// ---------- WORD ----------
// mammoth'un verdiği HTML'den satırları çıkarır: [{ yazi: "A) Ankara", madde: false }]
// DOMParser: HTML'i sayfaya eklemeden okur; içindeki hiçbir kod çalışmaz.
function wordSatirlari(html) {
  const belge = new DOMParser().parseFromString(html, "text/html");
  belge.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
  const satirlar = [];
  belge.querySelectorAll("p, li, h1, h2, h3, h4, h5, h6").forEach((e) => {
    const kopya = e.cloneNode(true);
    kopya.querySelectorAll("ol, ul, p").forEach((ic) => ic.remove());            // İç içe olanlar ayrıca gelecek
    // Aynı satırda sekmeyle ayrılmış şıklar olabilir: "A) 3 [sekme] B) 4"
    kopya.textContent.split(/\n|\t+(?=[A-Fa-f]\s*[).])/).forEach((yazi) => {
      const temiz = yazi.replace(/\s+/g, " ").trim();
      if (temiz !== "") satirlar.push({ yazi: temiz, madde: e.tagName === "LI" });
    });
  });
  return satirlar;
}

// "Soru: ..." yeni soru başlatır, "A) ..." şık, "Doğru: B" doğru cevaptır.
// Word "A)" yazınca kendiliğinden madde listesi yapabilir; o zaman harf yazıda görünmez.
// Bu yüzden sorudan sonra gelen maddeler sırayla A, B, C... sayılır.
function wordCoz(satirlar) {
  const sorular = [];
  let soru = null, sikBasladi = false;
  for (const { yazi, madde } of satirlar) {
    const yeni = /^soru\s*\d*\s*[:.)-]\s*(.*)$/i.exec(yazi) || (madde ? null : /^\d+\s*[.)]\s+(.*)$/.exec(yazi));
    const sik = /^([A-F])\s*[).]\s*(.*)$/i.exec(yazi);
    const dogru = /^(?:do[ğg]ru(?:\s+cevap)?|cevap)\s*:\s*(.*)$/i.exec(yazi);
    if (yeni) {
      soru = bosSoru("Soru " + (sorular.length + 1));
      soru.metin = yeni[1];
      sikBasladi = false;
      sorular.push(soru);
    } else if (!soru) {
      continue;                                                                  // İlk sorudan önceki açıklamalar
    } else if (dogru) {
      soru.dogru = dogruyuBul(dogru[1], soru.secenekler);
    } else if (sik) {
      const sira = SIKLAR.indexOf(sik[1].toUpperCase());
      if (soru.secenekler[sira] !== "") notEkle(soru, sik[1].toUpperCase() + " şıkkı iki kez yazılmış.");
      soru.secenekler[sira] = sik[2];
      sikBasladi = true;
    } else if (madde) {
      const sira = soru.secenekler.indexOf("");
      if (sira < 0) notEkle(soru, "En fazla 6 şık olabilir. Fazlası alınmadı: \"" + yazi + "\".");
      else soru.secenekler[sira] = yazi;
      sikBasladi = true;
    } else if (!sikBasladi) {
      soru.metin = (soru.metin + " " + yazi).trim();                             // Sorunun ikinci satırı
    } else {
      notEkle(soru, "Anlaşılmayan satır alınmadı: \"" + yazi + "\".");
    }
  }
  if (sorular.length === 0) throw anlasilirHata("Dosyada soru bulunamadı. Her soru \"Soru:\" ile başlamalı. Örnek şablona bak.");
  return sorular;
}

// ---------- HATA BULMA ----------
// Sorudaki hataları yazı listesi olarak döndürür (boş liste = sorun yok). Sunucu da aynı kuralları ayrıca kontrol eder.
function soruHatalari(soru) {
  const hatalar = [];
  if (soru.not) hatalar.push(soru.not);
  const metin = soru.metin.trim();
  const dolular = soru.secenekler.map((s) => s.trim()).filter((s) => s !== "");
  if (metin === "") hatalar.push("Soru metni boş.");
  if (metin.length > 200) hatalar.push("Soru en fazla 200 karakter olabilir (şu an " + metin.length + ").");
  if (dolular.length === 1) hatalar.push("En az 2 şık olmalı. (Açık uçlu soruda hiç şık yazılmaz.)");
  if (dolular.some((s) => s.length > 100)) hatalar.push("Bir şık en fazla 100 karakter olabilir.");
  if (new Set(dolular).size < dolular.length) hatalar.push("İki şık aynı.");
  if (soru.dogru !== "") {
    const sira = SIKLAR.indexOf(soru.dogru);
    if (dolular.length === 0) hatalar.push("Doğru cevap yazılmış ama şık yok.");
    else if (sira < 0) hatalar.push("Doğru cevap A-F arası bir harf olmalı (yazılan: " + soru.dogru + ").");
    else if (soru.secenekler[sira].trim() === "") hatalar.push("Doğru cevap " + soru.dogru + " yazılmış ama " + soru.dogru + " şıkkı boş.");
  }
  return hatalar;
}

// Sunucuya gönderilecek hale getirir: boş şıklar atılır, doğru şıkkın yeni sırası bulunur.
function gonderilecekSoru(soru) {
  const dolular = SIKLAR.filter((harf, i) => soru.secenekler[i].trim() !== "");
  return {
    metin: soru.metin.trim(),
    secenekler: dolular.map((harf) => soru.secenekler[SIKLAR.indexOf(harf)].trim()),
    dogruSira: soru.dogru === "" ? null : dolular.indexOf(soru.dogru)
  };
}
