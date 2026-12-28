import { parseBoard, emptyBoard, NUMBERS, BONUSES } from './board.js';

const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const COL=['#ff7f6b','#ffc62e','#5fcbe8','#a5d84a','#c6a0ff','#ff9fce','#ffa24a','#6fe0b5'],NUM=['#d63a26','#0c6b6e','#8a3fc0','#c06a00','#1c7a3d','#1f62b5','#c22468'];
/* The best hand there is: 6 to 12 doubled, plus every bonus card, plus the Flip 7 bonus. */
const maxRound=()=>156+S.bonus,inDeck=c=>!S.off.includes(c);
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const uid=()=>Math.random().toString(36).slice(2,9);
const KEY='flip7-board';
let S=null,draft=null,celebrated=null,undo=null,toastT;
const col=p=>COL.includes(p.color)?p.color:COL[0];
const total=(p,s=S)=>s.rounds.reduce((a,r)=>a+(Number(r.scores?.[p.id])||0),0);
const ranked=(s=S)=>s.players.map((p,i)=>({p,i,t:total(p,s)})).sort((a,b)=>b.t-a.t||a.i-b.i);
const outcome=(s=S)=>{const r=ranked(s);if(!r.length||!s.rounds.length||r[0].t<s.target)return{};return r[1]&&r[1].t===r[0].t?{tie:r.filter(x=>x.t===r[0].t)}:{win:r[0]}};
const minis=a=>`<div aria-hidden="true">${a.map(x=>`<span class="mini">${x}</span>`).join('')}</div>`;

$('fan').innerHTML=[1,2,3,4,5,6,7].map(n=>`<i style="--n:${n};--c:${NUM[n-1]}">${n}</i>`).join('');

function say(t,canUndo){clearTimeout(toastT);$('toast').hidden=false;$('toast').firstChild.textContent=t;$('toast').lastChild.hidden=!canUndo;toastT=setTimeout(()=>$('toast').hidden=true,canUndo?8000:5000)}
$('toast').lastChild.onclick=()=>{if(!undo)return;if(S.rev!==undo.rev)return say('The board has changed since, so that can\'t be undone');const b=undo.before;undo=null;$('toast').hidden=true;commit(()=>structuredClone(b))};

/* The board lives in this browser's localStorage. */
function load(){try{const b=JSON.parse(localStorage.getItem(KEY)),p=parseBoard(b);if(p)return{rev:Number(b.rev)||0,...p}}catch{}return{rev:0,...emptyBoard()}}
async function commit(fn,text){
  const before=structuredClone(S),next=fn(structuredClone(S));next.rev=before.rev+1;
  try{localStorage.setItem(KEY,JSON.stringify(next))}catch{undo=null;render();say('That did not save. This browser is blocking or out of storage');return false}
  S=next;render();
  if(text){undo={before,rev:next.rev};say(text,true)}
  return true;
}

