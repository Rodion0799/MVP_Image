// 404 page behavior (relies on initVenom from venom.js)
function initNotFound() { // wires up the "back" button and button decorations
  initVenom();
  const back = document.getElementById('nfBack');
  if (!back) return;
  back.addEventListener('click', () => {
    if (history.length > 1) history.back();
    else location.href = '/'; // opened directly: nowhere to go back to
  });
}
initNotFound();
