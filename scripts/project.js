// ----- PROJECTS -----
$('projectSearch').addEventListener('input',e=>{filters.projects.q=e.target.value;renderProjectsList()});
$('projCampusFilter').addEventListener('change',e=>{filters.projects.campus=e.target.value;renderProjectsList()});
$('projOpenOnly').addEventListener('change',e=>{filters.projects.openOnly=e.target.checked;renderProjectsList()});
function renderProjects(){$('projectsSub').textContent=INSTITUTION+' · все корпуса';renderProjectsList()}
function renderProjectsList(){
    const q=norm(filters.projects.q);let list=instProjects();
    if(filters.projects.campus)list=list.filter(p=>p.campus===filters.projects.campus);
    if(filters.projects.openOnly)list=list.filter(p=>projStatus(p)==='open');
    if(q)list=list.filter(p=>{const a=userById(p.authorId);const hay=norm([p.title,p.desc,p.type,p.campus,a?a.name:'',...p.roles.map(r=>r.title+' '+r.skills.join(' '))].join(' '));return hay.includes(q)});
    list=[...list].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
    if(!list.length){$('projectsList').innerHTML='<div class="empty"><h4>Проектов не найдено</h4><p>Создайте первый проект — на него откликнутся студенты.</p><button class="btn btn-primary" onclick="openProjectModal()">Создать проект</button></div>';return}
    $('projectsList').innerHTML=list.map(projectCard).join('');
}
function projectCard(p){
    const author=userById(p.authorId),isOwner=p.authorId===currentUser.id,st=projStatus(p),member=isMember(p);
    const statusBadge=st==='open'?'<span class="badge b-open">Набор открыт</span>':st==='full'?'<span class="badge b-full">Команда набрана</span>':'<span class="badge b-closed">Набор закрыт</span>';
    const incoming=applications.filter(a=>a.projectId===p.id&&applyType(a)==='apply'&&a.status==='pending').length;
    const team=teamOf(p);
    const roles=p.roles.map(r=>{
        const filled=roleFilled(p.id,r.id);let action='';
        if(!isOwner&&st==='open'){
            const mine=myAppFor(p.id,r.id);
            if(filled>=r.needed)action='<span class="role-count">Роль закрыта</span>';
            else if(mine&&mine.status==='accepted')action='<button class="btn btn-green btn-sm" disabled>Вы в команде</button>';
            else if(mine)action='<button class="btn btn-secondary btn-sm" disabled>Отклик отправлен</button>';
            else action=`<button class="btn btn-primary btn-sm" onclick="openApply('${p.id}','${r.id}')">Откликнуться</button>`;
        }
        return `<div class="role-row"><div class="role-info"><div class="role-name">${esc(r.title)}</div><div class="tags">${r.skills.map(s=>`<span class="tag">${esc(s)}</span>`).join('')}</div></div><span class="role-count">Нанято <b>${filled}</b> из <b>${r.needed}</b></span>${action}</div>`;
    }).join('');
    const teamRow=`<div class="team-row"><span class="team-label">Команда:</span><div class="avatar-stack">${team.map(u=>`<div class="avatar" title="${esc(u.name)}">${esc(initials(u.name))}</div>`).join('')}</div><span class="role-count">${team.length} чел.</span>${member?`<button class="btn btn-green btn-sm" onclick="openWorkspace('${p.id}')">Рабочая область</button>`:''}</div>`;
    const ownerControls=isOwner?`<button class="btn btn-secondary btn-sm" onclick="goIncoming()">Отклики: ${incoming}</button><button class="btn btn-secondary btn-sm" onclick="openProjectModal('${p.id}')">Редактировать</button>${st!=='full'?`<button class="btn btn-secondary btn-sm" onclick="toggleProjectStatus('${p.id}')">${p.status==='open'?'Закрыть набор':'Открыть набор'}</button>`:''}<button class="btn btn-danger btn-sm" onclick="confirmDeleteProject('${p.id}')">Удалить</button>`:'';
    return `<div class="proj-card">
        <div class="proj-top"><div class="proj-title">${esc(p.title)}</div><div class="proj-badges">${isOwner?'<span class="badge b-owner">Ваш проект</span>':''}<span class="badge b-campus">${esc(p.campus)}</span><span class="badge b-type">${esc(p.type)}</span>${statusBadge}</div></div>
        <div class="proj-author">Автор: ${esc(author?author.name:'Неизвестно')}${author?' · '+esc(roleLabel(author)):''}</div>${author&&!isOwner?` · <button class="link-btn" onclick="openDirectChat('${author.id}')">написать автору</button>`:''}
        <div class="proj-desc">${esc(p.desc)}</div>
        <div class="roles-title">Нужны в команду</div>${roles}${teamRow}
        <div class="proj-foot">${ownerControls}<span class="proj-date">Опубликован ${fmtDate(p.createdAt)}</span></div>
    </div>`;
}
function goIncoming(){respTab='incoming';switchTab('responses')}
async function toggleProjectStatus(pid){const p=projectById(pid);if(!p||p.authorId!==currentUser.id)return;p.status=p.status==='open'?'closed':'open';await dbPut('projects',p);renderProjectsList();toast(p.status==='open'?'Набор открыт':'Набор закрыт')}

