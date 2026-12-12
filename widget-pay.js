'use strict';
// Vendor messages only prompt a server refresh; they never grant a ticket.
window.PracticWidget = (() => {
 let loading, currentFrame;
 async function load() {
  if (typeof window.payformInit === 'function') return;
  if (!loading) loading = new Promise((resolve,reject) => {
   const css=document.createElement('link');css.rel='stylesheet';css.href='https://widget.prodamus.ru/src/init.css';document.head.append(css);
   const script=document.createElement('script');script.src='https://widget.prodamus.ru/src/init.js';
   script.onload=()=>typeof window.payformInit==='function'?resolve():reject(Error('Форма оплаты не загрузилась. Попробуйте ещё раз.'));
   script.onerror=()=>reject(Error('Форма оплаты недоступна. Проверьте соединение и попробуйте ещё раз.'));
   document.head.append(script);
  }).catch(e=>{loading=null;throw e;});
  await loading;
 }
 async function open(order) {
  if (order.merchant!=='bagiralenina.payform.ru' || !order.params || !Array.isArray(order.params.products)) throw Error('Не удалось подготовить заказ.');
  await load();
  await window.payformInit(order.merchant,order.params);
  currentFrame=document.querySelector('iframe.prodamus-payform-widget')?.contentWindow;
 }
 window.addEventListener('message', event => {
  if(event.origin!=='https://widget.prodamus.ru' || !currentFrame || event.source!==currentFrame || event.data?.source!=='prodamus')return;
  const status=event.data.status;
  if(!['close','waiting','success','error'].includes(status))return;
  window.dispatchEvent(new CustomEvent('practic-payment-status',{detail:status}));
  if(status==='close')currentFrame=null;
 });
 return {open};
})();
