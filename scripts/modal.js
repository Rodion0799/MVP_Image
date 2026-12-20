// modals and toast notifications
function openModal(html) { // renders HTML in modal and opens overlay
  $('modalBox').innerHTML = html;
  $('modalOverlay').classList.add('open');
  document.body.classList.add('modal-open');
  decorateButtons();
}
function closeModal() { // closes modal overlay and clears content
  $('modalOverlay').classList.remove('open');
  $('modalBox').innerHTML = '';
  document.body.classList.remove('modal-open');
  openDmWith = null;
}
$('modalOverlay').addEventListener('click', (e) => { // closes modal on backdrop click
  if (e.target === $('modalOverlay')) closeModal();
});
document.addEventListener('keydown', (e) => { // closes modal on Escape key
  if (e.key === 'Escape') {
    closeModal();
    openDmWith = null;
  }
});

let toastTimer = null;

function toast(msg) { // shows temporary toast notification
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  clearTimeout(toastTimer);
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  toastTimer = setTimeout(() => {
    t.classList.add('hide');
    setTimeout(() => t.remove(), 250);
  }, 3200);
}