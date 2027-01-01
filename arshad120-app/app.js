'use strict';
const KEY='arshad120', GAP=[0,1,2,4,8,16];
const SUB=[['زبان عمومی و تخصصی','shared',2],['آمار و روش تحقیق','shared',3],['روان‌شناسی شناختی','cog',4],['اصول علوم شناختی','cog',3],['مبانی علوم اعصاب','cog',2],['روان‌شناسی تربیتی','edu',4],['روان‌شناسی رشد','edu',3],['روان‌شناسی عمومی','edu',2]];
const TRACK={cog:'شناختی (شناور)',edu:'تربیتی',shared:'مشترک'};
const today=()=>new Date().toLocaleDateString('en-CA');
let S={start:today(),limit:60,subjects:SUB.map((s,i)=>({id:i,name:s[0],track:s[1],weight:s[2]})),cards:[],toc:[],done:{}};
try{S=JSON.parse(localStorage.getItem(KEY))||S}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){alert('ذخیره نشد؛ فضای مرورگر را بررسی کنید.')}};
const $=q=>document.querySelector(q), main=$('main');
const fa=n=>Number(n).toLocaleString('fa-IR');
const esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm=t=>String(t).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u064B-\u065F]/g,'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^\p{L}\p{N}]+/gu,' ').trim().toLowerCase();
const sub=id=>S.subjects[id];
const day=()=>Math.min(120,Math.max(1,Math.round((Date.parse(today())-Date.parse(S.start))/864e5)+1));
const dayTrack=()=>(day()-1)%3===2?'edu':'cog';

function queue(mode){
  const d=day(), t=dayTrack();
  const order=(a,b)=>(b.weak-a.weak)||(sub(b.sid).weight-sub(a.sid).weight)||(a.due-b.due);
  if(mode==='weak')return S.cards.filter(c=>c.weak).sort(order);
  if(mode==='heavy')return S.cards.filter(c=>sub(c.sid).weight>=3).sort(order);
  if(mode==='all')return [...S.cards].sort(order);
  const left=Math.max(0,S.limit-(S.done[today()]||[]).length);
  return S.cards.filter(c=>{
    const tr=sub(c.sid).track;
    if(c.due>d||(tr!==t&&tr!=='shared')||c.last===d)return false;
    // مشترک‌های تازه‌مرورشده تکرار نمی‌شوند، مگر ضعیف باشند
    return !(tr==='shared'&&!c.weak&&c.last&&d-c.last<=2);
  }).sort(order).slice(0,left);
}

