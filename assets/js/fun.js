// Extras: the card draw (가챠) with its card book, the ask window, and three easter eggs.
// Nothing on the rest of the site depends on this file; if it fails, the pages still work.
(async function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const UFO='<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><g transform="rotate(-14 12 12)"><path d="M6.5 9a5.5 5.5 0 0 1 11 0c-1.7-.5-3.6-.7-5.5-.7s-3.8.2-5.5.7z"/><path fill-rule="evenodd" d="M12 9.6c6.1 0 11 2 11 4.4s-4.9 4.4-11 4.4S1 16.4 1 14s4.9-4.4 11-4.4zM4.5 14a1 1 0 1 0 2 0a1 1 0 1 0-2 0zM11 16a1 1 0 1 0 2 0a1 1 0 1 0-2 0zM17.5 14a1 1 0 1 0 2 0a1 1 0 1 0-2 0z"/></g></svg>';

// ---- Settings you may want to change -------------------------------------------------------
const DAILY_DRAWS=4;                 // free draws per day (resets at midnight on the visitor's clock)
const DAILY_DRAWS_BIG=5;             // ...once there are more than BIG_POOL cards to collect
const BIG_POOL=70;
const ALIEN_POKES=100;               // poking the alien this many times is an easter egg; seeing every line is another
const EGG_BONUS=2;                   // extra draws for each easter egg found for the first time
const ODDS={1:60,2:35,3:5};          // ★ cover image, ★★ gallery image, ★★★ 뽑기 한정 image (percent)
const IDLE_MS=120000;                // screensaver after this long without any input
const SAVER_GROW=5;                  // screensaver: one more cone after about this many bounces per cone
const SAVER_MAX=12;                  // screensaver: most cones on screen
const SAVER_TURN=12;                 // screensaver: a bounce turns the path by up to this many degrees
const SAVER_LEAN=40;                 // screensaver: a cone never leans further than this many degrees
// Card back, screensaver picture and the alien's lines are edited in Pages CMS (_data/fun.json, '카드 뽑기 · 꾸미기').
// --------------------------------------------------------------------------------------------

// Draw tickets and found easter eggs, kept in this browser only.
const load=()=>{let s={};try{s=JSON.parse(localStorage.getItem('mint-gacha-v1'))||{};}catch{}const d=new Date(),day=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();if(s.day!==day){s.day=day;s.used=0;}s.used=s.used|0;s.bonus=s.bonus|0;s.eggs=(Array.isArray(s.eggs)?s.eggs:[]).map(e=>e==='alien-fan'?'alien-lines':e);return s;};
const save=s=>{try{localStorage.setItem('mint-gacha-v1',JSON.stringify(s));}catch{}};
let DAILY=DAILY_DRAWS;
const left=s=>Math.max(0,DAILY-s.used)+s.bonus;

function toast(text){let t=$('fun-toast');if(!t){t=document.createElement('div');t.id='fun-toast';t.className='fun-toast';t.setAttribute('role','status');document.body.appendChild(t);}
 // A modal dialog covers the page, so the toast moves inside whichever one is open.
 (document.querySelector('dialog[open]')||document.body).appendChild(t);t.textContent=text;t.classList.add('on');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('on'),4500);}
const EGGS=['mintscreen','alien','saver','alien-100','alien-lines'];
function foundEgg(name){const s=load();if(s.eggs.includes(name))return;s.eggs.push(name);s.bonus+=EGG_BONUS;save(s);toast(`이스터에그 발견! (${s.eggs.length}/${EGGS.length}) 뽑기권 +${EGG_BONUS}`);renderLeft();}

