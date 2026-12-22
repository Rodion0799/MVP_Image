// project applications
function openApply(pid, rid) { // opens role application modal
  const p = projectById(pid),
    r = p && p.roles.find((x) => x.id === rid);
  if (!p || !r) return;
  openModal(`<div class="modal-head"><button class="modal-close" onclick="closeModal()">&times;</button><h3>Отклик: ${esc(r.title)}</h3><div class="modal-sub">Проект «${esc(p.title)}» · автор ${esc(userById(p.authorId)?.name || '')}</div></div>
    <form onsubmit="return submitApplication(event,'${p.id}','${r.id}')"><div class="modal-body">
        <div class="field"><label>Что вы умеете делать по этой роли</label><textarea class="textarea" id="apLetter" style="min-height:110px" placeholder="Какие задачи закроете, инструменты, опыт. Минимум 30 символов." required></textarea><div class="hint">Автор увидит этот текст и примет решение</div></div>
        <div class="field"><label>Навыки для роли (через запятую)</label><input class="input" id="apSkills" value="${esc((currentUser.skills || []).join(', '))}" required></div>
        <div class="field"><label>Достижения, опыт, ссылки</label><textarea class="textarea" id="apAch">${esc((currentUser.achievements || []).join('; '))}</textarea></div>
    </div><div class="modal-footer"><button type="button" class="btn btn-secondary" onclick="closeModal()">Отмена</button><button type="submit" class="btn btn-primary">Отправить отклик</button></div></form>`);
}

async function submitApplication(e, pid, rid) { // validates and saves application to сервер
  e.preventDefault();
  const p = projectById(pid),
    r = p && p.roles.find((x) => x.id === rid);
  if (!p || !r) return false;
  if (p.authorId === currentUser.id) {
    toast('Нельзя откликнуться на свой проект');
    return false;
  }
  if (projStatus(p) !== 'open') {
    toast('Набор закрыт');
    return false;
  }
  if (roleFilled(pid, rid) >= r.needed) {
    toast('Роль уже закрыта');
    return false;
  }
  if (myAppFor(pid, rid)) {
    toast('Вы уже откликались');
    return false;
  }
  const letter = $('apLetter').value.trim(),
    skills = parseList($('apSkills').value);
  if (letter.length < 30) {
    toast('Распишите подробнее (минимум 30 символов)');
    return false;
  }
  if (!skills.length) {
    toast('Укажите хотя бы один навык');
    return false;
  }
  const a = {
    id: uid('a'),
    type: 'apply',
    projectId: pid,
    roleId: rid,
    applicantId: currentUser.id,
    status: 'pending',
    letter,
    skills,
    achievements: $('apAch').value.trim(),
    createdAt: new Date().toISOString(),
  };
  applications.unshift(a);
  await dbPut('applications', a);
  await notify(
    p.authorId,
    'application',
    `${currentUser.name} откликнулся на роль «${r.title}»`,
    { projectId: pid }
  );
  closeModal();
  renderProjectsList();
  updateBadge();
  updateDbInfo();
  toast('Отклик отправлен. Автор скоро рассмотрит его');
  return false;
}
