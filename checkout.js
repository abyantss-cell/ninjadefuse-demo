'use strict';
const API='https://api.gloomnotgloom.com';
const $=id=>document.getElementById(id);
let token=localStorage.getItem('practic_session')||'',state=null,selected=new URLSearchParams(location.search).get('session'),busy=false,refreshing=false;
const money=new Intl.NumberFormat('ru-RU');
function note(text){$('notice').textContent=text;$('notice').hidden=!text;}
async function api(path,data){
 if(!token){const r=await fetch(API+'/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});const v=await r.json();if(!r.ok)throw Error(v.error||'Не удалось открыть заказ');token=v.token;localStorage.setItem('practic_session',token);}
 const r=await fetch(API+path,{method:data?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+token,...(data?{'Content-Type':'application/json','X-CSRF-Token':state?.csrf||''}:{})},...(data?{body:JSON.stringify(data)}:{})});
 const v=await r.json();if(r.status===401){token='';localStorage.removeItem('practic_session');}if(!r.ok)throw Error(v.error||'Не удалось выполнить запрос');return v;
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
 $('eyebrow').textContent=paid?'ТВОЙ БИЛЕТ НА СТРИМ':'bagiralenina';$('preview-title').textContent=paid?'Ты в деле.':'Выход силы';$('preview-sub').textContent=paid?'Увидимся '+day+' в '+time(s.starts)+'.':'Онлайн-тренировка';
 button.textContent=busy?'Подождите…':paid?'Перейти к эфиру':state.checkout_enabled&&state.delivery_mode==='web'?'Купить билет':'Запись скоро откроется';
 button.disabled=busy||(!paid&&(!state.checkout_enabled||!state.bot_online||state.local_test||state.delivery_mode!=='web'));
}
async function refresh(){if(refreshing||busy)return;refreshing=true;try{state=await api('/api/state');if(!selected&&state.sessions[0]){selected=String(state.sessions[0].id);history.replaceState(null,'','?session='+encodeURIComponent(selected));}note('');render();}catch(e){note(e.message);$('action').disabled=true;}finally{refreshing=false;}}
$('action').onclick=async()=>{if(busy||!state)return;const s=state.sessions.find(x=>String(x.id)===selected);if(!s)return;
 if(['ready','waiting'].includes(s.status)&&state.delivery_mode==='web'){location.href='watch.html?session='+encodeURIComponent(selected);return;}
 busy=true;render();try{const r=await api('/api/pay',{session:Number(selected),accepted:true});const u=new URL(r.url);if(u.protocol!=='https:'||u.hostname!=='bagiralenina.payform.ru')throw Error('Некорректная ссылка оплаты');location.assign(u.href);}catch(e){note(e.message);}finally{busy=false;render();}};
document.querySelector('.account').onclick=()=>$('profile-dialog').showModal();$('close').onclick=()=>$('profile-dialog').close();document.querySelector('.menu-toggle').onclick=()=>$('menu-dialog').showModal();$('menu-close').onclick=()=>$('menu-dialog').close();$('menu-ticket').onclick=()=>{$('menu-dialog').close();$('profile-dialog').showModal()};
refresh();setInterval(refresh,5000);
