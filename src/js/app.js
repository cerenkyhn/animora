document.documentElement.classList.add("js");

const animoraSupabaseUrl = "https://izopgaglukrsfhlgtfcs.supabase.co";
const animoraSupabaseKey = "sb_publishable_Q79uMf-HuAZ5leU858G73A_cTG7e0MH";
window.animoraSupabase = window.animoraSupabase
  || window.supabase?.createClient(animoraSupabaseUrl, animoraSupabaseKey);

const getLibrarySession = async () => {
  if (!window.animoraSupabase) {
    return null;
  }
  const { data, error } = await window.animoraSupabase.auth.getSession();
  return error ? null : data.session?.user || null;
};

const getUserLibraryKey = (userId, baseKey) => `animora-user:${userId}:${baseKey}`;

const readUserLibrary = async (baseKey) => {
  const user = await getLibrarySession();
  if (!user) {
    return null;
  }
  try {
    const value = JSON.parse(localStorage.getItem(getUserLibraryKey(user.id, baseKey)) || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
};

const writeUserLibrary = async (baseKey, value) => {
  const user = await getLibrarySession();
  if (!user) {
    return false;
  }
  localStorage.setItem(getUserLibraryKey(user.id, baseKey), JSON.stringify(value));
  return true;
};

const getCommunitySession = async () => {
  if (!window.animoraSupabase) {
    return null;
  }
  const { data, error } = await window.animoraSupabase.auth.getSession();
  return error ? null : data.session?.user || null;
};

const readUserJson = (userId, baseKey, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(`animora-user:${userId}:${baseKey}`) || JSON.stringify(fallback));
    return value;
  } catch {
    return fallback;
  }
};

const writeUserJson = (userId, baseKey, value) => {
  localStorage.setItem(`animora-user:${userId}:${baseKey}`, JSON.stringify(value));
};

const readGlobalJson = (baseKey, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(`animora-community:${baseKey}`) || JSON.stringify(fallback));
  } catch {
    return fallback;
  }
};

const writeGlobalJson = (baseKey, value) => {
  localStorage.setItem(`animora-community:${baseKey}`, JSON.stringify(value));
};

const initializeCommunity = (type, slug) => {
  const prefix = type === "anime" ? "anime" : "manga";
  const form = document.querySelector(`#${prefix}-comment-form`);
  if (!form) {
    return;
  }

  const textarea = document.querySelector(`#${prefix}-comment-text`);
  const submit = document.querySelector(`#${prefix}-comment-submit`);
  const cancel = document.querySelector(`#${prefix}-comment-cancel`);
  const status = document.querySelector(`#${prefix}-comment-status`);
  const commentsContainer = document.querySelector(`#${prefix}-comments`);
  const followButton = document.querySelector(`#${prefix}-follow-author`);
  const contentKey = `${type}-comments`;
  const ratingKey = `${type}-ratings`;
  const followsKey = "community-follows";
  let editingId = null;
  let lastSentAt = 0;

  const setStatus = (message, tone = "info") => {
    status.textContent = message;
    status.dataset.tone = tone;
  };

  const normalizeComment = (value) => value
    .toLocaleLowerCase("tr")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

  const hasSpamPattern = (value) => {
    const normalized = normalizeComment(value);
    if (normalized.length < 3) return true;
    if (/(.)\1{7,}/u.test(normalized)) return true;
    if (/(https?:\/\/|www\.|[a-z0-9]+@[a-z0-9]+\.[a-z]+)/iu.test(value)) return true;
    return /\b(aptal|salak|rezil)\b/iu.test(normalized);
  };

  const getDisplayName = (user) => {
    if (user.user_metadata?.public_profile === false) {
      return "Gizli Kullanıcı";
    }
    return user.user_metadata?.display_name
      || user.user_metadata?.full_name
      || user.email?.split("@")[0]
      || "Animora Kullanıcı";
  };

  const renderComments = async () => {
    const user = await getCommunitySession();
    const comments = readGlobalJson(contentKey, {});
    const hiddenReports = readGlobalJson("community-hidden-comments", {});
    const scopedComments = comments[`${type}:${slug}`] || [];
    commentsContainer.replaceChildren();

    scopedComments
      .filter((comment) => !hiddenReports[comment.id])
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .forEach((comment) => {
        const article = document.createElement("article");
        article.className = "community-comment";
        article.dataset.commentId = comment.id;

        const header = document.createElement("div");
        header.className = "community-comment-header";
        const author = document.createElement("span");
        author.className = "community-comment-author";
        author.textContent = comment.authorName;
        const time = document.createElement("time");
        time.className = "community-comment-time";
        time.dateTime = new Date(comment.updatedAt).toISOString();
        time.textContent = `${comment.edited ? "Düzenlendi • " : ""}${new Date(comment.updatedAt).toLocaleString("tr-TR")}`;
        header.append(author, time);

        const text = document.createElement("p");
        text.className = "community-comment-text";
        text.textContent = comment.text;

        const actions = document.createElement("div");
        actions.className = "community-comment-actions";
        if (user && comment.userId === user.id) {
          const edit = document.createElement("button");
          edit.type = "button";
          edit.textContent = "Düzenle";
          edit.addEventListener("click", () => {
            editingId = comment.id;
            textarea.value = comment.text;
            submit.textContent = "Değişiklikleri kaydet";
            cancel.hidden = false;
            textarea.focus();
            setStatus("Yorum düzenleme modunda.");
          });
          actions.append(edit);
        }
        const report = document.createElement("button");
        report.type = "button";
        report.textContent = "Bildir";
        report.addEventListener("click", async () => {
          if (!await getCommunitySession()) {
            window.location.assign("auth.html");
            return;
          }
          const reportUser = await getCommunitySession();
          const reports = readUserJson(reportUser.id, "community-reports", {});
          const key = comment.id;
          reports[key] = {
            ...(reports[key] || {}),
            commentId: comment.id,
            authorName: comment.authorName,
            text: comment.text,
            content: `${type}:${slug}`,
            reportedAt: Date.now(),
            count: (reports[key]?.count || 0) + 1
          };
          writeUserJson(reportUser.id, "community-reports", reports);
          setStatus("Yorum bildirme kaydı oluşturuldu. Moderasyon için incelenecek.", "success");
        });
        actions.append(report);
        article.append(header, text, actions);
        commentsContainer.append(article);
      });

    if (!scopedComments.some((comment) => !hiddenReports[comment.id])) {
      const empty = document.createElement("p");
      empty.className = "community-status";
      empty.textContent = "Bu içerik için henüz görünür yorum yok.";
      commentsContainer.append(empty);
    }

    if (followButton) {
      if (!user) {
        followButton.textContent = "Takip için giriş yap";
        followButton.setAttribute("aria-pressed", "false");
      } else {
        const follows = readUserJson(user.id, followsKey, {});
        const isFollowing = Boolean(follows[`${type}:${slug}`]);
        followButton.textContent = isFollowing ? "Takibi bırak" : "İçerik oluşturucusunu takip et";
        followButton.setAttribute("aria-pressed", String(isFollowing));
      }
    }
  };

  cancel.addEventListener("click", () => {
    editingId = null;
    textarea.value = "";
    submit.textContent = "Yorumu paylaş";
    cancel.hidden = true;
    setStatus("");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const user = await getCommunitySession();
    if (!user) {
      window.location.assign("auth.html");
      return;
    }
    const text = textarea.value.trim();
    if (text.length < 3 || text.length > 500) {
      setStatus("Yorum 3-500 karakter arasında olmalıdır.", "error");
      textarea.focus();
      return;
    }
    if (hasSpamPattern(text)) {
      setStatus("Yorum spam, bağlantı veya uygunsuz ifade içeriyor.", "error");
      return;
    }
    if (!editingId && Date.now() - lastSentAt < 60000) {
      setStatus("Yeni yorum göndermeden önce kısa bir süre bekleyin.", "error");
      return;
    }

    const comments = readGlobalJson(contentKey, {});
    const key = `${type}:${slug}`;
    comments[key] = Array.isArray(comments[key]) ? comments[key] : [];
    if (!editingId && comments[key].some((item) =>
      item.userId === user.id && normalizeComment(item.text) === normalizeComment(text)
    )) {
      setStatus("Aynı yorumu tekrar göndermeyin.", "error");
      return;
    }
    if (editingId) {
      const comment = comments[key].find((item) => item.id === editingId && item.userId === user.id);
      if (!comment) {
        setStatus("Bu yorum düzenlenemedi.", "error");
        return;
      }
      comment.text = text;
      comment.updatedAt = Date.now();
      comment.edited = true;
      editingId = null;
      submit.textContent = "Yorumu paylaş";
      cancel.hidden = true;
      setStatus("Yorumunuz güncellendi.", "success");
    } else {
      comments[key].push({
        id: `${user.id}-${Date.now()}`,
        userId: user.id,
        authorName: getDisplayName(user),
        text,
        updatedAt: Date.now(),
        edited: false
      });
      lastSentAt = Date.now();
      setStatus("Yorumunuz paylaşıldı.", "success");
    }
    writeGlobalJson(contentKey, comments);
    textarea.value = "";
    await renderComments();
  });

  followButton.addEventListener("click", async () => {
    const user = await getCommunitySession();
    if (!user) {
      window.location.assign("auth.html");
      return;
    }
    const follows = readUserJson(user.id, followsKey, {});
    const key = `${type}:${slug}`;
    if (follows[key]) {
      delete follows[key];
      setStatus("İçerik oluşturucusunu takipten çıktınız.");
    } else {
      follows[key] = { followedAt: Date.now() };
      setStatus("İçerik oluşturucusunu takip ettiniz.", "success");
    }
    writeUserJson(user.id, followsKey, follows);
    await renderComments();
  });

  renderComments();
};

const showcaseTrack = document.querySelector("[data-showcase-track]");
const showcasePrevious = document.querySelector("[data-showcase-prev]");
const showcaseNext = document.querySelector("[data-showcase-next]");

if (showcaseTrack && showcasePrevious && showcaseNext) {
  const scrollShowcase = (direction) => {
    const cards = Array.from(showcaseTrack.querySelectorAll(".showcase-card"));
    if (!cards.length) {
      return;
    }

    if (direction > 0) {
      showcaseTrack.append(cards[0]);
    } else {
      showcaseTrack.prepend(cards[cards.length - 1]);
    }
  };
  showcasePrevious.addEventListener("click", () => scrollShowcase(-1));
  showcaseNext.addEventListener("click", () => scrollShowcase(1));
}

const recommendationGrid = document.querySelector("#recommendation-grid");

if (recommendationGrid) {
  const recommendationCatalog = [
    ["anime", "gece-akademisi", "Gece Akademisi", "Fantastik", "poster-two", "Geceye açılan gizemli akademide büyü ve sırlar"],
    ["anime", "mavi-kompas", "Mavi Kompas", "Macera", "poster-four", "Bilinmeyen denizlerde yeni macera"],
    ["anime", "zamanin-yankisi", "Zamanın Yankısı", "Bilim kurgu", "poster-four", "Zamanın hatalarını düzeltmeye çalışan bilim kurgu hikâyesi"],
    ["manga", "ucan-sato", "Uçan Şato", "Fantastik", "poster-three", "Gökyüzünde hareket eden eski bir şato"],
    ["manga", "mor-sehir", "Mor Şehir", "Dram", "poster-four", "Unutulmuş bir şehrin sırlarını yeniden keşfet"],
    ["manga", "karanlik-bahce", "Karanlık Bahçe", "Gizem", "poster-two", "Hiçbir haritada bulunmayan bahçe"]
  ].map(([type, slug, title, genre, poster, description]) => ({
    type, slug, title, genre, poster, description
  }));

  const getLibraryGenreSet = async () => {
    const genres = new Set();
    const libraryGenreMap = {
      "anime-library": {
        "gokyuzu-mirasi": "Macera",
        "gece-akademisi": "Fantastik",
        "son-spor": "Spor",
        "zamanin-yankisi": "Bilim kurgu",
        "demir-yollar": "Aksiyon",
        "bir-yaz-anisi": "Dram"
      },
      "manga-library": {
        "mor-sehir": "Dram",
        "ay-isigi-notlari": "Romantik",
        "son-gardiyan": "Aksiyon",
        "karanlik-bahce": "Gizem",
        "ucan-sato": "Fantastik",
        "kahkaha-kasabasi": "Komedi"
      }
    };
    for (const baseKey of ["anime-library", "manga-library"]) {
      const library = await readUserLibrary(baseKey);
      if (!library) continue;
      Object.keys(library).forEach((slug) => {
        const genre = libraryGenreMap[baseKey][slug];
        if (genre) genres.add(genre);
      });
    }
    return genres;
  };

  const renderRecommendations = async () => {
    const user = await getLibrarySession();
    if (!user) {
      document.querySelector("#recommendation-summary").textContent =
        "Giriş yaparak izleme ve okuma geçmişine göre kişiselleştirilmiş öneriler al.";
      recommendationGrid.replaceChildren();
      return;
    }
    const preferences = user.user_metadata || {};
    if (preferences.recommendations_enabled === false) {
      document.querySelector("#recommendation-summary").textContent =
        "Kişisel öneriler profil tercihlerinde kapatıldı.";
      recommendationGrid.replaceChildren();
      return;
    }

    const preferredGenres = Array.isArray(preferences.preferred_genres)
      ? preferences.preferred_genres
      : [];
    const watchHistory = (() => {
      try {
        return JSON.parse(localStorage.getItem("animora-watch-history") || "[]");
      } catch {
        return [];
      }
    })();
    const watchedGenres = new Set();
    if (Array.isArray(watchHistory)) {
      watchHistory.forEach((entry) => {
        const item = recommendationCatalog.find((candidate) => candidate.type === "anime" && candidate.slug === entry.slug);
        if (item) watchedGenres.add(item.genre);
      });
    }
    const libraryGenres = await getLibraryGenreSet();
    const activeGenres = new Set([...preferredGenres, ...watchedGenres, ...libraryGenres]);

    const recommendations = recommendationCatalog
      .sort((a, b) => {
        const aMatch = activeGenres.has(a.genre) ? 1 : 0;
        const bMatch = activeGenres.has(b.genre) ? 1 : 0;
        return bMatch - aMatch;
      })
      .slice(0, 4);

    recommendationGrid.replaceChildren();
    recommendations.forEach((item) => {
      const article = document.createElement("article");
      article.className = "content-card";
      const link = document.createElement("a");
      link.className = "content-card-link";
      link.href = item.type === "anime"
        ? `anime-detail.html?anime=${encodeURIComponent(item.slug)}`
        : `manga-detail.html?manga=${encodeURIComponent(item.slug)}`;
      link.innerHTML = `
        <span class="poster ${item.poster}" aria-hidden="true">${item.type === "anime" ? "AN" : "MG"}</span>
        <div class="catalog-card-meta"><span>${item.genre}</span><span>${item.type === "anime" ? "Anime" : "Manga"}</span></div>
        <h3>${item.title}</h3>
        <p>${item.description}</p>
      `;
      article.append(link);
      recommendationGrid.append(article);
    });
    document.querySelector("#recommendation-summary").textContent =
      activeGenres.size
        ? `Seçtiğin tür ve son aktivitelerine göre ${recommendations.length} öneri hazırlandı.`
        : "Henüz kişisel aktivite yok; popüler seçimlerden öneriler sunuyoruz.";
  };

  const releaseList = document.querySelector("#release-calendar-list");
  const notificationToggle = document.querySelector("#notification-toggle");
  const notificationStatus = document.querySelector("#notification-status");
  const releases = [
    ["2026-12-23", "Mavi Kompas", "Yeni seri • 1. bölüm yakında", "anime:mavi-kompas"],
    ["2026-12-25", "İlk Gölge", "Yeni manga bölümü • 1. bölüm", "manga:ilk-golge"],
    ["2026-12-27", "Gece Akademisi", "Yeni anime bölümü", "anime:gece-akademisi"]
  ];

  const getPreferenceKey = async () => {
    const user = await getLibrarySession();
    return user ? `animora-user:${user.id}:notifications-dismissed` : "animora-notifications-dismissed";
  };

  const readDismissed = async () => {
    try {
      return JSON.parse(localStorage.getItem(await getPreferenceKey()) || "{}");
    } catch {
      return {};
    }
  };

  const renderReleases = async () => {
    const user = await getLibrarySession();
    const dismissed = await readDismissed();
    const notificationsEnabled = Boolean(user?.user_metadata?.notifications_enabled)
      || notificationToggle?.getAttribute("aria-pressed") === "true";
    notificationToggle?.setAttribute("aria-pressed", String(notificationsEnabled));
    notificationToggle.textContent = notificationsEnabled ? "Bildirimleri kapat" : "Bildirimleri aç";
    releaseList.replaceChildren();

    releases.forEach(([date, title, copy, key]) => {
      if (dismissed[key]) return;
      if (!notificationsEnabled) return;
      const item = document.createElement("article");
      item.className = "release-item";
      const time = document.createElement("time");
      time.dateTime = date;
      time.textContent = new Date(`${date}T12:00:00`).toLocaleDateString("tr-TR", {
        day: "numeric",
        month: "short"
      });
      const content = document.createElement("div");
      const heading = document.createElement("h3");
      heading.textContent = title;
      const detail = document.createElement("p");
      detail.textContent = copy;
      content.append(heading, detail);
      const dismiss = document.createElement("button");
      dismiss.type = "button";
      dismiss.className = "release-dismiss";
      dismiss.textContent = "Kapat";
      dismiss.setAttribute("aria-label", `${title} bildirimini kapat`);
      dismiss.addEventListener("click", async () => {
        dismissed[key] = { dismissedAt: Date.now() };
        localStorage.setItem(await getPreferenceKey(), JSON.stringify(dismissed));
        await renderReleases();
      });
      item.append(time, content, dismiss);
      releaseList.append(item);
    });

    if (releaseList.childElementCount === 0) {
      const empty = document.createElement("p");
      empty.className = "notification-status";
      empty.textContent = notificationsEnabled
        ? "Görüntülenecek yeni bildirim yok."
        : "Bildirimler kapalı. İzleme takvimini görmek için bildirimleri aç.";
      releaseList.append(empty);
    }
  };

  notificationToggle?.addEventListener("click", async () => {
    const user = await getLibrarySession();
    if (!user) {
      notificationStatus.hidden = false;
      notificationStatus.textContent = "Bildirim tercihleri için giriş yapın.";
      window.location.assign("auth.html");
      return;
    }
    const enabled = notificationToggle.getAttribute("aria-pressed") !== "true";
    const metadata = {
      ...(user.user_metadata || {}),
      notifications_enabled: enabled
    };
    const { error } = await window.animoraSupabase.auth.updateUser({ data: metadata });
    if (error) {
      notificationStatus.hidden = false;
      notificationStatus.textContent = "Bildirim tercihi kaydedilemedi.";
      return;
    }
    notificationStatus.hidden = false;
    notificationStatus.textContent = enabled
      ? "Yeni bölüm bildirimleri açıldı."
      : "Yeni bölüm bildirimleri kapatıldı.";
    await renderReleases();
  });

  renderRecommendations();
  renderReleases();
}

