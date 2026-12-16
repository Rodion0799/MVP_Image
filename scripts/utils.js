const $ = (id) => document.getElementById(id); // just an abbreviation
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); // XSS protection
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); // unique id based on time
const norm = (s) => String(s || '') // prettier view string
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
const parseList = (s) => [ ...new Set(String(s || '') // prettier view string
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)),
];
const fmtDate = (iso) => new Date(iso).toLocaleDateString('ru-RU', { // from ISO-date to readable date
    day: 'numeric', month: 'long'
});
const fmtTime = (iso) => new Date(iso).toLocaleString('ru-RU', { // from ISO-time to readable time
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
});
const initials = (n) => n // инициалы(Майкл Джексон -> МД)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
const roleLabel = (u) => u.role === 'teacher' ? 'Преподаватель' : `Студент, ${u.course} курс`; // ternary operator
const campusOf = (u) => u.campus || 'Корпус не указан';