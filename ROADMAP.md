# ANIMORA – PROJE YOL HARİTASI

## 1. Proje Hakkında
Animora; anime ve manga içeriklerini keşfetme, takip etme ve kişisel listeler oluşturma deneyimi sunmayı hedefleyen web tabanlı bir platformdur.

Bu yol haritası, ana geliştirme planındaki 20 fazı kapsar. Her fazın ayrıntılı görevleri ayrı bir Markdown dosyasında tutulur. Böylece çalışma sırasında yalnızca ilgili faz dosyası kullanılarak bağlam/token tüketimi azaltılır.

## 2. Teknolojiler ve Sürümler
- HTML: HTML5
- CSS: CSS3
- JavaScript: ECMAScript 2022 (ES13)
- Git: 2.x
- GitHub: kaynak kodu ve sürüm kontrolü hizmeti (sabit sürüm numarası yok)
- GitHub Pages: yalnızca statik yayın için değerlendirilebilir (sabit sürüm numarası yok)

Backend, veritabanı, runtime, framework, içerik API'si ve ödeme sağlayıcısı henüz doğrulanmış kararlar değildir. Seçim yapılmadan sürüm veya sağlayıcı kesinmiş gibi yazılmamalıdır. Ayrıntı: `docs/TECH_STACK.md`.

## 3. Geliştirme Aşamaları
Her fazın ayrıntılı TODO listesi `phases/` klasöründedir.

1. [FAZ 01 — Temel Sistem ve Proje Kurulumu](phases/FAZ-01.md)
2. [FAZ 02 — Marka Kimliği ve Görsel Tasarım](phases/FAZ-02.md)
3. [FAZ 03 — UI/UX Tasarımı](phases/FAZ-03.md)
4. [FAZ 04 — Ana Sayfa Tasarımı](phases/FAZ-04.md)
5. [FAZ 05 — Anime Kataloğu](phases/FAZ-05.md)
6. [FAZ 06 — Anime Detay Sayfaları](phases/FAZ-06.md)
7. [FAZ 07 — Anime İzleme Sistemi](phases/FAZ-07.md)
8. [FAZ 08 — Manga Kataloğu](phases/FAZ-08.md)
9. [FAZ 09 — Manga Okuyucu](phases/FAZ-09.md)
10. [FAZ 10 — Üyelik ve Giriş Sistemi](phases/FAZ-10.md)
11. [FAZ 11 — Kullanıcı Profili](phases/FAZ-11.md)
12. [FAZ 12 — Kişisel Kütüphane](phases/FAZ-12.md)
13. [FAZ 13 — Sosyal Sistem ve Topluluk](phases/FAZ-13.md)
14. [FAZ 14 — Arama ve Keşfet](phases/FAZ-14.md)
15. [FAZ 15 — Öneri ve Bildirim Sistemi](phases/FAZ-15.md)
16. [FAZ 16 — Çoklu Dil ve Tema](phases/FAZ-16.md)
17. [FAZ 17 — Admin Paneli](phases/FAZ-17.md)
18. [FAZ 18 — Güvenlik](phases/FAZ-18.md)
19. [FAZ 19 — Performans ve Test](phases/FAZ-19.md)
20. [FAZ 20 — Yayına Alma](phases/FAZ-20.md)

## 4. Dört Temel Geliştirme İlkesi

### 4.1 Güvenlik
- Gizli anahtarlar, parolalar ve erişim token'ları depoya eklenmemelidir.
- Kullanıcı girdileri doğrulanmalı; çıktıların güvenli gösterimi sağlanmalıdır.
- Kimlik doğrulama ve yetkilendirme yalnızca arayüz kontrollerine dayandırılmamalıdır.
- Premium ve yönetici yetkileri sunucu tarafında doğrulanmalıdır.
- Ödeme işlemleri, güvenilir sunucu tarafı doğrulama olmadan başarılı kabul edilmemelidir.
- Gereksiz kişisel veri toplanmamalı; hata kayıtlarında hassas veri tutulmamalıdır.

### 4.2 Performans ve Hız
- Görseller uygun boyut ve formatta sunulmalı, gerektiğinde lazy loading uygulanmalıdır.
- Gereksiz JavaScript, CSS, ağ isteği ve DOM işlemleri azaltılmalıdır.
- Mobil cihazlarda yüklenme ve etkileşim performansı kontrol edilmelidir.
- Büyük kataloglarda sayfalama veya uygun listeleme stratejisi kullanılmalıdır.

### 4.3 Kullanıcı Deneyimi (UX)
- Navigasyon ve sayfa hiyerarşisi tutarlı olmalıdır.
- Buton ve bağlantılar açık, anlaşılır etiketler taşımalıdır.
- Formlarda etiket, doğrulama ve anlaşılır hata mesajları bulunmalıdır.
- Yükleniyor, boş, başarılı ve hata durumları tasarlanmalıdır.
- Klavye ile kullanım ve görünür odak durumları korunmalıdır.

### 4.4 Front-End Tasarım Kalitesi
- Renk, tipografi, boşluk ve bileşen standartları ortaklaştırılmalıdır.
- Mobil, tablet ve masaüstü ekranlarda responsive görünüm korunmalıdır.
- Kart, buton, menü ve form bileşenleri tutarlı olmalıdır.
- Okunabilirlik, kontrast ve erişilebilirlik gözetilmelidir.
- Mevcut çalışan sayfalar gereksiz yere yeniden yazılmamalıdır.

## 5. AI Kural Dosyası
AI geliştirme kuralları `.cursor/rules/animora.mdc` dosyasındadır. Her çalışma oturumunda genel yol haritası, AI kural dosyası ve yalnızca üzerinde çalışılan faz dosyası kullanılmalıdır.

## 6. GitHub Çalışma ve Sürüm Kontrolü
- Her faz ayrı bir çalışma birimi olarak ele alınır.
- Bir fazın TODO maddeleri ve kabul ölçütleri kontrol edilmeden sonraki faza geçilmez.
- Her anlamlı değişiklik açıklayıcı commit mesajıyla kaydedilir.
- Gizli dosyalar ve yerel yapılandırmalar `.gitignore` ile dışarıda tutulur.
- Değişiklikler push edilmeden önce dosya bağlantıları ve temel sayfa akışları kontrol edilir.
- Gerçekten test edilmeyen işler tamamlandı olarak işaretlenmez.

## 7. Tamamlanma Hedefi
Animora'nın temel sayfaları ve katalog deneyimi tutarlı, erişilebilir ve mobil uyumlu çalışmalı; kullanıcı özellikleri güvenli mimariyle desteklenmeli; performans ve test kontrolleri tamamlanmalı; proje GitHub üzerinden izlenebilir biçimde sürdürülmelidir.

## 8. C Aşaması Kontrol Listesi
- [ ] C-a: Faz faz TODO yol haritası ve genel `ROADMAP.md` hazır.
- [ ] C-b: Kullanılan teknolojiler ve bilinen sürümler belgelenmiş; kesinleşmeyenler açıkça ayrılmış.
- [ ] C-c: Her faz ayrı Markdown dosyasında; genel dosya özet ve bağlantı içeriyor.
- [ ] C-d: Güvenlik, performans/hız, UX ve Front-End tasarım ilkeleri ile AI kural dosyası hazır.
- [ ] C-e: Dosyalar GitHub deposuna yüklenmiş ve geliştirme commit/push düzeniyle sürdürülecek.

Not: Bu paketin hazırlanması, dosyaların GitHub'a yüklendiğini veya uygulamanın canlıda çalıştığını tek başına kanıtlamaz.
