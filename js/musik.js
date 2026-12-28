(function(){
'use strict';
const VID='cbzJZXm4ex0',L=2*Math.PI*44*270/360;
let P=null,ready=false,armed=false,vol=.7,want=true,tipT=0,drag=false;
try{const v=parseFloat(localStorage.getItem('rab-vol'));if(v>=0&&v<=1)vol=v;if(localStorage.getItem('rab-music')==='off')want=false}catch(e){}
const pt=a=>{const r=a*Math.PI/180;return[(50+44*Math.cos(r)).toFixed(2),(50+44*Math.sin(r)).toFixed(2)]};
const s=pt(135),e=pt(45),dpath='M'+s[0]+' '+s[1]+'A44 44 0 1 1 '+e[0]+' '+e[1];
const mx=document.createElement('div');mx.id='mx';mx.className='mx';mx.setAttribute('role','group');mx.setAttribute('aria-label','Pemutar musik');
let bars='';for(let i=0;i<9;i++)bars+='<i style="--h:'+(.35+Math.random()*.65).toFixed(2)+';--d:'+(.45+Math.random()*.7).toFixed(2)+'s;animation-delay:-'+(Math.random()*.8).toFixed(2)+'s"></i>';
mx.innerHTML='<div class="mx-eq" aria-hidden="true">'+bars+'</div><div class="orb"></div>'+
'<button type="button" class="disc" aria-label="Musik" aria-pressed="true"><span class="lbl"></span></button><span class="glyph"></span><span class="arm"></span>'+
'<svg class="ring rng" viewBox="0 0 100 100" role="slider" tabindex="0" aria-label="Volume" aria-valuemin="0" aria-valuemax="100"><defs><linearGradient id="mxg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#00f0ff"/><stop offset=".55" stop-color="#7a5cff"/><stop offset="1" stop-color="#ff2bd6"/></linearGradient></defs><path class="trk" d="'+dpath+'"/><path class="prg" d="'+dpath+'"/><path class="hit" d="'+dpath+'"/><circle class="knob" r="3.4"/></svg>'+
'<div class="mx-notes" aria-hidden="true"></div><div class="mx-tip" role="status" aria-live="polite"></div>';
(document.getElementById('app')||document.body).appendChild(mx);
const q=c=>mx.querySelector(c),disc=q('.disc'),prg=q('.prg'),knob=q('.knob'),rng=q('.rng'),tip=q('.mx-tip'),notes=q('.mx-notes');
function say(t){tip.textContent=t;tip.classList.add('show');clearTimeout(tipT);tipT=setTimeout(()=>tip.classList.remove('show'),1300)}
function render(){
  mx.classList.toggle('on',want);disc.setAttribute('aria-pressed',String(want));disc.setAttribute('aria-label',want?'Matikan musik':'Nyalakan musik');
  mx.style.setProperty('--amp',Math.max(.12,vol).toFixed(2));
  prg.style.strokeDasharray=(L*vol).toFixed(1)+' '+L.toFixed(1);
  const k=pt(135+270*vol);knob.setAttribute('cx',k[0]);knob.setAttribute('cy',k[1]);
  rng.setAttribute('aria-valuenow',String(Math.round(vol*100)))}
function setVol(v,quiet){vol=Math.min(1,Math.max(0,v));if(P&&ready){try{P.setVolume(Math.round(vol*100))}catch(x){}}
  render();try{localStorage.setItem('rab-vol',String(vol))}catch(x){}if(!quiet)say('Volume '+Math.round(vol*100)+'%')}
function playNow(){if(P&&ready){try{P.unMute();P.setVolume(Math.round(vol*100));P.playVideo()}catch(x){}}}
function toggle(){
  const playing=ready&&P.getPlayerState&&P.getPlayerState()===1&&!P.isMuted();
  if(want&&!playing&&ready){playNow();say('Memutar…');return}
  want=!want;try{localStorage.setItem('rab-music',want?'on':'off')}catch(x){}
  if(ready){try{want?playNow():P.pauseVideo()}catch(x){}}
  render();say(want?'Musik ON':'Musik OFF')}
disc.addEventListener('click',ev=>{toggle();if(ev.detail)disc.blur()});
function fromPointer(ev){const r=rng.getBoundingClientRect(),dx=ev.clientX-(r.left+r.width/2),dy=ev.clientY-(r.top+r.height/2);
  let a=Math.atan2(dy,dx)*180/Math.PI;a=(a+360)%360;let rel=(a-135+360)%360;if(rel>270)rel=rel>315?0:270;setVol(rel/270)}
const hit=q('.hit');
hit.addEventListener('pointerdown',ev=>{drag=true;mx.classList.add('drag');hit.setPointerCapture(ev.pointerId);fromPointer(ev);ev.preventDefault()});
hit.addEventListener('pointermove',ev=>{if(drag)fromPointer(ev)});
const end=()=>{drag=false;mx.classList.remove('drag')};hit.addEventListener('pointerup',end);hit.addEventListener('pointercancel',end);
rng.addEventListener('keydown',ev=>{const m={ArrowUp:.05,ArrowRight:.05,ArrowDown:-.05,ArrowLeft:-.05};
  if(ev.key in m){ev.preventDefault();setVol(vol+m[ev.key])}else if(ev.key==='Home'){ev.preventDefault();setVol(0)}else if(ev.key==='End'){ev.preventDefault();setVol(1)}});
const appEl=document.getElementById('app');
mx.addEventListener('wheel',ev=>{if(appEl)appEl.scrollBy(ev.deltaX,ev.deltaY)},{passive:true});
try{localStorage.removeItem('rab-mx-pos')}catch(e){}
const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
if(!rm)setInterval(()=>{if(!want||document.hidden||vol<.02)return;const n=document.createElement('i');n.className='mx-n';n.textContent=Math.random()<.5?'♪':'♫';
  n.style.setProperty('--dx',(Math.random()*70-35).toFixed(0)+'px');n.style.setProperty('--rt',(Math.random()*50-25).toFixed(0)+'deg');
  n.style.marginLeft=(Math.random()*30-15).toFixed(0)+'px';notes.appendChild(n);n.addEventListener('animationend',()=>n.remove())},Math.round(1100-vol*600));
render();
function load(){return new Promise((res,rej)=>{if(window.YT&&YT.Player)return res();window.onYouTubeIframeAPIReady=res;const sc=document.createElement('script');sc.src='https://www.youtube.com/iframe_api';sc.onerror=rej;document.head.appendChild(sc)})}
const EV=['pointerdown','keydown','touchstart'];
function go(ev){if(ev&&ev.target&&ev.target.closest&&ev.target.closest('#mx'))return;if(want)playNow();off()}
function off(){EV.forEach(t=>document.removeEventListener(t,go,true))}
function arm(){if(armed)return;armed=true;EV.forEach(t=>document.addEventListener(t,go,true))}
load().then(()=>{
  P=new YT.Player('ytp',{width:200,height:200,videoId:VID,playerVars:{autoplay:want?1:0,controls:0,playsinline:1,rel:0,loop:1,playlist:VID},events:{
    onReady:ev=>{ready=true;ev.target.setVolume(Math.round(vol*100));if(want){ev.target.unMute();ev.target.playVideo();setTimeout(()=>{const st=ev.target.getPlayerState();if(st!==1&&st!==3)arm()},1200)}},
    onStateChange:ev=>{if(ev.data===1&&P.isMuted()&&want)arm()}}});
  if(want)arm();
}).catch(()=>{});
})();
