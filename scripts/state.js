// global settings
let users /*current user*/ = [],
  projects = [],
  applications = [],
  notifications = [],
  messages = [],
  currentUser = null,
  openDmWith = null;
let activeTab /*interface states*/ = 'people',
  respTab = 'incoming',
  profileDraft = null,
  instInterests = [];
const filters = {
  people: { q: '', role: '', course: '', campus: '', interest: '' },
  projects: { q: '', campus: '', openOnly: false },
};
const CHANNELS = {
  people: {
    name: 'люди',
    topic: 'Студенты и преподаватели IT.Москва — поиск по навыкам и интересам',
  },
  projects: {
    name: 'проекты',
    topic: 'Проекты и команды — откликайтесь на нужные роли',
  },
  teams: { name: 'мои-команды', topic: 'Ваши проекты, рабочая область и чаты' },
  responses: {
    name: 'отклики',
    topic: 'Кандидаты, ваши отклики и приглашения',
  },
  profile: {
    name: 'моё-резюме',
    topic: 'Навыки, интересы, достижения и данные',
  },
  dialogs: {
    name: 'сообщения',
    topic: 'Личная переписка с участниками колледжа',
  },
};

// for working with data
const userById = (id) => users.find((u) => u.id === id);
const projectById = (id) => projects.find((p) => p.id === id);
const instUsers = () => users.filter((u) => u.institution === INSTITUTION);
const instProjects = () => projects.filter((p) => p.institution === INSTITUTION);
const myProjects = () => projects.filter((p) => p.authorId === currentUser.id);
const applyType = (a) => a.type || 'apply';
const roleFilled = (pid, rid) => applications.filter((a) => a.projectId === pid && a.roleId === rid && a.status === 'accepted').length;
const isFull = (p) => p.roles.every((r) => roleFilled(p.id, r.id) >= r.needed);
const projStatus = (p) => p.status === 'closed' ? 'closed' : isFull(p) ? 'full' : 'open';
const acceptedApps = (pid) => applications.filter((a) => a.projectId === pid && a.status === 'accepted');
const teamOf = (p) => [...new Set([p.authorId, ...acceptedApps(p.id).map((a) => a.applicantId)])]
    .map(userById)
    .filter(Boolean);
const isMember = (p) => p.authorId === currentUser.id || applications.some((a) =>
      a.projectId === p.id &&
      a.applicantId === currentUser.id &&
      a.status === 'accepted');
const myRoleIn = (p) => {
  if (p.authorId === currentUser.id) return 'Автор проекта';
  const a = applications.find((x) =>
      x.projectId === p.id &&
      x.applicantId === currentUser.id &&
      x.status === 'accepted');
  const r = a && p.roles.find((x) => x.id === a.roleId);
  return r ? r.title : 'Участник';
};
const myAppFor = (pid, rid) => applications.find((a) =>
      a.projectId === pid &&
      a.roleId === rid &&
      a.applicantId === currentUser.id &&
      applyType(a) === 'apply' &&
      a.status !== 'rejected');
const incomingApps = () => applications.filter((a) => {
    const p = projectById(a.projectId);
    return p && p.authorId === currentUser.id && applyType(a) === 'apply';
});
const myApps = () => applications.filter((a) => a.applicantId === currentUser.id && applyType(a) === 'apply');
const myInvites = () => applications.filter((a) => a.applicantId === currentUser.id && applyType(a) === 'invite');
const openRolesCount = () => instProjects()
    .filter((p) => projStatus(p) === 'open')
    .reduce((s, p) => s + p.roles.reduce((x, r) => x + Math.max(0, r.needed - roleFilled(p.id, r.id)), 0), 0);
const projStack = (p) => p.stack && p.stack.length ? p.stack : [...new Set(p.roles.flatMap((r) => r.skills))];
const dbPut = (s, o) => LocalDB.put(s, o);
const dbDel = (s, id) => LocalDB.del(s, id);