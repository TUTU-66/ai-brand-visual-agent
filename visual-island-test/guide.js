(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reduced) {
    const observer = new IntersectionObserver(items => items.forEach(item => {
      if (item.isIntersecting) { item.target.classList.add('seen'); observer.unobserve(item.target); }
    }), {threshold: .12});
    document.querySelectorAll('.reveal').forEach(el => {el.classList.add('waiting'); observer.observe(el);});
  }
  document.querySelectorAll('[data-enter]').forEach(a => a.addEventListener('click', () => {try {sessionStorage.setItem('island-entered','yes');} catch {}}));
  const dialog = document.querySelector('#videoDialog'), video = dialog.querySelector('video');
  document.querySelector('#openVideo').addEventListener('click', () => {dialog.showModal(); video.play().catch(() => {});});
  document.querySelector('#closeVideo').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {if(e.target === dialog && (e.clientX < dialog.getBoundingClientRect().left || e.clientX > dialog.getBoundingClientRect().right || e.clientY < dialog.getBoundingClientRect().top || e.clientY > dialog.getBoundingClientRect().bottom)) dialog.close();});
  dialog.addEventListener('close', () => {video.pause(); document.querySelector('#openVideo').focus({preventScroll:true});});
})();

// Per-line SVG ink: measure live Chinese wrapping; replay only on first arrival.
(() => {
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const ns='http://www.w3.org/2000/svg';
 document.querySelectorAll('.mark').forEach(host=>{
  const text=document.createElement('span');text.textContent=host.textContent;host.replaceChildren(text);
  const layer=document.createElement('span');layer.className='ink-layer';layer.setAttribute('aria-hidden','true');host.append(layer);
  let played=false,animations=[];
  const draw=()=>{
   animations.forEach(a=>a.cancel());animations=[];layer.replaceChildren();
   const range=document.createRange();range.selectNodeContents(text);
   const origin=layer.getBoundingClientRect(),rects=[...range.getClientRects()].filter(r=>r.width>0);
   rects.forEach((r,i)=>{
    const wash=host.classList.contains('highlight'),circle=host.classList.contains('circle');
    const w=r.width+8,h=wash?r.height*.7:circle?r.height+12:13;
    const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.style.cssText=`left:${r.left-origin.left-4}px;top:${r.top-origin.top+(wash?r.height*.25:circle?-6:r.height-2)}px;width:${w}px;height:${h}px`;
    const path=document.createElementNS(ns,'path');path.setAttribute('class',wash?'ink-wash':'ink-line');
    let d;
    if(wash)d=`M3 4 L${w-5} 0 L${w} ${h*.4} L${w-3} ${h-2} L7 ${h} L0 ${h*.6} Z`;
    else if(circle)d=`M${w*.88} 3 C${w*.52} -2,-4 1,1 ${h*.55} C3 ${h+6},${w+3} ${h+2},${w-1} ${h*.42} C${w-3} 0,${w*.3} -1,${w*.13} 7`;
    else d=`M3 4 C${w*.22} 1,${w*.65} 4,${w-3} 3 C${w+2} 4,${w-4} 6,${w*.83} 6 C${w*.65} 7,${w*.4} 7,${w*.28} 9 C${w*.4} 8,${w*.58} 9,${w*.7} 11`;
    path.setAttribute('d',d);svg.append(path);layer.append(svg);
    if(!played&&!motion.matches){
     let a;if(wash)a=svg.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:520,delay:i*350,fill:'both',easing:'ease-out'});
     else{const len=path.getTotalLength();path.style.strokeDasharray=`${len} ${len}`;a=path.animate([{strokeDashoffset:len},{strokeDashoffset:0}],{duration:800,delay:i*260,fill:'both',easing:'linear'});}
     a.pause();animations.push(a);
    }
   });
  };
  draw();
  const observer=new IntersectionObserver(items=>{if(items.some(x=>x.isIntersecting)){played=true;animations.forEach(a=>a.play());observer.disconnect();}},{rootMargin:'0px 0px -12% 0px'});observer.observe(host);
  let frame;const resize=new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)});resize.observe(host.parentElement);
  document.fonts.ready.then(draw);motion.addEventListener('change',()=>{if(motion.matches){played=true;animations.forEach(a=>a.finish())}});
 });
})();