// ---- Card draw ----------------------------------------------------------------------------
let CARDS=[],FUN={};
const STARS=t=>'★'.repeat(t);
const safeURL=v=>{if(typeof v!=='string'||!v.trim())return '';try{const u=new URL(v,location.href);return ['https:','http:'].includes(u.protocol)?v:'';}catch{return '';}};
try{
 const r=await fetch('data/works.json',{cache:'no-cache'});
 const works=Object.values(r.ok?await r.json()||{}:{}).filter(w=>w&&/^[a-z0-9-]+$/.test(w.id)&&w.name).sort((a,b)=>String(a.number||'').localeCompare(String(b.number||''),undefined,{numeric:true}));
 const urls=v=>(Array.isArray(v)?v:[]).map(safeURL).filter(Boolean);
 for(const w of works){const work={id:w.id,image:safeURL(w.image),name:String(w.name),number:String(w.number||'')};
  [[urls([w.image]),1],[urls(w.gallery),2],[urls(w.secretGallery),3]].forEach(([list,tier])=>list.forEach(src=>CARDS.push({work,src,tier})));}
}catch(error){console.error(error);}
if(CARDS.length>BIG_POOL)DAILY=DAILY_DRAWS_BIG;
try{const r=await fetch('data/site.json',{cache:'no-cache'});const f=r.ok?(await r.json()||{}).fun:null;if(f&&typeof f==='object')FUN=f;}catch(error){console.error(error);}
// Card images are grouped under 'card' in the CMS form.
const CARD=FUN.card&&typeof FUN.card==='object'?FUN.card:{};
const CARD_BACK=safeURL(CARD.back),SAVER_IMG=safeURL(FUN.saverImage);
const ALIEN_LINES=(Array.isArray(FUN.alienLines)?FUN.alienLines:[]).map(x=>String(x||'').trim()).filter(Boolean);
// Front frames by rarity (transparent PNG laid over the picture). A tier without one keeps the built-in frame.
const FRAMES={1:safeURL(CARD.frame1),2:safeURL(CARD.frame2),3:safeURL(CARD.frame3)};
const FRAME_LIGHT={1:CARD.frame1Text==='밝은 글자',2:CARD.frame2Text==='밝은 글자',3:CARD.frame3Text==='밝은 글자'};
// A card not pulled yet always shows the UFO and question mark; the uploaded back is for cards waiting to be turned over.
const UNKNOWN=`<div class="gcard-back"><span><img alt="" src="assets/images/orbit/seal.webp"></span></div>`;
const BACK=CARD_BACK?`<div class="gcard-back art"><img src="${esc(CARD_BACK)}" alt=""></div>`:UNKNOWN;
const owned=c=>MintDex.read()[MintDex.key(c.work.id,c.src)]||0;

