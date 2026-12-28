(function(){
'use strict';
// urutan kolom harga di harga.json: Surabaya, Kab. Kediri, Kota Kediri, Kab. Malang, Kota Malang, Kab. Tuban
const LOCS=[
  {name:'Kab. Kediri',col:1},{name:'Kota Kediri',col:2},{name:'Kab. Malang',col:3},
  {name:'Kota Malang',col:4},{name:'Kab. Tuban',col:5},{name:'Surabaya',col:0}];
/* ---------- kategori: tiga kategori paten + tambahan per proyek ---------- */
const BASE={str:'RAB Struktur',ars:'RAB Arsitek',mep:'RAB MEP'};
const INFO=[['paket','Paket kegiatan'],['mou','Nomor MOU'],['spmks','Nomor SPMKS'],['kontrak','Nilai kontrak'],
  ['lokasi','Lokasi'],['mulai','Mulai pelaksanaan'],['kontraktor','Kontraktor pelaksana']];
const KEY='rab-harga-satuan-v1';
const $=id=>document.getElementById(id);
const fmt=n=>new Intl.NumberFormat('id-ID',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
const fmtN=n=>new Intl.NumberFormat('id-ID',{maximumFractionDigits:3}).format(n);
let ITEMS=null, SEARCH=null, nextId=1;
const S={loc:0,tab:'str',sample:true,info:{},kat:cleanKat(),rows:{str:[],ars:[],mep:[],cust:[]}};
function cleanKat(x){x=x&&typeof x==='object'?x:{};const ok=id=>/^k_[a-z0-9]{4,20}$/.test(id);
  const add=(Array.isArray(x.add)?x.add:[]).filter(c=>c&&ok(c.id)&&c.name).map(c=>({id:c.id,name:String(c.name)}));
  const ren={};for(const k of Object.keys(x.ren||{}))if((BASE[k]||ok(k))&&x.ren[k])ren[k]=String(x.ren[k]);
  return{add,ren,del:(Array.isArray(x.del)?x.del:[]).filter(ok)}}
function katKeys(){return Object.keys(BASE).concat(S.kat.add.map(c=>c.id))}
function allKeys(){return katKeys().concat('cust')}
function katName(k){const c=S.kat.add.find(c=>c.id===k);return S.kat.ren[k]||(c&&c.name)||BASE[k]||'Kategori terhapus'}
function katUsed(){return S.kat.add.length||Object.keys(S.kat.ren).length||S.kat.del.length}
function ensureRows(){for(const k of allKeys()){if(!S.rows[k])S.rows[k]=[];if(k!=='cust'&&!S.rows[k].length)S.rows[k].push(mkRow())}
  if(S.tab!=='rekap'&&!katKeys().includes(S.tab))S.tab='str'}
function sumAll(li){return katKeys().reduce((t,k)=>t+sheetTotal(k,li),0)}
function roman(n){let s='';for(const[v,r]of[[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=v){s+=r;n-=v}return s}

function alpha(n){let s='';while(n>0){n--;s=String.fromCharCode(65+n%26)+s;n=Math.floor(n/26)}return s}
function labelsFor(rows){let hn=0,c=0;return rows.map(r=>{if(r.head){hn++;c=0;return{head:true,label:alpha(hn)}}if(r.text.trim()){c++;return{head:false,label:c}}return{head:false,label:''}})}
let lastPos=0;function nextPos(){lastPos=Math.max(Date.now(),lastPos+1);return lastPos}
function newUid(){if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();return'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)})}
function mkRow(o){return Object.assign({id:nextId++,uid:newUid(),pos:nextPos(),text:'',ref:null,unit:'',vol:'',price:null},o||{})}
function parseNum(s){
  if(s===null||s===undefined)return null; s=String(s).trim(); if(!s)return null;
  s=s.replace(/[^\d.,-]/g,'');
  if(s.indexOf(',')>=0) s=s.replace(/\./g,'').replace(',','.');
  else if((s.match(/\./g)||[]).length>1) s=s.replace(/\./g,'');
  else if(/^-?[1-9]\d{0,2}\.\d{3}$/.test(s)) s=s.replace('.','');
  const n=parseFloat(s); return isFinite(n)?n:null;
}
function locCol(i){return LOCS[i==null?S.loc:i].col}
function priceOf(r,li){
  if(r.price!==null)return r.price;
  if(r.ref!==null&&ITEMS){const p=ITEMS[r.ref][3+locCol(li)];return p==null?null:p}
  return null;
}
function missingPrice(r){return r.price===null&&r.ref!==null&&ITEMS&&ITEMS[r.ref][3+locCol()]==null}
function lineTotal(r,li){const p=priceOf(r,li);if(p===null)return null;const v=parseNum(r.vol);return v===null?p:v*p}
function sheetTotal(k,li){let t=0;for(const r of S.rows[k]||[]){const j=lineTotal(r,li);if(j!==null)t+=j}return t}
function calc(sum){const ppn=sum*0.11,tot=sum+ppn;return{sum,ppn,tot,round:Math.floor(tot/100)*100}}

/* ---------- penyimpanan draf (per peramban) ---------- */
let saveT=null;
function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify({loc:S.loc,tab:S.tab,sample:S.sample,info:S.info,kat:S.kat,rows:S.rows,next:nextId}))}catch(e){}try{syncBadge()}catch(e){}},400)}
function load(){
  try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(!d||!d.rows)return false;
    S.loc=Math.min(Math.max(+d.loc||0,0),LOCS.length-1);S.kat=cleanKat(d.kat);S.tab=d.tab==='rekap'||katKeys().includes(d.tab)?d.tab:'str';
    S.sample=!!d.sample;S.info=d.info||{};LEG=Array.isArray(d.custom)&&d.custom.length?d.custom:null;S.rows={};for(const k of allKeys())S.rows[k]=d.rows[k]||[];nextId=+d.next||1000;
    for(const k of allKeys())S.rows[k]=S.rows[k].map(r=>Object.assign(mkRow(),r,{id:nextId++}));ensureRows();
    return true}catch(e){return false}
}

