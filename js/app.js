const $=s=>document.querySelector(s);
const IC={
layout:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
plus:'<circle cx="12" cy="12" r="10"/><path d="M8 12h8M12 8v8"/>',
file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
settings:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
check:'<path d="M20 6 9 17l-5-5"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',
printer:'<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
pen:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
inbox:'<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z"/>',
calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
eye:'<path d="M2 12s4-8 10-8 10 8 10 8-4 8-10 8-10-8-10-8z"/><circle cx="12" cy="12" r="3"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
briefcase:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
building:'<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
eraser:'<path d="m7 21-4-4a2 2 0 0 1 0-3L14 3a2 2 0 0 1 3 0l4 4a2 2 0 0 1 0 3L11 21zM22 21H7M5 11l9 9"/>'};
const svgClock='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>';
const ic=n=>`<svg class="ic" viewBox="0 0 24 24">${IC[n]}</svg>`;
const uid=()=>Math.random().toString(36).slice(2,9);
const today=()=>new Date().toISOString().slice(0,10);
const init=n=>(n.replace(/^(นางสาว|นาง|นาย)\s*/,'')[0]||'?');
const SM=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'],TC=['#FF2D55','#007AFF','#34C759'];
let sel=null,S={},L=[],role=null,me=null,view='dash',lf='all',unlocked=false,stab='school',F={mode:'fy',year:fy(today()),term:1};
const SG={};
function normS(){if(typeof S.teachers=='string')S.teachers=S.teachers.split('\n').filter(Boolean).map(x=>{const[n,p,t]=x.split('|');return{id:uid(),n:n.trim(),p:(p||'').trim(),t:(t||'').trim()}});
 S.teachers.forEach(t=>t.id=t.id||uid());S.sigs=S.sigs||{};T1=S.t1||5;T2=S.t2||11;Object.keys(S.sigs).forEach(k=>S.sigs[k]=nsg(S.sigs[k]))}
async function loadFonts(){for(const[k,w]of[['r','400'],['b','700']]){const u=S.fonts&&S.fonts[k];if(!u)continue;try{const f=new FontFace('TH Sarabun New',`url(${u})`,{weight:w});await f.load();document.fonts.add(f)}catch(e){}}}
async function init0(){$('#app').innerHTML=`<div class="hero"><img src="assets/logo.png"><p>กำลังโหลดข้อมูล...</p></div>`;
 try{S=await db.settings();normS();L=await db.leaves()}
 catch(e){$('#app').innerHTML=`<div class="hero"><img src="assets/logo.png"><h1>เชื่อมต่อฐานข้อมูลไม่ได้</h1><p>ข้อมูลใบลาและรายชื่อครูยังอยู่ในฐานข้อมูลครบ เพียงโหลดไม่สำเร็จในขณะนี้<br>ตรวจสอบอินเทอร์เน็ตแล้วกดลองใหม่</p><p class="mut" style="font-size:13px">${esc0(e&&e.message||e)}</p><p><button class="btn big2" onclick="init0()">ลองใหม่</button></p></div>`;return}
 render();loadFonts().then(()=>{if(S.fonts&&(S.fonts.r||S.fonts.b))render()});
 try{const n=await db.syncLocal(L);if(n){L=await db.leaves();render();toast(`ส่งใบลาที่ค้างในเครื่องขึ้นระบบแล้ว ${n} ใบ`)}}catch(e){}}
const esc0=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function toast(m){const e=document.createElement('div');e.className='toast';e.textContent=m;document.body.appendChild(e);setTimeout(()=>e.remove(),2200)}
/* ---------- โครงหน้า ---------- */
function navFor(){const n=[];
 if(role!='ครู')n.push(['inbox',role=='ธุรการ'?'งานรอตรวจสอบ':'งานรอพิจารณา','inbox','k5',role=='ธุรการ'?'ตรวจสอบสถิติและส่งต่อผู้อำนวยการ':'ตรวจเอกสารและอนุญาตได้ในคลิกเดียว']);
 n.push(['dash','แดชบอร์ด','layout','k1','ภาพรวมการลาตามปีงบประมาณ ปีการศึกษา และภาคเรียน']);
 if(role=='ครู')n.push(['new','สร้างใบลา','plus','k2','กรอกข้อมูล เซ็นชื่อ แล้วตรวจตัวอย่างก่อนพิมพ์']);
 n.push(['list',role=='ครู'?'ใบลาของฉัน':'รายการลาทั้งหมด','file','k3','ดูตัวอย่าง พิมพ์ หรือบันทึก PDF ย้อนหลังได้']);
 if(role!='ครู')n.push(['set','ตั้งค่า','settings','k4','จัดการโรงเรียน รายชื่อครู และลายเซ็น (ต้องใช้รหัสผู้ดูแล)']);
 return n}