document.body.insertAdjacentHTML('beforeend',`
<dialog class="fun-win gacha" id="gacha" aria-labelledby="gacha-title"><div class="dialogbar"><strong id="gacha-title">카드 뽑기</strong><div class="lightbox-buttons"><button type="button" data-close aria-label="닫기">✕</button></div></div>
<div class="tabs" role="tablist" aria-label="카드 뽑기"><button type="button" class="tab" role="tab" id="gtab-draw" aria-controls="gacha-draw" aria-selected="true">뽑기</button><button type="button" class="tab" role="tab" id="gtab-book" aria-controls="gacha-book" aria-selected="false">카드첩 <span id="gacha-count"></span></button></div>
<div class="gacha-panel" id="gacha-draw" role="tabpanel" aria-labelledby="gtab-draw"><div class="ticket-meter"><p class="gacha-left" id="gacha-left"></p><p class="gacha-daily" id="gacha-daily"></p></div><div class="gcard-stage" id="gacha-table"><div class="gdeck" aria-hidden="true">${`<div class="gcard t1"><div class="gcard-in">${UNKNOWN}</div></div>`.repeat(2)}</div><div class="gslot" id="gacha-stage"></div></div><p class="gacha-msg" id="gacha-msg" role="status"></p><div class="gacha-actions" id="gacha-result" hidden><a class="btn btn-s" id="gacha-go" href="#collection">작품 보기</a><button type="button" class="btn btn-s" id="gacha-zoom-open">크게 보기</button></div><div class="gacha-actions"><button type="button" class="btn btn-p" id="gacha-pull">카드 뽑기</button></div><p class="gacha-odds" id="gacha-odds"></p></div>
<div class="gacha-panel" id="gacha-book" role="tabpanel" aria-labelledby="gtab-book" hidden><div class="gbook-tools"><input type="search" id="book-query" aria-label="카드첩 작품명 검색" placeholder="작품명 검색"><select id="book-mode" aria-label="소장 상태"><option value="all">전체 카드</option><option value="owned">소장</option><option value="missing">미소장</option></select></div><div id="book-list"></div></div></dialog>
<dialog class="fun-win gzoom" id="gzoom" aria-labelledby="gzoom-title"><div class="dialogbar"><strong id="gzoom-title"></strong><div class="lightbox-buttons"><button type="button" data-close aria-label="닫기">✕</button></div></div><div class="lightbox-body"><img id="gzoom-img" alt=""></div><div class="lightbox-foot"><span id="gzoom-tier"></span><a id="gzoom-go" href="#collection">작품 보기</a></div></dialog>
<dialog class="fun-win ask" id="ask-win" aria-labelledby="ask-title"><div class="dialogbar"><strong id="ask-title">지구에서 보내는 말</strong><div class="lightbox-buttons"><a class="ask-out" id="ask-out" href="https://asked.kr/m1nch0wh4ck" target="_blank" rel="noopener noreferrer">새 창</a><button type="button" data-close aria-label="닫기">✕</button></div></div><div class="ask-body"><p class="ask-wait">애스크를 불러오는 중입니다. 창이 계속 비어 있으면 위의 '새 창'을 눌러 주세요.</p><iframe id="ask-frame" title="민초파왹 애스크" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerpolicy="no-referrer"></iframe></div></dialog>`);
document.querySelectorAll('.fun-win').forEach(d=>{d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close();});});
window.addEventListener('hashchange',()=>document.querySelectorAll('.fun-win[open]').forEach(d=>d.close()));

