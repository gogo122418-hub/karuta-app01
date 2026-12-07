const cards=lowers.map((text,i)=>({id:i+1,text,columns:verifiedTorifudaColumns[i+1]||null}));
const KEY='karutaMemo_v1';
const EMPTY_DATA={profiles:[{name:'大会用',positions:{}}],active:0,history:[]};
let storageAvailable=false;
function loadData(){
  try { const raw=window.localStorage.getItem(KEY); storageAvailable=true; return raw?JSON.parse(raw):null; }
  catch(e) { storageAvailable=false; return null; }
}
let data=loadData()||JSON.parse(JSON.stringify(EMPTY_DATA));
let selectedCard=null,session=null,tick=null,remaining=900,paused=false,checkMode=false,positionFilter='all',pendingAnswerCard=null;
function persist(){
  try { window.localStorage.setItem(KEY,JSON.stringify(data)); storageAvailable=true; }
  catch(e) { storageAvailable=false; }
  refreshStats();
}
function profile(){return data.profiles[data.active]}
function showTab(id){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id===id));document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x.dataset.tab===id));if(id==='positions')renderPositionBoard();if(id==='history')renderHistory();if(id==='home')refreshStats()}
document.querySelectorAll('nav button').forEach(b=>{b.addEventListener('click',()=>showTab(b.dataset.tab));});
function fillProfiles(){['profileSelect','posProfile'].forEach(id=>{let s=document.getElementById(id);if(!s)return;s.innerHTML='';data.profiles.forEach((p,i)=>{let o=document.createElement('option');o.value=i;o.textContent=p.name;s.append(o)});s.value=data.active})}
function switchProfile(v){data.active=+v;persist();fillProfiles();renderCardList();renderCardEditor()}
function newProfile(){let n=prompt('定位置パターン名を入力');if(!n)return;data.profiles.push({name:n,positions:{}});data.active=data.profiles.length-1;persist();fillProfiles();renderPositionGrid();renderCardList()}
function refreshStats(){document.getElementById('sessions').textContent=data.history.length;let rates=data.history.map(x=>x.rate);document.getElementById('avg').textContent=rates.length?Math.round(rates.reduce((a,b)=>a+b,0)/rates.length)+'%':'—';document.getElementById('best').textContent=rates.length?Math.max(...rates)+'%':'—';let notice=document.getElementById('storageNotice');if(notice)notice.textContent=storageAvailable?'このブラウザにデータを保存します':'この環境では永続保存が使えないため、画面を閉じるとデータが消える場合があります';document.getElementById('registered').textContent=Object.keys(profile().positions).length+' / 100首';const verified=document.getElementById('verifiedDeckCount');if(verified)verified.textContent='1 / 100枚';fillProfiles()}
function positionLabel(i){let row=i<8?1:i<17?2:3;let col=i<8?i+1:i<17?i-7:i-16;return row+'段・'+col+'列'}
const ZONES=['LU','LM','LL','RU','RM','RL'];
function cardZone(id){let v=profile().positions[id];return ZONES.includes(v)?v:null}
function renderPositionBoard(){let p=profile().positions,q=(document.getElementById('cardSearch')?.value||'').trim();ZONES.forEach(z=>{let el=document.getElementById('zone-'+z);if(!el)return;el.innerHTML='';let ids=Object.keys(p).filter(id=>p[id]===z).map(Number).sort((a,b)=>a-b);document.getElementById('count-'+z).textContent=ids.length;ids.filter(id=>{let c=cards[id-1];return !q||String(id).includes(q)||c?.text.includes(q)}).forEach(id=>{let c=cards[id-1];if(!c)return;let b=makeTorifuda(c,'position-card'+(selectedCard===id?' selected':''));b.title=String(id).padStart(2,'0')+'番';b.onclick=e=>{e.stopPropagation();selectedCard=id;renderPositionBoard()};el.append(b)})});let tray=document.getElementById('unplacedCards');tray.innerHTML='';let unplaced=cards.filter(c=>!cardZone(c.id)&&(!q||String(c.id).includes(q)||c.text.includes(q)));unplaced.forEach(c=>{let b=makeTorifuda(c,'position-card'+(selectedCard===c.id?' selected':''));b.title=String(c.id).padStart(2,'0')+'番';b.onclick=()=>{selectedCard=c.id;renderPositionBoard()};tray.append(b)});let n=Object.keys(p).filter(id=>cardZone(Number(id))).length;document.getElementById('unplacedCount').textContent='余り '+(100-n)+'枚';let info=document.getElementById('selectedCardInfo');if(selectedCard){let c=cards[selectedCard-1],z=cardZone(selectedCard);info.textContent='選択中：'+String(selectedCard).padStart(2,'0')+'番「'+(c.columns?c.columns.join('／'):'実物表記未照合')+'」'+(z?' ／ 配置：'+({LU:'左上',LM:'左中',LL:'左下',RU:'右上',RM:'右中',RL:'右下'}[z]):' ／ 余り札');}else info.textContent='札を選択してから、配置したい段を押してください。';updatePositionProgress()}
function renderCardList(){renderPositionBoard()}
function renderCardEditor(){renderPositionBoard()}
function placeSelectedCard(zone){if(!selectedCard){alert('先に余り札または配置済みの札を選択してください');return}profile().positions[selectedCard]=zone;persist();renderPositionBoard()}
function returnSelectedCard(){if(!selectedCard)return;delete profile().positions[selectedCard];persist();renderPositionBoard()}
function clearSelection(){selectedCard=null;renderPositionBoard()}
function setPositionFilter(f){positionFilter=f;renderPositionBoard()}
function updatePositionProgress(){let n=Object.keys(profile().positions).length;let c=document.getElementById('positionCount');if(c)c.textContent=n+' / 100';let r=document.getElementById('positionRemaining');if(r)r.textContent=100-n;let p=document.getElementById('positionPercent');if(p)p.textContent=Math.round(n/100*100)+'%';let bar=document.getElementById('positionProgress');if(bar)bar.style.width=n+'%';let reg=document.getElementById('registered');if(reg)reg.textContent=n+' / 100首'}
function renderPositionGrid(){renderPositionBoard()}
function autoArrange(){return}
function resetPositions(){if(!confirm('このパターンの札をすべて余り札に戻しますか？'))return;profile().positions={};selectedCard=null;persist();renderPositionBoard()}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function assignOwn(arr){
  const prefs=profile().positions;
  const rowZones=[['LU','RU'],['LM','RM'],['LL','RL']];
  const capacities=[8,9,8];
  const rows=[[],[],[]];
  const remaining=new Map(arr.map(c=>[c.id,c]));
  // First honor the registered row. Within each row, left-side preferences
  // are placed from the left edge and right-side preferences from the right.
  rowZones.forEach((zones,rowIndex)=>{
    const left=arr.filter(c=>prefs[c.id]===zones[0]).sort((a,b)=>a.id-b.id);
    const right=arr.filter(c=>prefs[c.id]===zones[1]).sort((a,b)=>a.id-b.id);
    const takeLeft=left.slice(0,Math.min(left.length,capacities[rowIndex]));
    const takeRight=right.slice(0,Math.min(right.length,capacities[rowIndex]-takeLeft.length));
    [...takeLeft,...takeRight].forEach(c=>remaining.delete(c.id));
    rows[rowIndex]={left:takeLeft,right:takeRight};
  });
  // Cards without a registered row (and any overflow) fill remaining spaces;
  // no empty visual slots are left on the 8/9/8 board.
  const overflow=shuffle([...remaining.values()]);
  rows.forEach((row,i)=>{
    const room=capacities[i]-row.left.length-row.right.length;
    row.middle=overflow.splice(0,room);
  });
  const leftovers=overflow;
  // Defensive fallback for overfull preference zones: redistribute overflow.
  leftovers.forEach(c=>{
    const i=capacities.findIndex((cap,j)=>rows[j].left.length+rows[j].middle.length+rows[j].right.length<cap);
    if(i>=0) rows[i].middle.push(c);
  });
  return rows.flatMap(row=>[...row.left,...row.middle,...row.right]);
}
function groupEnemy(arr,mode){
  if(mode==='random') return shuffle(arr);
  // Friend-card relationships come from verified upper-phrase kimariji,
  // never from the first character of the printed lower phrase.
  const groups=new Map();
  const unclassified=[];
  arr.forEach(c=>{
    const key=typeof c.tomofudaKey==='string' ? c.tomofudaKey.trim() : '';
    if(!key){unclassified.push(c);return}
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(c);
  });
  const clusters=[...groups.values()].filter(g=>g.length>1).map(shuffle);
  const singles=[...groups.values()].filter(g=>g.length===1).flat();
  const remainder=shuffle([...unclassified,...singles]);
  if(mode==='group') return shuffle([...clusters.flatMap(g=>g),...remainder]);
  const out=[];
  while(clusters.some(g=>g.length)){
    clusters.forEach(g=>{if(g.length)out.push(g.shift())});
  }
  return shuffle([...out,...remainder]);
}
function makeTorifuda(c,cls='card'){let b=document.createElement('button');b.type='button';b.className=cls;let phrase=document.createElement('span');phrase.className='card-phrase';if(c.columns){phrase.classList.add('verified-columns');c.columns.forEach(line=>{let col=document.createElement('span');col.className='card-column';col.textContent=line;phrase.append(col)})}else{phrase.textContent='表記照合中';phrase.classList.add('unverified-card-text')}let no=document.createElement('span');no.className='card-no';no.textContent=String(c.id);b.append(phrase,no);return b}
function makeBoard(el,arr,back=false,side='own'){el.innerHTML='';let rows=[8,9,8],offset=0;rows.forEach(n=>{let row=document.createElement('div');row.className='boardrow r'+n;arr.slice(offset,offset+n).forEach(c=>{let b=makeTorifuda(c,'card'+(back?' back':''));if(back){b.querySelector('.card-phrase').textContent='';let status=session.answers[c.id];if(status===true)b.classList.add('good');if(status===false)b.classList.add('bad');b.onclick=()=>revealCard(c,side,b)}row.append(b)});el.append(row);offset+=n})}
function startPractice(){let picked=shuffle(cards).slice(0,50),own=shuffle(picked).slice(0,25),enemy=picked.filter(c=>!own.some(o=>o.id===c.id));session={own:assignOwn(own),enemy:groupEnemy(enemy,document.getElementById('enemyMode').value),answers:{},started:Date.now(),duration:+document.getElementById('duration').value};remaining=session.duration*60;paused=false;document.getElementById('setup').classList.add('hidden');document.getElementById('session').classList.remove('hidden');document.getElementById('checking').classList.add('hidden');document.getElementById('result').classList.add('hidden');drawPractice();updateTimer();clearInterval(tick);tick=setInterval(()=>{if(!paused){remaining--;updateTimer();if(remaining<=0)finishEarly()}},1000)}
function drawPractice(){makeBoard(document.getElementById('ownBoard'),session.own);makeBoard(document.getElementById('enemyBoard'),session.enemy)}
function updateTimer(){document.getElementById('timer').textContent=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0')}
function pauseTimer(){paused=!paused;document.getElementById('pauseBtn').textContent=paused?'再開':'一時停止'}
function finishEarly(){clearInterval(tick);document.getElementById('session').classList.add('hidden');document.getElementById('checking').classList.remove('hidden');renderCheck();updateCheckStats()}
function renderCheck(){makeBoard(document.getElementById('checkOwn'),session.own,true,'own');makeBoard(document.getElementById('checkEnemy'),session.enemy,true,'enemy')}
function revealCard(c,side,b){
  pendingAnswerCard=c;
  const panel=document.getElementById('answerPrompt');
  document.getElementById('answerPhrase').textContent=c.columns?c.columns.join('　'):'この札の実物表記は未照合です';
  const current=session.answers[c.id];
  panel.querySelector('h3').textContent=String(c.id).padStart(2,'0')+'番の札';
  panel.classList.remove('hidden');
  panel.scrollIntoView({behavior:'smooth',block:'center'});
  const buttons=panel.querySelectorAll('button');
  buttons[0].textContent=current===true?'覚えていた ✓':'覚えていた';
  buttons[1].textContent=current===false?'覚えていなかった ✓':'覚えていなかった';
}
function setAnswer(value){
  if(!pendingAnswerCard)return;
  session.answers[pendingAnswerCard.id]=value;
  pendingAnswerCard=null;
  document.getElementById('answerPrompt').classList.add('hidden');
  renderCheck();
  updateCheckStats();
}
function updateCheckStats(){let vals=Object.values(session.answers),known=vals.filter(Boolean).length;document.getElementById('checkedCount').textContent=vals.length+'/50';document.getElementById('knownCount').textContent=known;document.getElementById('unknownCount').textContent=vals.length-known}
function saveSession(){if(Object.keys(session.answers).length<50){if(!confirm('未チェックの札が'+(50-Object.keys(session.answers).length)+'枚あります。未チェックは「覚えていなかった」として保存しますか？'))return;[...session.own,...session.enemy].forEach(c=>{if(session.answers[c.id]===undefined)session.answers[c.id]=false})}
let own=session.own,enemy=session.enemy,rate=Math.round(Object.values(session.answers).filter(Boolean).length/50*100),ownRate=Math.round(own.filter(c=>session.answers[c.id]).length/25*100),enemyRate=Math.round(enemy.filter(c=>session.answers[c.id]).length/25*100),elapsedSeconds=Math.max(0,session.duration*60-remaining),missed=[...own,...enemy].filter(c=>!session.answers[c.id]).map(c=>c.id);data.history.unshift({date:new Date().toLocaleString('ja-JP'),rate,ownRate,enemyRate,duration:session.duration,elapsedSeconds,missed,answers:session.answers});persist();document.getElementById('checking').classList.add('hidden');document.getElementById('result').classList.remove('hidden');document.getElementById('resultRate').textContent=rate+'%';document.getElementById('resultOwn').textContent=ownRate+'%';document.getElementById('resultEnemy').textContent=enemyRate+'%';document.getElementById('resultTime').textContent='暗記時間：'+Math.floor(elapsedSeconds/60)+'分'+String(elapsedSeconds%60).padStart(2,'0')+'秒（設定 '+session.duration+'分）';}
function resetPractice(){session=null;document.getElementById('result').classList.add('hidden');document.getElementById('setup').classList.remove('hidden')}
function renderHistory(){
  let el=document.getElementById('historyList');el.innerHTML='';
  if(!data.history.length){el.innerHTML='<div class="panel sub">まだ練習履歴はありません。</div>';return}
  data.history.forEach(h=>{
    let d=document.createElement('div');d.className='panel';
    let title=document.createElement('b');title.textContent=h.date;d.append(title);
    let stats=document.createElement('div');stats.className='statgrid';stats.style.marginTop='8px';
    [[h.rate,'全体'],[h.ownRate,'自陣'],[h.enemyRate,'敵陣']].forEach(([v,label])=>{let box=document.createElement('div');box.className='stat';let b=document.createElement('b');b.textContent=v+'%';let small=document.createElement('small');small.textContent=label;box.append(b,small);stats.append(box)});
    d.append(stats);
    let time=document.createElement('p');time.className='sub';let sec=Number.isFinite(h.elapsedSeconds)?h.elapsedSeconds:(h.duration||0)*60;time.textContent='実際の暗記時間 '+Math.floor(sec/60)+'分'+String(sec%60).padStart(2,'0')+'秒';d.append(time);
    let missed=document.createElement('p');missed.className='sub';missed.textContent='覚えていなかった札：'+((h.missed||Object.keys(h.answers||{}).filter(id=>!h.answers[id]).map(Number)).length? (h.missed||Object.keys(h.answers||{}).filter(id=>!h.answers[id]).map(Number)).sort((a,b)=>a-b).map(id=>String(id).padStart(2,'0')).join('・'):'なし');d.append(missed);
    el.append(d);
  });
}
function clearHistory(){if(confirm('練習履歴をすべて削除しますか？')){data.history=[];persist();renderHistory()}}
fillProfiles();refreshStats();renderCardList();renderPositionGrid();