const pendingN=()=>role=='ผู้อำนวยการ'?L.filter(l=>l.checked&&!l.decided).length:L.filter(l=>!l.checked).length;
function render(){
 const a=$('#app');
 if(!role){a.innerHTML=`<div class="hero"><img src="assets/logo.png"><h1>งานบุคลากร</h1><p>${S.school} · ${S.area}</p><div class="systems">
<section class="sys sys-t" aria-labelledby="st"><header><i>${svgClock}</i><div><h2 id="st">ระบบลงเวลา</h2><p>ลงเวลามา–กลับทุกวัน</p></div></header><a class="go" href="/time/">${svgClock}<span><b>ลงเวลาวันนี้</b><small>ครูและบุคลากร แตะที่นี่</small></span></a><div class="duo"><a class="t2 gold" href="/time/admin#sign">${ic('pen')}<b>ผอ. ลงนาม</b><small>ตรวจและเซ็นเล่ม</small></a><a class="t2" href="/time/admin">${ic('settings')}<b>จัดการ / พิมพ์เล่ม</b><small>แอดมินและธุรการ</small></a></div></section>
<section class="sys sys-l" aria-labelledby="sl"><header><i>${ic('file')}</i><div><h2 id="sl">ระบบลา</h2><p>เลือกว่าคุณคือใคร</p></div></header><div class="lrows">${[['ครู','user','เขียนใบลา ติดตามสถานะ','k2'],['ธุรการ','briefcase','ตรวจสอบใบลา จัดการเอกสาร','k3'],['ผู้อำนวยการ','building','พิจารณาและอนุญาตใบลา','k4']].map(r=>`<button onclick="login('${r[0]}')"><i class="${r[3]}">${ic(r[1])}</i><span><b>${r[0]}</b><small>${r[2]}</small></span><em aria-hidden="true">›</em></button>`).join('')}</div></section></div></div><div class="foot">${CREDIT}</div>`;return}
 const nav=navFor(),cur=nav.find(n=>n[0]==view)||nav[0];view=cur[0];
 a.innerHTML=`<div class="shell"><aside class="side"><div class="brand"><img src="assets/logo.png"><div><b>ระบบลาออนไลน์</b><small>${S.school}</small></div></div>
 <nav>${nav.map(n=>`<button class="ni ${view==n[0]?'on':''}" onclick="go('${n[0]}')"><i class="${n[3]}">${ic(n[2])}</i>${n[1]}${n[0]=='inbox'&&pendingN()?`<em>${pendingN()}</em>`:''}</button>`).join('')}</nav>
 <div class="sfoot"><div class="me"><span class="av">${init(me?me.n:role)}</span><small><b>${role}</b>${me?'<br>'+me.n:''}</small></div><button class="btn l" onclick="switchM()">${ic('logout')} เปลี่ยนบทบาท / ออก</button></div></aside>
 <section class="content"><main><h2>${cur[1]}</h2><p class="sub">${cur[4]}</p>${{inbox,dash,new:newForm,list,set:settings}[view]()}<div class="foot">${CREDIT}</div></main></section></div>`;
 Object.keys(SG).forEach(sgR);view=='new'?live():fitPv()}
function go(v){view=v;sel=null;render()}
function fitPv(){const pv=$('#pv');if(!pv||!pv.firstChild)return;const sc=Math.min(1,pv.clientWidth/794);pv.firstChild.style.transform=`scale(${sc})`;pv.style.height=1123*sc+'px'}
addEventListener('resize',fitPv);
function modal(h){$('#modal').innerHTML=h;$('#modal').classList.add('on')}
function closeM(){$('#modal').classList.remove('on');$('#modal').innerHTML='';$('#printRoot').innerHTML=''}
/* ---------- เข้าสู่ระบบ / เลือกครู ---------- */
function login(r){if(r!='ครู'){role=r;me=null;unlocked=false;view=r=='ครู'?'dash':'inbox';return render()}
 if(!S.teachers.length)return alert('ยังไม่มีรายชื่อครู ให้ธุรการหรือผู้อำนวยการเพิ่มในเมนูตั้งค่าก่อน');pickT()}
function pickT(q=''){const p=S.teachers.filter(t=>t.n.includes(q));
 modal(`<div class="mb"><h3>ฉันคือใคร?</h3><div class="srch">${ic('search')}<input id="tq" value="${q}" placeholder="พิมพ์ค้นหาชื่อ" oninput="pickT(this.value)"></div><div class="tl">${p.map(t=>`<button class="tp" onclick="chooseT('${t.id}')"><span class="av">${init(t.n)}</span><span><b>${t.n}</b><small>${t.p}</small></span></button>`).join('')||'<p>ไม่พบรายชื่อ</p>'}</div><p><button class="btn l" onclick="closeM()">ยกเลิก</button></p></div>`);
 const e=$('#tq');e.focus();e.setSelectionRange(q.length,q.length)}
function chooseT(id){me=S.teachers.find(t=>t.id==id);role='ครู';view='dash';unlocked=false;PH='';closeM();render()}
/* ---------- ลายเซ็น: อัปโหลด PNG / เซ็นมือ / ปรับขนาดและตำแหน่ง ---------- */
function sgBox(id,v){SG[id]=nsg(v)?{...nsg(v)}:{img:'',s:100,x:0,y:0};
 return `<div class="sged"><div class="sgp" id="sgp_${id}"></div><div class="sgc"><label class="btn s l">${ic('upload')} อัปโหลด PNG<input type="file" accept="image/*" hidden onchange="sgUp('${id}',this)"></label><button class="btn s l" onclick="sgDraw('${id}')">${ic('pen')} เซ็นด้วยมือ</button><button class="btn s l" onclick="sgWhite('${id}')">${ic('eraser')} ลบพื้นหลังขาว</button><button class="btn s r" onclick="SG['${id}'].img='';sgR('${id}')">${ic('trash')}</button></div>
 ${[['s','ขนาด',30,300,5],['x','ซ้าย–ขวา',-30,30,1],['y','บน–ล่าง',-15,15,1]].map(r=>`<label class="rg"><span>${r[1]}</span><input type="range" min="${r[2]}" max="${r[3]}" step="${r[4]}" value="${SG[id][r[0]]}" oninput="SG['${id}'].${r[0]}=+this.value;sgR('${id}')"></label>`).join('')}</div>`}