let tab='home', q=[], shown=false;
const TABS={home:'امروز',import:'ورود سؤال',toc:'فهرست کتاب',set:'تنظیمات'};
function render(){
  document.body.className=dayTrack();
  $('nav').innerHTML=Object.entries(TABS).map(([k,v])=>`<button data-tab="${k}" class="${k===tab?'on':''}">${v}</button>`).join('');
  main.innerHTML=VIEW[tab]();
}
const options=()=>S.subjects.map(s=>`<option value="${s.id}">${s.name}</option>`).join('');
const VIEW={
home(){
  const n=queue().length;
  return `<h1>روز ${fa(day())} از ۱۲۰</h1><div>روز ${TRACK[dayTrack()]}؛ ${fa(n)} کارت در صف</div><progress max="120" value="${day()}"></progress>
  <div class="row"><button class="p" data-go="due">شروع مرور امروز</button></div>
  <div class="row"><button data-go="weak">فقط بلد نیستم‌ها</button><button data-go="heavy">ضریب بالاها</button><button data-go="all">مرور جمع‌بندی</button></div>
  <h2>خانه‌های Leitner</h2><div class="slots">${[1,2,3,4,5].map(b=>`<div>${fa(S.cards.filter(c=>c.box===b).length)}<br><small>خانه ${fa(b)}</small></div>`).join('')}</div>
  <h2>تسلط (خانه ۴ و ۵)</h2>${[...S.subjects].sort((a,b)=>b.weight-a.weight).map(s=>{const c=S.cards.filter(x=>x.sid===s.id),m=c.filter(x=>x.box>=4).length;return `<div><small>${s.name}، ضریب ${fa(s.weight)}: ${fa(m)} از ${fa(c.length)}</small><progress max="${c.length||1}" value="${m}"></progress></div>`}).join('')}`;
},
review(){
  const c=q[0];
  if(!c)return `<div class="box">کارتی در این صف نمانده است.</div><button class="w p" data-tab="home">برگشت به امروز</button>`;
  return `<small>${fa(q.length)} کارت مانده | ${sub(c.sid).name} | خانه ${fa(c.box)} ${c.topic?'| '+esc(c.topic):''}</small><div class="box"><b>${esc(c.q)}</b></div>`+
  (shown?`<div class="box">${esc(c.a)}${c.ref?`\n<small>منبع: ${esc(c.ref)}</small>`:''}</div><div class="row"><button class="p" data-ans="yes">بلدم</button><button data-ans="no">بلد نیستم</button><button data-ans="again">دوباره بپرس</button></div>`:`<button class="w p" data-show>نمایش پاسخ</button>`);
},
import(){
  return `<h2>ورود پرسش و پاسخ</h2><small>قالب هر کارت (مبحث، درس و منبع اختیاری‌اند):</small><div class="box">س: متن سؤال
ج: متن پاسخ
مبحث: حافظه کاری
درس: روان‌شناسی شناختی
منبع: Sternberg، فصل ۶، ص ۱۵۰</div>
  <label>درس پیش‌فرض<select id="sid" class="w">${options()}</select></label><textarea id="raw" placeholder="خروجی AI را اینجا بچسبانید"></textarea><button class="w p" data-import>ساخت کارت‌ها</button>
  <h2>پرامپت استخراج برای AI</h2><div class="box">از سؤالات و پاسخ‌نامه زیر کارت مرور بساز. فقط با این قالب و بدون متن اضافه: «س:»، «ج:»، «مبحث:»، «درس:»، «منبع:». بین کارت‌ها یک خط خالی بگذار. اگر منبع را مطمئن نیستی خالی بگذار.</div>`;
},
toc(){
  return `<h2>نگاشت فهرست کتاب</h2><small>هر خط: فصل | مبحث | صفحات. متن فهرست را از عکس آن (با OCR گوشی) کپی کنید.</small>
  <label>درس<select id="sid" class="w">${options()}</select></label><input id="book" class="w" placeholder="نام کتاب"><textarea id="raw" placeholder="فصل ۶ | حافظه کاری | ۱۴۰-۱۷۰"></textarea><button class="w p" data-toc>افزودن فهرست</button>
  ${S.toc.map(t=>{const n=S.cards.filter(c=>c.toc===t.id).length;return `<div class="box"><b>${esc(t.chapter)}: ${esc(t.topic)}</b>\n<small>${esc(t.book)}، ص ${esc(t.pages)} | ${fa(n)} سؤال | ${n>=3?'اولویت بالا':n?'اولویت متوسط':'بدون سؤال؛ فعلاً کم‌اهمیت'}</small></div>`}).join('')}`;
},
set(){
  return `<h2>تنظیمات</h2><label>تاریخ روز اول<input type="date" class="w" data-set="start" value="${S.start}"></label><label>سقف کارت روزانه<input type="number" min="1" class="w" data-set="limit" value="${S.limit}"></label>
  <h2>ضرایب</h2>${S.subjects.map(s=>`<label class="row"><span style="flex:1">${s.name} <small>${TRACK[s.track]}</small></span><input type="number" min="1" max="12" style="width:80px" data-w="${s.id}" value="${s.weight}"></label>`).join('')}
  <h2>پشتیبان‌گیری</h2><div class="row"><button data-export>دانلود فایل پشتیبان</button></div><label>بازیابی از فایل<input type="file" accept=".json" class="w" id="file"></label>`;
}};

