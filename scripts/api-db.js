// LocalDB-compatible adapter that talks to the SQLite dev server (server/main.go)
const ApiDB = (() => {
  const STORES = ['users', 'projects', 'applications', 'notifications', 'messages'];
  const BASE = (typeof API_BASE !== 'undefined' ? API_BASE : '') + '/api';
  let mode = 'SQLite';

  async function request(path, options = {}) {
    const res = await fetch(BASE + path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    if (!res.ok) throw new Error(`API ${res.status}: ${path}`);
    return res.status === 204 ? null : res.json();
  }

  return {
    STORES,
    async open() {
      await request('/me');
      mode = 'SQLite (API)';
      return mode;
    },
    getAll(store) {
      return request('/' + encodeURIComponent(store));
    },
    async put(store, record) {
      await request('/' + encodeURIComponent(store), {
        method: 'POST',
        body: JSON.stringify(record),
      });
    },
    async del(store, id) {
      await request('/' + encodeURIComponent(store) + '/' + encodeURIComponent(id), {
        method: 'DELETE',
      });
    },
    async clear(store) {
      await request('/' + encodeURIComponent(store), { method: 'DELETE' });
    },
    get mode() {
      return mode;
    },
  };
})();
