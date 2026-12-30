// moodle.js - Moodle ile soru alışverişi (Parça 14). Moodle'a bağlanmaz, sadece dosya okur ve yazar.
//   Okunan: Moodle XML (.xml) ve GIFT (.gift, .txt). GIFT = Moodle'ın düz yazı soru biçimi.
//   Yazılan: Moodle XML.
// Soru şekli soru-oku.js ile aynıdır: { yer, metin, secenekler (A-F), dogru, not }.
// Okuma fonksiyonları { sorular, atlananlar } döndürür. atlananlar: alınamayan soruların yazılı listesi.
// bosSoru, notEkle, anlasilirHata ve SIKLAR soru-oku.js içindedir.

// Alınmayan soru türlerinin Türkçe adları (atlananlar listesinde görünür).
const MOODLE_TURLERI = {
  truefalse: "doğru/yanlış sorusu", shortanswer: "kısa cevap sorusu", matching: "eşleştirme sorusu",
  numerical: "sayısal soru", cloze: "boşluk doldurma sorusu", description: "sadece açıklama, soru değil",
  calculated: "hesaplamalı soru", ddwtos: "sürükle bırak sorusu"
};
function atlandi(no, ad, sebep) {
  const kisa = ad.length > 60 ? ad.slice(0, 60) + "..." : ad;
  return "Soru " + no + (kisa ? " (" + kisa + ")" : "") + ": " + sebep;
}

// Dosyanın harflerini çözer. Önce UTF-8 dener; olmazsa eski Türkçe Windows dosyasıdır (windows-1254).
function dosyaYazisi(icerik) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(icerik);
  } catch (hata) {
    return new TextDecoder("windows-1254").decode(icerik);
  }
}

