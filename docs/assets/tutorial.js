(() => {
 const isEn=document.documentElement.lang.toLowerCase().startsWith('en');
 const navLinks=[...document.querySelectorAll('[data-chapter]')];
 const search=document.getElementById('chapter-search');
 const count=document.getElementById('search-count');
 const menu=document.getElementById('chapter-menu');
 const legacyDetails=document.querySelector('.nav-legacy-details');
 const narrowLayout=matchMedia('(max-width:1000px)');
 // 与 CSS 的断点一致：窄屏默认收起，切回桌面时展开；用户仍可手动切换。
 const syncMenu=()=>{menu.open=!narrowLayout.matches;};
 narrowLayout.addEventListener('change',syncMenu);
 syncMenu();
 const here=location.pathname;
 const samePageLinks=navLinks.filter(a=>new URL(a.href,location.href).pathname===here && document.getElementById(a.dataset.chapter));
 const syncActive=()=>{
  for(const a of navLinks){a.classList.remove('active');a.removeAttribute('aria-current');}
  if(!samePageLinks.length)return;
  const hash=decodeURIComponent(location.hash.slice(1));
  const chosen=samePageLinks.find(a=>a.dataset.chapter===hash)||samePageLinks[0];
  chosen.classList.add('active');chosen.setAttribute('aria-current','page');
  if(legacyDetails && legacyDetails.contains(chosen))legacyDetails.open=true;
 };
 syncActive();
 window.addEventListener('hashchange',syncActive);
 const legacyDefaultOpen=Boolean(legacyDetails && legacyDetails.open);
 const corpus=new Map(navLinks.map(a=>[a.dataset.chapter,a.textContent.toLowerCase()]));
 search.addEventListener('input',()=>{
  const term=search.value.trim().toLowerCase();let found=0;let legacyMatched=false;
  for(const a of navLinks){
   const matched=!term||corpus.get(a.dataset.chapter).includes(term);
   a.hidden=!matched;
   if(matched){found++;if(term && legacyDetails && legacyDetails.contains(a))legacyMatched=true;}
  }
  if(legacyDetails)legacyDetails.open=term?legacyMatched:legacyDefaultOpen;
  count.textContent=term?(isEn?`${found} matching chapters`:`${found} 个相关章节`):'';
 });
 for(const a of navLinks){
  a.addEventListener('click',()=>{if(narrowLayout.matches)menu.open=false;});
 }
 const dialog=document.getElementById('diagram-view');
 const canvas=document.getElementById('diagram-canvas');
 const closeDialog=()=>{dialog.close();canvas.replaceChildren();};
 document.getElementById('diagram-close').addEventListener('click',closeDialog);
 document.getElementById('diagram-size').addEventListener('click',e=>{const actual=canvas.classList.toggle('actual');e.target.textContent=actual?(isEn?'Fit window':'适应窗口'):(isEn?'Actual size':'原始尺寸');});
 dialog.addEventListener('click',e=>{if(e.target===dialog)closeDialog();});
 for(const figure of document.querySelectorAll('figure.am-diagram')){
  const svg=figure.querySelector('svg, img');if(!svg)continue;
  const actions=document.createElement('div');actions.className='diagram-actions';
  const button=document.createElement('button');button.type='button';button.textContent=isEn?'Enlarge':'放大查看';
  button.addEventListener('click',()=>{canvas.classList.remove('actual');document.getElementById('diagram-size').textContent=isEn?'Actual size':'原始尺寸';canvas.replaceChildren(svg.cloneNode(true));document.getElementById('diagram-title').textContent=svg.getAttribute('aria-label')||svg.getAttribute('alt')||(isEn?'Diagram':'图示');dialog.showModal();});
  actions.append(button);figure.prepend(actions);
 }

 // ── Unified Code Cards & Zero-Dependency Syntax Highlighting ──
 const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const wrap=(cls,s)=>`<span class="${cls}">${esc(s)}</span>`;

 const detectLang=(raw,explicitLang,title)=>{
  const exp=(explicitLang||'').trim().toLowerCase();
  if(['python','py'].includes(exp))return 'python';
  if(['json','jsonl'].includes(exp))return 'json';
  if(['bash','sh','shell','zsh'].includes(exp))return 'bash';
  if(['diagram','flow'].includes(exp))return 'diagram';
  const t=(title||'').toLowerCase();
  const s=raw.trim();
  if(/\.py\b/.test(t))return 'python';
  if(/\bjson(?:l)?\b/.test(t) && /^[\[{]/.test(s))return 'json';
  if(/──|├─|└─|─>|\n\s*[│↓]/.test(s))return 'diagram';
  if(/^[\[{]/.test(s) && /"[^"\\\n]*"\s*:/.test(s))return 'json';
  if(/^(?:\$\s+)?(?:uv|pytest|python3?|ruff|git|curl|cd|export|pip|npm|npx|docker)\b/m.test(s) && !/^\s*(?:def |class |import |from \S+ import )/m.test(s))return 'bash';
  if(/^\s*(?:def |async def |class |import |from \S+ import |@[A-Za-z_])/m.test(s) || /\b(?:True|False|None)\b/.test(s) || /^[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)?\s*(?:=\s*[A-Z]\w*)?\(/m.test(s))return 'python';
  if(exp==='text')return 'text';
  return 'text';
 };

 const highlightByRegex=(src,re,classify)=>{
  let out='',last=0,m;
  while((m=re.exec(src))!==null){
   if(m.index>last)out+=esc(src.slice(last,m.index));
   const cls=classify(m);
   out+=cls?wrap(cls,m[0]):esc(m[0]);
   last=re.lastIndex;
   if(!m[0].length)re.lastIndex++;
  }
  if(last<src.length)out+=esc(src.slice(last));
  return out;
 };

 const highlightPython=src=>highlightByRegex(
  src,
  /(#[^\n]*)|([fFbBrRuU]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(@[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)|\b(def|class|import|from|as|return|if|elif|else|for|in|while|try|except|finally|with|raise|match|case|async|await|pass|break|continue|and|or|not|is|lambda|yield|assert|del|global|nonlocal)\b|\b(True|False|None|\d+(?:\.\d+)?)\b|\b([a-z_]\w*)(?=\s*\()|\b([A-Z][a-z][A-Za-z0-9_]*)\b|\b([A-Z][A-Z0-9_]{2,})\b|\b([a-z_]\w*)(?=\s*=[^=])|([()[\]{}:,]|->)/g,
  m=>m[1]?'tok-comment':m[2]?'tok-string':m[3]?'tok-type':m[4]?'tok-keyword':m[5]?'tok-number':m[6]?'tok-fn':m[7]?'tok-type':m[8]?'tok-key':m[9]?'tok-key':'tok-op'
 );

 const highlightJson=src=>highlightByRegex(
  src,
  /(\/\/[^\n]*)|("(?:\\.|[^"\\])*")(?=\s*:)|("(?:\\.|[^"\\])*")|\b(true|false|null)\b|(-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|([{}[\]:,])/g,
  m=>m[1]?'tok-comment':m[2]?'tok-key':m[3]?'tok-string':m[4]?'tok-keyword':m[5]?'tok-number':'tok-op'
 );

 const highlightBash=src=>src.split('\n').map(line=>{
  if(/^\s*#/.test(line))return wrap('tok-comment',line);
  return highlightByRegex(
   line,
   /(#.*$)|("(?:\\.|[^"\\])*"|'[^']*')|(^\s*(?:\$\s+)?(?:uv|pytest|python3?|ruff|git|curl|cd|export|pip|npm|npx|docker|sh|bash)\b)|\b(run|sync|check|pytest|python3?|ruff|install|test)\b|((?:^|\s)--?[A-Za-z0-9][A-Za-z0-9_-]*)|(\$[A-Za-z_]\w*|\$\{[^}]+\})/g,
   m=>m[1]?'tok-comment':m[2]?'tok-string':m[3]?'tok-fn':m[4]?'tok-keyword':m[5]?'tok-flag':'tok-number'
  );
 }).join('\n');

 const highlightText=(src,isDiagram)=>highlightByRegex(
  src,
  /(──+>|──+|─>|├─+|└─+|│|↓|→|➔)|(\([^)\n]{1,42}\))|(\[[^\]\n]+\]|(?:阶段|Stage)\s+\d+:|\b[A-Z]\.|[A-Za-z0-9_.-]+\/)|([A-Za-z0-9_.-]+\.(?:json|jsonl|ya?ml|toml|py|md)\b|\b[a-z_]\w*(?=\s*=))|("(?:\\.|[^"\\\n])*")|(^\s*-\s)|([{}])/gm,
  m=>m[1]?'tok-arrow':(m[2]&&isDiagram)?'tok-flag':m[3]?'tok-heading':m[4]?'tok-key':m[5]?'tok-string':m[6]?'tok-arrow':m[7]?'tok-op':''
 );

 const langLabels={python:'Python',json:'JSON',bash:'Bash',diagram:isEn?'Flow':'流程',text:'Text'};

 for(const code of document.querySelectorAll('pre code')){
  const pre=code.closest('pre');
  if(!pre||pre.dataset.codeEnhanced)continue;
  pre.dataset.codeEnhanced='1';

  const rawText=code.textContent;
  const parent=pre.parentElement;
  const isWrapped=parent && (parent.matches('div.am-code, figure.am-codeblock'));
  let card=isWrapped?parent:null;
  let titleText='';

  if(card){
   card.classList.add('code-card');
   const oldHead=card.querySelector(':scope > .am-code-head');
   if(oldHead){
    const clone=oldHead.cloneNode(true);
    for(const el of clone.querySelectorAll('button, .am-code-lang'))el.remove();
    titleText=clone.textContent.trim();
    oldHead.remove();
   }
  }else{
   card=document.createElement('div');
   card.className='code-card';
   pre.before(card);
   card.append(pre);
  }

  const lang=detectLang(rawText,code.dataset.lang,titleText);
  if(lang==='python')code.innerHTML=highlightPython(rawText);
  else if(lang==='json')code.innerHTML=highlightJson(rawText);
  else if(lang==='bash')code.innerHTML=highlightBash(rawText);
  else code.innerHTML=highlightText(rawText,lang==='diagram');

  const head=document.createElement('div');
  head.className='code-card-head';
  const dots=document.createElement('span');
  dots.className='code-dots';dots.setAttribute('aria-hidden','true');
  dots.innerHTML='<i></i><i></i><i></i>';
  head.append(dots);

  if(titleText){
   const titleEl=document.createElement('span');
   titleEl.className='code-card-title';
   titleEl.textContent=titleText;
   head.append(titleEl);
  }

  const badge=document.createElement('span');
  badge.className='code-card-lang';
  badge.textContent=langLabels[lang]||lang;
  head.append(badge);

  const button=document.createElement('button');
  button.className='code-copy';button.type='button';
  button.textContent=isEn?'Copy':'复制';
  button.addEventListener('click',async()=>{
   try{
    await navigator.clipboard.writeText(rawText);
    button.textContent=isEn?'Copied':'已复制';
    button.classList.add('is-copied');
    setTimeout(()=>{button.textContent=isEn?'Copy':'复制';button.classList.remove('is-copied');},1400);
   }catch{
    const range=document.createRange();range.selectNodeContents(code);
    const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
    button.textContent=isEn?'Selected':'已选中';
   }
  });
  head.append(button);
  card.prepend(head);
 }

 // ── Floating Right-Side Hover Page TOC (Minimap + Drawer) ──
 const mainRoot=document.querySelector('main.content .reading')||document.querySelector('main.content');
 if(mainRoot){
  const hasArticle=Boolean(mainRoot.querySelector('article.chapter'));
  const rawHeads=[...mainRoot.querySelectorAll(hasArticle?'h3, h4':'section > h2, section > h3')]
   .filter(h=>!h.closest('.chapter-header, .chapter-card, footer, dialog, .nav-legacy-details'));
  const topTag=rawHeads.some(h=>h.tagName==='H2')?'H2':'H3';
  const usedIds=new Set([...document.querySelectorAll('[id]')].map(el=>el.id));
  let seq=0;
  const items=[];
  for(const h of rawHeads){
   const label=h.textContent.replace(/\s+/g,' ').trim();
   if(!label)continue;
   const sec=h.closest('section[id]');
   let target=h;
   let id=h.id;
   if(!id && sec && sec.querySelector('h2, h3, h4')===h){
    id=sec.id;target=sec;
   }
   if(!id){
    do{id=`page-toc-${++seq}`;}while(usedIds.has(id));
    h.id=id;usedIds.add(id);
   }
   items.push({id,label,level:h.tagName===topTag?1:2,el:target,heading:h});
  }

  if(items.length>=2){
   const aside=document.createElement('aside');
   aside.className='page-toc';
   aside.setAttribute('aria-label',isEn?'On this page':'本篇目录');
   const railOnlyTop=items.length>30 && items.some(it=>it.level===1);
   const railItems=railOnlyTop?items.filter(it=>it.level===1):items;
   if(railItems.length>20)aside.classList.add('is-dense');

   const rail=document.createElement('div');
   rail.className='page-toc-rail';
   rail.setAttribute('aria-hidden','true');
   const tickById=new Map();
   for(const it of railItems){
    const tick=document.createElement('span');
    tick.className='page-toc-tick';
    tick.dataset.level=String(it.level);
    rail.append(tick);
    tickById.set(it.id,tick);
   }

   const panel=document.createElement('div');
   panel.className='page-toc-panel';
   const head=document.createElement('div');
   head.className='page-toc-head';
   head.innerHTML=`<span>${isEn?'On This Page':'本篇目录'}</span><span class="page-toc-count">${items.length}</span>`;
   const actions=document.createElement('div');
   actions.className='page-toc-actions';

   const topBtn=document.createElement('button');
   topBtn.type='button';topBtn.className='page-toc-btn';
   topBtn.textContent='↑';
   topBtn.title=isEn?'Back to top':'回到顶部';
   topBtn.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));

   const pinBtn=document.createElement('button');
   pinBtn.type='button';pinBtn.className='page-toc-btn page-toc-pin';
   pinBtn.textContent=isEn?'Pin':'固定';
   pinBtn.setAttribute('aria-pressed','false');
   pinBtn.addEventListener('click',()=>{
    const pinned=aside.classList.toggle('is-pinned');
    pinBtn.setAttribute('aria-pressed',String(pinned));
    pinBtn.textContent=pinned?(isEn?'Pinned':'已固定'):(isEn?'Pin':'固定');
   });

   actions.append(topBtn,pinBtn);
   head.append(actions);

   const list=document.createElement('nav');
   list.className='page-toc-list';
   list.setAttribute('aria-label',isEn?'Section index':'本篇章节索引');

   const linkById=new Map();
   let lastTopId=items[0].id;
   const parentTopById=new Map();
   for(const it of items){
    if(it.level===1)lastTopId=it.id;
    parentTopById.set(it.id,lastTopId);
    const a=document.createElement('a');
    a.className='page-toc-link';
    a.href=`#${it.id}`;
    a.dataset.level=String(it.level);
    a.textContent=it.label;
    a.addEventListener('click',e=>{
     let cur=it.el.parentElement;
     while(cur){if(cur.tagName==='DETAILS')cur.open=true;cur=cur.parentElement;}
     e.preventDefault();
     it.el.scrollIntoView({behavior:'smooth',block:'start'});
     history.replaceState(null,'',`#${it.id}`);
     setActive(it.id,false);
    });
    list.append(a);
    linkById.set(it.id,a);
   }

   panel.append(head,list);
   aside.append(rail,panel);
   document.body.append(aside);

   let currentId='';
   const setActive=(id,scrollList)=>{
    if(!id||id===currentId)return;
    currentId=id;
    for(const a of linkById.values())a.classList.remove('is-active');
    for(const t of tickById.values())t.classList.remove('is-active');
    const activeLink=linkById.get(id);
    if(activeLink){
     activeLink.classList.add('is-active');
     if(scrollList && (aside.classList.contains('is-pinned')||aside.matches(':hover'))){
      activeLink.scrollIntoView({block:'nearest'});
     }
    }
    const tick=tickById.get(id)||tickById.get(parentTopById.get(id));
    if(tick)tick.classList.add('is-active');
   };

   let ticking=false;
   const updateActive=()=>{
    ticking=false;
    const visible=items.filter(it=>{const r=it.el.getBoundingClientRect();return r.height>0||r.width>0;});
    if(!visible.length)return;
    const atBottom=window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-24;
    if(atBottom){setActive(visible[visible.length-1].id,true);return;}
    let active=visible[0].id;
    for(const it of visible){
     if(it.el.getBoundingClientRect().top<=120)active=it.id;
     else break;
    }
    setActive(active,true);
   };
   const onScroll=()=>{if(!ticking){ticking=true;requestAnimationFrame(updateActive);}};
   window.addEventListener('scroll',onScroll,{passive:true});
   window.addEventListener('resize',onScroll,{passive:true});
   aside.addEventListener('mouseenter',()=>{
    const activeLink=linkById.get(currentId);
    if(activeLink)activeLink.scrollIntoView({block:'nearest'});
   });
   updateActive();
  }
 }
})();