const globalSearchGrid = document.querySelector("#global-search-grid");

if (globalSearchGrid) {
  const globalSearchItems = [
    ["anime", "gokyuzu-mirasi", "Gökyüzü Mirası", "Macera", "Güz 2026", "Tamamlandı", "Gökyüzündeki kayıp mirası arayan macera serisi", 9.2, 2026, 98],
    ["anime", "gece-akademisi", "Gece Akademisi", "Fantastik", "Güz 2026", "Devam ediyor", "Geceye açılan gizemli akademide büyü ve sırlar", 8.9, 2026, 95],
    ["anime", "son-spor", "Son Spor", "Spor", "Yaz 2026", "Tamamlandı", "Takım ruhunun sınandığı spor mücadelesi", 8.7, 2026, 88],
    ["anime", "zamanin-yankisi", "Zamanın Yankısı", "Bilim kurgu", "İlkbahar 2026", "Tamamlandı", "Zamanın hatalarını düzeltmeye çalışan bilim kurgu hikayesi", 8.8, 2026, 91],
    ["anime", "demir-yollar", "Demir Yollar", "Aksiyon", "Yaz 2026", "Devam ediyor", "Hayatta kalma ve aksiyon yolculuğu", 8.6, 2026, 86],
    ["anime", "bir-yaz-anisi", "Bir Yaz Anısı", "Dram", "İlkbahar 2026", "Tamamlandı", "Bir yazın insanları değiştiren dramı", 8.5, 2026, 82],
    ["anime", "mavi-kompas", "Mavi Kompas", "Macera", "Güz 2026", "Yakında", "Bilinmeyen denizlerde yeni macera", 8.4, 2026, 84],
    ["manga", "mor-sehir", "Mor Şehir", "Dram", "2026", "Devam ediyor", "Gece trafiğine karışan genç bir mühendisin unutulmuş bir şehrin sırlarını yeniden keşfetmesi", 8.7, 2026, 97],
    ["manga", "ay-isigi-notlari", "Ay Işığı Notları", "Romantik", "2025", "Tamamlandı", "Eski bir nota defteri üzerinden bağlanan iki müzisyen", 8.5, 2025, 89],
    ["manga", "son-gardiyan", "Son Gardiyan", "Aksiyon", "2026", "Devam ediyor", "Yıkılmış kalelerin son gardiyanının sınırdaki savaşı", 9.0, 2026, 99],
    ["manga", "karanlik-bahce", "Karanlık Bahçe", "Gizem", "2025", "Tamamlandı", "Hiçbir haritada bulunmayan bahçe ve kayıp izler", 8.6, 2025, 90],
    ["manga", "ucan-sato", "Uçan Şato", "Fantastik", "2026", "Devam ediyor", "Gökyüzünde hareket eden eski bir şato", 8.8, 2026, 94],
    ["manga", "ilk-golge", "İlk Gölge", "Aksiyon", "2026", "Yakında", "Işığın bittiği yerde gizlenen gölge loncası", 8.3, 2026, 83]
  ].map(([type, slug, title, genre, season, status, description, rating, year, popularity]) => ({
    type, slug, title, genre, season, status, description, rating, year, popularity
  }));

  const form = document.querySelector("#global-search-form");
  const input = document.querySelector("#global-search-input");
  const typeFilter = document.querySelector("#global-type-filter");
  const genreFilter = document.querySelector("#global-genre-filter");
  const sortFilter = document.querySelector("#global-sort");
  const count = document.querySelector("#global-result-count");
  const empty = document.querySelector("#global-search-empty");
  const pagination = document.querySelector("#global-search-pagination");
  const pageSize = 8;
  let currentPage = 1;
  let debounceId = 0;

  const getFilteredItems = () => {
    const query = input.value.trim().toLocaleLowerCase("tr");
    const filtered = globalSearchItems.filter((item) =>
      (typeFilter.value === "all" || item.type === typeFilter.value)
      && (genreFilter.value === "all" || item.genre === genreFilter.value)
      && (!query || [
        item.title,
        item.genre,
        item.season,
        item.status,
        item.description,
        item.type === "anime" ? "anime" : "manga"
      ].some((value) => value.toLocaleLowerCase("tr").includes(query)))
    );

    return filtered.sort((a, b) => {
      if (sortFilter.value === "rating") return b.rating - a.rating;
      if (sortFilter.value === "date") return b.year - a.year || b.popularity - a.popularity;
      if (sortFilter.value === "title") return a.title.localeCompare(b.title, "tr");
      return b.popularity - a.popularity;
    });
  };

  const renderPagination = (totalPages) => {
    pagination.replaceChildren();
    if (totalPages <= 1) return;
    for (let page = 1; page <= totalPages; page += 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = String(page);
      button.setAttribute("aria-label", `${page}. genel arama sayfası`);
      if (page === currentPage) button.setAttribute("aria-current", "page");
      button.addEventListener("click", () => {
        currentPage = page;
        renderGlobalSearch();
        document.querySelector("#global-search-title").scrollIntoView({ block: "start" });
      });
      pagination.append(button);
    }
  };

  const renderGlobalSearch = () => {
    const filtered = getFilteredItems();
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    currentPage = Math.min(currentPage, totalPages);
    const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    globalSearchGrid.replaceChildren();
    empty.hidden = filtered.length !== 0;
    globalSearchGrid.hidden = filtered.length === 0;
    count.textContent = `${filtered.length} sonuç`;

    visible.forEach((item) => {
      const article = document.createElement("article");
      article.className = "content-card";
      const link = document.createElement("a");
      link.className = "content-card-link";
      link.href = item.type === "anime"
        ? `anime-detail.html?anime=${encodeURIComponent(item.slug)}`
        : `manga-detail.html?manga=${encodeURIComponent(item.slug)}`;
      link.setAttribute("aria-label", `${item.title} ${item.type === "anime" ? "anime" : "manga"} sonucunu aç`);
      link.innerHTML = `
        <span class="poster ${item.type === "anime" ? "poster-one" : "poster-four"}" aria-hidden="true">${item.type === "anime" ? "AN" : "MG"}</span>
        <div class="catalog-card-meta">
          <span>${item.type === "anime" ? "Anime" : "Manga"} • ${item.genre}</span>
          <span>${item.rating.toFixed(1)} puan</span>
        </div>
        <h3>${item.title}</h3>
        <p>${item.season} • ${item.status}</p>
      `;
      article.append(link);
      globalSearchGrid.append(article);
    });
    renderPagination(filtered.length ? totalPages : 0);
  };

  form.addEventListener("submit", (event) => event.preventDefault());
  input.addEventListener("input", () => {
    window.clearTimeout(debounceId);
    debounceId = window.setTimeout(() => {
      currentPage = 1;
      renderGlobalSearch();
    }, 120);
  });
  typeFilter.addEventListener("change", () => { currentPage = 1; renderGlobalSearch(); });
  genreFilter.addEventListener("change", () => { currentPage = 1; renderGlobalSearch(); });
  sortFilter.addEventListener("change", () => { currentPage = 1; renderGlobalSearch(); });
  renderGlobalSearch();
}

const catalogGrid = document.querySelector("#catalog-grid");

if (catalogGrid) {
  const catalog = [
    ["gokyuzu-mirasi", "Gökyüzü Mirası", "Macera", "Güz 2026", "Tamamlandı", "24 bölüm", "01", "poster-one"],
    ["gece-akademisi", "Gece Akademisi", "Fantastik", "Güz 2026", "Devam ediyor", "18 bölüm", "02", "poster-two"],
    ["son-spor", "Son Spor", "Spor", "Yaz 2026", "Tamamlandı", "12 bölüm", "03", "poster-three"],
    ["zamanin-yankisi", "Zamanın Yankısı", "Bilim kurgu", "İlkbahar 2026", "Tamamlandı", "12 bölüm", "04", "poster-four"],
    ["demir-yollar", "Demir Yollar", "Aksiyon", "Yaz 2026", "Devam ediyor", "20 bölüm", "05", "poster-two"],
    ["bir-yaz-anisi", "Bir Yaz Anısı", "Dram", "İlkbahar 2026", "Tamamlandı", "11 bölüm", "06", "poster-one"],
    ["ay-sirri", "Ay Sırrı", "Fantastik", "Kış 2025", "Tamamlandı", "13 bölüm", "07", "poster-three"],
    ["mavi-kompas", "Mavi Kompas", "Macera", "Güz 2026", "Yakında", "Yeni seri", "08", "poster-four"],
    ["lastik-sampiyonu", "Lastik Şampiyonu", "Spor", "Kış 2025", "Devam ediyor", "16 bölüm", "09", "poster-one"],
    ["nexus-0", "Nexus 0", "Bilim kurgu", "Yaz 2026", "Tamamlandı", "24 bölüm", "10", "poster-two"],
    ["sisli-kale", "Sisli Kale", "Aksiyon", "Güz 2026", "Yakında", "Yeni seri", "11", "poster-three"],
    ["mor-bahar", "Mor Bahar", "Dram", "İlkbahar 2026", "Devam ediyor", "10 bölüm", "12", "poster-four"]
  ].map(([slug, title, genre, season, status, episodes, code, poster]) => ({
    slug,
    title,
    genre,
    season,
    status,
    episodes,
    code,
    poster,
    rating: Number((9.2 - (Number(code) - 1) * 0.055).toFixed(1)),
    year: season.includes("2026") ? 2026 : 2025,
    popularity: 100 - Number(code)
  }));

  const searchInput = document.querySelector("#anime-search");
  const genreFilter = document.querySelector("#genre-filter");
  const seasonFilter = document.querySelector("#season-filter");
  const statusFilter = document.querySelector("#status-filter");
  const sortFilter = document.querySelector("#anime-sort");
  const resultCount = document.querySelector("#result-count");
  const loading = document.querySelector("#catalog-loading");
  const empty = document.querySelector("#catalog-empty");
  const pagination = document.querySelector("#catalog-pagination");
  const results = document.querySelector("#catalog-results");
  const clearFilters = document.querySelector("#clear-filters");
  const pageSize = 8;
  let currentPage = 1;

  const getFilteredCatalog = () => {
    const query = searchInput.value.trim().toLocaleLowerCase("tr");
    const filtered = catalog.filter((anime) => (
      (!query || [
        anime.title,
        anime.genre,
        anime.season,
        anime.status,
        anime.episodes
      ].some((value) => value.toLocaleLowerCase("tr").includes(query)))
      && (genreFilter.value === "all" || anime.genre === genreFilter.value)
      && (seasonFilter.value === "all" || anime.season === seasonFilter.value)
      && (statusFilter.value === "all" || anime.status === statusFilter.value)
    ));
    return filtered.sort((a, b) => {
      if (sortFilter.value === "rating") return b.rating - a.rating;
      if (sortFilter.value === "date") return b.year - a.year || b.popularity - a.popularity;
      if (sortFilter.value === "title") return a.title.localeCompare(b.title, "tr");
      return b.popularity - a.popularity;
    });
  };

  const renderPagination = (totalPages) => {
    pagination.replaceChildren();
    if (totalPages <= 1) {
      return;
    }

    for (let page = 1; page <= totalPages; page += 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = String(page);
      button.setAttribute("aria-label", `${page}. katalog sayfası`);
      if (page === currentPage) {
        button.setAttribute("aria-current", "page");
      }
      button.addEventListener("click", () => {
        currentPage = page;
        renderCatalog();
      });
      pagination.append(button);
    }
  };

  const renderCatalog = () => {
    const filtered = getFilteredCatalog();
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    currentPage = Math.min(currentPage, totalPages);
    const start = (currentPage - 1) * pageSize;
    const visible = filtered.slice(start, start + pageSize);

    catalogGrid.replaceChildren();
    empty.hidden = filtered.length !== 0;
    catalogGrid.hidden = filtered.length === 0;
    resultCount.textContent = `${filtered.length} anime`;

    visible.forEach((anime) => {
      const article = document.createElement("article");
      article.className = "content-card";
      const link = document.createElement("a");
      link.className = "content-card-link";
      link.href = `anime-detail.html?anime=${encodeURIComponent(anime.slug)}`;
      link.setAttribute("aria-label", `${anime.title} anime kartını aç`);
      link.innerHTML = `
        <span class="poster ${anime.poster}" aria-hidden="true">${anime.code}</span>
        <div class="catalog-card-meta">
          <span>${anime.genre}</span>
          <span>${anime.status}</span>
        </div>
        <h3>${anime.title}</h3>
        <p>${anime.season} • ${anime.episodes}</p>
      `;
      article.append(link);
      catalogGrid.append(article);
    });

    renderPagination(filtered.length ? totalPages : 0);
  };

  const applyInitialLoading = () => {
    results.setAttribute("aria-busy", "true");
    catalogGrid.hidden = true;
    loading.hidden = false;
    window.setTimeout(() => {
      loading.hidden = true;
      results.setAttribute("aria-busy", "false");
      renderCatalog();
    }, 350);
  };

  document.querySelector("#catalog-filters").addEventListener("change", () => {
    currentPage = 1;
    renderCatalog();
  });
  searchInput.addEventListener("input", () => {
    currentPage = 1;
    renderCatalog();
  });
  clearFilters.addEventListener("click", () => {
    document.querySelector("#catalog-filters").reset();
    currentPage = 1;
    renderCatalog();
    searchInput.focus();
  });

  const selectedSlug = new URLSearchParams(window.location.search).get("anime");
  if (selectedSlug) {
    const selectedAnime = catalog.find((anime) => anime.slug === selectedSlug);
    if (selectedAnime) {
      searchInput.value = selectedAnime.title;
    }
  }

  applyInitialLoading();
}

