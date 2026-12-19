/*expression (IIFE - Immediately Invoked Function Expression)*/
(async function init() {
  populateCampusSelects();
  initMonkey();
  initVenom();
  const me = await loadSession();
  if (me) {
    currentUser = me;
    await loadAll();
    enterApp();
  }
})();
