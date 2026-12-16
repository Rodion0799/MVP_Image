function openWorkspace(pid) { // workspace team
  const p = projectById(pid);
  if (!p) return;
  if (!isMember(p)) {
    toast('Рабочая область доступна только команде');
    return;
  }
  const team = teamOf(p);
  const stack = projStack(p);
  const teamHTML = team.map((u) => {const role = u.id === p.authorId ? 'Автор проекта' : (applications.find((a) =>
                  a.projectId === p.id &&
                  a.applicantId === u.id &&
                  a.status === 'accepted') || {}).roleId;
      const r = p.roles.find((x) => x.id === role);
      return `<div class="ws-member">
            <div class="avatar">${esc(initials(u.name))}</div>
            <div style="flex:1">
                <div style="font-weight:600">${esc(u.name)}</div>
                <div class="r">${esc(u.id === p.authorId ? 'Автор проекта' : r ? r.title : 'Участник')} · ${esc(campusOf(u))}</div>
            </div>
            ${u.id !== currentUser.id ? `<button class="btn btn-secondary btn-sm" onclick="closeModal();openDirectChat('${u.id}')">Написать</button>` : ''}
        </div>`;
    })
    .join('');
  openModal(`<div class="modal-head"><button class="modal-close" onclick="closeModal()">&times;</button><h3>${esc(p.title)}</h3><div class="modal-sub">Рабочая область команды · ${esc(p.type)} · ${esc(p.campus)}</div></div>
    <div class="modal-body">
        <div class="ws-section"><div class="app-block-label">Стек разработки</div><div class="tags">${stack.map((s) => `<span class="tag tag-stack">${esc(s)}</span>`).join('') || '—'}</div></div>
        <div class="ws-section"><div class="app-block-label">Полное описание проекта</div><div class="ws-desc">${esc(p.fullDesc || p.desc)}</div></div>
        ${p.repo ? `<div class="ws-section"><div class="app-block-label">Репозиторий / макет</div><a href="${esc(p.repo)}" target="_blank" rel="noopener" style="color:var(--blurple);font-size:14px;word-break:break-all">${esc(p.repo)}</a></div>` : ''}
        <div class="ws-section"><div class="app-block-label">Команда (${team.length})</div><div class="ws-team">${teamHTML}</div></div>
        <div class="ws-section"><div class="app-block-label">Роли и набор</div>${p.roles.map((r) => `<div class="role-row" style="background:var(--embed)"><div class="role-info"><div class="role-name">${esc(r.title)}</div></div><span class="role-count">Нанято <b>${roleFilled(p.id, r.id)}</b> из <b>${r.needed}</b></span></div>`).join('')}</div>
    </div>
    <div class="modal-footer"><button class="btn btn-primary" onclick="closeModal();openChat('${p.id}')">Чат команды</button><button class="btn btn-secondary" onclick="closeModal()">Закрыть</button></div>`);
}