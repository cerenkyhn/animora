# Animora Güvenlik Kontrolleri

## Kimlik doğrulama

- Kullanıcı kayıt, giriş ve sıfırlama akışları Supabase Auth üzerinden yapılır.
- İstemci güçlü parola biçimini zorlar; Supabase Dashboard'daki minimum parola ve e-posta doğrulama ayarları da etkin tutulmalıdır.
- Giriş 15 dakikada en fazla 5 deneme ile; kayıt ve sıfırlama 1 saat içinde 3 deneme ile istemci tarafında sınırlandırılır.
- Teknik Supabase hata mesajları kullanıcıya ayrıntı olarak gösterilmez.
- Canlı ortamda Supabase CAPTCHA ve sunucu tarafı rate-limit kontrolü ayrıca etkinleştirilmelidir.

## Yetkilendirme

- Yönetici kararı yalnızca JWT içindeki `app_metadata.role = "admin"` ve `is_animora_admin()` RPC sonucu ile verilmelidir.
- Özel kritik işlemler Supabase tablo RLS politikalarında ayrı denetlenmelidir.
- `admin_audit_log` yalnızca yönetici okuyabilir, yönetici kendi `actor_id` değeriyle ekleme yapabilir; güncelleme/silme kapsamı kaldırılmıştır.

## İstemci güvenliği

- Oturum ve parola bilgileri tarayıcıya veya kaynak dosyasına yazılmaz.
- Kimlik sayfalarında CSP, Referrer Policy ve Permissions Policy meta kontrolü bulunur.
- Dinamik kullanıcı verileri HTML dizgesine eklenmek yerine DOM metin düğümleriyle gösterilir.
- İçerik ve moderasyon verileri canlı veritabanına taşınmadan önce kullanıcı girdileri sunucu tarafında da doğrulanmalıdır.

## Gizli bilgiler ve bağımlılıklar

- İstemcide yalnızca Supabase publishable/anon anahtarı kullanılmalıdır.
- Service role/secret anahtarları tarayıcı, GitHub, HTML veya JavaScript kaynaklarına eklenmemelidir.
- `.env`, `.env.*` ve `*.local` dosyaları Git'e alınmaz.
- Supabase JS CDN sürümü kilitli sürümden yüklenir; değişikliklerden önce CDN bağımlılığı güvenlik açısı açısından kontrol edilmelidir.

## Yedekleme ve geri yükleme

- Supabase için haftalık otomatik yedekleme ve anlık/kapasite planına göre Point-in-Time Recovery etkinleştirilmelidir.
- Üretim öncesi SQL migration dosyaları sürüm kontrolünde tutulmalı ve staging projesinde uygulanmalıdır.
- Geri yükleme testi en az çeyreklik yapılmalı; tablo, RLS, kullanıcı oturumu ve yönetici RPC kontrolleri doğrulanmalıdır.
- Her kritik migration öncesi son yedekleme anı ve kurtarma/rollback talimatı kayıt altına alınmalıdır.
