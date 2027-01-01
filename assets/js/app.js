// Small window buttons (– □ ×) drawn in the title bar of card and memo windows.
const WINDOW_CONTROLS='<svg aria-hidden="true" width="52" height="16" viewBox="0 0 52 16"><path fill="#c6ccc7" d="M0 0h16v16H0zM18 0h16v16H18zM36 0h16v16H36z"/><path fill="none" stroke="#141615" stroke-width="2" d="M4 11h7M22 5h8M22 5v7h8V5M40 4l8 8M48 4l-8 8"/></svg>';
// Cards pulled in the card draw (assets/js/fun.js) are remembered in this browser only.
// A card is named by its work and file name, so moving an image to another folder keeps it.
const MintDex={
 key:(workId,src)=>workId+'/'+String(src).split('/').pop(),
 read(){try{const d=JSON.parse(localStorage.getItem('mint-dex-v1'));return d&&typeof d==='object'?d:{};}catch{return {};}},
 has(workId,src){return this.read()[this.key(workId,src)]>0;},
 add(workId,src){const d=this.read(),k=this.key(workId,src);d[k]=(d[k]||0)+1;try{localStorage.setItem('mint-dex-v1',JSON.stringify(d));}catch{}return d[k];}
};
// COMING NEXT / LOG / INFO are edited in Pages CMS (_data/upcoming, _data/logs, _data/info.json) and exported by data/site.json.
// Loaded separately so a problem here never hides the work collection.
(async function(){
 const $=id=>document.getElementById(id);
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const str=v=>typeof v==='string'?v.trim():'';
 const items=v=>(Array.isArray(v)?v:Object.values(v&&typeof v==='object'?v:{})).filter(x=>x&&typeof x==='object'&&str(x.title)&&x.visible!==false);
 // Internal screens or https:// only. Anything else (javascript:, data:, ...) becomes plain text.
 const safeLink=v=>{v=str(v);if(/^#(home|collection|notes|about|contact|work\/[a-z0-9-]+)$/.test(v))return v;try{return new URL(v).protocol==='https:'?v:'';}catch{return '';}};
 const linkAttrs=href=>href.startsWith('#')?`href="${esc(href)}"`:`href="${esc(href)}" target="_blank" rel="noopener noreferrer"`;
 const lines=t=>esc(t).replace(/\n/g,'<br>');
 const paragraphs=t=>str(t).replace(/\r\n?/g,'\n').split(/\n[ \t]*\n+/).map(s=>s.trim()).filter(Boolean).map(s=>`<p>${lines(s)}</p>`).join('');
 const DATE=/^(\d{4})-(\d{2})-(\d{2})$/;
 const byId=(a,b)=>str(a.id).localeCompare(str(b.id));
 // Older records were saved as 세이프티 / 언세이프티; everything is read as the short names the CMS uses now.
 const safeName=s=>({'세이프티':'세이프','언세이프티':'언세이프'})[s]||s;
 function renderUpcoming(data,allWorks){
  const num=v=>v===''||v==null||!isFinite(v)?Infinity:Number(v);
  const manual=items(data).sort((a,b)=>num(a.order)-num(b.order)||str(a.title).localeCompare(str(b.title),'ko')||byId(a,b));
  // Platforms marked 제작 중 / 리뉴얼 예정 in the work collection follow the hand-written items automatically.
  const works=Object.values(allWorks&&typeof allWorks==='object'?allWorks:{}).filter(w=>w&&/^[a-z0-9-]+$/.test(w.id)&&str(w.name)).sort((a,b)=>String(a.number||'').localeCompare(String(b.number||''),undefined,{numeric:true}));
  const auto=works.flatMap(w=>(Array.isArray(w.platforms)?w.platforms:[]).filter(p=>p&&['제작 중','리뉴얼 예정'].includes(p.status)).map(p=>({title:[str(w.name),[str(p.name),(Array.isArray(p.safety)?p.safety:[]).map(safeName).join('/')].filter(Boolean).join(' ')].join(' · '),status:p.status,link:'#work/'+w.id})));
  const list=[...manual,...auto];
  const box=$('home-news');
  box.innerHTML=list.length?'<div class="news-head"><h2 id="news-title">공개 예정</h2><a href="#notes">제작 노트 전체 보기</a></div><div class="news-list">'+list.map(x=>{const href=safeLink(x.link);const title=href?`<a ${linkAttrs(href)}>${esc(str(x.title))}</a>`:esc(str(x.title));return `<article class="news-item">${str(x.status)?`<span class="news-status">${esc(str(x.status))}</span>`:''}<h3>${title}</h3>${str(x.summary)?`<p>${lines(str(x.summary))}</p>`:''}</article>`;}).join('')+'</div>':'';
  box.hidden=!list.length;
 }
 function renderLogs(data){
  const list=items(data).map(x=>({...x,date:DATE.test(str(x.date))?str(x.date):''})).sort((a,b)=>(a.date&&b.date?b.date.localeCompare(a.date):!a.date-!b.date)||byId(a,b));
  const months=document.createElement('select');
  months.id='months';
  months.setAttribute('aria-label','기록 월 선택');
  months.add(new Option('전체 기간',''));
  for(const month of new Set(list.map(x=>x.date.slice(0,7)).filter(Boolean)))months.add(new Option(month,month));
  $('notes-title').after(months);
  function updateLogs(){
   $('log-list').innerHTML=list.filter(x=>x.date.startsWith(months.value)).map((x,i)=>
    `<details class="note" ${i===0?'open':''}><summary><time>${x.date}</time><small>${esc(str(x.tag)||str(x.category))}</small><strong>${esc(str(x.title))}</strong></summary><div class="note-body">${paragraphs(x.body)}</div></details>`).join('');
  }
  months.onchange=updateLogs;
  updateLogs();
  $('log-empty').hidden=list.length!==0;
  // Status bar (bottom of the window): date of the newest dated record.
  const latest=list.find(x=>x.date);if(latest){const d=latest.date.match(DATE);$('status-log').textContent=`최근 기록 ${d[1]}.${d[2]}.${d[3]}`;}
 }
 // The CMS rich-text field stores HTML. Rebuild it from scratch keeping only basic text formatting.
 function cleanRichText(html){
  const KEEP=new Set(['P','BR','STRONG','B','EM','I','U','S','A','UL','OL','LI']);
  const DROP=new Set(['SCRIPT','STYLE','TEMPLATE','IFRAME','OBJECT','EMBED','NOSCRIPT','SVG','MATH','IMG','VIDEO','AUDIO','SOURCE','FORM','INPUT','TEXTAREA','SELECT','BUTTON','LINK','META','TITLE']);
  const copy=(from,to)=>{for(const n of from.childNodes){
   if(n.nodeType===3){to.appendChild(document.createTextNode(n.nodeValue));continue;}
   if(n.nodeType!==1||DROP.has(n.tagName))continue;
   if(!KEEP.has(n.tagName)){copy(n,to);continue;}
   const el=document.createElement(n.tagName);
   if(n.tagName==='A'){const href=safeLink(n.getAttribute('href'));if(!href){copy(n,to);continue;}el.setAttribute('href',href);if(!href.startsWith('#')){el.target='_blank';el.rel='noopener noreferrer';}}
   copy(n,el);to.appendChild(el);
  }};
  const parsed=new DOMParser().parseFromString(String(html||''),'text/html');
  const out=document.createDocumentFragment();let loose=null;
  for(const n of parsed.body.childNodes){
   // Loose text or inline marks outside a paragraph get their own <p> so they keep the read_me styling.
   if(n.nodeType===1&&['P','UL','OL'].includes(n.tagName)){loose=null;copy({childNodes:[n]},out);continue;}
   if(n.nodeType===1&&['DIV','H1','H2','H3','H4','H5','H6','BLOCKQUOTE'].includes(n.tagName)){loose=null;const p=document.createElement('p');copy(n,p);out.appendChild(p);continue;}
   if(!loose){loose=document.createElement('p');out.appendChild(loose);}
   copy({childNodes:[n]},loose);
  }
  [...out.childNodes].forEach(el=>{if(!el.textContent.trim())el.remove();});
  return out;
 }
 function renderInfo(info){
  info=info&&typeof info==='object'?info:{};
  $('about-title').textContent=str(info.heading)||'Info';
  const intro=str(info.intro).replace(/\r\n?/g,'\n');$('info-intro').innerHTML=lines(intro);$('info-intro').hidden=!intro;
  const note=str(info.introNote);$('info-note').textContent=note;$('info-note').hidden=!note;
  $('info-readme').replaceChildren(cleanRichText(str(info.readme).replace('주소창 옆 ASK','상단 ASK')));
 }
 try{
  const response=await fetch('data/site.json',{cache:'no-cache'});
  if(!response.ok)throw new Error('홈페이지 정보를 불러오지 못했습니다.');
  const data=await response.json()||{};
  for(const [name,fn] of [['upcoming',renderUpcoming],['logs',renderLogs],['info',renderInfo]]){try{fn(data[name],data.works);}catch(error){console.error(name,error);}}
 }catch(error){
  console.error(error);
  $('log-empty').textContent='기록을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.';$('log-empty').hidden=false;
  const p=document.createElement('p');p.textContent='정보를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.';$('info-readme').replaceChildren(p);
 }
})();
(async function(){
try {
 const response=await fetch('data/works.json',{cache:'no-cache'});
 if(!response.ok)throw new Error('작품 목록을 불러오지 못했습니다.');
 const records=await response.json();
 // Platform versions are counted by the auto-log workflow (_data/versions.json); the page still works without them.
 let VERSIONS={};try{const r=await fetch('data/versions.json',{cache:'no-cache'});if(r.ok)VERSIONS=await r.json()||{};}catch{}
 const list=v=>Array.isArray(v)?v:[];
 const safeName=s=>({'세이프티':'세이프','언세이프티':'언세이프'})[s]||s;
 // 추천 페르소나: 나이·성별 come from their own fields; when those are empty, "[나이] 29세" / "[성별] 여성" lines
 // in the description (the form used on the platform) are read instead and left out of the unfolded text.
 const persona=p=>{let text=String(p.description||'').replace(/\r\n?/g,'\n');const take=(label,own)=>{own=String(own||'').trim();if(own)return own;const m=text.match(new RegExp('^\\s*\\['+label+'\\]\\s*(.+)$','m'));if(!m)return '';text=text.replace(m[0],'');return m[1].trim();};const gender=take('성별',p.gender),age=take('나이',p.age);return {name:String(p.name),age,gender,description:text.split('\n').map(x=>x.trim()).filter(Boolean).join('\n'),image:safeURL(p.image)};};
 // 작품 소개문 HTML: the HTML pasted from the platform. Text without any tag is shown as plain text.
 const isHTML=s=>/<[a-z][^>]*>/i.test(s);
 const plainText=s=>{if(!isHTML(s))return s;const d=new DOMParser().parseFromString(s,'text/html');d.querySelectorAll('style,script').forEach(el=>el.remove());return d.body.textContent.replace(/\s+/g,' ').trim();};
 const safeURL=v=>{if(typeof v!=='string'||!v.trim())return '';try{const u=new URL(v,location.href);return ['https:','http:'].includes(u.protocol)?v:'';}catch{return '';}};
 // The collection renders platform tokens without rewriting the saved work.
 const ROLEPLAY_ENDINGS=[
  ['으로부터','로부터'],['으로서','로서'],['으로써','로써'],['으로','로'],
  ['이라고','라고'],['이라는','라는'],['이라면','라면'],['이라서','라서'],['이라도','라도'],['이든','든'],
  ['이랑','랑'],['은','는'],['이','가'],['을','를'],['과','와'],['아','야']
 ];
 const roleplayText=(value,work)=>{
  const char=work.type==='1인'?String(work.name||'').trim()||'등장인물':'등장인물';
  return String(value??'').replace(/\{\{\s*(user|char)\s*\}\}([^\s<>{}]*)/gi,(_,role,tail)=>{
   const name=role.toLowerCase()==='user'?'당신':char;
   const last=name.match(/[가-힣](?=[\s\p{P}\p{S}]*$)/u)?.[0];
   const jong=last?(last.charCodeAt(0)-0xac00)%28:null;
   for(const [closed,open] of ROLEPLAY_ENDINGS){
    let form=[closed+'/'+open,open+'/'+closed,'('+closed+')'+open].find(x=>tail.startsWith(x));
    if(!form){
     form=[closed,open].find(x=>tail.startsWith(x));
     if(!form)continue;
     const rest=tail.slice(form.length);
     if(/^\p{L}/u.test(rest)&&!/^(?:도|만|는|서만|부터|까지)(?!\p{L})/u.test(rest))continue;
    }
    if(jong===null)return name+tail;
    const ending=jong===0||(jong===8&&closed.startsWith('으로'))?open:closed;
    return name+ending+tail.slice(form.length);
   }
   return name+tail;
  });
 };
 function replaceIntroText(doc,work){
  const excluded='style,script,textarea,code,kbd,samp,[data-literal-tokens]';
  const walker=doc.createTreeWalker(doc.body,NodeFilter.SHOW_TEXT);
  for(let node=walker.nextNode();node;node=walker.nextNode()){
   if(!node.parentElement?.closest(excluded)&&/\{\{/.test(node.data))node.data=roleplayText(node.data,work);
  }
  // Only reader-facing labels are touched; href/src, style, IDs, and data attributes stay intact.
  doc.body.querySelectorAll('[alt],[title],[aria-label]').forEach(el=>{
   if(el.closest(excluded))return;
   for(const attr of ['alt','title','aria-label']){
    const value=el.getAttribute(attr);
    if(value?.includes('{{'))el.setAttribute(attr,roleplayText(value,work));
   }
  });
 }
 const WORKS=Object.values(records||{}).filter(w=>w&&/^[a-z0-9-]+$/.test(w.id)&&w.name).map(w=>({
  ...w, name:String(w.name),number:String(w.number||''),tagline:roleplayText(w.tagline,w),notes:roleplayText(w.notes,w),description:String(w.description||''),descText:roleplayText(plainText(String(w.description||'')),w),
  // 시작 상황: a list of intros. A single text saved in the old 'start' field still shows as one intro.
  starts:(list(w.starts).length?list(w.starts):(typeof w.start==='string'&&w.start.trim()?[{text:w.start}]:[])).filter(s=>s&&typeof s==='object'&&String(s.text||'').trim()).map(s=>({title:roleplayText(s.title,w).trim(),text:roleplayText(s.text,w).trim()})),
  profiles:list(w.profiles).filter(p=>p&&typeof p==='object'&&(p.name||p.text||p.image)).map(p=>({name:String(p.name||''),text:roleplayText(p.text,w),image:safeURL(p.image)})),
  personas:list(w.personas).filter(p=>p&&typeof p==='object'&&p.name).map(p=>{const entry=persona(p);return {...entry,description:roleplayText(entry.description,w)};}),
  image:safeURL(w.image),genres:list(w.genres),romance:list(w.romance),keywords:list(w.keywords),
  gallery:list(w.gallery).map(safeURL).filter(Boolean),
  // 뽑기 한정 이미지: shown blurred in the gallery until the visitor pulls that card.
  secret:list(w.secretGallery).map(safeURL).filter(Boolean),
  platforms:list(w.platforms).map(p=>({...p,url:safeURL(p.url),safety:list(p.safety).map(safeName)}))
 })).sort((a,b)=>a.number.localeCompare(b.number,undefined,{numeric:true}));
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const viewport=$('screen-viewport');let currentRoute=null,currentWork=null;const scrollPositions=new Map();let lastCard=null;
function matchesWork(w){
 const q=$('search').value.trim().toLowerCase();
 if(![w.name,w.tagline||'',w.descText,...w.keywords,...w.genres].join(' ').toLowerCase().includes(q))return false;
 if($('genre').value!=='all'&&!w.genres.includes($('genre').value))return false;
 if($('cast').value!=='all'&&w.type!==$('cast').value)return false;
 if($('romance').value!=='all'&&!w.romance.includes($('romance').value))return false;
 // Platform details may be left blank while a work is being prepared.
 if(['platform','status','safety'].every(id=>$(id).value==='all'))return true;
 return w.platforms.some(p=>($('platform').value==='all'||p.name===$('platform').value)&&($('status').value==='all'||p.status===$('status').value)&&($('safety').value==='all'||p.safety.includes($('safety').value)));
}
const safeText=list=>list.map(s=>esc(safeName(s))).join(' / ');
// Platform tag: a small UFO in the platform's colour box (멜로이 pink, 루모 green, anything else grey).
const UFO='<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><g transform="rotate(-14 12 12)"><path d="M6.5 9a5.5 5.5 0 0 1 11 0c-1.7-.5-3.6-.7-5.5-.7s-3.8.2-5.5.7z"/><path fill-rule="evenodd" d="M12 9.6c6.1 0 11 2 11 4.4s-4.9 4.4-11 4.4S1 16.4 1 14s4.9-4.4 11-4.4zM4.5 14a1 1 0 1 0 2 0a1 1 0 1 0-2 0zM11 16a1 1 0 1 0 2 0a1 1 0 1 0-2 0zM17.5 14a1 1 0 1 0 2 0a1 1 0 1 0-2 0z"/></g></svg>';
const platformTag=name=>name?`<b class="pfm ${({'멜로이':'pfm-m','루모':'pfm-l'})[name]||'pfm-x'}">${UFO}${esc(name)}</b>`:'';
const statusChip=s=>s?`<span class="st" data-status="${esc(s)}">${esc(s)}</span>`:'';
// Card lines: entries with the same platform and status share one line (세이프 / 언세이프).
function platformLines(w){const out=[];w.platforms.forEach(p=>{let g=out.find(x=>x.name===p.name&&x.status===p.status);if(!g){g={name:p.name,status:p.status,safety:[]};out.push(g);}p.safety.forEach(s=>{if(!g.safety.includes(s))g.safety.push(s);});});return out;}
const TRANSPORT='<svg aria-hidden="true" width="94" height="16" viewBox="0 0 94 16"><path fill="#141615" d="M2 3l9 5-9 5zM20 3h3v10h-3zM26 3h3v10h-3zM38 3h10v10H38zM64 3h2v10h-2zM75 3v10l-8-5zM82 3l8 5-8 5zM91 3h2v10h-2z"/><path stroke="#747d76" d="M56.5 1v14"/></svg>';
// Collection card: an old media-player window. The top part (title bar to play buttons) is one link to the work.
const filterIds=['platform','genre','cast','romance','safety','status'];
const activeFilters=document.createElement('div');
activeFilters.id='active-filters';
$('filters').after(activeFilters);
const filterCount=document.createElement('span');
filterCount.id='filter-count';
$('filter-toggle').insertBefore(filterCount,$('filter-toggle').querySelector('svg'));
function syncFilters(){
 const ids=filterIds.filter(id=>$(id).value!=='all');
 filterCount.textContent=ids.length||'';
 activeFilters.replaceChildren();
 for(const id of ids){
  const field=$(id),button=document.createElement('button');
  button.type='button';
  button.textContent=field.value+' ×';
  button.setAttribute('aria-label',field.parentElement.firstElementChild.textContent+' '+field.value+' 조건 해제');
  button.onclick=()=>{
   const index=ids.indexOf(id);
   field.value='all'; renderCards();
   (activeFilters.children[index]||activeFilters.lastElementChild||($('filter-toggle').offsetWidth?$('filter-toggle'):field)).focus();
  };
  activeFilters.append(button);
 }
}
const clearEmpty=document.createElement('button');
clearEmpty.type='button';
clearEmpty.className='btn btn-p';
clearEmpty.textContent='검색·필터 초기화';
clearEmpty.onclick=()=>{$('reset-filters').click();$('search').focus();};
$('empty').append(clearEmpty);
function searchRank(w,q){
 const name=w.name.toLowerCase();
 if(name===q)return 0;
 if(name.includes(q))return 1;
 return [...w.keywords,...w.genres].some(k=>k.toLowerCase().includes(q))?2:3;
}
function renderCards(){const found=WORKS.filter(matchesWork);
 const q=$('search').value.trim().toLowerCase();
 if(q)found.sort((a,b)=>searchRank(a,q)-searchRank(b,q));
 syncFilters();
 $('cards').innerHTML=found.map(w=>{const lines=platformLines(w);const summary=w.tagline||(isHTML(w.description)?'':w.descText);const keys=w.keywords.slice(0,3);return `<article class="win"><a class="card" href="#work/${esc(w.id)}" data-id="${esc(w.id)}" aria-label="${esc(w.name)} 작품 소개 열기"><span class="tbar"><span>${esc(w.id)}.avi</span><span class="wctl">${WINDOW_CONTROLS}</span></span><span class="scr${w.image?'':' no-art'}">${w.image?`<img src="${esc(w.image)}" alt="" loading="lazy">`:`<span class="typo-cover">${(w.coverLines||[w.name[0],w.name.slice(1)]).map(esc).join('<br>')}</span>`}</span><span class="plate"><span class="no">No.${esc(w.number)}</span><span class="nm" role="heading" aria-level="3">${esc(w.name)}</span></span><span class="seek"><i></i></span><span class="tp">${TRANSPORT}</span></a><div class="info">${lines.length?`<div class="prow">${lines.map(p=>`<div class="pl">${platformTag(p.name)}<span>${safeText(p.safety)}</span>${statusChip(p.status)}</div>`).join('')}</div>`:''}${summary?`<div class="row"><span class="lab">소개</span><p class="tx">${esc(summary)}</p></div>`:''}${keys.length?`<div class="row"><span class="lab">태그</span><p class="tg">${keys.map(k=>'<span>#'+esc(k)+'</span>').join(' ')}</p></div>`:''}</div></article>`;}).join('');$('empty').hidden=found.length!==0;$('result-count').textContent=`${WORKS.length}편 중 ${found.length}편`;}
function block(title,text){return text?`<section class="detail-block"><h3>${title}</h3><p>${esc(text)}</p></section>`:'';}
const versionOf=(w,p)=>{const v=VERSIONS&&VERSIONS[w.id]&&VERSIONS[w.id][p.name+'|'+p.safety.join('/')];return Number.isInteger(v)&&v>0?v:0;};
// 작품 소개: the platform's intro HTML is shown as it is, inside a sandboxed frame where no script can run.
// The same limits as the platform apply: no script / iframe / embed / object, no on* attributes or javascript: links,
// https images only, outside style sheets only from Google Fonts (plus jsDelivr, which already serves this site's pixel font).
const FONT_HOSTS=['fonts.googleapis.com','cdn.jsdelivr.net'];
const fontHost=u=>{try{const x=new URL(u);return x.protocol==='https:'&&FONT_HOSTS.includes(x.hostname);}catch{return false;}};
function cleanIntro(work){
 const doc=new DOMParser().parseFromString(work.description,'text/html');
 doc.querySelectorAll('script,iframe,frame,embed,object,base,meta,form,noscript,template').forEach(el=>el.remove());
 doc.querySelectorAll('link').forEach(el=>{if(!(/stylesheet/i.test(el.getAttribute('rel')||'')&&fontHost(el.getAttribute('href'))))el.remove();});
 doc.querySelectorAll('style').forEach(el=>{if([...el.textContent.matchAll(/@import\s+(?:url\(\s*)?['"]?([^'")\s;]+)/gi)].some(m=>!fontHost(m[1])))el.remove();});
 doc.querySelectorAll('*').forEach(el=>{for(const a of [...el.attributes]){const n=a.name.toLowerCase();if(n.startsWith('on')||n==='srcdoc'||(['href','src','xlink:href','action','formaction'].includes(n)&&/^\s*(javascript|vbscript|data):/i.test(a.value)))el.removeAttribute(a.name);}});
 doc.querySelectorAll('img').forEach(el=>{if(!/^https:\/\//i.test(el.getAttribute('src')||''))el.remove();});
 replaceIntroText(doc,work);
 return [...doc.head.querySelectorAll('style,link')].map(el=>el.outerHTML).join('')+doc.body.innerHTML;
}
function introBlock(w){
 if(!isHTML(w.description))return block('작품 소개',w.descText||'상세 소개를 준비하고 있습니다.');
 return `<section class="detail-block"><h3>작품 소개</h3><iframe class="intro-frame" id="intro-frame" title="${esc(w.name)} 작품 소개" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe></section>`;
}
// The frame grows with its content (images loading, <details> opening, tabs switching), so it never scrolls on its own.
function mountIntro(w){
 const frame=$('intro-frame');if(!frame)return;
 // An intro narrower than the frame (its own max-width) pulls the frame in to that width, so no empty band is left beside it.
 // Only elements that limit their own width count; wrappers that just fill the frame are looked through, keeping their padding.
 const natural=box=>{const cs=getComputedStyle(box),full=box.getBoundingClientRect().width,inner=box.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),extra=full-inner;
  const kids=[...box.children].filter(el=>!/^(STYLE|SCRIPT|LINK)$/.test(el.tagName)&&el.getBoundingClientRect().width>0);if(!kids.length)return full;
  const limited=el=>getComputedStyle(el).maxWidth!=='none'&&el.getBoundingClientRect().width<inner-1;
  if(kids.every(limited))return extra+Math.max(...kids.map(el=>el.getBoundingClientRect().width));
  return kids.length===1?extra+natural(kids[0]):full;};
 // The width is measured only while the frame has its full width: a frame already pulled in would make the intro look narrower still.
 const fit=()=>{const d=frame.contentDocument;if(!d||!d.body)return;if(!frame.style.width){const wide=Math.ceil(natural(d.body))+2;if(wide<frame.getBoundingClientRect().width-1)frame.style.width=wide+'px';}frame.style.height=Math.ceil(d.body.getBoundingClientRect().height)+'px';};
 frame.addEventListener('load',()=>{fit();const d=frame.contentDocument;if(d&&d.body&&'ResizeObserver' in window)new ResizeObserver(fit).observe(d.body);});
 // A resized window gives the intro its full room back before it is measured again.
 window.addEventListener('resize',()=>{if(frame.isConnected){frame.style.width='';fit();}});
 frame.srcdoc=`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base target="_blank"><style>html,body{margin:0}body{display:flow-root;overflow-x:hidden;word-break:keep-all}img{max-width:100%}</style></head><body>${cleanIntro(w)}</body></html>`;
}
// Keep the CMS free-text format. Only group known fields, retaining custom notes.
function profileSections(text){
 const groups=new Map();
 for(const line of text.split(/\r?\n/).map(s=>s.trim())){
  if(!line||/^[^:：]{1,20}[:：]$/.test(line))continue;
  const pair=line.match(/^([^:：]{1,20})[:：]\s*(.+)$/);
  const key=pair?.[1].trim()||'';
  const category=/^(외형|외모|차림|복장|인상|옷차림)$/.test(key)?'외형':
   /^(관계|인간관계|가족관계|가족|당신과의 관계)$/.test(key)?'관계':
   /^(좋아하는 것|싫어하는 것|취미|특기|취향|호불호|성격|기호|선호|불호)$/.test(key)?'취향과 성격':
   !key||/^TMI/i.test(key)?'TMI':'기본 정보';
  if(!groups.has(category))groups.set(category,[]);
  groups.get(category).push(pair&&key!==category
   ?`<div class="paint-row"><dt>${esc(key)}</dt><dd>${esc(pair[2])}</dd></div>`
   :`<div class="paint-row wide"><dt hidden>메모</dt><dd>${esc(pair?pair[2]:line)}</dd></div>`);
 }
 return [...groups].map(([title,rows])=>
  `<section class="file-panel"><h5>${title}</h5><dl>${rows.join('')}</dl></section>`).join('');
}

function profileBlock(w){
 if(!w.profiles.length)return '';
 return `<section class="detail-block profiles"><h3>캐릭터 프로필</h3>${w.profiles.map((p,i)=>{
  const name=esc(p.name||w.name);
  return `<article class="paint cabin" aria-label="${name}">
   <div class="instrument"><span>PROFILE</span><b>${esc(w.name)}</b><span>${String(i+1).padStart(2,'0')} / ${String(w.profiles.length).padStart(2,'0')}</span></div>
   <div class="paint-sheet${p.image?'':' no-figure'}">
    ${p.image?`<div class="paint-figure"><img src="${esc(p.image)}" alt="${name} 전신" loading="lazy"></div>`:''}
    <div class="paint-text"><h4>${name}</h4>${profileSections(p.text)}</div>
   </div>
  </article>`;
 }).join('')}</section>`;
}
// 시작 상황: each intro folds; the first one starts open.
function startBlock(w){
 if(!w.starts.length)return '';
 return `<section class="detail-block"><h3>시작 상황</h3><div class="fold-list">${w.starts.map((s,i)=>`<details class="fold"${i===0?' open':''}><summary><b>인트로 ${i+1}</b>${s.title?`<span>${esc(s.title)}</span>`:''}</summary><p class="note-box">${esc(s.text)}</p></details>`).join('')}</div></section>`;
}
function personaBlock(w){
 if(!w.personas.length)return '';
 return `<section class="detail-block"><h3>추천 페르소나</h3><div class="persona-grid">${w.personas.map(p=>{const head=`${p.image?`<span class="persona-art"><img src="${esc(p.image)}" alt="" loading="lazy"></span>`:''}<span class="persona-name" role="heading" aria-level="4">${esc(p.name)}</span>${p.age||p.gender?`<span class="persona-meta">${esc([p.age,p.gender].filter(Boolean).join(' · '))}</span>`:''}`;const body=p.description.split('\n').map(s=>{const m=s.match(/^\[([^\]]{1,20})\]\s*(.+)$/);return m?`<div class="persona-row"><dt>${esc(m[1])}</dt><dd>${esc(m[2])}</dd></div>`:`<div class="persona-row wide"><dd>${esc(s)}</dd></div>`;}).join('');return p.description?`<details class="persona"><summary>${head}</summary><dl class="note-box">${body}</dl></details>`:`<div class="persona">${head}</div>`;}).join('')}</div></section>`;
}
// Detail page tabs: 작품 소개 (intro, personas, start, notes) and 캐릭터 (profile windows, gallery).
// Tabs appear only when both sides have something to show.
function detailTabs(story,character){
 if(!character)return story;
 if(!story)return character;
 return `<div class="tabs" role="tablist" aria-label="작품 정보"><button type="button" class="tab" role="tab" id="tab-story" aria-controls="panel-story" aria-selected="true">작품 소개</button><button type="button" class="tab" role="tab" id="tab-character" aria-controls="panel-character" aria-selected="false" tabindex="-1">캐릭터 · 갤러리</button></div><div class="tab-panel" id="panel-story" role="tabpanel" aria-labelledby="tab-story">${story}</div><div class="tab-panel" id="panel-character" role="tabpanel" aria-labelledby="tab-character" hidden>${character}</div>`;
}
function bindTabs(){
 const tabs=[...$('detail-content').querySelectorAll('.tab')];
 const pick=t=>{tabs.forEach(x=>{const on=x===t;x.setAttribute('aria-selected',String(on));x.tabIndex=on?0:-1;$(x.getAttribute('aria-controls')).hidden=!on;});};
 tabs.forEach((t,i)=>{t.addEventListener('click',()=>pick(t));t.addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;const next=tabs[(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];pick(next);next.focus();});});
}
// Detail page play list: one big platform tag, then one indented line per entry (세이프 / 언세이프) with its 열기 button.
function playSection(w){
 const names=[...new Set(w.platforms.map(p=>p.name))];
 const groups=names.map(name=>{
  const notes=new Map();
  const rows=w.platforms.filter(p=>p.name===name).map(p=>{
   const v=versionOf(w,p);
   const label=[...p.safety.map(safeName),v?'v'+v:''].filter(Boolean).join(' / ');
   const note=String(p.releaseNote||'').replace(/\r\n?/g,'\n').trim();
   if(note){
    if(!notes.has(note))notes.set(note,new Set());
    if(label)notes.get(note).add(label);
   }
   const link=p.url?`<a class="btn btn-s" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(name+' '+label)} 열기 (새 창)">열기 ↗</a>`:'';
   return `<div class="play-row"><span class="play-what"><b>${safeText(p.safety)}</b>${statusChip(p.status)}${v?`<span class="ver">v${v}</span>`:''}</span>${link}</div>`;
  }).join('');
  const history=[...notes].map(([body,labels])=>`<div class="patch"><strong>${esc([...labels].join(' · '))}</strong><p>${esc(body)}</p></div>`).join('');
  return `<section class="play-group" aria-label="${esc(name)}"><div class="platform-head">${platformTag(name)}</div>${rows}
   ${history?`<details class="patches"><summary>업데이트 내역</summary>${history}</details>`:''}</section>`;
 }).join('');
 return `<section class="play" aria-labelledby="play-title">
  <div class="play-head"><h3 id="play-title">플레이</h3><button type="button" class="btn btn-s" id="copy-link">이 작품 링크 복사</button></div>
  <p id="share-state" class="share-state" role="status"></p><div class="platforms">${groups}</div>
  ${w.platforms.some(p=>p.url)?'':'<p class="play-none">작품 바로가기 링크를 준비하고 있습니다.</p>'}</section>`;
}
function showWork(w){currentWork=w;document.title=`${w.name} · 민초파왹`;const meta=[...w.genres,w.type,...w.romance,...w.keywords].filter(Boolean);$('detail-content').innerHTML=`<a class="back" href="#collection"><svg aria-hidden="true" width="14" height="12" viewBox="0 0 14 12"><path d="M14 6H2M7 1L2 6l5 5" fill="none" stroke="currentColor" stroke-width="2"/></svg>수집첩으로 돌아가기</a><div class="detail-header"><div class="detail-cover${w.image?'':' no-art'}">${w.image?`<img src="${esc(w.image)}" alt="${esc(w.name)}">`:esc(w.name)}</div><div class="detail-main"><div class="detail-title"><span class="mono">COLLECTION / No.${esc(w.number)}</span><h2 id="detail-title">${esc(w.name)}</h2>${w.tagline?`<p class="detail-tagline">${esc(w.tagline)}</p>`:''}${meta.length?`<p class="detail-tags">${meta.map(esc).join(' · ')}</p>`:''}</div>${playSection(w)}</div></div>${detailTabs(introBlock(w)+personaBlock(w)+startBlock(w)+block('플레이 안내',w.notes),profileBlock(w)+galleryViewer(w))}`;bindTabs();$('copy-link').addEventListener('click',copyLink);mountIntro(w);if(shots(w).length)bindViewer(w);}
// Gallery: an old-style image viewer window (preview + thumbnail list); the preview opens the original in a dialog.
// 뽑기 한정 images come after the open ones and stay blurred behind a ? until their card is pulled.
const imgName=i=>'IMG_'+String(i+1).padStart(2,'0');
const shots=w=>[...w.gallery.map(src=>({src})),...w.secret.map(src=>({src,locked:!MintDex.has(w.id,src)}))].map((x,i)=>({...x,name:x.locked?'???':imgName(i)}));
function galleryViewer(w){const all=shots(w);if(!all.length)return '';return `<section class="detail-block"><h3>이미지 갤러리</h3><div class="viewer cabin"><div class="instrument"><span>GALLERY</span><b>${esc(w.name)}</b><span id="frame-count" aria-live="polite"></span></div><div class="viewer-body"><button type="button" class="viewer-preview" id="viewer-open"><img id="viewer-main" src="${esc(all[0].src)}" alt=""><b class="lock-mark" aria-hidden="true">?</b></button><ul class="viewer-thumbs" aria-label="${esc(w.name)} 이미지 목록">${all.map((x,i)=>`<li><button type="button" class="viewer-thumb" data-i="${i}" aria-pressed="${i===0}" aria-label="${x.locked?'잠긴 뽑기 한정 이미지':x.name+' 미리보기'}"><span class="viewer-thumb-art${x.locked?' locked':''}"><img src="${esc(x.src)}" alt="" loading="lazy">${x.locked?'<b class="lock-mark" aria-hidden="true">?</b>':''}</span><span>${x.name}</span><small>${x.locked?'뽑기 한정':''}</small></button></li>`).join('')}</ul></div><div class="viewer-status"><span id="viewer-info"></span><span class="viewer-tip">미리보기를 누르면 원본 크게 보기</span></div></div></section>`;}
function bindViewer(w){
 const all=shots(w);const open=all.filter(x=>!x.locked);
 let cur=0;const thumbs=[...document.querySelectorAll('.viewer-thumb')];const sizes=[];
 const info=()=>{$('viewer-info').textContent=all[cur].locked?'카드 뽑기에서 뽑으면 열립니다':all[cur].name+(sizes[cur]?' · '+sizes[cur]:'');};
 thumbs.forEach((b,i)=>{if(all[i].locked)return;const img=b.querySelector('img');const done=()=>{if(img.naturalWidth){sizes[i]=img.naturalWidth+'×'+img.naturalHeight;b.querySelector('small').textContent=sizes[i];if(i===cur)info();}};if(img.complete)done();else img.addEventListener('load',done);});
 const select=i=>{
  cur=i;
  $('frame-count').textContent=String(i+1).padStart(2,'0')+' / '+String(all.length).padStart(2,'0');
  const x=all[i];$('viewer-main').src=x.src;$('viewer-main').alt=x.locked?'':`${w.name} ${x.name}`;$('viewer-open').classList.toggle('locked',!!x.locked);$('viewer-open').setAttribute('aria-label',x.locked?'잠긴 이미지 — 카드 뽑기 열기':'원본 크게 보기');thumbs.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));info();};
 // A locked image opens the card draw instead of the original.
 const show=(i,trigger)=>{if(all[i].locked)window.dispatchEvent(new Event('mint:gacha'));else openLightbox(w,open,open.indexOf(all[i]),trigger);};
 $('detail-content').querySelector('.viewer-thumbs').addEventListener('click',e=>{const b=e.target.closest('.viewer-thumb');if(b)select(Number(b.dataset.i));});
 $('detail-content').querySelector('.viewer-thumbs').addEventListener('dblclick',e=>{const b=e.target.closest('.viewer-thumb');if(b)show(Number(b.dataset.i),b);});
 $('viewer-open').addEventListener('click',()=>show(cur,$('viewer-open')));
 const controls=document.createElement('div');
 controls.className='controls';
 for(const [label,icon,delta] of [['이전 이미지','◀',-1],['크게 보기 또는 잠금 해제','⛶',0],['다음 이미지','▶',1]]){
  const key=document.createElement('button');
  key.textContent=icon;
  key.setAttribute('aria-label',label);
  key.onclick=()=>{
   if(!delta)return show(cur,key);
   select((cur+delta+all.length)%all.length);
   thumbs[cur].scrollIntoView({block:'nearest',inline:'nearest'});
  };
  controls.append(key);
 }
 $('viewer-open').parentElement.after(controls);
 select(0);
}
// A newly pulled card unlocks its image on the page that is open.
window.addEventListener('mint:dex',()=>{const v=$('detail-content').querySelector('.viewer');if(!v||!currentWork)return;v.closest('.detail-block').outerHTML=galleryViewer(currentWork);bindViewer(currentWork);});
const lightbox=$('lightbox');let lb=null;
function showLightbox(i){const n=lb.list.length;lb.i=(i+n)%n;const {src,name}=lb.list[lb.i];$('lightbox-img').src=src;$('lightbox-img').alt=`${lb.w.name} ${name}`;$('lightbox-title').textContent=`${lb.w.name} — ${name} (${lb.i+1}/${n})`;$('lightbox-raw').href=src;$('lightbox-size').textContent='';$('lightbox-prev').hidden=$('lightbox-next').hidden=n<2;}
function openLightbox(w,list,i,trigger){lb={w,list,i,trigger};showLightbox(i);if(!lightbox.open)lightbox.showModal();}
$('lightbox-img').addEventListener('load',()=>{const img=$('lightbox-img');$('lightbox-size').textContent=img.naturalWidth+'×'+img.naturalHeight;});
$('lightbox-prev').addEventListener('click',()=>showLightbox(lb.i-1));$('lightbox-next').addEventListener('click',()=>showLightbox(lb.i+1));$('lightbox-close').addEventListener('click',()=>lightbox.close());
lightbox.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'&&lb.list.length>1)showLightbox(lb.i-1);if(e.key==='ArrowRight'&&lb.list.length>1)showLightbox(lb.i+1);});
lightbox.addEventListener('click',e=>{if(e.target===lightbox)lightbox.close();});
lightbox.addEventListener('close',()=>{if(lb?.trigger?.isConnected)lb.trigger.focus();});
window.addEventListener('hashchange',()=>{if(lightbox.open)lightbox.close();});
function readRoute(){
 let hash=location.hash||'#home';
 const work=hash.match(/^#work\/([a-z0-9-]+)$/);
 if(work){const item=WORKS.find(w=>w.id===work[1])||WORKS.find(w=>list(w.oldIds).includes(work[1]));
  // An old shared address (예전 주소용 이름) opens the work and the address bar switches to its current id.
  if(item&&item.id!==work[1]){history.replaceState(null,'','#work/'+item.id);hash='#work/'+item.id;}
  return item?{key:hash,screen:'work',nav:'collection',label:'COLLECTION / '+item.name,item}:{key:hash,screen:'missing',nav:'collection',label:'NOT FOUND'};}
 const alias={'#home':'home','#collection':'collection','#notes':'notes','#about':'about','#contact':'about'};
 const screen=alias[hash];return screen?{key:'#'+screen,screen,nav:screen,label:({home:'HOME',collection:'COLLECTION',notes:'LOG',about:'INFO'})[screen]}:{key:hash,screen:'missing',nav:'',label:'NOT FOUND'};
}
function syncRoute(){
 const r=readRoute();if(currentRoute===r.key)return;
 if(currentRoute!==null)scrollPositions.set(currentRoute,viewport.scrollTop);
 if(r.item)showWork(r.item);else document.title=({home:'민초파왹',collection:'작품 수집첩',notes:'제작 노트',about:'Info',missing:'페이지 없음'})[r.screen]+' · m1nch0wh4ck';
 document.querySelectorAll('.route-screen').forEach(el=>{el.hidden=el.id!=='screen-'+r.screen;});
 document.querySelectorAll('[data-nav]').forEach(el=>{if(el.dataset.nav===r.nav)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');});
 const initial=currentRoute===null;currentRoute=r.key;
 if(!initial){const focus=r.screen==='collection'&&lastCard?.isConnected?lastCard:($('screen-'+r.screen).querySelector('h1,h2')||viewport);if(focus!==lastCard)focus.setAttribute('tabindex','-1');focus.focus({preventScroll:true});}
 viewport.scrollTop=scrollPositions.get(r.key)||0;
}
async function copyLink(){const state=$('share-state');if(location.protocol==='file:'){state.textContent='웹에 게시한 뒤 작품별 소개 주소를 복사할 수 있습니다.';return;}const text=location.href;try{await navigator.clipboard.writeText(text);state.textContent='소개 주소를 복사했습니다.';}catch{state.textContent='주소를 선택해 복사해 주세요: '+text;state.style.userSelect='all';}}
$('cards').addEventListener('click',e=>{const a=e.target.closest('a[data-id]');if(a)lastCard=a;});
// Phones: the filter choices stay folded behind the 필터 button so the cards show first.
$('filter-toggle').addEventListener('click',()=>{const open=$('filters').classList.toggle('open');$('filter-toggle').setAttribute('aria-expanded',String(open));});
// Window status bar: number of works.
$('status-works').textContent=`작품 ${WORKS.length}편`;
$('search').addEventListener('input',renderCards);filterIds.forEach(id=>$(id).addEventListener('change',renderCards));$('reset-filters').addEventListener('click',()=>{$('search').value='';filterIds.forEach(id=>$(id).value='all');renderCards();});
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('hashchange',syncRoute);renderCards();syncRoute();

} catch(error){
 const panel=document.getElementById('screen-viewport');
 const message=document.createElement('p');message.className='section';message.setAttribute('role','alert');
 message.textContent='작품 정보를 불러오지 못했습니다. 잠시 후 새로고침해 주세요. 처음 게시하셨다면 GitHub Pages 배포 완료 여부를 확인해 주세요.';
 panel.replaceChildren(message);console.error(error);
}
})();

document.querySelector('.shortcuts').addEventListener('click',event=>{
 const action=event.target.closest('button')?.dataset.jump;
 if(!action)return;
 if(action==='ask')return document.querySelector('.addr-ask').click();
 if(action==='book'){
  window.dispatchEvent(new Event('mint:gacha'));
  return document.getElementById('gtab-book')?.click();
 }
 if(['notes','about'].includes(action)){location.hash=action;return;}
 function focusFilter(){
  const toggle=document.getElementById('filter-toggle');
  if(action==='filter'&&toggle.offsetWidth&&toggle.getAttribute('aria-expanded')!=='true')toggle.click();
  const field=document.getElementById(action==='filter'?'platform':'search');
  field.focus();
  field.scrollIntoView({block:'nearest'});
 }
 window.addEventListener('hashchange',focusFilter,{once:true});
 location.hash='collection';
});

// Mechanical keycap sample shared by all controls.
(()=>{
 const toggle=document.getElementById('key-sound');
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio){toggle.hidden=true;return;}
 const pref='mint-key-sound';
 let enabled=true,ctx,output,sample;
 try{enabled=localStorage.getItem(pref)!=='off';}catch{}
 const sync=()=>toggle.setAttribute('aria-pressed',String(enabled));
 sync();
 function loadSample(){
  if(!sample)sample=fetch('assets/audio/ui-typing-deep.mp3')
   .then(response=>{
    if(!response.ok)throw new Error('Key sound unavailable');
    return response.arrayBuffer();
   })
   .then(data=>ctx.decodeAudioData(data))
   .catch(()=>{sample=null;return null;});
  return sample;
 }
 async function keyClick(){
  try{
   if(!ctx){
    ctx=new Audio();
    output=ctx.createGain();
    output.gain.value=.18;
    output.connect(ctx.destination);
   }
   const start=performance.now();
   const [buffer]=await Promise.all([loadSample(),ctx.resume()]);
   if(!enabled||!buffer||performance.now()-start>300)return;
   const src=ctx.createBufferSource();
   src.buffer=buffer;
   src.connect(output);
   src.start();
  }catch{/* Audio may be disabled in the embedded browser. */}
 }
 toggle.addEventListener('click',()=>{
  enabled=!enabled;
  if(output)output.gain.value=enabled ? .18 : 0;
  sync();
  try{localStorage.setItem(pref,enabled?'on':'off');}catch{}
  if(enabled)keyClick();
 });
 document.addEventListener('click',e=>{
  if(enabled&&e.isTrusted&&e.target.closest('.cap,.controls button,.tab,#gacha-pull,.filter-toggle,#reset-filters'))keyClick();
 },true);
})();