const cardHTML=(c,cls='')=>`<div class="gcard t${c.tier} ${cls}"><div class="gcard-in">${BACK}<div class="gcard-front${FRAMES[c.tier]?' framed'+(FRAME_LIGHT[c.tier]?' light':''):''}"><img src="${esc(c.src)}" alt="${esc(c.work.name)}">${FRAMES[c.tier]?`<img class="gcard-frame" src="${esc(FRAMES[c.tier])}" alt="">`:''}<span class="gcard-tier">${STARS(c.tier)}</span><span class="gcard-plate"><small>No.${esc(c.work.number)}</small><b>${esc(c.work.name)}</b></span></div></div></div>`;
function renderLeft(){if(!$('gacha-left'))return;const s=load(),n=left(s);$('gacha-left').textContent=`남은 뽑기 ${Math.max(0,DAILY-s.used)} / ${DAILY}`+(s.bonus>0?` + 보너스 ${s.bonus}`:'');$('gacha-left').classList.toggle('none',n<1);$('gacha-pull').disabled=busy||n<1||!CARDS.length;$('gacha-count').textContent=`${CARDS.filter(owned).length}/${CARDS.length}`;if($('draw-progress'))$('draw-progress').textContent=`모은 카드 ${CARDS.filter(owned).length}/${CARDS.length} · 오늘 남은 뽑기 ${n}회`;}
let busy=false,last=null;
function pick(){const tiers=[1,2,3].filter(t=>CARDS.some(c=>c.tier===t));let roll=Math.random()*tiers.reduce((n,t)=>n+ODDS[t],0);const tier=tiers.find(t=>(roll-=ODDS[t])<0)||tiers[0];const pool=CARDS.filter(c=>c.tier===tier);return pool[Math.floor(Math.random()*pool.length)];}
const wait=ms=>new Promise(r=>setTimeout(r,calm?0:ms));
async function pull(){
 const s=load();if(busy||left(s)<1||!CARDS.length)return;
 busy=true;if(s.used<DAILY)s.used++;else s.bonus--;save(s);
 const c=pick();last=c;const count=MintDex.add(c.work.id,c.src);
 $('gacha-result').hidden=true;$('gacha-msg').textContent='교신 중…';renderLeft();
 // The card is drawn off the pile, then turned over.
 $('gacha-table').classList.remove('spent');$('gacha-stage').innerHTML=cardHTML(c,'draw');const el=$('gacha-stage').firstElementChild;
 // The picture is loaded before the card turns over, so the reveal never shows an empty frame.
 const img=el.querySelector('img');await Promise.all([wait(700),img.decode?img.decode().catch(()=>{}):null]);
 el.classList.remove('draw');el.classList.add('flipped',count===1?'first-copy':'repeat-copy');await wait(450);
 // The pile is put away once a card is out, and comes back for the next draw.
 $('gacha-table').classList.add('spent');
 $('gacha-msg').innerHTML=`<b>${STARS(c.tier)}</b> ${esc(c.work.name)} — ${count===1?'새 카드!':`이미 가진 카드 (${count}장째)`}`;
 $('gacha-go').href='#work/'+c.work.id;$('gacha-result').hidden=false;
 busy=false;renderLeft();if(!$('gacha-book').hidden)renderBook();window.dispatchEvent(new Event('mint:dex'));
 if(left(load())<1)$('gacha-msg').insertAdjacentHTML('beforeend','<br><small>오늘 뽑기를 다 썼습니다. 내일 다시 충전됩니다.</small>');
}
function zoom(c){$('gzoom-img').src=c.src;$('gzoom-img').alt=c.work.name;$('gzoom-title').textContent=`${c.work.name} — No.${c.work.number}`;$('gzoom-tier').textContent=STARS(c.tier);$('gzoom-go').href='#work/'+c.work.id;$('gzoom').showModal();}
function renderBook(){
 const root=$('book-list');
 const query=$('book-query').value.trim().toLowerCase(),mode=$('book-mode').value;
 const inventory=MintDex.read();
 const copies=c=>inventory[MintDex.key(c.work.id,c.src)]||0;
 const expanded=new Set([...root.querySelectorAll('details[open]')].map(el=>el.dataset.work));
 const works=[...new Set(CARDS.map(c=>c.work))];
 root.innerHTML=works.map(w=>{
  const cards=CARDS.filter(c=>c.work===w);
  if(!w.name.toLowerCase().includes(query))return '';
  const collected=cards.filter(copies);
  const shown=cards.filter(c=>mode==='all'||(mode==='owned'?copies(c):!copies(c)));
  if(!shown.length)return '';
  const preview=collected[0]?.src||w.image||'assets/images/orbit/seal.webp';
  const grid=shown.map(c=>{
   const n=copies(c);
   if(!n)return `<div class="gbook-card none" aria-label="아직 없는 ${STARS(c.tier)} 카드"><div class="gcard t${c.tier} mini"><div class="gcard-in">${UNKNOWN}</div></div><span class="gbook-n">${STARS(c.tier)}</span></div>`;
   return `<button type="button" class="gbook-card" data-card="${CARDS.indexOf(c)}" aria-label="${esc(w.name)} ${STARS(c.tier)} 카드 크게 보기">${cardHTML(c,'flipped mini')}${n>1?`<span class="gbook-n">×${n}</span>`:''}</button>`;
  }).join('');
  return `<details class="gbook-work" data-work="${esc(w.id)}" ${expanded.has(w.id)||query||mode!=='all'?'open':''}>
   <summary><img src="${esc(preview)}" alt=""><strong><small>No.${esc(w.number)}</small>${esc(w.name)}</strong><span class="book-total" style="--fill:${100*collected.length/cards.length}%">소장 ${collected.length}/${cards.length}</span></summary>
   <div class="gbook-grid">${grid}</div></details>`;
 }).join('')||'<p class="book-empty">조건에 맞는 카드가 없습니다.</p>';
}
$('book-query').addEventListener('input',renderBook);
$('book-mode').addEventListener('change',renderBook);
function tab(name){if(name==='book')renderLeft();for(const n of ['draw','book']){$('gtab-'+n).setAttribute('aria-selected',String(n===name));$('gacha-'+n).hidden=n!==name;}if(name==='book')renderBook();}
function openGacha(){if(!CARDS.length)return;const tiers=[1,2,3].filter(t=>CARDS.some(c=>c.tier===t));const sum=tiers.reduce((n,t)=>n+ODDS[t],0);
 $('gacha-odds').textContent='확률  '+tiers.map(t=>`${STARS(t)} ${Math.round(ODDS[t]/sum*100)}%`).join(' · ');
 $('gacha-daily').textContent=`기본 ${DAILY}회 · 자정 충전`;
 if(!$('gacha-stage').firstElementChild){$('gacha-stage').innerHTML=`<div class="gcard t1"><div class="gcard-in">${BACK}</div></div>`;$('gacha-msg').textContent='카드를 뽑아 캐릭터를 수집해 보세요.';}
 tab('draw');renderLeft();if(!$('gacha').open)$('gacha').showModal();}
