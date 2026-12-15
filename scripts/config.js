const INSTITUTION='IT.Москва';
const CAMPUSES=['Бирюлево','Милионщика','Колледж дизайна','Судостроительная','Вернадского'];

const safeStorage=(()=>{try{const ls=window.localStorage;const k='__t';ls.setItem(k,'1');ls.removeItem(k);return ls}catch(e){const m={};return{getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]}}}})();