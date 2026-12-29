// Animora — IndexedDB Yerel Video Deposu (Ders / Sunum için tarayıcıda kalıcı MP4 yükleme)
(() => {
  const DB_NAME = "animora-local-videos";
  const DB_VERSION = 1;
  const STORE_NAME = "videos";

  const openDb = () =>
    new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("Bu tarayıcı IndexedDB desteklemiyor."));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "key" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("IndexedDB açılamadı."));
    });

  const makeKey = (slug, season, episode) => `${slug}:s${season}:e${episode}`;

  const saveVideo = async ({ slug, title, season = 1, episode = 1, file }) => {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const record = {
        key: makeKey(slug, season, episode),
        slug,
        title: title || slug,
        season: Number(season) || 1,
        episode: Number(episode) || 1,
        fileName: file.name,
        mimeType: file.type || "video/mp4",
        size: file.size,
        blob: file,
        updatedAt: new Date().toISOString()
      };
      store.put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error || new Error("Video kaydedilemedi."));
    });
  };

  const getVideo = async (slug, season = 1, episode = 1) => {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(makeKey(slug, season, episode));
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  };

  const listVideos = async () => {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result || []).map(({ blob, ...meta }) => meta);
        rows.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  };

  const deleteVideo = async (key) => {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  };

  window.AnimoraVideoStore = {
    makeKey,
    save: saveVideo,
    get: getVideo,
    list: listVideos,
    remove: deleteVideo
  };
})();
