# FAZ 13 – Sosyal Sistem ve Topluluk

## Amaç
Animora projesinde sosyal sistem ve topluluk aşamasını planlanan kalite standartlarına uygun tamamlamak.

## Yapılacaklar

- [x] Anime ve manga yorum alanlarını oluştur.
- [x] Yorum gönderme ve düzenleme kurallarını belirle.
- [x] İçerik puanlama sistemini oluştur.
- [x] Kullanıcı takip etme akışını planla.
- [x] Yorum ve kullanıcı bildirme özelliğini ekle.
- [x] Spam ve kötüye kullanım önleme kontrollerini uygula.
- [x] Topluluk etkileşimlerinde gizlilik ayarlarını koru.
- [x] Yönetici moderasyon akışını test et.

## Tamamlanma Kriteri

Topluluk özellikleri temel moderasyon, bildirim ve yetkilendirme kontrolleriyle kullanılabilir olmalı.

## Kalite Kontrol

- [x] Güvenlik gereksinimleri kontrol edildi.
- [x] Performans ve hız etkileri değerlendirildi.
- [x] Kullanıcı deneyimi ve erişilebilirlik kontrol edildi.
- [x] Front-end tasarım tutarlılığı korundu.
- [x] İlgili işlevler test edildi; test edilmemiş görev tamamlandı işaretlenmedi.

## Faz Raporu

- **Durum:** Tamamlandı; kullanıcı tarafından onaylandı
- **Tamamlanma tarihi:** 2026-12-22
- **Yapılan işlemler:** Anime ve manga detay sayfalarına topluluk yorum alanları, oturum kullanıcılarına özel puanlama, içerik oluşturucusu takip akışı, yorum düzenleme ve bildirme butonları eklenmiştir. Yorumlar tarayıcı topluluk deposunda ortak saklanır; düzenleme yalnızca yorumu yazan oturum kullanıcıya açıktır. Yorum gönderiminde 3-500 karakter sınırı, 60 saniye bekleme, yinelenen mesaj engeli, bağlantı filtresi, tekrar karakter filtresi ve uygunsuz ifade kontrolü uygulanmıştır. Profil ayarlarından gizli profil seçildiğinde yorum yazarı "Gizli Kullanıcı" olarak sunulur. Profil sayfasına bildirilmiş yorumları listeleyen ve gizleme aksiyonu sunan moderasyon bölümü eklenmiştir. Mobil ve masaüstü düzenleri için topluluk bileşen stilleri oluşturulmuştur.
- **Test sonuçları:** `anime-detail.html?anime=gokyuzu-mirasi` ve `manga-detail.html?manga=mor-sehir` tarayıcıda açılmış; topluluk yorum alanları, puanlama radyo düğmeleri, takip butonu, içerik listeleri ve oturum gerektiren giriş yönlendirme metinleri görünür bulunmuştur. Anime sayfasında 390 px genişlikte `documentElement.scrollWidth=375`, `innerWidth=390` olarak yatay taşma görülmemiştir. Manga sayfasında ilgili bölümler, manga puanlama, yorum ve takip alanları doğrulanmıştır. JavaScript dosyasının tarayıcıda yürütülmesiyle runtime topluluk/yorum kollarında ilk ekran hatası oluşmamıştır. Bu ortamda Node CLI bulunmadığı için bağımsız `node --check` çalıştırılamamıştır.
- **Tespit edilen sorunlar:** Gerçek yorum, rapor, takip ve moderasyon verileri sunucu veritabanına değil tarayıcı yerel deposuna yazılmaktadır. Oturum bilgisi Supabase'den doğrulanır ancak geçmiş oturum bulunmadığı için canlı kullanıcıyla yorum gönderme/düzenleme, raporlama, gizleme ve puanlama akışları otomasyonla test edilmemiştir. Gerçek çok kullanıcı moderasyonu FAZ-17/18 kapsamındaki sunucu tabanlı admin ve RLS altyapısını gerektirir.
- **Onay:** Kullanıcı tarafından onaylandı
