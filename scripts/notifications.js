async function notify(userId, type, text, extra = {}) { // creates and saves notification
  const n = {
    id: uid('n'),
    userId,
    type,
    text,
    read: false,
    createdAt: new Date().toISOString(),
    ...extra,
  };
  notifications.push(n);
  await dbPut('notifications', n);
  if (currentUser && userId === currentUser.id) updateNotifBadge();
}
function openNotifications() { // opens user notifications modal
  const list = notifications.filter((n) => n.userId === currentUser.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  openModal(`<div class="modal-head"><button class="modal-close" onclick="closeModal()">&times;</button><h3>Уведомления</h3><div class="modal-sub">${list.filter((n) => !n.read).length} непрочитанных</div></div>
    <div class="modal-body">${list.length ? list.map((n) => `<button class="notif-item ${n.read ? 'read' : ''}" onclick="readNotif('${n.id}')"><div class="notif-text">${esc(n.text)}</div><div class="notif-time">${fmtTime(n.createdAt)}</div></button>`).join('') : '<div class="chat-empty">Уведомлений пока нет</div>'}</div>
    <div class="modal-footer"><button class="btn btn-secondary" onclick="markAllRead()">Прочитать все</button><button class="btn btn-secondary" onclick="closeModal()">Закрыть</button></div>`);
}
async function readNotif(id) { // marks notification read and navigates to target
  const n = notifications.find((x) => x.id === id);
  if (!n) return;
  n.read = true;
  await dbPut('notifications', n);
  updateNotifBadge();
  closeModal();
  if (n.type === 'dm') openDirectChat(n.dmWith);
  else if (n.type === 'application' || n.type === 'invite_accepted') goIncoming();
  else if (n.type === 'accepted') openWorkspace(n.projectId);
  else if (n.type === 'rejected') {
    respTab = 'outgoing';
    switchTab('responses');
  } else if (n.type === 'invite') {
    respTab = 'invites';
    switchTab('responses');
  } else switchTab('teams');
}
async function clearDmNotifications(userId) { // removes DM notifications from a specific person
  const toClear = notifications.filter(
    (n) => n.userId === currentUser.id && n.type === 'dm' && n.dmWith === userId
  );
  if (!toClear.length) return;
  for (const n of toClear) {
    try {
      await dbDel('notifications', n.id);
    } catch {}
  }
  const ids = new Set(toClear.map((n) => n.id));
  notifications = notifications.filter((n) => !ids.has(n.id));
  updateNotifBadge();
}
async function markAllRead() { // marks all user notifications as read
  for (const n of notifications.filter((x) => x.userId === currentUser.id && !x.read)) {
    n.read = true;
    await dbPut('notifications', n);
  }
  updateNotifBadge();
  openNotifications();
}