function sgR(id){const e=$('#sgp_'+id);if(e)e.innerHTML=sgH(SG[id])+'<span>(ลงชื่อ).............................</span>';if(id=='me')live()}
function loadImg(src,cb){const i=new Image();i.onload=()=>cb(i);i.src=src}
function sgUp(id,inp){const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>loadImg(r.result,i=>{const k=Math.min(1,700/i.width),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);SG[id].img=c.toDataURL('image/png');sgR(id)});r.readAsDataURL(f)}
function sgWhite(id){if(!SG[id].img)return;loadImg(SG[id].img,i=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const d=x.getImageData(0,0,c.width,c.height),p=d.data;for(let k=0;k<p.length;k+=4){const m=Math.min(p[k],p[k+1],p[k+2]);if(m>225)p[k+3]=0;else if(m>170)p[k+3]=Math.round(p[k+3]*(225-m)/55)}x.putImageData(d,0,0);SG[id].img=c.toDataURL('image/png');sgR(id);toast('ลบพื้นหลังขาวแล้ว')})}
const pads={};
function initPad(id){const c=$('#'+id);c.width=840;c.height=260;const x=c.getContext('2d');x.lineWidth=5;x.lineCap='round';let on=0,dirty=0;
 const p=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
 c.onpointerdown=e=>{on=1;dirty=1;x.beginPath();x.moveTo(...p(e));c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(on){x.lineTo(...p(e));x.stroke()}};c.onpointerup=()=>on=0;
 pads[id]={get:()=>dirty?c.toDataURL('image/png'):'',clear:()=>{x.clearRect(0,0,c.width,c.height);dirty=0}}}
function modal2(h){$('#modal2').innerHTML=h;$('#modal2').classList.add('on')}
function closeM2(){$('#modal2').classList.remove('on');$('#modal2').innerHTML=''}
function sgDraw(id){modal2(`<div class="mb"><h3>เซ็นชื่อในกรอบ</h3><canvas class="sig" id="dpad"></canvas><p><button class="btn g" onclick="sgSave('${id}')">${ic('check')} ใช้ลายเซ็นนี้</button> <button class="btn l" onclick="pads.dpad.clear()">ล้าง</button> <button class="btn l" onclick="closeM2()">ยกเลิก</button></p></div>`);initPad('dpad')}
function sgSave(id){const d=pads.dpad.get();closeM2();if(d){SG[id].img=d;sgR(id)}}
/* ---------- สร้างใบลา ---------- */
function newForm(){const saved=localStorage['sig_'+me.n],iv=saved?JSON.parse(saved):nsg(me.sig),ev='oninput="live()" onchange="live()"';
 return `<div class="card"><div class="row"><div><label>ประเภทการลา</label><select id="f_type" ${ev}>${TYPES.map(t=>`<option>${t}</option>`).join('')}</select></div>
 <div><label>วันที่เขียน</label><input type="date" id="f_date" value="${today()}" ${ev}></div><div><label>โทรศัพท์</label><input id="f_phone" value="${me.t}" ${ev}></div></div>
 <div class="row"><div><label>ตั้งแต่วันที่</label><input type="date" id="f_start" value="${today()}" onchange="calcDays()"></div><div><label>ถึงวันที่</label><input type="date" id="f_end" value="${today()}" onchange="calcDays()"></div>
 <div><label>จำนวนวันทำการ</label><input type="number" id="f_days" value="1" min="0.5" step="0.5" ${ev}></div></div>
 <label>เนื่องจาก (เหตุผล)</label><input id="f_reason" placeholder="เช่น ส่งแม่ไปหาหมอ" ${ev}>
 <label>ลายเซ็นของฉัน${iv&&iv.img?' — ใส่ให้อัตโนมัติแล้ว (แก้ไขได้)':''}</label>${sgBox('me',iv)}
 <p><label class="chk"><input type="checkbox" id="f_keep" ${saved?'checked':''}> จำลายเซ็นไว้ในเครื่องนี้</label></p>
 <button class="btn g big2" onclick="saveLeave()">${ic('check')} ส่งใบลา</button></div>
 <div class="card" style="margin-top:18px"><h3>ตัวอย่างเอกสาร (เปลี่ยนตามที่กรอกทันที)</h3><div class="pv" id="pv" style="background:#fff;box-shadow:var(--shadow)"></div><p style="margin-top:12px"><button class="btn g big2" onclick="saveLeave()">${ic('check')} ส่งใบลา</button></p></div>`}
function draft(){const g=i=>($('#f_'+i)||{}).value||'';return{id:'draft',name:me.n,pos:me.p,type:g('type')||TYPES[0],date:g('date')||today(),start:g('start')||today(),end:g('end')||today(),days:g('days')||1,reason:g('reason')||'……………………………',phone:g('phone'),sig:SG.me,status:'ร่าง'}}
function live(){if(view!='new'||!me)return;const pv=$('#pv');if(!pv)return;pv.innerHTML=docHTML(draft(),S,L);fitPv()}
function calcDays(){const a=new Date($('#f_start').value),b=new Date($('#f_end').value);let n=0;for(let d=new Date(a);d<=b;d.setDate(d.getDate()+1)){const w=d.getDay();if(w&&w<6)n++}$('#f_days').value=n;live()}
async function saveLeave(){const g=i=>$('#'+i).value;if(!g('f_reason'))return alert('กรุณากรอกเหตุผล');if(!SG.me.img)return alert('กรุณาเพิ่มลายเซ็น (อัปโหลดหรือเซ็นด้วยมือ)');
 if($('#f_keep').checked)localStorage['sig_'+me.n]=JSON.stringify(SG.me);else delete localStorage['sig_'+me.n];
 const l={id:Date.now(),name:me.n,pos:me.p,type:g('f_type'),date:g('f_date'),start:g('f_start'),end:g('f_end'),days:g('f_days'),reason:g('f_reason'),phone:g('f_phone'),sig:{...SG.me},status:'รอตรวจสอบ'};
 await db.save(l);L=await db.leaves();preview(l.id)}