// ---------- YAZI TEMİZLEME ----------
// Moodle yazıları çoğunlukla HTML'dir ("<p>2 + 2 <b>kaçtır</b>?</p>"). Bize düz yazı gerekir.
// bicim: "html", "plain_text" ya da başka/boş (o zaman içinde HTML etiketi varsa HTML sayılır).
// Döndürdüğü: { yazi, resimli }
function duzYazi(ham, bicim) {
  const htmlMi = bicim === "html" ||
    (bicim !== "plain_text" && /<\/?(p|br|div|span|b|i|u|em|strong|sub|sup|img|ul|ol|li|a|h\d|pre|code|table)\b[^>]*>|&(#\d+|[a-z]+);/i.test(ham));
  if (!htmlMi) return { yazi: ham.replace(/\r\n?/g, "\n").trim(), resimli: false };

  // DOMParser: HTML'i sayfaya eklemeden okur; içindeki hiçbir kod çalışmaz, resimler yüklenmez.
  const belge = new DOMParser().parseFromString(ham.replace(/\s+/g, " "), "text/html");
  const resimli = belge.querySelector("img, audio, video, object, iframe, svg") !== null;
  belge.querySelectorAll("script, style").forEach((e) => e.remove());
  belge.querySelectorAll("sup").forEach((e) => e.prepend("^"));                  // x² düz yazıda "x2" olmasın, "x^2" olsun
  belge.querySelectorAll("br, p, div, li, tr, pre, h1, h2, h3, h4, h5, h6").forEach((e) => {
    if (e.tagName === "BR") e.replaceWith("\n");
    else { e.prepend("\n"); e.append("\n"); }
  });
  const yazi = belge.body.textContent.replace(/[^\S\n]+/g, " ").replace(/ *\n\s*/g, "\n").trim();
  return { yazi, resimli };
}

// Okunan şıklardan soruyu kurar. XML ve GIFT ortak kullanır.
//   siklar: [{ yazi, resimli, puan }]  (puan 100 = doğru şık)
// Birden çok doğru cevap varsa null döndürür: uygulamada bir sorunun tek doğru şıkkı olur.
function soruyuKur(no, govde, siklar, cokluMu) {
  const dogrular = siklar.map((s, i) => (s.puan >= 99.9 ? i : -1)).filter((i) => i >= 0);
  if (dogrular.length > 1 || (cokluMu && siklar.filter((s) => s.puan > 0).length > 1)) return null;

  const soru = bosSoru("Soru " + no);
  soru.metin = govde.yazi;
  siklar.slice(0, SIKLAR.length).forEach((s, i) => (soru.secenekler[i] = s.yazi.replace(/\s*\n\s*/g, " ")));
  if (dogrular.length === 1 && dogrular[0] < SIKLAR.length) soru.dogru = SIKLAR[dogrular[0]];
  if (siklar.length > SIKLAR.length) notEkle(soru, "Dosyada " + siklar.length + " şık var, ilk 6'sı alındı. Şıkları kontrol et.");
  if (siklar.slice(0, SIKLAR.length).some((s) => s.yazi === "")) notEkle(soru, "Bir şıkkın yazısı yok.");
  if (govde.resimli || siklar.some((s) => s.resimli)) notEkle(soru, "Resim ya da ses alınmadı. Soruyu düzelt ya da çıkar.");
  return soru;
}

// ---------- MOODLE XML OKUMA ----------
// <quiz> içinde her <question type="..."> bir sorudur.
function moodleXmlCoz(yazi) {
  const bas = yazi.slice(0, Math.max(0, yazi.indexOf("<quiz")));
  const belge = new DOMParser().parseFromString(yazi.replace(/^\uFEFF/, "").trimStart(), "application/xml");
  // Moodle dosyasında DOCTYPE olmaz; onunla kısa bir dosya devasa büyüyebilir (XML bombası), kabul etmiyoruz.
  if (/<!(DOCTYPE|ENTITY)/i.test(bas) || belge.querySelector("parsererror") || belge.documentElement.tagName !== "quiz") {
    throw anlasilirHata("Bu dosya bir Moodle XML soru dosyası değil ya da bozuk.");
  }
  // Bir etiketin DOĞRUDAN içindeki alt etiketi bulur (derindekilerle karışmasın).
  const alt = (e, ad) => [...(e ? e.children : [])].find((c) => c.tagName === ad);
  const oku = (e) => {
    const metin = alt(e, "text");
    const sonuc = duzYazi(metin ? metin.textContent : "", e ? e.getAttribute("format") : "");
    if (alt(e, "file")) sonuc.resimli = true;
    return sonuc;
  };

  const sorular = [], atlananlar = [];
  let no = 0;
  for (const s of belge.documentElement.children) {
    const tur = s.getAttribute("type");
    if (s.tagName !== "question" || tur === "category") continue;                 // category = klasör adı, soru değil
    no++;
    const govde = oku(alt(s, "questiontext"));
    const ad = oku(alt(s, "name")).yazi;
    if (tur === "essay") {
      sorular.push(soruyuKur(no, govde, [], false));
    } else if (tur === "multichoice") {
      const siklar = [...s.children].filter((c) => c.tagName === "answer")
        .map((c) => ({ ...oku(c), puan: Number(c.getAttribute("fraction")) || 0 }));
      const tekMi = alt(s, "single");
      const soru = soruyuKur(no, govde, siklar, tekMi !== undefined && /^(false|0)$/.test(tekMi.textContent.trim()));
      if (!soru) atlananlar.push(atlandi(no, ad, "birden çok doğru cevabı var"));
      else {
        if (siklar.length === 0) notEkle(soru, "Dosyada bu sorunun şıkları yok.");
        sorular.push(soru);
      }
    } else {
      atlananlar.push(atlandi(no, ad, (MOODLE_TURLERI[tur] || "bu tür") + " alınmıyor"));
    }
  }
  return { sorular, atlananlar };
}

// ---------- GIFT OKUMA ----------
// Örnek:  ::Başkent:: Türkiye'nin başkenti neresidir? { ~İstanbul =Ankara ~İzmir }
//   = doğru şık, ~ yanlış şık, # şıkkın açıklaması, {} açık uçlu, // yorum satırı. Sorular boş satırla ayrılır.
// Yazının içindeki özel harflerin önünde \ olur: \= gibi. Onları önce gizli harflere çevirip en sonda geri koyarız.
const GIFT_OZEL = "~=#{}:\\n";
function giftSakla(yazi) {
  return yazi.replace(/\\([~=#{}:\\n])/g, (hepsi, harf) => String.fromCharCode(0xE000 + GIFT_OZEL.indexOf(harf)));
}
function giftGeriKoy(yazi) {
  return yazi.replace(/[\uE000-\uE007]/g, (h) => (h === "\uE007" ? "\n" : GIFT_OZEL[h.charCodeAt(0) - 0xE000]));
}
// "[html]..." gibi başta biçim yazıyorsa ayırır, sonra düz yazıya çevirir.
function giftYazisi(ham) {
  const parca = /^\s*\[(html|moodle|plain|markdown)\]([\s\S]*)$/.exec(ham);
  const bicim = !parca ? "" : parca[1] === "plain" ? "plain_text" : parca[1];
  return duzYazi(giftGeriKoy(parca ? parca[2] : ham), bicim);
}

function giftCoz(yazi) {
  const satirlar = giftSakla(yazi.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n")).split("\n")
    .filter((s) => !/^\s*(\/\/|\$CATEGORY:)/.test(s));
  const bloklar = satirlar.join("\n").split(/\n\s*\n/).map((b) => b.trim()).filter((b) => b !== "");

  const sorular = [], atlananlar = [];
  let parantezli = 0;
  bloklar.forEach((blok, i) => {
    const no = i + 1;
    const baslik = /^::([\s\S]*?)::/.exec(blok);
    const govde = baslik ? blok.slice(baslik[0].length) : blok;
    const ac = govde.indexOf("{"), kapa = govde.lastIndexOf("}");
    const ad = giftYazisi(baslik ? baslik[1] : (ac < 0 ? govde : govde.slice(0, ac))).yazi;
    if (ac < 0 && kapa < 0) return atlananlar.push(atlandi(no, ad, MOODLE_TURLERI.description));
    if (ac < 0 || kapa < ac) return atlananlar.push(atlandi(no, ad, "süslü parantezi eksik"));
    parantezli++;

    // Şıklar cümlenin ortasındaysa yerine çizgi konur: "Türkiye'nin başkenti _____ şehridir."
    const son = govde.slice(kapa + 1).trim();
    const metin = giftYazisi(govde.slice(0, ac).trim() + (son ? " _____ " + son : ""));
    const cevap = govde.slice(ac + 1, kapa).replace(/####[\s\S]*$/, "").trim();   // #### = genel açıklama
    if (cevap === "") return sorular.push(soruyuKur(no, metin, [], false));

    const ilkSik = cevap.search(/[=~]/);
    const tur = cevap.startsWith("#") ? "numerical"
      : /^(T|F|TRUE|FALSE)\s*(#|$)/i.test(cevap) ? "truefalse"
      : /=[^~=]*->/.test(cevap) ? "matching"
      : ilkSik !== 0 ? "" : !cevap.includes("~") ? "shortanswer" : "multichoice";
    if (tur === "") return atlananlar.push(atlandi(no, ad, "şıklar anlaşılamadı"));
    if (tur !== "multichoice") return atlananlar.push(atlandi(no, ad, MOODLE_TURLERI[tur] + " alınmıyor"));

    const siklar = cevap.match(/[=~][^=~]*/g).map((parca) => {
      const yuzde = /^[=~]\s*%(-?[\d.]+)%/.exec(parca);                           // ~%50%şık = yüzde 50 puanlı
      const ham = parca.slice(yuzde ? yuzde[0].length : 1).split("#")[0];
      return { ...giftYazisi(ham), puan: yuzde ? Number(yuzde[1]) : parca[0] === "=" ? 100 : 0 };
    });
    const soru = soruyuKur(no, metin, siklar, !siklar.some((s) => s.puan >= 99.9));
    if (soru) sorular.push(soru);
    else atlananlar.push(atlandi(no, ad, "birden çok doğru cevabı var"));
  });
  if (parantezli === 0) throw anlasilirHata("Dosyada GIFT sorusu bulunamadı. Şıklar { } içinde olmalı.");
  return { sorular, atlananlar };
}

// ---------- MOODLE XML YAZMA ----------
// sorular: sunucudan gelen hazır sorular [{ metin, tur, secenekler, dogruSira }]. Döndürdüğü: dosyanın yazısı.
// Etiketleri tarayıcının XML aracı kurar; soruda < ya da & olsa da dosya bozulmaz.
function moodleXmlYaz(sorular) {
  const belge = document.implementation.createDocument(null, "quiz");
  function ekle(ust, ad, yazi, ozellikler) {
    const e = belge.createElement(ad);
    for (const [k, v] of Object.entries(ozellikler || {})) e.setAttribute(k, v);
    if (yazi !== null) e.textContent = yazi;
    ust.append(e, "\n");
    return e;
  }
  // <ad format="plain_text"><text>...</text></ad>. XML'de yasak olan görünmez harfler atılır.
  const yaziEkle = (ust, ad, yazi, ozellikler) =>
    ekle(ekle(ust, ad, null, { format: "plain_text", ...ozellikler }), "text", yazi.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, ""));

  for (const soru of sorular) {
    const acikMi = soru.tur === "acik";
    const s = ekle(belge.documentElement, "question", null, { type: acikMi ? "essay" : "multichoice" });
    ekle(ekle(s, "name", null), "text", [...soru.metin.replace(/\s+/g, " ")].slice(0, 80).join(""));   // Moodle listesinde görünen ad
    yaziEkle(s, "questiontext", soru.metin);
    ekle(s, "defaultgrade", "1");
    ekle(s, "penalty", "0");
    ekle(s, "hidden", "0");
    if (acikMi) {
      ekle(s, "responseformat", "editor");
      ekle(s, "responserequired", "1");
      ekle(s, "responsefieldlines", "10");
      ekle(s, "attachments", "0");
      yaziEkle(s, "graderinfo", "");
      yaziEkle(s, "responsetemplate", "");
    } else {
      ekle(s, "single", "true");
      ekle(s, "shuffleanswers", "false");
      ekle(s, "answernumbering", "ABCD");
      soru.secenekler.forEach((sik, i) => yaziEkle(s, "answer", sik, { fraction: i === soru.dogruSira ? "100" : "0" }));
    }
  }
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(belge);
}
