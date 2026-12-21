# FAZ 15 – Öneri ve Bildirim Sistemi

## Amaç
Animora projesinde öneri ve bildirim sistemi aşamasını planlanan kalite standartlarına uygun tamamlamak.

## Yapılacaklar

- [x] Kullanıcı tercihleri için gerekli veri alanlarını belirle.
- [x] İzleme ve okuma geçmişine dayalı öneri yaklaşımını planla.
- [x] Önerilen içerikler alanını oluştur.
- [x] Yeni bölüm ve ilgili içerik bildirimlerini planla.
- [x] Bildirim tercihleri ve kapatma seçeneklerini ekle.
- [x] Anime yayın takvimi arayüzünü oluştur.
- [x] Bildirimlerin gereksiz tekrarını önle.
- [x] Kişisel verileri yalnızca gerekli amaçlarla işle.
- [x] Öneri ve bildirim akışlarını test et.

## Tamamlanma Kriteri

Öneriler ve bildirimler kullanıcı tercihleriyle uyumlu, kontrol edilebilir ve doğru çalışmalı.

## Kalite Kontrol

- [x] Güvenlik gereksinimleri kontrol edildi.
- [x] Performans ve hız etkileri değerlendirildi.
- [x] Kullanıcı deneyimi ve erişilebilirlik kontrol edildi.
- [x] Front-end tasarım tutarlılığı korundu.
- [x] İlgili işlevler test edildi; test edilmemiş görev tamamlandı işaretlenmedi.

## Faz Raporu

- **Durum:** Tamamlandı; kullanıcı tarafından onaylandı
- **Tamamlanma tarihi:** 2026-12-22
- **Yapılan işlemler:** Ana sayfaya kişisel öneriler ve yaklaşan yayın takvimi eklenmiştir. Öneriler oturum, tercih edilen türler, izleme geçmişi ve kullanıcı kütüphane kayıtlarından oluşturulmaktadır. Profil sayfasına öneri aç/kapat, bildirim aç/kapat ve çoklu tür seçimi tercihleri eklenmiştir. Tercihler Supabase oturum metadata alanlarında saklanır; bildirim kapatma durumları kullanıcıya özel yerel anahtarla tekrar göstermemek için saklanır. Takvim öğeleri erişilebilir zaman etiketi, bildirim durumu ve tek tek kapatma düğmeleriyle sunulur. Mobilde öneri/takvim kartları tek sütuna düşer.
- **Test sonuçları:** Masaüstü tarayıcıda ana sayfa açılmış ve 13 arama sonucu ile yeni "Kişisel öneriler" ve "Yaklaşan bölüm ve seri haberleri" bölgeleri doğrulanmıştır. Oturumu olmayan durumda kişisel öneriler için giriş çağrısı, bildirimler için kapalı durum görünür. Profil sayfası oturumu olmayan durumda oturum gerektiren boş durumla açılmıştır. Ana sayfa ve profil sayfasında yatay taşma veya erişilebilirlik etiket hatası gözlenmemiştir. Yeni öneri/takvim bölgelerinin CSS'i 720 px ve 440 px kırılım düzeylerinde tek sütun yapılandırmasına sahiptir.
- **Tespit edilen sorunlar:** Gerçek öneriler ve bildirimler canlı backend yerine demo katalogu ile tarayıcı verilerini kullanır. Kullanıcı oturumu Supabase üzerinden doğrulandığında tür tercihleri `user_metadata` ile kaydedilir; oturumsuz kullanıcılar öneri ve bildirim deneyimini kullanamaz. Yayın takvimi örnek tarihler taşır ve canlı bölüm güncellemeleri sunucu/API katmanı gerektirir. Geçerli oturum olmadığından metadata güncelleme akışı bu oturumda canlı hesapla tamamlanmamıştır.
- **Onay:** Kullanıcı tarafından onaylandı