/* ---------- รายการลา + ตัวอย่างในหน้า ---------- */
const byId=id=>L.find(x=>x.id==id),mine=()=>role=='ครู'?L.filter(x=>x.name==me.n):L;
const pill=l=>`<span class="pill t${TYPES.indexOf(l.type)}">${l.type}</span>`;
const ST={'รอตรวจสอบ':'k3','รอพิจารณา':'k1','อนุญาต':'k2','ไม่อนุญาต':'k5'};
function preview(id){sel=id;view='list';render();const c=$('#pvCard');if(c)c.scrollIntoView({behavior:'smooth'})}
function list(){let a=[...mine()].sort((x,y)=>y.start.localeCompare(x.start));const n=s=>s=='all'?a.length:a.filter(l=>l.status==s).length;a=lf=='all'?a:a.filter(l=>l.status==lf);
 return `<div class="chips">${['all','รอตรวจสอบ','รอพิจารณา','อนุญาต','ไม่อนุญาต'].map(s=>`<button class="chip ${lf==s?'on':''}" onclick="lf='${s}';render()">${s=='all'?'ทั้งหมด':s} <em>${n(s)}</em></button>`).join('')}</div>
 <div class="wrap"><table class="t"><tr><th>วันที่ลา</th><th>ชื่อ</th><th>ประเภท</th><th>วัน</th><th>สถานะ</th><th></th></tr>
 ${a.map(l=>`<tr><td>${thS(l.start)}</td><td>${l.name}</td><td>${pill(l)}</td><td>${l.days}</td><td><span class="tag ${ST[l.status]}">${l.status}</span></td><td class="act"><button class="btn s" title="ดู/พิมพ์" onclick="preview(${l.id})">${ic('eye')}</button><button class="btn s p" title="PDF" onclick="doPDF(${l.id})">${ic('download')}</button></td></tr>`).join('')||'<tr><td colspan=6>ยังไม่มีใบลา</td></tr>'}</table></div>
 ${sel&&byId(sel)?`<div class="card" id="pvCard" style="margin-top:18px"><div class="mbar"><b style="flex:1;align-self:center">ตัวอย่างเอกสาร — ${byId(sel).name}</b><button class="btn o" onclick="doPrint(${sel})">${ic('printer')} พิมพ์</button><button class="btn p" onclick="doPDF(${sel})">${ic('download')} PDF</button><button class="btn l" onclick="sel=null;render()">${ic('x')} ปิด</button></div><p class="sub" style="margin:0 0 10px">ปุ่มพิมพ์: เลือก A4 และไม่ต้องติ๊ก “ส่วนหัวและส่วนท้าย” · ปุ่ม PDF: สร้างไฟล์ให้ดูตัวอย่างก่อน (ใช้บนมือถือได้) แล้วกดดาวน์โหลด</p><div class="pv" id="pv" style="background:#fff;box-shadow:var(--shadow)">${docHTML(byId(sel),S,L)}</div></div>`:''}`}
function doPrint(id){$('#printRoot').innerHTML=docHTML(byId(id),S,L);setTimeout(()=>print(),100)}
async function doPDF(id){const l=byId(id);modal('<div class="mb"><p>กำลังสร้าง PDF...</p></div>');
 const r=await makePDF(l,S,L);window._pdf=r;
 modal(`<div class="mb"><div class="mbar"><button class="btn g" onclick="_pdf.pdf.save(_pdf.name)">${ic('download')} ดาวน์โหลด</button><button class="btn l" onclick="closeM()">${ic('x')} ปิด</button></div><p>${r.name}</p>${r.pages.map((p,i)=>`<p>หน้า ${i+1}/${r.pages.length}</p><img class="pdfimg" src="${p}">`).join('')}</div>`)}
/* ---------- งานรอดำเนินการ (ธุรการ / ผู้อำนวยการ) ---------- */
function inbox(){const dir=role=='ผู้อำนวยการ',a=L.filter(l=>dir?(l.checked&&!l.decided):!l.checked).sort((x,y)=>x.id-y.id);
 if(!a.length)return `<div class="card empty">${ic('check')}<h3>ไม่มีงานค้าง</h3><p>เมื่อมีใบลาใหม่ จะแสดงที่นี่ทันที</p></div>`;
 return `<div class="bulk"><label class="chk"><input type="checkbox" onchange="document.querySelectorAll('.sk').forEach(x=>x.checked=this.checked)"> เลือกทั้งหมด (${a.length})</label><button class="btn g" onclick="bulk()">${ic('check')} ${dir?'อนุญาต':'ตรวจสอบ'}ที่เลือก</button></div>
 <div class="ib">${a.map(l=>{const st=stats(l,L)[l.type];return `<div class="ic2"><div class="ch"><input type="checkbox" class="sk" value="${l.id}"><span class="av">${init(l.name)}</span><div><b>${l.name}</b><small>${l.pos}</small></div>${pill(l)}</div>
 <div class="cm">${ic('calendar')} ${thS(l.start)} – ${thS(l.end)} · <b>${l.days} วัน</b></div><p>${l.reason}</p><div class="cs">ปีงบนี้ลา${l.type}มาแล้ว ${st[0]} วัน → รวมครั้งนี้ ${st[2]} วัน</div>
 <div class="ca"><button class="btn s l" onclick="preview(${l.id})">${ic('eye')} ดูเอกสาร</button>${dir?`<button class="btn s r" onclick="decM(${l.id})">${ic('x')} ไม่อนุญาต</button><button class="btn s g" onclick="quick(${l.id})">${ic('check')} อนุญาต</button>`:`<button class="btn s g" onclick="checkM(${l.id})">${ic('check')} ตรวจสอบ</button>`}</div></div>`}).join('')}</div>`}
const sigOk=k=>S.sigs[k]&&S.sigs[k].img;
const warnSig=ks=>ks.every(sigOk)||confirm('ยังไม่ได้ตั้งลายเซ็นในเมนูตั้งค่า ต้องการดำเนินการต่อโดยไม่มีลายเซ็นหรือไม่?');
const apply=(l,dir)=>dir?Object.assign(l,{decided:1,decDate:today(),status:'อนุญาต',dComment:'',dSig:S.sigs.director}):Object.assign(l,{checked:1,checkDate:today(),pOpinion:S.defOp||'เห็นควรอนุญาต',status:'รอพิจารณา',cSig:S.sigs.clerk,pSig:S.sigs.personnel});
async function bulk(){const ids=[...document.querySelectorAll('.sk:checked')].map(x=>+x.value);if(!ids.length)return alert('กรุณาเลือกใบลาก่อน');if(!confirm(`ดำเนินการ ${ids.length} รายการ? (ระบบแทรกลายเซ็นให้อัตโนมัติ)`)||!warnSig(role=='ผู้อำนวยการ'?['director']:['clerk','personnel']))return;
 for(const id of ids){const l=byId(id);apply(l,role=='ผู้อำนวยการ');await db.save(l)}L=await db.leaves();render();toast('ดำเนินการแล้ว')}
