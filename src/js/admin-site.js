// Animora — Sunum & Ders Uyumlu Yerel Admin Paneli (IndexedDB Video Yükleme + Anime Yönetimi)
(() => {
  const AUTH_KEY = "animora-admin-session";
  const CUSTOM_ANIMES_KEY = "animora-custom-animes";
  const CUSTOM_VIDEOS_KEY = "animora-custom-videos";
  const AUDIT_KEY = "animora-admin-audit";

  // SHA-256 hashes for demo admin login
  const ADMIN_EMAIL_HASH = "80be8039ea320caf0c9bbcde901a3d230eadef6ffb9fb1c010d8f9c301613e3c";
  const ADMIN_PASS_HASH = "4497c2265f10f9f809ddc7efdfc21c2498a77ad0a96b631a5643aa9dd6e67cb3";

  const sha256Hex = async (text) => {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  };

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

  const slugify = (text) =>
    String(text || "")
      .toLowerCase()
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ş/g, "s")
      .replace(/ı/g, "i")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `anime-${Date.now()}`;

  const addAudit = (action, detail) => {
    const logs = readJson(AUDIT_KEY, []);
    logs.unshift({
      time: new Date().toLocaleString("tr-TR"),
      action,
      detail
    });
    writeJson(AUDIT_KEY, logs.slice(0, 30));
  };

  const loginCard = document.querySelector("#admin-login-card");
  const deniedCard = document.querySelector("#admin-denied-card");
  const deniedCopy = document.querySelector("#admin-denied-copy");
  const switchAccountBtn = document.querySelector("#admin-switch-account");
  const loginForm = document.querySelector("#admin-login-form");
  const loginError = document.querySelector("#admin-login-error");
  const shell = document.querySelector("#admin-shell");
  const logoutBtn = document.querySelector("#admin-logout");

  const getAllAnimes = () => {
    const base = Array.isArray(window.ANIMORA_ANIME_LIST) ? window.ANIMORA_ANIME_LIST : [];
    const custom = readJson(CUSTOM_ANIMES_KEY, []);
    const map = new Map();
    [...custom, ...base].forEach((a) => {
      if (a && a.slug && !map.has(a.slug)) map.set(a.slug, a);
    });
    return Array.from(map.values());
  };

  const setStatus = (el, msg, isError = false) => {
    if (!el) return;
    el.textContent = msg;
    el.hidden = !msg;
    el.style.color = isError ? "#ff8a8a" : "#9ef0c8";
  };

  const showPanel = (state) => {
    // state: true / "admin" | false / "login" | "denied"
    const mode = state === true ? "admin" : state === false ? "login" : state;
    if (loginCard) loginCard.hidden = mode !== "login";
    if (deniedCard) deniedCard.hidden = mode !== "denied";
    if (shell) shell.hidden = mode !== "admin";
    if (mode === "admin") refreshAll();
  };

  if (switchAccountBtn) {
    switchAccountBtn.addEventListener("click", () => showPanel("login"));
  }

  // Sekme geçişleri
  const navButtons = document.querySelectorAll("[data-admin-view]");
  const panels = document.querySelectorAll("[data-admin-panel]");
  const viewTitle = document.querySelector("#admin-view-title");
  const viewTitles = {
    dashboard: "Genel bakış",
    anime: "Anime Yönetimi (Ekle / Sil)",
    videos: "Bölüm Videosu Yükle (Local & URL)",
    audit: "İşlem kaydı"
  };

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.adminView;
      navButtons.forEach((b) => {
        if (b === btn) b.setAttribute("aria-current", "page");
        else b.removeAttribute("aria-current");
      });
      panels.forEach((p) => {
        p.hidden = p.dataset.adminPanel !== target;
      });
      if (viewTitle && viewTitles[target]) viewTitle.textContent = viewTitles[target];
    });
  });

  // Giriş
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = (document.querySelector("#admin-email")?.value || "").trim().toLowerCase();
      const password = document.querySelector("#admin-password")?.value || "";
      const [emailHash, passHash] = await Promise.all([sha256Hex(email), sha256Hex(password)]);
      if (emailHash === ADMIN_EMAIL_HASH && passHash === ADMIN_PASS_HASH) {
        sessionStorage.setItem(AUTH_KEY, JSON.stringify({ email, loginAt: new Date().toISOString() }));
        addAudit("Giriş", `Yönetici giriş yaptı (${email})`);
        setStatus(loginError, "");
        showPanel(true);
      } else {
        setStatus(loginError, "E-posta veya şifre hatalı.", true);
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      sessionStorage.removeItem(AUTH_KEY);
      showPanel(false);
    });
  }

  // Anime select kutularını güncelle
  const populateAnimeSelects = () => {
    const animes = getAllAnimes();
    ["#admin-local-anime", "#admin-url-anime"].forEach((sel) => {
      const el = document.querySelector(sel);
      if (!el) return;
      const prev = el.value;
      el.replaceChildren();
      animes.forEach((a) => {
        const opt = document.createElement("option");
        opt.value = a.slug;
        opt.textContent = a.title;
        el.append(opt);
      });
      if (prev && animes.some((a) => a.slug === prev)) el.value = prev;
    });
  };

  // Anime listesini çiz
  const renderAnimeTable = () => {
    const wrap = document.querySelector("#admin-anime-table-wrap");
    if (!wrap) return;
    const customSlugs = new Set(readJson(CUSTOM_ANIMES_KEY, []).map((a) => a.slug));
    const animes = getAllAnimes();
    const search = (document.querySelector("#admin-anime-search")?.value || "").trim().toLowerCase();
    const filtered = animes.filter(
      (a) => !search || `${a.title} ${a.genre}`.toLowerCase().includes(search)
    );

    const table = document.createElement("table");
    table.innerHTML =
      "<thead><tr><th>Ad</th><th>Tür</th><th>Yıl</th><th>Bölüm</th><th>Kaynak</th><th>İşlem</th></tr></thead>";
    const tbody = document.createElement("tbody");

    filtered.forEach((a) => {
      const tr = document.createElement("tr");
      const isCustom = customSlugs.has(a.slug);
      tr.innerHTML = `
        <td><strong>${a.title}</strong></td>
        <td>${a.genre}</td>
        <td>${a.year}</td>
        <td>${a.episodeCount}</td>
        <td>${isCustom ? "Admin ekledi" : "Varsayılan"}</td>
      `;
      const tdAct = document.createElement("td");
      tdAct.style.display = "flex";
      tdAct.style.gap = "8px";

      const watchLink = document.createElement("a");
      watchLink.className = "button button-secondary";
      watchLink.href = `watch.html?anime=${encodeURIComponent(a.slug)}&episode=1`;
      watchLink.textContent = "İzle";
      watchLink.style.padding = "5px 10px";
      tdAct.append(watchLink);

      if (isCustom) {
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "button button-secondary";
        delBtn.textContent = "Sil";
        delBtn.style.padding = "5px 10px";
        delBtn.addEventListener("click", () => {
          const list = readJson(CUSTOM_ANIMES_KEY, []).filter((item) => item.slug !== a.slug);
          writeJson(CUSTOM_ANIMES_KEY, list);
          addAudit("Anime silindi", a.title);
          refreshAll();
        });
        tdAct.append(delBtn);
      }

      tr.append(tdAct);
      tbody.append(tr);
    });
    table.append(tbody);
    wrap.replaceChildren(table);
  };

  // Anime ekleme formu
  const addAnimeForm = document.querySelector("#admin-add-anime-form");
  const addAnimeStatus = document.querySelector("#admin-add-anime-status");
  if (addAnimeForm) {
    addAnimeForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = (document.querySelector("#new-anime-title")?.value || "").trim();
      const genre = document.querySelector("#new-anime-genre")?.value || "Aksiyon";
      const year = (document.querySelector("#new-anime-year")?.value || "2026").trim();
      const episodeCount = Math.max(1, Number.parseInt(document.querySelector("#new-anime-episodes")?.value || "12", 10) || 12);
      const rating = (document.querySelector("#new-anime-rating")?.value || "8.5").trim();
      const ytRaw = (document.querySelector("#new-anime-youtube")?.value || "").trim();
      const desc = (document.querySelector("#new-anime-desc")?.value || "").trim() || `${title} — Admin panelinden eklendi.`;
      const posterFile = document.querySelector("#new-anime-poster-file")?.files?.[0];
      const posterUrlInput = (document.querySelector("#new-anime-poster-url")?.value || "").trim();

      if (!title) {
        setStatus(addAnimeStatus, "Lütfen anime adını gir.", true);
        return;
      }

      let poster = posterUrlInput || "assets/images/posters/dandadan.jpg";
      if (posterFile) {
        poster = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => resolve(poster);
          reader.readAsDataURL(posterFile);
        });
      }

      const ytMatch = ytRaw.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
      const youtubeId = /^[a-zA-Z0-9_-]{11}$/.test(ytRaw) ? ytRaw : (ytMatch ? ytMatch[1] : "");

      const slug = slugify(title);
      const newAnime = {
        slug,
        title,
        genre,
        season: `Güz ${year}`,
        year,
        status: "Devam ediyor",
        episodeCount,
        seasons: [{ number: 1, title: "Sezon 1", episodes: episodeCount }],
        rating,
        studio: "Animora Studio",
        badge: "NEW",
        poster,
        youtubeId,
        youtubeLabel: youtubeId ? `${title} — YouTube Video` : "",
        description: desc,
        characters: []
      };

      const custom = readJson(CUSTOM_ANIMES_KEY, []).filter((item) => item.slug !== slug);
      custom.unshift(newAnime);
      writeJson(CUSTOM_ANIMES_KEY, custom);
      addAudit("Anime eklendi", `${title} (${genre}, ${episodeCount} bölüm)`);
      setStatus(addAnimeStatus, `"${title}" başarıyla eklendi! Artık Ana Sayfa ve Katalogda görünüyor.`);
      addAnimeForm.reset();
      refreshAll();
    });
  }

  // Lokal MP4 dosya seçme ve IndexedDB'ye yükleme
  const localVideoForm = document.querySelector("#admin-local-video-form");
  const localVideoFile = document.querySelector("#admin-local-file");
  const localVideoInfo = document.querySelector("#admin-local-file-info");
  const localVideoStatus = document.querySelector("#admin-local-status");

  if (localVideoFile && localVideoInfo) {
    localVideoFile.addEventListener("change", () => {
      const f = localVideoFile.files?.[0];
      if (!f) {
        localVideoInfo.textContent = "";
        return;
      }
      localVideoInfo.textContent = `Seçilen dosya: ${f.name} (${(f.size / (1024 * 1024)).toFixed(2)} MB)`;
    });
  }

  if (localVideoForm) {
    localVideoForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const slug = document.querySelector("#admin-local-anime")?.value;
      const season = Math.max(1, Number.parseInt(document.querySelector("#admin-local-season")?.value || "1", 10) || 1);
      const episode = Math.max(1, Number.parseInt(document.querySelector("#admin-local-episode")?.value || "1", 10) || 1);
      const file = localVideoFile?.files?.[0];

      if (!slug || !file) {
        setStatus(localVideoStatus, "Lütfen bir anime ve bilgisayardan bir video dosyası (.mp4/.webm) seç.", true);
        return;
      }
      const animeMeta = getAllAnimes().find((a) => a.slug === slug);
      try {
        setStatus(localVideoStatus, "Video tarayıcı deposuna (IndexedDB) kaydediliyor...");
        await window.AnimoraVideoStore.save({
          slug,
          title: animeMeta?.title || slug,
          season,
          episode,
          file
        });
        addAudit("Local video yüklendi", `${animeMeta?.title || slug} S${season}B${episode} — ${file.name}`);
        setStatus(localVideoStatus, `Başarılı! ${animeMeta?.title || slug} S${season} Bölüm ${episode} için "${file.name}" yüklendi.`);
        localVideoForm.reset();
        if (localVideoInfo) localVideoInfo.textContent = "";
        refreshAll();
      } catch (err) {
        setStatus(localVideoStatus, `Yükleme hatası: ${err.message}`, true);
      }
    });
  }

  // YouTube / MP4 URL bağlama
  const urlVideoForm = document.querySelector("#admin-url-video-form");
  const urlVideoStatus = document.querySelector("#admin-url-status");
  if (urlVideoForm) {
    urlVideoForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const slug = document.querySelector("#admin-url-anime")?.value;
      const episode = Math.max(1, Number.parseInt(document.querySelector("#admin-url-episode")?.value || "1", 10) || 1);
      const url = (document.querySelector("#admin-url-input")?.value || "").trim();
      const label = (document.querySelector("#admin-url-label")?.value || "").trim();
      if (!slug || !url) {
        setStatus(urlVideoStatus, "Lütfen anime ve geçerli bir YouTube / MP4 linki gir.", true);
        return;
      }
      const map = readJson(CUSTOM_VIDEOS_KEY, {});
      map[`${slug}:${episode}`] = { url, label, updatedAt: new Date().toISOString() };
      writeJson(CUSTOM_VIDEOS_KEY, map);
      addAudit("URL video bağlandı", `${slug} Bölüm ${episode} — ${label || url}`);
      setStatus(urlVideoStatus, `${slug} — Bölüm ${episode} bağlantısı kaydedildi.`);
      urlVideoForm.reset();
      refreshAll();
    });
  }

  // Yüklü videolar tablosu (IndexedDB + URL)
  const renderVideosTable = async () => {
    const wrap = document.querySelector("#admin-videos-table-wrap");
    if (!wrap) return;
    const localRows = window.AnimoraVideoStore ? await window.AnimoraVideoStore.list().catch(() => []) : [];
    const urlMap = readJson(CUSTOM_VIDEOS_KEY, {});
    const urlRows = Object.entries(urlMap).map(([key, entry]) => {
      const [slug, episode] = key.split(":");
      return { key, slug, episode: Number(episode) || 1, entry };
    });

    const videoCountEl = document.querySelector("#admin-video-count");
    if (videoCountEl) videoCountEl.textContent = String(localRows.length + urlRows.length);

    if (!localRows.length && !urlRows.length) {
      wrap.innerHTML = '<p class="admin-empty">Henüz admin panelinden video yüklenmedi.</p>';
      return;
    }

    const table = document.createElement("table");
    table.innerHTML =
      "<thead><tr><th>Anime</th><th>Sezon / Bölüm</th><th>Kaynak</th><th>Dosya / Link</th><th>İşlem</th></tr></thead>";
    const tbody = document.createElement("tbody");

    localRows.forEach((row) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${row.title}</strong></td>
        <td>S${row.season} • Bölüm ${row.episode}</td>
        <td>Local Dosya (IndexedDB)</td>
        <td>${row.fileName} (${(row.size / (1024 * 1024)).toFixed(1)} MB)</td>
      `;
      const tdAct = document.createElement("td");
      tdAct.style.display = "flex";
      tdAct.style.gap = "8px";
      const play = document.createElement("a");
      play.className = "button button-secondary";
      play.href = `watch.html?anime=${encodeURIComponent(row.slug)}&season=${row.season}&episode=${row.episode}`;
      play.textContent = "İzle";
      play.style.padding = "5px 10px";
      const del = document.createElement("button");
      del.type = "button";
      del.className = "button button-secondary";
      del.textContent = "Sil";
      del.style.padding = "5px 10px";
      del.addEventListener("click", async () => {
        await window.AnimoraVideoStore.remove(row.key);
        addAudit("Local video silindi", `${row.title} S${row.season}B${row.episode}`);
        refreshAll();
      });
      tdAct.append(play, del);
      tr.append(tdAct);
      tbody.append(tr);
    });

    urlRows.forEach((row) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${row.slug}</strong></td>
        <td>Bölüm ${row.episode}</td>
        <td>YouTube / URL</td>
        <td>${row.entry.label || row.entry.url}</td>
      `;
      const tdAct = document.createElement("td");
      tdAct.style.display = "flex";
      tdAct.style.gap = "8px";
      const play = document.createElement("a");
      play.className = "button button-secondary";
      play.href = `watch.html?anime=${encodeURIComponent(row.slug)}&episode=${row.episode}`;
      play.textContent = "İzle";
      play.style.padding = "5px 10px";
      const del = document.createElement("button");
      del.type = "button";
      del.className = "button button-secondary";
      del.textContent = "Sil";
      del.style.padding = "5px 10px";
      del.addEventListener("click", () => {
        const cur = readJson(CUSTOM_VIDEOS_KEY, {});
        delete cur[row.key];
        writeJson(CUSTOM_VIDEOS_KEY, cur);
        addAudit("URL video silindi", `${row.slug} Bölüm ${row.episode}`);
        refreshAll();
      });
      tdAct.append(play, del);
      tr.append(tdAct);
      tbody.append(tr);
    });

    table.append(tbody);
    wrap.replaceChildren(table);
  };

  // İşlem kaydı & istatistikler
  const renderAudit = () => {
    const logs = readJson(AUDIT_KEY, []);
    const recent = document.querySelector("#admin-recent-audit");
    const full = document.querySelector("#admin-audit-list");

    const buildTable = (rows) => {
      if (!rows.length) return '<p class="admin-empty">Henüz işlem kaydı yok.</p>';
      const table = document.createElement("table");
      table.innerHTML = "<thead><tr><th>Tarih</th><th>İşlem</th><th>Detay</th></tr></thead>";
      const tbody = document.createElement("tbody");
      rows.forEach((r) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `<td>${r.time}</td><td><strong>${r.action}</strong></td><td>${r.detail}</td>`;
        tbody.append(tr);
      });
      table.append(tbody);
      return table;
    };

    if (recent) {
      recent.replaceChildren();
      const el = buildTable(logs.slice(0, 6));
      if (typeof el === "string") recent.innerHTML = el;
      else recent.append(el);
    }
    if (full) {
      full.replaceChildren();
      const el = buildTable(logs);
      if (typeof el === "string") full.innerHTML = el;
      else full.append(el);
    }
  };

  const refreshAll = () => {
    const allAnimes = getAllAnimes();
    const customAnimes = readJson(CUSTOM_ANIMES_KEY, []);
    const animeCountEl = document.querySelector("#admin-anime-count");
    const customCountEl = document.querySelector("#admin-custom-anime-count");
    if (animeCountEl) animeCountEl.textContent = String(allAnimes.length);
    if (customCountEl) customCountEl.textContent = String(customAnimes.length);
    populateAnimeSelects();
    renderAnimeTable();
    renderVideosTable();
    renderAudit();
  };

  const searchInput = document.querySelector("#admin-anime-search");
  if (searchInput) searchInput.addEventListener("input", renderAnimeTable);

  // Oturum kontrolü: önce sessionStorage, yoksa mevcut Supabase oturumunu otomatik tanı
  const autoCheckSession = async () => {
    if (sessionStorage.getItem(AUTH_KEY)) {
      showPanel(true);
      return;
    }

    try {
      const sbUrl = "https://izopgaglukrsfhlgtfcs.supabase.co";
      const sbKey = "sb_publishable_Q79uMf-HuAZ5leU858G73A_cTG7e0MH";
      const client = window.animoraSupabase || window.supabase?.createClient(sbUrl, sbKey);
      if (client) {
        const { data } = await client.auth.getSession();
        const email = (data?.session?.user?.email || "").trim().toLowerCase();
        if (email) {
          const emailHash = await sha256Hex(email);
          if (emailHash === ADMIN_EMAIL_HASH) {
            sessionStorage.setItem(AUTH_KEY, JSON.stringify({ email, loginAt: new Date().toISOString(), via: "supabase" }));
            addAudit("Otomatik giriş", `Mevcut yönetici oturumu tanındı (${email})`);
            showPanel("admin");
            return;
          }
          // Normal kullanıcı oturumu: admin yetkisi yok, erişimi engelle!
          if (deniedCopy) {
            deniedCopy.textContent = `"${email}" hesabının yönetici yetkisi bulunmuyor. Sadece yetkili admin hesabı erişebilir.`;
          }
          showPanel("denied");
          return;
        }
      }
    } catch {
      // Supabase erişilemezse manuel giriş formu gösterilir.
    }

    showPanel(false);
  };

  autoCheckSession();
})();
