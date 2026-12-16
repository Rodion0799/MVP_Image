/*expression (IIFE - Immediately Invoked Function Expression)*/
(async function init() { // entry point
  populateCampusSelects();
  initMonkey();
  initVenom();
  await LocalDB.open();
  await loadAll();
  const sid = safeStorage.getItem('ct_session');
  const u = sid && userById(sid);
  if (u) {
    currentUser = u;
    enterApp();
  }
})();