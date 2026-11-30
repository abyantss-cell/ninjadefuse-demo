'use strict';
let state = null, busy = false, previous = '', sessionRequest = null, refreshRequest = null;
const notice = document.querySelector('#notice');
function message(text, error=false) { notice.textContent=text; notice.classList.toggle('error',error); }
function element(tag, text, cls) { const e=document.createElement(tag); if(text)e.textContent=text; if(cls)e.className=cls; return e; }
// The API and Telegram bot run on the owner's computer.
const API_BASE = window.TRAINING_API_ORIGIN;
const storageKey = 'ninjadefuse-browser-ticket-v1';
let browserToken = '';
try { browserToken = localStorage.getItem(storageKey) || ''; } catch (_) {}
async function request(path, data, token=browserToken) {
 const headers = {};
 if (token) headers.Authorization = 'Bearer '+token;
 if (data) {headers['Content-Type']='application/json';headers['X-CSRF-Token']=state?.csrf||'';}
 const response=await fetch(API_BASE+path,{method:data?'POST':'GET',headers,credentials:'omit',cache:'no-store',body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(25000)});
 const result=await response.json();
 if(!response.ok){const e=new Error(result.error||'Не удалось выполнить запрос.');e.status=response.status;throw e;}
 return result;
}
async function api(path,data) {
 if(!API_BASE)throw new Error('Адрес тестового сервера ещё не настроен.');
 if(!browserToken){
  if(!sessionRequest)sessionRequest=request('/api/session',{},'').then(session=>{
   browserToken=session.token;
   try {localStorage.setItem(storageKey,browserToken);} catch (_) {}
  }).finally(()=>{sessionRequest=null;});
  await sessionRequest;
 }
 try {return await request(path,data);}
 catch(e){
  if(e.status===401){browserToken='';try{localStorage.removeItem(storageKey);}catch(_){} }
  throw e;
 }
}
const dateFormat=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'});
const timeFormat=new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'});
async function action(fn) {if(busy)return;busy=true;try{await fn();await refresh(true);}catch(e){message(e.message,true);}finally{busy=false;}}
function render() {
 const root=document.querySelector('#sessions');root.replaceChildren();
 if(!state.sessions.length)root.append(element('p','Ближайших занятий пока нет. Новое занятие появится здесь после добавления в расписание.','empty'));
 for(const s of state.sessions) {
  const card=element('article',null,'session-card');const info=element('div');
  info.append(element('div',dateFormat.format(new Date(s.starts*1000))+' — '+timeFormat.format(new Date(s.ends*1000))+' МСК','date'));
  info.append(element('h3',s.title));info.append(element('p','Закрытый эфир в Telegram. Камера и микрофон зрителя не нужны.','description'));
  const box=element('div',null,'checkout');const price=element('div','1 000 ₽','price');price.append(element('small','тестовый заказ'));box.append(price);
  if(s.status==='ready') {
   box.append(element('p','Тестовая оплата подтверждена. Доступ открыт.','status'));
   const link=element('a','Войти в Telegram','button');link.href=s.link;link.rel='noreferrer';link.target='_blank';box.append(link);
   box.append(element('p','Подайте заявку в Telegram. Первый вошедший получает билет; затем ссылка закрывается. Не пересылайте её до входа.','description'));
  } else if(s.status==='claimed'||s.status==='claiming') {
   box.append(element('p',s.status==='claimed'?'Билет использован. Вы допущены в закрытый канал. Откройте его в Telegram.':'Билет закреплён. Бот подтверждает вступление…','status'));
  } else if(s.status==='waiting'||s.status==='preparing') {
   box.append(element('p',s.status==='waiting'?'Вы записаны. Вход откроется за 15 минут до начала.':'Оплата сохранена. Бот готовит доступ…','status'));
  } else {
   const btn=element('button',state.bot_online?'Оплатить 1 000 ₽ · тест':'Бот временно не на связи');btn.disabled=!state.bot_online;
   btn.addEventListener('click',()=>action(async()=>{btn.disabled=true;try{await api('/api/test-pay',{session:s.id,accepted:true});message('Готово. Деньги не списаны. Билет появится здесь при открытии входа.');}finally{btn.disabled=false;}}));box.append(btn);
   box.append(element('p','Одно нажатие имитирует оплату. Данные карты не нужны.','description'));
  }
  card.append(info,box);root.append(card);
 }
}

async function refresh(force=false) {
 if(refreshRequest)return refreshRequest;
 refreshRequest=refreshOnce(force).finally(()=>{refreshRequest=null;});
 return refreshRequest;
}
async function refreshOnce(force=false) {
 try {const next=await api('/api/state');const serialized=JSON.stringify(next);state=next;if(notice.classList.contains('error'))message('');if(force||serialized!==previous){render();previous=serialized;}}
 catch(e){document.querySelectorAll('.checkout button').forEach(b=>b.disabled=true);message('Не удалось соединиться с сервером теста. Попробуйте обновить страницу через минуту. Если ошибка повторится, сообщите Сергею.',true);document.querySelector('#sessions').querySelectorAll('p').forEach(p=>{if(p.textContent==='Загружаем расписание…')p.textContent='Расписание временно недоступно.';});previous='';}
}
refresh();setInterval(()=>{if(!busy&&!document.hidden)refresh();},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)refresh();});
