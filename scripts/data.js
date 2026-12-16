// data export, reset and platform invite
function exportData() { // downloads all DB data as JSON backup
  const data = {
    exportedAt: new Date().toISOString(),
    institution: INSTITUTION,
    users,
    projects,
    applications,
    notifications,
    messages,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'skillteam-backup.json';
  a.click();
  URL.revokeObjectURL(a.href);
  toast('JSON выгружен');
}
function confirmReset() { // opens database reset confirmation modal
  openModal(`<div class="modal-head"><button class="modal-close" onclick="closeModal()">&times;</button><h3>Сбросить данные?</h3><div class="modal-sub">База будет очищена и заполнена заново</div></div>
    <div class="modal-body"><p style="font-size:14px;color:var(--text-muted)">Все пользователи, проекты, отклики и чаты вернутся к начальному состоянию.</p></div>
    <div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Отмена</button><button class="btn btn-danger" onclick="resetDemo()">Сбросить</button></div>`);
}
async function resetDemo() { // clears DB, logs out and reloads page
  for (const s of LocalDB.STORES) await LocalDB.clear(s);
  safeStorage.removeItem('ct_session');
  location.reload();
}

function inviteCode() { // generates short base36 hash from institution name
  let h = 0;
  const s = norm(INSTITUTION);
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h.toString(36).slice(0, 8);
}
function openInvite() { // opens modal with platform invite link
  const link = 'https://skill.team/invite/' + inviteCode();
  openModal(`<div class="modal-head"><button class="modal-close" onclick="closeModal()">&times;</button><h3>Пригласить людей</h3><div class="modal-sub">Студенты и преподаватели IT.Москва попадут в общую сеть</div></div>
    <div class="modal-body"><div class="field"><label>Ссылка-приглашение</label><div class="invite-row"><input class="input" id="inviteLink" readonly value="${esc(link)}"><button class="btn btn-primary" onclick="copyInvite()">Копировать</button></div><div class="hint">При регистрации человек выбирает корпус.</div></div></div>
    <div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Закрыть</button></div>`);
}
function copyInvite() { // copies invite link to clipboard with fallback
  const input = $('inviteLink');
  const done = () => toast('Ссылка скопирована');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(input.value).then(done)
      .catch(() => {
        input.select();
        try {
          document.execCommand('copy');
          done();
        } catch {
          toast('Скопируйте вручную');
        }
      });
  } else {
    input.select();
    try {
      document.execCommand('copy');
      done();
    } catch {
      toast('Скопируйте вручную');
    }
  }
}