(() => {
  const enhanced = new WeakMap();

  function sync(select) {
    const w = enhanced.get(select);
    if (!w) return;
    const opt = select.options[select.selectedIndex];
    w.label.textContent = opt ? opt.textContent : '';
    w.label.classList.toggle('is-placeholder', !opt || opt.value === '');
    w.menu.querySelectorAll('.select-option').forEach((b, i) => {
      const selected = !!(select.options[i] && select.options[i].selected);
      b.classList.toggle('is-selected', selected);
      b.setAttribute('aria-selected', selected ? 'true' : 'false');
    });
  }

  function setHolder(select, on) {
    const holder = select.closest('.field');
    if (holder) holder.classList.toggle('has-open-select', on);
  }

  function closeAll(except) {
    document.querySelectorAll('.select-wrap.is-open').forEach((w) => {
      if (w !== except) {
        w.classList.remove('is-open');
        const trigger = w.querySelector('.select-trigger');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
        const native = w.nextElementSibling;
        if (native && native.matches && native.matches('select.select-native')) setHolder(native, false);
      }
    });
  }

  function highlight(select) {
    const w = enhanced.get(select);
    if (!w) return;
    w.menu.querySelectorAll('.select-option').forEach((b, i) => {
      b.classList.toggle('is-active', i === w.active);
    });
    const active = w.menu.querySelector('.select-option.is-active');
    if (active) active.scrollIntoView({ block: 'nearest' });
  }

  function choose(select, index) {
    const opt = select.options[index];
    if (!opt) return;
    opt.selected = true;
    select.value = opt.value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    closeAll();
    const w = enhanced.get(select);
    if (w) w.trigger.focus();
  }

  function open(select) {
    const w = enhanced.get(select);
    if (!w) return;
    closeAll(w.wrap);
    w.wrap.classList.add('is-open');
    setHolder(select, true);
    w.trigger.setAttribute('aria-expanded', 'true');
    w.active = select.selectedIndex >= 0 ? select.selectedIndex : 0;
    highlight(select);
    const rect = w.trigger.getBoundingClientRect();
    const overflow = w.menu.offsetWidth - rect.width;
    w.wrap.classList.toggle('is-left', overflow > 0 && rect.right + overflow > window.innerWidth - 16);
  }

  function renderOptions(select) {
    const w = enhanced.get(select);
    if (!w) return;
    w.menu.innerHTML = '';
    if (!select.options.length) {
      w.menu.innerHTML = '<div class="select-empty">Нет вариантов</div>';
      return;
    }
    Array.from(select.options).forEach((opt, i) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'select-option';
      item.setAttribute('role', 'option');
      item.innerHTML = '<span class="select-option-text"></span><svg class="select-check" width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M5 12l5 5L20 7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      item.querySelector('.select-option-text').textContent = opt.textContent;
      item.addEventListener('click', () => choose(select, i));
      w.menu.appendChild(item);
    });
    sync(select);
  }

  function enhance(select) {
    if (!select || !select.classList.contains('select') || enhanced.has(select)) return;

    const wrap = document.createElement('div');
    wrap.className = 'select-wrap';
    if (select.id) wrap.dataset.select = select.id;

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');

    const label = document.createElement('span');
    label.className = 'select-value';
    const chevron = document.createElement('span');
    chevron.className = 'select-chevron';
    chevron.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    trigger.append(label, chevron);

    const menu = document.createElement('div');
    menu.className = 'select-menu';
    menu.setAttribute('role', 'listbox');

    wrap.append(trigger, menu);
    select.parentNode.insertBefore(wrap, select);
    select.classList.add('select-native');

    const state = { wrap, trigger, menu, label, active: 0 };
    enhanced.set(select, state);

    const fieldLabel = select.parentElement && select.parentElement.querySelector('label');
    if (fieldLabel) trigger.setAttribute('aria-label', fieldLabel.textContent.trim());
    else if (select.id) trigger.setAttribute('aria-label', select.id);

    trigger.addEventListener('click', () => {
      if (wrap.classList.contains('is-open')) closeAll();
      else open(select);
    });

    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!wrap.classList.contains('is-open')) {
          open(select);
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          choose(select, state.active);
          return;
        }
        const dir = e.key === 'ArrowDown' ? 1 : -1;
        const n = select.options.length || 1;
        state.active = (state.active + dir + n) % n;
        highlight(select);
      } else if (e.key === 'Escape' || e.key === 'Tab') {
        closeAll();
      }
    });

    select.addEventListener('change', () => sync(select));
    renderOptions(select);
  }

 
  const observer = new MutationObserver((records) => { // handles selects created later (modals) and options replaced via innerHTML
    const touched = new Set();
    records.forEach((r) => {
      if (r.type !== 'childList') return;
      r.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        if (node.matches && node.matches('select.select')) touched.add(node);
        if (node.querySelectorAll) node.querySelectorAll('select.select').forEach((s) => touched.add(s));
      });
      if (r.target.nodeType === 1 && r.target.matches && r.target.matches('select.select')) touched.add(r.target);
    });
    touched.forEach((s) => {
      if (enhanced.has(s)) renderOptions(s);
      else enhance(s);
    });
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  
  document.querySelectorAll('select.select').forEach(enhance); // selects already present when the script loads

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.select-wrap')) closeAll();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAll();
  });

  
  window.syncSelect = (sel) => sync(typeof sel === 'string' ? document.getElementById(sel) : sel); // public helper for programmatic value changes
})();
