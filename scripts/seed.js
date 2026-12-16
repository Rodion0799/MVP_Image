// fake data
async function seedData() { // create fake data
    const now = Date.now(), day=86400000;
    users = [
        {id:'u1',name:'Иван Соколов',email:'ivan@demo.ru',password:'demo123',institution:INSTITUTION,campus:'Бирюлево',role:'student',course:2,specialty:'Информационные системы',skills:['Python','FastAPI','SQL'],interests:['хакатоны','backend','стартапы'],achievements:['Финалист хакатона Digital Break 2025','Учебный API-сервис на FastAPI'],about:'Backend-разработчик. Собираю команду на сервис расписания.'},
        {id:'u2',name:'Анна Кузнецова',email:'anna@demo.ru',password:'demo123',institution:INSTITUTION,campus:'Колледж дизайна',role:'student',course:1,specialty:'Дизайн цифровых продуктов',skills:['Figma','UI/UX','HTML/CSS'],interests:['дизайн','музыка','киберспорт'],achievements:['2 место на конкурсе дизайна колледжа','Портфолио на Behance'],about:'Делаю интерфейсы в Figma, хочу попасть в реальную команду.'},
        {id:'u3',name:'Дмитрий Орлов',email:'dmitry@demo.ru',password:'demo123',institution:INSTITUTION,campus:'Вернадского',role:'student',course:3,specialty:'Программирование',skills:['JavaScript','React','HTML/CSS'],interests:['олимпиады','шахматы','backend'],achievements:['Финалист олимпиады по программированию','Учебный интернет-магазин на React'],about:'Frontend-разработчик, ищу проект с живыми пользователями.'},
        {id:'u4',name:'Мария Лебедева',email:'maria@demo.ru',password:'demo123',institution:INSTITUTION,campus:'Вернадского',role:'teacher',course:null,specialty:'Информатика и анализ данных',skills:['Python','Machine Learning','Математика'],interests:['наука','ИИ','наставничество'],achievements:['К.ф.-м.н.','Руководитель студенческого научного кружка'],about:'Курирую исследовательские проекты студентов.'},
        {id:'u5',name:'Артём Волков',email:'artem@demo.ru',password:'demo123',institution:INSTITUTION,campus:'Судостроительная',role:'student',course:4,specialty:'Мобильная разработка',skills:['Kotlin','Android','Jetpack Compose'],interests:['Android','спорт'],achievements:['Приложение кампуса в Google Play (учебное)'],about:'Android-разработчик. Открыт к новым проектам.'},
        {id:'u6',name:'Елена Смирнова',email:'elena@demo.ru',password:'demo123',institution:INSTITUTION,campus:'Милионщика',role:'student',course:2,specialty:'Аналитика данных',skills:['SQL','Python','Excel','pandas'],interests:['анализ данных','настольные игры','волонтёрство'],achievements:['Курсовая по статистике на отлично'],about:'Люблю находить закономерности в данных.'}
    ];
    projects = [
        {id:'p1',authorId:'u1',institution:INSTITUTION,campus:'Бирюлево',type:'Учебный проект',status:'open',title:'Сервис расписания для колледжа',desc:'Веб-сервис с актуальным расписанием и уведомлениями. Backend готов, нужны фронтенд и дизайн.',fullDesc:'Сервис расписания для IT.Москва: парсинг расписания из учебной части, push-уведомления об изменениях, личный кабинет студента и преподавателя, фильтры по корпусу и группе.\n\nЭтап 1 — API и БД (готово). Этап 2 — веб-клиент и дизайн. Этап 3 — уведомления и релиз.',stack:['Python','FastAPI','PostgreSQL','JavaScript','React','Figma','Docker'],repo:'https://github.com/Rodion0799/MVP_Image/tree/main',roles:[{id:'r11',title:'Frontend-разработчик',skills:['JavaScript','HTML/CSS'],needed:1},{id:'r12',title:'UI-дизайнер',skills:['Figma','UI/UX'],needed:1},{id:'r13',title:'Backend-разработчик',skills:['Python','SQL'],needed:1}],createdAt:new Date(now-3*day).toISOString()},
        {id:'p2',authorId:'u4',institution:INSTITUTION,campus:'Вернадского',type:'Исследование',status:'open',title:'Анализ успеваемости студентов',desc:'Ищем факторы, влияющие на успеваемость, строим дашборды. Поддержка преподавателя.',fullDesc:'Исследовательский проект: собираем обезличенные данные об оценках и посещаемости, проверяем гипотезы (влияние посещаемости, нагрузки, формата занятий), строим интерактивные дашборды для учебной части.\n\nСтек: Python + pandas для анализа, Chart.js для визуализации, FastAPI для отдачи агрегатов.',stack:['Python','pandas','SQL','Chart.js','FastAPI'],repo:'',roles:[{id:'r21',title:'Аналитик данных',skills:['Python','SQL','pandas'],needed:2},{id:'r22',title:'Разработчик визуализации',skills:['JavaScript','Charts'],needed:1}],createdAt:new Date(now-5*day).toISOString()},
        {id:'p3',authorId:'u5',institution:INSTITUTION,campus:'Судостроительная',type:'Стартап',status:'open',title:'Веб-приложение кампуса',desc:'Навигация по корпусам, расписание и новости в одном веб-приложении.',fullDesc:'Единое веб-приложение кампуса: интерактивная карта корпусов, расписание, новости и события. Команда набрана, ведём разработку спринтами.',stack:['Kotlin','Jetpack Compose','Figma','Firebase'],repo:'',roles:[{id:'r31',title:'Frontend-разработчик',skills:['JavaScript','React'],needed:1},{id:'r32',title:'Дизайнер',skills:['Figma'],needed:1}],createdAt:new Date(now-8*day).toISOString()}
    ];
    applications = [
        {id:'a1',type:'apply',projectId:'p1',roleId:'r12',applicantId:'u2',status:'pending',letter:'Уверенно работаю в Figma: соберу дизайн-систему, макеты всех экранов и кликабельный прототип. Могу сверстать простые страницы на HTML/CSS.',skills:['Figma','UI/UX','HTML/CSS'],achievements:'Портфолио: behance.net/anna-demo',createdAt:new Date(now-1*day).toISOString()},
        {id:'a2',type:'apply',projectId:'p1',roleId:'r11',applicantId:'u3',status:'pending',letter:'Пишу на JavaScript и React, верстаю адаптивные интерфейсы. Подключу ваш API, настрою роутинг и состояние приложения.',skills:['JavaScript','React','HTML/CSS'],achievements:'GitHub: github.com/orlov-demo',createdAt:new Date(now-1.5*day).toISOString()},
        {id:'a3',type:'apply',projectId:'p2',roleId:'r21',applicantId:'u6',status:'accepted',letter:'Работаю с SQL и pandas: выгрузки, очистка данных, проверка гипотез. Готова взять подготовку датасета.',skills:['SQL','Python','pandas'],achievements:'Курсовая по статистике на отлично',createdAt:new Date(now-4*day).toISOString()},
        {id:'a4',type:'apply',projectId:'p2',roleId:'r22',applicantId:'u1',status:'pending',letter:'Могу закрыть визуализацию: дашборды на Chart.js, интеграция с API на FastAPI.',skills:['Python','FastAPI','SQL'],achievements:'Учебный API-сервис аналитики',createdAt:new Date(now-2*day).toISOString()},
        {id:'a5',type:'apply',projectId:'p1',roleId:'r13',applicantId:'u6',status:'accepted',letter:'Возьму SQL-часть и оптимизацию запросов расписания, помогу с тестовыми данными.',skills:['SQL','Python'],achievements:'Курсовая по статистике на отлично',createdAt:new Date(now-2.5*day).toISOString()},
        {id:'a6',type:'apply',projectId:'p3',roleId:'r31',applicantId:'u3',status:'accepted',letter:'Сверстаю интерфейс приложения кампуса на React, подключу карты корпусов.',skills:['JavaScript','React'],achievements:'Учебный интернет-магазин на React',createdAt:new Date(now-7*day).toISOString()},
        {id:'a7',type:'apply',projectId:'p3',roleId:'r32',applicantId:'u2',status:'accepted',letter:'Сделаю дизайн-систему и макеты экранов приложения кампуса в Figma.',skills:['Figma','UI/UX'],achievements:'2 место на конкурсе дизайна',createdAt:new Date(now-7.5*day).toISOString()},
        {id:'a8',type:'invite',projectId:'p2',roleId:'r21',applicantId:'u1',inviterId:'u4',status:'invited',letter:'Иван, у вас сильный backend и работа с данными. Приглашаю в команду аналитиков.',skills:[],achievements:'',createdAt:new Date(now-0.5*day).toISOString()}
    ];
    notifications = [
        {id:'n1',userId:'u1',type:'application',text:'Анна Кузнецова откликнулась на роль «UI-дизайнер»',projectId:'p1',read:false,createdAt:new Date(now-1*day).toISOString()},
        {id:'n2',userId:'u1',type:'application',text:'Дмитрий Орлов откликнулся на роль «Frontend-разработчик»',projectId:'p1',read:false,createdAt:new Date(now-1.5*day).toISOString()},
        {id:'n3',userId:'u1',type:'invite',text:'Мария Лебедева приглашает вас в проект «Анализ успеваемости студентов»',projectId:'p2',read:false,createdAt:new Date(now-0.5*day).toISOString()}
    ];
    messages = [
        {id:'m1',projectId:'p1',authorId:'u1',text:'Привет! Backend расписания готов, документацию API скину в чат. Нужны фронт и дизайн.',createdAt:new Date(now-2*day).toISOString()},
        {id:'m2',projectId:'p1',authorId:'u6',text:'Отлично, тогда я возьму SQL-часть и подготовлю тестовые данные по группам.',createdAt:new Date(now-1.8*day).toISOString()},
        {id:'m3',dmKey:dmKeyOf('u1','u4'),authorId:'u4',recipientId:'u1',read:false,text:'Иван, посмотрела ваш профиль — сильный backend. Обсудим участие в исследовательском проекте?',createdAt:new Date(now-0.4*day).toISOString()}
    ];
    // writing fake data
    for (const s of LocalDB.STORES) await LocalDB.clear(s);
    for (const u of users) await dbPut('users',u);
    for (const p of projects) await dbPut('projects',p);
    for (const a of applications) await dbPut('applications',a);
    for (const n of notifications) await dbPut('notifications',n);
    for (const m of messages) await dbPut('messages',m);
}
async function loadAll() { // loads fake data
    users = await LocalDB.getAll('users');
    if (!users.length) {
        await seedData();
        return
    }
    projects = await LocalDB.getAll('projects');
    applications = await LocalDB.getAll('applications');
    notifications = await LocalDB.getAll('notifications');
    messages = await LocalDB.getAll('messages');
}
function populateCampusSelects() { // populates all lists with fake data
    const opts = CAMPUSES.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');
    $('regCampus').innerHTML=opts;$('pfCampus').innerHTML=opts;
    $('peopleCampusFilter').innerHTML='<option value="">Все корпуса</option>'+opts;
    $('projCampusFilter').innerHTML='<option value="">Все корпуса</option>'+opts;
}