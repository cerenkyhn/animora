# Animora Yayın ve Geri Dönüş Rehberi

## Yayın ortamı

- Birincil statik barındırıcı: GitHub Pages.
- Dal: `main`.
- Yayın yöntemi: `.github/workflows/deploy-pages.yml` GitHub Actions workflow'u.
- Backend: Supabase projesi; yalnızca istemci tarafında publishable/anon anahtar bulunur.
- Gizli anahtar: Service role, secret veya kişisel erişim token'ı repository veya workflow secret olarak bile HTML/JavaScript içine yazılmaz.

## Yayın öncesi kontrol

Yerel test için VS Code Live Server adresi `http://127.0.0.1:5500` ise Supabase Authentication → URL Configuration bölümünde:

- Site URL: `http://127.0.0.1:5500`
- Redirect URL: `http://127.0.0.1:5500/auth.html`

1. Supabase Dashboard'da Production ortamını doğrula.
2. Authentication → URL Configuration bölümünde Site URL alanını gerçek yayın alan adına ayarla.
3. `https://<canli-domain>/auth.html` adresini Redirect URLs listesine ekle.
4. Parola politikasını, e-posta doğrulaması, CAPTCHA ve sunucu tarafı rate limit ayarlarını etkinleştir.
   Supabase'in varsayılan e-posta gönderim sınırı saatte 2 e-postadır; tekrar denemeler `429` hatası doğurabilir. Uygulama bu yanıtı kullanıcıya bekleme süresi ve SMTP bilgisini göstererek açıklar. Canlı kullanım için Authentication → Emails → SMTP Settings bölümünde özel SMTP sağlayıcısı yapılandırın ve sağlayıcının limitlerine uyun.
5. Migration dosyalarını yayın öncesi staging veya üretim veritabanına sürüm sırasıyla uygula.
6. RLS, yönetici RPC ve audit log kontrollerini gerçek oturumlarla doğrula.
7. Yedekleme/PITR durumunu ve son yedekleme zamanını kaydet.
8. Domain ve HTTPS için DNS doğrulama kayıtlarını ayarla.
9. GitHub Pages → Settings → Pages altında Build and deployment kaynağını `GitHub Actions` olarak seç.

## Arama motorları

- `robots.txt` genel sayfaların taranmasına izin verir ve `sitemap.xml` herkese açık temel sayfaları listeler.
- Google'ın siteyi bulması ve sonuçlara eklemesi zaman alabilir; arama sırası veya belirli bir sorguda görünme garantisi yoktur.
- Google Search Console'da URL-prefix mülkü olarak `https://cerenkyhn.github.io/animora/` ekleyip sahipliği doğrulayın, ardından `/animora/sitemap.xml` site haritasını gönderin ve URL Denetimi'nden ana sayfa için indeksleme isteyin.
- Siteyi yalnızca `Animora` diye aratmak yeni bir siteyi buldurmayabilir. Doğrudan URL ile test edin veya `site:cerenkyhn.github.io/animora` sorgusunu kullanın.

## HTTPS ve güvenlik başlıkları

GitHub Pages HTTPS'i ve TLS sertifikasını otomatik yönetir; özel alan adı kullanılıyorsa DNS doğrulaması tamamlanmalı ve "Enforce HTTPS" etkinleştirilmelidir.

GitHub Pages sunucu seviyesi `Strict-Transport-Security`, `X-Frame-Options`, `Permissions-Policy` veya `Content-Security-Policy` başlıklarını sağlayamayabilir. Sayfalardaki mevcut meta CSP ve Permissions Policy kontrolleri uygulanır; sunucu başlığı desteği yalnızca daha gelişmiş bir barındırıcıda doğrulanabilir.

## Hata izleme ve bakım

- İlk canlı kontrolü için `index.html`, `catalog.html`, `anime-detail.html`, `manga-catalog.html`, `manga-detail.html`, `watch.html`, `manga-reader.html`, `auth.html`, `library.html`, `profile.html`, `admin.html` ve `404.html` açılır.
- Supabase Dashboard'da Auth hataları, migration/RLS hataları ve tablo erişimleri izlenir.
- GitHub Actions Deployments ve Pages bildirimleri yayın hatalarını izlemek için kullanılır.
- Hassas kullanıcı verisi veya teknik secret içeren üçüncü taraf hata izleme sistemi canlıya alınmadan önce veri işleme ve gizlilik incelemesi yapılır.

## Yedekleme ve geri dönüş

1. Yeni sürüm öncesi Supabase yedeğinin oluşturulduğunu doğrula.
2. Migration sırasında oluşan hatayı ana uygulamayı bozmadan düzelt; SQL değişikliği geri alınamıyorsa yeni düzeltme migration'u ekle.
3. Statik sürüm geri dönüşü için GitHub `main` dalındaki önceki bilinen iyi commit'i yeniden yayınla.
4. İçerik veritabanı geri dönüşünde yalnızca dokümante edilmiş yedekten ya da PITR noktasından geri yükleme yap; canlı kullanıcı oturumlarını ve RLS davranışını yeniden doğrula.
5. Geri dönüş sonrası 11 temel sayfa ve kritik kimlik, kütüphane, profil, yönetici akışlarını yeniden test et.

## Canlı kabul kriterleri

- HTTPS üzerinden ana sayfa ve temel sayfalara erişim.
- Kırık dahili bağlantı ve konsol hatası olmaması.
- Supabase site URL/redirect yapılandırmasının gerçek domainle uyumlu olması.
- Gerçek kayıt/giriş/oturum ve yetkisiz yönetici erişimi kontrolleri.
- Mobil, tablet ve masaüstü temel akışlarında yatay taşma olmaması.
- Son yedekleme ve geri dönüş talimatının kayıt altına alınması.

## Canlı yayın durumu

- Birincil GitHub Pages adresi: `https://cerenkyhn.github.io/animora/`
- GitHub Pages HTTPS/TLS kontrolü: Aktif.
- Statik yayın akışı: `.github/workflows/deploy-pages.yml`.
- Özel domain kullanılmadığı sürece GitHub Pages adresi birincil canlı alan adıdır.
- Supabase Authentication Site URL ve Redirect URL değerleri gerçek canlı alan adının son ekiyle güncellenmelidir.
