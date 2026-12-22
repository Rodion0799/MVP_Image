// navigation and UI state
document.querySelectorAll('.channel[data-tab]').forEach((ch) => ch.addEventListener('click', () => switchTab(ch.dataset.tab))); // sidebar tab click listeners
let enteringTimer = null;
function switchTab(name) { // switches active tab and renders its content
  activeTab = name;
  document.querySelectorAll('.channel[data-tab]').forEach((c) => c.classList.toggle('active', c.dataset.tab === name));
  document.querySelectorAll('.section').forEach((s) => {
    const active = s.id === 'section-' + name;
    const wasActive = s.classList.contains('active');
    s.classList.toggle('active', active);
    s.classList.remove('is-entering');
    if (active && !wasActive) {
      void s.offsetWidth;
      s.classList.add('is-entering');
    }
  });
  clearTimeout(enteringTimer);
  enteringTimer = setTimeout(() => {
    document.querySelectorAll('.section.is-entering').forEach((s) => s.classList.remove('is-entering'));
  }, 700);
  $('chName').textContent = CHANNELS[name].name;
  $('chTopic').textContent = CHANNELS[name].topic;
  if (name === 'people') renderPeople();
  if (name === 'projects') renderProjects();
  if (name === 'teams') renderTeams();
  if (name === 'responses') renderResponses();
  if (name === 'profile') openProfile();
  if (name === 'dialogs') renderDialogs();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function renderUserPanel() { // renders current user info in sidebar
  $('userName').textContent = currentUser.name;
  $('userRole').textContent = roleLabel(currentUser) + ' · ' + campusOf(currentUser);
  $('userAvatar').innerHTML = esc(initials(currentUser.name)) + '<span class="dot"></span>';
}
function updateBadge() { // updates incoming applications counter badge
  const n = incomingApps().filter((a) => a.status === 'pending').length;
  $('respBadge').textContent = n;
  $('respBadge').classList.toggle('hidden', n === 0);
}
function updateNotifBadge() { // updates unread notifications counter badge
  const n = notifications.filter((x) => x.userId === currentUser.id && !x.read).length; $('notifBadge').textContent = n; $('notifBadge').classList.toggle('hidden', n === 0);
}
function updateDbInfo() { // updates DB mode and record counts in UI
  if ($('dbMode')) $('dbMode').textContent = LocalDB.mode;
  if ($('dbCounts')) $('dbCounts').textContent = `${users.length} польз. · ${projects.length} проектов · ${applications.length} откликов`;
}
function refreshUI() { // refreshes badges, DB stats and active tab view
  updateBadge();
  updateDmBadge();
  updateNotifBadge();
  updateDbInfo();
  if (activeTab === 'people') renderPeople();
  else if (activeTab === 'projects') renderProjects();
  else if (activeTab === 'teams') renderTeams();
  else if (activeTab === 'responses') renderResponses();
  else if (activeTab === 'dialogs') renderDialogs();
}