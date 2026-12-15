// ----- AUTH -----
$('tabLogin').addEventListener('click',()=>switchAuthTab('login'));
$('tabRegister').addEventListener('click',()=>switchAuthTab('register'));
function switchAuthTab(t){$('tabLogin').classList.toggle('active',t==='login');$('tabRegister').classList.toggle('active',t==='register');$('loginForm').classList.toggle('hidden',t!=='login');$('registerForm').classList.toggle('hidden',t!=='register');setGaze(0,false)}
document.querySelectorAll('input[name="regRole"]').forEach(r=>r.addEventListener('change',()=>{$('regCourseWrap').classList.toggle('hidden',document.querySelector('input[name="regRole"]:checked').value==='teacher')}));
$('loginForm').addEventListener('submit',e=>{
    e.preventDefault();
    const email=$('loginEmail').value.trim().toLowerCase();
    const u=users.find(x=>x.email.toLowerCase()===email&&x.password===$('loginPassword').value);
    if(!u){toast('Неверный email или пароль');return}
    currentUser=u;safeStorage.setItem('ct_session',u.id);enterApp();toast('С возвращением, '+u.name);
});
$('registerForm').addEventListener('submit',async e=>{
    e.preventDefault();
    const email=$('regEmail').value.trim().toLowerCase();
    if(users.some(x=>x.email.toLowerCase()===email)){toast('Этот email уже зарегистрирован');return}
    const role=document.querySelector('input[name="regRole"]:checked').value;
    const u={id:uid('u'),name:$('regName').value.trim(),email,password:$('regPassword').value,institution:INSTITUTION,campus:$('regCampus').value,role,course:role==='student'?Number($('regCourse').value):null,specialty:$('regSpecialty').value.trim(),skills:parseList($('regSkills').value),interests:parseList($('regInterests').value),achievements:[],about:''};
    if(!u.name){toast('Укажите имя');return}
    users.push(u);await dbPut('users',u);currentUser=u;safeStorage.setItem('ct_session',u.id);enterApp();toast('Аккаунт создан. Создайте проект — на него откликнутся студенты');
});
function logout(){safeStorage.removeItem('ct_session');currentUser=null;$('app').classList.remove('active');$('authScreen').classList.remove('hidden');$('loginForm').reset();switchAuthTab('login');window.scrollTo({top:0})}
function enterApp(){$('authScreen').classList.add('hidden');$('app').classList.add('active');renderUserPanel();switchTab('people');updateBadge();updateNotifBadge();updateDbInfo();window.scrollTo({top:0});updateDmBadge()}