async function quick(id){if(!warnSig(['director']))return;const l=byId(id);apply(l,true);await db.save(l);L=await db.leaves();render();toast('อนุญาตแล้ว')}
function checkM(id){modal(`<div class="mb"><h3>ตรวจสอบสถิติและความเห็นฝ่ายบุคคล</h3><p class="sub">ระบบคำนวณสถิติให้อัตโนมัติ และใช้ลายเซ็นผู้ตรวจสอบ/ฝ่ายบุคคลจากเมนูตั้งค่า</p><label>ความเห็นฝ่ายบุคคล</label><input id="po" value="${S.defOp||'เห็นควรอนุญาต'}"><p><button class="btn g" onclick="doCheck(${id})">บันทึก</button> <button class="btn l" onclick="closeM()">ยกเลิก</button></p></div>`)}
async function doCheck(id){if(!warnSig(['clerk','personnel']))return;const l=byId(id);Object.assign(l,{cSig:S.sigs.clerk,pSig:S.sigs.personnel,checked:1,checkDate:today(),pOpinion:$('#po').value,status:'รอพิจารณา'});await db.save(l);closeM();L=await db.leaves();render()}
function decM(id){modal(`<div class="mb"><h3>พิจารณาใบลา</h3><select id="dc"><option>อนุญาต</option><option>ไม่อนุญาต</option></select><label>หมายเหตุ</label><input id="dm"><p><button class="btn g" onclick="doDec(${id})">บันทึก</button> <button class="btn l" onclick="closeM()">ยกเลิก</button></p></div>`)}
async function doDec(id){if(!warnSig(['director']))return;const l=byId(id);Object.assign(l,{dSig:S.sigs.director,decided:1,decDate:today(),status:$('#dc').value,dComment:$('#dm').value});await db.save(l);closeM();L=await db.leaves();render()}
/* ---------- แดชบอร์ด ---------- */
const filt=a=>a.filter(l=>F.mode=='all'||(F.mode=='fy'&&fy(l.start)==F.year)||(F.mode=='ay'&&ay(l.start)==F.year)||(F.mode=='term'&&ay(l.start)==F.year&&term(l.start)==F.term));
function setF(k,v){F[k]=k=='mode'?v:+v;render()}
function dash(){const all=mine(),a=filt(all),sum=(t)=>a.filter(l=>l.type==t).reduce((s,l)=>s+ +l.days,0),tot=a.reduce((s,l)=>s+ +l.days,0),T=today(),in7=new Date(Date.now()+7*864e5).toISOString().slice(0,10);
 const ok=l=>l.status!='ไม่อนุญาต',now=all.filter(l=>l.start<=T&&l.end>=T&&ok(l)),soon=all.filter(l=>l.start>T&&l.start<=in7&&ok(l));
 const cyc=(a,b)=>{const r=[];for(let m=a;;m=m%12+1){r.push(m);if(r.length>11||m%12+1==b)break}return r},ms=F.mode=='fy'?cyc(10,10):F.mode=='ay'?cyc(T1,T1):F.mode=='term'?(F.term==1?cyc(T1,T2):cyc(T2,T1)):cyc(1,1);
 const md=ms.map(m=>a.filter(l=>+l.start.split('-')[1]==m).reduce((s,l)=>s+ +l.days,0)),mx=Math.max(1,...md);
 const rank=[...new Set(a.map(l=>l.name))].map(n=>[n,a.filter(l=>l.name==n).reduce((s,l)=>s+ +l.days,0)]).sort((x,y)=>y[1]-x[1]).slice(0,8),rm=Math.max(1,...rank.map(r=>r[1]));
 const ys=[...new Set([F.year,...L.map(l=>F.mode=='ay'||F.mode=='term'?ay(l.start):fy(l.start))])].sort().reverse();
 const kp=[['file','k1',a.length,'ใบลาทั้งหมด'],['calendar','k2',tot,'วันลารวม'],['inbox','k3',a.filter(l=>!l.decided).length,'รอดำเนินการ'],['check','k4',a.filter(l=>l.status=='อนุญาต').length,'อนุญาตแล้ว']];
 const who=x=>`<div class="wl"><span class="av">${init(x.name)}</span><div><b>${x.name}</b><small>${thS(x.start)}${x.end!=x.start?' – '+thS(x.end):''}</small></div>${pill(x)}</div>`;
 return `<div class="card"><div class="row"><div><label>สรุปตาม</label><select onchange="setF('mode',this.value)">${[['fy','ปีงบประมาณ'],['ay','ปีการศึกษา'],['term','ภาคเรียน'],['all','ทั้งหมด']].map(x=>`<option value="${x[0]}" ${F.mode==x[0]?'selected':''}>${x[1]}</option>`).join('')}</select></div>
 ${F.mode!='all'?`<div><label>ปี พ.ศ.</label><select onchange="setF('year',this.value)">${ys.map(y=>`<option ${y==F.year?'selected':''}>${y}</option>`).join('')}</select></div>`:''}
 ${F.mode=='term'?`<div><label>ภาคเรียน</label><select onchange="setF('term',this.value)"><option value="1" ${F.term==1?'selected':''}>1 (${SM[T1-1]}–${SM[(T2+10)%12]})</option><option value="2" ${F.term==2?'selected':''}>2 (${SM[T2-1]}–${SM[(T1+10)%12]})</option></select></div>`:''}</div></div>
 <div class="grid">${kp.map(k=>`<div class="card kpi ${k[1]}"><i>${ic(k[0])}</i><div><div class="big">${k[2]}</div>${k[3]}</div></div>`).join('')}</div>
 <div class="g2"><div class="card"><h3>วันลารายเดือน</h3><div class="mc">${ms.map((m,i)=>`<div class="mcol"><span>${md[i]||''}</span><div class="mbr" style="height:${md[i]/mx*100}%"></div><small>${SM[m-1]}</small></div>`).join('')}</div></div>
 <div class="card"><h3>${role=='ครู'?'ลาของฉัน':'ใครลาบ้าง'}</h3><b class="lab">วันนี้ (${now.length})</b>${now.map(who).join('')||'<p class="mut">วันนี้ไม่มีการลา</p>'}<b class="lab">ภายใน 7 วัน (${soon.length})</b>${soon.map(who).join('')||'<p class="mut">ไม่มีการลาล่วงหน้า</p>'}</div></div>
 <div class="g2"><div class="card"><h3>สัดส่วนประเภทการลา</h3><div class="stk">${TYPES.map((t,i)=>`<span style="width:${tot?sum(t)/tot*100:0}%;background:${TC[i]}"></span>`).join('')}</div><div class="lg">${TYPES.map((t,i)=>`<div><i style="background:${TC[i]}"></i>${t}<b>${sum(t)} วัน</b></div>`).join('')}</div></div>
 ${role!='ครู'?`<div class="card"><h3>ครูที่ลามากที่สุด</h3>${rank.map(r=>`<div class="rk"><span>${r[0]}</span><div class="bar" style="width:${r[1]/rm*100}%"></div><b>${r[1]}</b></div>`).join('')||'<p class="mut">ยังไม่มีข้อมูล</p>'}</div>`:''}</div>
 <div class="card"><h3>ใบลาล่าสุด</h3><div class="wrap"><table class="t"><tr><th>ชื่อ</th><th>ประเภท</th><th>วันที่ลา</th><th>วัน</th><th>สถานะ</th></tr>${[...all].sort((x,y)=>y.id-x.id).slice(0,5).map(l=>`<tr><td>${l.name}</td><td>${pill(l)}</td><td>${thS(l.start)}</td><td>${l.days}</td><td><span class="tag ${ST[l.status]}">${l.status}</span></td></tr>`).join('')||'<tr><td colspan=5>ยังไม่มีใบลา</td></tr>'}</table></div></div>`}
