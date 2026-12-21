function openProfile() { // clones user into draft and fills form
  profileDraft = JSON.parse(JSON.stringify(currentUser));
  $('pfName').value = profileDraft.name;
  $('pfGroup').value = profileDraft.group || '';
  $('pfCourse').value = `${profileDraft.course || ''} курс`;
  $('pfSpecialty').value = profileDraft.specialty || '';
  $('pfAbout').value = profileDraft.about || '';
  $('pfCampus').value = profileDraft.campus || '';
  if (window.syncSelect) syncSelect('pfCampus');
  const teacher = profileDraft.role === 'teacher';
  $('pfGroupWrap').classList.toggle('hidden', teacher);
  $('pfCourseWrap').classList.toggle('hidden', teacher);
  $('pfSpecialtyWrap').classList.toggle('hidden', teacher);
  renderDraftTags();
  updateDbInfo();
}
function renderDraftTags() { // renders skills, interests and achievements tags
  const map = {
    skills: 'pfSkills',
    interests: 'pfInterests',
    achievements: 'pfAchievements',
  };
  Object.entries(map).forEach(([kind, id]) => {$(id).innerHTML = (profileDraft[kind] || []).map((t, i) =>
            `<span class="tag-rm">${esc(t)}<button onclick="removeDraftTag('${kind}',
            ${i})">&times;</button></span>`).join('') || '<span style="font-size:12px;color:var(--text-muted)">Пока пусто</span>';
  });
  updateCompleteness();
}
async function persistDraft() { // saves profile draft to the server
  const u = userById(currentUser.id);
  if (!u) return;
  Object.assign(u, profileDraft);
  currentUser = u;
  try {
    await dbPut('users', u);
  } catch (err) {
    toast(err.message);
  }
}
async function addDraftTag(kind) { // adds new tag to profile draft
  const inputId = {
    skills: 'pfSkillInput',
    interests: 'pfInterestInput',
    achievements: 'pfAchInput',
  }[kind];
  let v = $(inputId).value.trim();
  if (!v) return;
  if (kind === 'skills') {
    const exact = IT_SKILLS.find((s) => s.toLowerCase() === v.toLowerCase());
    if (!exact) {
      toast('Выберите навык из списка');
      return;
    }
    v = exact;
  }
  if (!profileDraft[kind]) profileDraft[kind] = [];
  if (!profileDraft[kind].includes(v)) profileDraft[kind].push(v);
  $(inputId).value = '';
  renderDraftTags();
  await persistDraft();
}
async function removeDraftTag(kind, i) { // removes tag from profile draft
  profileDraft[kind].splice(i, 1);
  renderDraftTags();
  await persistDraft();
}[
  ['pfSkillInput', 'skills'],
  ['pfInterestInput', 'interests'],
  ['pfAchInput', 'achievements'],
].forEach(([id, kind]) => $(id).addEventListener('keydown', (e) => { // add tag on Enter key
    if (e.key === 'Enter') {
      e.preventDefault();
      if (kind !== 'skills') addDraftTag(kind);
    }
  })
);
function updateCompleteness() { // calculates and updates profile progress bar
  const d = profileDraft;
  const checks = [
    d.about,
    (d.skills || []).length,
    (d.interests || []).length,
    (d.achievements || []).length,
  ];
  if (d.role !== 'teacher') checks.push(d.specialty);
  const pct = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  $('progressPct').textContent = pct + '%';
  $('progressFill').style.width = pct + '%';
}
async function saveProfile() { // saves profile changes to user and сервер
  const name = $('pfName').value.trim();
  if (!name) {
    toast('Укажите имя');
    return;
  }
  const info = profileDraft.group ? parseGroup(profileDraft.group) : null;
  Object.assign(profileDraft, {
    name,
    campus: $('pfCampus').value,
    about: $('pfAbout').value.trim(),
    ...(info ? { course: info.course, specialty: info.specialty } : {}),
  });
  const u = userById(currentUser.id);
  Object.assign(u, profileDraft);
  currentUser = u;
  await dbPut('users', u);
  renderUserPanel();
  updateDbInfo();
  toast('Резюме сохранено');
}