function mapToc(){
  S.cards.forEach(c=>{
    const text=' '+norm(c.topic||c.q)+' ';
    let best=null,score=0;
    S.toc.filter(t=>t.sid===c.sid).forEach(t=>{
      const p=norm(t.topic||t.chapter), s=p&&text.includes(' '+p+' ')?p.length:0;
      if(s>score){best=t;score=s}
    });
    c.toc=best?best.id:null;
    if(best&&(!c.ref||c.autoRef)){c.ref=`${best.book}، ${best.chapter}، ص ${best.pages}`;c.autoRef=true}
  });
}
function parse(raw,def){
  const F={'س':'q','سوال':'q','سؤال':'q','ج':'a','جواب':'a','پاسخ':'a','مبحث':'topic','درس':'subject','منبع':'ref'};
  const out=[];let c=null,k=null;
  for(const line of raw.split('\n')){
    const m=line.replace(/\*/g,'').match(/^\s*(سوال|سؤال|س|جواب|ج|پاسخ|مبحث|درس|منبع)\s*[:：]\s*(.*)$/);
    if(m){k=F[m[1]];if(k==='q'){c={};out.push(c)}if(c)c[k]=m[2].trim()}
    else if(c&&k&&line.trim())c[k]+='\n'+line.trim();
  }
  const seen=new Set(S.cards.map(x=>x.fp));let added=0,skip=0;
  for(const x of out){
    const fp=norm(x.q||'');
    if(!fp||!x.a||seen.has(fp)){skip++;continue}
    seen.add(fp);
    const s=x.subject&&S.subjects.find(s=>norm(s.name)===norm(x.subject));
    S.cards.push({id:Date.now()+'-'+added,sid:s?s.id:def,q:x.q,a:x.a,topic:x.topic||'',ref:x.ref||'',fp,box:1,due:1,weak:false,lapses:0,last:0});added++;
  }
  mapToc();save();
  alert(`${fa(added)} کارت اضافه شد؛ ${fa(skip)} مورد تکراری یا ناقص رد شد.`);
}
function answer(r){
  const c=q.shift(), d=day();
  if(r==='again')q.splice(3,0,c);
  else{
    if(r==='yes'){c.box=Math.min(5,c.box+1);if(c.box>=3)c.weak=false}
    else{c.box=1;c.weak=true;c.lapses++}
    c.due=Math.min(120,d+GAP[c.box]);c.last=d;
    const done=S.done[today()]||[];if(!done.includes(c.id))done.push(c.id);S.done={[today()]:done};
  }
  shown=false;save();render();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const x=b.dataset;
  if(x.tab){tab=x.tab;render()}
  if(x.go){q=queue(x.go==='due'?null:x.go);shown=false;tab='review';render()}
  if('show' in x){shown=true;render()}
  if(x.ans)answer(x.ans);
  if('import' in x){parse($('#raw').value,+$('#sid').value);render()}
  if('toc' in x){
    const sid=+$('#sid').value,book=$('#book').value.trim();
    $('#raw').value.split('\n').filter(l=>l.trim()).forEach((l,i)=>{const [chapter,topic='',pages='']=l.split('|').map(s=>s.trim());S.toc.push({id:Date.now()+'-'+i,sid,book,chapter,topic,pages})});
    mapToc();save();render();
  }
  if('export' in x){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='arshad-backup.json';a.click()}
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset.set&&t.value){S[t.dataset.set]=t.dataset.set==='limit'?Math.max(1,+t.value):t.value;save();render()}
  if(t.dataset.w){sub(+t.dataset.w).weight=Math.max(1,+t.value||1);save()}
  if(t.id==='file'&&t.files[0])t.files[0].text().then(s=>{const o=JSON.parse(s);if(!o.cards||!o.subjects)throw 0;S=o;save();render()}).catch(()=>alert('این فایل پشتیبان معتبر نیست.'));
});
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
