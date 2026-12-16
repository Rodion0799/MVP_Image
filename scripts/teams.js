// teams and chat
function renderTeams() { // list of user commands
  const list = instProjects()
    .filter(isMember)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (!list.length) {
    $('teamsList').innerHTML = '<div class="empty"><h4>Вы пока не в команде</h4><p>Откликнитесь на проект или примите приглашение.</p><button class="btn btn-primary" onclick="switchTab(\'projects\')">Найти проект</button></div>';
    return;
  }
  $('teamsList').innerHTML = list
    .map((p) => {
      const team = teamOf(p);
      return `<div class="team-card"><div class="team-card-top"><div class="team-card-title">${esc(p.title)}</div><span class="badge b-campus">${esc(p.campus)}</span></div>
        <div class="team-card-role">Ваша роль: ${esc(myRoleIn(p))} · команда ${team.length} чел.</div>
        <div class="team-row"><div class="avatar-stack">${team.map((u) => `<div class="avatar" title="${esc(u.name)}">${esc(initials(u.name))}</div>`).join('')}</div>
        <button class="btn btn-green btn-sm" onclick="openWorkspace('${p.id}')">Рабочая область</button>
        <button class="btn btn-primary btn-sm" onclick="openChat('${p.id}')">Чат</button></div></div>`;
    }).join('');
}
function openChat(pid) { // project chat window
  const p = projectById(pid);
  if (!p || !isMember(p)) {
    toast('Чат доступен только команде');
    return;
  }
  openModal(`<div class="modal-head"><button class="modal-close" onclick="closeModal()">&times;</button><h3>Чат команды</h3><div class="modal-sub">${esc(p.title)} · ${teamOf(p).length} участников</div></div>
    <div class="modal-body"><div class="chat-box" id="chatMessages"></div>
    <div class="chat-input-row"><input class="input" id="chatInput" placeholder="Написать сообщение..." onkeydown="if(event.key==='Enter'){event.preventDefault();sendChat('${pid}')}"><button class="btn btn-primary" onclick="sendChat('${pid}')">Отправить</button></div></div>
    <div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Закрыть</button></div>`);
  renderChatMessages(pid);
  setTimeout(() => {
    const i = $('chatInput');
    if (i) i.focus();
  }, 50);
}
function renderChatMessages(pid) { // message history
  const box = $('chatMessages');
  if (!box) return;
  const list = messages
    .filter((m) => m.projectId === pid)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  box.innerHTML = list.length ? list.map((m) => {
          const u = userById(m.authorId);
          const mine = m.authorId === currentUser.id;
          return `<div class="chat-msg ${mine ? 'mine' : ''}"><div class="chat-meta">${esc(u ? u.name : 'Неизвестно')} · ${fmtTime(m.createdAt)}</div><div class="chat-bubble">${esc(m.text)}</div></div>`;
        }).join('') : '<div class="chat-empty">Сообщений пока нет. Напишите первым.</div>';
  box.scrollTop = box.scrollHeight;
}
async function sendChat(pid) { // saves the new message to an array and to IndexedDB
  const input = $('chatInput');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  const p = projectById(pid);
  if (!p || !isMember(p)) return;
  const m = {
    id: uid('m'),
    projectId: pid,
    authorId: currentUser.id,
    text,
    createdAt: new Date().toISOString(),
  };
  messages.push(m);
  await dbPut('messages', m);
  input.value = '';
  renderChatMessages(pid);
  updateDbInfo();
}