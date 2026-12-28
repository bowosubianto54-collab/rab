(function(){
const sel=document.getElementById('loc');if(!sel)return;
const w=document.createElement('span');w.className='cs';sel.parentNode.insertBefore(w,sel);w.appendChild(sel);sel.tabIndex=-1;
const b=document.createElement('button');b.type='button';b.className='cs-btn';b.setAttribute('aria-haspopup','listbox');b.setAttribute('aria-expanded','false');
b.innerHTML='<span class="cs-t"></span><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8l5 5 5-5"/></svg>';
w.insertBefore(b,sel);
const ul=document.createElement('ul');ul.className='cs-list';ul.setAttribute('role','listbox');document.body.appendChild(ul);
let idx=-1;
function lab(){const o=sel.options[sel.selectedIndex];b.firstChild.textContent=o?o.textContent:''}
function build(){ul.innerHTML='';[...sel.options].forEach((o,i)=>{const li=document.createElement('li');li.setAttribute('role','option');li.textContent=o.textContent;li.setAttribute('aria-selected',String(i===sel.selectedIndex));li.addEventListener('pointerdown',e=>{e.preventDefault();pick(i)});li.addEventListener('mouseenter',()=>mark(i));ul.appendChild(li)});lab()}
function mark(i){idx=i;[...ul.children].forEach((l,k)=>l.classList.toggle('act',k===i))}
function pos(){const r=b.getBoundingClientRect();ul.style.minWidth=r.width+'px';ul.style.left=r.left+'px';const below=innerHeight-r.bottom;ul.style.top=(below<ul.offsetHeight+16&&r.top>below?Math.max(8,r.top-ul.offsetHeight-6):r.bottom+6)+'px'}
function open(){build();pos();w.classList.add('open');b.setAttribute('aria-expanded','true');ul.classList.add('show');mark(sel.selectedIndex);pos()}
function close(){w.classList.remove('open');b.setAttribute('aria-expanded','false');ul.classList.remove('show')}
function pick(i){if(i<0)return;sel.selectedIndex=i;sel.dispatchEvent(new Event('change',{bubbles:true}));lab();close();b.focus()}
b.addEventListener('click',()=>ul.classList.contains('show')?close():open());
b.addEventListener('keydown',e=>{const s=ul.classList.contains('show');
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!s)open();else mark(Math.min(sel.options.length-1,Math.max(0,idx+(e.key==='ArrowDown'?1:-1))))}
 else if((e.key==='Enter'||e.key===' ')&&s){e.preventDefault();pick(idx)}
 else if(e.key==='Escape'&&s){e.preventDefault();close()}});
document.addEventListener('pointerdown',e=>{if(!w.contains(e.target)&&!ul.contains(e.target))close()},true);
addEventListener('resize',close);addEventListener('scroll',e=>{if(!ul.contains(e.target))close()},true);
new MutationObserver(build).observe(sel,{childList:true});
sel.addEventListener('change',lab);setInterval(lab,600);build();
})();
