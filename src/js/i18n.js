(() => {
  const STORAGE_LANGUAGE = "animora-language";
  const STORAGE_THEME = "animora-theme";

  const translations = {
    tr: {
      "nav.home": "Ana Sayfa",
      "nav.discover": "Keşfet",
      "nav.anime": "Anime",
      "nav.manga": "Manga",
      "nav.library": "Kütüphane",
      "nav.profile": "Profil",
      "nav.premium": "Premium",
      "nav.login": "Giriş Yap",
      "control.language": "Dil",
      "control.theme": "Tema",
      "theme.light": "Açık tema",
      "theme.dark": "Koyu tema",
      "skip": "İçeriğe geç",
      "home.heroEyebrow": "Öne Çıkanlar • 2026",
      "home.heroTitle": "DAN DA DAN, Attack on Titan, Berserk ve daha fazlası.",
      "home.heroCopy": "Gerçek anime kapakları, yerel MP4 oynatma (DAN DA DAN Opening) ve YouTube destekli hibrit oynatıcı ile favori serilerini hemen izle.",
      "home.watchDandadan": "DAN DA DAN İzle (Yerel)",
      "home.watchAot": "Attack on Titan İzle",
      "home.watchBerserk": "Berserk İzle",
      "home.allSeries": "Tüm Seriler",
      "home.readyEyebrow": "İzlemeye hazır",
      "home.popularTitle": "Popüler Animeler",
      "home.searchLabel": "Anime ara",
      "home.searchPlaceholder": "Örn: DAN DA DAN, Attack on Titan, Berserk, Solo Leveling...",
      "home.genreLabel": "Tür",
      "home.all": "Tümü",
      "home.emptyTitle": "Sonuç bulunamadı",
      "home.emptyCopy": "Farklı bir anime adı veya tür seçerek yeniden dene.",
      "card.watch": "İzle",
      "card.read": "Oku",
      "card.addList": "+ Listem",
      "card.inList": "Listede ✓",
      "card.episode": "Bölüm",
      "genre.Aksiyon": "Aksiyon",
      "genre.Fantastik": "Fantastik",
      "genre.Macera": "Macera",
      "genre.Bilim kurgu": "Bilim kurgu",
      "genre.Spor": "Spor",
      "genre.Dram": "Dram",
      "status.Tamamlandı": "Tamamlandı",
      "status.Devam ediyor": "Devam ediyor",
      "watch.prev": "Önceki bölüm",
      "watch.next": "Sonraki bölüm",
      "watch.youtube": "YouTube",
      "watch.local": "Yerel Video",
      "watch.openYt": "YouTube'da Aç ↗",
      "watch.sourceEyebrow": "Kaynak bilgisi",
      "watch.episodesTitle": "Bölümler",
      "watch.seasonLabel": "Sezon",
      "watch.historyTitle": "İzleme geçmişi",
      "watch.clear": "Temizle",
      "watch.relatedEyebrow": "Hızlı geçiş",
      "watch.relatedTitle": "Diğer Popüler Animeler",
      "watch.noHistory": "Henüz izleme geçmişi yok.",
      "catalog.eyebrow": "Anime kataloğu",
      "catalog.title": "Bir sonraki favorini bul.",
      "catalog.copy": "Tür, sezon ve yayın durumuna göre anime seçkisini incele.",
      "catalog.allAnime": "Tüm animeler",
      "manga.eyebrow": "Manga kataloğu",
      "manga.title": "Bir sonraki okuma favorini bul.",
      "manga.copy": "Tür, kategori ve yayın durumuna göre manga seçkisini incele.",
      "manga.allManga": "Tüm mangalar",
      "library.eyebrow": "Kişisel kütüphane",
      "library.title": "Listelerim",
      "footer.copy": "Animora — Anime ve manga keşfi için kişisel platform."
    },
    en: {
      "nav.home": "Home",
      "nav.discover": "Discover",
      "nav.anime": "Anime",
      "nav.manga": "Manga",
      "nav.library": "Library",
      "nav.profile": "Profile",
      "nav.premium": "Premium",
      "nav.login": "Log in",
      "control.language": "Language",
      "control.theme": "Theme",
      "theme.light": "Light theme",
      "theme.dark": "Dark theme",
      "skip": "Skip to content",
      "home.heroEyebrow": "Featured • 2026",
      "home.heroTitle": "DAN DA DAN, Attack on Titan, Berserk and more.",
      "home.heroCopy": "Watch your favorite series right away with real anime covers, local MP4 playback (DAN DA DAN Opening), and a YouTube-powered hybrid player.",
      "home.watchDandadan": "Watch DAN DA DAN (Local)",
      "home.watchAot": "Watch Attack on Titan",
      "home.watchBerserk": "Watch Berserk",
      "home.allSeries": "All Series",
      "home.readyEyebrow": "Ready to watch",
      "home.popularTitle": "Popular Anime",
      "home.searchLabel": "Search anime",
      "home.searchPlaceholder": "e.g. DAN DA DAN, Attack on Titan, Berserk, Solo Leveling...",
      "home.genreLabel": "Genre",
      "home.all": "All",
      "home.emptyTitle": "No results found",
      "home.emptyCopy": "Try a different anime title or genre.",
      "card.watch": "Watch",
      "card.read": "Read",
      "card.addList": "+ My List",
      "card.inList": "In List ✓",
      "card.episode": "Episodes",
      "genre.Aksiyon": "Action",
      "genre.Fantastik": "Fantasy",
      "genre.Macera": "Adventure",
      "genre.Bilim kurgu": "Sci-Fi",
      "genre.Spor": "Sports",
      "genre.Dram": "Drama",
      "status.Tamamlandı": "Completed",
      "status.Devam ediyor": "Airing",
      "watch.prev": "Previous episode",
      "watch.next": "Next episode",
      "watch.youtube": "YouTube",
      "watch.local": "Local Video",
      "watch.openYt": "Open on YouTube ↗",
      "watch.sourceEyebrow": "Source info",
      "watch.episodesTitle": "Episodes",
      "watch.seasonLabel": "Season",
      "watch.historyTitle": "Watch history",
      "watch.clear": "Clear",
      "watch.relatedEyebrow": "Quick jump",
      "watch.relatedTitle": "More Popular Anime",
      "watch.noHistory": "No watch history yet.",
      "catalog.eyebrow": "Anime catalog",
      "catalog.title": "Find your next favorite.",
      "catalog.copy": "Browse anime by genre, season, and airing status.",
      "catalog.allAnime": "All anime",
      "manga.eyebrow": "Manga catalog",
      "manga.title": "Find your next great read.",
      "manga.copy": "Browse manga by genre, category, and release status.",
      "manga.allManga": "All manga",
      "library.eyebrow": "Personal library",
      "library.title": "My Lists",
      "footer.copy": "Animora — A personal platform for discovering anime and manga."
    }
  };

  const getStoredLanguage = () => {
    const stored = localStorage.getItem(STORAGE_LANGUAGE);
    return stored === "en" || stored === "tr" ? stored : "tr";
  };

  const getStoredTheme = () => {
    const stored = localStorage.getItem(STORAGE_THEME);
    return stored === "light" || stored === "dark" ? stored : "dark";
  };

  let language = getStoredLanguage();
  let theme = getStoredTheme();

  const translate = (key) => translations[language]?.[key] || translations.tr[key] || key;

  const applyLanguage = () => {
    document.documentElement.lang = language;
    document.querySelectorAll("[data-i18n]").forEach((element) => {
      element.textContent = translate(element.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
      element.setAttribute("placeholder", translate(element.dataset.i18nPlaceholder));
    });
    document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
      element.setAttribute("aria-label", translate(element.dataset.i18nAriaLabel));
    });
    document.querySelectorAll("#animora-language").forEach((sel) => {
      sel.value = language;
    });
    window.dispatchEvent(new CustomEvent("animora:language", { detail: { language } }));
  };

  const applyTheme = () => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.querySelectorAll("#animora-theme").forEach((btn) => {
      const label = theme === "dark" ? translate("theme.light") : translate("theme.dark");
      btn.textContent = label;
      btn.setAttribute("aria-pressed", String(theme === "light"));
      btn.setAttribute("aria-label", label);
    });
  };

  const createControls = () => {
    document.querySelectorAll(".site-header").forEach((header) => {
      if (header.querySelector(".preference-controls")) return;
      const controls = document.createElement("div");
      controls.className = "preference-controls";

      const languageSelect = document.createElement("select");
      languageSelect.id = "animora-language";
      languageSelect.setAttribute("aria-label", translate("control.language"));
      languageSelect.innerHTML = '<option value="tr">TR</option><option value="en">EN</option>';
      languageSelect.value = language;
      languageSelect.addEventListener("change", () => {
        language = languageSelect.value === "en" ? "en" : "tr";
        localStorage.setItem(STORAGE_LANGUAGE, language);
        applyLanguage();
        applyTheme();
      });

      const themeButton = document.createElement("button");
      themeButton.id = "animora-theme";
      themeButton.type = "button";
      themeButton.className = "preference-theme";
      themeButton.addEventListener("click", () => {
        theme = theme === "dark" ? "light" : "dark";
        localStorage.setItem(STORAGE_THEME, theme);
        applyTheme();
      });

      controls.append(languageSelect, themeButton);
      header.append(controls);
    });
  };

  window.AnimoraPreferences = {
    getLanguage: () => language,
    getTheme: () => theme,
    translate,
    applyLanguage,
    applyTheme
  };

  createControls();
  applyLanguage();
  applyTheme();
})();
