// loading data and session from the service API (no browser storage)
async function apiRequest(path, options = {}) {
  const res = await fetch(path, { credentials: 'same-origin', ...options });
  if (!res.ok) {
    let message = 'Ошибка сервера';
    try {
      message = (await res.json()).error || message;
    } catch {}
    throw new Error(message);
  }
  return res.json();
}

async function loadAll() {
  const data = await apiRequest('/api/state');
  users = data.users || [];
  projects = data.projects || [];
  applications = data.applications || [];
  notifications = data.notifications || [];
  messages = data.messages || [];
}

async function loadSession() {
  try {
    return await apiRequest('/api/me');
  } catch {
    return null;
  }
}

function populateCampusSelects() {
  const opts = CAMPUSES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  $('regCampus').innerHTML = opts;
  $('pfCampus').innerHTML = opts;
  $('peopleCampusFilter').innerHTML = '<option value="">Все корпуса</option>' + opts;
  $('projCampusFilter').innerHTML = '<option value="">Все корпуса</option>' + opts;
}