const mangaCatalogGrid = document.querySelector("#manga-catalog-grid");

if (mangaCatalogGrid) {
  const mangaCatalog = [
    ["mor-sehir", "Mor Şehir", "Dram", "Seinen", "Devam ediyor", "48 bölüm", "A1", "poster-four", "8.7", "Gece trafiğine karışan genç bir mühendisin unutulmuş bir şehrin sırlarını yeniden keşfetmesini anlatır."],
    ["ay-isigi-notlari", "Ay Işığı Notları", "Romantik", "Shōjo", "Tamamlandı", "32 bölüm", "A2", "poster-one", "8.5", "Eski bir nota defteri, iki müzisyenin farklı zamanlarda başlayan hikâyesini birbirine bağlar."],
    ["son-gardiyan", "Son Gardiyan", "Aksiyon", "Shōnen", "Devam ediyor", "64 bölüm", "A3", "poster-three", "9.0", "Yıkılmış kalelerin son gardiyanı, sınırların ardındaki sessiz tehdide karşı yol arkadaşlarıyla savaşa girer."],
    ["karanlik-bahce", "Karanlık Bahçe", "Gizem", "Seinen", "Tamamlandı", "24 bölüm", "A4", "poster-two", "8.6", "Hiçbir haritada bulunmayan bahçe, kayıp izler ve belirsiz hatıralarla çevrili bir gizemi saklar."],
    ["ucan-sato", "Uçan Şato", "Fantastik", "Shōnen", "Devam ediyor", "40 bölüm", "A5", "poster-three", "8.8", "Gökyüzünde hareket eden eski bir şato, genç bir mucit ve kaybolmuş bir krallığı yeniden ortaya çıkarır."],
    ["ilk-golge", "İlk Gölge", "Aksiyon", "Seinen", "Yakında", "Yeni seri", "A6", "poster-one", "8.3", "Işığın bittiği yerde gizlenen gölge loncası, şehrin varoluşunu tehdit eden bir plana karşı harekete geçer."],
    ["sesin-ardinda", "Sesin Ardında", "Dram", "Josei", "Devam ediyor", "28 bölüm", "A7", "poster-two", "8.4", "Bir ses sanatçısı, kaydettiği eski mesajların gerçek hayatını değiştirdiğini fark eder."],
    ["kahkaha-kasabasi", "Kahkaha Kasabası", "Komedi", "Shōnen", "Tamamlandı", "20 bölüm", "A8", "poster-four", "8.2", "Neşeyi meslek edinmiş bir grup genç, sıkıcı kasabanın renkli bir festivalini hazırlamaya girişir."],
    ["gizli-mevsim", "Gizli Mevsim", "Romantik", "Shōjo", "Devam ediyor", "36 bölüm", "A9", "poster-one", "8.1", "Dört mevsimin görünmeyen sınırında yalnız kalan iki kişi, yollarını aynı anda bulmaya çalışır."],
    ["demir-cicek", "Demir Çiçek", "Aksiyon", "Josei", "Tamamlandı", "44 bölüm", "A10", "poster-three", "8.9", "Savaştan sonra yeniden düzenlenen kentte, demir işçisi bir çiçeğin devlet sırlarını açığa çıkarır."],
    ["gece-sozleri", "Gece Sözleri", "Gizem", "Seinen", "Yakında", "Yeni seri", "A11", "poster-two", "8.0", "Gece yarısı duyulan sözler, bir dedektifin araştırdığı kayıp vaka ile kesişir."],
    ["pembe-gun", "Pembe Gün", "Komedi", "Shōjo", "Tamamlandı", "18 bölüm", "A12", "poster-four", "7.9", "Bir pastane açmak isteyen öğrenciler, ilk siparişleriyle beklenmedik dostluklar kurar."]
  ].map(([slug, title, genre, category, status, chapters, code, poster, score, description]) => ({
    slug,
    title,
    genre,
    category,
    status,
    chapters,
    code,
    poster,
    score,
    description,
    rating: Number(score),
    year: ["mor-sehir", "son-gardiyan", "ucan-sato", "ilk-golge", "sesin-ardinda", "gizli-mevsim"].includes(slug) ? 2026 : 2025,
    popularity: Number(score) * 10
  }));

  const searchInput = document.querySelector("#manga-search");
  const genreFilter = document.querySelector("#manga-genre-filter");
  const categoryFilter = document.querySelector("#manga-category-filter");
  const statusFilter = document.querySelector("#manga-status-filter");
  const sortFilter = document.querySelector("#manga-sort");
  const resultCount = document.querySelector("#manga-result-count");
  const loading = document.querySelector("#manga-catalog-loading");
  const empty = document.querySelector("#manga-catalog-empty");
  const pagination = document.querySelector("#manga-catalog-pagination");
  const results = document.querySelector("#manga-catalog-results");
  const clearFilters = document.querySelector("#clear-manga-filters");
  const pageSize = 8;
  let currentPage = 1;

  const getFilteredCatalog = () => {
    const query = searchInput.value.trim().toLocaleLowerCase("tr");
    const filtered = mangaCatalog.filter((manga) => (
      (!query || [
        manga.title,
        manga.genre,
        manga.category,
        manga.status,
        manga.chapters,
        manga.description
      ].some((value) => value.toLocaleLowerCase("tr").includes(query)))
      && (genreFilter.value === "all" || manga.genre === genreFilter.value)
      && (categoryFilter.value === "all" || manga.category === categoryFilter.value)
      && (statusFilter.value === "all" || manga.status === statusFilter.value)
    ));
    return filtered.sort((a, b) => {
      if (sortFilter.value === "rating") return b.rating - a.rating;
      if (sortFilter.value === "date") return b.year - a.year || b.popularity - a.popularity;
      if (sortFilter.value === "title") return a.title.localeCompare(b.title, "tr");
      return b.popularity - a.popularity;
    });
  };

  const renderPagination = (totalPages) => {
    pagination.replaceChildren();
    if (totalPages <= 1) {
      return;
    }

    for (let page = 1; page <= totalPages; page += 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = String(page);
      button.setAttribute("aria-label", `${page}. manga katalog sayfası`);
      if (page === currentPage) {
        button.setAttribute("aria-current", "page");
      }
      button.addEventListener("click", () => {
        currentPage = page;
        renderCatalog();
      });
      pagination.append(button);
    }
  };

  const renderCatalog = () => {
    const filtered = getFilteredCatalog();
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    currentPage = Math.min(currentPage, totalPages);
    const start = (currentPage - 1) * pageSize;
    const visible = filtered.slice(start, start + pageSize);

    mangaCatalogGrid.replaceChildren();
    empty.hidden = filtered.length !== 0;
    mangaCatalogGrid.hidden = filtered.length === 0;
    resultCount.textContent = `${filtered.length} manga`;

    visible.forEach((manga) => {
      const article = document.createElement("article");
      article.className = "content-card";
      const link = document.createElement("a");
      link.className = "content-card-link";
      link.href = `manga-detail.html?manga=${encodeURIComponent(manga.slug)}`;
      link.setAttribute("aria-label", `${manga.title} manga kartını aç`);
      link.innerHTML = `
        <span class="poster ${manga.poster}" aria-hidden="true">${manga.code}</span>
        <div class="catalog-card-meta">
          <span>${manga.genre}</span>
          <span>${manga.status}</span>
        </div>
        <h3>${manga.title}</h3>
        <p>${manga.category} • ${manga.chapters}</p>
      `;
      article.append(link);
      mangaCatalogGrid.append(article);
    });

    renderPagination(filtered.length ? totalPages : 0);
  };

  results.setAttribute("aria-busy", "true");
  mangaCatalogGrid.hidden = true;
  loading.hidden = false;
  window.setTimeout(() => {
    loading.hidden = true;
    results.setAttribute("aria-busy", "false");
    renderCatalog();
  }, 350);

  document.querySelector("#manga-filter-form").addEventListener("change", () => {
    currentPage = 1;
    renderCatalog();
  });
  searchInput.addEventListener("input", () => {
    currentPage = 1;
    renderCatalog();
  });
  clearFilters.addEventListener("click", () => {
    document.querySelector("#manga-filter-form").reset();
    currentPage = 1;
    renderCatalog();
    searchInput.focus();
  });
}

const mangaDetailArticle = document.querySelector("#manga-detail");

if (mangaDetailArticle) {
  const mangaCatalog = [
    ["mor-sehir", "Mor Şehir", "Dram", "Seinen", "Devam ediyor", "48 bölüm", "A1", "poster-four", "8.7", "Gece trafiğine karışan genç bir mühendisin unutulmuş bir şehrin sırlarını yeniden keşfetmesini anlatır."],
    ["ay-isigi-notlari", "Ay Işığı Notları", "Romantik", "Shōjo", "Tamamlandı", "32 bölüm", "A2", "poster-one", "8.5", "Eski bir nota defteri, iki müzisyenin farklı zamanlarda başlayan hikâyesini birbirine bağlar."],
    ["son-gardiyan", "Son Gardiyan", "Aksiyon", "Shōnen", "Devam ediyor", "64 bölüm", "A3", "poster-three", "9.0", "Yıkılmış kalelerin son gardiyanı, sınırların ardındaki sessiz tehdide karşı yol arkadaşlarıyla savaşa girer."],
    ["karanlik-bahce", "Karanlık Bahçe", "Gizem", "Seinen", "Tamamlandı", "24 bölüm", "A4", "poster-two", "8.6", "Hiçbir haritada bulunmayan bahçe, kayıp izler ve belirsiz hatıralarla çevrili bir gizemi saklar."],
    ["ucan-sato", "Uçan Şato", "Fantastik", "Shōnen", "Devam ediyor", "40 bölüm", "A5", "poster-three", "8.8", "Gökyüzünde hareket eden eski bir şato, genç bir mucit ve kaybolmuş bir krallığı yeniden ortaya çıkarır."],
    ["ilk-golge", "İlk Gölge", "Aksiyon", "Seinen", "Yakında", "Yeni seri", "A6", "poster-one", "8.3", "Işığın bittiği yerde gizlenen gölge loncası, şehrin varoluşunu tehdit eden bir plana karşı harekete geçer."],
    ["sesin-ardinda", "Sesin Ardında", "Dram", "Josei", "Devam ediyor", "28 bölüm", "A7", "poster-two", "8.4", "Bir ses sanatçısı, kaydettiği eski mesajların gerçek hayatını değiştirdiğini fark eder."],
    ["kahkaha-kasabasi", "Kahkaha Kasabası", "Komedi", "Shōnen", "Tamamlandı", "20 bölüm", "A8", "poster-four", "8.2", "Neşeyi meslek edinmiş bir grup genç, sıkıcı kasabanın renkli bir festivalini hazırlamaya girişir."],
    ["gizli-mevsim", "Gizli Mevsim", "Romantik", "Shōjo", "Devam ediyor", "36 bölüm", "A9", "poster-one", "8.1", "Dört mevsimin görünmeyen sınırında yalnız kalan iki kişi, yollarını aynı anda bulmaya çalışır."],
    ["demir-cicek", "Demir Çiçek", "Aksiyon", "Josei", "Tamamlandı", "44 bölüm", "A10", "poster-three", "8.9", "Savaştan sonra yeniden düzenlenen kentte, demir işçisi bir çiçeğin devlet sırlarını açığa çıkarır."],
    ["gece-sozleri", "Gece Sözleri", "Gizem", "Seinen", "Yakında", "Yeni seri", "A11", "poster-two", "8.0", "Gece yarısı duyulan sözler, bir dedektifin araştırdığı kayıp vaka ile kesişir."],
    ["pembe-gun", "Pembe Gün", "Komedi", "Shōjo", "Tamamlandı", "18 bölüm", "A12", "poster-four", "7.9", "Bir pastane açmak isteyen öğrenciler, ilk siparişleriyle beklenmedik dostluklar kurar."]
  ].map(([slug, title, genre, category, status, chapters, code, poster, score, description]) => ({
    slug, title, genre, category, status, chapters, code, poster, score, description
  }));

  const slug = new URLSearchParams(window.location.search).get("manga");
  const selected = mangaCatalog.find((manga) => manga.slug === slug);
  const empty = document.querySelector("#manga-detail-empty");

  if (!selected) {
    mangaDetailArticle.hidden = true;
    empty.hidden = false;
  } else {
    document.title = `${selected.title} - Manga Detayı - Animora`;
    document.querySelector("#manga-detail-breadcrumb-title").textContent = selected.title;
    document.querySelector("#manga-detail-title").textContent = selected.title;
    document.querySelector("#manga-detail-genre").textContent = `${selected.genre} • ${selected.category}`;
    document.querySelector("#manga-detail-description").textContent = selected.description;
    document.querySelector("#manga-detail-score").innerHTML = `<strong>${selected.score}</strong><span>/10</span><span class="score-label">Topluluk puanı</span>`;

    const cover = document.querySelector("#manga-detail-cover");
    cover.className = `detail-cover poster ${selected.poster}`;
    cover.textContent = selected.code;

    const facts = [
      ["Tür", selected.genre],
      ["Kategori", selected.category],
      ["Yayın durumu", selected.status],
      ["Bölüm", selected.chapters],
      ["Format", "Dijital manga"],
      ["Topluluk puanı", `${selected.score} / 10`]
    ];
    const factsContainer = document.querySelector("#manga-detail-facts");
    factsContainer.replaceChildren();
    facts.forEach(([label, value]) => {
      const item = document.createElement("div");
      const term = document.createElement("dt");
      const definition = document.createElement("dd");
      term.textContent = label;
      definition.textContent = value;
      item.append(term, definition);
      factsContainer.append(item);
    });

    const readButton = document.querySelector("#manga-read");
    const chapterList = document.querySelector("#manga-chapter-list");
    const chapterCount = selected.status === "Yakında" ? 0 : 3;
    readButton.href = chapterCount
      ? `manga-reader.html?manga=${encodeURIComponent(selected.slug)}&chapter=1&page=1`
      : "manga-detail.html";
    if (chapterCount === 0) {
      readButton.textContent = "Yayın tarihini bekle";
      readButton.setAttribute("aria-label", `${selected.title} bölümleri henüz yayınlanmadı`);
      readButton.removeAttribute("href");
    } else {
      readButton.textContent = "Okumaya başla";
    }

    chapterList.replaceChildren();
    if (chapterCount === 0) {
      const unavailable = document.createElement("p");
      unavailable.className = "manga-chapter-unavailable";
      unavailable.textContent = "Bölümler yayınlanmadan okuyucu açılmaz.";
      chapterList.append(unavailable);
    } else {
      for (let chapter = 1; chapter <= chapterCount; chapter += 1) {
        const link = document.createElement("a");
        link.className = "manga-chapter-button";
        link.href = `manga-reader.html?manga=${encodeURIComponent(selected.slug)}&chapter=${chapter}&page=1`;
        link.innerHTML = `<span>${String(chapter).padStart(2, "0")}</span><strong>Bölüm ${chapter}</strong><small>6 sayfa</small>`;
        chapterList.append(link);
      }
    }

    const relatedContainer = document.querySelector("#manga-detail-related");
    const related = mangaCatalog
      .filter((manga) => manga.slug !== selected.slug)
      .sort((a, b) => (b.genre === selected.genre) - (a.genre === selected.genre))
      .slice(0, 4);
    relatedContainer.replaceChildren();
    related.forEach((manga) => {
      const article = document.createElement("article");
      article.className = "content-card";
      const link = document.createElement("a");
      link.className = "content-card-link";
      link.href = `manga-detail.html?manga=${encodeURIComponent(manga.slug)}`;
      link.setAttribute("aria-label", `${manga.title} manga kartını aç`);
      link.innerHTML = `
        <span class="poster ${manga.poster}" aria-hidden="true">${manga.code}</span>
        <h3>${manga.title}</h3>
        <p>${manga.genre} • ${manga.chapters}</p>
      `;
      article.append(link);
      relatedContainer.append(article);
    });

    const libraryButton = document.querySelector("#manga-library");
    const statusSelect = document.querySelector("#manga-library-status");
    const libraryKey = "manga-library";
    const renderLibraryState = async () => {
      const library = await readUserLibrary(libraryKey);
      if (library === null) {
        libraryButton.textContent = "Giriş yaparak ekle";
        libraryButton.setAttribute("aria-pressed", "false");
        if (statusSelect) statusSelect.value = "none";
        return;
      }
      const item = library[selected.slug];
      const inLibrary = Boolean(item);
      libraryButton.textContent = inLibrary ? "Kütüphanemden çıkar" : "Kütüphaneme ekle";
      libraryButton.setAttribute("aria-pressed", String(inLibrary));
      if (statusSelect) statusSelect.value = item?.status || "none";
    };
    libraryButton.addEventListener("click", async () => {
      const library = await readUserLibrary(libraryKey);
      if (library === null) {
        window.location.assign("auth.html");
        return;
      }
      if (library[selected.slug]) {
        delete library[selected.slug];
      } else {
        library[selected.slug] = { favorite: true, status: "izleniyor", updatedAt: Date.now() };
      }
      await writeUserLibrary(libraryKey, library);
      await renderLibraryState();
    });
    if (statusSelect) {
      statusSelect.addEventListener("change", async () => {
        const library = await readUserLibrary(libraryKey);
        if (library === null) {
          window.location.assign("auth.html");
          return;
        }
        if (statusSelect.value === "none") {
          delete library[selected.slug];
        } else {
          library[selected.slug] = {
            favorite: true,
            status: statusSelect.value,
            updatedAt: Date.now()
          };
        }
        await writeUserLibrary(libraryKey, library);
        await renderLibraryState();
      });
    }
    renderLibraryState();

    initializeCommunity("manga", selected.slug);

    const mangaRatingButtons = Array.from(document.querySelectorAll("[data-manga-rating]"));
    const mangaRatingStatus = document.querySelector("#manga-rating-status");
    const renderMangaRating = async () => {
      const user = await getCommunitySession();
      if (!user) {
        mangaRatingStatus.textContent = "Puan vermek için giriş yapın.";
        return;
      }
      const ratings = readUserJson(user.id, "manga-ratings", {});
      const value = ratings[selected.slug];
      mangaRatingButtons.forEach((button) => {
        button.setAttribute("aria-checked", String(Number(button.dataset.mangaRating) === value));
      });
      mangaRatingStatus.textContent = value ? `${value}/5 puan verdin.` : "";
    };
    mangaRatingButtons.forEach((button) => {
      button.addEventListener("click", async () => {
        const user = await getCommunitySession();
        if (!user) {
          window.location.assign("auth.html");
          return;
        }
        const ratings = readUserJson(user.id, "manga-ratings", {});
        ratings[selected.slug] = Number(button.dataset.mangaRating);
        writeUserJson(user.id, "manga-ratings", ratings);
        await renderMangaRating();
      });
    });
    renderMangaRating();

    mangaDetailArticle.hidden = false;
  }
}