function render(){
  if(!S)return;
  const R=ranked(),o=outcome(),old={};
  document.querySelectorAll('.lane').forEach(l=>old[l.dataset.id]={y:l.getBoundingClientRect().top,w:l.firstElementChild.style.width});
  const last=S.rounds[S.rounds.length-1];
  $('sub').textContent=`Game ${S.games.length+1}, `+(S.rounds.length?`after Round ${S.rounds.length}`:'ready for Round 1')+`. First to ${S.target}`;
  $('add').textContent=`Add Round ${S.rounds.length+1} Scores`;
  $('add').disabled=!S.players.length||!!o.win;$('people').disabled=false;$('fresh').disabled=!S.rounds.length;
  $('msg').hidden=!!S.players.length&&!o.tie;
  $('msg').textContent=!S.players.length?'No players yet. Open Players to deal everyone in.':o.tie?`${o.tie.map(x=>x.p.name).join(' and ')} are tied on ${o.tie[0].t}. Play one more round to settle it.`:'';
  $('lanes').innerHTML=R.map(({p,t})=>{const v=last?.scores?.[p.id],need=S.target-t;
    return `<li class="lane" data-id="${esc(p.id)}" style="--c:${col(p)}"><div class="fill" style="width:${Math.min(100,Math.max(0,t/S.target*100))}%"></div><div class="tot">${t}</div><div class="who"><b>${esc(p.name)}</b><span>${need>0?`${need} to go`:o.win?.p.id===p.id?'Winner':`Past ${S.target}`}</span></div>${last&&v!==undefined?`<div class="last">${v===null?'Bust':'+'+(+v)}<small>Last Round</small></div>`:''}</li>`}).join('');
  if(!still)document.querySelectorAll('.lane').forEach(l=>{const q=old[l.dataset.id];if(!q)return;const d=q.y-l.getBoundingClientRect().top,f=l.firstElementChild;if(Math.abs(d)>2)l.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:500,easing:'ease-out'});if(q.w!==f.style.width)f.animate([{width:q.w},{width:f.style.width}],{duration:700,easing:'ease-out'})});
  $('win').hidden=!o.win;
  if(o.win){$('wintext').textContent=`${o.win.p.name} Wins With ${o.win.t}!`;const k=S.games.length+':'+S.rounds.length+o.win.p.id;if(celebrated!==k){celebrated=k;rain()}}
  $('hist').innerHTML=S.rounds.length&&S.players.length?`<table><thead><tr><th></th>${S.players.map(p=>`<th scope="col"><span style="--c:${col(p)}">${esc(p.name)}</span></th>`).join('')}</tr></thead><tbody>${S.rounds.map((r,i)=>`<tr><th scope="row"><button class="flat" data-r="${esc(r.id)}" aria-label="Edit Round ${i+1}">Round ${i+1}</button></th>${S.players.map(p=>{const v=r.scores?.[p.id];return v===undefined?'<td>-</td>':v===null?'<td class="bust">Bust</td>':`<td>${+v}</td>`}).join('')}</tr>`).join('')}</tbody><tfoot><tr><th>Total</th>${S.players.map(p=>`<td>${total(p)}</td>`).join('')}</tr></tfoot></table><p class="hint" style="margin-top:12px">Tap a round to edit or delete it.</p>`:'<p class="hint">Scores appear here after the first round. Tap any round later to fix a mistake.</p>';
  const w={};S.games.forEach(g=>w[g.winner]=(w[g.winner]||0)+1);
  $('wins').innerHTML=S.players.map(p=>({p,n:w[p.id]||0})).sort((a,b)=>b.n-a.n).map(({p,n})=>`<li><b style="--c:${col(p)}">${n}</b>${esc(p.name)}</li>`).join('');
  $('past').innerHTML=S.games.map((g,i)=>({g,i})).reverse().slice(0,12).map(({g,i})=>{const f=[...(g.finals||[])].sort((a,b)=>b.total-a.total);const d=/^\d{4}-\d\d-\d\d$/.test(g.date)?new Date(g.date+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'';return `<li><strong>Game ${i+1}</strong>${d?', '+d:''}: ${f.map(x=>`${esc(x.name)} ${+x.total}`).join(', ')}</li>`}).join('');
}
function rain(){if(still)return;$('rain').innerHTML=Array.from({length:28},(_,i)=>`<i style="left:${Math.random()*96}%;--c:${NUM[i%7]};--r:${(Math.random()*900-450)|0}deg;animation-delay:${(Math.random()*1.8).toFixed(2)}s">7</i>`).join('');setTimeout(()=>$('rain').innerHTML='',6000)}

