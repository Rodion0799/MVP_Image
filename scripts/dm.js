const dmKeyOf = (a, b) => [a, b].sort().join('__'); // unique key for user pair
const myDms = () => messages.filter((m) => m.dmKey && (m.authorId === currentUser.id || m.recipientId === currentUser.id)); // all DMs involving current user
const dmWith = (id) => messages.filter((m) => m.dmKey === dmKeyOf(currentUser.id, id)).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); // sorted DM history with specific user
const dmUnread = () => myDms().filter((m) => m.recipientId === currentUser.id && !m.read).length; // counts total unread DMs for current user
const dmPartners = () => { // gets unique chat partners with their last message
  const map = new Map();
  myDms().forEach((m) => {
    const otherId = m.authorId === currentUser.id ? m.recipientId : m.authorId;
    if (!otherId) return;
    const prev = map.get(otherId);
    if (!prev || new Date(m.createdAt) > new Date(prev.last.createdAt))
      map.set(otherId, { last: m });
  });
  return [...map.entries()]
    .map(([id, { last }]) => ({ user: userById(id), last }))
    .filter((x) => x.user);
};

function updateDmBadge() { // updates unread DMs counter badge
  const n = dmUnread();
  const el = $('dmBadge');
  if (el) {
    el.textContent = n;
    el.classList.toggle('hidden', n === 0);
  }
}

function renderDialogs() { // renders list of active DM conversations
  const list = dmPartners().sort((a, b) => new Date(b.last.createdAt) - new Date(a.last.createdAt));
  if (!list.length) {
    $('dialogsList').innerHTML = '<div class="empty"><h4>Диалогов пока нет</h4><p>Напишите кому-нибудь из раздела «Люди».</p><button class="btn btn-primary" onclick="switchTab(\'people\')">Найти людей</button></div>';
    return;
  }
  $('dialogsList').innerHTML = list.map(({ user, last }) => {
      const unread = myDms().filter((m) => m.recipientId === currentUser.id && m.authorId === user.id && !m.read).length;
      return `<div class="dialog-row" onclick="openDirectChat('${user.id}')">
            <div class="avatar">${esc(initials(user.name))}</div>
            <div class="dialog-body">
                <div class="dialog-name">${esc(user.name)}</div>
                <div class="dialog-last">${esc(last.text)}</div>
            </div>
            <div class="dialog-meta">
                <div class="dialog-time">${fmtTime(last.createdAt)}</div>
                ${unread ? `<span class="dialog-unread">${unread}</span>` : ''}
            </div>
        </div>`;
    }).join('');
}

function openDirectChat(userId) { // opens DM modal and marks messages as read
  const u = userById(userId);
  if (!u) {
    toast('Пользователь не найден');
    return;
  }
  if (u.id === currentUser.id) {
    toast('Это ваш профиль');
    return;
  }
  openDmWith = userId;
  const toMark = messages.filter((m) => m.dmKey === dmKeyOf(currentUser.id, userId) && m.recipientId === currentUser.id && !m.read); // mark as read
  toMark.forEach((m) => {
    m.read = true;
    dbPut('messages', m);
  });
  updateDmBadge();
  openModal(`
        <div class="modal-head">
            <button class="modal-close" onclick="closeModal()">&times;</button>
            <h3>Чат с ${esc(u.name)}</h3>
            <div class="modal-sub">${esc(roleLabel(u))} · ${esc(campusOf(u))}</div>
        </div>
        <div class="modal-body">
            <div class="chat-box" id="chatMessages"></div>
            <div class="chat-input-row">
                <input class="input" id="chatInput" placeholder="Написать сообщение..."
                    onkeydown="if(event.key==='Enter'){event.preventDefault();sendDirect('${u.id}')}">
                <button class="btn btn-primary" onclick="sendDirect('${u.id}')">Отправить</button>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="closeModal()">Закрыть</button>
        </div>
    `);
  renderDirectMessages(u.id);
  setTimeout(() => {
    const i = $('chatInput');
    if (i) i.focus();
  }, 50);
}

function renderDirectMessages(userId) { // renders message bubbles in DM modal
  const box = $('chatMessages');
  if (!box) return;
  const list = dmWith(userId);
  box.innerHTML = list.length ? list.map((m) => {
          const u = userById(m.authorId),
          mine = m.authorId === currentUser.id;
          return `<div class="chat-msg ${mine ? 'mine' : ''}">
            <div class="chat-meta">${esc(u ? u.name : 'Неизвестно')} · ${fmtTime(m.createdAt)}</div>
            <div class="chat-bubble">${esc(m.text)}</div>
        </div>`;
        }).join('') : '<div class="chat-empty">Сообщений пока нет. Напишите первым.</div>';
  box.scrollTop = box.scrollHeight;
}

async function sendDirect(userId) { // saves new DM to IndexedDB and notifies recipient
  const input = $('chatInput');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  const other = userById(userId);
  if (!other) return;
  const dmKey = dmKeyOf(currentUser.id, userId);
  const m = {
    id: uid('m'),
    dmKey,
    authorId: currentUser.id,
    recipientId: userId,
    read: false,
    text,
    createdAt: new Date().toISOString(),
  };
  messages.push(m);
  await dbPut('messages', m);
  input.value = '';
  renderDirectMessages(userId);
  await notify(userId, 'dm', `${currentUser.name} написал вам: ${text.slice(0, 60)}${text.length > 60 ? '…' : ''}`, {dmWith: currentUser.id});
  scheduleDmReply(userId);
}

function scheduleDmReply(userId) { // simulates automatic bot reply in DM
  const key = dmKeyOf(currentUser.id, userId);
  const hasReply = messages.some((m) => m.dmKey === key && m.authorId === userId && Date.now() - new Date(m.createdAt).getTime() < 10000);
  if (hasReply) return;
  const delay = 2500 + Math.random() * 2000;
  setTimeout(async () => {
    if (!currentUser || currentUser.id === userId) return;
    const partner = userById(userId);
    if (!partner) return;
    const replies = [
      'Привет! Да, давай обсудим.',
      'Спасибо, что написал! Отвечу чуть позже.',
      'Интересно, расскажи подробнее.',
      'Ок, я свободен на этой неделе.',
    ];
    const text = replies[Math.floor(Math.random() * replies.length)];
    const m = {
      id: uid('m'),
      dmKey: key,
      authorId: userId,
      recipientId: currentUser.id,
      read: false,
      text,
      createdAt: new Date().toISOString(),
    };
    messages.push(m);
    await dbPut('messages', m);
    if (openDmWith === userId) renderDirectMessages(userId);
    updateDmBadge();
  }, delay);
}