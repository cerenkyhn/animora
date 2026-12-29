(() => {
  const animeList = Array.isArray(window.ANIMORA_ANIME_LIST) ? window.ANIMORA_ANIME_LIST : [];
  if (!animeList.length) return;

  const customVideosKey = "animora-custom-videos";
  const historyKey = "animora-watch-history";
  const t = (key, fallback) => window.AnimoraPreferences?.translate?.(key) || fallback;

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
      // ignore storage errors
    }
  };

  const extractYouTubeId = (value) => {
    if (!value || typeof value !== "string") return "";
    const trimmed = value.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : "";
  };

  const buildYouTubeEmbedUrl = (videoId) =>
    `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?rel=0&playsinline=1`;

  const createAnimeCard = (anime) => {
    const card = document.createElement("article");
    card.className = "real-anime-card";

    const posterLink = document.createElement("a");
    posterLink.className = "real-anime-poster-wrap";
    posterLink.href = `watch.html?anime=${encodeURIComponent(anime.slug)}&episode=1`;
    posterLink.setAttribute("aria-label", `${anime.title} izle`);

    const img = document.createElement("img");
    img.src = anime.poster;
    img.alt = `${anime.title} kapak görseli`;
    img.loading = "lazy";

    const badge = document.createElement("span");
    badge.className = "real-anime-badge";
    badge.textContent = anime.preferLocal ? `LOCAL • ${t(`genre.${anime.genre}`, anime.genre)}` : t(`genre.${anime.genre}`, anime.genre);

    const rating = document.createElement("span");
    rating.className = "real-anime-rating";
    rating.textContent = `★ ${anime.rating}`;

    posterLink.append(img, badge, rating);

    const body = document.createElement("div");
    body.className = "real-anime-body";

    const meta = document.createElement("p");
    meta.className = "real-anime-meta";
    meta.textContent = `${anime.year} • ${anime.episodeCount} ${t("card.episode", "Bölüm")} • ${t(`status.${anime.status}`, anime.status)}`;

    const title = document.createElement("h3");
    title.className = "real-anime-title";
    title.textContent = anime.title;

    const actions = document.createElement("div");
    actions.className = "real-anime-actions";

    const watchBtn = document.createElement("a");
    watchBtn.className = "button button-primary";
    watchBtn.href = `watch.html?anime=${encodeURIComponent(anime.slug)}&episode=1`;
    watchBtn.textContent = t("card.watch", "İzle");

    const listBtn = document.createElement("button");
    listBtn.type = "button";
    listBtn.className = "button button-secondary";
    const syncListBtn = () => {
      const saved = window.AnimoraLibrary?.find("anime", anime.slug);
      listBtn.textContent = saved ? t("card.inList", "Listede ✓") : t("card.addList", "+ Listem");
      listBtn.setAttribute("aria-pressed", saved ? "true" : "false");
    };
    syncListBtn();
    listBtn.addEventListener("click", () => {
      window.AnimoraLibrary?.toggle({
        type: "anime",
        slug: anime.slug,
        title: anime.title,
        genre: anime.genre,
        poster: anime.poster,
        rating: anime.rating,
        status: "izleniyor"
      });
      syncListBtn();
    });

    actions.append(watchBtn, listBtn);
    body.append(meta, title, actions);
    card.append(posterLink, body);
    return card;
  };

  // 1) Ana sayfa: Gerçek anime vitrini ve arama
  const homeGrid = document.querySelector("#real-popular-grid");
  if (homeGrid) {
    const searchInput = document.querySelector("#home-search-input");
    const genreSelect = document.querySelector("#home-genre-filter");
    const countLabel = document.querySelector("#home-result-count");
    const emptyBox = document.querySelector("#home-search-empty");
    const quickPills = document.querySelectorAll("[data-genre-pill]");

    const renderHome = () => {
      const q = (searchInput?.value || "").trim().toLowerCase();
      const genre = genreSelect?.value || "all";

      const filtered = animeList.filter((anime) => {
        const matchGenre = genre === "all" || anime.genre === genre;
        const haystack = `${anime.title} ${anime.genre} ${anime.studio} ${anime.description}`.toLowerCase();
        const matchQuery = !q || haystack.includes(q);
        return matchGenre && matchQuery;
      });

      homeGrid.replaceChildren(...filtered.map(createAnimeCard));
      if (countLabel) countLabel.textContent = `${filtered.length} anime gösteriliyor`;
      if (emptyBox) emptyBox.hidden = filtered.length > 0;
    };

    if (searchInput) searchInput.addEventListener("input", renderHome);
    if (genreSelect) genreSelect.addEventListener("change", () => {
      quickPills.forEach((pill) => {
        pill.classList.toggle("is-active", pill.dataset.genrePill === genreSelect.value);
      });
      renderHome();
    });
    quickPills.forEach((pill) => {
      pill.addEventListener("click", (event) => {
        event.preventDefault();
        const selectedGenre = pill.dataset.genrePill || "all";
        if (genreSelect) genreSelect.value = selectedGenre;
        quickPills.forEach((item) => item.classList.toggle("is-active", item === pill));
        renderHome();
      });
    });

    renderHome();
    window.addEventListener("animora:language", renderHome);
  }

  // 2) Katalog sayfası (catalog.html)
  const catalogGrid = document.querySelector("#catalog-real-grid");
  if (catalogGrid) {
    const searchInput = document.querySelector("#anime-search");
    const genreSelect = document.querySelector("#genre-filter");
    const statusSelect = document.querySelector("#status-filter");
    const sortSelect = document.querySelector("#anime-sort");
    const resultCount = document.querySelector("#result-count");
    const emptyBox = document.querySelector("#catalog-empty");
    const clearBtn = document.querySelector("#clear-filters");

    const renderCatalog = () => {
      const q = (searchInput?.value || "").trim().toLowerCase();
      const genre = genreSelect?.value || "all";
      const status = statusSelect?.value || "all";
      const sort = sortSelect?.value || "popular";

      let items = animeList.filter((anime) => {
        const matchQ = !q || `${anime.title} ${anime.genre} ${anime.studio}`.toLowerCase().includes(q);
        const matchGenre = genre === "all" || anime.genre === genre;
        const matchStatus = status === "all" || anime.status === status;
        return matchQ && matchGenre && matchStatus;
      });

      if (sort === "rating") items = [...items].sort((a, b) => Number(b.rating) - Number(a.rating));
      if (sort === "date") items = [...items].sort((a, b) => Number(b.year) - Number(a.year));
      if (sort === "title") items = [...items].sort((a, b) => a.title.localeCompare(b.title, "tr"));

      catalogGrid.replaceChildren(...items.map(createAnimeCard));
      if (resultCount) resultCount.textContent = `${items.length} anime bulundu`;
      if (emptyBox) emptyBox.hidden = items.length > 0;
    };

    [searchInput, genreSelect, statusSelect, sortSelect].forEach((el) => {
      if (el) el.addEventListener("input", renderCatalog);
      if (el) el.addEventListener("change", renderCatalog);
    });
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        if (searchInput) searchInput.value = "";
        if (genreSelect) genreSelect.value = "all";
        if (statusSelect) statusSelect.value = "all";
        if (sortSelect) sortSelect.value = "popular";
        renderCatalog();
      });
    }
    renderCatalog();
    window.addEventListener("animora:language", renderCatalog);
  }

  // 3) Anime detay sayfası (anime-detail.html)
  const detailPage = document.querySelector(".anime-detail-page");
  if (detailPage) {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("anime") || "attack-on-titan";
    const anime = animeList.find((a) => a.slug === slug) || animeList[0];

    const loading = document.querySelector("#anime-detail-loading");
    const article = document.querySelector("#anime-detail");
    if (loading) loading.hidden = true;
    if (article) article.hidden = false;

    document.title = `${anime.title} - Animora`;
    const bc = document.querySelector("#detail-breadcrumb-title");
    if (bc) bc.textContent = anime.title;

    const cover = document.querySelector("#detail-cover");
    if (cover) {
      cover.className = "real-detail-cover";
      cover.innerHTML = "";
      const img = document.createElement("img");
      img.src = anime.poster;
      img.alt = `${anime.title} kapak görseli`;
      cover.append(img);
    }

    const genreEl = document.querySelector("#detail-genre");
    if (genreEl) genreEl.textContent = `${anime.genre} • ${anime.year}`;
    const titleEl = document.querySelector("#detail-title");
    if (titleEl) titleEl.textContent = anime.title;
    const scoreEl = document.querySelector("#detail-score");
    if (scoreEl) scoreEl.textContent = `★ ${anime.rating} / 10`;
    const descEl = document.querySelector("#detail-description");
    if (descEl) descEl.textContent = anime.description;
    const watchLink = document.querySelector("#detail-watch");
    if (watchLink) watchLink.href = `watch.html?anime=${encodeURIComponent(anime.slug)}&episode=1`;

    const detailLibBtn = document.querySelector("#detail-library");
    const detailStatusSelect = document.querySelector("#detail-library-status");
    const syncDetailLib = () => {
      const saved = window.AnimoraLibrary?.find("anime", anime.slug);
      if (detailLibBtn) {
        detailLibBtn.textContent = saved ? "Kütüphanede ✓" : "Kütüphaneme ekle";
        detailLibBtn.setAttribute("aria-pressed", saved ? "true" : "false");
      }
      if (detailStatusSelect) {
        detailStatusSelect.value = saved ? saved.status : "none";
      }
    };
    syncDetailLib();
    if (detailLibBtn) {
      detailLibBtn.onclick = () => {
        window.AnimoraLibrary?.toggle({
          type: "anime",
          slug: anime.slug,
          title: anime.title,
          genre: anime.genre,
          poster: anime.poster,
          rating: anime.rating,
          status: detailStatusSelect?.value !== "none" ? detailStatusSelect.value : "izleniyor"
        });
        syncDetailLib();
      };
    }
    if (detailStatusSelect) {
      detailStatusSelect.onchange = () => {
        if (detailStatusSelect.value === "none") {
          window.AnimoraLibrary?.remove("anime", anime.slug);
        } else {
          window.AnimoraLibrary?.upsert({
            type: "anime",
            slug: anime.slug,
            title: anime.title,
            genre: anime.genre,
            poster: anime.poster,
            rating: anime.rating,
            status: detailStatusSelect.value
          });
        }
        syncDetailLib();
      };
    }

    const facts = document.querySelector("#detail-facts");
    if (facts) {
      facts.replaceChildren();
      [
        ["Stüdyo", anime.studio],
        ["Sezon", anime.season],
        ["Bölüm sayısı", `${anime.episodeCount} bölüm`],
        ["Durum", anime.status],
        ["Puan", `★ ${anime.rating}`]
      ].forEach(([dtText, ddText]) => {
        const dt = document.createElement("dt");
        dt.textContent = dtText;
        const dd = document.createElement("dd");
        dd.textContent = ddText;
        facts.append(dt, dd);
      });
    }

    const chars = document.querySelector("#detail-characters");
    if (chars) {
      chars.replaceChildren();
      (anime.characters || []).forEach((name) => {
        const card = document.createElement("article");
        card.className = "character-card";
        const strong = document.createElement("strong");
        strong.textContent = name;
        const span = document.createElement("span");
        span.textContent = anime.title;
        card.append(strong, span);
        chars.append(card);
      });
    }

    const related = document.querySelector("#detail-related");
    if (related) {
      related.className = "real-anime-grid";
      const others = animeList.filter((item) => item.slug !== anime.slug).slice(0, 4);
      related.replaceChildren(...others.map(createAnimeCard));
    }
  }

  // 4) İzleme sayfası (watch.html)
  const watchPage = document.querySelector(".watch-page");
  if (watchPage) {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("anime") || "attack-on-titan";
    const selected = animeList.find((item) => item.slug === slug) || animeList[0];
    const seasons = Array.isArray(selected.seasons) && selected.seasons.length
      ? selected.seasons
      : [{ number: 1, title: "Sezon 1", episodes: selected.episodeCount }];
    const requestedSeason = Math.max(1, Number.parseInt(params.get("season") || "1", 10) || 1);
    const activeSeason = seasons.find((s) => s.number === requestedSeason) || seasons[0];
    const seasonEpisodeCount = activeSeason.episodes;
    const selectedEpisode = Math.max(1, Number.parseInt(params.get("episode") || "1", 10) || 1);
    const episode = Math.min(selectedEpisode, seasonEpisodeCount);

    const loading = document.querySelector("#watch-loading");
    const content = document.querySelector("#watch-content");
    const empty = document.querySelector("#watch-empty");
    const player = document.querySelector("#watch-player");
    const youtubeFrame = document.querySelector("#watch-youtube");
    const source = document.querySelector("#watch-video-source");
    const playerError = document.querySelector("#watch-player-error");
    const modeYoutubeBtn = document.querySelector("#watch-mode-youtube");
    const modeLocalBtn = document.querySelector("#watch-mode-local");
    const sourceTitle = document.querySelector("#source-title");
    const sourceNote = document.querySelector("#watch-source-note");

    if (loading) loading.hidden = true;
    if (empty) empty.hidden = true;
    if (content) content.hidden = false;

    document.title = `${selected.title} — ${activeSeason.title} Bölüm ${episode} | Animora`;
    const detailLink = document.querySelector("#watch-detail-link");
    if (detailLink) {
      detailLink.href = `anime-detail.html?anime=${encodeURIComponent(selected.slug)}`;
      detailLink.textContent = selected.title;
    }
    const bcCurrent = document.querySelector("#watch-breadcrumb-current");
    if (bcCurrent) bcCurrent.textContent = `${activeSeason.title} • Bölüm ${episode}`;
    const genreEl = document.querySelector("#watch-anime-genre");
    if (genreEl) genreEl.textContent = `${selected.genre} • ${selected.year} • ★ ${selected.rating}`;
    const titleEl = document.querySelector("#watch-anime-title");
    if (titleEl) titleEl.textContent = selected.title;
    const epLabel = document.querySelector("#watch-episode-label");
    if (epLabel) epLabel.textContent = `${activeSeason.title} — Bölüm ${episode} / ${seasonEpisodeCount}`;
    const epCount = document.querySelector("#episode-count");
    if (epCount) epCount.textContent = `${seasonEpisodeCount} bölüm`;

    // Sezon seçici
    const seasonSelect = document.querySelector("#watch-season-select");
    if (seasonSelect) {
      seasonSelect.replaceChildren();
      seasons.forEach((s) => {
        const option = document.createElement("option");
        option.value = String(s.number);
        option.textContent = `${s.title} (${s.episodes} bölüm)`;
        if (s.number === activeSeason.number) option.selected = true;
        seasonSelect.append(option);
      });
      seasonSelect.onchange = () => {
        window.location.assign(
          `watch.html?anime=${encodeURIComponent(selected.slug)}&season=${encodeURIComponent(seasonSelect.value)}&episode=1`
        );
      };
    }

    // Video kaynağını belirle
    const customMap = readJson(customVideosKey, {});
    const customEntry =
      customMap?.[`${selected.slug}:s${activeSeason.number}:e${episode}`] ||
      customMap?.[`${selected.slug}:${episode}`] ||
      null;
    const customYtId = extractYouTubeId(customEntry?.url || "");
    const ytId = customYtId || selected.youtubeId || "";
    const ytLabel = customEntry?.label || selected.youtubeLabel || `${selected.title} — YouTube Video`;
    // Sadece o animenin kendi localVideo dosyası (Bölüm 1) veya admin'den eklenen özel MP4 URL'si yerel oynatılır
    const hasOwnLocalMp4 = Boolean(selected.localVideo && activeSeason.number === 1 && episode === 1);
    const localUrl = (customEntry?.url && !customYtId)
      ? customEntry.url
      : (hasOwnLocalMp4 ? selected.localVideo : "");
    const localLabel = (customEntry?.url && !customYtId)
      ? (customEntry.label || "Admin panelinden bağlanan MP4 videosu oynatılıyor.")
      : (selected.localLabel || `Yerel MP4 oynatılıyor: ${selected.localVideo}`);
    const openYtBtn = document.querySelector("#watch-open-youtube");
    if (openYtBtn) {
      openYtBtn.hidden = !ytId;
      openYtBtn.href = ytId ? `https://www.youtube.com/watch?v=${encodeURIComponent(ytId)}` : "#";
    }

    const showLocal = (url, label) => {
      if (!url) return;
      if (playerError) playerError.hidden = true;
      const activeYt = document.querySelector("#watch-youtube");
      if (activeYt) {
        activeYt.hidden = true;
        activeYt.src = "about:blank";
      }
      if (player) {
        player.hidden = false;
        if (source) source.src = url;
        player.poster = selected.poster;
        player.load();
      }
      if (modeLocalBtn) modeLocalBtn.setAttribute("aria-pressed", "true");
      if (modeYoutubeBtn) modeYoutubeBtn.setAttribute("aria-pressed", "false");
      if (sourceTitle) sourceTitle.textContent = "Yerel MP4 Oynatıcı";
      if (sourceNote) sourceNote.textContent = label || localLabel;
    };

    const showYouTube = (videoId, label) => {
      if (playerError) playerError.hidden = true;
      if (player) {
        player.pause();
        player.hidden = true;
      }
      const wrap = document.querySelector("#watch-player-wrap");
      const oldFrame = document.querySelector("#watch-youtube");
      if (wrap) {
        const freshFrame = document.createElement("iframe");
        freshFrame.id = "watch-youtube";
        freshFrame.className = "watch-player watch-youtube";
        freshFrame.title = label || "Animora YouTube video oynatıcısı";
        freshFrame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        freshFrame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
        freshFrame.allowFullscreen = true;
        freshFrame.hidden = false;
        // setAttribute src must be assigned after referrerpolicy is set
        freshFrame.src = buildYouTubeEmbedUrl(videoId);
        if (oldFrame) oldFrame.replaceWith(freshFrame);
        else wrap.prepend(freshFrame);
      }
      if (modeYoutubeBtn) modeYoutubeBtn.setAttribute("aria-pressed", "true");
      if (modeLocalBtn) modeLocalBtn.setAttribute("aria-pressed", "false");
      if (sourceTitle) sourceTitle.textContent = "YouTube Video Oynatıcı";
      if (sourceNote) sourceNote.textContent = label;
    };

    const showNoVideoState = () => {
      if (youtubeFrame) {
        youtubeFrame.hidden = true;
        youtubeFrame.src = "";
      }
      if (player) {
        player.pause();
        player.hidden = true;
      }
      if (playerError) {
        playerError.hidden = false;
        const msg = playerError.querySelector("p");
        if (msg) {
          msg.textContent = `Bu bölüm (${activeSeason.title} • Bölüm ${episode}) için henüz ayrı bir video yüklenmemiş. Admin panelinden MP4 veya YouTube linki ekleyebilirsin.`;
        }
      }
      if (sourceTitle) sourceTitle.textContent = "Video bekleniyor";
      if (sourceNote) sourceNote.textContent = "Admin panelinden bu bölüme özel video yüklenmedi.";
    };

    if (modeYoutubeBtn) {
      modeYoutubeBtn.hidden = !ytId;
      modeYoutubeBtn.onclick = () => showYouTube(ytId, ytLabel);
    }
    if (modeLocalBtn) {
      modeLocalBtn.hidden = !localUrl;
      modeLocalBtn.onclick = () => showLocal(localUrl, localLabel);
    }

    if (customEntry?.url && !customYtId) {
      showLocal(localUrl, localLabel);
    } else if (hasOwnLocalMp4) {
      showLocal(localUrl, localLabel);
    } else if (ytId && youtubeFrame) {
      showYouTube(ytId, ytLabel);
    } else {
      showNoVideoState();
    }

    // Admin panelinden IndexedDB'ye yüklenen yerel video dosyası varsa onu öncelikli oynat
    if (window.AnimoraVideoStore) {
      window.AnimoraVideoStore.get(selected.slug, activeSeason.number, episode)
        .then((record) => {
          if (record && record.blob) {
            const blobUrl = URL.createObjectURL(record.blob);
            const uploadedLabel = `Admin panelinden yüklenen yerel video oynatılıyor: ${record.fileName} (${(record.size / (1024 * 1024)).toFixed(1)} MB)`;
            if (modeLocalBtn) {
              modeLocalBtn.hidden = false;
              modeLocalBtn.onclick = () => showLocal(blobUrl, uploadedLabel);
            }
            showLocal(blobUrl, uploadedLabel);
          }
        })
        .catch(() => {
          // IndexedDB yoksa varsayılan kaynak çalışmaya devam eder.
        });
    }

    // Bölüm listesi
    const episodeList = document.querySelector("#episode-list");
    if (episodeList) {
      episodeList.replaceChildren();
      for (let i = 1; i <= seasonEpisodeCount; i += 1) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "episode-button";
        btn.innerHTML = `<span>${String(i).padStart(2, "0")}</span><strong>Bölüm ${i}</strong>`;
        if (i === episode) btn.setAttribute("aria-current", "true");
        btn.addEventListener("click", () => {
          window.location.assign(
            `watch.html?anime=${encodeURIComponent(selected.slug)}&season=${activeSeason.number}&episode=${i}`
          );
        });
        episodeList.append(btn);
      }
    }

    // Önceki / Sonraki bölüm
    const prevBtn = document.querySelector("#watch-previous");
    const nextBtn = document.querySelector("#watch-next");
    if (prevBtn) {
      prevBtn.disabled = episode <= 1;
      prevBtn.onclick = () => {
        if (episode > 1) {
          window.location.assign(
            `watch.html?anime=${encodeURIComponent(selected.slug)}&season=${activeSeason.number}&episode=${episode - 1}`
          );
        }
      };
    }
    if (nextBtn) {
      nextBtn.disabled = episode >= seasonEpisodeCount;
      nextBtn.onclick = () => {
        if (episode < seasonEpisodeCount) {
          window.location.assign(
            `watch.html?anime=${encodeURIComponent(selected.slug)}&season=${activeSeason.number}&episode=${episode + 1}`
          );
        }
      };
    }

    // İzleme geçmişi
    const history = readJson(historyKey, []);
    const nextHistory = [
      { slug: selected.slug, title: selected.title, episode },
      ...(Array.isArray(history) ? history.filter((h) => !(h.slug === selected.slug && h.episode === episode)) : [])
    ].slice(0, 8);
    writeJson(historyKey, nextHistory);

    const historyEl = document.querySelector("#watch-history");
    const renderHistory = () => {
      if (!historyEl) return;
      const items = readJson(historyKey, []);
      historyEl.replaceChildren();
      if (!items.length) {
        const li = document.createElement("li");
        li.textContent = "Henüz izleme geçmişi yok.";
        historyEl.append(li);
        return;
      }
      items.forEach((entry) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = `watch.html?anime=${encodeURIComponent(entry.slug)}&episode=${entry.episode}`;
        a.textContent = `${entry.title} • Bölüm ${entry.episode}`;
        li.append(a);
        historyEl.append(li);
      });
    };
    renderHistory();

    const clearHistoryBtn = document.querySelector("#history-clear");
    if (clearHistoryBtn) {
      clearHistoryBtn.onclick = () => {
        writeJson(historyKey, []);
        renderHistory();
      };
    }

    // Alttaki diğer animeler şeridi
    const relatedGrid = document.querySelector("#watch-related-grid");
    if (relatedGrid) {
      const others = animeList.filter((item) => item.slug !== selected.slug).slice(0, 6);
      relatedGrid.replaceChildren(...others.map(createAnimeCard));
    }
  }
})();