/* ---------- ตั้งค่า (ต้องใช้รหัส) ---------- */
function settings(){if(!unlocked)return `<div class="card lockc">${ic('lock')}<h3>ส่วนนี้สำหรับผู้ดูแลระบบ</h3><p class="sub">กรอกรหัสผู้ดูแลเพื่อเข้าตั้งค่า${S.pinSet?'':'<br>รหัสเริ่มต้นคือ <b>1234</b> — เปลี่ยนทันทีหลังเข้าใช้'}</p><input id="pin" type="password" inputmode="numeric" placeholder="รหัสผู้ดูแล" onkeydown="if(event.key=='Enter')unlock()"><p><button class="btn g" onclick="unlock()">${ic('lock')} ปลดล็อก</button></p></div>`;
 const tabs=[['school','โรงเรียน','building'],['teachers','รายชื่อครู','users'],['staff','ผู้ลงนามและลายเซ็น','pen'],['leaves','จัดการใบลา','file'],['sys','ระบบและสำรองข้อมูล','settings'],['sec','รหัสผ่าน','shield']];
 return `<div class="chips">${tabs.map(t=>`<button class="chip ${stab==t[0]?'on':''}" onclick="stab='${t[0]}';render()">${ic(t[2])} ${t[1]}</button>`).join('')}</div>${{school:tSchool,teachers:tTeachers,staff:tStaff,leaves:tLeaves,sys:tSys,sec:tSec}[stab]()}`}
async function unlock(){const h=await sha($('#pin').value);let ok;try{ok=await db.auth(h)}catch(e){return alert(dbErr(e))}if(ok){PH=h;unlocked=true;render()}else alert('รหัสไม่ถูกต้อง')}
async function persist(m){try{await db.saveSettings(S);toast(m||'บันทึกแล้ว')}catch(e){if(e==='auth'){alert('รหัสผู้ดูแลไม่ถูกต้องหรือถูกเปลี่ยน กรุณาปลดล็อกใหม่');unlocked=false}else alert(dbErr(e));S=await db.settings().catch(()=>S);normS();render();return false}return true}
const fld=(k,l)=>`<div><label>${l}</label><input id="s_${k}" value="${S[k]||''}"></div>`;
const rd=ks=>ks.forEach(k=>S[k]=$('#s_'+k).value);
function tSchool(){return `<div class="card k1"><div class="row">${fld('school','ชื่อโรงเรียน')}${fld('area','สังกัด')}${fld('fileFmt','ชื่อไฟล์ PDF ({type} {name} {date})')}</div><p><button class="btn g" onclick="rd(['school','area','fileFmt']);persist()">${ic('check')} บันทึก</button></p></div>`}
function tStaff(){const g=(k,l,extra)=>`<div class="card"><h3>${l}</h3><div class="row">${extra}</div>${sgBox(k,S.sigs[k])}</div>`;
 return `${g('director','ผู้อำนวยการ',fld('director','ชื่อ-สกุล'))}${g('clerk','ผู้ตรวจสอบ (ธุรการ)',fld('clerk','ชื่อ-สกุล')+fld('clerkPos','ตำแหน่ง'))}${g('personnel','ฝ่ายบุคคล',fld('personnel','ชื่อ-สกุล')+fld('personnelPos','ตำแหน่ง'))}
 <p class="sub">ลายเซ็นใช้ไฟล์ PNG พื้นโปร่งใสได้ ปรับขนาด/ตำแหน่งแล้วดูผลได้ทันทีในกรอบ</p><button class="btn g" onclick="saveStaff()">${ic('check')} บันทึกทั้งหมด</button>`}
