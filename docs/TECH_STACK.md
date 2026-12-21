# Animora — Teknoloji ve Sürüm Kaydı

| Teknoloji | Kullanım | Sürüm / standart | Durum |
|---|---|---|---|
| HTML | Sayfa yapısı | HTML5 | Kullanılan standart |
| CSS | Görsel tasarım ve responsive yapı | CSS3 | Kullanılan standart |
| JavaScript | İstemci tarafı etkileşim | ECMAScript 2022 (ES13) | Önceki yol haritasında belirtilmiş |
| Git | Sürüm kontrolü | 2.x | Önceki yol haritasında belirtilmiş |
| GitHub | Kod deposu | Sabit sürüm numarası yok | Kullanılan hizmet |
| GitHub Pages | Statik yayın seçeneği | Sabit sürüm numarası yok | Kullanım kararı ayrıca doğrulanmalı |

## Henüz kesinleştirilmemiş kararlar
Backend, veritabanı, sunucu runtime'ı, frontend framework'ü, anime/manga veri API'si ve ödeme sağlayıcısı geçmiş kayıtlarda kesinleştirilmiş görünmüyor. Gereksinimler incelenip karar verilmeden bu alanlara teknoloji adı veya sürüm uydurulmamalıdır.

GitHub Pages tek başına güvenli kullanıcı hesabı, sunucu tarafı yetkilendirme, veritabanı veya ödeme altyapısı sağlamaz. Bu işlevler gerekiyorsa uygun backend mimarisi ayrıca seçilmelidir.

## FAZ-10 kimlik doğrulama durumu

`auth.html` Supabase kimlik doğrulama ile kayıt, giriş ve şifre sıfırlama arayüzünü içerir. İstemci tarafı doğrulama ve erişilebilir sekmeler eklenmiştir; parola tarayıcı depolamasına veya proje kaynaklarına yazılmaz. Supabase oturumları, parola özeti saklama, e-posta doğrulama ve şifre sıfırlama akışlarını sunucu tarafında yönetir. Sadece publishable/anon istemci anahtarı istemci yapılandırmasında bulunur; secret/service_role anahtarı kullanılmaz.

E-posta doğrulama ve şifre sıfırlama yönlendirmeleri yalnızca `http://` veya `https://` üzerinde açılırsa gönderilir. Supabase Dashboard → Authentication → URL Configuration bölümünde yayın adresi Site URL olarak eklenmeli ve statik auth sayfası Redirect URLs listesine eklenmelidir.

`profile.html` oturum korumalı kullanıcı profilidir. Görünen ad, biyografi, avatar URL'si ve gizlilik tercihlerinin düzenlenmesi Supabase oturumundaki `user_metadata` alanına yazılır; sunucu tarafı secret anahtarı veya dosya tabanlı avatar depolama kullanılmaz. Avatar yalnızca HTTPS URL üzerinden önizlenir. İzleme geçmişi, manga ilerleme durumu ve manga kütüphanesi mevcut tarayıcı `localStorage` anahtarlarından yalnızca oturum açıkken sayılır.

`library.html` oturum korumalı anime/manga kütüphanesidir. Anime ve manga kayıtları `animora-user:<kullanıcı-id>:anime-library` ve `animora-user:<kullanıcı-id>:manga-library` anahtarlarında kullanıcı kimliğine göre ayrılır. Liste, tarayıcıda arama, durum filtresi, sıralama, ekleme/çıkarma ve boş durum akışlarını içerir; hesaplar arası canlı senkronizasyon Supabase tablo ve RLS katmanı gerektirir.

## FAZ-17 yönetici paneli durumu

`admin.html` oturum açmış kullanıcılar için rol doğrulaması yapar. Yetki kararı istemcideki `user_metadata` alanına değil, Supabase JWT içindeki `app_metadata.role = "admin"` değerine ve `is_animora_admin()` güvenlik tanımlı fonksiyonuna dayalıdır. İstemci görünümü yalnızca yardımcı arayüzdür; kritik içerik, kullanıcı ve moderasyon değişiklikleri sunucu tablolarının RLS politikalarıyla ayrıca sınırlandırılmalıdır.

`supabase/migrations/2026122201_admin_panel.sql` yönetici kimlik denetimi ve değiştirilemez işlem kaydı için temel SQL/RLS örneğini içerir. Tam production kurulumu; içerik, kategori/tür, kullanıcı ve moderasyon tablolarının oluşturulmasını, politikalara bağlanmasını ve yönetici atamasının güvenli SQL/Dashboard akışıyla yapılmasını gerektirir.
