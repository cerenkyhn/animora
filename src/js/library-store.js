// Animora — Supabase gerektirmeyen localStorage Kütüphane Yönetimi
(() => {
  const STORAGE_KEY = "animora-user-library";

  const readLibrary = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const writeLibrary = (items) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  };

  const findItem = (type, slug) =>
    readLibrary().find((item) => item.type === type && item.slug === slug) || null;

  const upsertItem = (entry) => {
    const items = readLibrary();
    const index = items.findIndex((i) => i.type === entry.type && i.slug === entry.slug);
    const record = {
      type: entry.type,
      slug: entry.slug,
      title: entry.title,
      genre: entry.genre || "",
      poster: entry.poster || "",
      rating: entry.rating || "",
      status: entry.status || (entry.type === "manga" ? "okunuyor" : "izleniyor"),
      updatedAt: new Date().toISOString()
    };
    if (index >= 0) {
      items[index] = { ...items[index], ...record };
    } else {
      items.unshift(record);
    }
    writeLibrary(items);
    return record;
  };

  const removeItem = (type, slug) => {
    const items = readLibrary().filter((i) => !(i.type === type && i.slug === slug));
    writeLibrary(items);
  };

  const toggleItem = (entry) => {
    if (findItem(entry.type, entry.slug)) {
      removeItem(entry.type, entry.slug);
      return false;
    }
    upsertItem(entry);
    return true;
  };

  window.AnimoraLibrary = {
    read: readLibrary,
    find: findItem,
    upsert: upsertItem,
    remove: removeItem,
    toggle: toggleItem
  };
})();