const detailArticle = document.querySelector("#anime-detail");

if (detailArticle) {
  const catalog = [
    ["gokyuzu-mirasi", "Gökyüzü Mirası", "Macera", "Güz 2026", "Tamamlandı", "24 bölüm", "01", "poster-one", "8.8", "Eski haritalara inanan genç bir kaşif, gökyüzünün ardında kaybolan uygarlığı bulmak için ekibiyle bilinmeyen adalara açılır.", ["Elara", "Kael", "Rin"]],
    ["gece-akademisi", "Gece Akademisi", "Fantastik", "Güz 2026", "Devam ediyor", "18 bölüm", "02", "poster-two", "8.6", "Sıradan bir öğrencinin gece akademisindeki gizli güçleri keşfetmesiyle gölgeler arasında başlayan mücadele anlatılır.", ["Mira", "Arden", "Noa"]],
    ["son-spor", "Son Spor", "Spor", "Yaz 2026", "Tamamlandı", "12 bölüm", "03", "poster-three", "8.4", "Dağılmış bir spor takımını yeniden ayağa kaldıran kaptan, ligdeki son şansı için takım arkadaşlarını toplar.", ["Defne", "Emir", "Luka"]],
    ["zamanin-yankisi", "Zamanın Yankısı", "Bilim kurgu", "İlkbahar 2026", "Tamamlandı", "12 bölüm", "04", "poster-four", "9.0", "Bir saatçinin yanlış zamanda aldığı sinyal, geleceği değiştirebilecek geçmişe açılan gizli bir yolu ortaya çıkarır.", ["Nera", "Sora", "Dr. Vey"]],
    ["demir-yollar", "Demir Yollar", "Aksiyon", "Yaz 2026", "Devam ediyor", "20 bölüm", "05", "poster-two", "8.2", "Sınır kentlerinde geçen bu hikâye, demir yolu muhafızlarının kayıp bir yük trenini geri almaya çalışmasını anlatır.", ["Roka", "Taro", "Vesta"]],
    ["bir-yaz-anisi", "Bir Yaz Anısı", "Dram", "İlkbahar 2026", "Tamamlandı", "11 bölüm", "06", "poster-one", "8.5", "Kısa bir yaz tatili sırasında yeniden bir araya gelen arkadaşlar, geçmişlerinin izini ve gerçek duygularını keşfeder.", ["Su", "Kaan", "Lale"]],
    ["ay-sirri", "Ay Sırrı", "Fantastik", "Kış 2025", "Tamamlandı", "13 bölüm", "07", "poster-three", "8.7", "Dolunayla birlikte kaybolmaya başlayan anılar, bir mucidin ayın arkasındaki sırrı bulmasını sağlar.", ["Ayla", "Cem", "Iris"]],
    ["mavi-kompas", "Mavi Kompas", "Macera", "Güz 2026", "Yakında", "Yeni seri", "08", "poster-four", "8.1", "Mavi pusulası yalnızca kurtarma çağrısı veren bir gemiyi gösteren iki kardeş, bilinmeyen denizlere yelken açar.", ["Mavi", "Ozan", "Nami"]],
    ["lastik-sampiyonu", "Lastik Şampiyonu", "Spor", "Kış 2025", "Devam ediyor", "16 bölüm", "09", "poster-one", "7.9", "Şehrin en hızlı pistini hedefleyen genç sürücü, eski bir rakiple yeniden karşılaşır.", ["Aras", "Duru", "Kaan"]],
    ["nexus-0", "Nexus 0", "Bilim kurgu", "Yaz 2026", "Tamamlandı", "24 bölüm", "10", "poster-two", "8.9", "İnsan belleğinin dijitalleştirilmesi sırasında ilk hata oluşunca, Nexus'ın kıyısındaki gerçeklik parçalanır.", ["Nova", "Zero", "Eren"]],
    ["sisli-kale", "Sisli Kale", "Aksiyon", "Güz 2026", "Yakında", "Yeni seri", "11", "poster-three", "8.3", "Sislerin örttüğü kalenin kapıları açıldığında, üç farklı fırkanın eski bir anlaşmaya bağlı kaderi yeniden başlar.", ["Leyla", "Sena", "Bora"]],
    ["mor-bahar", "Mor Bahar", "Dram", "İlkbahar 2026", "Devam ediyor", "10 bölüm", "12", "poster-four", "8.0", "Bir bahçe şehrinde açan mor çiçekler, kayıp bir aile hikâyesinin unutulan parçalarını yeniden gün yüzüne çıkarır.", ["Ela", "Mert", "Pelin"]]
  ].map(([slug, title, genre, season, status, episodes, code, poster, score, description, characters]) => ({
    slug, title, genre, season, status, episodes, code, poster, score, description, characters
  }));

  const slug = new URLSearchParams(window.location.search).get("anime");
  const selected = catalog.find((anime) => anime.slug === slug);
  const loading = document.querySelector("#anime-detail-loading");
  const empty = document.querySelector("#anime-detail-empty");

  window.setTimeout(() => {
    loading.hidden = true;
    if (!selected) {
      empty.hidden = false;
      document.title = "Anime Bulunamadı - Animora";
      return;
    }

    detailArticle.hidden = false;
    document.title = `${selected.title} - Animora`;
    document.querySelector("#detail-breadcrumb-title").textContent = selected.title;
    document.querySelector("#detail-genre").textContent = selected.genre;
    document.querySelector("#detail-title").textContent = selected.title;
    document.querySelector("#detail-description").textContent = selected.description;

    const cover = document.querySelector("#detail-cover");
    cover.className = `detail-cover poster ${selected.poster}`;
    cover.textContent = selected.code;
    cover.setAttribute("aria-label", `${selected.title} kapak görseli`);

    const score = document.querySelector("#detail-score");
    score.innerHTML = `<strong>${selected.score}</strong><span>/ 10</span><span class="score-label">Topluluk puanı</span>`;

    const facts = [
      ["Tür", selected.genre],
      ["Sezon", selected.season],
      ["Bölüm sayısı", selected.episodes],
      ["Yayın durumu", selected.status],
      ["Yaş grubu", "13+"],
      ["Format", "TV Serisi"]
    ];
    const factsContainer = document.querySelector("#detail-facts");
    facts.forEach(([label, value]) => {
      const wrapper = document.createElement("div");
      const term = document.createElement("dt");
      const description = document.createElement("dd");
      term.textContent = label;
      description.textContent = value;
      wrapper.append(term, description);
      factsContainer.append(wrapper);
    });

    const characterContainer = document.querySelector("#detail-characters");
    selected.characters.forEach((name, index) => {
      const article = document.createElement("article");
      article.className = "character-card";
      article.innerHTML = `<span class="character-avatar ${selected.poster}" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span><h3>${name}</h3><p>${index === 0 ? "Ana karakter" : "Destekleyen karakter"}</p>`;
      characterContainer.append(article);
    });

    const relatedContainer = document.querySelector("#detail-related");
    const related = catalog
      .filter((anime) => anime.slug !== selected.slug)
      .sort((a, b) => (b.genre === selected.genre) - (a.genre === selected.genre))
      .slice(0, 4);
    related.forEach((anime) => {
      const article = document.createElement("article");
      article.className = "content-card";
      article.innerHTML = `<a class="content-card-link" href="anime-detail.html?anime=${encodeURIComponent(anime.slug)}"><span class="poster ${anime.poster}" aria-hidden="true">${anime.code}</span><h3>${anime.title}</h3><p>${anime.genre} • ${anime.status}</p></a>`;
      relatedContainer.append(article);
    });

    const watch = document.querySelector("#detail-watch");
    watch.href = `watch.html?anime=${encodeURIComponent(selected.slug)}`;
    if (selected.status === "Yakında") {
      watch.textContent = "Yayın tarihini bekle";
      watch.setAttribute("aria-label", `${selected.title} yakında yayınlanacak`);
    }

    const libraryButton = document.querySelector("#detail-library");
    const statusSelect = document.querySelector("#detail-library-status");
    const libraryKey = "anime-library";
    const renderLibraryState = async () => {
      const library = await readUserLibrary(libraryKey);
      if (library === null) {
        libraryButton.textContent = "Giriş yaparak ekle";
        libraryButton.setAttribute("aria-pressed", "false");
        if (statusSelect) statusSelect.value = "none";
        return;
      }
      const item = library[selected.slug];
      const inLibrary = Boolean(item);
      libraryButton.textContent = inLibrary ? "Kütüphanemden çıkar" : "Kütüphaneme ekle";
      libraryButton.setAttribute("aria-pressed", String(inLibrary));
      if (statusSelect) statusSelect.value = item?.status || "none";
    };
    libraryButton.addEventListener("click", async () => {
      const library = await readUserLibrary(libraryKey);
      if (library === null) {
        window.location.assign("auth.html");
        return;
      }
      if (library[selected.slug]) {
        delete library[selected.slug];
      } else {
        library[selected.slug] = { favorite: true, status: "izleniyor", updatedAt: Date.now() };
      }
      await writeUserLibrary(libraryKey, library);
      await renderLibraryState();
    });
    if (statusSelect) {
      statusSelect.addEventListener("change", async () => {
        const library = await readUserLibrary(libraryKey);
        if (library === null) {
          window.location.assign("auth.html");
          return;
        }
        if (statusSelect.value === "none") {
          delete library[selected.slug];
        } else {
          library[selected.slug] = {
            favorite: true,
            status: statusSelect.value,
            updatedAt: Date.now()
          };
        }
        await writeUserLibrary(libraryKey, library);
        await renderLibraryState();
      });
    }
    renderLibraryState();

    initializeCommunity("anime", selected.slug);

    const renderAnimeRating = async () => {
      const user = await getCommunitySession();
      if (!user) {
        document.querySelector("#rating-status").textContent = "Puan vermek için giriş yapın.";
        return;
      }
      const ratings = readUserJson(user.id, "anime-ratings", {});
      const value = ratings[selected.slug];
      document.querySelectorAll("[data-rating]").forEach((item) => {
        item.setAttribute("aria-checked", String(Number(item.dataset.rating) === value));
      });
      document.querySelector("#rating-status").textContent = value ? `${value}/5 puan verdin.` : "";
    };
    document.querySelectorAll("[data-rating]").forEach((button) => {
      button.addEventListener("click", async () => {
        const user = await getCommunitySession();
        if (!user) {
          window.location.assign("auth.html");
          return;
        }
        const ratings = readUserJson(user.id, "anime-ratings", {});
        ratings[selected.slug] = Number(button.dataset.rating);
        writeUserJson(user.id, "anime-ratings", ratings);
        await renderAnimeRating();
      });
    });
    renderAnimeRating();
  }, 250);
}

const watchPage = document.querySelector(".watch-page");

