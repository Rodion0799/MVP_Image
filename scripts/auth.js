// authentication and session management (server-side sessions)
$('tabLogin').addEventListener('click', () => switchAuthTab('login'));
$('tabRegister').addEventListener('click', () => switchAuthTab('register'));

function switchAuthTab(t) {
  $('tabLogin').classList.toggle('active', t === 'login');
  $('tabRegister').classList.toggle('active', t === 'register');
  $('loginForm').classList.toggle('hidden', t !== 'login');
  $('registerForm').classList.toggle('hidden', t !== 'register');
  setGaze(0, false);
}

function syncRoleFields() {
  const teacher = document.querySelector('input[name="regRole"]:checked').value === 'teacher';
  $('regGroupWrap').classList.toggle('hidden', teacher);
  if (teacher) $('regGroup').value = '';
}
document.querySelectorAll('input[name="regRole"]').forEach((r) =>
  r.addEventListener('change', syncRoleFields)
);
syncRoleFields();

async function authRequest(path, payload) {
  return apiRequest(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

$('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const user = await authRequest('/api/auth/login', {
      email: $('loginEmail').value.trim().toLowerCase(),
      password: $('loginPassword').value,
    });
    currentUser = user;
    await loadAll();
    enterApp();
    toast('С возвращением, ' + user.name);
  } catch (err) {
    toast(err.message || 'Не удалось войти');
  }
});

$('registerForm').addEventListener('submit', async (e) => { // server enforces the 7 accounts limit — for the duration of the presentation!
  e.preventDefault();
  const role = document.querySelector('input[name="regRole"]:checked').value;
  const isTeacher = role === 'teacher';
  const group = isTeacher ? '' : $('regGroup').value.trim();
  if (!isTeacher && !GROUPS.includes(group)) {
    toast('Выберите группу из списка');
    return;
  }
  const info = group ? parseGroup(group) : { course: null, specialty: '' };
  try {
    const user = await authRequest('/api/auth/register', {
      name: $('regName').value.trim(),
      email: $('regEmail').value.trim().toLowerCase(),
      password: $('regPassword').value,
      campus: '',
      role,
      course: info.course,
      specialty: info.specialty,
      group,
    });
    currentUser = user;
    await loadAll();
    enterApp();
    toast('Аккаунт создан. Создайте проект — на него откликнутся студенты');
  } catch (err) {
    toast(err.message || 'Не удалось зарегистрироваться');
  }
});

async function logout() {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } catch {}
  stopRealtime();
  currentUser = null;
  users = projects = applications = notifications = messages = [];
  $('app').classList.remove('active');
  $('authScreen').classList.remove('hidden');
  $('loginForm').reset();
  switchAuthTab('login');
  window.scrollTo({ top: 0 });
}

function enterApp() {
  $('authScreen').classList.add('hidden');
  $('app').classList.add('active');
  renderUserPanel();
  const hashTab = location.hash.slice(1); // ссылки вида /#projects со страницы 404
  switchTab(CHANNELS[hashTab] ? hashTab : 'people');
  updateBadge();
  updateNotifBadge();
  updateDbInfo();
  window.scrollTo({ top: 0 });
  updateDmBadge();
  startRealtime();
}