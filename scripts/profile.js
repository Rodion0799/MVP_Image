function openProfile() { // clones user into draft and fills form
  profileDraft = JSON.parse(JSON.stringify(currentUser));
  $('pfName').value = profileDraft.name;
  $('pfInstitution').value = INSTITUTION;
  $('pfSpecialty').value = profileDraft.specialty || '';
  $('pfAbout').value = profileDraft.about || '';
  $('pfCampus').value = profileDraft.campus || CAMPUSES[0];
  if (window.syncSelect) syncSelect('pfCampus');
  $('pfCourseWrap').classList.toggle('hidden', profileDraft.role === 'teacher');
  if (profileDraft.role === 'student') {
    $('pfCourse').value = String(profileDraft.course || 1);
    if (window.syncSelect) syncSelect('pfCourse');
  }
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
function addDraftTag(kind) { // adds new tag to profile draft
  const inputId = {
    skills: 'pfSkillInput',
    interests: 'pfInterestInput',
    achievements: 'pfAchInput',
  }[kind];
  const v = $(inputId).value.trim();
  if (!v) return;
  if (!profileDraft[kind]) profileDraft[kind] = [];
  if (!profileDraft[kind].includes(v)) profileDraft[kind].push(v);
  $(inputId).value = '';
  renderDraftTags();
}
function removeDraftTag(kind, i) { // removes tag from profile draft
  profileDraft[kind].splice(i, 1);
  renderDraftTags();
}[
  ['pfSkillInput', 'skills'],
  ['pfInterestInput', 'interests'],
  ['pfAchInput', 'achievements'],
].forEach(([id, kind]) => $(id).addEventListener('keydown', (e) => { // add tag on Enter key
    if (e.key === 'Enter') {
      e.preventDefault();
      addDraftTag(kind);
    }
  })
);
function updateCompleteness() { // calculates and updates profile progress bar
  const d = profileDraft;
  const checks = [
    d.about,
    d.specialty,
    (d.skills || []).length,
    (d.interests || []).length,
    (d.achievements || []).length,
  ];
  const pct = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  $('progressPct').textContent = pct + '%';
  $('progressFill').style.width = pct + '%';
}
async function saveProfile() { // saves profile changes to user and IndexedDB
  const name = $('pfName').value.trim();
  if (!name) {
    toast('Укажите имя');
    return;
  }
  Object.assign(profileDraft, {
    name,
    institution: INSTITUTION,
    campus: $('pfCampus').value,
    specialty: $('pfSpecialty').value.trim(),
    about: $('pfAbout').value.trim(),
  });
  if (profileDraft.role === 'student') profileDraft.course = Number($('pfCourse').value);
  const u = userById(currentUser.id);
  Object.assign(u, profileDraft);
  currentUser = u;
  await dbPut('users', u);
  renderUserPanel();
  updateDbInfo();
  toast('Резюме сохранено');
}