if (watchPage) {
  const catalog = [
    ["gokyuzu-mirasi", "Gökyüzü Mirası", "Macera", "24", "Tamamlandı"],
    ["gece-akademisi", "Gece Akademisi", "Fantastik", "18", "Devam ediyor"],
    ["son-spor", "Son Spor", "Spor", "12", "Tamamlandı"],
    ["zamanin-yankisi", "Zamanın Yankısı", "Bilim kurgu", "12", "Tamamlandı"],
    ["demir-yollar", "Demir Yollar", "Aksiyon", "20", "Devam ediyor"],
    ["bir-yaz-anisi", "Bir Yaz Anısı", "Dram", "11", "Tamamlandı"],
    ["ay-sirri", "Ay Sırrı", "Fantastik", "13", "Tamamlandı"],
    ["mavi-kompas", "Mavi Kompas", "Macera", "0", "Yakında"],
    ["lastik-sampiyonu", "Lastik Şampiyonu", "Spor", "16", "Devam ediyor"],
    ["nexus-0", "Nexus 0", "Bilim kurgu", "24", "Tamamlandı"],
    ["sisli-kale", "Sisli Kale", "Aksiyon", "0", "Yakında"],
    ["mor-bahar", "Mor Bahar", "Dram", "10", "Devam ediyor"]
  ].map(([slug, title, genre, episodeCount, status]) => ({
    slug, title, genre, episodeCount: Number(episodeCount), status
  }));

  const searchParams = new URLSearchParams(window.location.search);
  const slug = searchParams.get("anime");
  const selectedEpisode = Math.max(1, Number.parseInt(searchParams.get("episode") || "1", 10) || 1);
  const selected = catalog.find((anime) => anime.slug === slug);
  const loading = document.querySelector("#watch-loading");
  const content = document.querySelector("#watch-content");
  const empty = document.querySelector("#watch-empty");
  const player = document.querySelector("#watch-player");
  const youtubeFrame = document.querySelector("#watch-youtube");
  const playerError = document.querySelector("#watch-player-error");
  const source = document.querySelector("#watch-video-source");
  const modeYoutubeBtn = document.querySelector("#watch-mode-youtube");
  const modeLocalBtn = document.querySelector("#watch-mode-local");
  const sourceNote = document.querySelector("#watch-source-note");
  const sourceTitle = document.querySelector("#source-title");
  const demoVideoSource = "assets/videos/demo-episode.mp4";
  const customVideosKey = "animora-custom-videos";
  const progressKey = "animora-watch-progress";
  const historyKey = "animora-watch-history";

  const animoraYouTubeMap = {
    "gokyuzu-mirasi": { id: "Iwr1aLEDpe4", label: "Frieren: Beyond Journey's End — Resmi Fragman" },
    "gece-akademisi": { id: "YvGSK8mIlt8", label: "Solo Leveling — Resmi Fragman" },
    "son-spor": { id: "HQbje4M1UL0", label: "Haikyu!! — Resmi Fragman" },
    "zamanin-yankisi": { id: "twsR63qcDSk", label: "Steins;Gate — Resmi Fragman" },
    "demir-yollar": { id: "3xNH23QkNpk", label: "Attack on Titan: THE LAST ATTACK — Resmi Fragman" },
    "bir-yaz-anisi": { id: "BUfSen2rYQs", label: "Violet Evergarden: The Movie — Resmi Fragman" },
    "ay-sirri": { id: "H6dkuEdzaFY", label: "Berserk: Memorial Edition — Resmi Fragman" },
    "lastik-sampiyonu": { id: "IVsII3dLbWc", label: "Blue Lock — Resmi Fragman 2" },
    "nexus-0": { id: "ax5YUmkWf_Y", label: "Cyberpunk: Edgerunners — Resmi Fragman" },
    "mor-bahar": { id: "9TRemrRaPjc", label: "Berserk (1997) — Opening (HD)" }
  };

  const extractYouTubeId = (value) => {
    if (!value || typeof value !== "string") return "";
    const trimmed = value.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : "";
  };

  const buildYouTubeEmbedUrl = (videoId) =>
    `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&modestbranding=1`;

  const readJson = (key, fallback) => {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value ?? fallback;
    } catch {
      return fallback;
    }
  };

  const writeJson = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // İzin verilmeyen depolama durumunda izleme oturumu yine çalışır.
    }
  };

  const renderHistory = () => {
    const history = readJson(historyKey, []);
    const list = document.querySelector("#watch-history");
    list.replaceChildren();

    if (!Array.isArray(history) || history.length === 0) {
      const item = document.createElement("li");
      item.textContent = "Henüz izleme geçmişi yok.";
      list.append(item);
      return;
    }

    history.slice(0, 8).forEach((entry) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = `watch.html?anime=${encodeURIComponent(entry.slug)}&episode=${entry.episode}`;
      link.textContent = `${entry.title} • Bölüm ${entry.episode}`;
      item.append(link);
      list.append(item);
    });
  };

  window.setTimeout(() => {
    loading.hidden = true;

    if (!selected || selected.episodeCount === 0) {
      empty.hidden = false;
      document.querySelector("#watch-empty-title").textContent = selected?.episodeCount === 0
        ? "Bu anime henüz yayınlanmadı."
        : "Bu bölüm erişilebilir değil.";
      document.querySelector("#watch-empty-copy").textContent = selected?.episodeCount === 0
        ? "Yayın tarihi doğrulanana kadar izleme bölümleri açılmaz."
        : "Bağlantı eksik, anime bulunamadı veya bölüm yayınlanmamış olabilir.";
      document.title = "İzleme Kullanılamıyor - Animora";
      return;
    }

    const episode = Math.min(selectedEpisode, selected.episodeCount);
    content.hidden = false;
    document.title = `${selected.title} - Bölüm ${episode} - Animora`;
    document.querySelector("#watch-detail-link").href = `anime-detail.html?anime=${encodeURIComponent(selected.slug)}`;
    document.querySelector("#watch-detail-link").textContent = selected.title;
    document.querySelector("#watch-breadcrumb-current").textContent = `Bölüm ${episode}`;
    document.querySelector("#watch-anime-genre").textContent = selected.genre;
    document.querySelector("#watch-anime-title").textContent = selected.title;
    document.querySelector("#watch-episode-label").textContent = `Bölüm ${episode} / ${selected.episodeCount}`;
    document.querySelector("#episode-count").textContent = `${selected.episodeCount} bölüm`;

    const showLocalVideo = (url, label) => {
      playerError.hidden = true;
      if (youtubeFrame) {
        youtubeFrame.hidden = true;
        youtubeFrame.src = "";
      }
      player.hidden = false;
      source.src = url;
      player.load();
      if (modeLocalBtn) modeLocalBtn.setAttribute("aria-pressed", "true");
      if (modeYoutubeBtn) modeYoutubeBtn.setAttribute("aria-pressed", "false");
      if (sourceTitle) sourceTitle.textContent = "Yerel Demo Video";
      if (sourceNote) sourceNote.textContent = label || "Yerel demo video (assets/videos/demo-episode.mp4) oynatılıyor.";
    };

    const showYouTubeVideo = (videoId, label) => {
      playerError.hidden = true;
      player.pause();
      player.hidden = true;
      if (youtubeFrame) {
        youtubeFrame.hidden = false;
        youtubeFrame.src = buildYouTubeEmbedUrl(videoId);
      }
      if (modeYoutubeBtn) modeYoutubeBtn.setAttribute("aria-pressed", "true");
      if (modeLocalBtn) modeLocalBtn.setAttribute("aria-pressed", "false");
      if (sourceTitle) sourceTitle.textContent = "YouTube Kaynağı";
      if (sourceNote) sourceNote.textContent = label || `Bu bölüm YouTube üzerinden oynatılıyor (ID: ${videoId}).`;
    };

    const applyEpisodeVideo = async () => {
      const customMap = readJson(customVideosKey, {});
      const customKey = `${selected.slug}:${episode}`;
      const customEntry = customMap && typeof customMap === "object" ? customMap[customKey] : null;
      const preset = animoraYouTubeMap[selected.slug] || null;
      let activeVideoUrl = customEntry?.url || "";
      let activeLabel = customEntry?.label || preset?.label || "";
      let ytId = extractYouTubeId(activeVideoUrl) || (preset ? preset.id : "");
      let directMp4Url = activeVideoUrl && !extractYouTubeId(activeVideoUrl) ? activeVideoUrl : demoVideoSource;

      if (!activeVideoUrl) {
        try {
          const params = new URLSearchParams({
            anime_slug: `eq.${selected.slug}`,
            episode: `eq.${episode}`,
            select: "video_url",
            limit: "1"
          });
          const response = await fetch(
            `${animoraSupabaseUrl}/rest/v1/anime_videos?${params.toString()}`,
            {
              headers: {
                apikey: animoraSupabaseKey,
                Authorization: `Bearer ${animoraSupabaseKey}`
              }
            }
          );
          if (response.ok) {
            const rows = await response.json();
            if (Array.isArray(rows) && rows[0] && rows[0].video_url) {
              const remoteUrl = rows[0].video_url;
              const remoteYtId = extractYouTubeId(remoteUrl);
              if (remoteYtId) {
                ytId = remoteYtId;
                activeLabel = "Supabase ile bağlanan YouTube kaynağı oynatılıyor.";
              } else {
                directMp4Url = remoteUrl;
                activeLabel = "Supabase deposundaki video oynatılıyor.";
              }
            }
          }
        } catch {
          // Ağ hatası durumunda YouTube veya yerel demo kaynağı kullanılır.
        }
      }

      if (modeYoutubeBtn) {
        modeYoutubeBtn.hidden = !ytId;
        modeYoutubeBtn.onclick = () => {
          if (ytId) showYouTubeVideo(ytId, activeLabel);
        };
      }
      if (modeLocalBtn) {
        modeLocalBtn.hidden = false;
        modeLocalBtn.onclick = () => showLocalVideo(directMp4Url, "Yerel demo video oynatılıyor (çevrimdışı uyumlu).");
      }

      if (customEntry?.url && !extractYouTubeId(customEntry.url)) {
        showLocalVideo(directMp4Url, activeLabel || "Özel MP4 bağlantısı oynatılıyor.");
      } else if (ytId && youtubeFrame) {
        showYouTubeVideo(ytId, activeLabel);
      } else {
        showLocalVideo(directMp4Url, activeLabel);
      }
    };
    applyEpisodeVideo();

    const episodeList = document.querySelector("#episode-list");
    episodeList.replaceChildren();
    for (let index = 1; index <= selected.episodeCount; index += 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "episode-button";
      button.dataset.episode = String(index);
      button.setAttribute("aria-label", `${selected.title} bölüm ${index}`);
      button.innerHTML = `<span>${String(index).padStart(2, "0")}</span><strong>Bölüm ${index}</strong>`;
      if (index === episode) {
        button.setAttribute("aria-current", "true");
      }
      button.addEventListener("click", () => {
        const url = new URL(window.location.href);
        url.searchParams.set("episode", String(index));
        window.location.assign(url);
      });
      episodeList.append(button);
    }

    const previous = document.querySelector("#watch-previous");
    const next = document.querySelector("#watch-next");
    previous.disabled = episode <= 1;
    next.disabled = episode >= selected.episodeCount;

    previous.addEventListener("click", () => {
      if (episode > 1) {
        const url = new URL(window.location.href);
        url.searchParams.set("episode", String(episode - 1));
        window.location.assign(url);
      }
    });

    next.addEventListener("click", () => {
      if (episode < selected.episodeCount) {
        const url = new URL(window.location.href);
        url.searchParams.set("episode", String(episode + 1));
        window.location.assign(url);
      }
    });

    player.addEventListener("error", () => {
      playerError.hidden = false;
    });

    player.addEventListener("playing", () => {
      playerError.hidden = true;
    });

    document.querySelector("#watch-retry").addEventListener("click", () => {
      playerError.hidden = true;
      player.load();
      player.play().catch(() => {
        playerError.hidden = false;
      });
    });

    const progress = readJson(progressKey, {});
    const savedTime = Number(progress[`${selected.slug}:${episode}`]) || 0;
    player.addEventListener("loadedmetadata", () => {
      if (savedTime > 0 && savedTime < player.duration) {
        player.currentTime = savedTime;
      }
    });

    player.addEventListener("timeupdate", () => {
      if (Math.floor(player.currentTime) % 5 !== 0) {
        return;
      }
      progress[`${selected.slug}:${episode}`] = player.currentTime;
      writeJson(progressKey, progress);
    });

    player.addEventListener("ended", () => {
      const history = readJson(historyKey, []);
      const nextHistory = [
        { slug: selected.slug, title: selected.title, episode },
        ...(Array.isArray(history) ? history.filter((entry) => entry.slug !== selected.slug) : [])
      ].slice(0, 8);
      writeJson(historyKey, nextHistory);
      renderHistory();
    });

    const initialHistory = readJson(historyKey, []);
    const updatedHistory = [
      { slug: selected.slug, title: selected.title, episode },
      ...(Array.isArray(initialHistory) ? initialHistory.filter((entry) => entry.slug !== selected.slug) : [])
    ].slice(0, 8);
    writeJson(historyKey, updatedHistory);
    renderHistory();

    document.querySelector("#history-clear").addEventListener("click", () => {
      writeJson(historyKey, []);
      renderHistory();
    });
  }, 250);
}

const mangaReaderPage = document.querySelector(".manga-reader-page");

if (mangaReaderPage) {
  const catalog = [
    ["mor-sehir", "Mor Şehir", "Dram", "Seinen", "Devam ediyor"],
    ["ay-isigi-notlari", "Ay Işığı Notları", "Romantik", "Shōjo", "Tamamlandı"],
    ["son-gardiyan", "Son Gardiyan", "Aksiyon", "Shōnen", "Devam ediyor"],
    ["karanlik-bahce", "Karanlık Bahçe", "Gizem", "Seinen", "Tamamlandı"],
    ["ucan-sato", "Uçan Şato", "Fantastik", "Shōnen", "Devam ediyor"],
    ["ilk-golge", "İlk Gölge", "Aksiyon", "Seinen", "Yakında"],
    ["sesin-ardinda", "Sesin Ardında", "Dram", "Josei", "Devam ediyor"],
    ["kahkaha-kasabasi", "Kahkaha Kasabası", "Komedi", "Shōnen", "Tamamlandı"],
    ["gizli-mevsim", "Gizli Mevsim", "Romantik", "Shōjo", "Devam ediyor"],
    ["demir-cicek", "Demir Çiçek", "Aksiyon", "Josei", "Tamamlandı"],
    ["gece-sozleri", "Gece Sözleri", "Gizem", "Seinen", "Yakında"],
    ["pembe-gun", "Pembe Gün", "Komedi", "Shōjo", "Tamamlandı"]
  ].map(([slug, title, genre, category, status]) => ({
    slug, title, genre, category, status,
    chapterCount: status === "Yakında" ? 0 : 3,
    pageCount: 6
  }));

  const searchParams = new URLSearchParams(window.location.search);
  const slug = searchParams.get("manga");
  const selected = catalog.find((manga) => manga.slug === slug);
  const requestedChapter = Math.max(1, Number.parseInt(searchParams.get("chapter") || "1", 10) || 1);
  const requestedPage = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
  const loading = document.querySelector("#manga-reader-loading");
  const content = document.querySelector("#manga-reader-content");
  const empty = document.querySelector("#manga-reader-empty");
  const progressKey = "animora-manga-progress";

  const readJson = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  };

  const writeJson = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Okuma oturumu depolama engelliyse bellekten devam eder.
    }
  };

  window.setTimeout(() => {
    loading.hidden = true;

    if (!selected || selected.chapterCount === 0) {
      empty.hidden = false;
      document.querySelector("#manga-reader-empty-title").textContent = selected?.chapterCount === 0
        ? "Bu manga henüz yayınlanmadı."
        : "Bu manga erişilebilir değil.";
      document.querySelector("#manga-reader-empty-copy").textContent = selected?.chapterCount === 0
        ? "Yayın hakları doğrulanana kadar bölümler okuyucuya açılmaz."
        : "Bağlantı eksik veya manga bulunamadı.";
      document.title = "Okuma Kullanılamıyor - Animora";
      return;
    }

    const chapter = Math.min(requestedChapter, selected.chapterCount);
    const page = Math.min(requestedPage, selected.pageCount);
    content.hidden = false;
    document.title = `${selected.title} - Bölüm ${chapter} - Sayfa ${page} - Animora`;

    document.querySelector("#manga-reader-detail-link").href = `manga-detail.html?manga=${encodeURIComponent(selected.slug)}`;
    document.querySelector("#manga-reader-detail-link").textContent = selected.title;
    document.querySelector("#manga-reader-breadcrumb-current").textContent = `Bölüm ${chapter} • Sayfa ${page}`;
    document.querySelector("#manga-reader-genre").textContent = `${selected.genre} • ${selected.category}`;
    document.querySelector("#manga-reader-title").textContent = selected.title;
    document.querySelector("#manga-reader-location").textContent = `Bölüm ${chapter} / ${selected.chapterCount} • Sayfa ${page} / ${selected.pageCount}`;
    document.querySelector("#manga-reader-chapter-count").textContent = `${selected.chapterCount} bölüm`;

    const pageImage = document.querySelector("#manga-page-image");
    const pageError = document.querySelector("#manga-page-error");
    pageImage.alt = `${selected.title}, bölüm ${chapter}, sayfa ${page} - orijinal demo sayfası`;
    pageImage.onload = () => {
      pageError.hidden = true;
    };
    pageImage.onerror = () => {
      pageError.hidden = false;
    };

    document.querySelector("#manga-page-retry").addEventListener("click", () => {
      pageError.hidden = true;
      pageImage.src = `assets/images/manga-page-placeholder.svg?chapter=${chapter}&page=${page}`;
    });

    const chapterList = document.querySelector("#manga-reader-chapter-list");
    chapterList.replaceChildren();
    for (let index = 1; index <= selected.chapterCount; index += 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "episode-button";
      button.innerHTML = `<span>${String(index).padStart(2, "0")}</span><strong>Bölüm ${index}</strong>`;
      if (index === chapter) {
        button.setAttribute("aria-current", "true");
      }
      button.addEventListener("click", () => {
        const url = new URL(window.location.href);
        url.searchParams.set("chapter", String(index));
        url.searchParams.set("page", "1");
        window.location.assign(url);
      });
      chapterList.append(button);
    }

    const navigate = (nextChapter, nextPage) => {
      const url = new URL(window.location.href);
      url.searchParams.set("chapter", String(nextChapter));
      url.searchParams.set("page", String(nextPage));
      window.location.assign(url);
    };

    const previousPage = document.querySelector("#manga-page-previous");
    const nextPage = document.querySelector("#manga-page-next");
    const previousChapter = document.querySelector("#manga-chapter-previous");
    const nextChapter = document.querySelector("#manga-chapter-next");

    previousPage.disabled = chapter === 1 && page === 1;
    nextPage.disabled = chapter === selected.chapterCount && page === selected.pageCount;
    previousChapter.disabled = chapter === 1;
    nextChapter.disabled = chapter === selected.chapterCount;

    previousPage.addEventListener("click", () => {
      if (page > 1) {
        navigate(chapter, page - 1);
      } else if (chapter > 1) {
        navigate(chapter - 1, selected.pageCount);
      }
    });

    nextPage.addEventListener("click", () => {
      if (page < selected.pageCount) {
        navigate(chapter, page + 1);
      } else if (chapter < selected.chapterCount) {
        navigate(chapter + 1, 1);
      }
    });

    previousChapter.addEventListener("click", () => {
      if (chapter > 1) {
        navigate(chapter - 1, 1);
      }
    });

    nextChapter.addEventListener("click", () => {
      if (chapter < selected.chapterCount) {
        navigate(chapter + 1, 1);
      }
    });

    const progress = readJson(progressKey, {});
    const progressStatus = document.querySelector("#manga-progress-status");
    progress[`${selected.slug}:${chapter}`] = { page, updatedAt: Date.now() };
    writeJson(progressKey, progress);
    progressStatus.textContent = `Son konum: Bölüm ${chapter}, Sayfa ${page}`;

    document.querySelector("#manga-progress-clear").addEventListener("click", () => {
      const current = readJson(progressKey, {});
      if (current && typeof current === "object") {
        Object.keys(current).forEach((key) => {
          if (key.startsWith(`${selected.slug}:`)) {
            delete current[key];
          }
        });
      }
      writeJson(progressKey, current);
      progressStatus.textContent = "Bu manga için kayıtlı ilerleme sıfırlandı.";
    });
  }, 250);
}

