(() => { // custom validation hints instead of the browser's native bubbles
  let tip = null,
    tipFor = null,
    tipVisual = null;

  function hide() {
    if (tip) tip.remove();
    if (tipVisual) tipVisual.classList.remove('has-tip');
    tip = null;
    tipFor = null;
    tipVisual = null;
  }

  function positionTip() {
    if (!tip || !tipFor) return;
    const rect = (tipVisual || tipFor).getBoundingClientRect();
    const width = tip.offsetWidth;
    let left = rect.left + rect.width / 2 - width / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    tip.style.left = left + 'px';
    tip.style.top = Math.max(8, rect.top - tip.offsetHeight - 10) + 'px';
    tip.style.setProperty('--arrow-x', Math.max(14, Math.min(rect.left + rect.width / 2 - left, width - 14)) + 'px');
  }

  function show(field) {
    hide();
    const visual = field.matches('select.select-native')
      ? field.previousElementSibling?.querySelector('.select-trigger')
      : field;

    tip = document.createElement('div');
    tip.className = 'field-tip';
    tip.innerHTML = '<span class="field-tip-icon">!</span><span class="field-tip-text"></span>';
    tip.querySelector('.field-tip-text').textContent = field.validationMessage || 'Проверьте поле';
    document.body.appendChild(tip);

    if (visual) visual.classList.add('has-tip');
    tipFor = field;
    tipVisual = visual;

    const rect = (visual || field).getBoundingClientRect();
    if (rect.top < 8 || rect.bottom > window.innerHeight) {
      (visual || field).scrollIntoView({ block: 'center' });
    }
    positionTip();
  }

  
  document.addEventListener('invalid', (e) => { // 'invalid' does not bubble, so listen in the capture phase
      const target = e.target;
      if (!target.matches || !target.matches('input, textarea, select')) return;
      e.preventDefault(); // suppress the native browser bubble
      show(target);
    },
    true
  );

  document.addEventListener('input', (e) => {
    if (tipFor && (e.target === tipFor || e.target.closest?.('.field') === tipFor.closest?.('.field'))) hide();
  }, true);
  document.addEventListener('change', (e) => {
    if (tipFor && e.target === tipFor) hide();
  }, true);
  document.addEventListener('click', (e) => {
    if (tip && !tip.contains(e.target)) hide();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hide();
  });
  window.addEventListener('scroll', () => { if (tipFor) positionTip(); }, true);
  window.addEventListener('resize', hide);
})();