/* score entry */
function openScores(id){
  const r=id&&S.rounds.find(x=>x.id===id);
  draft={id:r?id:null,base:S.rounds.length,vals:{},cards:{},pick:null};
  if(r)S.players.forEach(p=>{const v=r.scores[p.id];draft.vals[p.id]=v==null?'':String(v)});
  drawScores();
}
function drawScores(focus){
  const d=$('dscore'),r=draft.id&&S.rounds.find(x=>x.id===draft.id),n=r?S.rounds.indexOf(r)+1:S.rounds.length+1;
  if(draft.pick)return drawPick();
  d.style.removeProperty('--c');
  d.innerHTML=`<div class="dh"><div><h2 id="st">Round ${n} Scores</h2><p>Leave a score empty for a bust</p></div>${minis([5,7,9])}</div>
  <form class="db" id="sf" novalidate>${S.players.map(p=>`<div class="row"><span class="dot" style="--c:${col(p)}"></span><label for="s-${esc(p.id)}">${esc(p.name)}</label><button type="button" data-count="${esc(p.id)}">Count<span class="wide"> Cards</span></button><input class="sc" id="s-${esc(p.id)}" data-p="${esc(p.id)}" inputmode="numeric" autocomplete="off" maxlength="3" enterkeyhint="next" placeholder="${r&&r.scores[p.id]===undefined?'-':'Bust'}" value="${esc(draft.vals[p.id]||'')}"></div>`).join('')}<p class="err" id="serr" role="alert"></p></form>
  <div class="df">${r?'<button id="sdel">Delete Round</button>':''}<button id="scan">Cancel</button><button class="go" id="ssave">Save Round</button></div>`;
  if(!d.open)d.showModal();
  const ins=[...d.querySelectorAll('.sc')];
  ins.forEach((x,i)=>{x.oninput=()=>{x.value=x.value.replace(/\D/g,'');draft.vals[x.dataset.p]=x.value;delete draft.cards[x.dataset.p];$('serr').textContent=''};x.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ins[i+1]?ins[i+1].focus():saveRound()}}});
  d.querySelectorAll('[data-count]').forEach(b=>b.onclick=()=>{draft.pick=b.dataset.count;draft.cards[draft.pick]??={n:[],m:[]};drawPick()});
  $('sf').onsubmit=e=>e.preventDefault();$('scan').onclick=()=>d.close();$('ssave').onclick=saveRound;
  if(r)$('sdel').onclick=()=>{const id=draft.id;d.close();commit(s=>{s.rounds=s.rounds.filter(x=>x.id!==id);return s},`Round ${n} deleted`)};
  (focus?$('s-'+focus):ins[0])?.focus();
}
async function saveRound(){
  const bad=S.players.find(p=>+(draft.vals[p.id]||0)>maxRound());
  if(bad){$('serr').textContent=`${bad.name}'s score is too high. The most a round can score is ${maxRound()}.`;$('s-'+bad.id)?.focus();return}
  if(!draft.id&&S.rounds.length!==draft.base){draft.base=S.rounds.length;drawScores();$('serr').textContent=`Another tab just added Round ${S.rounds.length}. Save again to add this as Round ${S.rounds.length+1}.`;return}
  if(draft.id&&!S.rounds.some(r=>r.id===draft.id)){$('serr').textContent='Another tab deleted this round.';return}
  const keep=draft,n=keep.id?S.rounds.findIndex(r=>r.id===keep.id)+1:S.rounds.length+1;
  $('dscore').close();
  const ok=await commit(s=>{const r=keep.id?s.rounds.find(x=>x.id===keep.id):{id:uid(),scores:{}};s.players.forEach(p=>{const v=(keep.vals[p.id]||'').trim();if(v)r.scores[p.id]=+v;else if(!keep.id||r.scores[p.id]!==undefined)r.scores[p.id]=null});if(!keep.id)s.rounds.push(r);return s},`Round ${n} saved`);
  if(!ok){draft=keep;draft.base=S.rounds.length;drawScores();$('serr').textContent='That did not save. This browser is blocking or out of storage.'}
}
const handScore=c=>c.n.reduce((a,b)=>a+b,0)*(c.m.includes('x2')?2:1)+c.m.reduce((a,m)=>a+(m==='x2'?0:+m),0)+(c.n.length===7?S.bonus:0);
function drawPick(){
  const d=$('dscore'),p=S.players.find(x=>x.id===draft.pick);if(!p){draft.pick=null;return drawScores()}
  const c=draft.cards[p.id]??={n:[],m:[]};d.style.setProperty('--c',col(p));
  d.innerHTML=`<div class="dh"><div><h2 id="st">${esc(p.name)}'s Cards</h2><p id="psum"></p></div>${minis([2,7,'x2'])}</div><div class="db"><h3>Number Cards</h3><div class="deck">${NUMBERS.filter(inDeck).map(i=>`<button data-n="${i}" style="color:${NUM[i%7]}">${i}</button>`).join('')}</div>${BONUSES.some(inDeck)?`<h3>Bonus Cards</h3><div class="mods">${BONUSES.filter(inDeck).map(m=>`<button data-m="${m.replace('+','')}">${m}</button>`).join('')}</div>`:''}</div><div class="df"><button id="pback">Back</button><button class="go" id="puse"></button></div>`;
  if(!d.open)d.showModal();
  const upd=()=>{const f=c.n.length===7;d.querySelectorAll('[data-n]').forEach(b=>{const on=c.n.includes(+b.dataset.n);b.setAttribute('aria-pressed',on);b.disabled=f&&!on;b.style.color=on?'var(--ink)':NUM[+b.dataset.n%7]});d.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',c.m.includes(b.dataset.m)));$('psum').textContent=f?(S.bonus?`Flip 7! ${S.bonus} bonus points`:'Flip 7!'):`${c.n.length} of 7 number cards`;$('puse').textContent=`Use ${handScore(c)} Points`;$('puse').disabled=!c.n.length&&!c.m.length};
  const tog=(a,v)=>{const i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);upd()};
  d.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>tog(c.n,+b.dataset.n));d.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>tog(c.m,b.dataset.m));
  const back=()=>{const f=draft.pick;draft.pick=null;drawScores(f)};
  $('pback').onclick=back;$('puse').onclick=()=>{draft.vals[p.id]=String(handScore(c));back()};upd();
}
$('dscore').onclose=()=>draft=null;

