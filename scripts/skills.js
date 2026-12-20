// IT skills combobox: only values from IT_SKILLS can be added
(() => {
  const input = $('pfSkillInput');
  if (!input || !input.parentNode || input.dataset.skillCombo) return;
  input.dataset.skillCombo = '1';
  input.placeholder = 'Начните вводить навык...';
  input.setAttribute('autocomplete', 'off');

  const wrap = document.createElement('div');
  wrap.className = 'skill-combo';
  input.parentNode.insertBefore(wrap, input);
  wrap.appendChild(input);
  const list = document.createElement('div');
  list.className = 'skill-suggest';
  wrap.appendChild(list);

  let matches = [];
  let active = -1;
  const norm = (s) => s.toLowerCase();

  function close() {
    list.classList.remove('open');
    active = -1;
  }

  function render() {
    const q = norm(input.value.trim());
    matches = q ? IT_SKILLS.filter((s) => norm(s).includes(q)).slice(0, 8) : [];
    active = -1;
    if (!matches.length) {
      close();
      return;
    }
    list.innerHTML = matches
      .map((s, i) => `<button type="button" class="skill-option" data-i="${i}">${esc(s)}</button>`)
      .join('');
    list.classList.add('open');
  }

  function pick(i) {
    const skill = matches[i];
    if (!skill) return;
    input.value = skill;
    close();
    addDraftTag('skills');
  }

  input.addEventListener('input', render);
  input.addEventListener('focus', render);
  input.addEventListener('blur', () => setTimeout(close, 150));
  input.addEventListener('keydown', (e) => {
    if (!list.classList.contains('open')) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const dir = e.key === 'ArrowDown' ? 1 : -1;
      active = (active + dir + matches.length) % matches.length;
      list.querySelectorAll('.skill-option').forEach((b, i) => b.classList.toggle('is-active', i === active));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pick(active >= 0 ? active : 0);
    } else if (e.key === 'Escape') {
      close();
    }
  });
  list.addEventListener('mousedown', (e) => {
    const option = e.target.closest('.skill-option');
    if (!option) return;
    e.preventDefault();
    pick(Number(option.dataset.i));
  });
  document.addEventListener('mousedown', (e) => {
    if (!input.contains(e.target) && !e.target.closest('.skill-option')) close();
  });
})();
