'use strict';
const root=document.querySelector('#sessions');
const notice=document.querySelector('#notice');
function node(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
function show(stage='initial'){
 root.replaceChildren();
 const card=node('article',null,'session-card'),info=node('div'),box=node('div',null,'checkout');
 info.append(node('div','ПРИМЕР ЗАНЯТИЯ · 19:00–20:00 МСК','date'),node('h3','Тренировка в прямом эфире'),node('p','Демонстрация записи на занятие. Дата и время здесь — пример.','description'));
 const price=node('div','1 000 ₽','price');price.append(node('small','демонстрация'));box.append(price);
 if(stage==='initial'){
  const b=node('button','Попробовать оплату');b.onclick=()=>show('payment');box.append(b,node('p','Бесплатная демонстрация. Данные карты не нужны.','description'));
 }else if(stage==='payment'){
  box.append(node('p','Выберите, как показать тестовую оплату.','status'));
  for(const label of ['Банковская карта · демо','СБП · демо']){const b=node('button',label);b.onclick=()=>{notice.textContent='Оплата смоделирована. Денег не списано, настоящий билет не создан.';show('paid');};box.append(b);}
  const back=node('button','Назад','secondary');back.onclick=()=>show();box.append(back);
 }else{
  box.append(node('p','Готово! Так будет выглядеть экран после оплаты.','status'));
  const enter=node('button','Войти в Telegram · демо');enter.onclick=()=>{notice.textContent='В рабочей версии здесь будет персональная ссылка в закрытый канал. В этой демонстрации доступ не выдаётся.';};box.append(enter);
  const reset=node('button','Пройти ещё раз','secondary');reset.onclick=()=>{notice.textContent='';show();};box.append(reset);
 }
 card.append(info,box);root.append(card);
}
show();