/* players */
function openPeople(){
  const d=$('dpeople');
  d.innerHTML=`<div class="dh"><div><h2 id="pt">Players</h2><p>Tap a card to change its colour</p></div>${minis([3,7,12])}</div><div class="db"><div id="plist"></div><form class="row" id="pf"><input class="nm" id="pnew" maxlength="18" placeholder="New player's name" aria-label="New player's name" autocomplete="off"><button class="go">Add Player</button></form><p class="err" id="perr" role="alert"></p></div><div class="df"><button class="go" id="pdone">Done</button></div>`;
  drawList();if(!d.open)d.showModal();
  $('pdone').onclick=()=>d.close();
  $('pf').onsubmit=e=>{e.preventDefault();const n=$('pnew').value.trim();if(!n)return $('perr').textContent='Type a name first.';if(taken(n))return $('perr').textContent=`${n} is already playing.`;$('perr').textContent='';$('pnew').value='';commit(s=>{const used=s.players.map(p=>p.color);s.players.push({id:uid(),name:n,color:COL.find(c=>!used.includes(c))||COL[s.players.length%COL.length]});return s}).then(drawList);drawList();$('pnew').focus()};
}
const taken=(n,id)=>S.players.some(p=>p.id!==id&&p.name.toLowerCase()===n.toLowerCase());
function drawList(){
  if(!$('plist'))return;
  $('plist').innerHTML=S.players.map(p=>`<div class="row"><button class="dotb" data-c="${esc(p.id)}" style="background:${col(p)};width:44px" aria-label="Change ${esc(p.name)}'s colour"></button><input class="nm" id="n-${esc(p.id)}" data-n="${esc(p.id)}" maxlength="18" value="${esc(p.name)}" aria-label="Player name" autocomplete="off"><button data-x="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">Remove</button></div>`).join('');
  $('plist').querySelectorAll('[data-n]').forEach(x=>{x.onchange=()=>{const n=x.value.trim(),id=x.dataset.n,p=S.players.find(q=>q.id===id);if(!p)return;if(!n||taken(n,id)){x.value=p.name;return $('perr').textContent=n?`${n} is already playing.`:'A player needs a name.'}$('perr').textContent='';commit(s=>{s.players.find(q=>q.id===id).name=n;return s})};x.onkeydown=e=>{if(e.key==='Enter')x.blur()}});
  $('plist').querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const id=b.dataset.c;commit(s=>{const p=s.players.find(q=>q.id===id);p.color=COL[(COL.indexOf(p.color)+1)%COL.length];return s});b.style.background=col(S.players.find(q=>q.id===id))});
  $('plist').querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{const id=b.dataset.x,n=S.players.find(q=>q.id===id).name;const go=()=>{commit(s=>{s.players=s.players.filter(q=>q.id!==id);return s},`${n} removed`).then(drawList);drawList()};S.rounds.some(r=>r.scores?.[id]!==undefined)?ask(`Remove ${n}?`,`${n}'s scores leave this game. Games already won are kept.`,'Remove Player',go):go()});
}
function ask(h,t,yes,fn){const d=$('dask');d.innerHTML=`<div class="dh"><div><h2 id="at">${esc(h)}</h2></div>${minis(['?',7,'?'])}</div><div class="db"><p>${esc(t)}</p></div><div class="df"><button id="ano">Cancel</button><button class="bad" id="ayes">${esc(yes)}</button></div>`;d.showModal();$('ano').onclick=()=>d.close();$('ayes').onclick=()=>{d.close();fn()}}

