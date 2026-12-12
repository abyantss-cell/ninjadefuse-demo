'use strict';
// Wait outside Zoom: no camera, microphone or meeting audio before the host starts.
window.waitForTrainer=async function(headers,session,csrf){
 const title=document.getElementById('wait-title'),clock=document.getElementById('wait-clock'),date=document.getElementById('wait-date'),hint=document.getElementById('status');
 const entry=document.getElementById('entry');entry.style.display='grid';
 document.getElementById('waiting-details').hidden=false;
 let starts=0,ends=0,serverOffset=0,ended=false;
 const tick=()=>{
  if(!starts)return;
  const left=Math.max(0,Math.ceil(starts-(Date.now()/1000+serverOffset)));
  const hours=Math.floor(left/3600),mins=Math.floor(left%3600/60),secs=left%60;
  clock.textContent=left?(hours?String(hours).padStart(2,'0')+':':'')+String(mins).padStart(2,'0')+':'+String(secs).padStart(2,'0'):'';
  title.textContent=left?'До начала тренировки':'Скоро начнём';
 };
 const timer=setInterval(tick,1000);
 const sleep=()=>new Promise(resolve=>setTimeout(resolve,5000));
 try{
  for(;;){
   if(ended || (ends && Date.now()/1000+serverOffset>=ends))throw Error('Занятие завершено.');
   try{
    const r=await fetch('https://api.gloomnotgloom.com/api/stream/status',{method:'POST',headers:{...headers,'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify({session}),cache:'no-store',signal:AbortSignal.timeout(15000)});
    const state=await r.json();
    if(r.status===401||r.status===403){const e=Error(state.error||'Откройте билет заново в Telegram.');e.terminal=true;throw e;}
    if(!r.ok)throw Error('status temporarily unavailable');
    starts=state.starts;ends=state.ends;serverOffset=state.now-Date.now()/1000;
    const fmt=new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'});
    const day=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',timeZone:'Europe/Moscow'});
    date.textContent=day.format(new Date(starts*1000))+' · '+fmt.format(new Date(starts*1000))+'–'+fmt.format(new Date(state.ends*1000))+' МСК';tick();
    if(state.status==='ended'){ended=true;const e=Error('Занятие завершено.');e.terminal=true;throw e;}
    if(state.status==='live'){
     window.streamSchedule={starts:state.starts,ends:state.ends};
     title.textContent='Подключаем к эфиру';clock.textContent='';hint.textContent='Тренер уже здесь';return;
    }
    hint.textContent=state.status==='unavailable'?'Проверяем соединение. Подключимся автоматически.':state.status==='scheduled'?'Вход откроется за 15 минут до начала.':'Ждём тренера. Эфир включится автоматически.';
   }catch(e){
    if(e.terminal){document.getElementById('waiting-details').hidden=true;throw e;}
    hint.textContent='Восстанавливаем соединение…';
   }
   await sleep();
  }
 }finally{clearInterval(timer);}
};

window.showViewerProblem=function(e){
 const message=Number(e.errorCode)===4012?'Не удалось войти в эфир. Напишите нам — поможем подключиться.':e.message||e.reason||'Не удалось подключиться. Проверьте интернет и попробуйте ещё раз.';
 const ended=/занятие завершено/i.test(message);
 document.getElementById('waiting-details').hidden=false;
 document.querySelector('.wait-spinner').hidden=true;
 document.getElementById('wait-title').textContent=ended?'Занятие завершено':'Не удалось подключиться';
 document.getElementById('wait-clock').textContent='';
 document.getElementById('wait-date').textContent='';
 document.getElementById('status').textContent=ended?'Доступ к эфиру закрыт. Запись не сохраняется. Напишите нам, чтобы узнать о ближайшей тренировке.':message;
 document.getElementById('join').hidden=ended;
 let back=document.getElementById('back-to-bot');
 if(!back){back=document.createElement('a');back.id='back-to-bot';back.href='https://t.me/moiangel777_bot';back.textContent='Вернуться в Telegram';back.style.cssText='display:inline-block;margin-top:24px;font:15px Arial;color:#00ff00';document.getElementById('ticket').append(back);}
};
