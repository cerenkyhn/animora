# Animora — C Aşaması Paketi

Animora; anime ve manga içeriklerini keşfetme, takip etme ve kişisel listeler oluşturma deneyimi sunmayı hedefleyen bir web platformudur.

Bu paket, danışman formundaki **C — Yol Haritası (Roadmap)** ölçütlerini karşılamak amacıyla düzenlenmiştir.

## Teknolojiler
- HTML5
- CSS3
- JavaScript (ECMAScript 2022 / ES13)
- Git ve GitHub

Backend, veritabanı, framework, API ve ödeme altyapısı henüz seçilmemiştir.

## Klasör Yapısı
- `index.html`: temel ana sayfa ve belge girişi
- `anime-detail.html`: anime ayrıntı, karakter, ilgili içerik ve puanlama sayfası
- `watch.html`: bölüm listesi, video oynatıcı, gezinme, ilerleme ve geçmiş sayfası
- `profile.html`: oturum korumalı kullanıcı profili, biyografi, avatar, gizlilik, öneri/bildirim tercihleri, topluluk moderasyonu ve içerik istatistikleri
- `library.html`: oturum korumalı kişisel anime/manga kütüphanesi, durum filtreleri, sıralama ve boş durumlar
- `admin.html`: oturum ve sunucu RPC doğrulamasıyla korunan yönetim paneli; içerik, kategori/tür, kullanıcı, moderasyon ve işlem kaydı ekranları
- `src/css/`: stil dosyaları
- `src/js/`: istemci tarafı JavaScript dosyaları
- `assets/images/`: görsel varlıkları
- `assets/icons/`: ikon dosyaları
- `docs/`: proje kararları ve çalışma belgeleri
- `phases/`: 20 fazın görev ve rapor dosyaları

## Adlandırma Standardı
- Klasörler ve statik dosyalar için küçük harf, kelime ayrımı olarak tire kullanılır.
- HTML dosyaları kısa ve anlamlı tutulur (`index.html`, `catalog.html`).
- CSS ve JavaScript dosyaları sayfaya göre isimlendirilir (`style.css`, `app.js`).
- Markdown dosyaları büyük harfli faz adını korur (`FAZ-01.md`) veya açıklayıcı küçük harfli dosya adı kullanır.
- Görseller için içerik ve kullanımını anlatan isimler kullanılır (`anime-card-placeholder.webp`).

## Yerel Çalıştırma
Ana sayfayı çift tıklayarak veya Windows'ta bir terminalde proje klasöründe şu komutla açabilirsiniz:

```powershell
Start-Process .\index.html
```

## Yayın

Statik yayın GitHub Pages ve `.github/workflows/deploy-pages.yml` workflow'u ile hazırlanmıştır. Production alan adı, DNS, HTTPS doğrulaması, Supabase URL ayarları ve gerçek canlı testler henüz dış sistem erişimi gerektirdiği için kullanıcı onayı ve canlı ortam bilgileri beklenmektedir.

Yayın öncesi/sonrası adımlar, güvenlik başlıkları, yedekleme ve geri dönüş prosedürü için `docs/DEPLOYMENT.md` dosyasına bakın.

## İçerik
- `ROADMAP.md`: Genel yol haritası, 20 faz bağlantısı, dört temel kalite ilkesi ve C kontrol listesi.
- `phases/FAZ-01.md` … `phases/FAZ-20.md`: Her faz için ayrı TODO dosyası.
- `docs/TECH_STACK.md`: Teknolojiler, bilinen sürümler ve henüz kesinleşmeyen kararlar.
- `docs/GITHUB_WORKFLOW.md`: Faz bazlı GitHub ve commit/push çalışma düzeni.
- `.cursor/rules/animora.mdc`: AI geliştirme kuralları.
- `premium.html`, `PREMIUM_ABONELIK.md` ve `PROJE_MAKALESI.md`: Depodaki mevcut Premium sayfası ve proje dokümanları korunur.

## GitHub'a ekleme
ZIP'i açtıktan sonra içindeki dosya ve klasörleri Animora deposunun kök dizinine yükleyin. `.cursor` klasörünün gizli klasör olabileceğini unutmayın; dosya yöneticisinde görünmüyorsa gizli dosyaları göster seçeneğini açın.

Dosyaların GitHub'a yüklenmesi ve uygulamanın test edilmesi ayrı işlemlerdir. Bu paket tek başına canlıya alınmış bir uygulama anlamına gelmez.