/* ---------- pencarian ---------- */
function buildIndex(){SEARCH=ITEMS.map(it=>(it[1]+' '+it[0]).toLowerCase())}
function search(q){
  const toks=q.toLowerCase().split(/\s+/).filter(Boolean);if(!toks.length)return{list:[],total:0,toks};
  const c=3+locCol(),out=[];let total=0;
  for(let i=0;i<ITEMS.length;i++){
    if(ITEMS[i][c]==null)continue;const s=SEARCH[i];let ok=true;
    for(const t of toks){if(s.indexOf(t)<0){ok=false;break}}
    if(ok){total++;if(out.length<100)out.push(i)}
  }
  return{list:out,total,toks};
}
const sug=$('sug');let sugState=null;
function hideSug(){sug.style.display='none';sugState=null}
function highlight(el,text,toks){
  const re=new RegExp('('+toks.map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','ig');
  text.split(re).forEach((p,i)=>{if(i%2){const m=document.createElement('mark');m.textContent=p;el.appendChild(m)}else el.appendChild(document.createTextNode(p))});
}
function showSug(input,row){
  if(!ITEMS){return}
  const q=input.value;if(!q.trim()){hideSug();return}
  const res=search(q);
  sug.textContent='';
  const hd=document.createElement('div');hd.className='hd';
  hd.textContent=res.total?(res.total+' hasil di '+LOCS[S.loc].name+(res.total>100?' (100 pertama, tambah kata kunci)':'')):'Tidak ada yang cocok di '+LOCS[S.loc].name+'. Uraian ini akan dipakai apa adanya.';
  sug.appendChild(hd);
  res.list.forEach((idx,n)=>{
    const it=ITEMS[idx],d=document.createElement('div');d.className='it';d.setAttribute('role','option');d.dataset.idx=idx;
    d.setAttribute('aria-selected',n===0?'true':'false');
    const nm=document.createElement('span');nm.className='nm';highlight(nm,it[1],res.toks);
    const mt=document.createElement('span');mt.className='mt';mt.textContent=it[0]+'  ·  '+it[2]+'  ·  Rp '+fmt(it[3+locCol()]);
    d.append(nm,mt);
    d.addEventListener('mousedown',e=>{e.preventDefault();pick(row,idx)});
    sug.appendChild(d);
  });
  const rc=input.getBoundingClientRect();
  const w=Math.min(620,window.innerWidth-24);
  sug.style.width=w+'px';
  sug.style.left=Math.max(12,Math.min(rc.left,window.innerWidth-w-12))+'px';
  const below=window.innerHeight-rc.bottom;
  if(below<220&&rc.top>below){sug.style.top='auto';sug.style.bottom=(window.innerHeight-rc.top+2)+'px';sug.style.maxHeight=Math.min(340,rc.top-12)+'px'}
  else{sug.style.bottom='auto';sug.style.top=(rc.bottom+2)+'px';sug.style.maxHeight=Math.min(340,below-12)+'px'}
  sug.style.display='block';sugState={row,input,res,active:res.list.length?0:-1};
}
function moveSug(d){
  if(!sugState||sugState.active<0)return;
  const els=[...sug.querySelectorAll('.it')];els[sugState.active].setAttribute('aria-selected','false');
  sugState.active=(sugState.active+d+els.length)%els.length;
  const e=els[sugState.active];e.setAttribute('aria-selected','true');e.scrollIntoView({block:'nearest'});
}
function pick(row,idx){
  const it=ITEMS[idx];row.text=it[1];row.ref=idx;row.unit=it[2];row.price=null;S.sample=S.sample;
  hideSug();renderRows();save();
}

/* ---------- tampilan ---------- */
function curKey(){return S.tab}
function renderTabs(){
  ensureRows();
  const nav=$('tabs');nav.textContent='';
  const add=(k,label)=>{const b=document.createElement('button');b.type='button';b.className='tab';b.setAttribute('role','tab');b.dataset.tab=k;b.id='t-'+k;b.textContent=label;b.setAttribute('aria-selected',k===S.tab?'true':'false');nav.appendChild(b)};
  add('rekap','Rekap');closeKatMenu();
  for(const k of katKeys()){add(k,katName(k));
    if(k===S.tab){const m=document.createElement('button');m.type='button';m.className='tabmore';m.id='katmore';m.textContent='⋮';
      m.setAttribute('aria-label','Menu kategori '+katName(k));m.setAttribute('aria-haspopup','menu');m.setAttribute('aria-expanded','false');nav.appendChild(m)}}
  const p=document.createElement('button');p.type='button';p.className='tab';p.id='addkat';p.textContent='+ Kategori';nav.appendChild(p);
  $('p-rab').hidden=S.tab==='rekap';$('p-rekap').hidden=S.tab!=='rekap';
}
function closeKatMenu(){const m=$('katmenu');if(!m)return;m.remove();const b=$('katmore');if(b)b.setAttribute('aria-expanded','false')}
function openKatMenu(){
  if($('katmenu')){closeKatMenu();return}
  const btn=$('katmore'),m=document.createElement('div');m.id='katmenu';m.className='katmenu';m.setAttribute('role','menu');
  const item=(label,fn,cls)=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');b.textContent=label;if(cls)b.className=cls;b.onclick=()=>{closeKatMenu();fn()};m.appendChild(b)};
  item('Ubah nama',renameKat);if(!BASE[S.tab])item('Hapus kategori',removeKat,'bahaya');
  document.body.appendChild(m);btn.setAttribute('aria-expanded','true');
  const r=btn.getBoundingClientRect();
  m.style.left=Math.max(8,Math.min(r.right-m.offsetWidth,window.innerWidth-m.offsetWidth-8))+'px';m.style.top=(r.bottom+8)+'px';
  m.firstChild.focus();
}
function katDlg(title,value,self,done){
  let inp,er;
  sDlg({title,body:b=>{inp=fld(b,'Nama kategori','text','off','');inp.maxLength=31;inp.value=value;er=document.createElement('div');er.className='derr';b.appendChild(er);
      inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('sba').lastChild.click()}})},
    buttons:[{label:'Batal',ghost:true,value:false},{label:'Simpan',fn:()=>{
      const n=inp.value.replace(/\s+/g,' ').trim();
      if(!n){er.textContent='Nama wajib diisi.';return false}
      if(/[\[\]:*?\/\\]/.test(n)){er.textContent='Jangan pakai karakter [ ] : * ? / \\';return false}
      if(n.toLowerCase()==='rekap'||katKeys().some(k=>k!==self&&katName(k).toLowerCase()===n.toLowerCase())){er.textContent='Nama sudah dipakai.';return false}
      done(n)}}]});
}
function katChanged(){S.sample=false;hideSug();render();save()}
function addKat(){katDlg('Kategori baru','',null,n=>{const id='k_'+newUid().replace(/-/g,'').slice(0,10);S.kat.add.push({id,name:n});S.tab=id;katChanged()})}
function renameKat(){const k=S.tab;katDlg('Ubah nama kategori',katName(k),k,n=>{if(n===BASE[k])delete S.kat.ren[k];else S.kat.ren[k]=n;katChanged()})}
async function removeKat(){
  const k=S.tab;if(BASE[k])return;
  if(!await confirmDlg('Hapus kategori?','Kategori "'+katName(k)+'" beserta semua barisnya dihapus. Data online ikut terhapus saat Anda menekan Simpan.','Hapus'))return;
  S.kat.add=S.kat.add.filter(c=>c.id!==k);delete S.kat.ren[k];S.kat.del.push(k);delete S.rows[k];S.tab='str';katChanged();
}
function renderInfo(){
  const box=$('info');box.textContent='';
  for(const[k,l]of INFO){
    const w=document.createElement('div');w.className='ctl';
    const lb=document.createElement('label');lb.htmlFor='i-'+k;lb.textContent=l;
    const inp=document.createElement('input');inp.id='i-'+k;inp.value=k==='lokasi'&&S.info[k]===undefined?LOCS[S.loc].name:(S.info[k]||'');
    inp.addEventListener('input',()=>{S.info[k]=inp.value;save()});
    w.append(lb,inp);box.appendChild(w);
  }
}
function renderRows(focusId){
  if(S.tab==='rekap')return;
  const k=curKey(),tb=$('rows');tb.textContent='';
  const LB=labelsFor(S.rows[k]);
  S.rows[k].forEach((r,i)=>{
    const tr=document.createElement('tr');tr.dataset.id=r.id;if(r.head)tr.className='head';
    if(missingPrice(r))tr.className='nohrg';
    const no=document.createElement('td');no.className='no';no.textContent=String(LB[i].label);
    const tu=document.createElement('td');tu.className='uraian';
    const iu=document.createElement('input');iu.type='text';iu.value=r.text;iu.setAttribute('aria-label','Uraian pekerjaan baris '+(i+1));iu.autocomplete='off';iu.placeholder=r.head?'Sub judul, mis. Pekerjaan Persiapan':(i===0&&!r.text?'Ketik kata kunci, mis. bekisting kolom':'');
    iu.addEventListener('input',()=>{
      if(r.head){r.text=iu.value;save();return}
      const was=r.ref;r.text=iu.value;
      if(was!==null&&ITEMS&&ITEMS[was][1]!==r.text){ // diedit: harga dibekukan sebagai harga manual
        const p=priceOf(r);r.price=p;r.ref=null}
      showSug(iu,r);refreshLine(tr,r);save();
    });
    iu.addEventListener('focus',()=>{if(!r.head&&iu.value.trim()&&r.ref===null)showSug(iu,r)});
    iu.addEventListener('blur',()=>setTimeout(()=>{if(sugState&&sugState.input===iu)hideSug()},120));
    iu.addEventListener('keydown',e=>{
      if(!sugState||sugState.input!==iu)return;
      if(e.key==='ArrowDown'){e.preventDefault();moveSug(1)}
      else if(e.key==='ArrowUp'){e.preventDefault();moveSug(-1)}
      else if(e.key==='Enter'&&sugState.active>=0){e.preventDefault();pick(r,sugState.res.list[sugState.active])}
      else if(e.key==='Escape'){hideSug()}
    });
    tu.appendChild(iu);
    if(missingPrice(r)){const g=document.createElement('span');g.className='tag';g.textContent='Tidak ada harga di '+LOCS[S.loc].name+'. Ketik harga sendiri atau ganti wilayah.';tu.appendChild(g)}
    const ts=document.createElement('td');ts.className='sat';
    const is=document.createElement('input');is.value=r.unit;is.setAttribute('aria-label','Satuan baris '+(i+1));
    is.addEventListener('input',()=>{r.unit=is.value;save()});ts.appendChild(is);
    const tv=document.createElement('td');tv.className='vol';
    const iv=document.createElement('input');iv.className='num';iv.inputMode='decimal';iv.value=r.vol;iv.setAttribute('aria-label','Volume baris '+(i+1));
    iv.addEventListener('input',()=>{r.vol=iv.value;refreshLine(tr,r);save()});
    iv.addEventListener('blur',()=>{const n=parseNum(r.vol);if(n!==null){r.vol=fmtN(n);iv.value=r.vol}});
    tv.appendChild(iv);
    const th=document.createElement('td');th.className='hrg';
    const ih=document.createElement('input');ih.className='num';ih.inputMode='decimal';ih.setAttribute('aria-label','Harga satuan baris '+(i+1));
    const p0=priceOf(r);ih.value=p0===null?'':fmt(p0);
    ih.addEventListener('input',()=>{const n=parseNum(ih.value);r.price=n;if(n===null&&r.ref===null)r.price=null;refreshLine(tr,r);save()});
    ih.addEventListener('blur',()=>{const p=priceOf(r);ih.value=p===null?'':fmt(p)});
    th.appendChild(ih);
    const tj=document.createElement('td');tj.className='jml';
    const td=document.createElement('td');td.className='del';
    const x=document.createElement('button');x.type='button';x.className='x';x.textContent='×';x.setAttribute('aria-label','Hapus baris '+(i+1));
    x.addEventListener('click',()=>{S.rows[k]=S.rows[k].filter(z=>z!==r);renderRows();save()});
    const hb=document.createElement('button');hb.type='button';hb.className='x hb';hb.textContent='§';hb.title=r.head?'Jadikan baris biasa':'Jadikan sub judul';hb.setAttribute('aria-label',hb.title);
    hb.addEventListener('click',()=>{r.head=!r.head;if(r.head){r.ref=null;r.price=null;r.unit='';r.vol=''}renderRows(r.id);save()});
    if(r.head)td.append(hb,x);else{const nb=document.createElement('button');nb.type='button';nb.className='x hb';nb.textContent=r.cid!==undefined?'✎':'✚';nb.title=r.cid!==undefined?'Ubah / hapus item baru ini':'Buat item baru (turunan dari item serupa / dari awal)';nb.setAttribute('aria-label',nb.title);nb.addEventListener('click',()=>newItemDlg(r));td.append(nb,hb,x)}
    if(r.head){const sp=document.createElement('td');sp.colSpan=3;tr.append(no,tu,sp,tj,td)}else tr.append(no,tu,ts,tv,th,tj,td);
    tb.appendChild(tr);
    tj.textContent=jmlText(r);
  });
  renderTotals();updHeads();
  if(focusId){const el=tb.querySelector('tr[data-id="'+focusId+'"] td.uraian input');if(el)el.focus()}
}
function jmlText(r){const p=priceOf(r),v=parseNum(r.vol);if(p===null)return '';return fmt(v===null?p:v*p)}
function refreshLine(tr,r){tr.querySelector('.jml').textContent=jmlText(r);renderTotals();updHeads()}
function updHeads(){}
function updGT(){const e=$('gt');if(!e)return;const t='Rp '+fmt(calc(sumAll()).round);if(e.textContent!==t){e.textContent=t;e.classList.remove('ping');void e.offsetWidth;e.classList.add('ping')}}
function renderTotals(){updGT();
  const k=curKey();if(k==='rekap')return;
  const c=calc(sheetTotal(k));const box=$('totals');box.textContent='';
  const rows=[['Jumlah total harga',c.sum],['PPN 11 %',c.ppn],['Total pekerjaan konstruksi',c.tot],['Dibulatkan',c.round]];
  rows.forEach(([l,v],i)=>{
    const a=document.createElement('div'),b=document.createElement('div');a.textContent=l;b.className='v';b.textContent='Rp '+fmt(v);
    if(i===3){a.className='big';b.className+=' big'}box.append(a,b);
  });
}
function renderRekap(){
  const ks=katKeys(),t=calc(sumAll());
  const rk=$('rk');rk.textContent='';
  const line=(cells,cls)=>{const tr=document.createElement('tr');if(cls)tr.className=cls;cells.forEach(([txt,c])=>{const td=document.createElement('td');td.textContent=txt;if(c)td.className=c;tr.appendChild(td)});rk.appendChild(tr)};
  const hd=document.createElement('tr');['No','Uraian pekerjaan','Jumlah harga (Rp)'].forEach((h,i)=>{const th=document.createElement('th');th.textContent=h;if(i===2)th.style.textAlign='right';hd.appendChild(th)});rk.appendChild(hd);
  ks.forEach((k,i)=>line([[roman(i+1)],[katName(k)],[fmt(sheetTotal(k)),'num']]));
  line([[''],['Jumlah total harga (I – '+roman(ks.length)+')'],[fmt(t.sum),'num']]);line([[''],['PPN 11 %'],[fmt(t.ppn),'num']]);
  line([[''],['Total pekerjaan konstruksi'],[fmt(t.tot),'num']]);line([[''],['Dibulatkan'],[fmt(t.round),'num']]);
  const cmp=$('cmp');cmp.textContent='';
  const h2=document.createElement('tr');['Wilayah','Jumlah (Rp)','Total + PPN, dibulatkan (Rp)','Selisih'].forEach((h,i)=>{const th=document.createElement('th');th.textContent=h;if(i)th.style.textAlign='right';h2.appendChild(th)});cmp.appendChild(h2);
  const base=calc(sumAll(S.loc)).round;
  LOCS.forEach((L,i)=>{
    const s=sumAll(i),c=calc(s);
    const tr=document.createElement('tr');if(i===S.loc)tr.className='cur';
    const d=c.round-base;
    [[L.name],[fmt(s),'n'],[fmt(c.round),'n'],[i===S.loc?'dipilih':(d===0?'0':(d>0?'+':'−')+fmt(Math.abs(d))),'n']].forEach(([txt,cl])=>{const td=document.createElement('td');td.textContent=txt;if(cl)td.className=cl;tr.appendChild(td)});
    cmp.appendChild(tr);
  });
}
function render(){
  renderTabs();updGT();$('banner').hidden=!S.sample||S.tab==='rekap';
  if(S.tab==='rekap')renderRekap();else{renderInfo();renderRows()}
}

