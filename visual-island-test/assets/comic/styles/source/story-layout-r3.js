/* Native, non-destructive layout. Coordinates describe reviewed original frame
   boundaries, never percentages of a rendered export. No raster assets edited. */
(()=>{
 const id=new URLSearchParams(location.search).get('style')||'p01';
 const s=window.StyleSampleData[id]||window.StyleSampleData.p01;
 // Rows: original y0/y1 on 1024x1536 source, associated copy indices.
 // Nonrectangular multi-panel compositions stay together as an indivisible unit.
 const plans={
  p01:[[[0,374,[0]],[374,732,[1]],[732,1077,[]],[1077,1536,[2]]],[[0,374,[0]],[374,628,[]],[628,888,[1]],[888,1204,[2]],[1204,1536,[3]]]],
  p02:[[[0,308,[0]],[308,663,[1]],[663,928,[2]],[928,1147,[3]],[1147,1536,[]]],[[0,236,[0]],[236,534,[1]],[534,862,[2]],[862,1080,[]],[1080,1536,[3]]]],
  p04:[[[0,260,[0]],[260,551,[1]],[551,789,[2]],[789,1054,[3]],[1054,1205,[4]],[1205,1536,[5]]],[[0,319,[0]],[319,677,[1]],[677,961,[2]],[961,1128,[3]],[1128,1536,[4]]]],
  p05:[[[0,676,[0,1]],[676,1536,[2,3]]],[[0,455,[0],'0,0 1024,0 1024,455 0,393'],[393,1010,[1],'0,393 1024,455 1024,1010 0,925'],[925,1536,[2,3],'0,925 1024,1010 1024,1536 0,1536']]],
  p06:[[[0,376,[0]],[376,993,[1,2]],[993,1536,[3]]],[[0,480,[0,1]],[480,974,[2]],[974,1536,[3]]]]
 };
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const card=(c,i)=>`<div class="flow-copy ${c.d?'speech':'narrative'}" data-copy-id="${id}-${i}"><strong>${esc(c.k)}</strong><p>${esc(c.t)}</p></div>`;
 const row=(p,r,j)=>{
   const [a,b,indices,polygon]=r,cs=indices.map(i=>s.cards[p][i]);
   const many=cs.length>1;
   const text=cs.map((c,i)=>card(c,`${p}-${indices[i]}`)).join('');
   // SVG viewport reveals complete original rows, uniformly scaled. Image ratio is invariant.
   const clipId=`clip-${id}-${p}-${j}`;
   const art=`<svg class="frame-art" role="img" aria-label="${esc(s.title)} 第${p+1}页第${j+1}段原画" viewBox="0 ${a} 1024 ${b-a}" width="750" height="${(b-a)*750/1024}" preserveAspectRatio="xMidYMid meet">${polygon?`<defs><clipPath id="${clipId}"><polygon points="${polygon}"/></clipPath></defs>`:''}<image href="${s.pages[p]}" width="1024" height="1536" ${polygon?`clip-path="url(#${clipId})"`:''}/></svg>`;
   // Busy / slanted collages cannot be cut safely: keep full scene, append reading notes.
   return `<section class="story-unit ${many?'compound':''}" data-unit="${id}-${p}-${j}" data-source-y="${a}:${b}" data-page="${p}" data-no-cut="true">${art}${cs.length?`<div class="copy-zone ${many?'multi':''}" data-reserved-zone>${text}</div>`:''}</section>`;
 };
 const pages=plans[id]||plans.p01;
 document.querySelector('#mount').innerHTML=`<article class="sample ${id} reflow-r3" id="sample"><header class="cover"><h1>${esc(s.title)}</h1><p class="deck">${esc(s.deck)}</p></header>${pages.map((rows,p)=>`${p?`<div class="bridge"><p>${esc(s.bridge)}</p></div>`:''}${rows.map((r,j)=>row(p,r,j)).join('')}`).join('')}<footer class="closing"><h2>${esc(s.closing[0])}</h2><p>${esc(s.closing[1])}</p></footer></article>`;
 window.ComicSampleLayout={version:'composition-first-r3',styleId:id,plans:pages};
 // Point only to an on-screen speaker. A voice over a hand/detail has no false tail.
 const mouthX={p02:{'0-0':.40,'0-1':.44,'0-2':.70,'1-1':.64,'1-2':.43}};
 document.querySelectorAll('.story-unit').forEach(unit=>{
  const key=unit.dataset.unit.slice(4),target=mouthX[id]?.[key];
  unit.querySelectorAll('.speech').forEach(b=>{
   if(target==null||unit.querySelector('.copy-zone').classList.contains('multi')){b.classList.add('voice-over');return}
   const w=b.getBoundingClientRect().width,left=Math.max(28,Math.min(722-w,target*750-w/2));
   b.parentElement.style.justifyContent='flex-start';b.style.marginLeft=(left-28)+'px';
   b.style.setProperty('--tail-x',`${Math.max(20,Math.min(w-36,target*750-left-8))}px`);
  });
 });
})();
