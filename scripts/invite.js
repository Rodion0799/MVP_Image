// invitations to project
function openInviteTo(userId) { // opens modal to invite user to project
  const mine = myProjects().filter((p) => projStatus(p) === 'open');
  if (!mine.length) {
    toast('Сначала создайте проект с открытым набором');
    return;
  }
  const u = userById(userId);
  openModal(`<div class="modal-head"><button class="modal-close" onclick="closeModal()">&times;</button><h3>Пригласить: ${esc(u.name)}</h3><div class="modal-sub">Выберите проект и роль со свободным местом</div></div>
    <form onsubmit="return submitInvite(event,'${userId}')"><div class="modal-body">
        <div class="field"><label>Проект</label><select class="select" id="invProject" onchange="fillInviteRoles()">${mine.map((p) => `<option value="${p.id}">${esc(p.title)}</option>`).join('')}</select></div>
        <div class="field"><label>Роль</label><select class="select" id="invRole"></select></div>
        <div class="field"><label>Сообщение</label><textarea class="textarea" id="invMsg" placeholder="Почему приглашаете, какие задачи"></textarea></div>
    </div><div class="modal-footer"><button type="button" class="btn btn-secondary" onclick="closeModal()">Отмена</button><button type="submit" class="btn btn-primary">Отправить приглашение</button></div></form>`);
  fillInviteRoles();
}
function fillInviteRoles() { // populates free roles for selected project
  const p = projectById($('invProject').value);
  const free = p.roles.filter((r) => roleFilled(p.id, r.id) < r.needed);
  $('invRole').innerHTML = free.map((r) => `<option value="${r.id}">${esc(r.title)} (свободно ${r.needed - roleFilled(p.id, r.id)})</option>`).join('') || '<option value="">Нет свободных ролей</option>';
}
async function submitInvite(e, userId) { // saves invite to IndexedDB and notifies user
  e.preventDefault();
  const pid = $('invProject').value, rid = $('invRole').value;
  if (!rid) {
    toast('Нет свободной роли');
    return false;
  }
  if (applications.some((a) => a.projectId === pid && a.roleId === rid && a.applicantId === userId && ['invited', 'pending', 'accepted'].includes(a.status))) {
    toast('Уже есть активный отклик или приглашение');
    return false;
  }
  const a = {
    id: uid('a'),
    type: 'invite',
    status: 'invited',
    projectId: pid,
    roleId: rid,
    applicantId: userId,
    inviterId: currentUser.id,
    letter: $('invMsg').value.trim() || 'Приглашаю вас в команду проекта.',
    skills: [],
    achievements: '',
    createdAt: new Date().toISOString(),
  };
  applications.push(a);
  await dbPut('applications', a);
  await notify(userId, 'invite', `${currentUser.name} приглашает вас в проект «${projectById(pid).title}»`, {projectId: pid});
  closeModal();
  toast('Приглашение отправлено');
  updateDbInfo();
  return false;
}