$('gacha-pull').addEventListener('click',pull);
$('gtab-draw').addEventListener('click',()=>tab('draw'));$('gtab-book').addEventListener('click',()=>tab('book'));
$('gacha-zoom-open').addEventListener('click',()=>last&&zoom(last));
$('gacha-book').addEventListener('click',e=>{const b=e.target.closest('[data-card]');if(b)zoom(CARDS[Number(b.dataset.card)]);});
window.addEventListener('mint:gacha',openGacha);
if(CARDS.length){document.querySelectorAll('[data-open-gacha]').forEach(b=>{b.hidden=false;b.addEventListener('click',openGacha);});document.querySelectorAll('[data-gacha-show]').forEach(el=>{el.hidden=false;});const art=safeURL(FUN.drawImage);if(art&&$('draw-art'))$('draw-art').src=art;renderLeft();}

// ---- Ask window: the ask page inside a window on this site ----------------------------------
// Plain clicks open the window; ctrl/shift/middle clicks still open a new tab as before.
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="https://asked.kr/"]');if(!a||a.id==='ask-out'||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();const f=$('ask-frame');if(f.getAttribute('src')!==a.href)f.src=a.href;$('ask-out').href=a.href;$('ask-win').showModal();});

// ---- Easter egg 1: the alarm shows a mint screen instead of closing ---------------------
const closeBox=document.querySelector('.alarm');
if(closeBox){closeBox.classList.add('egg-close');closeBox.addEventListener('click',()=>{
 const el=document.createElement('div');el.className='mintscreen';el.setAttribute('role','alertdialog');el.setAttribute('aria-label','민트스크린');el.tabIndex=-1;
 // Drawn like a DOS screen: the command is typed at the prompt, the output is printed a whole line at a time,
 // then the screen glitches once before the last line appears.
 const CMD='close_window.exe';
 const OUT=['Bad command or flavor name.','','MINT_CHOCO_OVERFLOW','민트초코 농도가 허용치를 초과했습니다.','이 창은 닫히지 않습니다. 지구인의 기기는 안전합니다.','','STOP: 0xM1NT_CH0C0 (extra mint, extra chips)','*** MEMORY DUMP: mint 100% / choco 100% / toothpaste 0%',''];
 const TIP='아무 곳이나 누르면 돌아갑니다. ';
 // 8-bit alien face: # outline, o face, e eyes and mouth. One character is one pixel.
 const ALIEN=['....#####....','..##ooooo##..','.#ooooooooo#.','#ooooooooooo#','#oeeoooooeeo#','#oeeeoooeeeo#','#ooeeeoeeeoo#','.#ooeoooeoo#.','.#ooooooooo#.','..#ooooooo#..','...#ooeoo#...','....#ooo#....','.....###.....'];
 const pixels=ALIEN.map((row,y)=>[...row].map((c,x)=>c==='.'?'':`<rect x="${x}" y="${y}" width="1" height="1" fill="${c==='o'?'#f1f2ed':'#141615'}"/>`).join('')).join('');
 el.innerHTML=`<svg class="dos-alien" aria-hidden="true" viewBox="0 0 13 13" shape-rendering="crispEdges">${pixels}</svg><pre><span></span><i class="dos-cursor" aria-hidden="true"></i></pre>`;
 document.body.appendChild(el);el.focus();
 const out=el.querySelector('span');const pause=ms=>new Promise(r=>setTimeout(r,ms));
 let alive=true;(async()=>{
  if(calm){out.textContent=['C:\\M1NCH0WH4CK>'+CMD,...OUT,TIP].join('\n');return;}
  out.textContent='C:\\M1NCH0WH4CK>';await pause(500);
  for(const ch of CMD){if(!alive)return;out.textContent+=ch;await pause(45+Math.random()*50);}
  await pause(350);
  for(const line of OUT){if(!alive)return;out.textContent+='\n'+line;await pause(line?130:60);}
  if(!alive)return;await pause(250);el.classList.add('glitch');await pause(650);el.classList.remove('glitch');
  out.textContent+='\n'+TIP;})();
 const end=()=>{alive=false;el.remove();document.removeEventListener('keydown',end);foundEgg('mintscreen');};
 // Armed a moment later so the tap that opened it does not close it again.
 setTimeout(()=>{el.addEventListener('click',end);document.addEventListener('keydown',end);},250);
});}