const libraryShell = document.querySelector("#library-shell");

if (libraryShell) {
  const animeCatalog = [
    ["gokyuzu-mirasi", "Gökyüzü Mirası", "Macera", "Güz 2026", "01", "poster-one"],
    ["gece-akademisi", "Gece Akademisi", "Fantastik", "Güz 2026", "02", "poster-two"],
    ["son-spor", "Son Spor", "Spor", "Yaz 2026", "03", "poster-three"],
    ["zamanin-yankisi", "Zamanın Yankısı", "Bilim kurgu", "İlkbahar 2026", "04", "poster-four"],
    ["demir-yollar", "Demir Yollar", "Aksiyon", "Yaz 2026", "05", "poster-two"],
    ["bir-yaz-anisi", "Bir Yaz Anısı", "Dram", "İlkbahar 2026", "06", "poster-one"],
    ["ay-sirri", "Ay Sırrı", "Fantastik", "Kış 2025", "07", "poster-three"],
    ["mavi-kompas", "Mavi Kompas", "Macera", "Güz 2026", "08", "poster-four"],
    ["lastik-sampiyonu", "Lastik Şampiyonu", "Spor", "Kış 2025", "09", "poster-one"],
    ["nexus-0", "Nexus 0", "Bilim kurgu", "Yaz 2026", "10", "poster-two"],
    ["sisli-kale", "Sisli Kale", "Aksiyon", "Güz 2026", "11", "poster-three"],
    ["mor-bahar", "Mor Bahar", "Dram", "İlkbahar 2026", "12", "poster-four"]
  ].map(([slug, title, genre, season, code, poster]) => ({ slug, title, genre, season, code, poster }));

  const mangaCatalog = [
    ["mor-sehir", "Mor Şehir", "Dram", "Seinen", "A1", "poster-four"],
    ["ay-isigi-notlari", "Ay Işığı Notları", "Romantik", "Shōjo", "A2", "poster-one"],
    ["son-gardiyan", "Son Gardiyan", "Aksiyon", "Shōnen", "A3", "poster-three"],
    ["karanlik-bahce", "Karanlık Bahçe", "Gizem", "Seinen", "A4", "poster-two"],
    ["ucan-sato", "Uçan Şato", "Fantastik", "Shōnen", "A5", "poster-three"],
    ["ilk-golge", "İlk Gölge", "Aksiyon", "Seinen", "A6", "poster-one"],
    ["sesin-ardinda", "Sesin Ardında", "Dram", "Josei", "A7", "poster-two"],
    ["kahkaha-kasabasi", "Kahkaha Kasabası", "Komedi", "Shōnen", "A8", "poster-four"],
    ["gizli-mevsim", "Gizli Mevsim", "Romantik", "Shōjo", "A9", "poster-one"],
    ["demir-cicek", "Demir Çiçek", "Aksiyon", "Josei", "A10", "poster-three"],
    ["gece-sozleri", "Gece Sözleri", "Gizem", "Seinen", "A11", "poster-two"],
    ["pembe-gun", "Pembe Gün", "Komedi", "Shōjo", "A12", "poster-four"]
  ].map(([slug, title, genre, category, code, poster]) => ({ slug, title, genre, category, code, poster }));

  const loading = document.querySelector("#library-loading");
  const authEmpty = document.querySelector("#library-empty-auth");
  const results = document.querySelector("#library-results");
  const empty = document.querySelector("#library-empty");
  const count = document.querySelector("#library-result-count");
  const search = document.querySelector("#library-search");
  const statusFilter = document.querySelector("#library-status");
  const sortFilter = document.querySelector("#library-sort");
  const browseLink = document.querySelector("#library-browse-link");
  let currentType = "anime";

  const statusLabels = {
    izleniyor: "İzleniyor",
    tamamlandi: "Tamamlandı",
    birakildi: "Bırakıldı"
  };

  const initializeLibrary = async () => {
    const user = await getLibrarySession();
    loading.hidden = true;
    if (!user) {
      authEmpty.hidden = false;
      return;
    }
    libraryShell.hidden = false;
    await renderLibrary();
  };

  const renderLibrary = async () => {
    const baseKey = currentType === "anime" ? "anime-library" : "manga-library";
    const library = await readUserLibrary(baseKey);
    const catalog = currentType === "anime" ? animeCatalog : mangaCatalog;
    const query = search.value.trim().toLocaleLowerCase("tr");
    let items = catalog
      .filter((item) => library?.[item.slug])
      .map((item) => ({ ...item, library: library[item.slug] }));

    if (query) {
      items = items.filter((item) => item.title.toLocaleLowerCase("tr").includes(query));
    }
    if (statusFilter.value !== "all") {
      items = items.filter((item) => item.library.status === statusFilter.value);
    }
    if (sortFilter.value === "title") {
      items.sort((a, b) => a.title.localeCompare(b.title, "tr"));
    } else if (sortFilter.value === "status") {
      items.sort((a, b) => (a.library.status || "").localeCompare(b.library.status || "", "tr"));
    } else {
      items.sort((a, b) => (b.library.updatedAt || 0) - (a.library.updatedAt || 0));
    }

    results.replaceChildren();
    count.textContent = `${items.length} ${items.length === 1 ? "içerik" : "içerik"}`;
    empty.hidden = items.length !== 0;
    results.hidden = items.length === 0;

    items.forEach((item) => {
      const card = document.createElement("article");
      card.className = "library-card";
      const detailPage = currentType === "anime" ? "anime-detail.html" : "manga-detail.html";
      const detailParam = currentType === "anime" ? "anime" : "manga";
      card.innerHTML = `
        <a class="content-card-link" href="${detailPage}?${detailParam}=${encodeURIComponent(item.slug)}" aria-label="${item.title} ayrıntısını aç">
          <span class="poster ${item.poster}" aria-hidden="true">${item.code}</span>
          <h2>${item.title}</h2>
        </a>
        <div class="library-card-meta">
          <span>${item.genre}</span>
          <span>${item.season || item.category}</span>
        </div>
      `;
      const actions = document.createElement("div");
      actions.className = "library-card-actions";
      const select = document.createElement("select");
      select.setAttribute("aria-label", `${item.title} durumunu güncelle`);
      [
        ["izleniyor", currentType === "anime" ? "İzleniyor" : "Okunuyor"],
        ["tamamlandi", "Tamamlandı"],
        ["birakildi", "Bırakıldı"]
      ].forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        option.selected = item.library.status === value;
        select.append(option);
      });
      select.addEventListener("change", async () => {
        const library = await readUserLibrary(baseKey);
        if (!library) return;
        library[item.slug] = {
          favorite: true,
          status: select.value,
          updatedAt: Date.now()
        };
        await writeUserLibrary(baseKey, library);
        await renderLibrary();
      });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "library-remove";
      remove.textContent = "Çıkar";
      remove.setAttribute("aria-label", `${item.title} kütüphaneden çıkar`);
      remove.addEventListener("click", async () => {
        const library = await readUserLibrary(baseKey);
        if (!library) return;
        delete library[item.slug];
        await writeUserLibrary(baseKey, library);
        await renderLibrary();
      });
      actions.append(select, remove);
      card.append(actions);
      results.append(card);
    });

    browseLink.href = currentType === "anime" ? "catalog.html" : "manga-catalog.html";
  };

  document.querySelectorAll("[data-library-type]").forEach((tab) => {
    tab.addEventListener("click", async () => {
      currentType = tab.dataset.libraryType;
      document.querySelectorAll("[data-library-type]").forEach((item) => {
        item.setAttribute("aria-selected", String(item === tab));
      });
      results.setAttribute("aria-labelledby", tab.id);
      await renderLibrary();
    });
  });
  search.addEventListener("input", renderLibrary);
  statusFilter.addEventListener("change", renderLibrary);
  sortFilter.addEventListener("change", renderLibrary);
  initializeLibrary();
}

const authPanel = document.querySelector(".auth-panel");

const supabaseUrl = "https://izopgaglukrsfhlgtfcs.supabase.co";
const supabaseKey = "sb_publishable_Q79uMf-HuAZ5leU858G73A_cTG7e0MH";
window.animoraSupabase = window.animoraSupabase
  || window.supabase?.createClient(supabaseUrl, supabaseKey);

const updateAccountNavigation = async () => {
  const supabase = window.animoraSupabase;
  if (!supabase) {
    return;
  }
  const { data } = await supabase.auth.getSession();
  document.querySelectorAll('.site-nav a[href="auth.html"]').forEach((link) => {
    if (data.session) {
      link.href = "profile.html";
      link.textContent = "Profil";
    } else {
      link.href = "auth.html";
      link.textContent = "Giriş Yap";
    }
  });
  if (data.session) {
    document.querySelectorAll(".site-nav").forEach((nav) => {
      if (!nav.querySelector('a[href="library.html"]')) {
        const libraryLink = document.createElement("a");
        libraryLink.href = "library.html";
        libraryLink.textContent = "Kütüphanem";
        const authLink = nav.querySelector('a[href="profile.html"], a[href="auth.html"]');
        if (authLink) {
          nav.insertBefore(libraryLink, authLink);
        } else {
          nav.append(libraryLink);
        }
      }
      const role = data.session.user?.app_metadata?.role;
      if (role === "admin" && !nav.querySelector('a[href="admin.html"]')) {
        const adminLink = document.createElement("a");
        adminLink.href = "admin.html";
        adminLink.textContent = "Yönetim";
        nav.append(adminLink);
      }
    });
  }
};

updateAccountNavigation();

const adminShell = document.querySelector("#admin-shell");

