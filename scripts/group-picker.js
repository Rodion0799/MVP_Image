// group picker: only codes from the college registry can be selected
(() => {
  const input = $('regGroup');
  if (!input || !input.parentNode || input.dataset.groupPicker) return;
  input.dataset.groupPicker = '1';
  input.placeholder = 'Например: 1РУП-4';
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
    matches = q ? GROUPS.filter((g) => norm(g).includes(q)).slice(0, 10) : GROUPS.slice(0, 10);
    active = -1;
    if (!matches.length) {
      close();
      return;
    }
    list.innerHTML = matches
      .map((g, i) => `<button type="button" class="skill-option" data-i="${i}">${esc(g)}</button>`)
      .join('');
    list.classList.add('open');
  }

  function pick(i) {
    const group = matches[i];
    if (!group) return;
    input.value = group;
    close();
    const info = parseGroup(group);
    toast(`${info.course} курс · ${info.specialty}`);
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