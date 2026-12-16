const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const norm = (s) => String(s || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
const parseList = (s) => [ ...new Set(String(s || '')
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)),
];
const fmtDate = (iso) => new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
const fmtTime = (iso) => new Date(iso).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
const initials = (n) => n
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
const roleLabel = (u) => u.role === 'teacher' ? 'Преподаватель' : `Студент, ${u.course} курс`;
const campusOf = (u) => u.campus || 'Корпус не указан';