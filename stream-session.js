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