function nextGame(){const o=outcome();commit(s=>{if(o.win){const t=new Date(),z=n=>String(n).padStart(2,'0');s.games.push({date:`${t.getFullYear()}-${z(t.getMonth()+1)}-${z(t.getDate())}`,winner:o.win.p.id,finals:ranked(s).map(x=>({id:x.p.id,name:x.p.name,total:x.t}))})}s.rounds=[];return s},o.win?`${o.win.p.name}'s win is on the board`:'New game started')}
$('add').onclick=()=>openScores();$('people').onclick=openPeople;$('again').onclick=nextGame;
$('fresh').onclick=()=>outcome().win?nextGame():ask('Start Again?','This clears the current game. It won\'t count as a win for anyone.','Clear and Start',nextGame);
$('hist').onclick=e=>{const b=e.target.closest('[data-r]');if(b)openScores(b.dataset.r)};
let lock;const big=on=>{document.body.classList.toggle('big',on);scrollTo(0,0)};
$('bigon').onclick=async()=>{big(true);try{await document.documentElement.requestFullscreen()}catch{}try{lock=await navigator.wakeLock.request('screen')}catch{}};
$('exit').onclick=()=>{big(false);lock?.release?.();if(document.fullscreenElement)document.exitFullscreen()};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement){big(false);lock?.release?.()}});

