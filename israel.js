'use strict';
const $=id=>document.getElementById(id);
const groups=['חילונים שמאל','חילונים ימין','מסורתיים שמאל','מסורתיים ימין','חרדים','מתיישבים','ערבים','דרוזים','בדואים','נוצרים'];
const short=['ח״ש','ח״י','מ״ש','מ״י','חר','מת','ער','דר','בד','נצ'];
const camps=[[0,2],[1,3]], sides=['השמאל','הימין'];
const ids=groups.map((_,i)=>i);
const initial=[[95,174],[690,166],[100,320],[700,318],[223,213],[576,213],[96,432],[267,477],[531,473],[697,432],[400,210]];
const protest=[[215,283],[585,283],[269,352],[531,352]];
const colors=['#5a70d0','#ca573d','#5a70d0','#ca573d','#2d3948','#ae682e','#13866d','#8d528a','#b18b26','#34849b','#214768'];
const fmt=x=>x.toFixed(3);
const points=x=>Math.min(100,Math.max(1,x));
const matrix=fn=>ids.map(i=>ids.map(j=>fn(i,j)));
function baseline(i,j){
 if(i===j)return 0;
 if(i>j)return baseline(j,i);
 if(i===7&&j===8)return .25;
 if(i===7||j===7)return .2;
 if(i===8||j===8)return .3;
 if(j<4)return i%2!==j%2 ? .5 : .4;
 if(camps[0].includes(i)&&(j===4||j===5))return .5;
 if(camps[1].includes(i)&&j===6)return .5;
 if(camps[1].includes(i)&&j===9)return .4;
 if(i===4&&j===6)return .2;
 return .3
}
let dr=matrix(baseline),weights=ids.map(()=>1),qi;
const tau=(i,j)=>dr[i][j]*(1-qi[i][j])/2;
const pair=(i,j)=>(tau(i,j)+tau(j,i))/2;
function aggregate(){
 let sum=0,total=0,peak=-1,top=[];
 for(let i=0;i<10;i++)for(let j=i+1;j<10;j++){
  const w=weights[i]*weights[j],t=pair(i,j);
  sum+=w*t;total+=w;
  if(t>peak){peak=t;top=[i,j]}
 }
 return {value:sum/total,peak,top}
}
let mode='pair',selected=[0,1],phase,base,survival,support,leader,side,speech;
let people,logs,elapsed,paused,destination,keys={},oldTime;
const steps={choose:'01 / הקמת ממשלה',wait:'02 / תחילת הכהונה',rally:'03 / הרחוב',side:'04 / בחירת קהל',speech:'05 / הנאום',end:'06 / תוצאות הנאום'};
function renderScores(){
 const v=aggregate().value;
 $('support').textContent=support;$('survive').textContent=survival;$('tension').textContent=fmt(v);
 $('sBar').value=support;$('vBar').value=survival;$('tBar').value=v;
}
function renderData(){
 renderScores();
 const open=phase==='choose';
 $('edit').hidden=!open;
 $('weights').innerHTML=ids.map(i=>'<label>'+short[i]+' · '+groups[i]+' <select aria-label="משקל '+groups[i]+'" data-weight="'+i+'" '+(open?'':'disabled')+'>'+[1,2,3,4,5].map(w=>'<option '+(weights[i]===w?'selected':'')+'>'+w+'</option>').join('')+'</select></label>').join('');
 const fn={pair,dir:tau,d:(i,j)=>dr[i][j],q:(i,j)=>qi[i][j]}[mode];
 const [a,b]=selected;
 for(const btn of $('tabs').children)btn.setAttribute('aria-pressed',btn.dataset.mode===mode);
 $('hint').textContent=(mode==='pair'?'ממוצע שני הכיוונים. ':'מהשורה כלפי העמודה. ')+(open?'בחרו תא לעריכת הקיטוב.':'בחרו תא לבדיקת הקשר.')+(phase==='end'&&mode!=='d'?' קו תחתון מסמן שינוי.':'');
 $('lo').textContent=mode==='q'?'−1':'0';$('hi').textContent='1';
 $('lo').parentNode.classList.toggle('reverse',mode==='q');
 $('matrix').innerHTML='<tr><th>קוד</th>'+short.map((s,i)=>'<th title="'+groups[i]+'">'+s+'</th>').join('')+'</tr>'+ids.map(i=>'<tr><th title="'+groups[i]+'">'+short[i]+'</th>'+ids.map(j=>{
  if(i===j)return '<td>—</td>';
  const val=fn(i,j),heat=mode==='q'?(1-val)/2:mode==='d'?val:Math.min(1,val/.25);
  const picked=i===a&&j===b;
  const changed=phase==='end'&&mode!=='d'&&(qi[i][j]!==.4||(mode==='pair'&&qi[j][i]!==.4));
  return '<td style="background:hsl('+Math.round(143-137*heat)+' 73% 78%)" class="'+(picked?'picked ':'')+(changed?'changed':'')+'"><button data-cell="'+i+','+j+'" aria-label="'+groups[i]+' כלפי '+groups[j]+' '+fmt(val)+'">'+val.toFixed(2).replace(/^0\./,'.')+'</button></td>'
 }).join('')+'</tr>').join('');
 $('hi').textContent=['pair','dir'].includes(mode)?'0.25+':'1';
 $('readout').innerHTML=[[a,b],[b,a]].map(([i,j])=>'<div>'+groups[i]+' כלפי '+groups[j]+'<br><bdi>DR '+dr[i][j].toFixed(2)+' · QI '+qi[i][j].toFixed(2)+' · τ '+fmt(tau(i,j))+'</bdi></div>').join('')+'<b>מתח זוגאי '+fmt(pair(a,b))+'</b>';
 $('slider').value=dr[a][b];
 const x=aggregate();
 $('compare').innerHTML='שיא זוגאי '+fmt(x.peak)+' · '+x.top.map(i=>groups[i]).join(' ו')+(phase==='end'?'<br>מתח משוקלל לפני הנאום '+fmt(base)+'<br>אחרי הנאום '+fmt(x.value):'');
}
$('weights').onchange=e=>{if(phase==='choose'){weights[+e.target.dataset.weight]=+e.target.value;renderScores()}};
$('matrix').onclick=e=>{if(e.target.dataset.cell){selected=e.target.dataset.cell.split(',').map(Number);renderData()}};
$('tabs').onclick=e=>{if(e.target.dataset.mode){mode=e.target.dataset.mode;renderData()}};
$('slider').oninput=e=>{if(phase==='choose'){const [a,b]=selected;dr[a][b]=dr[b][a]=+e.target.value;renderData()}};
$('defaults').onclick=()=>{if(phase==='choose'){dr=matrix(baseline);weights.fill(1);renderData()}};
function actor(i){
 const el=document.createElement('div');
 el.className='person'+(i===10?' pm':'');
 el.innerHTML='<svg viewBox="0 0 30 35" aria-hidden="true"><ellipse cx="15" cy="32" rx="13" ry="3" fill="#16282544"/><path fill="#293847" d="M7 23H23V33H17V29H13V33H7Z"/><path fill="'+colors[i]+'" d="M4 17H26V26H4Z"/><path fill="#f6b883" d="M7 6H23V18H7Z"/><path fill="#392e33" d="M5 13V4H8V2H21V4H25V11H21V8H12V10H8V13ZM10 11H12V14H10ZM18 11H20V14H18Z"/>'+(i===10?'<path fill="#ffda43" stroke="#77561e" d="M15-13L18-7 25-7 20-2 22 5 15 1 8 5 10-2 5-7 12-7Z"/><path fill="white" d="M11 18H19L15 25Z"/>':'')+'</svg><span>'+(groups[i]||'ראש הממשלה')+'</span>';
 $('cast').append(el);
 const [x,y]=initial[i];return {x,y,el,i}
}
function draw(){
 for(const p of people){
  p.el.style.left=p.x/8+'%';p.el.style.top=p.y/5.6+'%';
  p.el.classList.toggle('focus',p.i===leader||camps[side]?.includes(p.i)===true);
  p.el.classList.toggle('protest',p.i<4&&elapsed>=10);
 }
}
function ui(){
 const btn=(act,label,cls='')=>'<button data-action="'+act+'" class="'+cls+'">'+label+'</button>';
 let title,body,options='';
 $('stage').textContent=steps[phase];$('time').textContent=phase==='wait'?Math.ceil(10-elapsed)+' s':'';
 $('actions').classList.toggle('groups',phase==='choose');
 $('pause').hidden=!['wait','rally'].includes(phase);
 $('pause').textContent=paused?'המשך':'השהיה';$('shade').hidden=!paused;
 $('rally').hidden=phase!=='rally'||paused;
 if(phase==='choose'){
  title='תחבר!';body='איזו קבוצה אתם מייצגים? בחירה בקבוצה תוסיף 5 נקודות תמיכה. מנהיג של כולם יקבל נקודה אחת. בכל בחירה תאבדו 2 נקודות הישרדות.';
  options=groups.map((g,i)=>btn(i,g)).join('')+btn(10,'מנהיג של כולם','everyone');
 }else if(phase==='wait'){
  title='הממשלה יצאה לדרך';body='אתם ליד בניין הממשלה. אפשר ללכת בין היישוב לכפר ולבחון את מפת היחסים למטה. בעוד רגע תגיע התראה.';
 }else if(phase==='rally'){
  title='הפגנה של השמאל והימין ברחוב';body='שני המחנות מתאספים ליד מעבר החצייה. התקרבו למרכז הכביש כדי לדבר עם המפגינים.';
  options=btn('walk','ללכת להפגנה');
 }else if(phase==='side'){
  title='למי תפנו?';body='בחרו את הקהל שישמע את הנאום. התמיכה תעלה ב-3 נקודות.';
  options=sides.map((s,i)=>btn(i,'לפנות אל '+s)).join('')
 }else if(phase==='speech'){
  title='נאום מול '+sides[side];body='החילונים והמסורתיים במחנה מחכים לתשובה. מה תגידו להם?';
  options=btn('peace','צריכים ללמוד לעבוד ביחד','peace')+btn('fight','צריכים להפיל את הצד השני בכל מחיר!','conflict');
 }else{
  title='אחרי הנאום';const now=aggregate().value;
  body='המתח המשוקלל '+(Math.abs(now-base)<1e-10?'נשאר '+fmt(now):(now>base?'עלה':'ירד')+' מ-'+fmt(base)+' ל-'+fmt(now))+'. איכות המידע של '+sides[side]+' כלפי '+sides[1-side]+' השתנתה מ-0.40 ל-'+(speech==='peace'?'0.70':'0.10')+'. הכיוון ההפוך נשאר 0.40.';
  options=btn('inspect','לראות את ארבעת הקשרים')+btn('retry','לנסות נאום אחר מאותה נקודה','secondary')
 }
 $('question').innerHTML='<h2>'+title+'</h2><p>'+body+'</p>';
 $('actions').innerHTML=options;$('log').innerHTML=logs.map(t=>'<div>'+t+'</div>').join('');
 renderScores();draw()
}
function reset(){
 phase='choose';keys={};oldTime=0;paused=false;elapsed=0;side=leader=speech=destination=null;
 survival=75;support=50;logs=[];qi=matrix(()=>.4);mode='pair';selected=[0,1];
 $('cast').replaceChildren();people=initial.map((_,i)=>actor(i));ui();renderData()
}
function start(i){
 if(phase!=='choose')return;
 leader=i===10?null:i;const gain=i===10?1:5;
 support=points(support+gain);survival=points(survival-2);
 logs=[(groups[i]||'מנהיג של כולם')+' · תמיכה +'+gain+' · הישרדות −2'];
 phase='wait';oldTime=0;ui();renderData()
}
function walk(){if(phase==='rally'&&!paused)destination={x:400,y:315}}
function choose(i){
 side=i;support=points(support+3);logs.unshift('פנייה אל '+sides[i]+' · תמיכה +3');
 base=aggregate().value;phase='speech';ui()
}
function speak(action){
 const good=action==='peace';speech=action;
 for(const i of camps[side])for(const j of camps[1-side])qi[i][j]=good ? .7 : .1;
 support=points(support+(good?-2:4));survival=points(survival-(good?0:5));
 logs.unshift(good?'שיתוף פעולה · תמיכה −2 · הישרדות ללא שינוי':'עימות · תמיכה +4 · הישרדות −5');
 selected=[camps[side][0],camps[1-side][0]];mode='dir';phase='end';ui();renderData()
}
function retry(){
 support-=speech==='peace'?-2:4;survival+=speech==='peace'?0:5;
 logs.shift();qi=matrix(()=>.4);phase='speech';ui();renderData()
}
$('actions').onclick=e=>{
 const a=e.target.dataset.action;if(a===undefined||paused)return;
 if(phase==='choose')start(+a);
 else if(phase==='rally')walk();
 else if(phase==='side')choose(+a);
 else if(phase==='speech')speak(a);
 else if(phase==='end'&&a==='retry')retry();
 else if(a==='inspect'){$('tabs').scrollIntoView({block:'start'})}
};
$('rally').onclick=walk;$('reset').onclick=reset;
$('pause').onclick=()=>{paused=!paused;keys={};oldTime=0;ui()};
const moving=()=>!paused&&['wait','rally'].includes(phase);
$('map').onclick=e=>{
 if(!moving()||e.target===$('rally'))return;
 const r=$('map').getBoundingClientRect();
 destination={x:(e.clientX-r.left)*800/r.width,y:(e.clientY-r.top)*560/r.height};
};
window.onkeydown=e=>{
 if(moving()&&/^(Arrow(Left|Right|Down|Up)|Key[WASD])$/.test(e.code)){
  e.preventDefault();keys[e.code]=true;destination=null
 }
};
window.onkeyup=e=>delete keys[e.code];window.onblur=()=>keys={};
document.onvisibilitychange=()=>{oldTime=0;keys={}};
function move(p,x,y,step){
 const d=Math.hypot(x-p.x,y-p.y),k=d?Math.min(1,step/d):0;
 p.x=Math.min(745,Math.max(55,p.x+(x-p.x)*k));p.y=Math.min(510,Math.max(74,p.y+(y-p.y)*k));
 p.el.classList.toggle('walk',d>2);
}
function tick(dt){
 elapsed+=dt;
 if(phase==='wait'){
  if(elapsed>=10-1e-8){elapsed=10;phase='rally';ui()}
  else $('time').textContent=Math.ceil(10-elapsed)+' s'
 }
 for(let i=0;i<10;i++){
  const [x,y]=phase==='rally'&&i<4?protest[i]:initial[i];
  move(people[i],x+21*Math.sin(elapsed*.84+i),y+14*Math.cos(elapsed+i*2),dt*145);
 }
 const me=people[10],dx=+(keys.ArrowRight||keys.KeyD||0)-(keys.ArrowLeft||keys.KeyA||0),dy=+(keys.ArrowDown||keys.KeyS||0)-(keys.ArrowUp||keys.KeyW||0);
 if(dx||dy)move(me,me.x+dx*200,me.y+dy*200,dt*208);
 else if(destination){
  move(me,destination.x,destination.y,dt*208);
  if(Math.hypot(me.x-destination.x,me.y-destination.y)<3)destination=null;
 }else me.el.classList.toggle('walk',false);
 if(phase==='rally'&&elapsed>=11.3&&Math.hypot(me.x-400,me.y-315)<68){
  phase='side';destination=null;keys={};people.forEach(p=>p.el.classList.toggle('walk',false));ui()
 }
 draw()
}
function frame(now){
 const dt=oldTime?(now-oldTime)/1000:0;oldTime=now;
 if(moving()&&!document.hidden)tick(dt);
 requestAnimationFrame(frame)
}
reset();requestAnimationFrame(frame)
