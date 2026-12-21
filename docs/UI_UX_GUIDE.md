# Animora UI/UX Tasarım Rehberi

## Temel Kullanıcı Senaryoları

1. Yeni ziyaretçi ana sayfada Animora'nın amacını anlar ve keşfet alanına gider.
2. Kullanıcı anime veya manga içeriklerini keşfeder, ilgisini çeken içeriği seçer.
3. Kullanıcı izleme veya okuma ilerlemesini günceller ve kişisel listesine ekler.
4. Kullanıcı boş, yüklenen veya hata veren bir liste durumunu anlayışlı biçimde deneyimler.

## Bilgi Mimarisi

- Üst navigasyon: Keşfet, Özellikler ve Nasıl çalışır.
- Ana akış: Hero alanı, temel özellik kartları ve kullanıcı akışı adımları.
- Footer: Marka kimliği ve kısa ürün açıklaması.
- Geniş ekranlarda içerik maksimum 1120 px genişliğinde ortalanır.
- Mobil ekranlarda birincil akış tek sütuna indirgenir.

## Ortak Bileşenler

- **Düğme:** Birincil eylem mor vurgu, ikincil eylem yüzey rengi ve belirgin kenarlık kullanır.
- **Kart:** Koyu yüzey, ince kenarlık, 16 px köşe yarıçapı ve 24 px iç boşluk kullanır.
- **Bağlantı:** Açık etikete ve odak durumuna sahip metin veya kart bağlantısıdır.
- **Etiketler ve bildirimler:** Mor vurgu ailesi, metin kontrastı ve kısa açıklamalar kullanılmalıdır.
- **Formlar:** İleride etiket, yardımcı metin, hata ve başarılı doğrulama durumları açık gösterilmelidir.

## Ekran Kırılımları

- Masaüstü: 721 px ve üzeri üç sütunlu özellik kartı; 1120 px maksimum içerik genişliği.
- Tablet: 721-900 px aralığında akış ve kartlar mevcut alanla uyarlanır.
- Mobil: 720 px altı tek sütun; 440 px altı ikincil navigasyonların düşürülmesi ve tam genişlikli düğmeler.
- Kırpma veya yatay kaydırma oluşmamalıdır.

## Erişilebilirlik ve Okunabilirlik

- Belge dili Türkçe olarak tanımlıdır.
- Ana içerik için görünür odak sağlayan atlama bağlantısı vardır.
- Navigasyon, bölüm ve içerik kartları anlamsal HTML ve uygun ARIA etiketleriyle sunulur.
- Düğmeler ve bağlantılar klavyeyle odaklanabilir; odak dış çizgisi korunur.
- Birincil metin koyu yüzey üzerinde yüksek kontrastlıdır.
- Hareket tercihini azaltan kullanıcılar için animasyon ve kaydırma azaltılır.
- İkon tek başına anlam taşımazsa metinsel alternatif veya görünür etiket kullanılmalıdır.

## Durumlar

- **Yükleniyor:** İçerik alanı iskelet veya erişilebilir `aria-busy="true"` göstergesi kullanmalıdır.
- **Boş:** Açıklama, sonraki adımı tanımlayan birincil eylem ve isteğe bağlı illüstrasyon gösterilmelidir.
- **Hata:** Sorunu kısa biçimde açıklayan, kullanıcıya tekrar deneme veya alternatif yol sunan bildirim kullanılmalıdır.
- **Başarılı:** Kısa, net geri bildirim; gerekiyorsa işlem sonrası uygun sayfaya yönlendirme yapılmalıdır.
- **Devre dışı:** Görsel olarak ayırt edilir ancak metin ve kontrast okunabilir tutulur.

## Tutarlılık Kontrolleri

- Renkler marka paletindeki CSS değişkenlerinden seçilir.
- Başlık, gövde, boşluk, köşe yarıçapı ve gölge değerleri mevcut sistemle uyumludur.
- Kullanıcı akışındaki işlem sırası keşfet → takip et → kütüphane biçimini korur.
- Kartlar, düğmeler, liste öğeleri ve bildirimler aynı vurgu ve odak diliyle tasarlanır.
