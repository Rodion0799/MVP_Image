// live updates: server-sent events trigger a silent state refresh
let liveSource = null;
let liveTimer = null;

function startRealtime() {
  if (liveSource || typeof EventSource === 'undefined') return;
  liveSource = new EventSource('/api/events');

  liveSource.onmessage = () => {
    clearTimeout(liveTimer);
    liveTimer = setTimeout(async () => {
      try {
        await loadAll();
        if (currentUser) currentUser = userById(currentUser.id) || currentUser;
        if (typeof refreshUI === 'function') refreshUI();
        if (openDmWith && typeof renderDirectMessages === 'function') {
          const key = dmKeyOf(currentUser.id, openDmWith);
          const unread = messages.filter(
            (m) => m.dmKey === key && m.recipientId === currentUser.id && !m.read
          );
          for (const m of unread) {
            m.read = true;
            try {
              await dbPut('messages', m);
            } catch {}
          }
          renderDirectMessages(openDmWith);
          updateDmBadge();
        }
      } catch (err) {
        // EventSource reconnects automatically; ignore transient failures
      }
    }, 250);
  };
}

function stopRealtime() {
  if (liveSource) {
    liveSource.close();
    liveSource = null;
  }
  clearTimeout(liveTimer);
  liveTimer = null;
}
