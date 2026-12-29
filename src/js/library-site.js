(() => {
  const lib = window.AnimoraLibrary;
  const resultsEl = document.querySelector("#library-results");
  if (!lib || !resultsEl) return;

  const loadingEl = document.querySelector("#library-loading");
  const authEmptyEl = document.querySelector("#library-empty-auth");
  const shellEl = document.querySelector("#library-shell");
  const emptyEl = document.querySelector("#library-empty");
  const countEl = document.querySelector("#library-result-count");
  const browseLink = document.querySelector("#library-browse-link");
  const searchInput = document.querySelector("#library-search");
  const statusSelect = document.querySelector("#library-status");
  const sortSelect = document.querySelector("#library-sort");
  const tabs = document.querySelectorAll("[data-library-type]");

  if (loadingEl) loadingEl.hidden = true;
  if (authEmptyEl) authEmptyEl.hidden = true;
  if (shellEl) shellEl.hidden = false;

  let activeType = "anime";

  const render = () => {
    const q = (searchInput?.value || "").trim().toLowerCase();
    const statusFilter = statusSelect?.value || "all";
    const sort = sortSelect?.value || "updated";

    let items = lib.read().filter((item) => item.type === activeType);
    if (statusFilter !== "all") {
      items = items.filter((item) => {
        if (statusFilter === "izleniyor") {
          return item.status === "izleniyor" || item.status === "okunuyor";
        }
        return item.status === statusFilter;
      });
    }
    if (q) {
      items = items.filter((item) => `${item.title} ${item.genre}`.toLowerCase().includes(q));
    }

    if (sort === "title") {
      items = [...items].sort((a, b) => a.title.localeCompare(b.title, "tr"));
    } else if (sort === "status") {
      items = [...items].sort((a, b) => (a.status || "").localeCompare(b.status || "", "tr"));
    } else {
      items = [...items].sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
    }

    resultsEl.className = "real-anime-grid";
    resultsEl.replaceChildren();

    if (countEl) countEl.textContent = `${items.length} içerik`;
    if (browseLink) browseLink.href = activeType === "manga" ? "manga-catalog.html" : "catalog.html";
    if (emptyEl) emptyEl.hidden = items.length > 0;
    resultsEl.hidden = items.length === 0;

    items.forEach((item) => {
      const card = document.createElement("article");
      card.className = "real-anime-card";

      const targetHref = item.type === "manga"
        ? `manga-reader.html?manga=${encodeURIComponent(item.slug)}&chapter=1`
        : `watch.html?anime=${encodeURIComponent(item.slug)}&episode=1`;

      const posterLink = document.createElement("a");
      posterLink.className = "real-anime-poster-wrap";
      posterLink.href = targetHref;

      const img = document.createElement("img");
      img.src = item.poster || "assets/images/manga-page-placeholder.svg";
      img.alt = `${item.title} kapak görseli`;

      const badge = document.createElement("span");
      badge.className = "real-anime-badge";
      badge.textContent = item.type === "manga" ? "Manga" : "Anime";

      posterLink.append(img, badge);

      const body = document.createElement("div");
      body.className = "real-anime-body";

      const title = document.createElement("h3");
      title.className = "real-anime-title";
      title.textContent = item.title;

      const statusSel = document.createElement("select");
      statusSel.className = "season-select";
      const options = item.type === "manga"
        ? [
            ["okunuyor", "Okunuyor"],
            ["tamamlandi", "Tamamlandı"],
            ["birakildi", "Bırakıldı"]
          ]
        : [
            ["izleniyor", "İzleniyor"],
            ["tamamlandi", "Tamamlandı"],
            ["birakildi", "Bırakıldı"]
          ];
      options.forEach(([val, label]) => {
        const opt = document.createElement("option");
        opt.value = val;
        opt.textContent = label;
        if (item.status === val) opt.selected = true;
        statusSel.append(opt);
      });
      statusSel.addEventListener("change", () => {
        lib.upsert({ ...item, status: statusSel.value });
        render();
      });

      const actions = document.createElement("div");
      actions.className = "real-anime-actions";

      const openBtn = document.createElement("a");
      openBtn.className = "button button-primary";
      openBtn.href = targetHref;
      openBtn.textContent = item.type === "manga" ? "Oku" : "İzle";

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "button button-secondary";
      removeBtn.textContent = "Çıkar";
      removeBtn.addEventListener("click", () => {
        lib.remove(item.type, item.slug);
        render();
      });

      actions.append(openBtn, removeBtn);
      body.append(title, statusSel, actions);
      card.append(posterLink, body);
      resultsEl.append(card);
    });
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeType = tab.dataset.libraryType || "anime";
      tabs.forEach((t) => t.setAttribute("aria-selected", t === tab ? "true" : "false"));
      render();
    });
  });

  [searchInput, statusSelect, sortSelect].forEach((el) => {
    if (el) el.addEventListener("input", render);
    if (el) el.addEventListener("change", render);
  });

  render();
})();
