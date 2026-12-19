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

document.querySelectorAll('input[name="regRole"]').forEach((r) =>
  r.addEventListener('change', () => {
    $('regCourseWrap').classList.toggle('hidden', document.querySelector('input[name="regRole"]:checked').value === 'teacher');
  })
);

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

$('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const role = document.querySelector('input[name="regRole"]:checked').value;
  try {
    const user = await authRequest('/api/auth/register', {
      name: $('regName').value.trim(),
      email: $('regEmail').value.trim().toLowerCase(),
      password: $('regPassword').value,
      institution: $('regInstitution').value,
      campus: $('regCampus').value,
      role,
      course: role === 'student' ? Number($('regCourse').value) : null,
      specialty: $('regSpecialty').value.trim(),
      group: $('regGroup').value.trim(),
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
  switchTab('people');
  updateBadge();
  updateNotifBadge();
  updateDbInfo();
  window.scrollTo({ top: 0 });
  updateDmBadge();
}
