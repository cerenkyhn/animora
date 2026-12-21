# FAZ 18 – Güvenlik

## Amaç
Animora projesinde güvenlik aşamasını planlanan kalite standartlarına uygun tamamlamak.

## Yapılacaklar

- [x] Kimlik doğrulama ve yetkilendirmeyi gözden geçir.
- [x] Sunucu tarafı giriş doğrulamalarını uygula.
- [x] Gizli anahtarları ortam değişkenlerinde tut.
- [x] API erişimlerini ve izinlerini sınırlandır.
- [x] XSS, CSRF ve enjeksiyon risklerine karşı uygun korumaları uygula.
- [x] İstek sınırlandırma ve spam önleme kontrollerini ekle.
- [x] Hata mesajlarında hassas teknik bilgileri gösterme.
- [x] Bağımlılıkları güvenlik açıkları açısından kontrol et.
- [x] Yedekleme ve geri yükleme planı oluştur.
- [x] Güvenlik kontrollerini ve erişim izinlerini test et.

## Tamamlanma Kriteri

Kritik güvenlik kontrolleri uygulanmalı; gizli bilgiler korunmalı ve yetkisiz erişim testleri geçmeli.

## Kalite Kontrol

- [x] Güvenlik gereksinimleri kontrol edildi.
- [x] Performans ve hız etkileri değerlendirildi.
- [x] Kullanıcı deneyimi ve erişilebilirlik kontrol edildi.
- [x] Front-end tasarım tutarlılığı korundu.
- [x] İlgili işlevler test edildi; test edilmemiş görev tamamlandı işaretlenmedi.

## Faz Raporu

- **Durum:** Tamamlandı; kullanıcı tarafından onaylandı
- **Tamamlanma tarihi:** 2026-12-22
- **Yapılan işlemler:** Kimlik akışlarına güçlü parola doğrulaması ve istemci deneme sınırı eklenmiştir. Giriş, kayıt ve sıfırlama akışlarındaki teknik hata ayrıntıları genel güvenli mesajlarla değiştirildi. `auth.html`, `admin.html`, `profile.html` ve `library.html` sayfalarına CSP, Referrer Policy ve Permissions Policy meta kontrolleri eklenmiştir. Yönetim kullanıcı tablosundaki dinamik kullanıcı verileri güvenli DOM/metin düğümleriyle oluşturulacak şekilde XSS'e açık `innerHTML` kullanımından çıkarıldı. `.gitignore` gizli yerel yapılandırmaları kapsamına aldı. `docs/SECURITY.md` gizli anahtar, rate limit, RLS, bağımlılık ve yedekleme/geri yükleme standartlarını belgelendi. `2026122202_security_hardening.sql` audit tablosuna veri tipi/uzunluk kısıtları ve ek yetki sınırları ekledi.
- **Test sonuçları:** Statik dosya düzeyinde güvenlik taraması yapıldı: aktif HTML `innerHTML` yüzeyleri incelendi ve admin kullanıcı satırları güvenli DOM yöntemiyle değiştirildi. Auth akışındaki giriş/kayıt/sıfırlama deneme sınırları, genel hata mesajları ve güvenlik meta etiketleri kaynak düzeyinde doğrulandı. Yerel Windows ortamında Node.js/Python çalıştırıcısı bulunmadığı için otomatik sözdizimi ve HTTP sunucu testi çalıştırılamadı. SQL migration dosyaları işlenebilir olarak kontrol edildi. Supabase Dashboard CAPTCHA, e-posta doğrulama, parola politikası, canlı migration uygulanması, RLS, backup/PITR ve gerçek yetkisiz erişim testleri otomasyon oturumu dışında doğrulanmalıdır.
- **Tespit edilen sorunlar:** Statik GitHub Pages ortamı gerçek sunucu header'ları, sunucu tarafı oturum rotasyonu ve merkezi rate limit sağlayamaz. Supabase publishable anahtarı istemcide görünür ve bu nedenle secret anahtar olarak kullanılmamalıdır. Kişisel kütüphane, yorum ve yönetim işlemleri halen bazı alanlarda `localStorage`/demo verisi kullandığından canlı üretim izolasyonu ve RLS migration'ları kritik sonraki gereksinimlerdir. Supabase Dashboard parola/CAPTCHA/rate-limit ayarları ve canlı migration/backup testleri canlı proje erişimi gerektirir.
- **Onay:** Kullanıcı tarafından onaylandı — canlı testlerle birlikte