function saveStaff(){rd(['director','clerk','clerkPos','personnel','personnelPos']);['director','clerk','personnel'].forEach(k=>S.sigs[k]={...SG[k]});persist()}
function tTeachers(){return `<div class="card k2"><h3>เพิ่มครูทีละคน</h3><div class="row"><div><label>ชื่อ-สกุล</label><input id="nt_n"></div><div><label>ตำแหน่ง</label><input id="nt_p" placeholder="ครู / ครูชำนาญการ"></div><div><label>โทรศัพท์</label><input id="nt_t"></div></div><p><button class="btn g" onclick="addT()">${ic('plus')} เพิ่มครู</button></p></div>
 <div class="card k4" style="margin-top:14px"><h3>เพิ่มทีละหลายคน</h3><p class="sub">วางรายชื่อบรรทัดละคน รูปแบบ <b>ชื่อ|ตำแหน่ง|เบอร์โทร</b> (เว้นตำแหน่งหรือเบอร์ได้) วางจาก Excel ได้เลย</p><textarea id="nt_bulk" rows="5" placeholder="นายสมชาย ใจดี|ครู|0812345678"></textarea><p><button class="btn p" onclick="addBulk()">${ic('users')} เพิ่มทั้งหมด</button></p></div>
 <h3 style="margin-top:18px">รายชื่อครู (${S.teachers.length} คน)</h3><div class="wrap"><table class="t"><tr><th>#</th><th>ชื่อ-สกุล</th><th>ตำแหน่ง</th><th>โทรศัพท์</th><th>ลายเซ็น/ลบ</th></tr>${S.teachers.map((t,i)=>`<tr><td>${i+1}</td><td><input value="${t.n}" onchange="editT(${i},'n',this.value)"></td><td><input value="${t.p}" onchange="editT(${i},'p',this.value)"></td><td><input value="${t.t}" onchange="editT(${i},'t',this.value)"></td><td class="act"><button class="btn s ${t.sig&&t.sig.img?'g':'p'}" title="ลายเซ็นครู" onclick="tSigM(${i})">${ic('pen')}</button><button class="btn s r" onclick="delT(${i})">${ic('trash')}</button></td></tr>`).join('')}</table></div>`}
async function addT(){const n=$('#nt_n').value.trim();if(!n)return alert('กรุณากรอกชื่อ');S.teachers.push({id:uid(),n,p:$('#nt_p').value.trim(),t:$('#nt_t').value.trim()});await persist('เพิ่มครูแล้ว');render()}
async function addBulk(){const rows=$('#nt_bulk').value.split('\n').map(x=>x.trim()).filter(Boolean);if(!rows.length)return;rows.forEach(r=>{const[n,p,t]=r.split(/\||\t/);S.teachers.push({id:uid(),n:n.trim(),p:(p||'').trim(),t:(t||'').trim()})});await persist(`เพิ่ม ${rows.length} คนแล้ว`);render()}
function editT(i,k,v){S.teachers[i][k]=v.trim();persist('แก้ไขแล้ว')}
async function delT(i){if(confirm('ลบ '+S.teachers[i].n+' ?')){S.teachers.splice(i,1);await persist('ลบแล้ว');render()}}
function tSec(){return `<div class="card k5"><h3>เปลี่ยนรหัสผู้ดูแล</h3><div class="row"><div><label>รหัสใหม่ (อย่างน้อย 4 ตัว)</label><input id="np1" type="password"></div><div><label>ยืนยันรหัสใหม่</label><input id="np2" type="password"></div></div><p><button class="btn g" onclick="chPin()">${ic('shield')} เปลี่ยนรหัส</button></p><p class="sub">รหัสเก็บแบบเข้ารหัส (SHA-256) และเซิร์ฟเวอร์จะไม่ยอมให้แก้ตั้งค่าหากรหัสไม่ถูกต้อง</p></div>`}
async function chPin(){const a=$('#np1').value;if(a.length<4)return alert('รหัสต้องมีอย่างน้อย 4 ตัว');if(a!=$('#np2').value)return alert('รหัสยืนยันไม่ตรงกัน');const h=await sha(a);S.pinHash=h;if(await persist('เปลี่ยนรหัสแล้ว')){PH=h;S.pinSet=true}}
function tSigM(i){const t=S.teachers[i];modal(`<div class="mb"><h3>ลายเซ็นของ ${t.n}</h3><p class="sub">ตั้งไว้แล้วระบบจะใส่ในใบลาของครูท่านนี้ให้อัตโนมัติ</p>${sgBox('ts',t.sig)}<p><button class="btn g" onclick="t=S.teachers[${i}];t.sig={...SG.ts};persist();closeM();render()">${ic('check')} บันทึก</button> <button class="btn l" onclick="closeM()">ยกเลิก</button></p></div>`);sgR('ts')}
function tLeaves(){const a=[...L].sort((x,y)=>y.start.localeCompare(x.start));
 return `<div class="card k5"><div class="bulk" style="margin:0"><p class="sub" style="margin:0">ลบใบลาได้เฉพาะที่นี่ ลบแล้วกู้คืนไม่ได้ — แนะนำสำรองข้อมูลก่อน</p><button class="btn r" onclick="delSel()">${ic('trash')} ลบที่เลือก</button></div></div>
 <div class="wrap" style="margin-top:12px"><table class="t"><tr><th><input type="checkbox" onchange="document.querySelectorAll('.dk').forEach(x=>x.checked=this.checked)"></th><th>วันที่ลา</th><th>ชื่อ</th><th>ประเภท</th><th>วัน</th><th>สถานะ</th><th></th></tr>
 ${a.map(l=>`<tr><td><input type="checkbox" class="dk" value="${l.id}"></td><td>${thS(l.start)}</td><td>${l.name}</td><td>${pill(l)}</td><td>${l.days}</td><td><span class="tag ${ST[l.status]}">${l.status}</span></td><td><button class="btn s" onclick="preview(${l.id})">${ic('eye')}</button></td></tr>`).join('')||'<tr><td colspan=7>ยังไม่มีใบลา</td></tr>'}</table></div>`}
