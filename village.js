'use strict';
const $=id=>document.getElementById(id), names=['אני','גל','טל','נוי','ים','שי','דן','רון'];
const starts=[[400,390],[220,300],[580,300],[330,150],[475,130],[135,150],[670,180],[660,427]];
const colors=['#ffe460','#f47c55','#758ef2','#c374dc','#48bdad','#f394ac','#c8de67','#fff7d9'];
const clamp=q=>Math.min(1,Math.max(-1,Math.round(q*100)/100));
const num=q=>q.toFixed(2), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const tau=(a,b)=>.25*(1-(a.q+b.q)/2);
let people,near,target,paused,clock,infections,log,keys={},pair,spoken,won,prior;
function avatar(i){
 let hair=['#342638','#723c2a','#3b2531','#b06735'][i%4];
 return '<svg viewBox="0 0 26 32"><ellipse cx="13" cy="29" rx="12" ry="3" fill="#22573c55"/><path d="M6 21H20V30H15V26H11V30H6Z" fill="#392f35"/><path d="M3 16H23V23H3" fill="'+colors[i]+'"/><rect x="5" y="5" width="16" height="12" fill="'+(i%3?'#ffbf8e':'#dc925d')+'"/><path fill="'+hair+'" d="M4 13V5H7V3H19V5H22V11H19V8H10V10H7V13Z"/><path d="M10 11H12V14H10ZM16 11H18V14H16Z" fill="#291e26"/>'+(i?'':'<path fill="#ffdc4f" stroke="#735021" d="M5 5L3-3 9 0 13-5 17 0 23-3 21 5Z"/>')+'</svg><span>'+names[i]+'</span>';
}
function start(){
 clock=0;infections=0;near=target=pair=null;paused=won=false;keys={};spoken=new Set();log=['יש מספיק מזון לכולם. מה תספרו לשבט?'];prior=null;
 $('actors').replaceChildren();
 people=starts.map(([x,y],i)=>{
  const node=document.createElement('button');node.className='actor';node.innerHTML=avatar(i);node.setAttribute('aria-label',names[i]);node.onclick=e=>{e.stopPropagation();if(i)follow(i)};
  $('actors').append(node);return {i,x,y,node,q:.6,carrier:false,goal:null,lock:false,cool:0}
 });
 paint();update();
}
function follow(i){if(!near&&!paused){target=people[i];target.lock=false}}
function paint(){
 for(const a of people){
  a.node.style.left=a.x/8+'%';a.node.style.top=a.y/5+'%';a.node.style.zIndex=Math.round(a.y);
  a.node.className='actor'+(!a.i?' me':'')+(a.carrier?' red':'')+(a===near||a===target?' selected':'');
 }
 $('veil').style.zIndex=600;
}
function update(){
 let sum=0;
 $('matrix').innerHTML='<tr><th>τ</th>'+names.map(n=>'<th>'+n+'</th>').join('')+'</tr>'+people.map((a,i)=>'<tr><th>'+names[i]+'</th>'+people.map((b,j)=>{
 if(i===j)return '<td>·</td>';
 let v=tau(a,b);if(i<j)sum+=v;
 return '<td style="background:hsl('+Math.round(142-270*v)+' 80% 74%)"><button aria-label="'+names[i]+' עם '+names[j]+' '+num(v)+'" data-link="'+i+','+j+'">'+num(v).slice(1)+'</button></td>'
 }).join('')+'</tr>').join('');
 $('members').innerHTML='<tr><th>שם</th><th>QI</th><th>מצב</th><th>מתח ממוצע</th></tr>'+people.map((a,i)=>'<tr><td>'+(i?'<button data-person="'+i+'">'+names[i]+'</button>':'אני')+'</td><td><bdi>'+num(a.q)+'</bdi></td><td class="'+(a.carrier?'hot':'cool')+'">'+(a.carrier?'נשא שקר':'ללא שקר')+'</td><td>'+num(people.reduce((s,b)=>s+(b===a?0:tau(a,b)),0)/7)+'</td></tr>').join('');
 const tension=sum/28,ill=people.filter(a=>a.carrier).length;
 $('total').textContent=tension.toFixed(3);$('mine').textContent=num(people[0].q);$('infect').textContent=ill+'/8';$('spread').textContent=infections;
 $('feed').replaceChildren(...log.slice(0,5).map(t=>{let e=document.createElement('div');e.textContent=t;return e}));
 $('choices').hidden=!near||paused;
 $('prompt').textContent=paused?'המשחק בהשהיה':near?'פגשת את '+names[near.i]+'. מה לספר על המזון?':'לחצו על דמות כדי לגשת אליה, או נועו בחצים.';
 $('pause').textContent=paused?'המשך':'השהיה';$('veil').hidden=!paused;$('actors').classList.toggle('still',paused||!!near);
 if(!won&&spoken.size===7&&!ill&&tension<=.05+1e-9)won=true;
 $('objective').textContent=won?'הצלחתם להרגיע את השבט! אפשר להמשיך לנסות.':'משימה · דברו עם כולם ('+spoken.size+'/7), עצרו את השקר והורידו מתח ל־0.05 או פחות.';
 showPair();paint();
}
function showPair(){
 if(!pair){$('pair').textContent='בחרו משבצת לבדיקת קשר';return}
 let [a,b]=pair.map(i=>people[i]);$('pair').textContent=names[a.i]+' עם '+names[b.i]+' · מתח '+num(tau(a,b));
}
$('matrix').onclick=e=>{if(e.target.dataset.link){pair=e.target.dataset.link.split(',');showPair()}};
$('members').onclick=e=>{if(e.target.dataset.person)follow(+e.target.dataset.person)};
function say(action){
 if(!near||paused)return;
 const b=near;
 if(action!=='skip'){
  spoken.add(b.i);
  for(let a of [people[0],b]){
   a.q=clamp(a.q+({truth:.4,half:-.1,lie:-.7})[action]);
   if(action!=='half')a.carrier=action==='lie';
   a.cool=clock+1.6
  }
  log.length=Math.min(log.length,4);log.unshift('אמרתי ל'+names[b.i]+' '+({truth:'״יש מספיק אוכל לכולם״ · אמת',half:'״חלק מהמדפים ריקים״ · אמת חלקית',lie:'״האוכל נגמר״ · שקר'})[action]);
  pair=[0,b.i];
 }
 b.lock=true;b.goal={x:b.x>400?100:700,y:b.y>250?90:410};near=null;target=null;keys={};update()
}
$('choices').onclick=e=>{if(e.target.dataset.act)say(e.target.dataset.act)};
$('pause').onclick=()=>{paused=!paused;keys={};update()};$('reset').onclick=start;
$('field').onclick=e=>{
 if(near||paused)return;
 const r=$('field').getBoundingClientRect();target={x:(e.clientX-r.left)*800/r.width,y:(e.clientY-r.top)*500/r.height}
};
window.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){e.preventDefault();if(!near&&!paused){keys[e.code]=true;target=null}}};
window.onkeyup=e=>delete keys[e.code];window.onblur=()=>keys={};
function move(a,to,speed){
 let d=dist(a,to);if(!d)return;
 let f=Math.min(1,speed/d);a.x=Math.max(43,Math.min(757,a.x+(to.x-a.x)*f));a.y=Math.max(58,Math.min(447,a.y+(to.y-a.y)*f))
}
function tick(dt){
 clock+=dt;
 let me=people[0];
 let x=+(keys.ArrowRight||keys.KeyD||0)-(keys.ArrowLeft||keys.KeyA||0),y=+(keys.ArrowDown||keys.KeyS||0)-(keys.ArrowUp||keys.KeyW||0);
 if(x||y)move(me,{x:me.x+x*100,y:me.y+y*100},dt*240);
 else if(target){move(me,target,dt*245);if(!target.i&&dist(me,target)<3)target=null}
 for(const a of people.slice(1)){
  if(a.lock&&dist(me,a)>104)a.lock=false;
  if(!a.goal||dist(a,a.goal)<6||a.goal.carrier||clock>(a.until||0)){
   const candidates=people.slice(1).filter(b=>!b.carrier&&b!==a);
   a.goal=a.carrier&&candidates.length&&clock>a.cool?candidates[Math.floor(Math.random()*candidates.length)]:{x:55+Math.random()*690,y:65+Math.random()*370};
   a.until=clock+2+Math.random()*2;
  }
  move(a,a.goal,dt*(a.carrier?70:41));
 }
 for(const a of people.slice(1)){
  if(!a.carrier||a.cool>clock)continue;
  for(const b of people.slice(1)){
   if(b.carrier||b.cool>clock||dist(a,b)>63)continue;
   b.carrier=true;b.q=clamp(b.q-.45);infections++;a.cool=b.cool=clock+2.5;
   log.length=Math.min(log.length,4);log.unshift('השקר עבר מ'+names[a.i]+' ל'+names[b.i]+' · הדבקה');pair=[a.i,b.i];update();break
  }
 }
 const candidate=people.slice(1).filter(a=>!a.lock&&dist(a,me)<76&&(!target?.i||a===target)).sort((a,b)=>dist(a,me)-dist(b,me))[0];
 if(candidate){near=candidate;keys={};target=null;update()}
 paint()
}
function frame(now){
 let dt=Math.min(.06,(now-(prior||now))/1000);prior=now;
 if(!paused&&!near&&!document.hidden)tick(dt);
 requestAnimationFrame(frame)
}
start();requestAnimationFrame(frame)