/* ---------- ekspor Excel ---------- */
let downloads=null;
/* ---------- rantai AHSP / Upah Bahan / DHSP untuk ekspor ---------- */
const LOCUP=['SURABAYA','KAB. KEDIRI','KOTA KEDIRI','KAB. MALANG','KOTA MALANG','KAB. TUBAN'];
let AH=null;
let SRC=null;
async function getJson(url){const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);return r.json()}
async function loadAhsp(){if(!AH)AH=await getJson('data/ahsp.json');return AH}
async function loadSrc(){if(!SRC)SRC=await getJson('data/sumber.json');return SRC}
let excelP=null;
function loadExcel(){
  if(window.ExcelJS)return Promise.resolve();
  if(!excelP){excelP=new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='js/vendor/exceljs.min.js';sc.onload=res;sc.onerror=()=>{sc.remove();rej(new Error('exceljs'))};document.head.appendChild(sc)});excelP.catch(()=>{excelP=null})}
  return excelP;
}
function prepChain(){
  const refs=new Set(),c=3+locCol();
  for(const k of katKeys())for(const r of S.rows[k]){
    if((r.text.trim()||parseNum(r.vol)!==null)&&r.ref!==null&&ITEMS[r.ref][c]!=null)refs.add(r.ref);
  }
  const list=[...refs].sort((a,b)=>a-b);
  if(!list.length)return null;
  const cnt=new Map();for(const i of list){const n=ITEMS[i][1].toLowerCase();cnt.set(n,(cnt.get(n)||0)+1)}
  const last=5+list.length;
  return{list,last,
    ok:r=>r.ref!==null&&refs.has(r.ref)&&r.price===null&&cnt.get(ITEMS[r.ref][1].toLowerCase())===1,
    fD:rr=>`IFERROR(INDEX(DHSP!$D$6:$D$${last},MATCH($B${rr},DHSP!$C$6:$C$${last},0)),"")`,
    fF:rr=>`IFERROR(INDEX(DHSP!$E$6:$E$${last},MATCH($B${rr},DHSP!$C$6:$C$${last},0)),"")`};
}
function shiftRef(f,off){
  return f.replace(/(\$?)([A-Z]{1,2})(\$?)(\d+)(?![\d(])/g,(m,a,c,b,n)=>a+c+b+(+n+off));
}
function evalBlock(cells,getV,wcol){
  // cells: {"H28": "=SUM(...)"|number|string}; kembalikan fungsi V(col,row)
  const memo={};
  function V(c,r){
    const k=c+r;if(k in memo)return memo[k];
    let x=cells[k];
    if(x===undefined||x===null||x==='')return memo[k]=0;
    if(typeof x==='string'&&x[0]==='='){
      let js=x.slice(1);
      js=js.replace(/VLOOKUP\(\s*\$?([A-Z]+)\$?(\d+)\s*,\s*upahbahan\s*,\s*(\d)\s*,\s*FALSE\s*\)/g,'VL("$1",$2,$3)');
      js=js.replace(/SUM\(\s*\$?([A-Z]+)\$?(\d+)\s*:\s*\$?([A-Z]+)\$?(\d+)\s*\)/g,'SUMR("$1",$2,"$3",$4)');
      js=js.replace(/SUM\(\s*\$?([A-Z]+)\$?(\d+)\s*\)/g,'SUMR("$1",$2,"$1",$2)');
      js=js.replace(/ROUNDDOWN\(/g,'RD(').replace(/,\s*\)/g,',0)');
      js=js.replace(/(\d+(?:\.\d+)?)%/g,'($1/100)');
      js=js.replace(/\$?\b([A-Z]{1,2})\$?(\d+)\b(?!\()/g,'V("$1",$2)');
      const SUMR=(c1,r1,c2,r2)=>{let s=0;for(let r=r1;r<=r2;r++){const t=V(c1,r);s+=typeof t==='number'?t:0}return s};
      const RD=(v,n)=>{const m=Math.pow(10,n||0);return v<0?Math.ceil(v*m)/m:Math.floor(v*m)/m};
      const IF=(c,a,b)=>c?a:b;
      const VL=(c1,r1,k)=>{const u=AH.u[String(cells[c1+r1]).toLowerCase()];if(!u)return k===5?0:'';return k===3?(u[2]||''):k===4?(u[3]||''):(u[4][wcol==null?locCol():wcol]==null?0:u[4][wcol==null?locCol():wcol])};
      try{x=new Function('V','SUMR','RD','IF','VL','return ('+js+')')(V,SUMR,RD,IF,VL)}catch(e){x=0}
    }
    return memo[k]=x;
  }
  return V;
}
function addSources(wb,CH,ubKeys){
  if(!SRC)return;
  const D=SRC.dep,R={BM:new Set(),Aspal:new Set(),Lansekap:new Set()},KR=new Set(),ikkK=new Set(D.ikkkeys);let ikk=false;
  for(const i of CH.list){const dc=D.code[ITEMS[i][0]];if(dc)for(const s in dc)dc[s].forEach(r=>R[s].add(r))}
  for(const k of ubKeys){const t=k.trim().toLowerCase(),u=D.ub[t];
    if(u){if(u.K)KR.add(4+u.K);if(u.L)u.L.forEach(r=>R.Lansekap.add(r))}
    if(ikkK.has(t))ikk=true}
  const blocks=(name,rowset,extra)=>{const st=D.starts[name],out=extra.slice(),sel=new Set();
    rowset.forEach(r=>{let b=null;for(const s of st)if(s<=r)b=s;if(b!==null)sel.add(b)});
    st.forEach((s,i)=>{if(sel.has(s))out.push([s,i+1<st.length?st[i+1]-1:D.max[name]])});return out};
  const plan=[];
  if(R.Lansekap.size)plan.push(['Lansekap',blocks('Lansekap',R.Lansekap,[[2,3]])]);
  if(R.BM.size)plan.push(['BM',blocks('BM',R.BM,[[2,4]])]);
  if(R.Aspal.size)plan.push(['Aspal',blocks('Aspal',R.Aspal,[])]);
  let keepCell=null;
  if(ikk){const rs=new Set([1,2]),cs=new Set(),ck=new Set();
    D.ikk.forEach(([r,c])=>{rs.add(r);for(let q=c-1;q<=c+1;q++){cs.add(q);ck.add(r+','+q)}});
    keepCell=(r,c)=>r<=2?cs.has(c):ck.has(r+','+c);
    plan.push(['IKK',[...rs].map(r=>[r,r]),keepCell])}
  if(KR.size)plan.push(['Kepgub Jatim',[[1,4]].concat([...KR].map(r=>[r,r]))]);
  const order=['Lansekap','BM','Aspal','IKK','Kepgub Jatim'];
  plan.sort((a,b)=>order.indexOf(a[0])-order.indexOf(b[0]));
  for(const [name,ranges0,kc] of plan){
    const d=SRC[name];if(!d)continue;
    const rg=ranges0.slice().sort((a,b)=>a[0]-b[0]),mg=[];
    for(const r of rg){const l=mg[mg.length-1];if(l&&r[0]<=l[1]+1)l[1]=Math.max(l[1],r[1]);else mg.push([r[0],r[1]])}
    let base=1;const rr=mg.map(([a,b])=>{const x=[a,b,base];base+=b-a+1;return x});
    const map=r=>{for(const [a,b,bs] of rr)if(r>=a&&r<=b)return bs+(r-a);return null};
    const ws=wb.addWorksheet(name);
    for(const [a,b,w] of d.cols)for(let c=a;c<=Math.min(b,60);c++)ws.getColumn(c).width=w;
    for(const [r,cells] of d.rows){const nr=map(r);if(nr===null)continue;
      for(const [c,v] of cells){if(kc&&!kc(r,c))continue;const cell=ws.getCell(nr,c);cell.value=v;cell.font={name:'Arial',size:9}}}
    if(!kc)for(const m of d.merges){const x=/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(m);if(!x)continue;
      const a=map(+x[2]),b=map(+x[4]);if(a===null||b===null||b-a!==+x[4]-+x[2])continue;try{ws.mergeCells(x[1]+a+':'+x[3]+b)}catch(e){}}
  }
}
function buildChain(wb,CH){
  const col=locCol(),ahsp=AH,thin={style:'thin'},bd={top:thin,left:thin,bottom:thin,right:thin};
  const grey={type:'pattern',pattern:'solid',fgColor:{argb:'FFD9D9D9'}};
  const F10={name:'Arial',size:10},B10={name:'Arial',size:10,bold:true};
  const letter=n=>String.fromCharCode(64+n);
  // --- daftar bahan/upah yang dipakai ---
  const ubKeys=[],seen=new Set();
  const addKey=k=>{if(k&&!seen.has(k)&&ahsp.u[k]){seen.add(k);ubKeys.push(k)}};
  for(const i of CH.list){const b=ahsp.b[ITEMS[i][0]];
    if(b){for(const r of b.r){if(r[0]==='c')addKey(r[3].toLowerCase());else if(typeof r[2].C==='string')addKey(r[2].C.toLowerCase())}}
    else addKey(ITEMS[i][1].toLowerCase())}
  // --- DHSP ---
  const dh=wb.addWorksheet('DHSP',{pageSetup:{orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:9}});
  const ub=wb.addWorksheet('Upah Bahan',{pageSetup:{orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:9}});
  const ah=wb.addWorksheet('AHSP',{pageSetup:{orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:9}});
  // --- Upah Bahan ---
  ub.columns=[{width:2},{width:9},{width:54},{width:26},{width:11},{width:11},{width:18},{width:72},{width:3}].concat(Array.from({length:12},(_,i)=>({width:i%2?40:15,hidden:true})));
  ub.getCell('B1').value='LOKASI';ub.getCell('B1').font=B10;
  ub.getCell('C1').value=LOCUP[col];ub.getCell('C1').font={name:'Arial',size:11,bold:true,color:{argb:'FF0B6B43'}};
  ub.getCell('C1').dataValidation={type:'list',allowBlank:false,formulae:['"'+LOCUP.join(',')+'"'],showErrorMessage:true,errorTitle:'Wilayah',error:'Pilih salah satu wilayah dari daftar.'};
  ub.getCell('D1').value={formula:'MATCH($C$1,{"'+LOCUP.join('","')+'"},0)',result:col+1};ub.getCell('D1').font={name:'Arial',size:10,color:{argb:'FF808080'}};
  ub.getCell('E1').value='← ganti wilayah di sini; seluruh harga (AHSP, DHSP, RAB) ikut berubah. Harga tiap wilayah ada di kolom J–U (tersembunyi; blok kolom I–V, klik kanan, lalu Unhide).';ub.getCell('E1').font={name:'Arial',size:9,italic:true,color:{argb:'FF808080'}};
  ub.getCell('B2').value='HARGA SATUAN UPAH - MATERIAL - ALAT';ub.getCell('B2').font={name:'Arial',size:12,bold:true};
  const uh=['NO','UPAH - MATERIAL - ALAT','SPESIFIKASI','Kode','SATUAN','HARGA SATUAN','KETERANGAN'];
  uh.forEach((t,i)=>{const c=ub.getCell(4,2+i);c.value=t;c.fill=grey;c.border=bd;c.font=B10;c.alignment={horizontal:'center',vertical:'middle',wrapText:true}});
  LOCUP.forEach((n,j)=>{const a=ub.getCell(4,10+2*j),b=ub.getCell(4,11+2*j);a.value=n;b.value='Ket. '+n;for(const c of[a,b]){c.fill=grey;c.border=bd;c.font={name:'Arial',size:9,bold:true};c.alignment={horizontal:'center',wrapText:true}}});
  const ubRow={};
  ubKeys.forEach((k,idx)=>{
    const u=ahsp.u[k],r=6+idx;ubRow[k]=r;
    ub.getCell(`B${r}`).value=idx+1;ub.getCell(`C${r}`).value=u[0];ub.getCell(`D${r}`).value=u[1];ub.getCell(`E${r}`).value=u[2];ub.getCell(`F${r}`).value=u[3];
    const pc=n=>letter(10+2*n)+r,kc=n=>letter(11+2*n)+r;
    const pl=[0,1,2,3,4,5].map(pc).join(','),kl=[0,1,2,3,4,5].map(kc).join(',');
    ub.getCell(`G${r}`).value={formula:`CHOOSE($D$1,${pl})`,result:u[4][col]==null?0:u[4][col]};
    const ket=u[5][col]||'';
    ub.getCell(`H${r}`).value={formula:`IF(CHOOSE($D$1,${kl})="","",CHOOSE($D$1,${kl}))`,result:ket};
    for(let j=0;j<6;j++){ub.getCell(r,10+2*j).value=u[4][j]==null?null:u[4][j];ub.getCell(r,11+2*j).value=u[5][j]||null}
    for(let c=2;c<=8;c++){const cell=ub.getCell(r,c);cell.border=bd;cell.font=F10;cell.alignment={vertical:'middle',horizontal:(c===2||c===5||c===6)?'center':(c===7?'right':'left'),indent:(c===3||c===4||c===8||c===7)?1:0}}
    ub.getCell(`G${r}`).numFmt='#,##0.00';
    for(let j=0;j<6;j++)ub.getCell(r,10+2*j).numFmt='#,##0';
  });
  ub.pageSetup.printArea='B1:H'+(5+ubKeys.length);
  wb.definedName?0:0;
  wb.definedNames.add("'Upah Bahan'!$C$1:$G$"+(6+ubKeys.length+200),'upahbahan');
  // --- AHSP ---
  ah.columns=[{width:2},{width:12},{width:58},{width:10},{width:10},{width:12},{width:32},{width:18},{width:14},{width:2},{width:28}];
  ah.getCell('C1').value='ANALISA HARGA SATUAN PEKERJAAN (AHSP)';ah.getCell('C1').font={name:'Arial',size:13,bold:true};
  ah.getCell('H1').value={formula:"'Upah Bahan'!$C$1",result:LOCUP[col]};ah.getCell('H1').font=B10;
  let cur=4;const codeRow={},note={};
  for(const i of CH.list){
    const code=ITEMS[i][0],b=ahsp.b[code];if(!b)continue;
    const off=cur-b.s,cells={};
    // sel untuk evaluator (kunci pakai nomor baris ASLI)
    for(const rec of b.r){
      const orig=b.s+rec[1];
      if(rec[0]==='c'){
        const u=ahsp.u[rec[3].toLowerCase()],pr=u&&u[4][col]!=null?u[4][col]:0;
        cells['C'+orig]=rec[3];cells['F'+orig]=rec[4];cells['G'+orig]=pr;cells['H'+orig]='=F'+orig+'*G'+orig;
      }else{for(const c in rec[2])cells[c+orig]=rec[2][c]}
    }
    const V=evalBlock(cells);
    for(const rec of b.r){
      const rr=cur+rec[1],orig=b.s+rec[1];
      if(rec[0]==='c'){
        const k=rec[3].toLowerCase(),u=ahsp.u[k];
        ah.getCell(`B${rr}`).value=rec[2];ah.getCell(`C${rr}`).value=rec[3];
        ah.getCell(`D${rr}`).value={formula:`VLOOKUP(C${rr},upahbahan,3,FALSE)`,result:u?u[2]:''};
        ah.getCell(`E${rr}`).value={formula:`VLOOKUP(C${rr},upahbahan,4,FALSE)`,result:u?u[3]:''};
        ah.getCell(`F${rr}`).value=rec[4];
        ah.getCell(`G${rr}`).value={formula:`VLOOKUP(C${rr},upahbahan,5,FALSE)`,result:cells['G'+orig]};
        ah.getCell(`H${rr}`).value={formula:`F${rr}*G${rr}`,result:V('H',orig)};
        for(const c of 'BCDEFGH'){const cell=ah.getCell(`${c}${rr}`);cell.border=bd;cell.font=F10;cell.alignment={vertical:'middle',horizontal:'BDE'.includes(c)?'center':(c==='C'?'left':'right'),indent:(c==='C'||c==='F'||c==='G'||c==='H')?1:0}}
        ah.getCell(`F${rr}`).numFmt='0.0000####';ah.getCell(`G${rr}`).numFmt='#,##0.00';ah.getCell(`H${rr}`).numFmt='#,##0.00';
      }else{
        const isCode=rec[1]===0,isHead=rec[2].B==='No';
        for(const c in rec[2]){
          let x=rec[2][c];const cell=ah.getCell(`${c}${rr}`);
          if(typeof x==='string'&&x[0]==='='){const f=shiftRef(x,off);const res=V(c,orig);cell.value={formula:f.slice(1),result:(typeof res==='number'||typeof res==='string')?res:0};if(typeof res==='number')cell.numFmt='#,##0.00'}
          else cell.value=x;
          if(c==='K')note[code]=x;
        }
        const tbl=!isCode;
        const sec=!isCode&&!isHead&&/^[A-F]$/.test(String(rec[2].B||''));
        if(tbl)for(const c of 'BCDEFGH'){const cell=ah.getCell(`${c}${rr}`);cell.border=bd;cell.font=(isHead||sec||(typeof rec[2].G==='string'&&rec[2].G[0]!=='=')||(rec[2].H!==undefined&&!rec[2].B&&rec[2].G===undefined))?B10:F10;cell.alignment={vertical:'middle',horizontal:(c==='B'||c==='D'||c==='E')?'center':(c==='C'?'left':'right'),indent:(c==='C'||c==='G'||c==='H')?1:0};if(sec)cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFF2F2F2'}}}
        if(isCode){for(const c of 'BCDEFGHIK'){const cell=ah.getCell(`${c}${rr}`);cell.font=B10;if('BCDEFGHI'.includes(c))cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFDCEFE4'}}}ah.getCell(`I${rr}`).numFmt='#,##0';ah.getCell(`I${rr}`).alignment={horizontal:'right',indent:1};ah.getCell(`B${rr}`).alignment={horizontal:'left'}}
        if(isHead)for(const c of 'BCDEFGH'){const cell=ah.getCell(`${c}${rr}`);cell.fill=grey;cell.alignment={horizontal:'center',vertical:'middle',wrapText:true}}
      }
    }
    codeRow[code]={row:cur,val:V('I',b.s)};
    cur+=(b.r[b.r.length-1][1])+3;
  }
    // --- DHSP ---
  dh.columns=[{width:2},{width:14},{width:74},{width:10},{width:20},{width:30}];
  dh.getCell('B2').value='DAFTAR HARGA SATUAN PEKERJAAN (DHSP)';dh.getCell('B2').font={name:'Arial',size:13,bold:true};
  dh.getCell('B3').value={formula:"'Upah Bahan'!$C$1",result:LOCUP[col]};dh.getCell('B3').font=B10;
  ['PAY ITEM','URAIAN PEKERJAAN','SATUAN','HARGA SATUAN (RP)','KETERANGAN'].forEach((t,i)=>{const c=dh.getCell(5,2+i);c.value=t;c.fill=grey;c.border=bd;c.font=B10;c.alignment={horizontal:'center',vertical:'middle',wrapText:true}});
  CH.list.forEach((i,n)=>{
    const it=ITEMS[i],r=6+n,price=it[3+col],cr=codeRow[it[0]],k=it[1].toLowerCase();
    dh.getCell(`B${r}`).value=it[0];dh.getCell(`C${r}`).value=it[1];dh.getCell(`D${r}`).value=it[2];
    if(cr){dh.getCell(`E${r}`).value={formula:`AHSP!I${cr.row}`,result:cr.val};dh.getCell(`F${r}`).value={formula:`AHSP!K${cr.row}`,result:note[it[0]]||''}}
    else if(ubRow[k]){
      dh.getCell(`D${r}`).value={formula:`VLOOKUP(C${r},upahbahan,4,FALSE)`,result:it[2]};
      dh.getCell(`E${r}`).value={formula:`VLOOKUP(C${r},upahbahan,5,FALSE)`,result:price};dh.getCell(`F${r}`).value='item baru';
    }else{
      const ps=[0,1,2,3,4,5].map(j=>it[3+j]==null?'""':String(it[3+j])).join(',');
      dh.getCell(`E${r}`).value={formula:`CHOOSE('Upah Bahan'!$D$1,${ps})`,result:price};dh.getCell(`F${r}`).value='dari sheet sumber (nilai tetap)';
    }
    for(let c=2;c<=6;c++){const cell=dh.getCell(r,c);cell.border=bd;cell.font=F10;cell.alignment={wrapText:c===3,vertical:'middle',horizontal:(c===2||c===4)?'center':(c===5?'right':'left'),indent:(c===3||c===5||c===6)?1:0}}
    dh.getCell(`E${r}`).numFmt='#,##0.00';
  });
    addSources(wb,CH,ubKeys);
}

function fileNameDialog(def){return new Promise(res=>{
  const bg=$('dlgbg'),inp=$('dlgname'),ok=$('dlgok'),no=$('dlgno');
  inp.value=def;bg.classList.add('show');bg.setAttribute('aria-hidden','false');setTimeout(()=>{inp.focus();inp.select()},60);
  function fin(v){bg.classList.remove('show');bg.setAttribute('aria-hidden','true');ok.onclick=no.onclick=bg.onclick=inp.onkeydown=null;res(v)}
  ok.onclick=()=>fin(inp.value);no.onclick=()=>fin(null);
  bg.onclick=e=>{if(e.target===bg)fin(null)};
  inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();fin(inp.value)}else if(e.key==='Escape'){fin(null)}};
})}
function cleanName(s,def){s=String(s||'').replace(/\.xlsx\s*$/i,'').replace(/[\\\/:*?"<>|\u0000-\u001f]/g,'').replace(/\s+/g,' ').trim().replace(/^\.+|\.+$/g,'');return(s||def)+'.xlsx'}
async function askExport(){
  const def='RAB_'+LOCS[S.loc].name.replace(/[^A-Za-z0-9]+/g,'_');
  const pn=(typeof CUR!=='undefined'&&CUR&&CUR.name)?String(CUR.name).trim().slice(0,100):'';
  const v=await fileNameDialog(pn||window.__lastXlsx||def);
  if(v===null)return;
  const nm=cleanName(v,def);window.__lastXlsx=nm.replace(/\.xlsx$/,'');
  exportXlsx(nm);
}
async function exportXlsx(fname){
  setStatus('Memuat pustaka Excel…');
  try{await loadExcel()}catch(e){console.error(e)}
  if(!window.ExcelJS){setStatus('Pustaka Excel belum termuat. Coba lagi sebentar lagi.',true);return}
  setStatus('Menyusun file Excel…');
  const wb=new ExcelJS.Workbook();wb.creator='RAB Harga Satuan';
  wb.calcProperties={fullCalcOnLoad:true};
  let CH=null;try{await loadAhsp();await loadSrc();await REGP;CH=prepChain()}catch(e){CH=null;setTimeout(()=>setStatus('Peringatan: data AHSP gagal dimuat, sheet DHSP, Upah Bahan dan AHSP tidak ikut diekspor.',true),1500)}
  const thin={style:'thin'},bd={top:thin,left:thin,bottom:thin,right:thin};
  const grey={type:'pattern',pattern:'solid',fgColor:{argb:'FFD9D9D9'}};
  const rekap=wb.addWorksheet('REKAP',{pageSetup:{orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:9}});
  const totalsRow={};const sums={};
  const KS=katKeys(),SHEETS={},taken=new Set(['rekap','dhsp','upah bahan','ahsp','bm','aspal','lansekap','ikk','kepgub jatim','history']);
  for(const k of KS){
    const raw=katName(k).toUpperCase().replace(/[\[\]:*?\/\\]/g,' ').replace(/^'+|'+$/g,'').trim()||'KATEGORI';
    let n=raw.slice(0,31),i=2;while(taken.has(n.toLowerCase())){const suf=' ('+(i++)+')';n=raw.slice(0,31-suf.length)+suf}
    taken.add(n.toLowerCase());SHEETS[k]=n;
  }
  function rabSheet(k){
    const name=SHEETS[k],ws=wb.addWorksheet(name,{pageSetup:{orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:9}});
    ws.columns=[{width:6},{width:25},{width:62},{width:11},{width:12},{width:18},{width:20}];
    ws.mergeCells('A1:G1');ws.getCell('A1').value='RAB';ws.getCell('A1').font={name:'Arial',size:18,bold:true};ws.getCell('A1').alignment={horizontal:'center'};
    ws.mergeCells('A2:G2');ws.getCell('A2').value='DAFTAR KUANTITAS & HARGA';ws.getCell('A2').font={name:'Arial',size:12,bold:true};ws.getCell('A2').alignment={horizontal:'center'};
    INFO.forEach(([key,label],i)=>{
      const r=4+i;ws.mergeCells(`A${r}:B${r}`);ws.getCell(`A${r}`).value=label.toUpperCase();ws.getCell(`A${r}`).font={name:'Arial',size:10,bold:true};
      const v=key==='lokasi'&&S.info.lokasi===undefined?LOCS[S.loc].name:(S.info[key]||'');
      ws.mergeCells(`C${r}:G${r}`);ws.getCell(`C${r}`).value=': '+v;ws.getCell(`C${r}`).font={name:'Arial',size:10};ws.getCell(`C${r}`).alignment={horizontal:'left',vertical:'middle'};
    });
    const H=12;ws.mergeCells(`B${H}:C${H}`);
    [['A','NO'],['B','URAIAN PEKERJAAN'],['D','SATUAN'],['E','VOLUME'],['F','HARGA SATUAN'],['G','JUMLAH HARGA']].forEach(([c,t])=>{ws.getCell(`${c}${H}`).value=t});
    for(const c of 'ABCDEFG'){const cell=ws.getCell(`${c}${H}`);cell.fill=grey;cell.border=bd;cell.font={name:'Arial',size:10,bold:true};cell.alignment={horizontal:'center',vertical:'middle'}}
    ws.getRow(H).height=26;
    const rows=S.rows[k].filter(r=>r.head?true:(r.text.trim()||parseNum(r.vol)!==null));
    const lb=labelsFor(rows);
    const n=Math.max(rows.length,1);let first=H+1,last=H+n,sum=0;
    for(let i=0;i<n;i++){
      const r=rows[i],rr=first+i;ws.mergeCells(`B${rr}:C${rr}`);
      const p=r?priceOf(r):null,v=r?parseNum(r.vol):null;
      ws.getCell(`A${rr}`).value=r?(lb[i].label===''?null:lb[i].label):null;ws.getCell(`B${rr}`).value=r?r.text:null;ws.getCell(`D${rr}`).value=r?r.unit:null;
      ws.getCell(`E${rr}`).value=v;ws.getCell(`F${rr}`).value=p;
      if(r&&CH&&p!==null&&CH.ok(r)){ws.getCell(`D${rr}`).value={formula:CH.fD(rr),result:r.unit};ws.getCell(`F${rr}`).value={formula:CH.fF(rr),result:p}}
      let res='';if(p!==null){res=v===null?p:v*p;sum+=res}
      ws.getCell(`G${rr}`).value={formula:`IF(F${rr}="","",IF(E${rr}="",F${rr},E${rr}*F${rr}))`,result:res};
      for(const c of 'ABCDEFG'){const cell=ws.getCell(`${c}${rr}`);cell.border=bd;cell.font={name:'Arial',size:10};
        cell.alignment={vertical:'middle',horizontal:c==='A'||c==='D'?'center':((c==='B'||c==='C')?'left':'right'),wrapText:c==='B'||c==='C',indent:(c==='A'||c==='D')?0:1}}
      ws.getRow(rr).height=Math.max(18,Math.ceil(((r&&r.text)||'').length/78)*14+4);
      ws.getCell(`E${rr}`).numFmt='#,##0.000';ws.getCell(`F${rr}`).numFmt='#,##0.00';ws.getCell(`G${rr}`).numFmt='#,##0.00';
      if(r&&r.head){
        let j=i+1;while(j<n&&!rows[j].head)j++;
        let sub=0;for(let q=i+1;q<j;q++){const t=lineTotal(rows[q]);if(t!==null)sub+=t}
        ['D','E','F'].forEach(cc=>{ws.getCell(`${cc}${rr}`).value=null});
        ws.getCell(`G${rr}`).value=null;
        const lf={type:'pattern',pattern:'solid',fgColor:{argb:'FFF3E1F0'}};
        for(const c2 of 'ABCDEFG'){const cell=ws.getCell(`${c2}${rr}`);cell.fill=lf;cell.font={name:'Arial',size:10,bold:true}}
        ws.getCell(`A${rr}`).alignment={horizontal:'center',vertical:'middle'};ws.getCell(`B${rr}`).alignment={horizontal:'left',vertical:'middle',indent:1,wrapText:true};
      }
    }
    const c=calc(sum),t=last+2;
    const lines=[['JUMLAH TOTAL HARGA',`SUM(G${first}:G${last})`,c.sum],['PPN 11 %',`G${t}*11%`,c.ppn],['TOTAL PEKERJAAN KONSTRUKSI',`G${t}+G${t+1}`,c.tot],['DIBULATKAN',`ROUNDDOWN(G${t+2},-2)`,c.round]];
    lines.forEach(([l,f,res],i)=>{
      const r=t+i;ws.mergeCells(`A${r}:E${r}`);ws.getCell(`A${r}`).value=l;ws.getCell(`F${r}`).value='=';ws.getCell(`G${r}`).value={formula:f,result:res};ws.getCell(`G${r}`).numFmt='#,##0.00';
      ws.getRow(r).height=20;for(const cc of 'ABCDEFG'){const cell=ws.getCell(`${cc}${r}`);cell.font={name:'Arial',size:10,bold:true};if(cc==='G')cell.border=bd}
      ws.getCell(`F${r}`).alignment={horizontal:'center',vertical:'middle'};ws.getCell(`A${r}`).alignment={horizontal:'right',vertical:'middle'};ws.getCell(`G${r}`).alignment={horizontal:'right',vertical:'middle',indent:1};
    });
    ws.pageSetup.printTitlesRow=`${H}:${H}`;
    totalsRow[k]=t;sums[k]=c;
  }
  KS.forEach(rabSheet);
  rekap.columns=[{width:6},{width:34},{width:30},{width:5},{width:24}];
  rekap.mergeCells('A1:E1');rekap.getCell('A1').value='REKAP RAB';rekap.getCell('A1').font={name:'Arial',size:18,bold:true};rekap.getCell('A1').alignment={horizontal:'center'};
  rekap.mergeCells('A2:E2');rekap.getCell('A2').value='REKAPITULASI RENCANA ANGGARAN BIAYA';rekap.getCell('A2').font={name:'Arial',size:12,bold:true};rekap.getCell('A2').alignment={horizontal:'center'};
  rekap.mergeCells('B4:D4');rekap.getCell('A4').value='NO';rekap.getCell('B4').value='URAIAN PEKERJAAN';rekap.getCell('E4').value='JUMLAH HARGA';
  for(const c of 'ABCDE'){const cell=rekap.getCell(`${c}4`);cell.fill=grey;cell.border=bd;cell.font={name:'Arial',size:10,bold:true};cell.alignment={horizontal:'center'}}
  const sh=k=>`'${SHEETS[k].replace(/'/g,"''")}'!G${totalsRow[k]}`;
  KS.forEach((k,i)=>{const r=5+i;rekap.mergeCells(`B${r}:D${r}`);rekap.getCell(`A${r}`).value=roman(i+1);rekap.getCell(`B${r}`).value=SHEETS[k];rekap.getCell(`E${r}`).value={formula:sh(k),result:sums[k].sum}});
  const tt=calc(KS.reduce((t,k)=>t+sums[k].sum,0)),lr=4+KS.length,T=lr+2;
  const RB={name:'Arial',size:10,bold:true},RN={name:'Arial',size:10};
  for(let r=5;r<=lr;r++){rekap.getRow(r).height=22;for(const c of 'ABCDE'){const cell=rekap.getCell(`${c}${r}`);cell.border=bd;cell.font=RN;
    cell.alignment=c==='A'?{horizontal:'center',vertical:'middle'}:(c==='E'?{horizontal:'right',vertical:'middle',indent:1}:{horizontal:'left',vertical:'middle',indent:1});
    if(c==='E')cell.numFmt='#,##0.00'}}
  rekap.getRow(4).height=24;for(const c of 'ABCDE')rekap.getCell(`${c}4`).alignment={horizontal:'center',vertical:'middle'};
  [['JUMLAH TOTAL HARGA (I – '+roman(KS.length)+')',`SUM(E5:E${lr})`,tt.sum,T],['PPN 11 %',`E${T}*11%`,tt.ppn,T+1],['TOTAL PEKERJAAN KONSTRUKSI',`E${T}+E${T+1}`,tt.tot,T+2],['DIBULATKAN',`ROUNDDOWN(E${T+2},-2)`,tt.round,T+3]].forEach(([l,f,res,r])=>{
    rekap.mergeCells(`A${r}:C${r}`);const la=rekap.getCell(`A${r}`);la.value=l;la.font=RB;la.alignment={horizontal:'right',vertical:'middle'};
    const eq=rekap.getCell(`D${r}`);eq.value='=';eq.font=RB;eq.alignment={horizontal:'center',vertical:'middle'};
    const ev=rekap.getCell(`E${r}`);ev.value={formula:f,result:res};ev.font=RB;ev.border=bd;ev.numFmt='#,##0.00';ev.alignment={horizontal:'right',vertical:'middle',indent:1};
    rekap.getRow(r).height=20});
  if(CH)buildChain(wb,CH);
  {const own=new Set(['REKAP',...Object.values(SHEETS),'DHSP','Upah Bahan','AHSP']);
   wb.worksheets.forEach(w=>{if(own.has(w.name))w.views=(w.views&&w.views.length?w.views:[{}]).map(v=>Object.assign({},v,{showGridLines:false}))})}
  const buf=await wb.xlsx.writeBuffer();
  const blob=new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const nm=fname||('RAB_'+LOCS[S.loc].name.replace(/[^A-Za-z0-9]+/g,'_')+'.xlsx');
  const SH=' Isi: '+wb.worksheets.map(w=>w.name).join(', ')+'.';
  let dls=null;try{dls=window.claude&&await claude.use('downloads')}catch(e){}
  if(dls){try{await dls.save({filename:nm,data:blob});setStatus('File '+nm+' diunduh.'+SH)}catch(e){setStatus(e&&e.code==='declined'?'Unduhan dibatalkan.':'Gagal mengunduh: '+((e&&e.message)||'coba lagi'))}return}
  const url=URL.createObjectURL(blob),el=document.createElement('a');el.href=url;el.download=nm;document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);setStatus('File '+nm+' diunduh.'+SH);
}

/* ---------- init ---------- */
function setStatus(t,err){const s=$('status');s.textContent=t||'';s.className='status'+(err?' err':'')}
/* ---------- simpan online (Supabase): login, proyek, simpan/muat per baris ---------- */
// Isi dua baris ini dengan URL dan anon key dari Supabase (Project Settings > API).
// Kalau dikosongkan, aplikasi akan menanyakannya sekali lewat tombol Masuk.
const SB_URL='https://jllsrqrsdxgsgyvvlrtt.supabase.co',SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpsbHNycXJzZHhnc2d5dnZscnR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4NTAyOTEsImV4cCI6MjExMjQyNjI5MX0.KvrTNs7XVgg3OuCT3Ebe0sx6KhFbotJJwL45XHC87do';
const SB_VER='2.45.4';
const SYNC_KEY='rab-sync-v1',CFG_KEY='rab-supa';
let sb=null,sbP=null,SBUSER=null,CUR=null,SYNC={rows:{},meta:'',by:'',at:''},UNSAVED=0,SYNCBUSY=false;

function sbCfg(){
  let c={url:SB_URL,key:SB_KEY};
  if(!c.url||!c.key){try{const x=JSON.parse(localStorage.getItem(CFG_KEY)||'null');if(x&&x.url&&x.key)c=x}catch(e){}}
  return c.url&&c.key?c:null;
}
function sbBoot(){
  if(sbP)return sbP;
  const c=sbCfg();if(!c)return Promise.reject(new Error('Supabase belum dikonfigurasi'));
  sbP=new Promise((res,rej)=>{
    const go=()=>{try{
      sb=window.supabase.createClient(c.url,c.key,{auth:{persistSession:true,autoRefreshToken:true}});
      sb.auth.onAuthStateChange((_e,ses)=>{SBUSER=ses?ses.user:null;syncBadge()});
      sb.auth.getSession().then(({data})=>{SBUSER=data.session?data.session.user:null;syncBadge()});
      res(sb)}catch(e){rej(e)}};
    if(window.supabase&&window.supabase.createClient)return go();
    const sc=document.createElement('script');
    sc.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@'+SB_VER+'/dist/umd/supabase.js';
    sc.onload=go;sc.onerror=()=>rej(new Error('Pustaka Supabase gagal dimuat. Cek koneksi internet.'));
    document.head.appendChild(sc);
  });
  sbP.catch(()=>{sbP=null});
  return sbP;
}
function errMsg(e){
  const m=(e&&(e.message||e.error_description))||String(e);
  if(/failed to fetch|networkerror/i.test(m))return'Tidak bisa terhubung ke server. Cek koneksi internet.';
  if(e&&(e.code==='42501'||/row-level security/i.test(m)))return'Akses ditolak. Pastikan akun sudah didaftarkan sebagai anggota (jalankan bagian terakhir SQL).';
  return m;
}
function fmtT(x){try{return new Date(x).toLocaleString('id-ID',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}catch(e){return''}}
function who(){return SBUSER?(SBUSER.email||'?'):''}

/* --- bentuk data baris & deteksi perubahan (diff terhadap snapshot terakhir yang sinkron) --- */
function infoObj(){const o={};for(const[k]of INFO)if(S.info[k]!==undefined)o[k]=S.info[k];if(katUsed())o._kat=S.kat;return o}
function metaOf(loc,info,kat){const a=[loc,INFO.map(([k])=>info[k]==null?null:String(info[k]))];const c=cleanKat(kat);if(c.add.length||Object.keys(c.ren).length||c.del.length)a.push(c);return JSON.stringify(a)}
function metaSig(){return metaOf(S.loc,S.info,S.kat)}
function isBlank(r){return !r.head&&!String(r.text||'').trim()&&!String(r.vol||'').trim()&&r.price===null&&r.ref===null}
function rowRec(r,k){return{uid:r.uid,tab:k,pos:r.pos,head:!!r.head,text:r.text||'',ref:(k!=='cust'&&r.cid!==undefined)?r.cid:(r.ref===undefined?null:r.ref),unit:r.unit||'',vol:String(r.vol==null?'':r.vol),price:r.price===undefined?null:r.price}}
function rowSig(c){return JSON.stringify([c.tab,c.pos,c.head,c.text,c.ref,c.unit,c.vol,c.price])}
function hasDraft(){ // contoh bawaan yang belum diubah tidak dianggap draf
  const rs=allKeys().flatMap(k=>S.rows[k]).filter(r=>!isBlank(r));
  if(S.sample&&rs.every(r=>r._code!==undefined&&r.text===r._code))return false;
  return rs.length>0;
}
function diff(){
  const up=[],seen=new Set();
  for(const k of allKeys())for(const r of S.rows[k]){
    if(isBlank(r))continue;
    const rec=rowRec(r,k),sig=rowSig(rec);seen.add(r.uid);
    if(SYNC.rows[r.uid]!==sig)up.push({rec,sig});
  }
  const del=Object.keys(SYNC.rows).filter(u=>!seen.has(u));
  return{up,del,meta:metaSig()!==SYNC.meta};
}
function persistSync(){try{localStorage.setItem(SYNC_KEY,JSON.stringify(CUR?{pid:CUR.id,name:CUR.name,sync:SYNC}:null))}catch(e){}}
function restoreSync(had){
  try{const d=JSON.parse(localStorage.getItem(SYNC_KEY)||'null');
    // tanpa draf lokal, snapshot tidak berarti (bisa memicu penghapusan massal)
    if(had&&d&&d.pid&&d.sync&&d.sync.rows){CUR={id:d.pid,name:d.name||'Proyek'};SYNC=d.sync}
  }catch(e){}
}
function syncBadge(){UNSAVED=0;if(CUR){const d=diff();UNSAVED=d.up.length+d.del.length+(d.meta?1:0)}try{rtSync()}catch(e){}syncUI()}
function syncUI(){
  const acc=$('acc');if(!acc)return;
  acc.textContent=SBUSER?who().split('@')[0]:'Masuk';
  const pn=CUR?CUR.name:'';$('proj').textContent=CUR?'Proyek: '+(pn.length>18?pn.slice(0,17)+'…':pn):'Proyek';
  let t='';
  if(!sbCfg())t='Simpan online belum diaktifkan. Data hanya tersimpan di peramban ini.';
  else if(!SBUSER)t='Belum masuk. Data hanya tersimpan di peramban ini.';
  else if(!CUR)t='Masuk sebagai '+who()+'. Pilih atau buat proyek lewat tombol Proyek.';
  else{
    t='Proyek '+pn+' · masuk sebagai '+who()+' · '+(UNSAVED?UNSAVED+' perubahan belum disimpan':'semua perubahan tersimpan');
    if(SYNC.at)t+=' · versi online terakhir oleh '+(SYNC.by||'?')+', '+fmtT(SYNC.at);
    t+=RTOK?' · realtime aktif':' · realtime belum tersambung';
  }
  const st=$('syncst');st.textContent=t;st.className='status'+(UNSAVED?' warn':'');
}

/* --- dialog serbaguna (memakai gaya dialog yang sudah ada) --- */
function sDlg(o){return new Promise(res=>{
  const bg=$('sbg'),body=$('sbb'),acts=$('sba');
  $('sbt').textContent=o.title;bg.querySelector('.dlg').classList.remove('wide');$('sbp').textContent=o.text||'';body.textContent='';acts.textContent='';
  let done=false;
  const kd=e=>{if(e.key==='Escape'){e.stopPropagation();close(null)}};
  function close(v){if(done)return;done=true;bg.classList.remove('show');bg.setAttribute('aria-hidden','true');bg.onclick=null;document.removeEventListener('keydown',kd,true);res(v)}
  document.addEventListener('keydown',kd,true);
  bg.onclick=e=>{if(e.target===bg)close(null)};
  if(o.body)o.body(body,close);
  (o.buttons||[]).forEach(b=>{
    const x=document.createElement('button');x.type='button';x.className='btn'+(b.ghost?' ghost':'');x.textContent=b.label;
    x.onclick=async()=>{x.disabled=true;let r;try{r=b.fn?await b.fn():undefined}catch(e){r=false}x.disabled=false;if(r===false)return;close(b.value===undefined?true:b.value)};
    acts.appendChild(x);
  });
  bg.classList.add('show');bg.setAttribute('aria-hidden','false');
  const f=body.querySelector('input');if(f)setTimeout(()=>f.focus(),60);
})}
function fld(parent,label,type,ac,ph){
  const w=document.createElement('label');w.className='dfld';w.appendChild(document.createTextNode(label));
  const i=document.createElement('input');i.type=type||'text';i.autocomplete=ac||'off';i.placeholder=ph||'';
  w.appendChild(i);parent.appendChild(w);return i;
}
function confirmDlg(title,text,okLabel){return sDlg({title,text,buttons:[{label:'Batal',ghost:true,value:false},{label:okLabel||'Lanjut',value:true}]}).then(v=>v===true)}

/* --- login --- */
async function loginDlg(){
  const c=sbCfg();let uI,kI,eI,pI,er;
  const ok=await sDlg({title:'Masuk',text:c?'Pakai email dan kata sandi yang didaftarkan untuk tim.':'Isi sekali: alamat proyek Supabase, lalu email dan kata sandi.',
    body:b=>{
      if(!c){uI=fld(b,'URL Supabase','text','off','https://xxxx.supabase.co');kI=fld(b,'Anon / publishable key','text','off','')}
      eI=fld(b,'Email','email','username');pI=fld(b,'Kata sandi','password','current-password');
      er=document.createElement('div');er.className='derr';b.appendChild(er);
      pI.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('sba').lastChild.click()}});
    },
    buttons:[{label:'Batal',ghost:true,value:false},{label:'Masuk',fn:async()=>{
      er.textContent='';
      try{
        if(!c){
          const url=uI.value.trim().replace(/\/+$/,''),key=kI.value.trim();
          if(!/^https:\/\/[^\s/]+\.[^\s/]+/.test(url)||!key){er.textContent='URL (https://…) dan key wajib diisi.';return false}
          localStorage.setItem(CFG_KEY,JSON.stringify({url,key}));
        }
        if(!eI.value.trim()||!pI.value){er.textContent='Email dan kata sandi wajib diisi.';return false}
        await sbBoot();
        const{error}=await sb.auth.signInWithPassword({email:eI.value.trim(),password:pI.value});
        if(error){er.textContent=/invalid login/i.test(error.message)?'Email atau kata sandi salah.':errMsg(error);return false}
        const{data:m,error:e2}=await sb.from('members').select('user_id').limit(1);
        if(e2||!m||!m.length){await sb.auth.signOut();er.textContent='Akun ini belum terdaftar sebagai anggota. Minta admin menjalankan bagian terakhir SQL.';return false}
        const{data:s}=await sb.auth.getSession();SBUSER=s.session?s.session.user:null;
      }catch(e){if(!c)try{localStorage.removeItem(CFG_KEY)}catch(x){}sbP=null;er.textContent=errMsg(e);return false}
    }}]});
  syncBadge();
  return ok===true;
}
async function acctDlg(){
  const r=await sDlg({title:'Akun',text:'Masuk sebagai '+who()+'.',buttons:[{label:'Tutup',ghost:true,value:null},{label:'Keluar',value:'out'}]});
  if(r==='out'){try{await sb.auth.signOut()}catch(e){}SBUSER=null;setStatus('Sudah keluar. Draf di peramban ini tetap ada.');syncBadge()}
}
async function need(needProj){
  if(!sbCfg()){return await loginDlg()?need(needProj):false}
  try{await sbBoot()}catch(e){setStatus(errMsg(e),true);return false}
  if(!SBUSER){const{data}=await sb.auth.getSession();SBUSER=data.session?data.session.user:null}
  if(!SBUSER){return await loginDlg()?need(needProj):false}
  if(needProj&&!CUR){await projectsDlg();return false}
  return true;
}

/* --- proyek --- */
async function projectsDlg(){
  if(!await need(false))return;
  let list;
  try{const{data,error}=await sb.from('projects').select('id,name,updated_at,updated_by_email,created_by').order('updated_at',{ascending:false});if(error)throw error;list=data||[]}
  catch(e){setStatus('Gagal mengambil daftar proyek: '+errMsg(e),true);return}
  const r=await sDlg({title:'Proyek RAB',text:list.length?'Pilih proyek untuk dimuat dari online.':'Belum ada proyek. Buat proyek pertama.',
    body:(b,close)=>{
      const box=document.createElement('div');box.className='plist';
      list.forEach(p=>{
        const x=document.createElement('button');x.type='button';x.className='pitem';
        const n=document.createElement('b');n.textContent=p.name+(CUR&&CUR.id===p.id?'  (sedang dibuka)':'');
        const m=document.createElement('small');m.textContent='Terakhir: '+(p.updated_by_email||'?')+', '+fmtT(p.updated_at);
        x.append(n,m);x.onclick=()=>close({open:p.id});x.style.flex='1';
        const rw=document.createElement('div');rw.style.cssText='display:flex;gap:6px';rw.appendChild(x);
        if(SBUSER){const dd=document.createElement('button');dd.type='button';dd.className='btn ghost';dd.textContent='Hapus';dd.onclick=()=>close({del:p});rw.appendChild(dd)}
        box.appendChild(rw);
      });
      b.appendChild(box);
    },
    buttons:[{label:'Tutup',ghost:true,value:null},{label:'+ Proyek baru',value:'new'}]});
  if(r==='new')await newProjectDlg();
  else if(r&&r.open)await openProject(r.open);
  else if(r&&r.del)await delProject(r.del);
}
async function newProjectDlg(){
  let nI,cb,er,created=false;
  await sDlg({title:'Proyek baru',text:'Beri nama proyek, mis. Kab. Kediri.',
    body:b=>{
      nI=fld(b,'Nama proyek','text','off','');nI.maxLength=120;
      const w=document.createElement('label');w.className='dchk';cb=document.createElement('input');cb.type='checkbox';
      cb.checked=!CUR;w.append(cb,document.createTextNode('Mulai dari isian yang sedang tampil'));b.appendChild(w);
      er=document.createElement('div');er.className='derr';b.appendChild(er);
    },
    buttons:[{label:'Batal',ghost:true,value:false},{label:'Buat',fn:async()=>{
      er.textContent='';const name=nI.value.trim();if(!name){er.textContent='Nama proyek wajib diisi.';return false}
      const copy=cb.checked;
      if(!copy&&CUR&&UNSAVED){er.textContent='Proyek yang sedang dibuka punya perubahan belum disimpan. Simpan dulu, atau centang "Mulai dari isian yang sedang tampil".';return false}
      try{
        const{data,error}=await sb.from('projects').insert({name,loc:S.loc,info:copy?infoObj():{}}).select('id,name').single();
        if(error)throw error;
        CUR={id:data.id,name:data.name};SYNC={rows:{},meta:'',by:'',at:''};
        if(copy){for(const k of allKeys())S.rows[k].forEach(r=>{r.uid=newUid()})}
        else{S.kat=cleanKat();S.rows={str:[mkRow(),mkRow(),mkRow()],ars:[mkRow(),mkRow(),mkRow()],mep:[mkRow(),mkRow(),mkRow()],cust:[]};S.info={};S.tab='str'}
        S.sample=false;$('loc').value=S.loc;regCustom();render();save();persistSync();created=true;
      }catch(e){er.textContent=errMsg(e);return false}
    }}]});
  if(created)await doSave();
}

/* --- muat --- */
async function fetchRows(pid){
  const out=[];
  for(let from=0;;from+=1000){
    const{data,error}=await sb.from('rab_rows').select('*').eq('project_id',pid).order('pos').order('uid').range(from,from+999);
    if(error)throw error;out.push(...data);if(data.length<1000)break;
  }
  return out;
}
function applyRemote(p,rows){
  S.loc=Math.min(Math.max(+p.loc||0,0),LOCS.length-1);
  S.info={};const inf=p.info||{};for(const[k]of INFO){if(inf[k]!==null&&inf[k]!==undefined)S.info[k]=String(inf[k])}
  if(Array.isArray(inf._custom)&&inf._custom.length&&!rows.some(x=>x.tab==='cust'))LEG=inf._custom;
  S.kat=cleanKat(inf._kat);
  const by={};for(const k of allKeys())by[k]=[];
  for(const x of rows)lastPos=Math.max(lastPos,Number(x.pos)||0);
  for(const x of rows){
    if(!by[x.tab])continue;
    const o={uid:x.uid,pos:Number(x.pos),text:x.text||'',ref:x.ref===null?null:Number(x.ref),unit:x.unit||'',vol:x.vol||'',price:x.price===null?null:Number(x.price)};
    if(x.tab!=='cust'&&o.ref!==null&&o.ref>=1e6){o.cid=o.ref;o.ref=null}else if(!LEG&&x.tab!=='cust'&&o.ref!==null&&ITEMS&&N0&&o.ref>=N0)o.ref=null;
    if(x.head)o.head=true;
    by[x.tab].push(mkRow(o));
  }
  SYNC={rows:{},meta:'',by:p.updated_by_email||'',at:p.updated_at||''};
  for(const k of allKeys())for(const r of by[k])SYNC.rows[r.uid]=rowSig(rowRec(r,k));
  for(const k of katKeys())if(!by[k].length)by[k].push(mkRow());
  S.rows=by;S.sample=false;SYNC.meta=metaSig();regCustom();
  $('loc').value=S.loc;render();save();persistSync();syncBadge();
}
async function openProject(id){
  if(!await need(false))return;
  const dirty=CUR&&CUR.id===id?UNSAVED>0:(CUR?UNSAVED>0:hasDraft());
  if(dirty&&!await confirmDlg('Ganti isian di layar?',CUR&&CUR.id===id?'Ada perubahan yang belum disimpan. Memuat versi online akan membuangnya.':'Isian yang sedang tampil (belum disimpan online) akan diganti dengan proyek yang dipilih.','Buang dan muat'))return;
  setStatus('Memuat dari online…');
  try{
    const{data:p,error}=await sb.from('projects').select('*').eq('id',id).single();if(error)throw error;
    const rows=await fetchRows(id);
    CUR={id:p.id,name:p.name};applyRemote(p,rows);
    setStatus('Dimuat: '+p.name+' ('+rows.length+' baris).');
  }catch(e){setStatus('Gagal memuat: '+errMsg(e),true)}
}
async function doLoad(){
  if(!await need(false))return;
  if(!CUR){await projectsDlg();return}
  await openProject(CUR.id);
}

/* --- simpan (hanya baris yang berubah, dikirim sebagai upsert per baris) --- */
async function doSave(){
  if(SYNCBUSY)return;
  if(!await need(true))return;
  const d=diff();
  if(!d.up.length&&!d.del.length&&!d.meta){setStatus('Tidak ada perubahan untuk disimpan.');return}
  if(d.del.length>=20&&!await confirmDlg('Hapus '+d.del.length+' baris online?','Simpan akan menghapus '+d.del.length+' baris dari versi online proyek ini. Lanjutkan?','Ya, simpan'))return;
  SYNCBUSY=true;const b=$('sv');b.disabled=true;b.textContent='Menyimpan…';setStatus('Menyimpan ke online…');
  try{
    const pid=CUR.id;
    for(let i=0;i<d.up.length;i+=200){
      const ch=d.up.slice(i,i+200);
      const{error}=await sb.from('rab_rows').upsert(ch.map(x=>Object.assign({project_id:pid},x.rec)),{onConflict:'uid'});
      if(error)throw error;
      ch.forEach(x=>{SYNC.rows[x.rec.uid]=x.sig});
    }
    for(let i=0;i<d.del.length;i+=100){
      const ch=d.del.slice(i,i+100);
      const{error}=await sb.from('rab_rows').delete().eq('project_id',pid).in('uid',ch);
      if(error)throw error;
      ch.forEach(u=>{delete SYNC.rows[u]});
    }
    // info/wilayah hanya dikirim kalau memang berubah, supaya tidak menimpa edit orang lain
    const patch=(d.meta||MIGR)?{info:infoObj(),loc:S.loc}:{updated_at:new Date().toISOString()};
    const{data,error}=await sb.from('projects').update(patch).eq('id',pid).select('updated_by_email,updated_at').single();
    if(error)throw error;
    if(d.meta)SYNC.meta=metaSig();MIGR=false;
    SYNC.by=data.updated_by_email||who();SYNC.at=data.updated_at;
    setStatus('Tersimpan online: '+d.up.length+' baris diperbarui, '+d.del.length+' dihapus. Tekan Muat untuk mengambil perubahan rekan.');
  }catch(e){setStatus('Gagal menyimpan: '+errMsg(e)+' (yang sudah terkirim tidak hilang; coba Simpan lagi)',true)}
  finally{SYNCBUSY=false;b.disabled=false;b.textContent='Simpan';persistSync();syncBadge()}
}

function initSync(had){
  restoreSync(had);
  $('acc').addEventListener('click',()=>{SBUSER?acctDlg():need(false)});
  $('proj').addEventListener('click',projectsDlg);
  $('sv').addEventListener('click',doSave);
  $('ld').addEventListener('click',doLoad);
  window.addEventListener('beforeunload',e=>{if(UNSAVED){e.preventDefault();e.returnValue=''}});
  if(sbCfg())sbBoot().catch(()=>{});
  initRT();syncBadge();
}

/* ---------- item baru: harga langsung / analisa / salinan blok; tersimpan sebagai baris tab 'cust' ---------- */
let N0=0,REGP=Promise.resolve(),RT=null,CIDX={},NMAXM=null,MC=0,LEG=null,MIGR=false;
function ikkRatios(){if(RT)return RT;const rs=[[],[],[],[],[],[]];
  for(const k in AH.u){const p=AH.u[k][4],s=AH.u[k][5];if(p&&p.length===6&&p[0]>=1e6&&p.every(x=>x>0)&&s.every(x=>/Eskalasi IKK/.test(x||'')))p.forEach((x,j)=>rs[j].push(x/p[0]))}
  return RT=rs.map(a=>{a.sort((x,y)=>x-y);return a.length?a[a.length>>1]:1})}
function CUs(){return S.rows.cust.map(r=>{try{const d=JSON.parse(r.vol);d.id=r.ref;return d}catch(e){return null}}).filter(Boolean)}
function newId(){return 1000000+Math.floor(Math.random()*2e9)}
function nativeMaxM(){if(NMAXM===null){NMAXM=0;for(const k in AH.u){const m=/^M\.(\d+)$/.exec(AH.u[k][2]||'');if(m)NMAXM=Math.max(NMAXM,+m[1])}}return NMAXM}
function stdBlock(code){return AH.b[code].r.every(r=>r[0]==='c'||r[1]===0||/^(No|[A-F])$/.test(r[2].B||'')||(!r[2].B&&String(r[2].G||'').startsWith('JUMLAH')))}
function xrefBlock(code){const b=AH.b[code],lo=b.s,hi=b.s+b.r[b.r.length-1][1];
  return b.r.some(r=>r[0]==='r'&&Object.values(r[2]).some(v=>typeof v==='string'&&v[0]==='='&&[...v.matchAll(/\$?[A-Z]{1,2}\$?(\d+)/g)].some(m=>+m[1]<lo||+m[1]>hi)))}
function parseBlock(code){
  const comp=[];let sec='A',oh=0.1;
  for(const r of AH.b[code].r){if(r[0]==='c')comp.push([sec,r[3],r[4]]);else{const B=r[2].B;if(/^[ABC]$/.test(B||''))sec=B;if(B==='E'&&typeof r[2].G==='number')oh=r[2].G}}
  return{comp,oh,std:stdBlock(code)};
}
function cBlock(c,s){ // templat standar (sama dengan blok asli)
  const rows=[],T={A:'TENAGA KERJA',B:'BAHAN',C:'ALAT'},sums={},R=n=>s+n;let i=0;
  rows.push(['r',i++,{B:c.code,C:c.name,K:'item baru'}]);
  rows.push(['r',i++,{B:'No',C:'Uraian',D:'Kode',E:'Satuan',F:'Koefisien',G:'Harga Satuan\n(Rp)',H:'Jumlah Harga\n(Rp)'}]);
  for(const sec of 'ABC'){
    rows.push(['r',i++,{B:sec,C:sec==='C'?'PERALATAN':T[sec]}]);const a=i;let n=0;
    c.comp.filter(x=>x[0]===sec).forEach(x=>rows.push(['c',i++,++n,x[1],x[2]]));
    rows.push(['r',i,{G:'JUMLAH HARGA '+T[sec],H:n?`=SUM(H${R(a)}:H${R(i-1)})`:0}]);sums[sec]=R(i++);
  }
  const D=i++,E=i++,F=i++;
  rows.push(['r',D,{B:'D',C:'Jumlah Harga Tenaga Kerja, Bahan, dan Peralatan (A+B+C)',H:`=H${sums.A}+H${sums.B}+H${sums.C}`}]);
  rows.push(['r',E,{B:'E',C:'Biaya Umum dan Keuntungan (10% - 15%) x D',G:c.oh,H:`=H${R(D)}*G${R(E)}`}]);
  rows.push(['r',F,{B:'F',C:'Harga Satuan Pekerjaan (D+E)',H:`=SUM(H${R(D)}:H${R(E)})`}]);
  rows[0][2].I=`=ROUNDDOWN(H${R(F)},0)`;return{s,r:rows};
}
function cBlockClone(c,s){ // salin blok asli apa adanya; hanya nama/koefisien komponen yang diganti
  const P=AH.b[c.parent],off=s-P.s;let q=0;
  return{s,r:P.r.map(rec=>{
    if(rec[0]==='c'){const o=c.ov[q++]||[rec[3],rec[4]];return['c',rec[1],rec[2],o[0],o[1]]}
    const x={};for(const col in rec[2]){const v=rec[2][col];x[col]=(typeof v==='string'&&v[0]==='=')?shiftRef(v,off):v}
    if(rec[1]===0){x.B=c.code;x.C=c.name;x.K='item baru'}else if(x.B==='E'&&typeof x.G==='number')x.G=c.oh;
    return['r',rec[1],x]})};
}
function addMat(name,unit,base){
  const rt=ikkRatios();
  AH.u[name.toLowerCase()]=[name,null,'M.'+(++MC),unit,rt.map(x=>Math.round(base*x)),rt.map((x,j)=>j?'Eskalasi IKK thd Kota Surabaya':'Item baru: harga dasar Kota Surabaya')];
}
function cPrices(c,k){
  if(c.k==='p'){addMat(c.name,c.unit,c.base);delete AH.b[c.code];return AH.u[c.name.toLowerCase()][4].slice()}
  (c.mats||[]).forEach(m=>addMat(m.name,m.unit,m.base));
  const b=AH.b[c.code]=c.k==='c'?cBlockClone(c,900000+k*1000):cBlock(c,900000+k*1000);
  return[0,1,2,3,4,5].map(j=>{const cells={};
    for(const rec of b.r){const o=b.s+rec[1];
      if(rec[0]==='c'){const u=AH.u[rec[3].toLowerCase()];cells['C'+o]=rec[3];cells['F'+o]=rec[4];cells['G'+o]=u&&u[4][j]!=null?u[4][j]:0;cells['H'+o]='=F'+o+'*G'+o}
      else for(const x in rec[2])cells[x+o]=rec[2][x]}
    return evalBlock(cells,null,j)('I',b.s)});
}
function fixRefs(){for(const k of katKeys())for(const r of S.rows[k])if(r.cid!==undefined){const i=CIDX[r.cid];r.ref=i===undefined?null:i}}
function regCustom(){
  if(!ITEMS)return;
  if(LEG){const L=LEG;LEG=null;MIGR=true;L.forEach((d,k)=>{const id=newId();S.rows.cust.push(mkRow({text:d.name,unit:d.unit,ref:id,vol:JSON.stringify(Object.assign({k:'a'},d))}));
    for(const t of katKeys())S.rows[t].forEach(r=>{if(r.ref===N0+k){r.cid=id}})})}
  ITEMS.length=N0;CIDX={};const L=CUs();
  L.forEach((c,k)=>{CIDX[c.id]=N0+k;ITEMS.push([c.code,c.name,c.unit,null,null,null,null,null,null])});
  buildIndex();fixRefs();
  REGP=loadAhsp().then(()=>{MC=nativeMaxM();L.forEach((c,k)=>{ITEMS[N0+k]=[c.code,c.name,c.unit].concat(cPrices(c,k))});buildIndex();render()}).catch(()=>{});
}
function nextCode(parent){
  const taken=new Set(ITEMS.map(i=>i[0]));
  if(parent){const base=parent.replace(/[a-z]+$/,'');for(const L of 'abcdefghijklmnopqrstuvwxyz')if(!taken.has(base+L))return base+L;return null}
  for(let n=1;;n++)if(!taken.has('X.'+n))return 'X.'+n;
}
function cf(v){if(typeof v==='number')return isFinite(v)?v:null;const n=parseFloat(String(v==null?'':v).trim().replace(',','.'));return isFinite(n)?n:null}
async function newItemDlg(row){
  await loadAhsp();await REGP;
  const edit=row.cid!==undefined?CUs().find(c=>c.id===row.cid):null;
  const mk=(t,p)=>Object.assign(document.createElement(t),p||{});
  const known=n=>!!AH.u[String(n).trim().toLowerCase()];
  const own=n=>!!edit&&(edit.mats||[]).some(m=>m.name.toLowerCase()===String(n).trim().toLowerCase());
  const ext0=n=>n.trim()&&(!known(n)||own(n));
  let D={k:'a',parent:null,oh:0.1},W=[['A','','','',''],['B','','','','']],er,nm,un,ohI,bsI,cw,sr,sd,armed=false,hint;
  const fillOwn=x=>{const m=edit&&(edit.mats||[]).find(m=>m.name.toLowerCase()===x[1].toLowerCase());if(m){x[3]=m.unit;x[4]=String(m.base)}return x};
  if(edit){D={k:edit.k,parent:edit.parent||null,oh:edit.oh};
    if(edit.k==='a')W=edit.comp.map(x=>fillOwn([x[0],x[1],String(x[2]),'','']));
    else if(edit.k==='c')W=parseBlock(edit.parent).comp.map((x,i)=>{const o=edit.ov[i]||[x[1],x[2]];return fillOwn([x[0],o[0],String(o[1]),'',''])})}
  function paint(){
    ohI.parentNode.style.display=D.k==='p'?'none':'';bsI.parentNode.style.display=D.k==='p'?'':'none';cw.style.display=D.k==='p'?'none':'';
    cw.textContent='';
    W.forEach((x,i)=>{
      const w=mk('div',{className:'crow'});let sel;
      if(D.k==='c')sel=mk('div',{textContent:x[0]==='A'?'A Upah':x[0]==='B'?'B Bahan':'C Alat'});
      else{sel=mk('select');for(const s of 'ABC')sel.add(new Option(s==='A'?'A Upah':s==='B'?'B Bahan':'C Alat',s));sel.value=x[0];sel.onchange=()=>{x[0]=sel.value}}
      const n=mk('input',{value:x[1],placeholder:'Nama komponen (ketik untuk mencari)'});n.setAttribute('list','cdl');
      const k=mk('input',{value:x[2],placeholder:'Koefisien',inputMode:'decimal'});k.oninput=()=>{x[2]=k.value};
      const d=mk('button',{type:'button',textContent:'×',className:'btn ghost'});d.onclick=()=>{W.splice(i,1);paint()};if(D.k==='c')d.style.visibility='hidden';
      const ex=mk('div',{className:'cext'}),u=mk('input',{value:x[3]||'',placeholder:'Satuan'}),p=mk('input',{value:x[4]||'',placeholder:'Harga dasar Surabaya (Rp)',inputMode:'decimal'});
      u.oninput=()=>{x[3]=u.value};p.oninput=()=>{x[4]=p.value};
      const lab=mk('span');ex.append(lab,u,p);
      const show=()=>{const nn=x[1].trim(),nw=nn&&!known(nn)||own(nn);ex.style.display=nn?'flex':'none';u.style.display=p.style.display=nw?'':'none';
        lab.textContent=nw?'Bahan baru:':(nn?'Harga mengikuti data. Untuk harga berbeda, ubah namanya (mis. tambah merek) lalu isi harga.':'')};
      n.oninput=()=>{x[1]=n.value;show()};show();
      w.append(sel,n,k,d,ex);cw.appendChild(w);
    });
    addB.style.display=D.k==='a'?'':'none';
  }
  function pick(it,i){
    if(AH.b[it[0]]&&xrefBlock(it[0])){sr.textContent='';hint.textContent='Item "'+it[1]+'" memakai rumus yang bergantung pada item lain, jadi belum bisa diturunkan. Pilih item serupa lainnya atau mulai dari awal.';return}
    sr.textContent='';sd.value='';nm.value=it[1];un.value=it[2]||'';D.parent=it[0];
    if(AH.b[it[0]]){const pb=parseBlock(it[0]);D.k=pb.std?'a':'c';D.oh=pb.oh;ohI.value=String(Math.round(pb.oh*1000)/10);W=pb.comp.map(x=>[x[0],x[1],String(x[2]),'','']);
      hint.textContent=pb.std?'':'Item asal punya baris khusus (rumus/alat berfaktor). Bloknya disalin apa adanya; hanya nama dan koefisien komponen yang bisa diubah.'}
    else{D.k='p';hint.textContent='Item asal berharga langsung. Isi harga dasar Surabaya; wilayah lain mengikuti IKK.';bsI.value=it[3]!=null?String(it[3]):''}
    paint();
  }
  function find(){
    sr.textContent='';const q=sd.value.toLowerCase().split(/\s+/).filter(Boolean);if(!q.length)return;
    let n=0;for(let i=0;i<N0&&n<8;i++){const it=ITEMS[i];if(q.every(w=>SEARCH[i].includes(w))){n++;
      const b=mk('button',{type:'button',className:'pitem'});b.append(mk('b',{textContent:it[1]}),mk('small',{textContent:it[0]+' · '+(it[2]||'')+(AH.b[it[0]]?(xrefBlock(it[0])?' · tidak bisa diturunkan':''):' · harga langsung')}));b.onclick=()=>pick(it,i);sr.appendChild(b)}}
  }
  let addB;
  const buttons=[{label:'Batal',ghost:true,value:false}];
  if(edit)buttons.push({label:'Hapus item',ghost:true,fn:async()=>{
    if(!armed){armed=true;er.textContent='Klik "Hapus item" sekali lagi untuk konfirmasi. Baris yang memakainya akan kehilangan harga.';return false}
    S.rows.cust=S.rows.cust.filter(r=>r.ref!==edit.id);
    for(const t of katKeys())S.rows[t].forEach(r=>{if(r.cid===edit.id){delete r.cid;r.ref=null;r.price=null}});
    regCustom();await REGP;render();save();setStatus('Item baru '+edit.code+' dihapus.')}});
  buttons.push({label:edit?'Simpan perubahan':'Buat item',fn:async()=>{
    er.textContent='';armed=false;const name=nm.value.trim(),unit=un.value.trim(),key=name.toLowerCase();
    if(!name||!unit){er.textContent='Nama dan satuan wajib diisi.';return false}
    if(ITEMS.some((it,i)=>it[1].toLowerCase()===key&&!(edit&&i===CIDX[edit.id]))){er.textContent='Nama sudah dipakai item lain. Ubah sedikit namanya.';return false}
    if(D.k==='p'&&AH.u[key]&&!(edit&&edit.k==='p'&&edit.name.toLowerCase()===key)){er.textContent='Nama ini sudah dipakai sebagai upah/bahan di data. Ubah sedikit namanya.';return false}
    const def={k:D.k,name,unit};
    if(D.k==='p'){const b=parseNum(bsI.value);if(b===null||b<=0){er.textContent='Isi harga dasar Surabaya (> 0).';return false}def.base=b}
    else{
      const o=cf(ohI.value);if(o===null||o<0||o>100){er.textContent='Biaya umum & keuntungan harus 0-100%.';return false}
      def.oh=o/100;const cs=[],mats=[],seen=new Set();
      for(const x of W){const n=String(x[1]).trim();if(!n&&!String(x[2]).trim())continue;const kf=cf(x[2]);
        if(!n||kf===null||kf<=0){er.textContent='Setiap komponen perlu nama dan koefisien > 0.';return false}
        let nn=n;if(known(n)&&!own(n))nn=AH.u[n.toLowerCase()][0];
        else if(!seen.has(n.toLowerCase())){const pr=parseNum(x[4]),us=String(x[3]||'').trim();
          if(!us||pr===null||pr<=0){er.textContent='Bahan baru "'+n+'" perlu satuan dan harga dasar Surabaya.';return false}
          seen.add(n.toLowerCase());mats.push({name:n,unit:us,base:pr})}
        cs.push([x[0],nn,kf])}
      if(!cs.length&&D.k!=='c'){er.textContent='Isi minimal satu komponen.';return false}
      if(edit)for(const m of edit.mats||[])if(!seen.has(m.name.toLowerCase())&&CUs().some(c=>c.id!==edit.id&&(c.comp||c.ov||[]).some(x=>String(x[1]).toLowerCase()===m.name.toLowerCase())))mats.push(m);
      def.mats=mats;if(D.k==='a')def.comp=cs;else{def.parent=D.parent;def.ov=cs.map(x=>[x[1],x[2]])}
    }
    def.code=edit?edit.code:nextCode(D.parent);if(!def.code){er.textContent='Huruf turunan (a-z) sudah habis untuk kode ini.';return false}
    if(D.k==='c'||(D.k==='a'&&D.parent))def.parent=D.parent||undefined;
    if(edit){const pr=S.rows.cust.find(r=>r.ref===edit.id);pr.text=name;pr.unit=unit;pr.vol=JSON.stringify(def);
      for(const t of katKeys())S.rows[t].forEach(r=>{if(r.cid===edit.id){r.text=name;r.unit=unit}})}
    else{const id=newId();S.rows.cust.push(mkRow({text:name,unit,ref:id,vol:JSON.stringify(def)}));row.cid=id;row.text=name;row.unit=unit;row.price=null}
    S.sample=false;regCustom();await REGP;render();save();setStatus((edit?'Item baru diubah: ':'Item baru dibuat: ')+def.code+' '+name+'.')}});
  await sDlg({title:edit?'Ubah item baru '+edit.code:'Buat item baru',text:edit?'Ubah komponen atau harga, atau hapus item ini.':'Cari item serupa untuk disalin (kode otomatis ditambah huruf), atau mulai dari awal.',
    body:b=>{
      b.parentNode.classList.add('wide');
      if(!edit){
        sd=fld(b,'Cari item serupa (mis. lampu high bay)','text','off','ketik nama atau kode');sd.oninput=find;
        sr=mk('div',{className:'plist'});b.appendChild(sr);
        const z=mk('button',{type:'button',className:'btn ghost',textContent:'Dari awal: dengan analisa'});z.onclick=()=>{D={k:'a',parent:null,oh:0.1};W=[['A','','','',''],['B','','','','']];ohI.value='10';hint.textContent='';paint()};
        const z2=mk('button',{type:'button',className:'btn ghost',textContent:'Dari awal: harga langsung'});z2.onclick=()=>{D={k:'p',parent:null,oh:0.1};hint.textContent='Isi nama, satuan, dan harga dasar Surabaya.';paint()};
        const zw=mk('div');zw.style.cssText='display:flex;gap:8px;margin:8px 0;flex-wrap:wrap';zw.append(z,z2);b.appendChild(zw);
      }
      hint=mk('div',{className:'derr'});hint.style.color='var(--muted)';b.appendChild(hint);
      nm=fld(b,'Nama pekerjaan','text','off','');nm.value=edit?edit.name:(row.text||'');un=fld(b,'Satuan','text','off','');un.value=edit?edit.unit:(row.unit||'');
      ohI=fld(b,'Biaya umum & keuntungan (%)','text','off','');ohI.value=String(Math.round(D.oh*1000)/10);
      bsI=fld(b,'Harga dasar Surabaya (Rp)','text','off','');if(edit&&edit.k==='p')bsI.value=String(edit.base);
      const dl=mk('datalist',{id:'cdl'});for(const k in AH.u)dl.appendChild(mk('option',{value:AH.u[k][0]}));b.appendChild(dl);
      cw=mk('div');b.appendChild(cw);
      addB=mk('button',{type:'button',className:'btn ghost',textContent:'+ Komponen'});addB.onclick=()=>{W.push(['B','','','','']);paint()};b.appendChild(addB);
      er=mk('div',{className:'derr'});b.appendChild(er);paint();
    },buttons});
}

/* ---------- realtime, hapus proyek, riwayat ---------- */
let MT=null,MBUSY=false,RTCH=null,RTPID=null,RTOK=false;
function schedMerge(d){clearTimeout(MT);MT=setTimeout(mergeRemote,d||700)}
function remoteRow(x){
  const o={uid:x.uid,pos:Number(x.pos),text:x.text||'',ref:x.ref===null?null:Number(x.ref),unit:x.unit||'',vol:x.vol||'',price:x.price===null?null:Number(x.price)};
  if(x.tab!=='cust'&&o.ref!==null&&o.ref>=1e6){o.cid=o.ref;o.ref=null}
  if(x.head)o.head=true;return o;
}
async function mergeRemote(){
  if(!CUR||!SBUSER||MBUSY||SYNCBUSY)return;
  const a=document.activeElement,dlg=document.querySelector('.dlg-bg.show');
  if(dlg||(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&!a.closest('.dlg-bg')))return schedMerge(2000);
  MBUSY=true;
  try{
    const pid=CUR.id;
    const{data:p,error}=await sb.from('projects').select('*').eq('id',pid).maybeSingle();
    if(error)throw error;
    if(!p){CUR=null;SYNC={rows:{},meta:'',by:'',at:''};persistSync();setStatus('Proyek ini sudah dihapus oleh pembuatnya. Draf di layar tetap ada.',true);syncBadge();return}
    const rows=await fetchRows(pid);if(!CUR||CUR.id!==pid)return;
    let changed=false;
    // 1) info / wilayah / item baru
    const inf=p.info||{},loc=Math.min(Math.max(+p.loc||0,0),LOCS.length-1);
    const rmeta=metaOf(loc,inf,inf._kat);
    if(rmeta!==SYNC.meta){
      if(metaSig()===SYNC.meta){
        S.loc=loc;S.info={};for(const[k]of INFO)if(inf[k]!=null)S.info[k]=String(inf[k]);
        $('loc').value=S.loc;S.kat=cleanKat(inf._kat);SYNC.meta=metaSig();changed=true;
      }else{ // ada edit lokal: tetap ambil kategori baru milik rekan
        SYNC.meta=rmeta;const rk=cleanKat(inf._kat);
        for(const c of rk.add)if(!S.kat.del.includes(c.id)&&!S.kat.add.some(z=>z.id===c.id)){S.kat.add.push(c);changed=true}
      }
      for(const k of Object.keys(S.rows))if(k!=='cust'&&!katKeys().includes(k))delete S.rows[k];
      ensureRows();
    }
    // 2) baris
    const remote=new Map(rows.map(x=>[x.uid,x])),mine=new Map();
    for(const k of allKeys())S.rows[k].forEach(r=>mine.set(r.uid,[k,r]));
    for(const[uid,x]of remote){
      if(!S.rows[x.tab])continue;
      const nr=remoteRow(x);if(x.tab!=='cust'&&nr.ref!==null&&N0&&nr.ref>=N0)nr.ref=null;
      const sigR=rowSig(rowRec(nr,x.tab)),l=mine.get(uid);
      if(l){
        const[k,r]=l,was=SYNC.rows[uid];if(was===sigR)continue;
        if(rowSig(rowRec(r,k))===was){Object.assign(r,{pos:nr.pos,text:nr.text,ref:nr.ref,unit:nr.unit,vol:nr.vol,price:nr.price});if(nr.cid!==undefined)r.cid=nr.cid;else delete r.cid;if(nr.head)r.head=true;else delete r.head;changed=true}
        SYNC.rows[uid]=sigR;
      }else if(uid in SYNC.rows)SYNC.rows[uid]=sigR;
      else{S.rows[x.tab].push(mkRow(nr));SYNC.rows[uid]=sigR;changed=true}
    }
    for(const uid of Object.keys(SYNC.rows)){
      if(remote.has(uid))continue;const l=mine.get(uid);
      if(l){const[k,r]=l;if(rowSig(rowRec(r,k))===SYNC.rows[uid]||isBlank(r)){S.rows[k]=S.rows[k].filter(z=>z!==r);changed=true}}
      delete SYNC.rows[uid];
    }
    for(const k of allKeys())S.rows[k].sort((x,y)=>x.pos-y.pos);ensureRows();
    if(changed)regCustom();
    SYNC.by=p.updated_by_email||'';SYNC.at=p.updated_at||'';persistSync();
    if(changed){S.sample=false;render();save();setStatus('Diperbarui otomatis dari '+(SYNC.by||'rekan')+'.')}
    syncBadge();
  }catch(e){setStatus('Sinkron otomatis gagal: '+errMsg(e),true)}
  finally{MBUSY=false}
}
function rtSync(){
  const want=(CUR&&SBUSER&&sb)?CUR.id:null;if(want===RTPID)return;
  if(RTCH){try{sb.removeChannel(RTCH)}catch(e){}RTCH=null;RTOK=false}
  RTPID=want;if(!want)return;
  const h=()=>schedMerge();
  RTCH=sb.channel('rab-'+want)
    .on('postgres_changes',{event:'*',schema:'public',table:'rab_rows',filter:'project_id=eq.'+want},h)
    .on('postgres_changes',{event:'DELETE',schema:'public',table:'rab_rows'},h)
    .on('postgres_changes',{event:'*',schema:'public',table:'projects',filter:'id=eq.'+want},h)
    .subscribe(s=>{RTOK=s==='SUBSCRIBED';syncUI();if(RTOK)schedMerge(300)});
}
function initRT(){
  $('hist').addEventListener('click',histDlg);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&CUR&&SBUSER)schedMerge(500)});
}
async function delProject(p){
  let ti,er;
  const ok=await sDlg({title:'Hapus proyek?',text:'Proyek "'+p.name+'" beserta semua barisnya dihapus permanen dari online dan tidak bisa dikembalikan. Ketik nama proyek untuk melanjutkan.',
    body:b=>{ti=fld(b,'Nama proyek','text','off','');er=document.createElement('div');er.className='derr';b.appendChild(er)},
    buttons:[{label:'Batal',ghost:true,value:false},{label:'Hapus permanen',fn:async()=>{
      if(ti.value.trim()!==p.name.trim()){er.textContent='Nama tidak cocok.';return false}
      const{data,error}=await sb.from('projects').delete().eq('id',p.id).select('id');
      if(error){er.textContent=errMsg(error);return false}
      if(!data||!data.length){er.textContent='Ditolak database. Pastikan SQL izin hapus proyek sudah dijalankan.';return false}}}]});
  if(ok===true){
    if(CUR&&CUR.id===p.id){CUR=null;SYNC={rows:{},meta:'',by:'',at:''};persistSync()}
    setStatus('Proyek "'+p.name+'" dihapus.');syncBadge();await projectsDlg();
  }
}
const HF={text:'uraian',vol:'volume',unit:'satuan',price:'harga',head:'baris judul'};
function histText(g){
  const n=g.items.length,a=g.items[0],nm=o=>'“'+((o&&o.text)||'baris kosong')+'”',sh=v=>v===null||v===undefined||v===''?'kosong':String(v);
  if(g.t==='projects'){
    if(g.op==='INSERT')return'membuat proyek '+a.new_data.name;if(g.op==='DELETE')return'menghapus proyek '+a.old_data.name;
    const o=a.old_data,w=a.new_data,c=[];
    if(o.name!==w.name)c.push('nama');if(o.loc!==w.loc)c.push('wilayah');if(JSON.stringify(o.info)!==JSON.stringify(w.info))c.push('info proyek / item baru');
    return c.length?'mengubah '+c.join(', '):'menyimpan proyek';
  }
  const d=a.new_data||a.old_data,tb=' ('+katName(d.tab)+')';
  if(d.tab==='cust')return g.op==='INSERT'?'membuat item baru '+nm(a.new_data):g.op==='DELETE'?'menghapus item baru '+nm(a.old_data):'mengubah item baru '+nm(a.new_data);
  if(g.op==='INSERT')return n>1?'menambah '+n+' baris'+tb:'menambah baris '+nm(a.new_data)+tb;
  if(g.op==='DELETE')return n>1?'menghapus '+n+' baris'+tb:'menghapus baris '+nm(a.old_data)+tb;
  if(n>1)return'mengubah '+n+' baris'+tb;
  const c=[];for(const f in HF)if(sh(a.old_data[f])!==sh(a.new_data[f]))c.push(HF[f]+': '+sh(a.old_data[f])+' → '+sh(a.new_data[f]));
  return'mengubah baris '+nm(a.new_data)+tb+(c.length?' — '+c.join('; '):'');
}
async function histDlg(){
  if(!await need(true))return;
  let L;
  try{const{data,error}=await sb.from('rab_audit').select('at,user_email,table_name,op,old_data,new_data').eq('project_id',CUR.id).order('at',{ascending:false}).limit(500);if(error)throw error;L=data||[]}
  catch(e){setStatus('Gagal memuat riwayat: '+errMsg(e),true);return}
  const G=[];
  for(const a of L){const key=a.user_email+'|'+a.table_name+'|'+a.op,g=G[G.length-1];
    if(g&&g.key===key&&Math.abs(new Date(g.at)-new Date(a.at))<120000)g.items.push(a);else G.push({key,at:a.at,user:a.user_email,t:a.table_name,op:a.op,items:[a]})}
  await sDlg({title:'Riwayat perubahan: '+CUR.name,text:L.length?'Menampilkan sampai 500 catatan terakhir. Perubahan beruntun oleh orang yang sama digabung.':'Belum ada catatan.',
    body:b=>{b.parentNode.classList.add('wide');const box=document.createElement('div');box.className='hist';
      G.forEach(g=>{const d=document.createElement('div'),s=document.createElement('small');s.textContent=fmtT(g.at)+' · '+(g.user||'?');
        const t=document.createElement('span');t.textContent=histText(g);d.append(s,t);box.appendChild(d)});b.appendChild(box)},
    buttons:[{label:'Tutup',ghost:true,value:null}]});
}

