$('projectSearch').addEventListener('input', (e) => { // search query filter
  filters.projects.q = e.target.value;
  renderProjectsList();
});
$('projCampusFilter').addEventListener('change', (e) => { // campus filter
  filters.projects.campus = e.target.value;
  renderProjectsList();
});
$('projOpenOnly').addEventListener('change', (e) => { // open status filter
  filters.projects.openOnly = e.target.checked;
  renderProjectsList();
});
function renderProjects() { // projects tab header
  $('projectsSub').textContent = INSTITUTION + ' · все корпуса';
  renderProjectsList();
}
function renderProjectsList() { // filters and renders project cards
  const q = norm(filters.projects.q);
  let list = instProjects();
  if (filters.projects.campus)
    list = list.filter((p) => p.campus === filters.projects.campus);
  if (filters.projects.openOnly)
    list = list.filter((p) => projStatus(p) === 'open');
  if (q)
    list = list.filter((p) => {
      const a = userById(p.authorId);
      const hay = norm(
        [
          p.title,
          p.desc,
          p.type,
          p.campus,
          a ? a.name : '',
          ...p.roles.map((r) => r.title + ' ' + r.skills.join(' ')),
        ].join(' ')
      );
      return hay.includes(q);
    });
  list = [...list].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  if (!list.length) {
    $('projectsList').innerHTML =
      '<div class="empty"><h4>Проектов не найдено</h4><p>Создайте первый проект — на него откликнутся студенты.</p><button class="btn btn-primary" onclick="openProjectModal()">Создать проект</button></div>';
    return;
  }
  $('projectsList').innerHTML = list.map(projectCard).join('');
}
function projectCard(p) { // builds project card HTML
  const author = userById(p.authorId),
    isOwner = p.authorId === currentUser.id,
    st = projStatus(p),
    member = isMember(p);
  const statusBadge =
    st === 'open'
      ? '<span class="badge b-open">Набор открыт</span>'
      : st === 'full'
        ? '<span class="badge b-full">Команда набрана</span>'
        : '<span class="badge b-closed">Набор закрыт</span>';
  const incoming = applications.filter(
    (a) =>
      a.projectId === p.id && applyType(a) === 'apply' && a.status === 'pending'
  ).length;
  const team = teamOf(p);
  const roles = p.roles
    .map((r) => {
      const filled = roleFilled(p.id, r.id);
      let action = '';
      if (!isOwner && st === 'open') {
        const mine = myAppFor(p.id, r.id);
        if (filled >= r.needed)
          action = '<span class="role-count">Роль закрыта</span>';
        else if (mine && mine.status === 'accepted')
          action =
            '<button class="btn btn-green btn-sm" disabled>Вы в команде</button>';
        else if (mine)
          action =
            '<button class="btn btn-secondary btn-sm" disabled>Отклик отправлен</button>';
        else
          action = `<button class="btn btn-primary btn-sm" onclick="openApply('${p.id}','${r.id}')">Откликнуться</button>`;
      }
      return `<div class="role-row"><div class="role-info"><div class="role-name">${esc(r.title)}</div><div class="tags">${r.skills.map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</div></div><span class="role-count">Нанято <b>${filled}</b> из <b>${r.needed}</b></span>${action}</div>`;
    })
    .join('');
  const teamRow = `<div class="team-row"><span class="team-label">Команда:</span><div class="avatar-stack">${team.map((u) => `<div class="avatar" title="${esc(u.name)}">${esc(initials(u.name))}</div>`).join('')}</div><span class="role-count">${team.length} чел.</span>${member ? `<button class="btn btn-green btn-sm" onclick="openWorkspace('${p.id}')">Рабочая область</button>` : ''}</div>`;
  const ownerControls = isOwner
    ? `<button class="btn btn-secondary btn-sm" onclick="goIncoming()">Отклики: ${incoming}</button><button class="btn btn-secondary btn-sm" onclick="openProjectModal('${p.id}')">Редактировать</button>${st !== 'full' ? `<button class="btn btn-secondary btn-sm" onclick="toggleProjectStatus('${p.id}')">${p.status === 'open' ? 'Закрыть набор' : 'Открыть набор'}</button>` : ''}<button class="btn btn-danger btn-sm" onclick="confirmDeleteProject('${p.id}')">Удалить</button>`
    : '';
  return `<div class="proj-card">
        <div class="proj-top"><div class="proj-title">${esc(p.title)}</div><div class="proj-badges">${isOwner ? '<span class="badge b-owner">Ваш проект</span>' : ''}<span class="badge b-campus">${esc(p.campus)}</span><span class="badge b-type">${esc(p.type)}</span>${statusBadge}</div></div>
        <div class="proj-author">Автор: ${esc(author ? author.name : 'Неизвестно')}${author ? ' · ' + esc(roleLabel(author)) : ''}${author && !isOwner ? ` · <button class="link-btn" onclick="openDirectChat('${author.id}')">написать автору</button>` : ''}</div>
        <div class="proj-desc">${esc(p.desc)}</div>
        <div class="roles-title">Нужны в команду</div>${roles}${teamRow}
        <div class="proj-foot">${ownerControls}<span class="proj-date">Опубликован ${fmtDate(p.createdAt)}</span></div>
    </div>`;
}
function goIncoming() { // opens incoming applications tab
  respTab = 'incoming';
  switchTab('responses');
}
async function toggleProjectStatus(pid) { // opens or closes recruitment
  const p = projectById(pid);
  if (!p || p.authorId !== currentUser.id) return;
  p.status = p.status === 'open' ? 'closed' : 'open';
  await dbPut('projects', p);
  renderProjectsList();
  toast(p.status === 'open' ? 'Набор открыт' : 'Набор закрыт');
}

