(() => {
  const mangaList = Array.isArray(window.ANIMORA_MANGA_LIST) ? window.ANIMORA_MANGA_LIST : [];
  if (!mangaList.length) return;

  const lib = window.AnimoraLibrary;

  const createMangaCard = (manga) => {
    const card = document.createElement("article");
    card.className = "real-anime-card";

    const posterLink = document.createElement("a");
    posterLink.className = "real-anime-poster-wrap";
    posterLink.href = `manga-reader.html?manga=${encodeURIComponent(manga.slug)}&chapter=1`;
    posterLink.setAttribute("aria-label", `${manga.title} oku`);

    const img = document.createElement("img");
    img.src = manga.poster;
    img.alt = `${manga.title} kapak görseli`;
    img.loading = "lazy";

    const badge = document.createElement("span");
    badge.className = "real-anime-badge";
    badge.textContent = manga.category;

    const rating = document.createElement("span");
    rating.className = "real-anime-rating";
    rating.textContent = `★ ${manga.rating}`;

    posterLink.append(img, badge, rating);

    const body = document.createElement("div");
    body.className = "real-anime-body";

    const meta = document.createElement("p");
    meta.className = "real-anime-meta";
    meta.textContent = `${manga.author} • ${manga.chapters} Bölüm`;

    const title = document.createElement("h3");
    title.className = "real-anime-title";
    title.textContent = manga.title;

    const actions = document.createElement("div");
    actions.className = "real-anime-actions";

    const readBtn = document.createElement("a");
    readBtn.className = "button button-primary";
    readBtn.href = `manga-reader.html?manga=${encodeURIComponent(manga.slug)}&chapter=1`;
    readBtn.textContent = "Oku";

    const listBtn = document.createElement("button");
    listBtn.type = "button";
    listBtn.className = "button button-secondary";
    const syncListBtn = () => {
      const saved = lib?.find("manga", manga.slug);
      listBtn.textContent = saved ? "Listede ✓" : "+ Listem";
      listBtn.setAttribute("aria-pressed", saved ? "true" : "false");
    };
    syncListBtn();
    listBtn.addEventListener("click", () => {
      lib?.toggle({
        type: "manga",
        slug: manga.slug,
        title: manga.title,
        genre: manga.genre,
        poster: manga.poster,
        rating: manga.rating,
        status: "okunuyor"
      });
      syncListBtn();
    });

    actions.append(readBtn, listBtn);
    body.append(meta, title, actions);
    card.append(posterLink, body);
    return card;
  };

  // 1) Manga kataloğu
  const catalogGrid = document.querySelector("#manga-real-grid");
  if (catalogGrid) {
    const searchInput = document.querySelector("#manga-search");
    const genreSelect = document.querySelector("#manga-genre-filter");
    const categorySelect = document.querySelector("#manga-category-filter");
    const statusSelect = document.querySelector("#manga-status-filter");
    const sortSelect = document.querySelector("#manga-sort");
    const countLabel = document.querySelector("#manga-result-count");
    const emptyBox = document.querySelector("#manga-catalog-empty");
    const clearBtn = document.querySelector("#clear-manga-filters");

    const renderCatalog = () => {
      const q = (searchInput?.value || "").trim().toLowerCase();
      const genre = genreSelect?.value || "all";
      const category = categorySelect?.value || "all";
      const status = statusSelect?.value || "all";
      const sort = sortSelect?.value || "popular";

      let items = mangaList.filter((m) => {
        const matchQ = !q || `${m.title} ${m.author} ${m.genre} ${m.category}`.toLowerCase().includes(q);
        const matchG = genre === "all" || m.genre === genre;
        const matchC = category === "all" || m.category === category;
        const matchS = status === "all" || m.status === status;
        return matchQ && matchG && matchC && matchS;
      });

      if (sort === "rating") items = [...items].sort((a, b) => Number(b.rating) - Number(a.rating));
      if (sort === "date") items = [...items].sort((a, b) => Number(b.year) - Number(a.year));
      if (sort === "title") items = [...items].sort((a, b) => a.title.localeCompare(b.title, "tr"));

      catalogGrid.replaceChildren(...items.map(createMangaCard));
      if (countLabel) countLabel.textContent = `${items.length} manga bulundu`;
      if (emptyBox) emptyBox.hidden = items.length > 0;
    };

    [searchInput, genreSelect, categorySelect, statusSelect, sortSelect].forEach((el) => {
      if (el) el.addEventListener("input", renderCatalog);
      if (el) el.addEventListener("change", renderCatalog);
    });
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        if (searchInput) searchInput.value = "";
        if (genreSelect) genreSelect.value = "all";
        if (categorySelect) categorySelect.value = "all";
        if (statusSelect) statusSelect.value = "all";
        if (sortSelect) sortSelect.value = "popular";
        renderCatalog();
      });
    }
    renderCatalog();
  }

  // 2) Manga okuyucu (MangaDex açık API + yerel fallback)
  const readerPage = document.querySelector(".manga-reader-page");
  if (readerPage) {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("manga") || "berserk";
    const chapterNum = Math.max(1, Number.parseInt(params.get("chapter") || "1", 10) || 1);
    const manga = mangaList.find((m) => m.slug === slug) || mangaList[0];

    const loading = document.querySelector("#manga-reader-loading");
    const content = document.querySelector("#manga-reader-content");
    const titleEl = document.querySelector("#manga-reader-title");
    const genreEl = document.querySelector("#manga-reader-genre");
    const locationEl = document.querySelector("#manga-reader-location");
    const detailLink = document.querySelector("#manga-reader-detail-link");
    const bcCurrent = document.querySelector("#manga-reader-breadcrumb-current");
    const pageImg = document.querySelector("#manga-page-image");
    const pageWrap = document.querySelector(".manga-page-wrap");
    const prevPageBtn = document.querySelector("#manga-page-previous");
    const nextPageBtn = document.querySelector("#manga-page-next");
    const prevChBtn = document.querySelector("#manga-chapter-previous");
    const nextChBtn = document.querySelector("#manga-chapter-next");
    const chapterList = document.querySelector("#manga-reader-chapter-list");
    const chapterCount = document.querySelector("#manga-reader-chapter-count");
    const sourceNote = document.querySelector("#manga-source-note");
    const modeToggleBtn = document.querySelector("#manga-mode-toggle");

    if (loading) loading.hidden = true;
    if (content) content.hidden = false;

    document.title = `${manga.title} — Bölüm ${chapterNum} | Animora`;
    if (detailLink) {
      detailLink.href = `manga-catalog.html`;
      detailLink.textContent = manga.title;
    }
    if (bcCurrent) bcCurrent.textContent = `Bölüm ${chapterNum}`;
    if (genreEl) genreEl.textContent = `${manga.category} • ${manga.genre} • ★ ${manga.rating}`;
    if (titleEl) titleEl.textContent = manga.title;
    if (chapterCount) chapterCount.textContent = `${Math.min(20, manga.chapters)} bölüm`;

    // Hızlı manga değiştirici / bölüm listesi
    if (chapterList) {
      chapterList.replaceChildren();
      const maxShown = Math.min(20, manga.chapters);
      for (let i = 1; i <= maxShown; i += 1) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "episode-button";
        btn.innerHTML = `<span>${String(i).padStart(2, "0")}</span><strong>Bölüm ${i}</strong>`;
        if (i === chapterNum) btn.setAttribute("aria-current", "true");
        btn.addEventListener("click", () => {
          window.location.assign(`manga-reader.html?manga=${encodeURIComponent(manga.slug)}&chapter=${i}`);
        });
        chapterList.append(btn);
      }
    }

    if (prevChBtn) {
      prevChBtn.disabled = chapterNum <= 1;
      prevChBtn.onclick = () => {
        if (chapterNum > 1) window.location.assign(`manga-reader.html?manga=${encodeURIComponent(manga.slug)}&chapter=${chapterNum - 1}`);
      };
    }
    if (nextChBtn) {
      nextChBtn.disabled = chapterNum >= manga.chapters;
      nextChBtn.onclick = () => {
        window.location.assign(`manga-reader.html?manga=${encodeURIComponent(manga.slug)}&chapter=${chapterNum + 1}`);
      };
    }

    let pages = [manga.poster, "assets/images/manga-page-placeholder.svg"];
    let pageIndex = 0;
    let isWebtoonMode = false;

    const renderPageView = () => {
      if (!pageWrap) return;
      if (isWebtoonMode) {
        pageWrap.innerHTML = "";
        pages.forEach((src, idx) => {
          const img = document.createElement("img");
          img.src = src;
          img.alt = `${manga.title} Bölüm ${chapterNum} Sayfa ${idx + 1}`;
          img.className = "manga-page-image manga-webtoon-page";
          img.loading = "lazy";
          pageWrap.append(img);
        });
        if (locationEl) locationEl.textContent = `Bölüm ${chapterNum} • Webtoon Modu (${pages.length} sayfa)`;
        if (prevPageBtn) prevPageBtn.disabled = true;
        if (nextPageBtn) nextPageBtn.disabled = true;
      } else {
        pageWrap.innerHTML = "";
        const img = document.createElement("img");
        img.id = "manga-page-image";
        img.className = "manga-page-image";
        img.src = pages[pageIndex] || manga.poster;
        img.alt = `${manga.title} Bölüm ${chapterNum} Sayfa ${pageIndex + 1}`;
        pageWrap.append(img);
        if (locationEl) locationEl.textContent = `Bölüm ${chapterNum} • Sayfa ${pageIndex + 1} / ${pages.length}`;
        if (prevPageBtn) prevPageBtn.disabled = pageIndex <= 0;
        if (nextPageBtn) nextPageBtn.disabled = pageIndex >= pages.length - 1;
      }
    };

    if (prevPageBtn) {
      prevPageBtn.onclick = () => {
        if (pageIndex > 0) {
          pageIndex -= 1;
          renderPageView();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      };
    }
    if (nextPageBtn) {
      nextPageBtn.onclick = () => {
        if (pageIndex < pages.length - 1) {
          pageIndex += 1;
          renderPageView();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      };
    }
    if (modeToggleBtn) {
      modeToggleBtn.onclick = () => {
        isWebtoonMode = !isWebtoonMode;
        modeToggleBtn.textContent = isWebtoonMode ? "Sayfa Modu" : "Webtoon Modu";
        renderPageView();
      };
    }

    // MangaDex API'den canlı bölüm sayfalarını çekmeyi dene
    const loadFromMangaDex = async () => {
      if (!manga.mangadexId) return;
      try {
        const feedUrl = `https://api.mangadex.org/manga/${manga.mangadexId}/feed?translatedLanguage[]=en&order[chapter]=asc&limit=100`;
        const feedRes = await fetch(feedUrl);
        if (!feedRes.ok) throw new Error("feed fail");
        const feed = await feedRes.json();
        const chapters = Array.isArray(feed.data) ? feed.data : [];
        const picked =
          chapters.find((c) => c.attributes?.chapter === String(chapterNum)) ||
          chapters[chapterNum - 1] ||
          chapters[0];
        if (!picked) throw new Error("no chapter");

        const serverRes = await fetch(`https://api.mangadex.org/at-home/server/${picked.id}`);
        if (!serverRes.ok) throw new Error("server fail");
        const server = await serverRes.json();
        const base = server.baseUrl;
        const hash = server.chapter?.hash;
        const files = server.chapter?.dataSaver || server.chapter?.data || [];
        if (base && hash && files.length) {
          const folder = server.chapter?.dataSaver ? "data-saver" : "data";
          pages = files.slice(0, 30).map((f) => `${base}/${folder}/${hash}/${f}`);
          pageIndex = 0;
          if (sourceNote) {
            sourceNote.textContent = `MangaDex açık API üzerinden gerçek ${manga.title} bölümü (${pages.length} sayfa) yüklendi.`;
          }
          renderPageView();
          return;
        }
      } catch {
        if (sourceNote) {
          sourceNote.textContent = `Canlı MangaDex akışı şu an engellendi; yerel ${manga.title} önizleme kapağı ve demo sayfası gösteriliyor.`;
        }
      }
      renderPageView();
    };

    if (pageImg) pageImg.src = manga.poster;
    renderPageView();
    loadFromMangaDex();
  }
})();
