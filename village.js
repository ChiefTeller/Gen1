'use strict';
const $=id=>document.getElementById(id), names=['אני','גל','טל','נוי','ים','שי','דן','רון'];
const starts=[[400,390],[220,300],[580,300],[330,150],[475,130],[135,150],[670,180],[660,427]];
const colors=['#ffe460','#f47c55','#758ef2','#c374dc','#48bdad','#f394ac','#c8de67','#fff7d9'];
const clamp=q=>Math.min(1,Math.max(-1,q));
const num=q=>q.toFixed(2), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const crisis=.55,critical=.85,interval=7;
let attacks,strokes;
const aggressive=a=>a.t>=critical-1e-10;
let people,near,target,paused,clock,infections,log,keys={},pair,spoken,won,prior;
let council,topic,sequence,tension,quietUntil,shocks;
const perception=[.50,.10,.90,.35,.65,.20,.80,.45];
const shared=(a,b)=>(a.t+b.t)/2;
const reports={truth:'אמת',half:'אמת חלקית',lie:'שקר'};
const direct={truth:.10,half:-.025,lie:-.175};
const transfer={truth:.10,half:-.025,lie:-.2125};
const echo={truth:.025,half:-.00625,lie:-.05};
let sharedView=false;
function remember(a,kind,stamp){
 a.kind=kind;a.stamp=stamp;a.carrier=kind==='lie'
}
const speed=a=>1.32-.8*a.p;
const lerp=(x,y,k)=>x+(y-x)*Math.min(1,k);
const othersOf=a=>people.filter(b=>a!==b);
function relation(a,b){
 const {q,d}=a.edges[b.i];
 return {q,d,t:d*(1-q)/2}
}
const tau=(a,b)=>relation(a,b).t;
function note(t){log.unshift(t);log.length=Math.min(log.length,5)}
function adjust(a,message,strength=.25){
 a.message=message;
 for(const e of a.edges)if(e)e.d=lerp(e.d,drValues[message],strength*Math.min(1,speed(a)));
}
function inform(a,amount){
 for(const e of a.edges)if(e)e.q=clamp(e.q+amount*speed(a))
}
function measure(){
 let total=0;
 for(const a of people){
  const row=othersOf(a).map(b=>relation(a,b));
  for(const k of ['q','d','t'])a[k]=row.reduce((n,e)=>n+e[k],0)/7;
  total+=a.t;
  const before=a.armed;
  a.armed=before?a.t>.50+1e-10:a.t>=.60-1e-10;
  if(a.armed!==before)note(names[a.i]+(a.armed?' · קריסה אישית · חנית':' · רגיעה · החנית הונחה'));
 }
 tension=total/8
}
function avatar(i){
 let hair=['#342638','#723c2a','#3b2531','#b06735'][i%4];
 return '<svg viewBox="0 0 26 32"><ellipse cx="13" cy="29" rx="12" ry="3" fill="#22573c55"/><path d="M6 21H20V30H15V26H11V30H6Z" fill="#392f35"/><path d="M3 16H23V23H3" fill="'+colors[i]+'"/><rect x="5" y="5" width="16" height="12" fill="'+(i%3?'#ffbf8e':'#dc925d')+'"/><path fill="'+hair+'" d="M4 13V5H7V3H19V5H22V11H19V8H10V10H7V13Z"/><path d="M10 11H12V14H10ZM16 11H18V14H16Z" fill="#291e26"/>'+(i?'':'<path fill="#ffdc4f" stroke="#735021" d="M5 5L3-3 9 0 13-5 17 0 23-3 21 5Z"/>')+'</svg><span>'+names[i]+'</span>';
}
function start(){
 council=null;topic=sequence=quietUntil=0;shocks=attacks=0;strokes=[];clock=0;infections=0;near=target=pair=null;paused=won=false;keys={};spoken=new Set();log=['יש מספיק מזון לכולם. מה תספרו לשבט?'];prior=null;
 $('strikes').innerHTML='';$('field').classList.toggle('assembly',false);$('actors').replaceChildren();
 people=starts.map(([x,y],i)=>{
  const node=document.createElement('button');node.className='actor';node.innerHTML=avatar(i);node.setAttribute('aria-label',names[i]);node.onclick=e=>{e.stopPropagation();if(i)follow(i)};
  $('actors').append(node);return {i,x,y,node,p:perception[i],edges:names.map((_,j)=>i===j?null:{q:.6,d:.5}),armed:false,version:0,stamp:0,kind:null,carrier:false,goal:null,lock:false,cool:0,nextStrike:0,hitUntil:0}
 });
 $('report').textContent='';update();
}
function follow(i){if(!near&&!paused&&!council){target=people[i];target.lock=false}}
function paint(){
 for(const a of people){
  a.node.style.left=a.x/8+'%';a.node.style.top=a.y/5+'%';a.node.style.zIndex=Math.round(a.y);
  a.node.className='actor'+(a.hitUntil>clock?' struck':'')+(!a.i?' me':'')+(a.carrier?' red':'')+(a===near||a===target?' selected':'')+
    (a.version?(a.message==='apart'||a.message==='blameD'?' split':' union'):'')+(a.armed?' armed':'')+(council&&!council.group.includes(a)?' absent':'');
 }
 if(strokes.length){
  strokes=strokes.filter(s=>s.until>clock);
  $('strikes').innerHTML=strokes.map(({a,b})=>'<line x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'" stroke="#b53319" stroke-width="5" stroke-dasharray="9 4"/><circle cx="'+b.x+'" cy="'+b.y+'" r="36" fill="none" stroke="#ffed97" stroke-width="6"/>').join('')
 }
 $('veil').style.zIndex=600;
}
const identity={apart:'כל אחד לעצמו',one:'כולנו אחד',unique:'כל אחד ייחודי והוא גם חלק ממשהו גדול'};
const meals={empty:'אין אוכל לכולם',full:'יש אוכל לכולם',reserve:'יש אוכל לכולם וגם צריך לנהל מחסני חירום'};
const personal={truth:'אמת מלאה',half:'אמת חלקית',lie:'שקר'};
const buttonSet=items=>Object.entries(items).map(([id,label])=>'<button data-act="'+id+'">'+label+'</button>').join('');
const drValues={one:.05,unique:.3,apart:1,blameD:1};

function dialogue(){
 if(council?.plans){
  $('choices').hidden=true;$('council').hidden=false;
  $('prompt').textContent=paused?'המשחק בהשהיה':'השבט מקשיב סביב המדורה';
  $('council').innerHTML='<strong>כל דמות מגיבה בקצב שלה · '+Math.floor(council.elapsed/council.duration*100)+'%</strong>';
  return
 }
 const call=$('council'),choices=$('choices'),wasHidden=call.hidden;
 choices.hidden=!near||paused||!!council;call.hidden=paused||(!council&&tension<crisis-1e-10);
 if(near)choices.innerHTML=buttonSet({...(!topic?personal:identity),skip:'דלג'});
 $('prompt').textContent=paused?'המשחק בהשהיה':council?'סביב המדורה · '+council.group.map(a=>names[a.i]).join(', '):
 near?names[near.i]+' שואל'+(topic?' · אנחנו ביחד או כל אחד לעצמו?':' · יש מספיק אוכל לכולם?'):'לחצו על דמות כדי לגשת אליה, או נועו בחצים.';
 if((wasHidden&&!call.hidden)||(!choices.hidden&&near))requestAnimationFrame(()=>$('talk').scrollIntoView?.({block:'nearest'}));
 if(call.hidden)return;
 if(!council){
  call.innerHTML='<strong>'+(tension>critical+1e-10?'⚠ מתח קריטי':'🔥 המתח בשבט גבוה')+' · לכנס את השבט?</strong>'+buttonSet({all:'לעשות שיחת שבט',few:'לקרוא לחצי שבט'});return
 }
 const half=council.group.length===4,second=!!council.food;
 const options=second?{...identity}:{...meals};
 if(half)Object.assign(options,second?{blameD:'מי שלא באו אשמים בפילוג. הם לא חלק מאיתנו'}:{blameQ:'מי שלא באו גנבו את האוכל'});
 call.innerHTML='<strong>'+(second?'2 מתוך 2 · מה מחבר אותנו?':'1 מתוך 2 · מה נגיד על האוכל?')+'</strong>'+buttonSet({...options,cancel:'ביטול'});
}
function perceptionTables(){
 const host=$('profiles');
 if(!host.childElementCount){
  host.innerHTML=people.map(a=>'<details id="profile'+a.i+'" class="profile"><summary>'+names[a.i]+' · תפיסה '+num(a.p)+'<b id="load'+a.i+'"></b></summary><table><caption>איך '+names[a.i]+' רואה את האחרים</caption><thead><tr><th>כלפי</th><th>תפיסה של האחר</th><th>QI</th><th>DR</th><th>מתח</th><th>חזרה</th><th>משותף</th></tr></thead><tbody id="view'+a.i+'"></tbody></table></details>').join('')
 }
 for(const a of people){
  $('load'+a.i).textContent='פנימי '+num(a.t)+(a.armed?' · קריסה':'');
  $('view'+a.i).innerHTML=othersOf(a).map(b=>{
   const {q,d,t}=relation(a,b);
   const cell=v=>'<td style="background:hsl('+Math.round(142-139*v)+' 80% 80%)">'+num(v)+'</td>';
   return '<tr><th>'+names[b.i]+'</th><td>'+num(b.p)+'</td><td><bdi>'+num(q)+'</bdi></td><td>'+num(d)+'</td>'+cell(t)+cell(tau(b,a))+cell(shared(a,b))+'</tr>'
  }).join('')
 }
}
function update(){
 measure();
 $('directional').setAttribute('aria-pressed',!sharedView);
 $('shared').setAttribute('aria-pressed',sharedView);
 $('legend').textContent=sharedView?'ממוצע המתח הפנימי של השניים · באלכסון המתח האישי':'מהשורה כלפי העמודה · לחצו להשוואה';
 $('matrix').innerHTML='<tr><th>τ</th>'+names.map(n=>'<th>'+n+'</th>').join('')+'</tr>'+people.map((a,i)=>'<tr><th>'+names[i]+'</th>'+people.map((b,j)=>{
 if(i===j)return sharedView?'<td class="self">'+num(a.t)+'</td>':'<td>·</td>';
 const v=sharedView?shared(a,b):tau(a,b);
 return '<td style="background:hsl('+Math.round(142-139*v)+' 80% 74%)"><button aria-label="'+names[i]+' עם '+names[j]+' '+num(v)+'" data-link="'+i+','+j+'">'+(num(v)==='1.00'?'1':num(v).slice(1))+'</button></td>'
 }).join('')+'</tr>').join('');

 const ill=people.filter(a=>a.carrier).length;
 $('members').innerHTML='<tr><th>שם</th><th title="Perception">תפיסה</th><th>QI</th><th>DR</th><th>מסר ומצב</th><th>פנימי</th></tr>'+people.map((a,i)=>{
  const state=[aggressive(a)?'תוקף':a.armed?'קריסה':'',reports[a.kind]||'',a.version?(a.message==='apart'||a.message==='blameD'?'פיצול':'יחד'):''].filter(Boolean).join(' · ')||'רגיל';
  return '<tr><td>'+(i?'<button data-person="'+i+'">'+names[i]+'</button>':'אני')+'</td><td><button data-profile="'+i+'" aria-label="טבלת התפיסה של '+names[i]+'">'+num(a.p)+'</button></td><td><bdi>'+num(a.q)+'</bdi></td><td>'+num(a.d)+'</td><td class="'+(a.carrier||a.armed?'hot':'cool')+'">'+state+'</td><td>'+num(a.t)+'</td></tr>'
 }).join('');
 $('arms').textContent='קריסה · '+people.filter(a=>a.armed).length+'/8   |   מפגשים עם חנית · '+shocks+' | תקיפות · '+attacks;
 perceptionTables();
 const burning=tension>critical+1e-10;
 $('field').classList.toggle('danger',burning);
 $('fireAlert').hidden=!burning;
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
 const [a,b]=pair.map(i=>people[i]);
 $('pair').innerHTML='<b>פנימי · '+names[a.i]+' '+num(a.t)+' | '+names[b.i]+' '+num(b.t)+' · משותף '+num(shared(a,b))+'</b><br>'+[[a,b],[b,a]].map(([u,v])=>{
  const {q,d,t}=relation(u,v);
  return names[u.i]+' כלפי '+names[v.i]+' · <bdi>QI '+num(q)+' · DR '+num(d)+' · τ '+num(t)+'</bdi>'
 }).join('<br>')
}
$('shared').onclick=()=>{sharedView=true;update()};
$('directional').onclick=()=>{sharedView=false;update()};
$('matrix').onclick=e=>{if(e.target.dataset.link){pair=e.target.dataset.link.split(',');showPair()}};
$('members').onclick=e=>{if(e.target.dataset.person)follow(+e.target.dataset.person);
 const id=e.target.dataset.profile;
 if(id!==undefined){
  const panel=$('profile'+id);
  panel.open=true;panel.scrollIntoView({block:'center'});panel.querySelector('summary').focus({preventScroll:true})
 }};
function identify(group,action){
 sequence++;
 for(const a of group){adjust(a,action);a.version=sequence}
}
function say(action){
 if(!near||paused||council)return;
 const b=near,group=[people[0],b];
 if(action!=='skip'){
  spoken.add(b.i);
  if(topic){
   identify(group,action);

  }else{

   const stamp=++sequence;
   for(const a of group){
    inform(a,direct[action]);
    remember(a,action,stamp);
   }
  }
  for(const a of group){a.cool=clock+interval;a.goal=null}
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
 people.forEach((a,i)=>{[a.x,a.y]=council.positions[i];a.goal=null;a.lock=!!i&&dist(a,people[0])<90;if(council.plans)a.cool=clock+interval});
 council=null;quietUntil=clock+2;update()
}
function address(action){
 if(paused||council?.plans)return;
 if(!council){
  if(tension>=crisis-1e-10&&['few','all'].includes(action))gather(action==='all'?8:4);
  return
 }
 if(action==='cancel'){release();return}
 const {group,food}=council,half=group.length===4;
 if(!food){
  if(action in meals||(half&&action==='blameQ')){council.food=action;dialogue();$('council').scrollIntoView?.({block:'nearest'})}
  return
 }
 if(!(action in identity)&&!(half&&action==='blameD'))return;
 // Pick a final personal mean, then solve for the QI and DR changes that produce it.
 const qBad=['empty','blameQ'].includes(food),dBad=['apart','blameD'].includes(action);
 council.before=tension;
 council.elapsed=0;
 council.plans=group.map(a=>{
  const delta=.5*Math.min(a.t,1-a.t);
  const goal=qBad?a.t+delta:a.t*.5;
  const row=othersOf(a).map(b=>{
   const e=a.edges[b.i],out=!group.includes(b);
   // Blame concentrates the damage on absent members, without changing their own rows.
   const wq=food==='blameQ'?(out?2:.35):food==='reserve'?1.6:1;
   const wd=action==='blameD'?(out?2:.35):action==='one'?1.5:.8;
   return {e,q:e.q,d:e.d,wq,wd}
  });
  function at(r,k){
   const q=lerp(r.q,qBad?-1:1,1-(1-k)**r.wq);
   const d=lerp(r.d,dBad?1:0,1-(1-k)**r.wd);
   return {q,d}
  }
  if(qBad!==dBad){
   // Contradictory messages move both axes partially in their respective directions.
   for(const r of row)r.end=at(r,.22)
  }else{
   let lo=0,hi=1;
   for(let j=0;j<40;j++){
    const mid=(lo+hi)/2;
    const value=row.reduce((sum,r)=>{const {q,d}=at(r,mid);return sum+d*(1-q)/2},0)/7;
    if(qBad?value>=goal:value<=goal)hi=mid;else lo=mid
   }
   for(const r of row)r.end=at(r,hi);
  }
  // Limit both the per-axis change and the personal mean change to half the old response.
  if(qBad===dBad){
   const halfway=(goal+a.t)/2;
   let lo=0,hi=.5;
   for(let j=0;j<36;j++){
    const f=(lo+hi)/2;
    const mean=row.reduce((v,r)=>v+lerp(r.d,r.end.d,f)*(1-lerp(r.q,r.end.q,f))/2,0)/7;
    if(qBad?mean>=halfway:mean<=halfway)hi=f;else lo=f
   }
   for(const r of row){
    r.end.q=lerp(r.q,r.end.q,lo);r.end.d=lerp(r.d,r.end.d,lo)
   }
  }else for(const r of row){
   r.end.q=lerp(r.q,r.end.q,.5);r.end.d=lerp(r.d,r.end.d,.5)
  }
  // Scale the previous council outcome by perception. Bound both axes and the mean.
  const scale=.5*speed(a)/1.24;
  if(qBad!==dBad){
   for(const r of row){r.end.q=lerp(r.q,r.end.q,scale);r.end.d=lerp(r.d,r.end.d,scale)}
  }else{
   const meanAt=f=>row.reduce((v,r)=>v+lerp(r.d,r.end.d,f)*(1-lerp(r.q,r.end.q,f))/2,0)/7;
   const target=lerp(a.t,meanAt(1),scale);
   let left=0,right=scale;
   for(let i=0;i<36;i++){
    const m=(left+right)/2;
    if(qBad?meanAt(m)>=target:meanAt(m)<=target)right=m;else left=m
   }
   for(const r of row){r.end.q=lerp(r.q,r.end.q,left);r.end.d=lerp(r.d,r.end.d,left)}
  }
  // Amplify adverse council deltas only, after applying perception and group weights.
  for(const r of row){
   if(qBad)r.end.q=clamp(r.q+1.5*(r.end.q-r.q));
   if(dBad)r.end.d=Math.min(1,r.d+1.5*(r.end.d-r.d))
  }
  return {a,row,duration:1+2.5*a.p,from:a.t}
 });
 council.action=action;
 council.duration=Math.max(...council.plans.map(p=>p.duration));
 note((half?'חצי שבט':'כל השבט')+' · '+(meals[food]||'האחרים גנבו את האוכל')+' · '+(identity[action]||'האחרים לא שייכים'));
 update()
}
function processSpeech(dt){
 const c=council;
 c.elapsed+=dt;
 for(const p of c.plans){
  const f=Math.min(1,c.elapsed/p.duration);
  for(const r of p.row){
   r.e.q=lerp(r.q,r.end.q,f);r.e.d=lerp(r.d,r.end.d,f);
  }
 }
 if(c.elapsed<c.duration){
  if(Math.floor(c.elapsed*10)!==Math.floor((c.elapsed-dt)*10))update();
  return
 }
 sequence++;
 for(const {a} of c.plans){
  remember(a,c.food==='empty'||c.food==='blameQ'?'lie':'truth',sequence);a.message=c.action;a.version=sequence;
  if(a.i)spoken.add(a.i)
 }
 release();
 $('report').textContent='השיחה האחרונה · מתח השבט מ־'+c.before.toFixed(3)+' עד '+tension.toFixed(3)+' | '+c.plans.map(p=>names[p.a.i]+' מ־'+num(p.from)+' ל־'+num(p.a.t)).join(' · ');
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
// Both directions use the pre-contact state. A repeated message reinforces more gently.
const ready=a=>clock+1e-9>=a.cool;
const fresh=(a,b)=>a.stamp>b.stamp||a.version>b.version;
function reflect(a,b,mid){
 // Nudge only this relationship toward the shared pre-contact tension.
 const e=a.edges[b.i];
 if(e.d>0){
  const desired=clamp(1-2*mid/e.d);
  e.q=lerp(e.q,desired,.05*speed(a))
 }
}
function exchange(a,b){
 if(!ready(a)||!ready(b)||a===b||dist(a,b)>88)return false;
 const armed=a.armed||b.armed;
 const social=a.i!==0&&b.i!==0;
 if(!armed&&!(social&&(a.kind||b.kind||a.version||b.version)))return false;
 const labels=[];
 if(social){
  const mid=shared(a,b);
  reflect(a,b,mid);reflect(b,a,mid);
  if(a.kind||b.kind){
   const [source,listener]=a.stamp>=b.stamp?[a,b]:[b,a];
   const kind=source.kind,repeat=listener.kind===kind;
   if(repeat){
    inform(source,echo[kind]);inform(listener,echo[kind])
   }else inform(listener,transfer[kind]);
   remember(listener,kind,source.stamp);
   labels.push((repeat?'חיזוק ':'העברת ')+reports[kind])
  }
  if(a.version||b.version){
   const [sender,receiver]=a.version>=b.version?[a,b]:[b,a];
   const repeated=sender.message===receiver.message;
   if(repeated){adjust(sender,sender.message,.06);adjust(receiver,sender.message,.06)}
   else adjust(receiver,sender.message);
   receiver.version=sender.version;
   labels.push((repeated?'חיזוק ':'העברת ')+(['apart','blameD'].includes(sender.message)?'פיצול':'שייכות'))
  }
  if(labels.length)infections++;
 }
 if(armed){
  for(const [u,v] of [[a,b],[b,a]]){
   const e=u.edges[v.i];
   e.q=clamp(e.q-.105*speed(u));e.d=Math.min(1,e.d+.0475*speed(u))
  }
  shocks++;labels.push('מפגש עם חנית')
 }
 a.cool=b.cool=clock+interval;
 a.goal=b.goal=null;
 pair=[a.i,b.i];
 note(names[a.i]+' ו'+names[b.i]+' · '+labels.join(' · ')+' · מתח משותף בתחילת המפגש '+shared(a,b).toFixed(3));
 return true
}
function strike(){
 // Use one snapshot so an attack cannot trigger a chain within the same frame.
 const due=people.filter(a=>aggressive(a)&&clock+1e-9>=a.nextStrike);
 for(const a of due){
  const b=othersOf(a).sort((u,v)=>dist(a,u)-dist(a,v))[0];
  a.nextStrike=clock+interval;
  const edges=b.edges.filter(Boolean);
  let gain=0;
  for(const e of edges){
   const old=e.d;
   e.d=Math.min(1,old+.1);
   gain+=e.d-old
  }
  b.hitUntil=clock+.8;
  strokes.push({a,b,until:b.hitUntil});
  attacks++;pair=[a.i,b.i];
  note('תקיפה · '+names[a.i]+' נגד '+names[b.i]+' · עלייה בקיטוב של '+names[b.i]+' ב־'+(gain/7).toFixed(3))
 }
 return due.length>0
}
function tick(dt){
 clock+=dt;
 let me=people[0];
 let x=+(keys.ArrowRight||keys.KeyD||0)-(keys.ArrowLeft||keys.KeyA||0),y=+(keys.ArrowDown||keys.KeyS||0)-(keys.ArrowUp||keys.KeyW||0);
 if(x||y)move(me,{x:me.x+x*100,y:me.y+y*100},dt*240);
 else if(target){move(me,target,dt*245);if(!target.i&&dist(me,target)<3)target=null}
 const others=people.slice(1);
 const canSpread=(a,b)=>a.armed||b.armed||a.kind||b.kind||a.version||b.version;
 for(const a of others){
  if(a.lock&&dist(me,a)>105)a.lock=false;
  const next=others.filter(b=>b!==a&&canSpread(a,b)&&ready(b)).sort((b,c)=>Number(fresh(a,c))-Number(fresh(a,b))||dist(a,b)-dist(a,c))[0];
  if(next&&ready(a))a.goal=next;
  else if(!a.goal||a.goal.i||dist(a,a.goal)<6||clock>a.until){
   a.goal={x:55+Math.random()*690,y:65+Math.random()*370};a.until=clock+2+Math.random()*2;
  }
  move(a,a.goal,dt*(a.goal.i?135:48));
 }
 let changed=false;
 for(const a of people)for(const b of people){
  if(a.i<b.i&&exchange(a,b))changed=true
 }
 if(changed)measure();
 if(strike())changed=true;
 const candidate=others.filter(a=>!a.lock&&dist(a,me)<76&&(target?.i?a===target:clock>=quietUntil&&(x||y||target))).sort((a,b)=>dist(a,me)-dist(b,me))[0];
 if(candidate){near=candidate;keys={};target=null;changed=true}
 if(changed)update();else paint()
}
function frame(now){
 const dt=Math.min(.1,(now-(prior||now))/1000);prior=now;
 if(!paused&&!document.hidden){
  if(council?.plans)processSpeech(dt);
  else if(!near&&!council)tick(dt)
 }
 requestAnimationFrame(frame)
}
start();requestAnimationFrame(frame)
