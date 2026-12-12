'use strict';
const API='https://api.gloomnotgloom.com';
const $=id=>document.getElementById(id);
function savedToken(){try{return localStorage.getItem('practic_session')||'';}catch(_){return '';}}
function saveToken(value){try{if(value)localStorage.setItem('practic_session',value);else localStorage.removeItem('practic_session');}catch(_){}}
let token=savedToken(),state=null,selected=new URLSearchParams(location.search).get('session'),busy=false,refreshing=false;
const money=new Intl.NumberFormat('ru-RU');
function note(text){$('notice').textContent=text;$('notice').hidden=!text;}
async function api(path,data){
 if(!token){const r=await fetch(API+'/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});const v=await r.json();if(!r.ok)throw Error(v.error||'Не удалось открыть заказ');token=v.token;saveToken(token);}
 const r=await fetch(API+path,{method:data?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+token,...(data?{'Content-Type':'application/json','X-CSRF-Token':state?.csrf||''}:{})},...(data?{body:JSON.stringify(data)}:{})});
 const v=await r.json();if(r.status===401){token='';saveToken('');}if(!r.ok)throw Error(v.error||'Не удалось выполнить запрос');return v;
}
function render(){
 const s=state.sessions.find(x=>String(x.id)===selected),button=$('action');button.disabled=true;
 if(!s){document.querySelector('.details h1').textContent='Расписание скоро';button.textContent='Запись скоро откроется';$('status').hidden=true;$('offer-note').hidden=true;return;}
 const day=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',timeZone:'Europe/Moscow'}).format(new Date(s.starts*1000));
 const time=n=>new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'}).format(new Date(n*1000));
 document.querySelector('.details h1').textContent=day+' · '+time(s.starts)+'–'+time(s.ends)+' МСК';
 $('price').textContent=money.format(s.price)+' руб.';
 const paid=['ready','waiting'].includes(s.status)&&state.delivery_mode==='web';
 $('price').hidden=paid;$('offer-note').hidden=paid;$('status').hidden=!paid;
 $('status').textContent='Оплата прошла · билет готов';
 $('eyebrow').textContent=paid?'ТВОЙ БИЛЕТ НА СТРИМ':'bagiralenina';$('preview-title').textContent=paid?'Ты в деле.':s.title;$('preview-sub').textContent=paid?'Увидимся '+day+' в '+time(s.starts)+'.':'Онлайн-тренировка';
 button.textContent=busy?'Подождите…':paid?'Вернуться к билету в Telegram':state.checkout_enabled&&state.delivery_mode==='web'?(state.telegram_bound?'Оплатить • '+money.format(s.price)+' руб.':'Купить билет в Telegram'):'Запись скоро откроется';
 button.disabled=busy||(!paid&&(!state.checkout_enabled||!state.bot_online||state.local_test||state.delivery_mode!=='web'));
}
async function refresh(){if(refreshing||busy)return;refreshing=true;try{state=await api('/api/state');if(!selected&&state.sessions[0]){selected=String(state.sessions[0].id);history.replaceState(null,'','?session='+encodeURIComponent(selected));}note('');render();}catch(e){note(e.message);$('action').disabled=true;}finally{refreshing=false;}}
$('action').onclick=async()=>{if(busy||!state)return;const s=state.sessions.find(x=>String(x.id)===selected);if(!s)return;
 if(['ready','waiting'].includes(s.status)&&state.delivery_mode==='web'){location.href='https://t.me/moiangel777_bot?start=ticket_'+encodeURIComponent(selected);return;}
 if(!state.telegram_bound){location.assign('https://t.me/moiangel777_bot?start=lesson_'+encodeURIComponent(selected));return;}
 busy=true;render();
 try{const order=await api('/api/pay',{session:Number(selected),accepted:true,widget:true});await PracticWidget.open(order);note('После подтверждения оплаты билет появится здесь и в Telegram.');}
 catch(e){note(e.message);}finally{busy=false;render();}
};
window.addEventListener('practic-payment-status',e=>{
 if(e.detail==='success'||e.detail==='waiting')note('Проверяем подтверждение оплаты…');
 if(e.detail==='error')note('Оплата не завершена. Можно попробовать ещё раз.');
 refresh();
});
document.querySelector('.account').onclick=()=>$('profile-dialog').showModal();$('close').onclick=()=>$('profile-dialog').close();document.querySelector('.menu-toggle').onclick=()=>$('menu-dialog').showModal();$('menu-close').onclick=()=>$('menu-dialog').close();$('menu-ticket').onclick=()=>{$('menu-dialog').close();$('profile-dialog').showModal()};
async function start(){
 const fragment=new URLSearchParams(location.hash.slice(1)),purchase=fragment.get('purchase'),claim=purchase||fragment.get('ticket');
 if(claim){
  history.replaceState(null,'',location.pathname+location.search);
  try{const r=await fetch(API+(purchase?'/api/checkout/redeem':'/api/ticket/redeem'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({claim}),cache:'no-store'});const result=await r.json();if(!r.ok)throw Error(result.error||'Получите новую ссылку в Telegram.');token=result.token;saveToken(token);selected=String(result.session);history.replaceState(null,'','?session='+encodeURIComponent(selected));}
  catch(e){note(e.message);$('action').disabled=false;$('action').textContent='Получить ссылку в Telegram';$('action').onclick=()=>location.assign('https://t.me/moiangel777_bot?start='+(purchase?'lesson_':'ticket_')+encodeURIComponent(selected||''));return;}
 }
 await refresh();setInterval(refresh,5000);
}
start();