function init(){
  const sel=$('loc');LOCS.forEach((L,i)=>{const o=document.createElement('option');o.value=i;o.textContent=L.name;sel.appendChild(o)});
  const had=load();sel.value=S.loc;
  if(!had){
    S.rows.str=[mkRow({text:'Pembuatan Pagar Sementara dari Kayu Tinggi 2 meter',vol:'48'}),mkRow({text:'Pemasangan Bekisting untuk Kolom (3 kali pakai)',vol:'36'})];
    S.rows.str.forEach(r=>{r._code=r.text});
    S.rows.ars=[mkRow()];S.rows.mep=[mkRow()];S.rows.str.push(mkRow());
  }
  sel.addEventListener('change',()=>{S.loc=+sel.value;hideSug();if(!S.info.lokasi||LOCS.some(L=>L.name===S.info.lokasi))S.info.lokasi=undefined;render();save()});
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#katmenu,#katmore'))closeKatMenu()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('katmenu')){closeKatMenu();$('katmore').focus()}});
  window.addEventListener('resize',closeKatMenu);window.addEventListener('scroll',closeKatMenu,true);
  $('tabs').addEventListener('click',e=>{if(e.target.closest('#katmore')){openKatMenu();return}const t=e.target.closest('.tab');if(!t)return;if(t.id==='addkat'){addKat();return}S.tab=t.dataset.tab;hideSug();render();save()});
  $('add1').addEventListener('click',()=>{const r=mkRow();S.rows[S.tab].push(r);renderRows(r.id);save()});
  $('addh').addEventListener('click',()=>{const r=mkRow({head:true});S.rows[S.tab].push(r);renderRows(r.id);save()});
  $('add5').addEventListener('click',()=>{let r;for(let i=0;i<5;i++){r=mkRow();S.rows[S.tab].push(r)}renderRows(r.id);save()});
  let armed=false,tm=null;
  $('clear').addEventListener('click',()=>{
    const b=$('clear');
    if(!armed){armed=true;b.textContent='Yakin? Klik lagi untuk menghapus semua baris';tm=setTimeout(()=>{armed=false;b.textContent='Kosongkan'},3500);return}
    clearTimeout(tm);armed=false;b.textContent='Kosongkan';S.rows[S.tab]=[mkRow(),mkRow(),mkRow()];S.sample=false;render();save();
  });
  $('dismiss').addEventListener('click',()=>{S.sample=false;render();save()});
  $('dl').addEventListener('click',askExport);
  initSync(had);
  window.addEventListener('scroll',e=>{if(sugState&&!sug.contains(e.target))hideSug()},true);sug.addEventListener('mousedown',e=>e.preventDefault());
  window.addEventListener('resize',hideSug);
  render();
  setStatus('Memuat data harga…');
  getJson('data/harga.json').then(d=>{
    ITEMS=d;N0=d.length;buildIndex();regCustom();
    // hubungkan baris contoh / draf lama ke item berdasarkan uraian
    const byName=new Map(ITEMS.map((it,i)=>[it[1],i]));
    for(const k of katKeys())for(const r of S.rows[k]){if(r.ref===null&&r.price===null&&byName.has(r.text)){const i=byName.get(r.text);r.ref=i;r.unit=ITEMS[i][2]}}
    setStatus(ITEMS.length.toLocaleString('id-ID')+' pekerjaan siap dicari. Harga dari DHSP: Surabaya, Kediri, Malang, Tuban.');
    render();
  }).catch(()=>setStatus('Data harga tidak bisa dimuat. Pastikan data/harga.json ikut ter-upload, lalu muat ulang halaman.',true));
}
init();
})();
