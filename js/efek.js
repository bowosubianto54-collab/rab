(function(){
const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;if(rm)return;
const c=document.getElementById('fxc'),x=c.getContext('2d');let W,H,pts=[];
function rs(){W=c.width=innerWidth;H=c.height=innerHeight;const n=Math.min(32,Math.floor(W*H/22000));pts=Array.from({length:n},()=>({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.35,vy:(Math.random()-.5)*.35,r:Math.random()*1.6+.6,h:Math.random()<.5?'0,240,255':'255,43,214'}))}
rs();addEventListener('resize',rs);
function f(){if(document.hidden){requestAnimationFrame(f);return}x.clearRect(0,0,W,H);
for(let i=0;i<pts.length;i++){const p=pts[i];p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1;
x.fillStyle='rgba('+p.h+',.8)';x.beginPath();x.arc(p.x,p.y,p.r,0,6.283);x.fill();
for(let j=i+1;j<pts.length;j++){const q=pts[j],d=Math.hypot(p.x-q.x,p.y-q.y);if(d<130){x.strokeStyle='rgba('+p.h+','+(.18*(1-d/130))+')';x.lineWidth=1;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(q.x,q.y);x.stroke()}}}
requestAnimationFrame(f)}
f();
const g=document.getElementById('cglow');
addEventListener('pointermove',e=>{g.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)'},{passive:true});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.08});
document.querySelectorAll('.wrap > *, .top > *').forEach((el,i)=>{el.classList.add('reveal');el.style.transitionDelay=Math.min(i*60,360)+'ms';io.observe(el)});
})();
