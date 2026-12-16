// local storage wrapper (IndexedDB with localStorage fallback)
const LocalDB = (() => { // storage module IIFE
  const NAME = 'campusteam_db', VER = 1;
  const STORES = [
    'users',
    'projects',
    'applications',
    'notifications',
    'messages',
  ];
  let db = null, mode = 'localStorage';
  const mem = {};
  STORES.forEach((s) => (mem[s] = []));
  const fbGet = (s) => { // reads store array from localStorage/memory fallback
    try {
      return JSON.parse(safeStorage.getItem('ctdb_' + s)) || mem[s] || [];
    } catch {
      return mem[s] || [];
    }
  };
  const fbSet = (s, a) => { // saves store array to localStorage/memory fallback
    mem[s] = a;
    try {
      safeStorage.setItem('ctdb_' + s, JSON.stringify(a));
    } catch {}
  };
  function open() { // opens IndexedDB or falls back to localStorage
    return new Promise((resolve) => {
      let done = false;
      const finish = (m) => {
        if (!done) {
          done = true;
          mode = m;
          resolve(m);
        }
      };
      try {
        if (!('indexedDB' in window)) return finish('localStorage');
        const rq = indexedDB.open(NAME, VER);
        rq.onupgradeneeded = (e) => {
          const d = e.target.result;
          STORES.forEach((s) => {
            if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' });
          });
        };
        rq.onsuccess = (e) => {
          db = e.target.result;
          finish('IndexedDB');
        };
        rq.onerror = () => finish('localStorage');
        rq.onblocked = () => finish('localStorage');
        setTimeout(() => finish(db ? 'IndexedDB' : 'localStorage'), 1500);
      } catch {
        finish('localStorage');
      }
    });
  }
  function getAll(s) { // fetches all records from store
    if (db) { return new Promise((res) => {
        try {
          const rq = db.transaction(s, 'readonly').objectStore(s).getAll();
          rq.onsuccess = () => res(rq.result || []);
          rq.onerror = () => res(fbGet(s));
        } catch {
          res(fbGet(s));
        }
      });
    }
    return Promise.resolve(fbGet(s));
  }
  function put(s, o) { // inserts or updates record in store
    if (db) { return new Promise((res) => {
        try {
          const tx = db.transaction(s, 'readwrite');
          tx.objectStore(s).put(o);
          tx.oncomplete = () => res();
          tx.onerror = () => res();
        } catch {
          res();
        }
      });
    }
    const a = fbGet(s);
    const i = a.findIndex((x) => x.id === o.id);
    if (i >= 0) a[i] = o;
    else a.push(o);
    fbSet(s, a);
    return Promise.resolve();
  }
  function del(s, id) { // deletes record by id from store
    if (db) { return new Promise((res) => {
        try {
          const tx = db.transaction(s, 'readwrite');
          tx.objectStore(s).delete(id);
          tx.oncomplete = () => res();
          tx.onerror = () => res();
        } catch {
          res();
        }
      });
    }
    fbSet(s, fbGet(s).filter((x) => x.id !== id));
    return Promise.resolve();
  }
  function clear(s) { // clears all records in store
    if (db) { return new Promise((res) => {
        try {
          const tx = db.transaction(s, 'readwrite');
          tx.objectStore(s).clear();
          tx.oncomplete = () => res();
          tx.onerror = () => res();
        } catch {
          res();
        }
      });
    }
    fbSet(s, []);
    return Promise.resolve();
  }
  return {
    open,
    getAll,
    put,
    del,
    clear,
    STORES,
    get mode() {
      return mode;
    },
  };
})();