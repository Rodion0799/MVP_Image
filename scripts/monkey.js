function setGaze(len, active) { // moves SVG pupils based on input length
  const max = 14, range = 5.5;
  const x = active ? (Math.min(len, max) / max) * range : 0;
  const y = active ? 1.6 : 0;
  const L = $('pupilL'), R = $('pupilR');
  if (L) L.setAttribute('transform', `translate(${x} ${y})`);
  if (R) R.setAttribute('transform', `translate(${x} ${y})`);
}
function initMonkey() { // binds gaze tracking to auth inputs
  ['loginEmail', 'loginPassword', 'regName', 'regEmail', 'regPassword'].forEach((id) => {
      const el = $(id);
      if (!el) return;
      const upd = () => setGaze(el.value.length, true);
      el.addEventListener('input', upd);
      el.addEventListener('focus', upd);
      el.addEventListener('blur', () => setGaze(0, false));
    }
  );
}