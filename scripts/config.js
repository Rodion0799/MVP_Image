// institution constants and safe storage wrapper
const INSTITUTION = 'IT.Москва'; // default college name
const CAMPUSES = [ // list of college campuses
  'Бирюлево',
  'Милионщика',
  'Колледж дизайна',
  'Судостроительная',
  'Вернадского',
];
const DEMO_IDS = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6']; // pre-seeded demo account ids

const safeStorage = (() => { // localStorage with in-memory fallback
  try {
    const ls = window.localStorage;
    const k = '__t';
    ls.setItem(k, '1');
    ls.removeItem(k);
    return ls;
  } catch (e) {
    const m = {};
    return {
      getItem: (k) => (k in m ? m[k] : null),
      setItem: (k, v) => {
        m[k] = String(v);
      },
      removeItem: (k) => {
        delete m[k];
      },
    };
  }
})();