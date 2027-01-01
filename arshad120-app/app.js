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
  const order=(a,b)=>(b.weak-a.weak)||(!!b.last-!!a.last)||(sub(b.sid).weight-sub(a.sid).weight)||(a.due-b.due);
  if(mode==='exam')return S.cards.map(c=>[Math.random()**(1/sub(c.sid).weight),c]).sort((a,b)=>b[0]-a[0]).slice(0,30).map(x=>x[1]);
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

let tab='home', q=[], shown=false, mode=null, undo=null, score={yes:0,n:0};
const TABS={home:'امروز',import:'ورود سؤال',cards:'کارت‌ها',toc:'فهرست کتاب',set:'تنظیمات'};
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
  <div><small>امروز مرور شد: ${fa((S.done[today()]||[]).length)} | عقب‌مانده: ${fa(S.cards.filter(c=>c.last&&c.due<day()).length)} | بلد نیستم: ${fa(S.cards.filter(c=>c.weak).length)}</small></div>
  <div class="row"><button class="p" data-go="due">شروع مرور امروز</button></div>
  <div class="row"><button data-go="weak">فقط بلد نیستم‌ها</button><button data-go="heavy">ضریب بالاها</button><button data-go="all">مرور جمع‌بندی</button><button data-go="exam">آزمون ۳۰ سؤالی</button></div>
  <h2>خانه‌های Leitner</h2><div class="slots">${[1,2,3,4,5].map(b=>`<div>${fa(S.cards.filter(c=>c.box===b).length)}<br><small>خانه ${fa(b)}</small></div>`).join('')}</div>
  <h2>تسلط (خانه ۴ و ۵)</h2>${[...S.subjects].sort((a,b)=>b.weight-a.weight).map(s=>{const c=S.cards.filter(x=>x.sid===s.id),m=c.filter(x=>x.box>=4).length;return `<div><small>${s.name}، ضریب ${fa(s.weight)}: ${fa(m)} از ${fa(c.length)}</small><progress max="${c.length||1}" value="${m}"></progress></div>`}).join('')}`;
},
review(){
  const c=q[0];
  const back=undo?'<button class="w" data-undo>برگرداندن آخرین پاسخ</button>':'';
  if(!c)return `<div class="box">این صف تمام شد.${score.n?`\nدرست: ${fa(score.yes)} از ${fa(score.n)} (${fa(Math.round(score.yes/score.n*100))}٪)`:''}</div>${back}<button class="w p" data-tab="home">برگشت به امروز</button>`;
  return `<small>${fa(q.length)} کارت مانده | ${sub(c.sid).name} | خانه ${fa(c.box)} ${c.topic?'| '+esc(c.topic):''}</small><div class="box"><b>${esc(c.q)}</b></div>`+
  (shown?`<div class="box">${esc(c.a)}${c.ref?`\n<small>منبع: ${esc(c.ref)}</small>`:''}</div><div class="row"><button class="p" data-ans="yes">بلدم</button><button data-ans="no">بلد نیستم</button><button data-ans="again">دوباره بپرس</button></div>`:`<button class="w p" data-show>نمایش پاسخ</button>`)+back+'<div class="row"><button data-edit>ویرایش پاسخ</button><button data-del>حذف کارت</button></div>';
},
import(){
  return `<h2>ورود پرسش و پاسخ</h2><small>قالب هر کارت (مبحث، درس و منبع اختیاری‌اند):</small><div class="box">س: متن سؤال
