// people and filters
$('peopleSearch').addEventListener('input', (e) => { // search query filter
  filters.people.q = e.target.value;
  renderPeopleList();
});
$('peopleRoleFilter').addEventListener('change', (e) => { // role filter
  filters.people.role = e.target.value;
  renderPeopleList();
});
$('peopleCourseFilter').addEventListener('change', (e) => { // course filter
  filters.people.course = e.target.value;
  renderPeopleList();
});
$('peopleCampusFilter').addEventListener('change', (e) => { // campus filter
  filters.people.campus = e.target.value;
  renderPeopleList();
});
function renderPeople() { // renders stats, top interests and list
  const all = instUsers();
  $('peopleSub').textContent = INSTITUTION + ' · все корпуса';
  $('peopleCount').textContent = all.length;
  $('peopleStats').innerHTML = `<div class="stat"><div class="v">${all.length}</div><div class="l">участников в сети</div></div><div class="stat"><div class="v">${all.filter((u) => u.role === 'student').length}</div><div class="l">студентов</div></div><div class="stat"><div class="v">${all.filter((u) => u.role === 'teacher').length}</div><div class="l">преподавателей</div></div><div class="stat"><div class="v">${openRolesCount()}</div><div class="l">открытых ролей</div></div>`;
  const freq = {};
  all.forEach((u) => (u.interests || []).forEach((i) => {
        freq[i] = (freq[i] || 0) + 1;
    })
  );
  instInterests = Object.keys(freq)
    .sort((a, b) => freq[b] - freq[a] || a.localeCompare(b, 'ru'))
    .slice(0, 10);
  $('interestChips').innerHTML = instInterests.map((i, idx) => `<button class="chip ${filters.people.interest === i ? 'active' : ''}" onclick="toggleInterest(${idx})">${esc(i)}</button>`).join('') || '<span style="font-size:13px;color:var(--text-muted)">Пока нет интересов</span>';
  renderPeopleList();
}
function toggleInterest(idx) { // toggles interest chip filter
  const i = instInterests[idx];
  filters.people.interest = filters.people.interest === i ? '' : i;
  renderPeople();
}
function renderPeopleList() { // filters and renders user cards
  const f = filters.people, q = norm(f.q);
  const list = instUsers().filter((u) => {
    if (u.id === currentUser.id) return false;
    if (f.role && u.role !== f.role) return false;
    if (f.course && (u.role !== 'student' || String(u.course) !== f.course)) return false;
    if (f.campus && u.campus !== f.campus) return false;
    if (f.interest && !(u.interests || []).includes(f.interest)) return false;
    if (q) {
        const hay = norm([
          u.name,
          u.specialty,
          u.about,
          u.campus,
          ...(u.skills || []),
          ...(u.interests || []),
        ].join(' '));
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  if (!list.length) {
    $('peopleList').innerHTML = '<div class="empty"><h4>Никого не найдено</h4><p>Сбросьте фильтры или измените запрос.</p></div>';
    return;
  }
  const canInvite = myProjects().some((p) => projStatus(p) === 'open');
  $('peopleList').innerHTML = list.map((u) => `
        <div class="person-row">
            <div class="avatar">${esc(initials(u.name))}<span class="dot"></span></div>
            <div class="person-body">
                <div class="person-name">${esc(u.name)} <span class="badge ${u.role === 'teacher' ? 'b-teacher' : 'b-student'}">${u.role === 'teacher' ? 'ПРЕПОД' : 'СТУДЕНТ'}</span> <span class="badge b-campus">${esc(campusOf(u))}</span></div>
                <div class="person-meta">${esc(roleLabel(u))}${u.specialty ? ' · ' + esc(u.specialty) : ''}</div>
                ${u.about ? `<div class="person-about">${esc(u.about)}</div>` : ''}
                <div class="tags" style="margin-bottom:6px">${(u.skills || []).map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</div>
                <div class="tags">${(u.interests || []).map((s) => `<span class="tag tag-interest">${esc(s)}</span>`).join('')}</div>
            </div>
            <div class="person-side">
                <button class="btn btn-secondary btn-sm" onclick="openResume('${u.id}')">Резюме</button>
                <button class="btn btn-primary btn-sm" onclick="openDirectChat('${u.id}')">Написать</button>
                ${canInvite ? `<button class="btn btn-outline btn-sm" onclick="openInviteTo('${u.id}')">Пригласить</button>` : ''}
            </div>
        </div>`
    ).join('');
}
function openResume(userId) { // opens user resume modal
  const u = userById(userId);
  if (!u) return;
  openModal(`<div class="modal-head"><button class="modal-close" onclick="closeModal()">&times;</button><h3>${esc(u.name)}</h3><div class="modal-sub">${esc(roleLabel(u))} · ${esc(campusOf(u))}${u.specialty ? ' · ' + esc(u.specialty) : ''}</div></div>
    <div class="modal-body">
        ${u.about ? `<div class="resume-section"><div class="app-block-label">О себе</div><div style="font-size:14px;white-space:pre-line">${esc(u.about)}</div></div>` : ''}
        <div class="resume-section"><div class="app-block-label">Навыки</div><div class="tags">${(u.skills || []).map((s) => `<span class="tag">${esc(s)}</span>`).join('') || '—'}</div></div>
        <div class="resume-section"><div class="app-block-label">Интересы</div><div class="tags">${(u.interests || []).map((s) => `<span class="tag tag-interest">${esc(s)}</span>`).join('') || '—'}</div></div>
        <div class="resume-section"><div class="app-block-label">Достижения</div>${(u.achievements || []).length ? `<ul class="resume-list">${u.achievements.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : '—'}</div>
    </div><div class="modal-footer"><button class="btn btn-primary" onclick="closeModal();openDirectChat('${u.id}')">Написать сообщение</button><button class="btn btn-secondary" onclick="closeModal()">Закрыть</button></div>`);
}