// ---- Easter egg 2: poke the alien five times ---------------------------------------------------
const hero=document.querySelector('.hero-visual');
if(hero&&ALIEN_LINES.length){let pokes=0,line=-1,timer;hero.addEventListener('click',()=>{
 // Every poke is counted and the lines seen are remembered across visits: ALIEN_POKES pokes, or all the lines, is one more egg.
 const s=load();s.pokes=(s.pokes|0)+1;s.lines=Array.isArray(s.lines)?s.lines:[];
 if(++pokes<5){save(s);return;}
 let b=hero.querySelector('.alien-says');if(!b){b=document.createElement('p');b.className='alien-says';b.setAttribute('role','status');hero.appendChild(b);}
 line=ALIEN_LINES.length>1?(line+1+Math.floor(Math.random()*(ALIEN_LINES.length-1)))%ALIEN_LINES.length:0;b.textContent=ALIEN_LINES[line];b.classList.add('on');
 if(!s.lines.includes(ALIEN_LINES[line]))s.lines.push(ALIEN_LINES[line]);save(s);
 clearTimeout(timer);timer=setTimeout(()=>b.classList.remove('on'),4000);foundEgg('alien');
 // Each is rewarded once only: lines added later do not bring the reward back.
 if(s.pokes>=ALIEN_POKES)foundEgg('alien-100');
 if(ALIEN_LINES.every(x=>s.lines.includes(x)))foundEgg('alien-lines');});}

