# Açıklama Notları

Her parça bitince buraya kısa bir not eklenir: hangi dosyalar, ne işe yarıyor, nasıl çalışıyor.

## Parça 0 - Hazırlık

**Kurulan programlar (winget ile):**
- **Node.js** (v26.14.0, LTS): JavaScript'i tarayıcı dışında, sunucuda çalıştırır. Yanında **npm** gelir (kütüphane indirme aracı).
- **Git** (2.56.1): Kodun her halini "commit" olarak kaydeder, eski hallere dönmeyi sağlar.
- **GitHub CLI** (`gh`, 2.106.0): GitHub işlerini (repo açma, ortak davet etme) komut satırından yapar.

**Dosyalar:**
- `.gitignore`: Git'in takip etmeyeceği dosyaların listesi. `node_modules`, `.env` (gizli bilgiler) ve veri tabanı dosyaları GitHub'a gitmez.
- `ILERLEME.md`: Parçaların durumu (yapılacak / bitti).
- `ACIKLAMA.md`: Bu dosya. Her parçanın kısa notu.
- `CLAUDE.md`, `YOL-HARITASI.md`: Bizim yazdığımız kurallar ve plan.

**Nasıl çalışıyor:**
- `git init` ile klasör bir Git deposu yapıldı. Ana dal: `main`.
- Yazar adı sadece bu proje için `Mustafa Berk Kılıçaslan` olarak ayarlandı (`git config`).
- Her commit mesajının sonuna `Co-authored-by: Efe Bafralı <efebafrali08@gmail.com>` satırı eklenir. GitHub bu satırı görünce commit'i Efe'nin hesabına da bağlar ve iki profil resmini yan yana gösterir.
- `gh repo create` ile public repo açıldı ve ilk commit gönderildi (push).
- Efe, repoya "push" (yazma) yetkisiyle ortak (collaborator) olarak davet edildi.

**Repo:** https://github.com/kilicaslanmustafaberk/donem-bitirme-projesi-canli-anket