ج: متن پاسخ
مبحث: حافظه کاری
درس: روان‌شناسی شناختی
منبع: Sternberg، فصل ۶، ص ۱۵۰</div>
  <label>درس پیش‌فرض<select id="sid" class="w">${options()}</select></label><label>یا فایل متنی<input type="file" accept=".txt,.md" id="txt" class="w"></label><textarea id="raw" placeholder="خروجی AI را اینجا بچسبانید"></textarea><button class="w p" data-import>ساخت کارت‌ها</button>
  <h2>پرامپت استخراج برای AI</h2><div class="box">از سؤالات و پاسخ‌نامه زیر کارت مرور بساز. فقط با این قالب و بدون متن اضافه: «س:»، «ج:»، «مبحث:»، «درس:»، «منبع:». بین کارت‌ها یک خط خالی بگذار. اگر منبع را مطمئن نیستی خالی بگذار.</div>`;
},
toc(){
  return `<h2>نگاشت فهرست کتاب</h2><small>هر خط: فصل | مبحث | صفحات | کلیدواژه‌ها. خروجی OCR را قبل از افزودن اصلاح کنید.</small>
  <label>درس<select id="sid" class="w">${options()}</select></label><label>عکس فهرست (بار اول اینترنت لازم است)<input type="file" accept="image/*" id="img" class="w"></label><small id="st"></small><input id="book" class="w" placeholder="نام کتاب"><textarea id="raw" placeholder="فصل ۶ | حافظه کاری | ۱۴۰-۱۷۰"></textarea><button class="w p" data-toc>افزودن فهرست</button>
  ${S.toc.map(t=>{const n=S.cards.filter(c=>c.toc===t.id).length;return `<div class="box"><b>${esc(t.chapter)}: ${esc(t.topic)}</b>\n<small>${esc(t.book)}، ص ${esc(t.pages)} | ${fa(n)} سؤال | ${n>=3?'اولویت بالا':n?'اولویت متوسط':'بدون سؤال؛ فعلاً کم‌اهمیت'}</small>\n<button data-rm="${t.id}">حذف</button></div>`}).join('')}`;
},
cards(){
  return `<h2>همه کارت‌ها (${fa(S.cards.length)})</h2><input id="find" class="w" placeholder="جستجو در سؤال، پاسخ یا مبحث"><select id="flt" class="w"><option value="">همه درس‌ها</option>${options()}</select><div id="list">${cardList()}</div>`;
},
set(){
  return `<h2>تنظیمات</h2><small>نسخه ۳</small><label>تاریخ روز اول<input type="date" class="w" data-set="start" value="${S.start}"></label><label>سقف کارت روزانه<input type="number" min="1" class="w" data-set="limit" value="${S.limit}"></label>
  <h2>ضرایب</h2>${S.subjects.map(s=>`<label class="row"><span style="flex:1">${s.name} <small>${TRACK[s.track]}</small></span><input type="number" min="1" max="12" style="width:80px" data-w="${s.id}" value="${s.weight}"></label>`).join('')}
  <h2>پشتیبان‌گیری</h2><div class="row"><button data-export>دانلود فایل پشتیبان</button></div><label>بازیابی از فایل<input type="file" accept=".json" class="w" id="file"></label>`;
}};

function mapToc(){
  S.cards.forEach(c=>{
    const text=' '+norm(c.topic||c.q)+' ';
    let best=null,score=0;
    S.toc.filter(t=>t.sid===c.sid).forEach(t=>{
      const w=[...new Set(norm(`${t.topic||t.chapter} ${t.keys||''}`).split(' '))].filter(x=>x.length>2);
      const hit=w.filter(x=>text.includes(' '+x+' ')).length, s=hit&&hit>=Math.min(2,w.length)?hit:0;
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
    const m=line.replace(/[*#]/g,'').match(/^\s*(?:[-•]\s*)?(?:[\d۰-۹]+\s*[.)\-]\s*)?(سوال|سؤال|س|جواب|ج|پاسخ|مبحث|درس|منبع)\s*[\d۰-۹]*\s*[:：]\s*(.*)$/);
    if(m){k=F[m[1]];if(k==='q'){c={};out.push(c)}if(c)c[k]=m[2].trim()}
    else if(c&&k&&line.trim()&&!/^[-=_]{3,}$/.test(line.trim()))c[k]+='\n'+line.trim();
  }
  const seen=new Set(S.cards.map(x=>x.fp));let added=0,skip=0,unknown=0;
  for(const x of out){
    const fp=norm(x.q||'');
    if(!fp||!x.a||seen.has(fp)){skip++;continue}
    seen.add(fp);
    const s=x.subject&&S.subjects.find(s=>norm(s.name)===norm(x.subject));
    if(x.subject&&!s)unknown++;
    S.cards.push({id:Date.now()+'-'+added,sid:s?s.id:def,q:x.q,a:x.a,topic:x.topic||'',ref:x.ref||'',fp,box:1,due:1,weak:false,lapses:0,last:0});added++;
  }
  mapToc();save();
  alert(`${fa(added)} کارت اضافه شد؛ ${fa(skip)} مورد تکراری یا ناقص رد شد.${unknown?`\n${fa(unknown)} کارت درس ناشناخته داشت و در درس پیش‌فرض قرار گرفت.`:''}`);
}
function answer(r){
  undo={S:JSON.stringify(S),ids:q.map(c=>c.id),score:{...score}};
  const c=q.shift(), d=day(), early=mode&&c.due>d;
  if(r==='again')q.splice(3,0,c);
  else{
    if(r!=='again'){score.n++;if(r==='yes')score.yes++}
    if(r==='yes'&&!early){c.box=Math.min(5,c.box+1);if(c.box>=3)c.weak=false}
    else if(r==='no'){c.box=1;c.weak=true;c.lapses++}
    if(!(r==='yes'&&early)){c.due=Math.min(120,d+GAP[c.box]);c.last=d}
    const done=S.done[today()]||[];if(!mode&&!done.includes(c.id))done.push(c.id);S.done={[today()]:done};
  }
  shown=false;save();render();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const x=b.dataset;
  if(x.tab){tab=x.tab;render()}
  if(x.go){mode=x.go==='due'?null:x.go;q=queue(mode);undo=null;score={yes:0,n:0};shown=false;tab='review';render()}
  if('show' in x){shown=true;render()}
  if(x.ans)answer(x.ans);
  if('undo' in x&&undo){S=JSON.parse(undo.S);q=undo.ids.map(i=>S.cards.find(c=>c.id===i));score=undo.score;undo=null;shown=false;save();render()}
  if('edit' in x){const c=q[0],a=prompt('متن پاسخ:',c.a);if(a&&a.trim()){c.a=a.trim();save();render()}}
  if('del' in x&&confirm('این کارت حذف شود؟')){const c=q.shift();S.cards=S.cards.filter(y=>y.id!==c.id);undo=null;shown=false;save();render()}
  if(x.rm){S.toc=S.toc.filter(t=>t.id!==x.rm);S.cards.forEach(c=>{if(c.toc===x.rm&&c.autoRef){c.ref='';c.autoRef=false}});mapToc();save();render()}
  if('import' in x){parse($('#raw').value,+$('#sid').value);render()}
  if('toc' in x){
    const sid=+$('#sid').value,book=$('#book').value.trim();
    $('#raw').value.split('\n').filter(l=>l.trim()).forEach((l,i)=>{let [chapter,topic='',pages='',keys='']=l.split('|').map(s=>s.trim());
      const m=!l.includes('|')&&chapter.match(/^(.*?)[\s.…]+([\d۰-۹]+)$/);if(m){chapter=m[1];pages=m[2]}S.toc.push({id:Date.now()+'-'+i,sid,book,chapter,topic,pages,keys})});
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

// بزرگ‌نمایی و خاکستری‌کردن عکس، دقت OCR را بیشتر می‌کند
async function prepare(file){
  const img=await createImageBitmap(file), k=Math.min(3,Math.max(1,2000/img.width),3000/Math.max(img.width,img.height));
  const c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
  const d=x.getImageData(0,0,c.width,c.height),p=d.data;
  for(let i=0;i<p.length;i+=4){const g=.3*p[i]+.59*p[i+1]+.11*p[i+2],v=Math.max(0,Math.min(255,(g-128)*1.4+128));p[i]=p[i+1]=p[i+2]=v}
  x.putImageData(d,0,0);return c;
}
async function ocr(file){
  const say=t=>{const e=$('#st');if(e)e.textContent=t};let w;
  say('در حال آماده‌سازی...');
  try{
    if(!window.Tesseract)await new Promise((ok,no)=>{const e=document.createElement('script');e.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';e.onload=ok;e.onerror=()=>no(new Error('کتابخانه OCR دانلود نشد'));document.head.append(e)});
    w=await Tesseract.createWorker('fas',1,{logger:m=>say(`${m.status} ${fa(Math.round(m.progress*100))}٪`)});
    const r=await w.recognize(await prepare(file)), text=r.data.text.trim();
    const box=$('#raw');if(box&&tab==='toc')box.value+=text+'\n';
    say(text?`تمام شد (اطمینان ${fa(Math.round(r.data.confidence))}٪)؛ متن را اصلاح کنید.`:'متنی پیدا نشد؛ عکس صاف و واضح‌تری بگیرید.');
  }catch(e){say('خطای OCR: '+(e.message||e))}
  finally{if(w)await w.terminate()}
}
function cardList(text='',sid=''){
  const f=norm(text), list=S.cards.filter(c=>(sid===''||c.sid===+sid)&&norm(`${c.q} ${c.a} ${c.topic}`).includes(f));
  return list.map(c=>`<details class="box"><summary>${esc(c.q)}</summary>${esc(c.a)}\n<small>${sub(c.sid).name} | خانه ${fa(c.box)}${c.weak?' | بلد نیستم':''}${c.ref?' | '+esc(c.ref):''}</small>\n<button data-cedit="${c.id}">ویرایش پاسخ</button> <button data-cdel="${c.id}">حذف</button></details>`).join('')||'<div class="box">کارتی پیدا نشد. از «ورود سؤال» کارت بسازید.</div>';
}
function refreshList(){$('#list').innerHTML=cardList($('#find').value,$('#flt').value)}
document.addEventListener('input',e=>{if(e.target.id==='find'||e.target.id==='flt')refreshList()});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const {cedit,cdel}=b.dataset;
  if(cedit){const c=S.cards.find(c=>c.id===cedit),a=prompt('متن پاسخ:',c.a);if(a&&a.trim()){c.a=a.trim();save();refreshList()}}
  if(cdel&&confirm('این کارت حذف شود؟')){S.cards=S.cards.filter(c=>c.id!==cdel);undo=null;save();refreshList()}
});
document.addEventListener('change',e=>{
  const t=e.target,f=t.files&&t.files[0];if(!f)return;
  if(t.id==='img')ocr(f);
  if(t.id==='txt')f.text().then(x=>$('#raw').value=x);
});
document.addEventListener('keydown',e=>{
  if(tab!=='review'||!q.length||e.target.closest('input,textarea,button'))return;
  if(e.code==='Space'&&!shown){e.preventDefault();shown=true;render()}
  else{const r={1:'yes',2:'no',3:'again'}[e.key];if(r&&shown)answer(r)}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&tab==='home')render()});