/* RECONSTRUCTED — в исходнике секция была повреждена на `'sn;` */
function openProjectModal(pid=null){
    const p=pid?projectById(pid):null;
    openModal(`<div class="modal-head"><button class="modal-close" onclick="closeModal()">&times;</button><h3>${p?'Редактировать проект':'Новый проект'}</h3><div class="modal-sub">Проект увидят участники IT.Москва. После публикации на него откликнутся студенты.</div></div>
    <form onsubmit="return submitProjectForm(event,${p?`'${p.id}'`:'null'})"><div class="modal-body">
        <div class="field"><label>Название</label><input class="input" id="npTitle" value="${p?esc(p.title):''}" required></div>
        <div class="field"><label>Краткое описание</label><textarea class="textarea" id="npDesc" required>${p?esc(p.desc):''}</textarea></div>
        <div class="field"><label>Стек разработки (через запятую)</label><input class="input" id="npStack" value="${p?esc((p.stack||[]).join(', ')):''}" placeholder="Python, FastAPI, React, PostgreSQL, Figma"></div>
        <div class="field"><label>Полное описание (откроется команде после принятия)</label><textarea class="textarea" id="npFull" placeholder="Цели, этапы, архитектура, задачи">${p?esc(p.fullDesc||''):''}</textarea></div>
        <div class="field"><label>Ссылка на репозиторий / макет</label><input class="input" id="npRepo" value="${p?esc(p.repo||''):''}" placeholder="https://github.com/..."></div>
        <div class="field-row">
            <div class="field"><label>Формат</label><select class="select" id="npType">${['Учебный проект','Хакатон','Стартап','Исследование','Другое'].map(t=>`<option ${p&&p.type===t?'selected':''}>${esc(t)}</option>`).join('')}</select></div>
            <div class="field"><label>Корпус</label><select class="select" id="npCampus">${CAMPUSES.map(c=>`<option ${p&&p.campus===c?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
        </div>
        <div class="field"><label>Роли (название|навыки через запятую|сколько нужно — по одной на строку)</label><textarea class="textarea" id="npRoles" placeholder="Frontend-разработчик|JavaScript, React|1&#10;UI-дизайнер|Figma, UI/UX|1">${p?p.roles.map(r=>`${r.title}|${r.skills.join(', ')}|${r.needed}`).join('\n'):''}</textarea></div>
    </div><div class="modal-footer"><button type="button" class="btn btn-secondary" onclick="closeModal()">Отмена</button><button type="submit" class="btn btn-primary">${p?'Сохранить':'Опубликовать'}</button></div></form>`);
}
async function submitProjectForm(e,pid){
    e.preventDefault();
    const title=$('npTitle').value.trim(),desc=$('npDesc').value.trim();
    const stack=parseList($('npStack').value),fullDesc=$('npFull').value.trim(),repo=$('npRepo').value.trim();
    const type=$('npType').value,campus=$('npCampus').value;
    if(title.length<3){toast('Название слишком короткое');return false}
    if(desc.length<10){toast('Опишите проект подробнее');return false}
    const rolesLines=$('npRoles').value.split(/\n/).map(l=>l.trim()).filter(Boolean);
    if(!rolesLines.length){toast('Добавьте хотя бы одну роль');return false}
    const roles=rolesLines.map((line,i)=>{
        const [t,sk,n]=line.split('|').map(x=>(x||'').trim());
        return {id:uid('r'),title:t||`Роль ${i+1}`,skills:parseList(sk),needed:Math.max(1,Number(n)||1)};
    });
    if(pid){
        const p=projectById(pid);if(!p||p.authorId!==currentUser.id){toast('Нет прав');return false}
        Object.assign(p,{title,desc,stack,fullDesc,repo,type,campus,roles});
        await dbPut('projects',p);closeModal();renderProjectsList();toast('Проект обновлён');
    }else{
        const p={id:uid('p'),authorId:currentUser.id,institution:INSTITUTION,campus,type,status:'open',title,desc,fullDesc,stack,repo,roles,createdAt:new Date().toISOString()};
        projects.push(p);await dbPut('projects',p);closeModal();renderProjectsList();updateDbInfo();toast('Проект опубликован');
    }
    return false;
}
/* /RECONSTRUCTED */

async function botApply(pid,rid,bid){
    const p=projectById(pid),r=p&&p.roles.find(x=>x.id===rid),b=userById(bid);
    if(!p||!r||!b)return;
    if(roleFilled(pid,rid)>=r.needed)return;
    if(applications.some(a=>a.projectId===pid&&a.roleId===rid&&a.applicantId===bid&&a.status!=='rejected'))return;
    const sk=b.skills.join(', ');
    const letter=`Здравствуйте! Возьму на себя роль «${r.title}». Уверенно работаю с ${sk}. Есть учебные проекты по этому направлению, могу показать код и приступить на этой неделе. Готов(а) обсудить задачи в чате команды.`;
    const a={id:uid('a'),type:'apply',projectId:pid,roleId:rid,applicantId:bid,status:'pending',letter,skills:b.skills,achievements:(b.achievements||[]).join('; '),createdAt:new Date().toISOString()};
    applications.unshift(a);await dbPut('applications',a);
    await notify(p.authorId,'application',`${b.name} откликнулся на роль «${r.title}» в проекте «${p.title}»`,{projectId:pid});
    if(currentUser&&currentUser.id===p.authorId){toast(`Новый отклик: ${b.name} → ${r.title}`);refreshUI()}
}

function confirmDeleteProject(pid){
    const p=projectById(pid);if(!p)return;
    openModal(`<div class="modal-head"><button class="modal-close" onclick="closeModal()">&times;</button><h3>Удалить проект?</h3><div class="modal-sub">«${esc(p.title)}»</div></div>
    <div class="modal-body"><p style="font-size:14px;color:var(--text-muted)">Будут удалены отклики, приглашения, чат и уведомления по проекту. Действие необратимо.</p></div>
    <div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Отмена</button><button class="btn btn-danger" onclick="deleteProject('${pid}')">Удалить</button></div>`);
}
async function deleteProject(pid){
    projects=projects.filter(p=>p.id!==pid);await dbDel('projects',pid);
    for(const a of applications.filter(x=>x.projectId===pid))await dbDel('applications',a.id);
    applications=applications.filter(x=>x.projectId!==pid);
    for(const m of messages.filter(x=>x.projectId===pid))await dbDel('messages',m.id);
    messages=messages.filter(x=>x.projectId!==pid);
    for(const n of notifications.filter(x=>x.projectId===pid))await dbDel('notifications',n.id);
    notifications=notifications.filter(x=>x.projectId!==pid);
    closeModal();refreshUI();toast('Проект удалён');
}