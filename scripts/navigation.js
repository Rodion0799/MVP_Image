// ----- NAV -----
document.querySelectorAll('.channel[data-tab]').forEach(ch=>ch.addEventListener('click',()=>switchTab(ch.dataset.tab)));
function switchTab(name){
    activeTab=name;
    document.querySelectorAll('.channel[data-tab]').forEach(c=>c.classList.toggle('active',c.dataset.tab===name));
    document.querySelectorAll('.section').forEach(s=>s.classList.toggle('active',s.id==='section-'+name));
    $('chName').textContent=CHANNELS[name].name;$('chTopic').textContent=CHANNELS[name].topic;
    if(name==='people')renderPeople();if(name==='projects')renderProjects();if(name==='teams')renderTeams();if(name==='responses')renderResponses();if(name==='profile')openProfile();if(name==='dialogs')renderDialogs();
    window.scrollTo({top:0,behavior:'smooth'});
}
function renderUserPanel(){$('userName').textContent=currentUser.name;$('userRole').textContent=roleLabel(currentUser)+' · '+campusOf(currentUser);$('userAvatar').innerHTML=esc(initials(currentUser.name))+'<span class="dot"></span>';$('railProfile').textContent=initials(currentUser.name)}
function updateBadge(){const n=incomingApps().filter(a=>a.status==='pending').length;$('respBadge').textContent=n;$('respBadge').classList.toggle('hidden',n===0)}
function updateNotifBadge(){const n=notifications.filter(x=>x.userId===currentUser.id&&!x.read).length;$('notifBadge').textContent=n;$('notifBadge').classList.toggle('hidden',n===0)}
function updateDbInfo(){if($('dbMode'))$('dbMode').textContent=LocalDB.mode;if($('dbCounts'))$('dbCounts').textContent=`${users.length} польз. · ${projects.length} проектов · ${applications.length} откликов`}
function refreshUI(){updateBadge();updateDmBadge();updateNotifBadge();updateDbInfo();if(activeTab==='people')renderPeople();else if(activeTab==='projects')renderProjects();else if(activeTab==='teams')renderTeams();else if(activeTab==='responses')renderResponses();else if(activeTab==='dialogs')renderDialogs()}