/* game settings */
function openSettings(){
  const d=$('dset'),chip=c=>`<button type="button" data-card="${c}" aria-pressed="${inDeck(c)}" aria-label="${c} card"${/^\d/.test(c)?` style="color:${NUM[c%7]}"`:''}>${c}</button>`;
  d.innerHTML=`<div class="dh"><div><h2 id="gt">Game Settings</h2><p>Changes apply straight away</p></div>${minis(['+4',7,'x2'])}</div><div class="db"><div class="row"><label for="gtarget">Points to Win</label><input class="sc" id="gtarget" inputmode="numeric" maxlength="4" autocomplete="off" value="${S.target}"></div><div class="row"><label for="gbonus">Flip 7 Bonus</label><input class="sc" id="gbonus" inputmode="numeric" maxlength="3" autocomplete="off" value="${S.bonus}"></div><p class="err" id="gerr" role="alert"></p><h3>Cards in the Deck</h3><p class="hint">Tap a card to take it out or put it back. Cards you take out are hidden when you count a hand.</p><div class="deck pickd">${NUMBERS.map(chip).join('')}</div><div class="mods pickd">${BONUSES.map(chip).join('')}</div><p class="hint" id="gnote" role="status"></p><div class="two" style="margin-top:14px"><button type="button" id="greset">Use Standard Rules</button><button type="button" id="gbackup">Backup</button><button type="button" id="ghow">How It Works</button></div></div><div class="df"><button class="go" id="gdone">Done</button></div>`;
  if(!d.open)d.showModal();
  const note=()=>{const n=NUMBERS.filter(inDeck).length;$('gnote').textContent=n<7?`Only ${n} different number card${n===1?' is':'s are'} left, so nobody can get a Flip 7.`:S.off.length?`${S.off.length} card${S.off.length===1?'':'s'} taken out.`:'Every card is in.';$('greset').disabled=S.target===200&&S.bonus===15&&!S.off.length};
  const num=(id,key,min,max,what)=>$(id).onchange=e=>{const v=e.target.value.trim(),n=+v;if(!/^\d+$/.test(v)||n<min||n>max){e.target.value=S[key];return $('gerr').textContent=`${what} must be between ${min} and ${max}.`}$('gerr').textContent='';commit(s=>(s[key]=n,s)).then(note)};
  num('gtarget','target',10,9999,'Points to Win');num('gbonus','bonus',0,999,'Flip 7 Bonus');
  d.querySelectorAll('.sc').forEach(x=>x.onkeydown=e=>{if(e.key==='Enter')x.blur()});
  d.querySelectorAll('[data-card]').forEach(b=>b.onclick=async()=>{const c=b.dataset.card;if(inDeck(c)&&!/\D/.test(c)&&NUMBERS.filter(inDeck).length===1)return $('gnote').textContent='Keep at least one number card.';await commit(s=>{s.off=s.off.includes(c)?s.off.filter(x=>x!==c):[...s.off,c];return s});b.setAttribute('aria-pressed',inDeck(c));note()});
  $('greset').onclick=async()=>{await commit(s=>Object.assign(s,{target:200,bonus:15,off:[]}));openSettings()};
  $('ghow').onclick=()=>{d.close();openIntro()};$('gbackup').onclick=()=>{d.close();openBackup()};$('gdone').onclick=()=>d.close();note();
}
$('settings').onclick=openSettings;

/* backups */
function openBackup(){
  const d=$('dbackup');
  d.innerHTML=`<div class="dh"><div><h2 id="bt">Backup</h2><p>Your scores are saved in this browser</p></div>${minis([1,7,2])}</div><div class="db"><p>They stay on this device. Clearing your browser data deletes them, so download a backup to keep them safe or move them to another device.</p><p class="err" id="berr" role="alert"></p><div class="two"><button class="go" id="down">Download Backup</button><button id="up">Restore Backup</button></div><input type="file" id="file" accept=".json,application/json" hidden></div><div class="df"><button class="go" id="bdone">Done</button></div>`;
  d.showModal();
  $('bdone').onclick=()=>d.close();
  $('down').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));a.download='flip7-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
  $('up').onclick=()=>$('file').click();
  $('file').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    let b;try{b=parseBoard(JSON.parse(await f.text()))}catch{}
    if(!b)return $('berr').textContent='That file is not a scoreboard backup.';
    const go=()=>{d.close();commit(()=>b,'Backup restored')};
    S.players.length||S.games.length?ask('Replace This Board?','The backup takes the place of everything on this board.','Replace Board',go):go();
  };
}

/* A change in one tab shows in the others. */
addEventListener('storage',e=>{if(e.key!==KEY&&e.key!==null)return;S=load();render();if($('dpeople').open)drawList();if($('dset').open)openSettings()});

