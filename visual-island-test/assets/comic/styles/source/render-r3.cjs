const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../../../..'),ev=path.join(root,'evidence/comic-strip-012/layout-r3-20261015');
const {group}=require(path.join(root,'assets/comic/semantic-segments.js'));
async function main(){
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:900,height:1200},deviceScaleFactor:1});
 const output=[];
 try{for(const id of ['p01','p02','p04','p05','p06']){
  await page.goto('file:///'+path.join(__dirname,'style-samples.html').replace(/\\/g,'/')+'?style='+id,{waitUntil:'networkidle'});
  await page.evaluate(()=>document.fonts.ready);
  const geom=await page.evaluate(()=>{
   const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y+scrollY,w:r.width,h:r.height,right:r.right,bottom:r.bottom+scrollY}};
   const units=[...document.querySelectorAll('.story-unit')].map(e=>({id:e.dataset.unit,...rect(e),art:rect(e.querySelector('.frame-art')),copies:[...e.querySelectorAll('.flow-copy')].map(c=>({id:c.dataset.copyId,...rect(c),overflow:c.scrollWidth>c.clientWidth+1,font:getComputedStyle(c.querySelector('p')).fontSize}))}));
   return{units,full:rect(document.querySelector('#sample')),texts:[...document.querySelectorAll('.flow-copy p')].map(e=>e.textContent)};
  });
  await page.setViewportSize({width:900,height:Math.ceil(geom.full.h)+20});
  await page.evaluate(()=>scrollTo(0,0));
  for(const u of geom.units)for(const c of u.copies){
   if(c.y<u.art.bottom-1||c.bottom>u.bottom+1||c.x<0||c.right>750||c.overflow)throw Error(`${id} ${c.id} layout collision`);
  }
  const cuts=[0,...geom.units.slice(1).map(u=>Math.floor(u.y)) ,Math.ceil(geom.full.h)];
  const groups=group(geom.units.map((u,i)=>({height:cuts[i+1]-cuts[i]})));
  const dir=path.join(root,'assets/comic/styles',id),segdir=path.join(dir,'segments-r3');fs.mkdirSync(segdir,{recursive:true});
  await page.locator('#sample').screenshot({path:path.join(dir,'sample-750.png')});
  const segments=[];
  for(const [i,g] of groups.entries()){
   const y=cuts[g.start],bottom=cuts[g.end];
   const file=path.join(segdir,`segment-${String(i+1).padStart(2,'0')}.png`);
   await page.screenshot({path:file,clip:{x:0,y,width:750,height:bottom-y}});
   segments.push({path:path.relative(root,file).replace(/\\/g,'/'),from:y,to:bottom,units:geom.units.slice(g.start,g.end).map(x=>x.id)});
  }
  await page.locator('#sample').evaluate(e=>e.style.zoom='0.52');
  await page.locator('#sample').screenshot({path:path.join(dir,'sample-390.png')});
  await page.locator('#sample').evaluate(e=>e.style.zoom='');
  fs.mkdirSync(path.join(ev,'screenshots'),{recursive:true});
  // Page two isolates the marked examples for human review.
  const region=await page.locator('[data-page="1"]').first().boundingBox();
  await page.screenshot({path:path.join(ev,'screenshots',`${id}-detail.png`),clip:{x:0,y:region.y,width:750,height:Math.min(1600,geom.full.h-region.y)}});
  output.push({id,masterWidth:750,height:geom.full.h,segments,geometry:geom});
 }
 fs.writeFileSync(path.join(ev,'render-results.json'),JSON.stringify(output,null,2));
 fs.writeFileSync(path.join(root,'assets/comic/styles/segments-r3.json'),JSON.stringify(Object.fromEntries(output.map(s=>[s.id,s.segments.map(x=>x.path)])),null,2));
 console.log(JSON.stringify(output.map(({id,height,segments})=>({id,height,segments:segments.length})),null,2));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exit(1)});