async function delSel(){const ids=[...document.querySelectorAll('.dk:checked')].map(x=>x.value);if(!ids.length)return alert('กรุณาเลือกใบลาก่อน');if(!confirm(`ลบ ${ids.length} ใบลา? กู้คืนไม่ได้`))return;
 try{for(const id of ids)await db.del(id)}catch(e){if(e==='auth'){alert('รหัสหมดอายุ กรุณาปลดล็อกใหม่');unlocked=false}else alert(dbErr(e))}L=await db.leaves();render();toast('ลบแล้ว')}
function tSys(){const mo=(k,v)=>`<select id="s_${k}">${MONTHS.map((m,i)=>`<option value="${i+1}" ${v==i+1?'selected':''}>${m}</option>`).join('')}</select>`;
 return `<div class="card k3"><h3>ปีการศึกษาและภาคเรียน</h3><div class="row"><div><label>ภาคเรียนที่ 1 เริ่มเดือน</label>${mo('t1',T1)}</div><div><label>ภาคเรียนที่ 2 เริ่มเดือน</label>${mo('t2',T2)}</div></div>
 <label>ข้อความความเห็นฝ่ายบุคคลเริ่มต้น</label><input id="s_defOp" value="${S.defOp||'เห็นควรอนุญาต'}"><p><button class="btn g" onclick="saveSys()">${ic('check')} บันทึก</button></p></div>
 <div class="card k1" style="margin-top:14px"><h3>ฟอนต์ TH Sarabun New (ฝังในระบบ)</h3><p class="sub">อัปโหลดครั้งเดียว ระบบจะเก็บในฐานข้อมูลและโหลดให้ทุกเครื่อง (มือถือ แท็บเล็ต คอมพิวเตอร์) รวมถึงใน PDF</p>
 <div class="sgc"><label class="btn ${S.fonts&&S.fonts.r?'g':'p'}">${ic('upload')} ตัวปกติ THSarabunNew.ttf ${S.fonts&&S.fonts.r?'✓':''}<input type="file" accept=".ttf,.otf,.woff,.woff2" hidden onchange="fontUp('r',this)"></label>
 <label class="btn ${S.fonts&&S.fonts.b?'g':'p'}">${ic('upload')} ตัวหนา THSarabunNew-Bold.ttf ${S.fonts&&S.fonts.b?'✓':''}<input type="file" accept=".ttf,.otf,.woff,.woff2" hidden onchange="fontUp('b',this)"></label>
 ${S.fonts&&(S.fonts.r||S.fonts.b)?`<button class="btn s r" onclick="delFont()">${ic('trash')} ลบฟอนต์</button>`:''}</div></div>
 <div class="card" style="margin-top:14px"><h3>สำรองและส่งออกข้อมูล</h3><div class="sgc"><button class="btn p" onclick="exportJSON()">${ic('download')} สำรองข้อมูล (JSON)</button><button class="btn" onclick="exportCSV()">${ic('file')} ส่งออกตารางลา (CSV)</button><label class="btn l">${ic('upload')} นำเข้าข้อมูลสำรอง<input type="file" accept=".json" hidden onchange="importJSON(this)"></label></div></div>`}
async function saveSys(){const a=+$('#s_t1').value,b=+$('#s_t2').value;if(a>=b)return alert('เดือนเริ่มภาคเรียนที่ 2 ต้องอยู่หลังภาคเรียนที่ 1');S.t1=T1=a;S.t2=T2=b;S.defOp=$('#s_defOp').value;await persist();render()}
function fontUp(k,inp){const f=inp.files[0];if(!f)return;if(f.size>900e3)return alert('ไฟล์ใหญ่เกินไป (เกิน 900 KB)');const r=new FileReader();r.onload=async()=>{S.fonts={...(S.fonts||{}),[k]:r.result};await persist('ฝังฟอนต์แล้ว');await loadFonts();render()};r.readAsDataURL(f)}
async function delFont(){if(!confirm('ลบฟอนต์ที่ฝังไว้?'))return;S.fonts={};await persist('ลบแล้ว');location.reload()}
function dl(txt,name,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=name;a.click()}
function exportJSON(){dl(JSON.stringify({settings:{...S,pinHash:undefined,pinSet:undefined,fonts:undefined},leaves:L}),'สำรองระบบลา_'+today()+'.json','application/json')}
function exportCSV(){const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';dl('\ufeff'+['วันที่เขียน,ชื่อ,ตำแหน่ง,ประเภท,ตั้งแต่,ถึง,วัน,เหตุผล,สถานะ',...L.map(l=>[l.date,l.name,l.pos,l.type,l.start,l.end,l.days,l.reason,l.status].map(q).join(','))].join('\n'),'ตารางลา_'+today()+'.csv','text/csv')}
function importJSON(inp){const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=async()=>{try{const d=JSON.parse(r.result);if(!confirm('นำเข้าข้อมูลสำรอง? ข้อมูลที่ id ซ้ำจะถูกแทนที่'))return;
 if(d.settings){delete d.settings.pinHash;Object.assign(S,d.settings);normS();await persist()}for(const l of d.leaves||[])await db.save(l);L=await db.leaves();render();toast('นำเข้าแล้ว')}catch{alert('ไฟล์ไม่ถูกต้อง')}};r.readAsText(f)}
function switchM(){modal(`<div class="mb"><h3>เปลี่ยนบทบาทหรือออก</h3><div class="sw">${[['ครู','user','k2'],['ธุรการ','briefcase','k3'],['ผู้อำนวยการ','building','k4']].filter(r=>r[0]!=role).map(r=>`<button class="${r[2]}" onclick="closeM();login('${r[0]}')">${ic(r[1])} เปลี่ยนเป็น${r[0]}</button>`).join('')}<button class="k5" onclick="closeM();role=null;me=null;unlocked=false;PH='';render()">${ic('logout')} ออกจากระบบ</button></div><p><button class="btn l" onclick="closeM()">ยกเลิก</button></p></div>`)}
init0();
