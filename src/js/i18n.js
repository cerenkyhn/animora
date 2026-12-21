(() => {
  const STORAGE_LANGUAGE = "animora-language";
  const STORAGE_THEME = "animora-theme";

  const translations = {
    tr: {
      "nav.discover": "Keşfet", "nav.anime": "Anime", "nav.manga": "Manga",
      "nav.premium": "Premium", "nav.login": "Giriş Yap", "nav.profile": "Profil",
      "nav.home": "Ana Sayfa", "control.language": "Dil", "control.theme": "Tema",
      "theme.light": "Açık tema", "theme.dark": "Koyu tema", "skip": "İçeriğe geç",
      "home.heroEyebrow": "Anime ve manga dünyası",
      "home.heroTitle": "Yeni dünyalar keşfet.",
      "home.heroCopy": "Animora ile favori içeriklerini bul, takip et ve kendi kütüphaneni oluştur.",
      "home.discover": "İçerikleri keşfet", "home.popularAnime": "Popüler anime",
      "home.categories": "İçerik kategorileri", "home.all": "Tümü", "home.new": "Yeni eklenenler",
      "home.searchEyebrow": "Genel arama", "home.searchTitle": "Animora'da bul",
      "home.featuredEyebrow": "Bu hafta öne çıkanlar",
      "home.featuredTitle": "Keşfe hazır seçkiler",
      "home.animeEyebrow": "Anime", "home.animeTitle": "Popüler anime",
      "home.mangaEyebrow": "Manga", "home.mangaTitle": "Popüler manga",
      "home.newEyebrow": "Güncel", "home.newTitle": "Yeni eklenenler",
      "home.recommendationsEyebrow": "Senin için seçildi",
      "home.recommendationsTitle": "Kişisel öneriler",
      "home.releaseEyebrow": "Yayın takvimi",
      "home.releaseTitle": "Yaklaşan bölüm ve seri haberleri",
      "footer.copy": "Anime ve manga keşfi için kişisel bir deneyim."
    },
    en: {
      "nav.discover": "Discover", "nav.anime": "Anime", "nav.manga": "Manga",
      "nav.premium": "Premium", "nav.login": "Log in", "nav.profile": "Profile",
      "nav.home": "Home", "control.language": "Language", "control.theme": "Theme",
      "theme.light": "Light theme", "theme.dark": "Dark theme", "skip": "Skip to content",
      "home.heroEyebrow": "The world of anime and manga",
      "home.heroTitle": "Discover new worlds.",
      "home.heroCopy": "Find your favorites, follow releases, and build your own library with Animora.",
      "home.discover": "Discover content", "home.popularAnime": "Popular anime",
      "home.categories": "Content categories", "home.all": "All", "home.new": "New releases",
      "home.searchEyebrow": "Global search", "home.searchTitle": "Find on Animora",
      "home.featuredEyebrow": "Featured this week",
      "home.featuredTitle": "Ready-to-discover selections",
      "home.animeEyebrow": "Anime", "home.animeTitle": "Popular anime",
      "home.mangaEyebrow": "Manga", "home.mangaTitle": "Popular manga",
      "home.newEyebrow": "Latest", "home.newTitle": "Recently added",
      "home.recommendationsEyebrow": "Selected for you",
      "home.recommendationsTitle": "Personal recommendations",
      "home.releaseEyebrow": "Release calendar",
      "home.releaseTitle": "Upcoming episodes and series",
      "footer.copy": "A personal experience for discovering anime and manga."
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
    const languageSelect = document.querySelector("#animora-language");
    if (languageSelect) languageSelect.value = language;
  };

  const applyTheme = () => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    const themeButton = document.querySelector("#animora-theme");
    if (themeButton) {
      const label = theme === "dark" ? translate("theme.light") : translate("theme.dark");
      themeButton.textContent = label;
      themeButton.setAttribute("aria-pressed", String(theme === "light"));
      themeButton.setAttribute("aria-label", label);
    }
  };

  const persistPreference = async (key, value) => {
    localStorage.setItem(key, value);
    if (!window.animoraSupabase) return;
    try {
      const { data } = await window.animoraSupabase.auth.getSession();
      if (!data?.session?.user) return;
      const metadata = {
        ...(data.session.user.user_metadata || {}),
        language: key === STORAGE_LANGUAGE ? value : getStoredLanguage(),
        theme: key === STORAGE_THEME ? value : getStoredTheme()
      };
      await window.animoraSupabase.auth.updateUser({ data: metadata });
    } catch {
      // Local preference remains available if Supabase is unavailable.
    }
  };

  const createControls = () => {
    document.querySelectorAll(".site-header").forEach((header) => {
      if (header.querySelector(".preference-controls")) return;
      const controls = document.createElement("div");
      controls.className = "preference-controls";

      const languageLabel = document.createElement("label");
      languageLabel.className = "preference-language";
      languageLabel.htmlFor = "animora-language";
      languageLabel.textContent = translate("control.language");

      const languageSelect = document.createElement("select");
      languageSelect.id = "animora-language";
      languageSelect.setAttribute("aria-label", translate("control.language"));
      languageSelect.innerHTML = '<option value="tr">TR</option><option value="en">EN</option>';
      languageSelect.value = language;
      languageSelect.addEventListener("change", () => {
        language = languageSelect.value === "en" ? "en" : "tr";
        applyLanguage();
        applyTheme();
        persistPreference(STORAGE_LANGUAGE, language);
      });

      const themeButton = document.createElement("button");
      themeButton.id = "animora-theme";
      themeButton.type = "button";
      themeButton.className = "preference-theme";
      themeButton.addEventListener("click", () => {
        theme = theme === "dark" ? "light" : "dark";
        applyTheme();
        persistPreference(STORAGE_THEME, theme);
      });
      controls.append(languageLabel, languageSelect, themeButton);
      header.append(controls);
    });
  };

  const initializeMetadataPreference = async () => {
    if (!window.animoraSupabase) return;
    try {
      const { data } = await window.animoraSupabase.auth.getSession();
      const metadata = data?.session?.user?.user_metadata;
      if (metadata?.language === "tr" || metadata?.language === "en") language = metadata.language;
      if (metadata?.theme === "light" || metadata?.theme === "dark") theme = metadata.theme;
      localStorage.setItem(STORAGE_LANGUAGE, language);
      localStorage.setItem(STORAGE_THEME, theme);
    } catch {
      // Keep local fallback.
    }
    applyLanguage();
    applyTheme();
  };

  window.AnimoraPreferences = { getLanguage: () => language, getTheme: () => theme, translate, applyLanguage, applyTheme };
  createControls();
  applyLanguage();
  applyTheme();
  initializeMetadataPreference();
  window.setTimeout(() => {
    if (window.animoraSupabase) initializeMetadataPreference();
  }, 500);
})();
