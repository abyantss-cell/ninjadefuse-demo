'use strict';
window.watchStreamEnd=function(headers,session,csrf,onEnd){
 let stopped=false,busy=false,timer;
 const key='practic_stream_exit_'+session;
 const saved={token:headers.Authorization.slice(7),csrf,ends:window.streamSchedule?.ends||0,finished:false};
 const save=()=>{try{sessionStorage.setItem(key,JSON.stringify(saved));}catch(_){}};save();
 function finish(){if(stopped)return;stopped=true;clearInterval(timer);saved.finished=true;save();onEnd({message:'Занятие завершено.'});try{ZoomMtg.leaveMeeting({success:()=>{},error:()=>{}});}catch(_){}}
 async function check(){
  if(stopped||busy)return;busy=true;
  try{
   const r=await fetch('https://api.gloomnotgloom.com/api/stream/status',{method:'POST',headers:{...headers,'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify({session}),cache:'no-store',signal:AbortSignal.timeout(15000)});
   const data=await r.json();
   if(data.status==='ended'||/занятие завершено/i.test(data.error||'')||(saved.ends&&Date.now()/1000>=saved.ends))finish();
  }catch(_){/* Losing connectivity is not the end of the class. */}finally{busy=false;}
 }
 ZoomMtg.inMeetingServiceListener('onUserLeave',data=>{
  const events=Array.isArray(data)?data:[data];
  if(events.some(e=>Number(e?.reasonCode)===1))finish();
 });
 timer=setInterval(check,5000);
 window.addEventListener('pagehide',()=>{stopped=true;clearInterval(timer);},{once:true});
};

(function installLiveBadge(){
 if(document.getElementById('stream-live-badge'))return;
 const style=document.createElement('style');
 style.textContent=`
 .stream-live-badge{display:none;position:fixed;top:calc(var(--viewer-safe-top,env(safe-area-inset-top,0px)) + 90px);left:16px;z-index:2147483646;align-items:center;gap:8px;padding:8px 12px;border-radius:10px;background:rgba(0,0,0,.38);color:#fff;font:600 15px/1.2 Arial,sans-serif;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);pointer-events:none}
 body.watching .stream-live-badge{display:flex}
 .stream-live-dot{width:10px;height:10px;border-radius:50%;background:#00ff00;flex:none}
 @media(max-height:500px){.stream-live-badge{top:calc(var(--viewer-safe-top,env(safe-area-inset-top,0px)) + 64px);font-size:13px;padding:6px 10px}}
 `;
 document.head.appendChild(style);
 const badge=document.createElement('div');badge.id='stream-live-badge';badge.className='stream-live-badge';
 const dot=document.createElement('span');dot.className='stream-live-dot';dot.setAttribute('aria-hidden','true');
 badge.append(dot,document.createTextNode('Прямой эфир'));document.body.appendChild(badge);
})();