if (adminShell) {
  const loading = document.querySelector("#admin-loading");
  const denied = document.querySelector("#admin-denied");
  const status = document.querySelector("#admin-status");
  const supabase = window.animoraSupabase;

  const setAdminStatus = (message, tone = "info") => {
    status.textContent = message;
    status.dataset.tone = tone;
    status.hidden = false;
  };

  const readAdminJson = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(`animora-admin:${key}`) || JSON.stringify(fallback));
    } catch {
      return fallback;
    }
  };

  const writeAdminJson = (key, value) => {
    localStorage.setItem(`animora-admin:${key}`, JSON.stringify(value));
  };

  const addAudit = (action, targetType, targetId, details = {}) => {
    const audit = readAdminJson("audit", []);
    audit.unshift({
      id: `local-${Date.now()}`,
      action,
      targetType,
      targetId,
      details,
      createdAt: Date.now()
    });
    writeAdminJson("audit", audit.slice(0, 100));
  };

  const renderAudit = () => {
    const audit = readAdminJson("audit", []);
    const containers = [
      document.querySelector("#admin-recent-audit"),
      document.querySelector("#admin-audit-list")
    ];
    containers.forEach((container) => {
      if (!container) return;
      container.replaceChildren();
      if (!audit.length) {
        const empty = document.createElement("p");
        empty.className = "admin-empty";
        empty.textContent = "Henüz yönetici işlemi kaydedilmedi.";
        container.append(empty);
        return;
      }
      const table = document.createElement("table");
      table.className = "admin-table";
      table.innerHTML = "<thead><tr><th>İşlem</th><th>Hedef</th><th>Zaman</th></tr></thead>";
      const body = document.createElement("tbody");
      audit.slice(0, container.id === "admin-recent-audit" ? 5 : 100).forEach((item) => {
        const row = document.createElement("tr");
        const action = document.createElement("td");
        action.textContent = item.action;
        const target = document.createElement("td");
        target.textContent = `${item.targetType}${item.targetId ? ` • ${item.targetId}` : ""}`;
        const time = document.createElement("td");
        time.textContent = new Date(item.createdAt).toLocaleString("tr-TR");
        row.append(action, target, time);
        body.append(row);
      });
      table.append(body);
      container.append(table);
    });
  };

  const sampleContent = [
    { id: "gokyuzu-mirasi", title: "Gökyüzü Mirası", type: "Anime", status: "Yayında" },
    { id: "mor-sehir", title: "Mor Şehir", type: "Manga", status: "Yayında" },
    { id: "gece-akademisi", title: "Gece Akademisi", type: "Anime", status: "Taslak" }
  ];

  const renderContent = () => {
    const query = document.querySelector("#admin-content-search").value.trim().toLocaleLowerCase("tr");
    const custom = readAdminJson("content", sampleContent);
    const filtered = custom.filter((item) =>
      !query || `${item.title} ${item.type} ${item.status}`.toLocaleLowerCase("tr").includes(query)
    );
    const container = document.querySelector("#admin-content-list");
    container.replaceChildren();
    if (!filtered.length) {
      const empty = document.createElement("p");
      empty.className = "admin-empty";
      empty.textContent = "İçerik bulunamadı.";
      container.append(empty);
      return;
    }
    const table = document.createElement("table");
    table.className = "admin-table";
    table.innerHTML = "<thead><tr><th>İçerik</th><th>Tür</th><th>Durum</th><th>İşlem</th></tr></thead>";
    const body = document.createElement("tbody");
    filtered.forEach((item) => {
      const row = document.createElement("tr");
      const title = document.createElement("td");
      title.textContent = item.title;
      const type = document.createElement("td");
      type.textContent = item.type;
      const itemStatus = document.createElement("td");
      itemStatus.textContent = item.status;
      const action = document.createElement("td");
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "admin-inline-action";
      toggle.textContent = item.status === "Yayında" ? "Taslak yap" : "Yayınla";
      toggle.addEventListener("click", () => {
        item.status = item.status === "Yayında" ? "Taslak" : "Yayında";
        writeAdminJson("content", custom);
        addAudit(`${item.status === "Yayında" ? "İçerik yayınlandı" : "İçerik taslağa alındı"}`, item.type, item.id);
        renderContent();
        renderAudit();
        setAdminStatus(`${item.title} durumu güncellendi.`, "success");
      });
      action.append(toggle);
      row.append(title, type, itemStatus, action);
      body.append(row);
    });
    table.append(body);
    container.append(table);
  };

  const renderTaxonomy = () => {
    const taxonomy = readAdminJson("taxonomy", {
      categories: ["Macera", "Fantastik", "Spor", "Dram"],
      genres: ["Macera", "Fantastik", "Spor", "Bilim Kurgu", "Aksiyon", "Dram", "Romantik", "Gizem"]
    });
    const container = document.querySelector("#admin-taxonomy-list");
    container.replaceChildren();
    ["categories", "genres"].forEach((group) => {
      const block = document.createElement("section");
      block.className = "taxonomy-block";
      const heading = document.createElement("h3");
      heading.textContent = group === "categories" ? "Kategoriler" : "Türler";
      const list = document.createElement("div");
      taxonomy[group].forEach((name) => {
        const chip = document.createElement("span");
        chip.className = "taxonomy-chip";
        chip.textContent = name;
        list.append(chip);
      });
      block.append(heading, list);
      container.append(block);
    });
  };

  const renderUsers = () => {
    const query = document.querySelector("#admin-user-search").value.trim().toLocaleLowerCase("tr");
    const users = readAdminJson("users", []);
    const filtered = users.filter((user) =>
      !query || `${user.name} ${user.email}`.toLocaleLowerCase("tr").includes(query)
    );
    const container = document.querySelector("#admin-user-list");
    container.replaceChildren();
    const table = document.createElement("table");
    table.className = "admin-table";
    table.innerHTML = "<thead><tr><th>Kullanıcı</th><th>Durum</th><th>İşlem</th></tr></thead>";
    const body = document.createElement("tbody");
    if (!filtered.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 3;
      cell.textContent = "Kullanıcı listesi gerçek Supabase rol/veri tablosuyla bağlanmalıdır.";
      row.append(cell);
      body.append(row);
    }
    filtered.forEach((user) => {
      const row = document.createElement("tr");
      const identity = document.createElement("td");
      identity.textContent = user.name;
      const email = document.createElement("small");
      email.textContent = user.email;
      identity.append(document.createElement("br"), email);
      const userStatus = document.createElement("td");
      userStatus.textContent = user.status;
      const action = document.createElement("td");
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "admin-inline-action";
      toggle.textContent = user.status === "Aktif" ? "Askıya al" : "Aktifleştir";
      toggle.addEventListener("click", () => {
        user.status = user.status === "Aktif" ? "Askıda" : "Aktif";
        writeAdminJson("users", users);
        addAudit("Kullanıcı durumu değiştirildi", "Kullanıcı", user.id);
        renderUsers();
        renderAudit();
        setAdminStatus(`${user.name} durumu güncellendi.`, "success");
      });
      action.append(toggle);
      row.append(identity, userStatus, action);
      body.append(row);
    });
    table.append(body);
    container.append(table);
  };

  const renderModeration = () => {
    const container = document.querySelector("#admin-moderation-list");
    const reports = readAdminJson("moderation", []);
    container.replaceChildren();
    if (!reports.length) {
      const empty = document.createElement("p");
      empty.className = "admin-empty";
      empty.textContent = "Bekleyen yorum bildirimi yok.";
      container.append(empty);
      return;
    }
    reports.forEach((report) => {
      const item = document.createElement("article");
      item.className = "moderation-item";
      const text = document.createElement("p");
      text.textContent = `${report.authorName}: ${report.text}`;
      const hide = document.createElement("button");
      hide.type = "button";
      hide.textContent = "Gizle";
      hide.addEventListener("click", () => {
        const hidden = readGlobalJson("community-hidden-comments", {});
        hidden[report.commentId] = { hiddenAt: Date.now(), reason: "admin_moderation" };
        writeGlobalJson("community-hidden-comments", hidden);
        const remaining = reports.filter((entry) => entry.commentId !== report.commentId);
        writeAdminJson("moderation", remaining);
        addAudit("Yorum gizlendi", "Yorum", report.commentId);
        renderModeration();
        renderAudit();
        setAdminStatus("Yorum gizlendi.", "success");
      });
      item.append(text, hide);
      container.append(item);
    });
  };

  document.querySelectorAll("[data-admin-view]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-admin-view]").forEach((item) =>
        item.removeAttribute("aria-current")
      );
      button.setAttribute("aria-current", "page");
      const view = button.dataset.adminView;
      document.querySelectorAll("[data-admin-panel]").forEach((panel) => {
        panel.hidden = panel.dataset.adminPanel !== view;
      });
      document.querySelector("#admin-view-title").textContent =
        button.textContent.trim();
    });
  });

  document.querySelector("#admin-content-search").addEventListener("input", renderContent);
  document.querySelector("#admin-user-search").addEventListener("input", renderUsers);
  document.querySelector("#admin-add-content").addEventListener("click", () => {
    setAdminStatus("İçerik ekleme işlemi Supabase içerik tablosu ve yetkilendirme politikasıyla bağlanmalıdır.", "info");
  });

  document.querySelector("#admin-category-form").onsubmit = (event) => {
    event.preventDefault();
    const input = document.querySelector("#admin-category-name");
    const name = input.value.trim();
    if (!name) return;
    const taxonomy = readAdminJson("taxonomy", {
      categories: ["Macera", "Fantastik", "Spor", "Dram"],
      genres: ["Macera", "Fantastik", "Spor", "Bilim Kurgu", "Aksiyon", "Dram", "Romantik", "Gizem"]
    });
    if (!taxonomy.categories.includes(name)) taxonomy.categories.push(name);
    writeAdminJson("taxonomy", taxonomy);
    addAudit("Kategori ekledi", "Kategori", name);
    input.value = "";
    renderTaxonomy();
    renderAudit();
    setAdminStatus(`${name} kategorisi eklendi.`, "success");
  };

  document.querySelector("#admin-genre-form").onsubmit = (event) => {
    event.preventDefault();
    const input = document.querySelector("#admin-genre-name");
    const name = input.value.trim();
    if (!name) return;
    const taxonomy = readAdminJson("taxonomy", {
      categories: ["Macera", "Fantastik", "Spor", "Dram"],
      genres: ["Macera", "Fantastik", "Spor", "Bilim Kurgu", "Aksiyon", "Dram", "Romantik", "Gizem"]
    });
    if (!taxonomy.genres.includes(name)) taxonomy.genres.push(name);
    writeAdminJson("taxonomy", taxonomy);
    addAudit("Tür ekledi", "Tür", name);
    input.value = "";
    renderTaxonomy();
    renderAudit();
    setAdminStatus(`${name} türü eklendi.`, "success");
  };

  document.querySelector("#admin-logout").addEventListener("click", async () => {
    if (supabase) await supabase.auth.signOut();
    window.location.assign("auth.html");
  });

  const animoraVideoCatalog = [
    { slug: "gokyuzu-mirasi", title: "Gökyüzü Mirası" },
    { slug: "gece-akademisi", title: "Gece Akademisi" },
    { slug: "son-spor", title: "Son Spor" },
    { slug: "zamanin-yankisi", title: "Zamanın Yankısı" },
    { slug: "demir-yollar", title: "Demir Yollar" },
    { slug: "bir-yaz-anisi", title: "Bir Yaz Anısı" },
    { slug: "ay-sirri", title: "Ay Sırrı" },
    { slug: "mavi-kompas", title: "Mavi Kompas" },
    { slug: "lastik-sampiyonu", title: "Lastik Şampiyonu" },
    { slug: "nexus-0", title: "Nexus 0" },
    { slug: "sisli-kale", title: "Sisli Kale" },
    { slug: "mor-bahar", title: "Mor Bahar" }
  ];

  const videoForm = document.querySelector("#admin-video-form");
  const videoAnimeSelect = document.querySelector("#admin-video-anime");
  const videoEpisodeInput = document.querySelector("#admin-video-episode");
  const videoFileInput = document.querySelector("#admin-video-file");
  const videoSubmit = document.querySelector("#admin-video-submit");
  const videoProgress = document.querySelector("#admin-video-progress");
  const videoList = document.querySelector("#admin-video-list");

  const urlVideoForm = document.querySelector("#admin-url-video-form");
  const urlVideoAnimeSelect = document.querySelector("#admin-url-video-anime");
  const urlVideoEpisodeInput = document.querySelector("#admin-url-video-episode");
  const urlVideoInput = document.querySelector("#admin-url-video-input");
  const urlVideoLabelInput = document.querySelector("#admin-url-video-label");
  const urlVideoStatus = document.querySelector("#admin-url-video-status");
  const urlVideoList = document.querySelector("#admin-url-video-list");
  const customVideosStorageKey = "animora-custom-videos";

  const readCustomVideos = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(customVideosStorageKey));
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  };

  const renderUrlVideos = () => {
    if (!urlVideoList) return;
    urlVideoList.replaceChildren();
    const map = readCustomVideos();
    const entries = Object.entries(map);
    if (!entries.length) {
      const empty = document.createElement("p");
      empty.className = "admin-empty";
      empty.textContent = "Henüz özel YouTube veya MP4 linki eklenmedi.";
      urlVideoList.append(empty);
      return;
    }
    const table = document.createElement("table");
    const thead = document.createElement("thead");
    thead.innerHTML = "<tr><th>Anime</th><th>Bölüm</th><th>Bağlantı</th><th>İşlem</th></tr>";
    const tbody = document.createElement("tbody");
    entries.forEach(([key, entry]) => {
      const [slug, episode] = key.split(":");
      const tr = document.createElement("tr");
      const animeMeta = animoraVideoCatalog.find((a) => a.slug === slug);
      const tdAnime = document.createElement("td");
      tdAnime.textContent = animeMeta ? animeMeta.title : slug;
      const tdEp = document.createElement("td");
      tdEp.textContent = `Bölüm ${episode}`;
      const tdUrl = document.createElement("td");
      const link = document.createElement("a");
      link.href = `watch.html?anime=${encodeURIComponent(slug)}&episode=${encodeURIComponent(episode)}`;
      link.textContent = entry.label || entry.url;
      tdUrl.append(link);
      const tdAct = document.createElement("td");
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "text-button";
      delBtn.textContent = "Sil";
      delBtn.addEventListener("click", () => {
        const current = readCustomVideos();
        delete current[key];
        localStorage.setItem(customVideosStorageKey, JSON.stringify(current));
        renderUrlVideos();
      });
      tdAct.append(delBtn);
      tr.append(tdAnime, tdEp, tdUrl, tdAct);
      tbody.append(tr);
    });
    table.append(thead, tbody);
    urlVideoList.append(table);
  };

  const populateVideoSelect = () => {
    [videoAnimeSelect, urlVideoAnimeSelect].forEach((selectEl) => {
      if (!selectEl || selectEl.options.length) return;
      animoraVideoCatalog.forEach((anime) => {
        const option = document.createElement("option");
        option.value = anime.slug;
        option.textContent = anime.title;
        selectEl.append(option);
      });
    });
    renderUrlVideos();
  };

  if (urlVideoForm) {
    urlVideoForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const slug = urlVideoAnimeSelect?.value;
      const episode = Math.max(1, Number.parseInt(urlVideoEpisodeInput?.value || "1", 10) || 1);
      const url = (urlVideoInput?.value || "").trim();
      const label = (urlVideoLabelInput?.value || "").trim();
      if (!slug || !url) {
        if (urlVideoStatus) {
          urlVideoStatus.textContent = "Lütfen anime ve geçerli bir YouTube / MP4 linki gir.";
          urlVideoStatus.hidden = false;
        }
        return;
      }
      const current = readCustomVideos();
      current[`${slug}:${episode}`] = { url, label, updatedAt: new Date().toISOString() };
      localStorage.setItem(customVideosStorageKey, JSON.stringify(current));
      if (urlVideoInput) urlVideoInput.value = "";
      if (urlVideoLabelInput) urlVideoLabelInput.value = "";
      if (urlVideoStatus) {
        urlVideoStatus.textContent = `${slug} — Bölüm ${episode} bağlantısı kaydedildi.`;
        urlVideoStatus.hidden = false;
      }
      renderUrlVideos();
    });
  }

  const setVideoProgress = (message, tone = "info") => {
    if (!videoProgress) return;
    videoProgress.textContent = message;
    videoProgress.dataset.tone = tone;
    videoProgress.hidden = !message;
  };

  const renderVideos = async () => {
    if (!videoList) return;
    videoList.replaceChildren();
    if (!supabase) return;
    const { data, error } = await supabase
      .from("anime_videos")
      .select("anime_slug, episode, video_url, title, updated_at")
      .order("updated_at", { ascending: false });
    if (error) {
      const warn = document.createElement("p");
      warn.className = "admin-empty";
      warn.textContent = "Yüklü videolar okunamadı.";
      videoList.append(warn);
      return;
    }
    if (!data || !data.length) {
      const empty = document.createElement("p");
      empty.className = "admin-empty";
      empty.textContent = "Henüz video yüklenmedi.";
      videoList.append(empty);
      return;
    }
    const table = document.createElement("table");
    table.className = "admin-table";
    table.innerHTML = "<thead><tr><th>Anime</th><th>Bölüm</th><th>Video</th><th>İşlem</th></tr></thead>";
    const body = document.createElement("tbody");
    data.forEach((item) => {
      const row = document.createElement("tr");
      const name = document.createElement("td");
      const known = animoraVideoCatalog.find((a) => a.slug === item.anime_slug);
      name.textContent = known ? known.title : item.anime_slug;
      const ep = document.createElement("td");
      ep.textContent = String(item.episode);
      const link = document.createElement("td");
      const anchor = document.createElement("a");
      anchor.href = `watch.html?anime=${encodeURIComponent(item.anime_slug)}&episode=${item.episode}`;
      anchor.textContent = "İzle";
      anchor.target = "_blank";
      anchor.rel = "noopener";
      link.append(anchor);
      const action = document.createElement("td");
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "admin-inline-action";
      remove.textContent = "Sil";
      remove.addEventListener("click", async () => {
        remove.disabled = true;
        const { error: delError } = await supabase
          .from("anime_videos")
          .delete()
          .eq("anime_slug", item.anime_slug)
          .eq("episode", item.episode);
        if (delError) {
          setAdminStatus("Video bağlantısı silinemedi.", "error");
          remove.disabled = false;
          return;
        }
        addAudit("Video bağlantısı silindi", "Video", `${item.anime_slug}#${item.episode}`);
        renderAudit();
        renderVideos();
        setAdminStatus("Video bağlantısı silindi.", "success");
      });
      action.append(remove);
      row.append(name, ep, link, action);
      body.append(row);
    });
    table.append(body);
    videoList.append(table);
  };

  if (videoForm) {
    videoForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!supabase) {
        setAdminStatus("Supabase bağlantısı yok.", "error");
        return;
      }
      const slug = videoAnimeSelect.value;
      const episode = Math.max(1, Number.parseInt(videoEpisodeInput.value, 10) || 1);
      const file = videoFileInput.files && videoFileInput.files[0];
      if (!slug || !file) {
        setAdminStatus("Anime ve video dosyası seçilmeli.", "error");
        return;
      }
      if (file.size > 52428800) {
        setAdminStatus("Dosya 50 MB sınırını aşıyor.", "error");
        return;
      }
      videoSubmit.disabled = true;
      setVideoProgress("Yükleniyor…");
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${slug}/ep-${episode}-${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage
        .from("episodes")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) {
        setVideoProgress("");
        setAdminStatus(`Yükleme başarısız: ${uploadError.message}`, "error");
        videoSubmit.disabled = false;
        return;
      }
      const { data: publicData } = supabase.storage.from("episodes").getPublicUrl(path);
      const videoUrl = publicData?.publicUrl;
      const known = animoraVideoCatalog.find((a) => a.slug === slug);
      const { data: sessionData } = await supabase.auth.getSession();
      const { error: upsertError } = await supabase
        .from("anime_videos")
        .upsert({
          anime_slug: slug,
          episode,
          video_url: videoUrl,
          title: known ? known.title : slug,
          updated_by: sessionData?.session?.user?.id || null,
          updated_at: new Date().toISOString()
        }, { onConflict: "anime_slug,episode" });
      if (upsertError) {
        setVideoProgress("");
        setAdminStatus(`Video kaydedilemedi: ${upsertError.message}`, "error");
        videoSubmit.disabled = false;
        return;
      }
      setVideoProgress("");
      videoFileInput.value = "";
      addAudit("Video yüklendi", "Video", `${slug}#${episode}`);
      renderAudit();
      renderVideos();
      setAdminStatus("Video yüklendi ve bölüme bağlandı.", "success");
      videoSubmit.disabled = false;
    });
  }

  const initializeAdmin = async () => {
    if (!supabase) {
      loading.hidden = true;
      denied.hidden = false;
      return;
    }
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error || !session?.user) {
      loading.hidden = true;
      denied.hidden = false;
      return;
    }
    const { data: isAdmin, error: roleError } = await supabase.rpc("is_animora_admin");
    if (roleError || isAdmin !== true) {
      loading.hidden = true;
      denied.hidden = false;
      return;
    }
    loading.hidden = true;
    adminShell.hidden = false;
    populateVideoSelect();
    renderContent();
    renderTaxonomy();
    renderUsers();
    renderModeration();
    renderAudit();
    renderVideos();
  };

  initializeAdmin();
}

const profileShell = document.querySelector("#profile-shell");

