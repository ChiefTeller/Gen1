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
const points=x=>Math.min(100,Math.max(0,x));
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
let mode='pair',selected=[0,1],phase,base,survival,support,leader,side;
let people,logs,elapsed,paused,destination,keys={},oldTime;
function renderScores(){
 const v=aggregate().value;
 $('support').textContent=support;$('survive').textContent=survival;$('tension').textContent=fmt(v);
 $('sBar').value=support;$('vBar').value=survival;$('tBar').value=v;
}
function renderData(){
 renderScores();
 $('trends').innerHTML=ids.map(i=>{
  const now=mean(qi,i),delta=previous?now-mean(previous,i):0;
  return '<div>'+groups[i]+'<b>'+fmt(now)+'</b><small>מהמרבי '+fmt(pressure(i))+'</small><small class="'+(delta>1e-9?'up':'')+'">'+(Math.abs(delta)<1e-9?'ללא שינוי':(delta>0?'עלה ב-':'ירד ב-')+fmt(Math.abs(delta)))+'</small></div>'
 }).join('');
 const open=phase==='choose';
 $('edit').hidden=!open;
 $('weights').innerHTML=ids.map(i=>'<label>'+short[i]+' · '+groups[i]+' <select aria-label="משקל '+groups[i]+'" data-weight="'+i+'" '+(open?'':'disabled')+'>'+[1,2,3,4,5].map(w=>'<option '+(weights[i]===w?'selected':'')+'>'+w+'</option>').join('')+'</select></label>').join('');
 const fn={pair,dir:tau,d:(i,j)=>dr[i][j],q:(i,j)=>qi[i][j]}[mode];
 const [a,b]=selected;
 for(const btn of $('tabs').children)btn.setAttribute('aria-pressed',btn.dataset.mode===mode);
 $('hint').textContent=(mode==='pair'?'ממוצע שני הכיוונים. ':'מהשורה כלפי העמודה. ')+(open?'בחרו תא לעריכת הקיטוב.':'בחרו תא לבדיקת הקשר.')+(previous&&mode!=='d'?' קו תחתון מסמן שינוי.':'');
 $('lo').textContent=mode==='q'?'−1':'0';$('hi').textContent='1';
 $('lo').parentNode.classList.toggle('reverse',mode==='q');
 $('matrix').innerHTML='<tr><th>קוד</th>'+short.map((s,i)=>'<th title="'+groups[i]+'">'+s+'</th>').join('')+'</tr>'+ids.map(i=>'<tr><th title="'+groups[i]+'">'+short[i]+'</th>'+ids.map(j=>{
  if(i===j)return '<td>—</td>';
  const val=fn(i,j),heat=mode==='q'?(1-val)/2:mode==='d'?val:Math.min(1,val/.25);
  const picked=i===a&&j===b;
  const changed=previous&&mode!=='d'&&(mode==='pair'?Math.abs(pair(i,j)-oldPair(i,j))>1e-10:qi[i][j]!==previous[i][j]);
  return '<td style="background:hsl('+Math.round(143-137*heat)+' 73% 78%)" class="'+(picked?'picked ':'')+(changed?'changed':'')+'"><button data-cell="'+i+','+j+'" aria-label="'+groups[i]+' כלפי '+groups[j]+' '+fmt(val)+'">'+val.toFixed(2).replace(/^0\./,'.')+'</button></td>'
 }).join('')+'</tr>').join('');
 $('hi').textContent=['pair','dir'].includes(mode)?'0.25+':'1';
 $('readout').innerHTML=[[a,b],[b,a]].map(([i,j])=>'<div>'+groups[i]+' כלפי '+groups[j]+'<br><bdi>DR '+dr[i][j].toFixed(2)+' · QI '+qi[i][j].toFixed(2)+' · τ '+fmt(tau(i,j))+'</bdi></div>').join('')+'<b>מתח זוגאי '+fmt(pair(a,b))+'</b>';
 $('slider').value=dr[a][b];
 const x=aggregate();
 $('compare').innerHTML='שיא זוגאי '+fmt(x.peak)+' · '+x.top.map(i=>groups[i]).join(' ו')+(previous?'<br>מתח משוקלל לפני הפעולה '+fmt(base)+'<br>אחרי הפעולה '+fmt(x.value):'');
}
$('weights').onchange=e=>{if(phase==='choose'){weights[+e.target.dataset.weight]=+e.target.value;renderData()}};
$('matrix').onclick=e=>{if(e.target.dataset.cell){selected=e.target.dataset.cell.split(',').map(Number);renderData()}};
$('tabs').onclick=e=>{if(e.target.dataset.mode){mode=e.target.dataset.mode;renderData()}};
$('slider').oninput=e=>{if(phase==='choose'){const [a,b]=selected;dr[a][b]=dr[b][a]=+e.target.value;renderData()}};
$('defaults').onclick=()=>{if(phase==='choose'){dr=matrix(baseline);weights.fill(1);renderData()}};
function actor(i){
 const el=document.createElement(i===10?'div':'button');
 if(i!==10){el.onclick=()=>go(i);el.setAttribute('aria-label','הפגנה נפרדת של '+groups[i])}
 el.className='person'+(i===10?' pm':'');
 el.innerHTML='<svg viewBox="0 0 30 35" aria-hidden="true"><ellipse cx="15" cy="32" rx="13" ry="3" fill="#16282544"/><path fill="#293847" d="M7 23H23V33H17V29H13V33H7Z"/><path fill="'+colors[i]+'" d="M4 17H26V26H4Z"/><path fill="#f6b883" d="M7 6H23V18H7Z"/><path fill="#392e33" d="M5 13V4H8V2H21V4H25V11H21V8H12V10H8V13ZM10 11H12V14H10ZM18 11H20V14H18Z"/>'+(i===10?'<path fill="#ffda43" stroke="#77561e" d="M15-13L18-7 25-7 20-2 22 5 15 1 8 5 10-2 5-7 12-7Z"/><path fill="white" d="M11 18H19L15 25Z"/>':'')+'</svg><span>'+(groups[i]||'ראש הממשלה')+'</span>';
 $('cast').append(el);
 const [x,y]=initial[i];return {x,y,el,i}
}
const right=[1,3,5], villageSide=[6,7,8,0];
const generic=i=>({who:[i],title:'הפגנת '+groups[i],text:'נציגי הקבוצה מבקשים פגישה עם הממשלה.',yes:'לפתוח בשיח עם הנציגים',no:'לדחות את הפנייה'});
const events=[
 {who:[0,1,2,3],title:'הפגנה של השמאל והימין ברחוב',text:'שני המחנות מתאספים ליד מעבר החצייה.'},
 {who:[4],title:'הפגנת חרדים',text:'״אנחנו רוצים יותר עצמאות מהמדינה״',yes:'אנחנו צריכים לעבוד ביחד',no:'לגייס בכוח'},
 {who:[8],title:'הפגנת בדואים',text:'״הורסים לנו את הבתים״',yes:'להפסיק הריסות',no:'להמשיך הריסות'},
 {who:[6],title:'הפגנת ערבים',text:'״אנחנו רוצים יחס שווה״',yes:'לתמוך ביחס שווה',no:'לשמור על יחס מפלה'},
 generic(5),generic(7),generic(9)
];
const costs={gov:70,town:20,village:20};
let budget,development,cycle;
const places={gov:{x:400,y:145,label:'בתשתיות משותפות'},town:{x:128,y:114,label:'בעיר'},village:{x:672,y:114,label:'בכפר'}};
let eventNo,previous,result,arrived;
const activeProtests=new Set(), peakSeconds=new Map();
const ending=()=>support===0?'התמיכה בך נעלמה, סולקת מתפקיד ראש הממשלה':'מתח שיא, המדינה לא שרדה';
function checkEnd(){
 if(survival&&support)return;
 phase='over';destination=visit=null;keys={};people.forEach(p=>p.el.classList.toggle('walk',false))
}
function peakWarning(){
 const warning=$('peak');
 warning.hidden=!peakSeconds.size||phase==='over';
 if(!warning.hidden)warning.textContent='מתח של 90% ומעלה · כל קבוצה מורידה נקודת הישרדות כל 10 שניות. הזמן עד לירידה הבאה — '+[...peakSeconds].map(([i,t])=>groups[i]+' ('+Math.ceil(10-t)+' שנ׳)').join(' · ')
}
function drain(dt){
 let loss=0,refresh=false;
 for(const [i,t] of peakSeconds){
  const n=Math.floor((t+dt+1e-9)/10),next=Math.max(0,t+dt-10*n);
  peakSeconds.set(i,next);loss+=n;
  if(Math.floor(t)!==Math.floor(next))refresh=true
 }
 if(loss){
  score('מתח של 90% ומעלה',0,-loss);checkEnd();ui()
 }else if(refresh)peakWarning()
}
const rivals=team=>ids.filter(j=>!team.includes(j)&&team.some(i=>dr[j][i]>=.4));
let visit,resume,amplified;
const bloc=i=>camps.find(c=>c.includes(i))||[i];
function pressure(i){
 const cap=dr[i].reduce((a,b)=>a+b,0);
 return cap?9*mean(qi,i)/cap:0
}
function go(i){
 if(!moving()||!activeProtests.has(i))return;
 visit=i;destination=null;keys={}
}
const current=()=>events[eventNo%events.length];
const moving=()=>!paused&&['wait','rally'].includes(phase);
const mean=(m,i)=>ids.reduce((v,j)=>v+(i===j?0:dr[i][j]*(1-m[i][j])/2),0)/9;
const oldPair=(i,j)=>(dr[i][j]*(1-previous[i][j])+dr[j][i]*(1-previous[j][i]))/4;
const limit=v=>Math.max(-1,Math.min(1,Math.round(100*v)/100));
const sign=n=>n>0?'+'+n:String(n);
const projects={
 security:{label:'תשתית ביטחון',life:20,support:0,info:0},
 information:{label:'תשתית מידע',life:0,support:0,info:.1},
 welfare:{label:'תשתית רווחה',life:0,support:20,info:0}
};
function investmentButton(){
 const btn=$('invest');
 const atGov=arrived==='gov'&&moving();
 $('projects').hidden=!atGov;
 if(atGov){
  for(const key of Object.keys(projects))$(key).disabled=budget<costs.gov;
  $('projectHint').textContent=budget<costs.gov?'חסרות '+(costs.gov-budget)+' יחידות תקציב לתשתית משותפת':'בחרו תשתית ב־70 · כל בחירה מוסיפה 15 לעיר ולכפר';
 }
 btn.hidden=!arrived||!moving()||atGov;
 if(btn.hidden)return;
 const cost=costs[arrived];
 btn.disabled=budget<cost;
 btn.textContent='להשקיע '+places[arrived].label+' · '+cost+(btn.disabled?' · חסר תקציב':'')
}
function renderBudget(){
 $('cash').textContent=budget;
 $('renew').textContent=Math.ceil(60-cycle)+' שנ׳ לחידוש';
 for(const k of ['town','village']){
  const d=development[k];
  $(k+'Value').textContent=d;
  $(k+'Bar').value=d;
  $(k+'Bar').style.setProperty('--ink',d<10?'#db5037':d<30?'#e79725':'#178175');
  $(k+'Risk').textContent=d<10?'תמיכה והישרדות ↓':d<30?'תמיכה ↓':''
 }
 investmentButton()
}
function economy(dt){
 const prev=cycle;
 cycle+=dt;
 let due=Math.floor((cycle+1e-9)/10)-Math.floor((prev+1e-9)/10);
 if(!due&&Math.floor(prev)===Math.floor(cycle))return;
 if(cycle>=60-1e-9){
  cycle=Math.max(0,cycle-60*Math.floor((cycle+1e-9)/60));
  budget=100
 }
 while(due-->0&&phase!=='over'){
  let ds=0,dv=0;
  for(const k of ['town','village']){
   const d=development[k]=points(development[k]-3);
   if(d<30)ds--;
   if(d<10)dv--
  }
  if(ds){score('מחסור בפיתוח',ds,dv);checkEnd();ui()}
 }
 renderBudget()
}
function draw(){
 for(const p of people){
  p.el.style.left=p.x/8+'%';p.el.style.top=p.y/5.6+'%';
  p.el.classList.toggle('focus',p.i===leader||camps[side]?.includes(p.i)===true);
  p.el.classList.toggle('protest',['rally','side','speech','policy'].includes(phase)&&current().who.includes(p.i))
 }
 const me=people[10];
 const place=Object.keys(places).find(k=>Math.hypot(me.x-places[k].x,me.y-places[k].y)<93);
 if(arrived!==place){arrived=place;investmentButton()}
}
function ui(){
 const btn=(act,label,cls='')=>'<button data-action="'+act+'" class="'+cls+'">'+label+'</button>';
 const ev=current();
 for(const p of people)if(p.i!==10){
  p.el.disabled=!moving()||!activeProtests.has(p.i);
  p.el.classList.toggle('strike',activeProtests.has(p.i))
 }
 $('extra').innerHTML=moving()&&activeProtests.size?'<strong>הפגנות נפרדות · לבחירתכם</strong>'+[...activeProtests].map(i=>btn(i,groups[i]+' · '+Number((100*pressure(i)).toFixed(2))+'%')).join(''):'';
 let title,body,options='';
 $('stage').textContent=phase==='choose'?'01 / הקמת ממשלה':'הפגנה '+(eventNo+1)+' · '+(phase==='wait'?'בדרך':phase==='rally'?'ברחוב':'החלטה');
 $('role').textContent=phase==='choose'?'':(leader===null?'מנהיג של כולם · ללא מכפיל':'ייצוג · '+groups[leader]);
 $('time').textContent=phase==='wait'?Math.ceil(10-elapsed)+' s':'';
 $('actions').classList.toggle('groups',phase==='choose');
 peakWarning();$('pause').hidden=['choose','over'].includes(phase);
 $('pause').textContent=paused?'המשך':'השהיה';$('shade').hidden=!paused&&phase!=='over';
 $('shade').textContent=phase==='over'?ending():'המשחק בהשהיה';
 $('rally').hidden=phase!=='rally'||paused;
 $('travel').hidden=!moving();
 $('gov').disabled=$('village').disabled=$('town').disabled=!moving();
 if(phase==='choose'){
  title='תחבר!';body='איזו קבוצה אתם מייצגים? בחירה בקבוצה מוסיפה 5 תמיכה ומפחיתה 2 הישרדות. מנהיג של כולם מאבד 5 תמיכה ומקבל 5 הישרדות. כשהחלטה מיטיבה עם המחנה שלכם, הפגיעה ב-QI של מי שמפסיד מוכפלת. למנהיג של כולם אין מכפיל.';
  options=groups.map((g,i)=>btn(i,g)).join('')+btn(10,'מנהיג של כולם','everyone');
 }else if(phase==='over'){
  $('stage').textContent='סוף המשחק';title=ending();body=support?'סיכויי ההישרדות הגיעו לאפס.':'התמיכה הציבורית הגיעה לאפס.';
  options=btn('restart','להתחיל מהתחלה','peace')
 }else if(phase==='visit'){
  $('stage').textContent='הפגנה נפרדת';title='הפגנת '+groups[visit];
  body='תמיכה בהפגנה תוסיף 5 לתמיכה הציבורית ותפחית 5 מההישרדות. התנגדות תהפוך את הניקוד.';
  const affected=rivals([visit]);
  body+=affected.length?' תמיכה תוריד QI אצל '+affected.map(j=>groups[j]).join(', ')+'.':' אין קבוצה עם DR של 0.40 ומעלה מול המפגינים.';
  options=btn('back','לתמוך בהפגנה')+btn('oppose','להתנגד להפגנה')+btn('leave','להמשיך בלי להתערב','secondary')
 }else if(phase==='wait'){
  title=eventNo?'ההפגנה הבאה':'הממשלה יצאה לדרך';
  body=ev.title+' בעוד כמה שניות. השקיעו בעיר או בכפר, או גשו לממשלה לתשתית משותפת.';
 }else if(phase==='rally'){
  title=ev.title;body=ev.text+' התקרבו למעבר החצייה כדי להגיב.';
  options=btn('walk','ללכת להפגנה')
 }else if(phase==='side'){
  title='למי תפנו?';body='בחרו את הקהל שישמע את הנאום. התמיכה תעלה ב-3 נקודות.';
  options=sides.map((s,i)=>btn(i,'לפנות אל '+s)).join('')
 }else if(phase==='speech'){
  title='נאום מול '+sides[side];body='מה תגידו למפגינים?';
  options=btn('peace','צריכים ללמוד לעבוד ביחד','peace')+btn('fight','צריכים להפיל את הצד השני בכל מחיר!','conflict')
 }else{
  title=ev.title;body=ev.text;
  options=btn('yes',ev.yes,'peace')+btn('no',ev.no,'conflict')
 }
 $('question').innerHTML='<h2>'+title+'</h2><p>'+body+'</p>';
 $('actions').innerHTML=options;
 $('result').textContent=result;
 $('log').innerHTML=logs.slice(0,3).map(t=>'<div>'+t+'</div>').join('');
 renderScores();draw();renderBudget()
}
function reset(){
 phase='choose';keys={};oldTime=0;paused=false;elapsed=eventNo=0;side=leader=destination=previous=null;activeProtests.clear();peakSeconds.clear();visit=resume=null;
 result='';
 cycle=0;budget=100;development={town:70,village:70};arrived=null;
 survival=75;support=50;logs=[];qi=matrix(()=>.4);mode='pair';selected=[0,1];
 $('cast').replaceChildren();people=initial.map((_,i)=>actor(i));ui();renderData()
}
function start(i){
 if(phase!=='choose')return;
 leader=i===10?null:i;
 const gain=i===10?-5:5,life=i===10?5:-2;
 support+=gain;survival+=life;
 logs=[(groups[i]||'מנהיג של כולם')+' · תמיכה '+sign(gain)+' · הישרדות '+sign(life)];
 phase='wait';oldTime=0;ui();renderData()
}
function walk(){
 if(phase==='rally'&&!paused){visit=null;destination={x:400,y:315}}
}
function travel(k){
 if(!moving())return;
 visit=null;destination=places[k]
}
function choose(i){
 side=i;support=points(support+3);logs.unshift('פנייה אל '+sides[i]+' · תמיכה +3');
 phase='speech';ui()
}
function before(){
 base=aggregate().value;previous=qi.map(row=>row.slice());
}
function change(i,amount,targets=ids){
 for(const j of targets)if(i!==j)qi[i][j]=limit(qi[i][j]+amount)
}
function apply(effects){
 const boost=leader!==null&&effects.some(([i,n])=>n>0&&bloc(leader).includes(i));
 amplified=boost&&effects.some(([,n])=>n<0);
 for(const [i,n,targets] of effects)change(i,n*(boost&&n<0?2:1),targets)
}
function showChanges(label){
 const ended=[];
 for(const i of ids){
  const level=pressure(i);
  if(level<0.90-1e-10)peakSeconds.delete(i);
  else if(!peakSeconds.has(i))peakSeconds.set(i,0);
  if(level>=.5-1e-10)activeProtests.add(i);
  else if(level<.3-1e-10&&activeProtests.delete(i))ended.push(groups[i])
 }
 if(visit!==null&&!activeProtests.has(visit))visit=null;
 checkEnd();
 const up=[],down=[];
 for(const i of ids){
  const diff=mean(qi,i)-mean(previous,i);
  if(diff>1e-10)up.push(groups[i]);
  if(diff< -1e-10)down.push(groups[i])
 }
 const now=aggregate().value;
 result=label+(amplified?' · פגיעה כפולה ב־QI':'')+' · מתח משוקלל מ-'+fmt(base)+' ל-'+fmt(now)+'. '+(up.length?'המתח עלה אצל '+up.join(', ')+'. ':'')+(down.length?'המתח ירד אצל '+down.join(', ')+'.':'')+(!up.length&&!down.length?'המתח נשאר קבוע.':'');
 if(ended.length)result+=' סיימו להפגין בנפרד — '+ended.join(', ')+'.';
 mode='dir';
 const i=ids.find(i=>ids.some(j=>previous[i][j]!==qi[i][j]));
 if(i!==undefined)selected=[i,ids.find(j=>previous[i][j]!==qi[i][j])];
 ui();renderData()
}
function invest(key){
 if(!moving()||!arrived||budget<costs[arrived])return;
 const project=arrived==='gov'&&Object.hasOwn(projects,key)?projects[key]:null;
 if(arrived==='gov'?!project:key!==undefined)return;
 budget-=costs[arrived];
 if(arrived==='gov'){
  before();
  for(const k of ['town','village'])development[k]=points(development[k]+15);
  apply(project.info?ids.map(i=>[i,project.info]):[]);
  score(project.label,project.support,project.life);
  showChanges(project.label+' · פיתוח לשני היישובים');
  return
 }
 development[arrived]=points(development[arrived]+15);
 const delta=arrived==='village' ? .1 : -.1;
 before();
 apply([...villageSide.map(i=>[i,delta]),...right.map(i=>[i,-delta])]);
 showChanges('השקעה '+places[arrived].label)
}
function decide(action){
 if(phase!=='speech'&&phase!=='policy')return;
 before();
 const ev=current(),i=ev.who[0];
 let ds,dv,label;
 if(phase==='speech'){
  const good=action==='peace';
  apply([...camps[side].map(i=>[i,.6,camps[1-side]]),
         ...(good?camps[1-side]:rivals(camps[side])).map(i=>[i,good ? .6 : -.6,camps[side]])]);
  ds=good?-2:4;dv=good?0:-5;
  label=good?'שיתוף פעולה':'נאום עימות'
 }else{
  const good=action==='yes',delta=good ? .4 : -.4;
  label=ev[action];ds=good?-5:5;dv=-ds;
  const opposite=good?rivals([i]):i===8?right:i===6?rivals([i]):[];
  apply([[i,delta],...opposite.map(j=>[j,-delta])])
 }
 score(label,ds,dv);

 side=null;eventNo++;elapsed=0;phase='wait';destination={x:400,y:207};keys={};
 showChanges(label)
}
function score(label,ds,dv){
 const s=support,v=survival;
 support=points(s+ds);survival=Math.min(100,Math.max(0,v+dv));
 logs.unshift(label+' · תמיכה '+sign(support-s)+' · הישרדות '+sign(survival-v));
 logs.length=Math.min(6,logs.length)
}
function respond(a){
 const i=visit;
 phase=resume;resume=visit=null;
 if(a==='leave'){ui();return}
 const yes=a==='back',label=(yes?'תמיכה בהפגנת ':'התנגדות להפגנת ')+groups[i];
 before();apply([[i,yes ? .4 : -.4],...(yes?rivals([i]).map(j=>[j,-.4]):[])]);
 score(label,yes?5:-5,yes?-5:5);
 showChanges(label)
}
$('extra').onclick=e=>{if(e.target.dataset.action!==undefined)go(+e.target.dataset.action)};
$('actions').onclick=e=>{
 const a=e.target.dataset.action;if(a===undefined||paused)return;
 if(phase==='over')reset();
 else if(phase==='visit')respond(a);
 else if(phase==='choose')start(+a);
 else if(phase==='rally')walk();
 else if(phase==='side')choose(+a);
 else decide(a)
};
$('gov').onclick=$('toGov').onclick=()=>travel('gov');
$('town').onclick=$('toCity').onclick=()=>travel('town');
$('village').onclick=$('toVillage').onclick=()=>travel('village');
$('invest').onclick=()=>invest();
for(const key of Object.keys(projects))$(key).onclick=()=>invest(key);
$('rally').onclick=walk;$('reset').onclick=reset;
$('pause').onclick=()=>{paused=!paused;keys={};oldTime=0;ui()};
$('map').onclick=e=>{
 if(!moving()||e.target.closest('button'))return;
 visit=null;const r=$('map').getBoundingClientRect();
 destination={x:(e.clientX-r.left)*800/r.width,y:(e.clientY-r.top)*560/r.height};
 
};
window.onkeydown=e=>{
 if(moving()&&/^(Arrow(Left|Right|Down|Up)|Key[WASD])$/.test(e.code)){
  e.preventDefault();keys[e.code]=true;visit=null;destination=null;
 }
};
window.onkeyup=e=>delete keys[e.code];window.onblur=()=>keys={};
document.onvisibilitychange=()=>{oldTime=0;keys={}};
function position(i){
 const ev=current();
 if(phase==='wait'||!ev.who.includes(i))return initial[i];
 return ev.who.length===1?[274,317]:protest[i]
}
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
  const [x,y]=position(i);
  move(people[i],x+21*Math.sin(elapsed*.84+i),y+14*Math.cos(elapsed+i*2),dt*145);
 }
 const me=people[10],dx=+(keys.ArrowRight||keys.KeyD||0)-(keys.ArrowLeft||keys.KeyA||0),dy=+(keys.ArrowDown||keys.KeyS||0)-(keys.ArrowUp||keys.KeyW||0);
 if(dx||dy)move(me,me.x+dx*200,me.y+dy*200,dt*208);
 else if(visit!==null){
  const p=people[visit];move(me,p.x,p.y,dt*208);
  if(Math.hypot(me.x-p.x,me.y-p.y)<55){
   resume=phase;phase='visit';people.forEach(p=>p.el.classList.toggle('walk',false));ui();return
  }
 }else if(destination){
  move(me,destination.x,destination.y,dt*208);
  if(Math.hypot(me.x-destination.x,me.y-destination.y)<3)destination=null;
 }else me.el.classList.toggle('walk',false);
 if(visit===null&&phase==='rally'&&elapsed>=12.4&&Math.hypot(me.x-400,me.y-315)<68){
  phase=current().who.length===1?'policy':'side';destination=null;keys={};people.forEach(p=>p.el.classList.toggle('walk',false));ui()
 }
 draw()
}
function frame(now){
 const dt=oldTime?(now-oldTime)/1000:0;oldTime=now;
 if(!document.hidden&&!paused&&phase!=='choose'&&phase!=='over'){
  economy(dt);
  if(phase!=='over'&&peakSeconds.size)drain(dt);
  if(moving())tick(dt)
 }
 requestAnimationFrame(frame)
}
reset();requestAnimationFrame(frame)
