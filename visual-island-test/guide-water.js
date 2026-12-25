/* jQuery Ripples is unmodified upstream MIT code. Palette adapter for guide only. */
(()=>{const water=document.getElementById('guideWater'),button=document.getElementById('waterPause');const mq=matchMedia('(prefers-reduced-motion: reduce)');let paused=mq.matches,rip=null,last=0;
const c=document.createElement('canvas');c.width=1600;c.height=1000;const x=c.getContext('2d');
let g=x.createLinearGradient(0,0,1500,1100);g.addColorStop(0,'#bda6d4');g.addColorStop(.32,'#e0d3eb');g.addColorStop(.62,'#f0e8f5');g.addColorStop(1,'#bca6d4');x.fillStyle=g;x.fillRect(0,0,1600,1000);
for(const [px,py,r,col] of [[1100,80,650,'rgba(255,247,248,.75)'],[50,650,650,'rgba(126,89,174,.22)'],[700,1100,650,'rgba(245,224,231,.6)']]){g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,1600,1000)}
x.save();x.filter='blur(26px)';x.lineWidth=45;for(let i=0;i<5;i++){x.strokeStyle='rgba(255,250,255,.1)';x.beginPath();x.moveTo(-300+i*390,-80);x.bezierCurveTo(700+i*90,350,-100+i*500,600,900+i*230,1100);x.stroke()}x.restore();
const texture=c.toDataURL();water.style.backgroundImage='url('+texture+')';window.__waterState={ready:false,staticFallback:false};
try{$(water).ripples({imageUrl:texture,resolution:384,dropRadius:25,perturbance:.045,interactive:false});rip=$(water).data('ripples');window.__waterState.ready=true}catch(e){window.__waterState.staticFallback=true;window.__waterState.error=String(e);button.hidden=true}
function drop(px,py,r=25,strength=.03){if(rip)$(water).ripples('drop',px,py,r,strength)}
function sync(){if(rip)$(water).ripples(paused?'pause':'play');button.textContent=paused?'播放水纹':'暂停水纹';button.setAttribute('aria-pressed',String(paused))}sync();
button.addEventListener('click',()=>{paused=!paused;sync()});mq.addEventListener('change',()=>{paused=mq.matches;sync()});
document.addEventListener('pointermove',e=>{if(paused||document.querySelector('dialog[open]'))return;let t=performance.now();if(t-last>100){drop(e.clientX,e.clientY,18,.005);last=t}});
document.addEventListener('pointerdown',e=>{if(!paused&&!e.target.closest('a,button,dialog'))drop(e.clientX,e.clientY,28,.05)});
const timer=setInterval(()=>{if(!paused&&!document.hidden&&!document.querySelector('dialog[open]')){drop(innerWidth*.06,innerHeight*.55,30,.04);drop(innerWidth*.95,innerHeight*.27,27,.03)}},3200);
window.__guideReady=Promise.all([document.fonts.ready,new Promise(r=>setTimeout(r,400))]).then(()=>{if(!paused){drop(innerWidth*.08,innerHeight*.48,30,.055);drop(innerWidth*.94,innerHeight*.25,30,.04)}return true});
addEventListener('pagehide',()=>{clearInterval(timer);if(rip)$(water).ripples('destroy')});
})();