// ---- Easter egg 3: screensaver, a mint choco cone bouncing around --------------------------------
if(!calm){let idle,saver=null;
 const CONE='<svg viewBox="0 0 64 96" width="64" height="96" aria-hidden="true"><path d="M14 44h36L32 94z" fill="#c98a4b" stroke="#141615" stroke-width="3"/><path d="M20 56l18 20M44 54L28 80" stroke="#141615" stroke-width="2"/><circle cx="32" cy="28" r="24" fill="currentColor" stroke="#141615" stroke-width="3"/><path d="M20 22l5 3M38 14l4 5M42 32l-5 3M24 38l4-4M30 24l3 3" stroke="#141615" stroke-width="4"/></svg>';
 const COLORS=['#00efb2','#ff3688','#83e30e','#6fd3ff','#f1f2ed'];
 const stop=()=>{if(!saver)return;cancelAnimationFrame(saver.raf);saver.el.remove();saver=null;foundEgg('saver');};
 const start=()=>{if(saver||document.hidden||document.querySelector('dialog[open],.mintscreen'))return arm();
  const el=document.createElement('div');el.className='saver';el.innerHTML='<p>아무 키나 누르면 돌아갑니다</p>';document.body.appendChild(el);
  const SPEED=2.9,ART=SAVER_IMG?`<img src="${esc(SAVER_IMG)}" alt="">`:CONE;
  const cones=[];let bounces=0;
  // Each cone keeps its speed; only its direction changes.
  const add=(x,y,angle,color,tilt=0)=>{const node=document.createElement('i');node.innerHTML=ART;node.style.color=COLORS[color];el.prepend(node);cones.push({node,x,y,dx:Math.cos(angle)*SPEED,dy:Math.sin(angle)*SPEED,tilt,color});};
  // Bouncing off an edge turns the path a little (up to SAVER_TURN degrees either way) and tips the cone,
  // but never so far that it slides along the wall.
  const turn=c=>{const by=(Math.random()*2-1)*SAVER_TURN;const a=Math.atan2(c.dy,c.dx)+by*Math.PI/180;let dx=Math.cos(a),dy=Math.sin(a);
   if(Math.abs(dx)<.35)dx=.35*Math.sign(dx||1);if(Math.abs(dy)<.35)dy=.35*Math.sign(dy||1);const n=Math.hypot(dx,dy);
   // The turn must not point the cone back into the wall it just left.
   c.dx=Math.sign(c.dx)*Math.abs(dx)/n*SPEED;c.dy=Math.sign(c.dy)*Math.abs(dy)/n*SPEED;
   // The cone keeps the lean it has and leans a little further the same way the path turned (up to SAVER_LEAN degrees).
   c.tilt=Math.max(-SAVER_LEAN,Math.min(SAVER_LEAN,c.tilt+by*1.5));};
  add(Math.random()*(innerWidth-64),Math.random()*(innerHeight-96),(.2+Math.random()*.25)*Math.PI,0);
  saver={el,raf:0};const step=()=>{
   for(const c of [...cones]){
    // Size is read each frame: an uploaded picture has no size until it has loaded.
    const W=c.node.offsetWidth||64,H=c.node.offsetHeight||96;c.x+=c.dx;c.y+=c.dy;let hit=false;
    if(c.x<0||c.x>innerWidth-W){c.dx=-c.dx;c.x=Math.max(0,Math.min(c.x,innerWidth-W));hit=true;}
    if(c.y<0||c.y>innerHeight-H){c.dy=-c.dy;c.y=Math.max(0,Math.min(c.y,innerHeight-H));hit=true;}
    if(hit){turn(c);c.color=(c.color+1)%COLORS.length;c.node.style.color=COLORS[c.color];
     // More ice cream: a new cone splits off from the one that just bounced. The count needed grows with
     // the number of cones, so they keep arriving at about the same pace instead of doubling.
     if(++bounces>=SAVER_GROW*cones.length&&cones.length<SAVER_MAX){bounces=0;add(c.x,c.y,Math.atan2(c.dy,c.dx)+(Math.random()<.5?1:-1)*(.5+Math.random()*.5),(c.color+2)%COLORS.length,-c.tilt);}}
    c.node.style.transform=`translate(${c.x}px,${c.y}px) rotate(${c.tilt}deg)`;}
   if(saver)saver.raf=requestAnimationFrame(step);};
  step();};
 const arm=()=>{clearTimeout(idle);idle=setTimeout(start,IDLE_MS);};
 ['pointerdown','pointermove','keydown','wheel','touchstart','scroll'].forEach(type=>addEventListener(type,()=>{if(saver)stop();arm();},{capture:true,passive:true}));
 arm();
}
})();