/* welcome: three cards for a first visit, replayable from Settings */
const SEEN='flip7-welcomed';
function openIntro(){
  const d=$('intro'),fresh=!S.players.length&&!S.rounds.length&&!S.games.length,end=fresh?3:2;let step=1,doubled=false,names=['','','',''];
  const seen=()=>{try{localStorage.setItem(SEEN,'1')}catch{}};
  const T={1:['Count the Cards','Type each player\'s points, or tap their cards to add them up. Leave it empty for a bust.'],2:[`Race to ${S.target}`,'Everyone gets a lane that fills as they score. Highest score wins once someone gets there.'],3:['Who\'s Playing?','Add your players and you\'re ready for Round\u00a01. You can add more later.']};
  const race=[['Sam',.92,'#ffc62e'],['Priya',.73,'#5fcbe8'],['Jo',.49,'#ff7f6b']];
  const faces={
    1:()=>`<div class="ihand"><span style="color:${NUM[0]}">12</span><span style="color:${NUM[5]}">9</span><button type="button" id="idbl" aria-pressed="${doubled}" aria-label="Times 2 card">x2</button><p class="isum" role="status"><b>${doubled?42:21}</b>${doubled?'Points This Round':'Now Tap the x2 Card'}</p></div>`,
    2:()=>`<div class="irace">${race.map(([n,f,c])=>`<span><i style="width:${f*100}%;background:${c}">${n}<b>${Math.round(S.target*f)}</b></i></span>`).join('')}</div>`,
    3:()=>`<form class="inames">${names.map((n,i)=>`<label><i style="background:${COL[i]}"></i><input id="iname${i}" maxlength="18" autocomplete="off" enterkeyhint="${i<3?'next':'done'}" aria-label="Player ${i+1}" placeholder="Player ${i+1}" value="${esc(n)}"></label>`).join('')}<button hidden></button></form>`};
  d.innerHTML=`<div class="istage"><div class="iback" aria-hidden="true"></div><div class="iback" aria-hidden="true"></div><div class="icard" id="icard"></div></div><div class="iside"><p class="ibrand">Flip 7 Scoreboard</p><div aria-live="polite"><h2 id="ih"></h2><p id="it"></p></div><p class="err" id="ierr" role="alert"></p><div class="idots">${Array.from({length:end},(_,i)=>`<button type="button" data-step="${i+1}" aria-label="Show Card ${i+1} of ${end}"><i></i></button>`).join('')}</div><div class="iact"><button type="button" class="go" id="inext"></button><button type="button" class="flat" id="iskip">Skip Intro</button></div></div>`;
  const face=()=>{$('icard').innerHTML=`<span class="ik" aria-hidden="true">${step}</span><span class="ik b" aria-hidden="true">${step}</span>${faces[step]()}`;
    if(step===1)$('idbl').onclick=()=>{doubled=!doubled;face();$('idbl').focus()};
    if(step===3){const ins=[...d.querySelectorAll('.inames input')];ins.forEach((x,i)=>{x.oninput=()=>{names[i]=x.value;$('ierr').textContent=''};x.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ins[i+1]?ins[i+1].focus():finish()}}});d.querySelector('.inames').onsubmit=e=>e.preventDefault()}};
  const go=n=>{step=n;d.dataset.step=n;face();if(!still)$('icard').animate([{transform:'translateX(28%) rotate(14deg)',opacity:.2},{transform:'none',opacity:1}],{duration:420,easing:'ease-out'});
    [$('ih').textContent,$('it').textContent]=T[n];$('ierr').textContent='';$('inext').textContent=n<end?'Next Card':fresh?'Start Scoring':'Back to the Board';$('iskip').hidden=n===end;
    d.querySelectorAll('[data-step]').forEach(b=>+b.dataset.step===n?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'))};
  async function finish(){
    const add=names.map(n=>n.trim()).filter(Boolean);
    if(new Set(add.map(n=>n.toLowerCase())).size<add.length)return $('ierr').textContent='Two players have the same name.';
    if(fresh&&add.length&&!await commit(s=>{s.players=names.map((n,i)=>({id:uid(),name:n.trim(),color:COL[i]})).filter(p=>p.name);return s}))return $('ierr').textContent='That did not save. This browser is blocking or out of storage.';
    d.close();
  }
  $('inext').onclick=()=>step<end?go(step+1):finish();$('iskip').onclick=()=>d.close();d.onclose=seen;
  d.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>go(+b.dataset.step));
  go(1);d.showModal();$('inext').focus({focusVisible:false});
}

S=load();render();
{let known=true;try{known=localStorage.getItem(SEEN)||localStorage.getItem(KEY)}catch{}if(!known)openIntro()}
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{});