function openProjectModal(pid = null) { // create or edit project modal
  const p = pid ? projectById(pid) : null;
  openModal(`<div class="modal-head"><button class="modal-close" onclick="closeModal()">&times;</button><h3>${p ? 'Редактировать проект' : 'Новый проект'}</h3><div class="modal-sub">Проект увидят участники IT.Москва. После публикации на него откликнутся студенты.</div></div>
    <form onsubmit="return submitProjectForm(event,${p ? `'${p.id}'` : 'null'})"><div class="modal-body">
        <div class="field"><label>Название</label><input class="input" id="npTitle" value="${p ? esc(p.title) : ''}" required></div>
        <div class="field"><label>Краткое описание</label><textarea class="textarea" id="npDesc" required>${p ? esc(p.desc) : ''}</textarea></div>
        <div class="field"><label>Стек разработки (через запятую)</label><input class="input" id="npStack" value="${p ? esc((p.stack || []).join(', ')) : ''}" placeholder="Python, FastAPI, React, PostgreSQL, Figma"></div>
        <div class="field"><label>Полное описание (откроется команде после принятия)</label><textarea class="textarea" id="npFull" placeholder="Цели, этапы, архитектура, задачи">${p ? esc(p.fullDesc || '') : ''}</textarea></div>
        <div class="field"><label>Ссылка на репозиторий / макет</label><input class="input" id="npRepo" value="${p ? esc(p.repo || '') : ''}" placeholder="https://github.com/..."></div>
        <div class="field-row">
            <div class="field"><label>Формат</label><select class="select" id="npType">${['Учебный проект', 'Хакатон', 'Стартап', 'Исследование', 'Другое'].map((t) => `<option ${p && p.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
            <div class="field"><label>Корпус</label><select class="select" id="npCampus">${CAMPUSES.map((c) => `<option value="${esc(c)}" ${(p ? p.campus : currentUser.campus) === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
        </div>
        <div class="roles-title" style="margin-top:6px">Кого не хватает в команду</div>
        <div id="npRoles"></div>
        <button type="button" class="btn btn-secondary btn-sm" onclick="addRoleBlock()">Добавить роль</button>
    </div><div class="modal-footer"><button type="button" class="btn btn-secondary" onclick="closeModal()">Отмена</button><button type="submit" class="btn btn-primary">${p ? 'Сохранить' : 'Опубликовать'}</button></div></form>`);
  if (p)
    p.roles.forEach((r) => {
      const f = roleFilled(p.id, r.id);
      addRoleBlock({
        id: r.id,
        title: r.title,
        skills: r.skills,
        needed: r.needed,
        min: f,
        locked: f > 0,
      });
    });
  else addRoleBlock();
}
async function submitProjectForm(e, pid) { // // saves new or updated project
  e.preventDefault();
  const blocks = [...document.querySelectorAll('#npRoles .role-block')];
  const roles = blocks
    .map((b) => {
      const min = Number(b.dataset.min) || 1;
      return {
        id: b.dataset.rid || uid('r'),
        title: b.querySelector('.role-title').value.trim(),
        skills: parseList(b.querySelector('.role-skills').value),
        needed: Math.max(
          min,
          Math.min(10, Number(b.querySelector('.role-needed').value) || 1)
        ),
      };
    })
    .filter((r) => r.title);
  if (!roles.length) {
    toast('Добавьте хотя бы одну роль');
    return false;
  }
  const stack = parseList($('npStack').value),
    fullDesc = $('npFull').value.trim(),
    repo = $('npRepo').value.trim();
  if (pid) {
    const p = projectById(pid);
    if (!p || p.authorId !== currentUser.id) return false;
    Object.assign(p, {
      title: $('npTitle').value.trim(),
      desc: $('npDesc').value.trim(),
      type: $('npType').value,
      campus: $('npCampus').value,
      stack,
      fullDesc,
      repo,
      roles,
    });
    await dbPut('projects', p);
    toast('Проект обновлён');
  } else {
    const p = {
      id: uid('p'),
      authorId: currentUser.id,
      institution: INSTITUTION,
      campus: $('npCampus').value,
      type: $('npType').value,
      status: 'open',
      title: $('npTitle').value.trim(),
      desc: $('npDesc').value.trim(),
      stack,
      fullDesc,
      repo,
      roles,
      createdAt: new Date().toISOString(),
    };
    projects.unshift(p);
    await dbPut('projects', p);
    toast('Проект опубликован. Ждите откликов студентов');
    scheduleBotApplications(p);
  }
  closeModal();
  switchTab('projects');
  updateDbInfo();
  return false;
}

function addRoleBlock(data = null) { // adds role input block to form
  const d = data || {
    id: '',
    title: '',
    skills: [],
    needed: 1,
    min: 1,
    locked: false,
  };
  const div = document.createElement('div');
  div.className = 'role-block';
  div.dataset.rid = d.id || '';
  div.dataset.min = d.min || 1;
  div.innerHTML = `<div class="role-block-head"><span>${d.id ? 'Роль' : 'Новая роль'}</span>${d.locked ? '<span style="font-size:11px;color:var(--text-faint)">есть принятые участники</span>' : `<button type="button" class="link-btn" onclick="this.closest('.role-block').remove()">Удалить</button>`}</div>
    <div class="field"><label>Название роли</label><input class="input role-title" value="${esc(d.title)}" placeholder="Frontend-разработчик"></div>
    <div class="field-row"><div class="field"><label>Нужные навыки (через запятую)</label><input class="input role-skills" value="${esc((d.skills || []).join(', '))}" placeholder="JavaScript, HTML/CSS"></div>
    <div class="field field-narrow"><label>Человек</label><div class="stepper"><button type="button" class="stepper-btn" onclick="stepRole(this,-1)" aria-label="Уменьшить">&minus;</button><input class="input role-needed" type="number" min="${d.min || 1}" max="10" value="${d.needed || 1}"><button type="button" class="stepper-btn" onclick="stepRole(this,1)" aria-label="Увеличить">+</button></div></div></div>`;
  $('npRoles').appendChild(div);
  decorateButtons();
}

function stepRole(btn, delta) { // changes required people count within min/max
  const input = btn.parentElement.querySelector('.role-needed');
  const min = Number(input.min) || 1;
  const max = Number(input.max) || 10;
  input.value = Math.max(min, Math.min(max, (Number(input.value) || min) + delta));
}
function scheduleBotApplications(p) { // simulates bot responses after delay
  const bots = users.filter(
    (u) => u.id !== p.authorId && u.institution === INSTITUTION
  );
  let delay = 1800;
  p.roles.forEach((r) => {
    const cand =
      bots.find(
        (b) =>
          b.skills.some((s) => r.skills.includes(s)) &&
          !applications.some(
            (a) =>
              a.projectId === p.id &&
              a.roleId === r.id &&
              a.applicantId === b.id
          )
      ) ||
      bots.find(
        (b) =>
          !applications.some(
            (a) =>
              a.projectId === p.id &&
              a.roleId === r.id &&
              a.applicantId === b.id
          )
      );
    if (!cand) return;
    setTimeout(() => botApply(p.id, r.id, cand.id), delay);
    delay += 2300;
  });
}

async function botApply(pid, rid, bid) { // creates bot application and notifies owner
  const p = projectById(pid),
    r = p && p.roles.find((x) => x.id === rid),
    b = userById(bid);
  if (!p || !r || !b) return;
  if (roleFilled(pid, rid) >= r.needed) return;
  if (
    applications.some(
      (a) =>
        a.projectId === pid &&
        a.roleId === rid &&
        a.applicantId === bid &&
        a.status !== 'rejected'
    )
  )
    return;
  const sk = b.skills.join(', ');
  const letter = `Здравствуйте! Возьму на себя роль «${r.title}». Уверенно работаю с ${sk}. Есть учебные проекты по этому направлению, могу показать код и приступить на этой неделе. Готов(а) обсудить задачи в чате команды.`;
  const a = {
    id: uid('a'),
    type: 'apply',
    projectId: pid,
    roleId: rid,
    applicantId: bid,
    status: 'pending',
    letter,
    skills: b.skills,
    achievements: (b.achievements || []).join('; '),
    createdAt: new Date().toISOString(),
  };
  applications.unshift(a);
  await dbPut('applications', a);
  await notify(
    p.authorId,
    'application',
    `${b.name} откликнулся на роль «${r.title}» в проекте «${p.title}»`,
    { projectId: pid }
  );
  if (currentUser && currentUser.id === p.authorId) {
    toast(`Новый отклик: ${b.name} → ${r.title}`);
    refreshUI();
  }
}

function confirmDeleteProject(pid) { // delete confirmation modal
  const p = projectById(pid);
  if (!p) return;
  openModal(`<div class="modal-head"><button class="modal-close" onclick="closeModal()">&times;</button><h3>Удалить проект?</h3><div class="modal-sub">«${esc(p.title)}»</div></div>
    <div class="modal-body"><p style="font-size:14px;color:var(--text-muted)">Будут удалены отклики, приглашения, чат и уведомления по проекту. Личная переписка сохранится.</p></div>
    <div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Отмена</button><button class="btn btn-danger" onclick="deleteProject('${pid}')">Удалить</button></div>`);
}
async function deleteProject(pid) { // removes project and related data from IndexedDB
  projects = projects.filter((p) => p.id !== pid);
  await dbDel('projects', pid);
  for (const a of applications.filter((x) => x.projectId === pid))
    await dbDel('applications', a.id);
  applications = applications.filter((x) => x.projectId !== pid);
  for (const m of messages.filter((x) => x.projectId === pid))
    await dbDel('messages', m.id);
  messages = messages.filter((x) => x.projectId !== pid);
  for (const n of notifications.filter((x) => x.projectId === pid))
    await dbDel('notifications', n.id);
  notifications = notifications.filter((x) => x.projectId !== pid);
  closeModal();
  refreshUI();
  toast('Проект удалён');
}