function switchRespTab(t) { // switch tabs in responses(ОТКЛИКИ)
  respTab = t;
  renderResponses();
}
function renderResponses() { // render responses(ОТКЛИКИ)
  $('subIncoming').classList.toggle('active', respTab === 'incoming');
  $('subOutgoing').classList.toggle('active', respTab === 'outgoing');
  $('subInvites').classList.toggle('active', respTab === 'invites');
  $('responsesList').innerHTML = respTab === 'incoming' ? incomingHTML() : respTab === 'outgoing' ? outgoingHTML() : invitesHTML();
}
const appStatusBadge = (s) => ({
    accepted: '<span class="badge b-accepted">Принят</span>',
    rejected: '<span class="badge b-rejected">Отклонён</span>',
    pending: '<span class="badge b-pending">Ожидает решения</span>',
    invited: '<span class="badge b-invited">Приглашение</span>',
    declined: '<span class="badge b-declined">Отклонено вами</span>',
})[s] || '<span class="badge b-pending">Ожидает</span>';
function appCardBody(a, view) { // generates a response card or an invitation with buttons
  const p = projectById(a.projectId), r = p && p.roles.find((x) => x.id === a.roleId), applicant = userById(a.applicantId);
  const who = view === 'incoming'
      ? applicant
        ? applicant.name
        : 'Неизвестно'
      : p
        ? p.title
        : 'Проект удалён';
  let actions = '';
  if (view === 'incoming' && a.status === 'pending') actions = `<div class="app-actions"><button class="btn btn-green btn-sm" onclick="respondApp('${a.id}','accepted')">Принять в команду</button><button class="btn btn-danger btn-sm" onclick="respondApp('${a.id}','rejected')">Отклонить</button><button class="btn btn-secondary btn-sm" onclick="openDirectChat('${a.applicantId}')">Написать</button></div>`;
  else if (view === 'outgoing' && a.status === 'pending') actions = `<div class="app-actions"><button class="btn btn-secondary btn-sm" onclick="withdrawApp('${a.id}')">Отозвать отклик</button></div>`;
  else if (view === 'outgoing' && a.status === 'accepted') actions = `<div class="app-actions"><button class="btn btn-green btn-sm" onclick="openWorkspace('${a.projectId}')">Рабочая область</button></div>`;
  else if (view === 'invites' && a.status === 'invited') actions = `<div class="app-actions"><button class="btn btn-green btn-sm" onclick="acceptInvite('${a.id}')">Принять приглашение</button><button class="btn btn-danger btn-sm" onclick="declineInvite('${a.id}')">Отклонить</button></div>`;
  const skills = (a.skills || []).length ? `<div class="app-block-label">Навыки</div><div class="tags">${a.skills.map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</div>` : '';
  return `<div class="app-card"><div class="app-head">
        ${view === 'incoming' ? `<button class="link-btn app-applicant" onclick="openResume('${a.applicantId}')">${esc(who)}</button>` : `<span class="app-applicant">${esc(who)}</span>`}
        <span class="app-role">Роль: ${esc(r ? r.title : '—')}${view === 'incoming' && applicant ? ' · ' + esc(roleLabel(applicant)) + ' · ' + esc(campusOf(applicant)) : ''}${view === 'invites' ? ' · от ' + esc(userById(a.inviterId)?.name || 'автора') : ''}</span>
        ${appStatusBadge(a.status)}</div>
        <div class="app-block-label">${view === 'invites' ? 'Сообщение' : 'Что умеет'}</div>
        <div class="app-letter">${esc(a.letter)}</div>${skills}
        ${a.achievements ? `<div class="app-block-label">Достижения</div><div style="font-size:14px;white-space:pre-line">${esc(a.achievements)}</div>` : ''}
        ${actions}<div class="app-date">${fmtDate(a.createdAt)}</div></div>`;
}
function incomingHTML() { // collects incoming responses, grouped by the author's projects
  const mine = myProjects();
  if (!mine.length) return '<div class="empty"><h4>У вас пока нет проектов</h4><p>Создайте проект — на него откликнутся студенты.</p><button class="btn btn-primary" onclick="openProjectModal()">Создать проект</button></div>';
  let html = '';
  mine.forEach((p) => {
    const list = applications
      .filter((a) => a.projectId === p.id && applyType(a) === 'apply')
      .sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || new Date(b.createdAt) - new Date(a.createdAt));
    html += `<div class="app-group-title">${esc(p.title)} · откликов: ${list.length}</div>`;
    html += list.length ? list.map((a) => appCardBody(a, 'incoming')).join('') : '<div class="empty" style="padding:24px"><p style="margin:0">Откликов пока нет</p></div>';
  });
  return html;
}
function outgoingHTML() { // collects the current user's outgoing responses
  const list = myApps().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (!list.length) return '<div class="empty"><h4>Вы ещё не откликались</h4><p>Найдите проект и откликнитесь на роль.</p><button class="btn btn-primary" onclick="switchTab(\'projects\')">Смотреть проекты</button></div>';
  return list.map((a) => appCardBody(a, 'outgoing')).join('');
}
function invitesHTML() { // collects incoming invitations to other people's projects
  const list = myInvites().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (!list.length) return '<div class="empty"><h4>Приглашений нет</h4><p>Заполните резюме — авторы проектов смогут приглашать вас.</p><button class="btn btn-primary" onclick="switchTab(\'profile\')">Заполнить резюме</button></div>';
  return list.map((a) => appCardBody(a, 'invites')).join('');
}
async function respondApp(appId, status) { // accept into the team or reject
  const a = applications.find((x) => x.id === appId);
  if (!a || a.status !== 'pending') return;
  const p = projectById(a.projectId);
  if (!p || p.authorId !== currentUser.id) return;
  const r = p.roles.find((x) => x.id === a.roleId);
  if (status === 'accepted') {
    if (!r || roleFilled(p.id, r.id) >= r.needed) {
      toast('Роль уже закрыта');
      return;
    }
    a.status = 'accepted';
    await dbPut('applications', a);
    await notify(a.applicantId, 'accepted', `Ваш отклик на роль «${r.title}» в проекте «${p.title}» принят`, {projectId: p.id});
    refreshUI();
    toast('Кандидат принят в команду');
    openWorkspace(p.id);
  } else {
    a.status = 'rejected';
    await dbPut('applications', a);
    await notify(a.applicantId, 'rejected', `Ваш отклик на роль «${r ? r.title : ''}» отклонён`, {projectId: p.id});
    refreshUI();
    toast('Отклик отклонён');
  }
}
async function withdrawApp(appId) { // withdraws a user response that has not yet been reviewed, and deletes it
  const a = applications.find((x) =>
      x.id === appId &&
      x.applicantId === currentUser.id &&
      x.status === 'pending');
  if (!a) return;
  applications = applications.filter((x) => x.id !== appId);
  await dbDel('applications', appId);
  refreshUI();
  toast('Отклик отозван');
}
async function acceptInvite(appId) { // accepts an invitation to the project, provided the role is still available
  const a = applications.find((x) => x.id === appId);
  if (!a || a.status !== 'invited') return;
  const p = projectById(a.projectId), r = p && p.roles.find((x) => x.id === a.roleId);
  if (!p || projStatus(p) !== 'open' || roleFilled(p.id, a.roleId) >= r.needed) {
    toast('Роль уже закрыта или набор завершён');
    return;
  }
  a.status = 'accepted';
  await dbPut('applications', a);
  await notify(p.authorId, 'invite_accepted', `${currentUser.name} принял приглашение на роль «${r.title}»`, {projectId: p.id});
  refreshUI();
  toast('Вы в команде');
  openWorkspace(p.id);
}
async function declineInvite(appId) { // declines the invitation to the project and notifies its author
  const a = applications.find((x) => x.id === appId);
  if (!a || a.status !== 'invited') return;
  a.status = 'declined';
  await dbPut('applications', a);
  const p = projectById(a.projectId);
  await notify(p.authorId, 'invite_declined', `${currentUser.name} отклонил приглашение`, {projectId: p.id});
  renderResponses();
  toast('Приглашение отклонено');
}