if (profileShell) {
  const supabase = window.animoraSupabase;
  const loading = document.querySelector("#profile-loading");
  const empty = document.querySelector("#profile-empty");
  const form = document.querySelector("#profile-form");
  const status = document.querySelector("#profile-status");
  const avatar = document.querySelector("#profile-avatar");
  const nameHeading = document.querySelector("#profile-name");
  const emailText = document.querySelector("#profile-email");

  const setProfileStatus = (message, tone = "info") => {
    status.textContent = message;
    status.dataset.tone = tone;
    status.hidden = false;
  };

  const readJsonArray = (key) => {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  };

  const readJsonObject = (key) => {
    try {
      return JSON.parse(localStorage.getItem(key) || "{}") || {};
    } catch {
      return {};
    }
  };

  const renderProfileStats = () => {
    const getSessionKeyCount = async (baseKey) => {
      const library = await readUserLibrary(baseKey);
      return library ? Object.keys(library).length : 0;
    };
    document.querySelector("#profile-watch-count").textContent =
      String(readJsonArray("animora-watch-history").length);
    document.querySelector("#profile-manga-count").textContent =
      String(Object.keys(readJsonObject("animora-manga-progress")).length);
    Promise.all([getSessionKeyCount("anime-library"), getSessionKeyCount("manga-library")])
      .then(([animeCount, mangaCount]) => {
        document.querySelector("#profile-library-count").textContent =
          String(animeCount + mangaCount);
      });
  };

  const validAvatarUrl = (value) => {
    if (!value) {
      return true;
    }
    try {
      const url = new URL(value);
      return url.protocol === "https:";
    } catch {
      return false;
    }
  };

  const renderAvatar = (name, avatarUrl) => {
    avatar.textContent = "";
    avatar.style.backgroundImage = "";
    avatar.style.backgroundSize = "cover";
    avatar.style.backgroundPosition = "center";
    if (validAvatarUrl(avatarUrl) && avatarUrl) {
      avatar.style.backgroundImage = `url("${avatarUrl.replace(/"/g, "%22")}")`;
      avatar.setAttribute("aria-label", `${name} profil görseli`);
    } else {
      avatar.textContent = name.trim().charAt(0).toLocaleUpperCase("tr") || "A";
      avatar.setAttribute("aria-label", `${name} profil avatarı`);
    }
  };

  const renderProfileModeration = async (user) => {
    const list = document.querySelector("#profile-moderation-list");
    if (!list) return;
    const reports = readUserJson(user.id, "community-reports", {});
    const entries = Object.values(reports);
    list.replaceChildren();
    if (!entries.length) {
      const empty = document.createElement("p");
      empty.className = "auth-hint";
      empty.textContent = "Raporlanmış topluluk yorumu bulunmuyor.";
      list.append(empty);
      return;
    }
    entries.forEach((report) => {
      const item = document.createElement("article");
      item.className = "moderation-item";
      const author = document.createElement("strong");
      author.textContent = `${report.authorName} • ${report.count || 1} bildirim`;
      const text = document.createElement("p");
      text.className = "community-comment-text";
      text.textContent = report.text;
      const hide = document.createElement("button");
      hide.type = "button";
      hide.textContent = "Yorumu gizle";
      hide.addEventListener("click", () => {
        const hidden = readGlobalJson("community-hidden-comments", {});
        hidden[report.commentId] = { hiddenAt: Date.now(), reason: "community_report" };
        writeGlobalJson("community-hidden-comments", hidden);
        delete reports[report.commentId];
        writeUserJson(user.id, "community-reports", reports);
        renderProfileModeration(user);
      });
      item.append(author, text, hide);
      list.append(item);
    });
  };

  const initializeProfile = async () => {
    if (!supabase) {
      loading.hidden = true;
      empty.hidden = false;
      return;
    }
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error || !session?.user) {
      loading.hidden = true;
      empty.hidden = false;
      return;
    }

    const user = session.user;
    const metadata = user.user_metadata || {};
    const displayName = metadata.display_name || metadata.full_name || user.email?.split("@")[0] || "Animora Kullanıcısı";
    const bio = metadata.bio || "";
    const avatarUrl = metadata.avatar_url || "";

    loading.hidden = true;
    profileShell.hidden = false;
    nameHeading.textContent = displayName;
    emailText.textContent = user.email || "";
    document.querySelector("#display-name").value = displayName;
    document.querySelector("#profile-bio").value = bio;
    document.querySelector("#avatar-url").value = avatarUrl;
    document.querySelector("#public-profile").checked = metadata.public_profile !== false;
    document.querySelector("#share-activity").checked = metadata.share_activity !== false;
    document.querySelector("#recommendations-enabled").checked = metadata.recommendations_enabled !== false;
    document.querySelector("#notifications-enabled").checked = metadata.notifications_enabled === true;
    const preferredGenres = Array.isArray(metadata.preferred_genres) ? metadata.preferred_genres : [];
    document.querySelectorAll("#preferred-genres option").forEach((option) => {
        option.selected = preferredGenres.includes(option.value);
    });
    renderAvatar(displayName, avatarUrl);
    renderProfileStats();
    renderProfileModeration(user);
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!supabase) {
      setProfileStatus("Profil istemcisi yüklenemedi.", "error");
      return;
    }
    const displayName = document.querySelector("#display-name").value.trim();
    const bio = document.querySelector("#profile-bio").value.trim();
    const avatarUrl = document.querySelector("#avatar-url").value.trim();
    if (displayName.length < 3 || displayName.length > 30) {
      document.querySelector("#display-name").setAttribute("aria-invalid", "true");
      document.querySelector("#display-name").focus();
      setProfileStatus("Görünen ad 3-30 karakter arasında olmalıdır.", "error");
      return;
    }
    if (bio.length > 280) {
      setProfileStatus("Biyografi en fazla 280 karakter olabilir.", "error");
      return;
    }
    if (!validAvatarUrl(avatarUrl)) {
      document.querySelector("#avatar-url").setAttribute("aria-invalid", "true");
      document.querySelector("#avatar-url").focus();
      setProfileStatus("Avatar için geçerli bir HTTPS URL'si girin veya alanı boş bırakın.", "error");
      return;
    }

    setProfileStatus("Profil kaydediliyor...");
    const { data, error } = await supabase.auth.updateUser({
      data: {
        display_name: displayName,
        full_name: displayName,
        bio,
        avatar_url: avatarUrl,
        public_profile: document.querySelector("#public-profile").checked,
        share_activity: document.querySelector("#share-activity").checked,
        recommendations_enabled: document.querySelector("#recommendations-enabled").checked,
        notifications_enabled: document.querySelector("#notifications-enabled").checked,
          language: window.AnimoraPreferences?.getLanguage() || "tr",
          theme: window.AnimoraPreferences?.getTheme() || "dark",
        preferred_genres: Array.from(document.querySelector("#preferred-genres").selectedOptions)
          .map((option) => option.value)
      }
    });
    if (error) {
      setProfileStatus("Profil güncellenemedi. Oturumunuzun geçerli olduğundan emin olun.", "error");
      return;
    }
    const updatedName = data.user?.user_metadata?.display_name || displayName;
    nameHeading.textContent = updatedName;
    renderAvatar(updatedName, avatarUrl);
    setProfileStatus("Profil bilgileriniz başarıyla kaydedildi.", "success");
  });

  document.querySelector("#profile-logout").addEventListener("click", async () => {
    setProfileStatus("Çıkış yapılıyor...");
    await supabase.auth.signOut();
    window.location.assign("auth.html");
  });

  initializeProfile();
}

if (authPanel) {
  const tabs = Array.from(authPanel.querySelectorAll("[data-auth-tab]"));
  const forms = Array.from(authPanel.querySelectorAll(".auth-form"));
  const status = document.querySelector("#auth-status");
  const supabaseUrl = "https://izopgaglukrsfhlgtfcs.supabase.co";
  const supabaseKey = "sb_publishable_Q79uMf-HuAZ5leU858G73A_cTG7e0MH";
  const supabase = window.animoraSupabase
    || window.supabase?.createClient(supabaseUrl, supabaseKey);

  const setStatus = (message, tone = "info") => {
    status.textContent = message;
    status.dataset.tone = tone;
    status.hidden = false;
  };

  const clearStatus = () => {
    status.hidden = true;
    status.textContent = "";
  };

  const setActiveTab = (name) => {
    tabs.forEach((tab) => {
      const isActive = tab.dataset.authTab === name;
      tab.setAttribute("aria-selected", String(isActive));
      tab.tabIndex = isActive ? 0 : -1;
    });
    forms.forEach((form) => {
      form.hidden = form.id !== `${name}-form`;
    });
    clearStatus();
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => setActiveTab(tab.dataset.authTab));
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) {
        return;
      }
      event.preventDefault();
      const currentIndex = tabs.indexOf(tab);
      const direction = event.key === "ArrowRight" ? 1 : -1;
      const next = tabs[(currentIndex + direction + tabs.length) % tabs.length];
      next.focus();
      setActiveTab(next.dataset.authTab);
    });
  });

  const validEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const validateFields = (form) => {
    let firstInvalid = null;
    form.querySelectorAll("input").forEach((input) => {
      if (input.closest("[hidden]")) {
        return;
      }
      let valid = input.checkValidity();
      if (input.type === "email") {
        valid = validEmail(input.value.trim());
      }
      input.setAttribute("aria-invalid", String(!valid));
      if (!valid && !firstInvalid) {
        firstInvalid = input;
      }
    });
    if (firstInvalid) {
      firstInvalid.focus();
      setStatus("Lütfen zorunlu alanları ve biçimleri kontrol edin.", "error");
      return false;
    }
    return true;
  };

  const authThrottle = (action, maxAttempts, windowMs) => {
    const key = `animora-auth-throttle:${action}`;
    const now = Date.now();
    let state = { count: 0, resetAt: now + windowMs };
    try {
      const stored = JSON.parse(localStorage.getItem(key) || "null");
      if (stored && typeof stored.resetAt === "number" && typeof stored.count === "number") {
        state = stored.resetAt > now ? stored : state;
      }
    } catch {
      state = { count: 0, resetAt: now + windowMs };
    }
    if (state.count >= maxAttempts) {
      const minutes = Math.max(1, Math.ceil((state.resetAt - now) / 60000));
      setStatus(`Çok fazla deneme yapıldı. ${minutes} dakika sonra tekrar deneyin.`, "error");
      return false;
    }
    state.count += 1;
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  };

  const clearAuthThrottle = (action) => {
    localStorage.removeItem(`animora-auth-throttle:${action}`);
  };

  if (!supabase) {
    setStatus("Kimlik doğrulama istemcisi yüklenemedi.", "error");
  }

  const redirectUrl = window.location.protocol.startsWith("http")
    ? `${window.location.origin}${window.location.pathname}`
    : null;

  const updateAuthNavigation = async () => {
    if (!supabase) {
      return;
    }
    const { data } = await supabase.auth.getSession();
    const authLinks = document.querySelectorAll('.site-nav a[href="auth.html"]');
    authLinks.forEach((link) => {
      if (data.session) {
        link.href = "profile.html";
        link.textContent = "Profil";
      } else {
        link.href = "auth.html";
        link.textContent = "Giriş Yap";
      }
    });
  };

  updateAuthNavigation();

  document.querySelector("#login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!supabase || !validateFields(event.currentTarget)) {
      return;
    }
    if (!authThrottle("login", 5, 15 * 60 * 1000)) {
      return;
    }
    setStatus("Giriş doğrulanıyor...");
    const { error } = await supabase.auth.signInWithPassword({
      email: document.querySelector("#login-email").value.trim(),
      password: document.querySelector("#login-password").value
    });
    if (error) {
      setStatus("E-posta veya şifre hatalı. Hesabın doğrulanması gerekiyorsa e-posta kutunu kontrol edin.", "error");
      return;
    }
    clearAuthThrottle("login");
    setStatus("Giriş başarılı. Ana sayfaya yönlendiriliyorsunuz.", "success");
    window.setTimeout(() => {
      window.location.assign("index.html");
    }, 600);
  });

  document.querySelector("#register-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!supabase) {
      setStatus("Kimlik doğrulama istemcisi yüklenemedi. Sayfayı yenileyip tekrar deneyin.", "error");
      return;
    }
    if (!validateFields(event.currentTarget)) {
      const passwordField = document.querySelector("#register-password");
      if (passwordField.validity.tooShort) {
        setStatus("Şifre en az 12 karakter olmalıdır.", "error");
      }
      return;
    }
    if (!authThrottle("register", 3, 60 * 60 * 1000)) {
      return;
    }
    const password = document.querySelector("#register-password").value;
    const strongPassword = password.length >= 12
      && /[a-z]/.test(password)
      && /[A-Z]/.test(password)
      && /\d/.test(password)
      && /[^A-Za-z0-9]/.test(password);
    if (!strongPassword) {
      document.querySelector("#register-password").setAttribute("aria-invalid", "true");
      document.querySelector("#register-password").focus();
      setStatus("Şifre büyük/küçük harf, rakam, sembol içermeli ve en az 12 karakter olmalıdır.", "error");
      return;
    }
    setStatus("Hesap oluşturuluyor...");
    const signUpOptions = {
      data: {
        display_name: document.querySelector("#register-name").value.trim()
      }
    };
    if (redirectUrl) {
      signUpOptions.emailRedirectTo = redirectUrl;
    }
    const { error } = await supabase.auth.signUp({
      email: document.querySelector("#register-email").value.trim(),
      password,
      options: signUpOptions
    });
    if (error) {
      if (error.status === 429) {
        setStatus("Supabase e-posta gönderim sınırına ulaşıldı. Yeni kayıt denemeden önce yaklaşık 1 saat bekleyin. Daha yüksek e-posta hacmi için özel SMTP yapılandırın.", "error");
        return;
      }
      setStatus("Kayıt tamamlanamadı. Bilgilerinizi kontrol edin veya daha sonra tekrar deneyin.", "error");
      return;
    }
    clearAuthThrottle("register");
    const redirectNotice = redirectUrl ? ` Doğrulama bağlantısı şu adrese dönecek: ${redirectUrl}` : "";
    setStatus(`Kayıt isteği gönderildi. Hesabı doğrulamak için e-posta kutunu kontrol edin.${redirectNotice}`, "success");
  });

  const resetPasswordField = document.querySelector("#reset-password-field");
  const resetEmailField = document.querySelector("#reset-email").closest(".auth-field");
  const resetSubmit = document.querySelector("#reset-submit");

  const showPasswordReset = () => {
    setActiveTab("reset");
    resetEmailField.hidden = true;
    document.querySelector("#reset-email").required = false;
    resetPasswordField.hidden = false;
    document.querySelector("#reset-password").required = true;
    resetSubmit.textContent = "Yeni şifreyi kaydet";
  };

  document.querySelector("#reset-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!supabase || !validateFields(event.currentTarget)) {
      return;
    }
    if (!resetPasswordField.hidden) {
      const password = document.querySelector("#reset-password").value;
      const strongPassword = password.length >= 12
        && /[a-z]/.test(password)
        && /[A-Z]/.test(password)
        && /\d/.test(password)
        && /[^A-Za-z0-9]/.test(password);
      if (!strongPassword) {
        document.querySelector("#reset-password").setAttribute("aria-invalid", "true");
        setStatus("Yeni şifre büyük/küçük harf, rakam, sembol içermeli ve en az 12 karakter olmalıdır.", "error");
        return;
      }
      setStatus("Yeni şifre kaydediliyor...");
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setStatus("Şifre değiştirilemedi. Bağlantının geçerliliğini kontrol edin veya yeni bağlantı isteyin.", "error");
        return;
      }
      clearAuthThrottle("reset");
      setStatus("Şifreniz başarıyla değiştirildi.", "success");
      return;
    }
    if (!authThrottle("reset", 3, 60 * 60 * 1000)) {
      return;
    }
    setStatus("Sıfırlama bağlantısı gönderiliyor...");
    const resetEmail = document.querySelector("#reset-email").value.trim();
    const resetOptions = redirectUrl ? { redirectTo: redirectUrl } : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, resetOptions);
    if (error) {
      setStatus("Sıfırlama bağlantısı gönderilemedi. E-posta adresini ve daha sonra tekrar denemenizi kontrol edin.", "error");
      return;
    }
    clearAuthThrottle("reset");
    setStatus("Sıfırlama bağlantısı e-posta adresinize gönderildi.", "success");
  });

  if (supabase) {
    supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        showPasswordReset();
      }
    });
  }
}
