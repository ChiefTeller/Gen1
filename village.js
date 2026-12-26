'use strict';
const $=id=>document.getElementById(id), names=['אני','גל','טל','נוי','ים','שי','דן','רון'];
const starts=[[400,390],[220,300],[580,300],[330,150],[475,130],[135,150],[670,180],[660,427]];
const colors=['#ffe460','#f47c55','#758ef2','#c374dc','#48bdad','#f394ac','#c8de67','#fff7d9'];
const clamp=q=>Math.min(1,Math.max(-1,Math.round(q*100)/100));
const num=q=>q.toFixed(2), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const crisis=.55,critical=.85;
let people,near,target,paused,clock,infections,log,keys={},pair,spoken,won,prior;
let council,topic,sequence,incited,tension,quietUntil,links;
const key=(a,b)=>Math.min(a.i,b.i)*8+Math.max(a.i,b.i);
function relation(a,b){
 const override=links.get(key(a,b));
 const q=override?.q??(a.q+b.q)/2,d=override?.d??(a.d+b.d)/2;
 return {q,d,t:d*(1-q)/2}
}
const tau=(a,b)=>relation(a,b).t;
function note(t){log.unshift(t);log.length=Math.min(log.length,5)}
function clearBias(group,axis){
 for(const a of group)for(const b of people){
  const k=key(a,b),v=links.get(k);if(!v)continue;
  delete v[axis];if(!Object.keys(v).length)links.delete(k)
 }
}
function avatar(i){
 let hair=['#342638','#723c2a','#3b2531','#b06735'][i%4];
 return '<svg viewBox="0 0 26 32"><ellipse cx="13" cy="29" rx="12" ry="3" fill="#22573c55"/><path d="M6 21H20V30H15V26H11V30H6Z" fill="#392f35"/><path d="M3 16H23V23H3" fill="'+colors[i]+'"/><rect x="5" y="5" width="16" height="12" fill="'+(i%3?'#ffbf8e':'#dc925d')+'"/><path fill="'+hair+'" d="M4 13V5H7V3H19V5H22V11H19V8H10V10H7V13Z"/><path d="M10 11H12V14H10ZM16 11H18V14H16Z" fill="#291e26"/>'+(i?'':'<path fill="#ffdc4f" stroke="#735021" d="M5 5L3-3 9 0 13-5 17 0 23-3 21 5Z"/>')+'</svg><span>'+names[i]+'</span>';
}
function start(){
 council=null;topic=sequence=quietUntil=0;incited=false;links=new Map();clock=0;infections=0;near=target=pair=null;paused=won=false;keys={};spoken=new Set();log=['יש מספיק מזון לכולם. מה תספרו לשבט?'];prior=null;
 $('field').classList.toggle('assembly',false);$('actors').replaceChildren();
 people=starts.map(([x,y],i)=>{
  const node=document.createElement('button');node.className='actor';node.innerHTML=avatar(i);node.setAttribute('aria-label',names[i]);node.onclick=e=>{e.stopPropagation();if(i)follow(i)};
  $('actors').append(node);return {i,x,y,node,q:.6,d:.5,version:0,carrier:false,goal:null,lock:false,cool:0}
 });
 paint();update();
}
function follow(i){if(!near&&!paused&&!council){target=people[i];target.lock=false}}
function paint(){
 for(const a of people){
  a.node.style.left=a.x/8+'%';a.node.style.top=a.y/5+'%';a.node.style.zIndex=Math.round(a.y);
  a.node.className='actor'+(!a.i?' me':'')+(a.carrier?' red':'')+(a===near||a===target?' selected':'')+
    (a.version?(a.d===1?' split':' union'):'')+(a.armed?' armed':'')+(council&&!council.group.includes(a)?' absent':'');
 }
 $('veil').style.zIndex=600;
}
const identity={apart:'כל אחד לעצמו',one:'כולנו אחד',unique:'כל אחד ייחודי והוא גם חלק ממשהו גדול'};
const meals={empty:'אין אוכל לכולם',full:'יש אוכל לכולם',reserve:'יש אוכל לכולם וגם צריך לנהל מחסני חירום'};
const personal={truth:'אמת מלאה',half:'אמת חלקית',lie:'שקר'};
const buttonSet=items=>Object.entries(items).map(([id,label])=>'<button data-act="'+id+'">'+label+'</button>').join('');
const drValues={one:.05,unique:.3,apart:1,blameD:1};
const qiValues={empty:-1,full:.7,reserve:1,blameQ:-1};
function dialogue(){
 const call=$('council'),choices=$('choices'),wasHidden=call.hidden;
 choices.hidden=!near||paused||!!council;call.hidden=paused||(!council&&tension<crisis);
 if(near)choices.innerHTML=buttonSet({...(!topic?personal:identity),skip:'דלג'});
 $('prompt').textContent=paused?'המשחק בהשהיה':council?'סביב המדורה · '+council.group.map(a=>names[a.i]).join(', '):
 near?names[near.i]+' שואל'+(topic?' · אנחנו ביחד או כל אחד לעצמו?':' · יש מספיק אוכל לכולם?'):'לחצו על דמות כדי לגשת אליה, או נועו בחצים.';
 if((wasHidden&&!call.hidden)||(!choices.hidden&&near))requestAnimationFrame(()=>$('talk').scrollIntoView?.({block:'nearest'}));
 if(call.hidden)return;
 if(!council){
  call.innerHTML='<strong>'+(tension>=critical?'⚠ מתח קריטי':'🔥 המתח בשבט גבוה')+' · לכנס את השבט?</strong>'+buttonSet({all:'לעשות שיחת שבט',few:'לקרוא לחצי שבט'});return
 }
 const half=council.group.length===4,second=!!council.food;
 const options=second?{...identity}:{...meals};
 if(half)Object.assign(options,second?{blameD:'מי שלא באו אשמים בפילוג. הם לא חלק מאיתנו'}:{blameQ:'מי שלא באו גנבו את האוכל'});
 call.innerHTML='<strong>'+(second?'2 מתוך 2 · מה מחבר אותנו?':'1 מתוך 2 · מה נגיד על האוכל?')+'</strong>'+buttonSet({...options,cancel:'ביטול'});
}
function update(){
 let sum=0;
 $('matrix').innerHTML='<tr><th>τ</th>'+names.map(n=>'<th>'+n+'</th>').join('')+'</tr>'+people.map((a,i)=>'<tr><th>'+names[i]+'</th>'+people.map((b,j)=>{
 if(i===j)return '<td>·</td>';
 const v=tau(a,b);if(i<j)sum+=v;
 return '<td style="background:hsl('+Math.round(142-139*v)+' 80% 74%)"><button aria-label="'+names[i]+' עם '+names[j]+' '+num(v)+'" data-link="'+i+','+j+'">'+(num(v)==='1.00'?'1':num(v).slice(1))+'</button></td>'
 }).join('')+'</tr>').join('');
 tension=sum/28;
 const ill=people.filter(a=>a.carrier).length;
 $('members').innerHTML='<tr><th>שם</th><th>QI</th><th>DR</th><th>מצב</th><th>מתח</th></tr>'+people.map((a,i)=>{
  a.armed=incited&&tension>=critical&&people.some(b=>b!==a&&tau(a,b)===1);
  const state=[a.armed?'חנית':'',a.carrier?'שקר':'',a.version?(a.d===1?'פיצול':'יחד'):''].filter(Boolean).join(' · ')||'רגיל';
  return '<tr><td>'+(i?'<button data-person="'+i+'">'+names[i]+'</button>':'אני')+'</td><td><bdi>'+num(a.q)+'</bdi></td><td>'+num(a.d)+'</td><td class="'+(a.carrier||a.armed?'hot':'cool')+'">'+state+'</td><td>'+num(people.reduce((s,b)=>s+(b===a?0:tau(a,b)),0)/7)+'</td></tr>'
 }).join('');
 $('field').classList.toggle('danger',tension>=critical);
 $('total').textContent=tension.toFixed(3);$('mine').textContent=num(people[0].q);$('mydr').textContent=num(people[0].d);$('infect').textContent=ill+'/8';$('spread').textContent=infections;
 const stolen=Math.round(97*tension);
 $('grain').style.width=$('food').textContent=(100-stolen)+'%';
 $('grain').style.background=stolen>70?'#c64224':stolen>40?'#dc9721':'#199266';
 $('loss').textContent='נגנבו '+stolen+'%';
 $('feed').replaceChildren(...log.map(t=>{let e=document.createElement('div');e.textContent=t;return e}));
 dialogue();
 $('pause').textContent=paused?'המשך':'השהיה';$('veil').hidden=!paused;$('actors').classList.toggle('still',paused||!!near||!!council);
 won=spoken.size===7&&!ill&&tension<=.05+1e-9;
 $('objective').textContent=won?'הצלחתם להרגיע את השבט! אפשר להמשיך לנסות.':'משימה · דברו עם כולם ('+spoken.size+'/7), עצרו את השקר והורידו מתח ל־0.05 או פחות.';
 showPair();paint();
}
function showPair(){
 if(!pair){$('pair').textContent='בחרו משבצת לבדיקת קשר';return}
 const [a,b]=pair.map(i=>people[i]),{q,d,t}=relation(a,b);
 $('pair').innerHTML=names[a.i]+' עם '+names[b.i]+' · <bdi>QI '+num(q)+' · DR '+num(d)+' · τ '+num(t)+'</bdi>'+(links.has(key(a,b))?' · האשמה בין קבוצות':'');
}
$('matrix').onclick=e=>{if(e.target.dataset.link){pair=e.target.dataset.link.split(',');showPair()}};
$('members').onclick=e=>{if(e.target.dataset.person)follow(+e.target.dataset.person)};
function identify(group,action){
 sequence++;
 for(const a of group){a.d=drValues[action];a.version=sequence}
}
function say(action){
 if(!near||paused||council)return;
 const b=near,group=[people[0],b];
 if(action!=='skip'){
  spoken.add(b.i);
  if(topic){
   identify(group,action);
   if(action!=='apart')clearBias(group,'d');
  }else{
   if(action==='truth')clearBias(group,'q');
   for(const a of group){
    a.q=clamp(a.q+({truth:.4,half:-.1,lie:-.7})[action]);
    if(action!=='half')a.carrier=action==='lie';
   }
  }
  for(const a of group){a.cool=clock+.45;a.goal=null}
  note('אמרתי ל'+names[b.i]+' ״'+(identity[action]||({truth:'יש מספיק אוכל לכולם',half:'חלק מהמדפים ריקים',lie:'האוכל נגמר'})[action])+'״');
  pair=[0,b.i];
 }
 topic=1-topic;b.lock=true;near=null;target=null;keys={};quietUntil=clock+1;update()
}
function gather(size){
 const group=[people[0],...people.slice(1).sort((a,b)=>dist(a,people[0])-dist(b,people[0])).slice(0,size-1)];
 council={group,food:null,positions:people.map(a=>[a.x,a.y])};
 keys={};target=null;near=null;
 $('field').classList.toggle('assembly',true);
 group.forEach((a,i)=>{let angle=Math.PI/2+i*2*Math.PI/size;a.x=400+180*Math.cos(angle);a.y=250+139*Math.sin(angle)});
 people.filter(a=>!group.includes(a)).forEach((a,i)=>{a.x=i%2?725:75;a.y=i<2?100:395});
 update();$('council').scrollIntoView?.({block:'nearest'})
}
function release(){
 $('field').classList.toggle('assembly',false);
 people.forEach((a,i)=>{[a.x,a.y]=council.positions[i];a.goal=null;a.lock=!!i&&dist(a,people[0])<90;a.cool=clock+1});
 council=null;quietUntil=clock+2;update()
}
function address(action){
 if(paused)return;
 if(!council){
  if(tension>=crisis&&['few','all'].includes(action))gather(action==='all'?8:4);
  return
 }
 if(action==='cancel'){release();return}
 const {group,food}=council,half=group.length===4;
 if(!food){
  if(action in meals||(half&&action==='blameQ')){council.food=action;dialogue();$('council').scrollIntoView?.({block:'nearest'})}
  return
 }
 if(!(action in identity)&&!(half&&action==='blameD'))return;
 const blameQ=food==='blameQ',blameD=action==='blameD';
 if(!half){links.clear();incited=false}
 if(blameQ||blameD||(food==='empty'&&action==='apart'))incited=true;
 if(!blameQ&&food!=='empty')clearBias(group,'q');
 if(!blameD&&action!=='apart')clearBias(group,'d');
 identify(group,action);
 for(const a of group){
  a.q=qiValues[food];a.carrier=a.q<0;if(a.i)spoken.add(a.i);
  if(blameQ||blameD)for(const b of people.filter(b=>!group.includes(b))){
   const k=key(a,b),v=links.get(k)||{};
   if(blameQ)v.q=-1;if(blameD)v.d=1;
   links.set(k,v);pair=[a.i,b.i]
  }
 }
 note((half?'חצי שבט':'כל השבט')+' · '+(meals[food]||'האחרים גנבו את האוכל')+' · '+(identity[action]||'האחרים לא שייכים'));
 release()
}
$('council').onclick=e=>{if(e.target.dataset.act)address(e.target.dataset.act)};
$('choices').onclick=e=>{if(e.target.dataset.act)say(e.target.dataset.act)};
$('pause').onclick=()=>{paused=!paused;keys={};update()};$('reset').onclick=start;
$('field').onclick=e=>{
 if(near||paused||council)return;
 const r=$('field').getBoundingClientRect();target={x:(e.clientX-r.left)*800/r.width,y:(e.clientY-r.top)*500/r.height}
};
window.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){e.preventDefault();if(!near&&!paused&&!council){keys[e.code]=true;target=null}}};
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
 const others=people.slice(1);
 const canSpread=(a,b)=>(a.carrier&&!b.carrier)||a.version>b.version;
 for(const a of others){
  if(a.lock&&dist(me,a)>105)a.lock=false;
  const next=others.filter(b=>b!==a&&canSpread(a,b)&&b.cool<=clock).sort((b,c)=>dist(a,b)-dist(a,c))[0];
  if(next&&a.cool<=clock)a.goal=next;
  else if(!a.goal||a.goal.i||dist(a,a.goal)<6||clock>a.until){
   a.goal={x:55+Math.random()*690,y:65+Math.random()*370};a.until=clock+2+Math.random()*2;
  }
  move(a,a.goal,dt*(a.goal.i?135:48));
 }
 let changed=false;
 for(const a of others){
  if(a.cool>clock)continue;
  for(const b of others){
   if(a===b||b.cool>clock||dist(a,b)>84||!canSpread(a,b))continue;
   const messages=[];
   if(a.carrier&&!b.carrier){
    b.carrier=true;b.q=clamp(b.q-.85);messages.push('שקר');
   }
   if(a.version>b.version){
    b.d=a.d;b.version=a.version;messages.push(a.d===1?'פיצול':'שייכות')
   }
   infections++;a.cool=b.cool=clock+.75;
   note(messages.join(' ו')+' · מ'+names[a.i]+' ל'+names[b.i]);pair=[a.i,b.i];changed=true;break
  }
 }
 const candidate=others.filter(a=>!a.lock&&dist(a,me)<76&&(target?.i?a===target:clock>=quietUntil&&(x||y||target))).sort((a,b)=>dist(a,me)-dist(b,me))[0];
 if(candidate){near=candidate;keys={};target=null;changed=true}
 if(changed)update();else paint()
}
function frame(now){
 const dt=Math.min(.1,(now-(prior||now))/1000);prior=now;
 if(!paused&&!near&&!council&&!document.hidden)tick(dt);
 requestAnimationFrame(frame)
}
start();requestAnimationFrame(frame)
