const cards=lowers.map((text,i)=>({id:i+1,text,kimariji:kimarijiById[i],columns:verifiedTorifudaColumns[i+1]||null}));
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
function profile(){const p=data.profiles[data.active];p.positions ||= {};p.orders ||= {};return p}
function showTab(id){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id===id));document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x.dataset.tab===id));if(id==='positions')renderPositionBoard();if(id==='history')renderHistory();if(id==='home')refreshStats()}
document.querySelectorAll('nav button').forEach(b=>{b.addEventListener('click',()=>showTab(b.dataset.tab));});
function fillProfiles(){['profileSelect','posProfile'].forEach(id=>{let s=document.getElementById(id);if(!s)return;s.innerHTML='';data.profiles.forEach((p,i)=>{let o=document.createElement('option');o.value=i;o.textContent=p.name;s.append(o)});s.value=data.active})}
function switchProfile(v){data.active=+v;persist();fillProfiles();renderCardList();renderCardEditor()}
function newProfile(){let n=prompt('定位置パターン名を入力');if(!n)return;data.profiles.push({name:n,positions:{}});data.active=data.profiles.length-1;persist();fillProfiles();renderPositionGrid();renderCardList()}
function refreshStats(){document.getElementById('sessions').textContent=data.history.length;let rates=data.history.map(x=>x.rate);document.getElementById('avg').textContent=rates.length?Math.round(rates.reduce((a,b)=>a+b,0)/rates.length)+'%':'—';document.getElementById('best').textContent=rates.length?Math.max(...rates)+'%':'—';let notice=document.getElementById('storageNotice');if(notice)notice.textContent=storageAvailable?'このブラウザにデータを保存します':'この環境では永続保存が使えないため、画面を閉じるとデータが消える場合があります';document.getElementById('registered').textContent=Object.keys(profile().positions).length+' / 100首';const verified=document.getElementById('verifiedDeckCount');if(verified)verified.textContent='1 / 100枚';fillProfiles()}
function positionLabel(i){let row=i<8?1:i<17?2:3;let col=i<8?i+1:i<17?i-7:i-16;return row+'段・'+col+'列'}
const ZONES=['LU','LM','LL','RU','RM','RL'];
function cardZone(id){let v=profile().positions[id];return ZONES.includes(v)?v:null}
function orderedZoneIds(zone){const p=profile(),saved=p.orders[zone]||[];const valid=saved.filter(id=>p.positions[id]===zone);const missing=Object.keys(p.positions).filter(id=>p.positions[id]===zone&&!valid.includes(+id)).map(Number).sort((a,b)=>a-b);p.orders[zone]=[...valid,...missing];return p.orders[zone]}
function makePositionCard(c,zone,index){const wrap=document.createElement('div');wrap.className='position-card-wrap';wrap.dataset.cardId=c.id;wrap.dataset.zone=zone||'tray';wrap.addEventListener('pointerdown',e=>{if(e.target.closest('.position-shift'))return;dragCardId=c.id;dragStartX=e.clientX;dragMoved=false;wrap.setPointerCapture?.(e.pointerId)});wrap.addEventListener('pointermove',e=>{if(dragCardId===c.id&&Math.abs(e.clientX-dragStartX)>7)dragMoved=true});wrap.addEventListener('pointerup',e=>{if(dragCardId!==c.id)return;const from=dragCardId;dragCardId=null;if(!dragMoved)return;const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.position-card-wrap');if(target&&target.dataset.cardId!==String(from)){moveCardToTarget(from,Number(target.dataset.cardId),target.dataset.zone)}else{const targetZone=document.elementFromPoint(e.clientX,e.clientY)?.closest('.position-zone');if(targetZone)moveCardToZoneEnd(from,targetZone.dataset.zone)} });wrap.addEventListener('pointercancel',()=>{dragCardId=null});const b=document.createElement('button');b.type='button';b.className='position-card'+(selectedCard===c.id?' selected':'');b.textContent=c.kimariji||'未確認';b.title=String(c.id).padStart(2,'0')+'番・決まり字 '+(c.kimariji||'未確認');b.onclick=e=>{e.stopPropagation();if(dragMoved){dragMoved=false;return}selectedCard=c.id;renderPositionBoard()};const controls=document.createElement('div');controls.className='position-shifts';const left=document.createElement('button');left.type='button';left.className='position-shift';left.textContent='‹';left.title='左隣へ移動';left.disabled=!zone||index===0;left.onclick=e=>{e.stopPropagation();moveCardInZone(c.id,-1)};const right=document.createElement('button');right.type='button';right.className='position-shift';right.textContent='›';right.title='右隣へ移動';right.disabled=!zone||index===orderedZoneIds(zone).length-1;right.onclick=e=>{e.stopPropagation();moveCardInZone(c.id,1)};controls.append(left,right);wrap.append(b,controls);return wrap}
let dragCardId=null,dragStartX=0,dragMoved=false;
function renderPositionBoard(){let p=profile(),q=(document.getElementById('cardSearch')?.value||'').trim();ZONES.forEach(z=>{let el=document.getElementById('zone-'+z);if(!el)return;el.innerHTML='';const ids=orderedZoneIds(z);document.getElementById('count-'+z).textContent=ids.length;ids.forEach((id,index)=>{let c=cards[id-1];if(!c||q&&!(String(id).includes(q)||c.kimariji.includes(q)))return;el.append(makePositionCard(c,z,index))})});let tray=document.getElementById('unplacedCards');tray.innerHTML='';cards.filter(c=>!cardZone(c.id)&&(!q||String(c.id).includes(q)||c.kimariji.includes(q))).forEach(c=>tray.append(makePositionCard(c,null,0)));let n=Object.keys(p.positions).filter(id=>cardZone(Number(id))).length;document.getElementById('unplacedCount').textContent='余り '+(100-n)+'枚';let info=document.getElementById('selectedCardInfo');if(selectedCard){let c=cards[selectedCard-1],z=cardZone(selectedCard);info.textContent='選択中：'+String(selectedCard).padStart(2,'0')+'番「'+c.kimariji+'」'+(z?' ／ 配置：'+({LU:'左上',LM:'左中',LL:'左下',RU:'右上',RM:'右中',RL:'右下'}[z]):' ／ 余り札');}else info.textContent='札を選択してから、置きたい段を押してください。札の左右の矢印、またはドラッグで横移動できます。';updatePositionProgress()}
function removeFromOrder(id){const p=profile();Object.keys(p.orders).forEach(z=>p.orders[z]=(p.orders[z]||[]).filter(x=>x!==id))}
function moveCardInZone(id,delta){const z=cardZone(id);if(!z)return;const ids=orderedZoneIds(z),from=ids.indexOf(id),to=Math.max(0,Math.min(ids.length-1,from+delta));if(from===to)return;ids.splice(from,1);ids.splice(to,0,id);profile().orders[z]=ids;persist();renderPositionBoard()}
function moveCardToTarget(id,targetId,targetZone){const p=profile(),fromZone=cardZone(id);if(!targetZone||targetZone==='tray')return;const targetIds=orderedZoneIds(targetZone).filter(x=>x!==id),at=targetIds.indexOf(targetId);if(fromZone)removeFromOrder(id);p.positions[id]=targetZone;targetIds.splice(Math.max(0,at),0,id);p.orders[targetZone]=targetIds;persist();renderPositionBoard()}
function moveCardToZoneEnd(id,zone){if(!ZONES.includes(zone))return;const p=profile();if(cardZone(id))removeFromOrder(id);p.positions[id]=zone;const ids=orderedZoneIds(zone).filter(x=>x!==id);ids.push(id);p.orders[zone]=ids;persist();renderPositionBoard()}
function renderCardList(){renderPositionBoard()}
function renderCardEditor(){renderPositionBoard()}
function placeSelectedCard(zone){if(!selectedCard){alert('先に札を選択してください');return}moveCardToZoneEnd(selectedCard,zone)}
function returnSelectedCard(){if(!selectedCard)return;removeFromOrder(selectedCard);delete profile().positions[selectedCard];persist();renderPositionBoard()}
function clearSelection(){selectedCard=null;renderPositionBoard()}
function setPositionFilter(f){positionFilter=f;renderPositionBoard()}
function updatePositionProgress(){let n=Object.keys(profile().positions).length;let c=document.getElementById('positionCount');if(c)c.textContent=n+' / 100';let r=document.getElementById('positionRemaining');if(r)r.textContent=100-n;let p=document.getElementById('positionPercent');if(p)p.textContent=Math.round(n/100*100)+'%';let bar=document.getElementById('positionProgress');if(bar)bar.style.width=n+'%';let reg=document.getElementById('registered');if(reg)reg.textContent=n+' / 100首'}
function renderPositionGrid(){renderPositionBoard()}
function autoArrange(){return}
function resetPositions(){if(!confirm('このパターンの札をすべて余り札に戻しますか？'))return;profile().positions={};profile().orders={};selectedCard=null;persist();renderPositionBoard()}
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
function splitIntoCardColumns(text){const chars=Array.from(String(text||'').replace(/\s+/g,''));return [chars.slice(0,5).join(''),chars.slice(5,10).join(''),chars.slice(10,15).join(''),...(chars.length>15?[chars.slice(15).join('')]:[])].filter(Boolean)}
function makeTorifuda(c,cls='card'){let b=document.createElement('button');b.type='button';b.className=cls;let phrase=document.createElement('span');phrase.className='card-phrase official-columns';const columns=c.columns||splitIntoCardColumns(c.text);columns.forEach(line=>{let col=document.createElement('span');col.className='card-column';col.textContent=line;phrase.append(col)});let no=document.createElement('span');no.className='card-no';no.textContent=String(c.id);b.append(phrase,no);return b}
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
  document.getElementById('answerPhrase').textContent=c.columns?c.columns.join('　'):c.text;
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