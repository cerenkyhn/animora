# Animora — GitHub Geliştirme ve Sürüm Kontrolü

## Faz çalışma akışı
1. `ROADMAP.md` ve `.cursor/rules/animora.mdc` dosyalarını oku.
2. Yalnızca çalışılacak fazın `phases/FAZ-XX.md` dosyasını aç.
3. Mevcut kodu incele; çalışan bölümleri gereksiz yere bozma.
4. Faz görevlerini küçük adımlarla uygula.
5. Her değişiklikten sonra ilgili kontrolleri yap.
6. Tamamlanan TODO maddelerini `[x]` olarak işaretle.
7. Kullanıcıya yapılanları, testleri ve kalan işleri raporla.
8. Onaylanan değişiklikleri GitHub'a commit/push et.

## Commit mesajı örnekleri
- `docs: add phase 01 requirements`
- `feat: build anime catalog layout`
- `fix: correct mobile navigation`
- `perf: optimize catalog images`

## Güvenli depo yönetimi
- `.env`, API anahtarları, parolalar ve kişisel erişim token'ları commit edilmemelidir.
- Gereksiz build çıktıları ve geçici dosyalar depoya eklenmemelidir.
- Push öncesi değişiklik listesi ve temel sayfa akışı kontrol edilmelidir.

## Faz tamamlanma raporu
Her faz raporunda şu bilgiler bulunmalıdır:
- Tamamlanan görevler
- Değiştirilen dosyalar
- Yapılan testler ve sonuçları
- Bilinen hatalar / ertelenen işler
- Sonraki faza geçiş için gereken onay
