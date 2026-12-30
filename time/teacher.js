let D = null, bday = '', bTick = 0, bUrls = [];
let M = null, tab = 'home', skew = 0;
const IN = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3h5a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-5M3 12h12M11 8l4 4-4 4"/></svg>';
const HOME = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 9-7 9 7M5 10v10h14V10M10 20v-6h4v6"/></svg>';
const OK = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="m7.5 12.5 3 3 6-6.5"/></svg>';
const head = n => `<header class="head"><img src="logo.png" alt="ตราโรงเรียน"><div><h3>${esc(n)}</h3><p class="sub">${esc(M.s.school)}</p></div></header>`;

async function load() {
  try { M = await api('me'); } catch (e) { $('#app').innerHTML = `<main class="stack"><p class="err">${esc(e.message)}</p><button class="btn" onclick="load()">ลองใหม่</button></main>`; return; }
  if (M.now) skew = Date.parse(`${M.now.day}T${M.now.time}:00Z`) - (Math.floor(Date.now() / 6e4) * 6e4);
  M.bound ? render() : bindPage();
}
const clock = () => new Date(Math.floor(Date.now() / 6e4) * 6e4 + skew).toISOString();

/* ---------- ผูกเครื่องครั้งแรก ---------- */
function bindPage() {
  const line = / Line\//i.test(navigator.userAgent);
  $('#app').innerHTML = `<main class="stack">${head('ลงเวลาครู')}
  ${line ? `<div class="card stack"><h2>กรุณาเปิดด้วยเบราว์เซอร์</h2><p>ตอนนี้เปิดอยู่ใน LINE ถ้าผูกเครื่องในนี้ เวลาสแกน QR ระบบจะจำไม่ได้</p><a class="btn" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="?openExternalBrowser=1">เปิดในเบราว์เซอร์</a></div>` : ''}
  <form class="card stack" id="bf"><h1>ใช้ครั้งแรก</h1><p>ใส่รหัส 6 หลักที่ได้จากแอดมิน ทำครั้งเดียว ครั้งต่อไประบบจะจำเครื่องนี้ได้เอง</p>
  <div><label for="code">รหัส 6 หลัก</label><input id="code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></div>
  <p class="err" role="alert"></p><button class="btn">ถัดไป</button></form>
  <p class="sub">${M.s.gpsMode === 'first' ? 'ระบบใช้ตำแหน่งแค่ตอนลงเวลาครั้งแรก' : 'ระบบใช้ตำแหน่งตอนกดลงเวลาเท่านั้น'} และเก็บแค่ว่าอยู่ในหรือนอกโรงเรียน ไม่เก็บพิกัดและไม่ติดตามตำแหน่ง</p></main>`;
  $('#bf').onsubmit = e => { e.preventDefault(); const code = $('#code').value; busy(e.submitter || $('#bf button'), async () => {
    const r = await api('bind', { code });
    sheet(`<div class="stack"><h2>คุณคือ ${esc(r.name)} ใช่ไหม</h2><p>เครื่องนี้จะใช้ลงเวลาของชื่อนี้เท่านั้น</p><p class="err" role="alert"></p><button class="btn g" id="yes">ใช่ ผูกเครื่องนี้</button><button class="btn l" onclick="closeSheet()">ไม่ใช่</button></div>`);
    $('#yes').onclick = ev => busy(ev.target, async () => { await api('bind', { code, confirm: true }); closeSheet(); await load(); });
  }); };
}

/* ---------- หน้าหลัก ---------- */
function render() {
  const s = M.s, t = M.today || {}, c = clock(), time = c.slice(11, 16), late = time >= s.outFrom;
  let box;
  if (!s.placed) box = `<div class="punch wait"><b>ยังไม่พร้อมใช้</b><span>แอดมินยังไม่ได้ตั้งตำแหน่งโรงเรียน</span></div>`;
  else if (t.out_t) box = `<div class="punch wait" role="status">${OK}<b>ลงเวลาครบแล้ว</b></div>`;
  else if (late) box = `<button class="punch out" onclick="askOut()">${HOME}<b>ลงเวลากลับ</b><span>${t.in_t ? 'แตะตอนเลิกงาน' : 'วันนี้ยังไม่มีเวลามา'}</span></button>`;
  else if (t.in_t) box = `<div class="punch wait" role="status">${OK}<b>ลงเวลามาแล้ว</b><span>ลงเวลากลับได้ตั้งแต่ ${s.outFrom} น.</span></div>`;
  else box = `<button class="punch" id="pin" onclick="punch('in',this)">${IN}<b>ลงเวลามา</b><span>แตะครั้งเดียว เสร็จเลย</span></button>`;
  const home = `<div class="clock"><p>${longDate(c.slice(0, 10))}</p><b id="clk">${time}</b></div>${box}
  <p class="err" id="msg" role="alert" style="text-align:center"></p>
  <div class="two">${[['เวลามา', t.in_t, t.in_zone, t.late], ['เวลากลับ', t.out_t, t.out_zone]].map(x => `<div class="card time"><span class="sub">${x[0]}</span><b>${x[1] || '–'}</b>${x[1] ? `<span class="pill ${x[3] ? 'late' : 'ok'}">${x[3] ? `สาย ${x[3]} นาที` : x[2] === 'out' ? '' : 'เรียบร้อย'}</span>${x[2] === 'out' ? '<span class="pill trip" style="margin:0">นอกโรงเรียน</span>' : ''}` : ''}</div>`).join('')}</div>
  <p class="sub" style="text-align:center">${M.needGps ? `ในระยะ ${s.near} เมตรนับว่าอยู่ในโรงเรียน` : 'กรุณาลงเวลาเมื่อถึงโรงเรียน ระบบไม่ได้เช็คตำแหน่ง'}</p>
  ${s.sigMode === 'auto' && !M.hasSig ? `<div class="card row"><span class="grow">ยังไม่มีลายเซ็นในเล่ม</span><button class="btn s" onclick="sigEdit(this)">เพิ่มลายเซ็น</button></div>` : ''}<button class="btn l" onclick="other()">ไปราชการ / ลืมลงเวลา / ลา</button>`;
  const hist = `<h1>เวลาของฉัน</h1>${s.sigMode === 'auto' ? `<div class="card row"><span class="grow">${M.hasSig ? 'มีลายเซ็นสำหรับใส่ในเล่มแล้ว' : 'ยังไม่มีลายเซ็นสำหรับพิมพ์ลงเล่ม'}</span><button class="btn s ${M.hasSig ? 'l' : ''}" onclick="sigEdit(this)">${M.hasSig ? 'จัดการลายเซ็น' : 'เพิ่มลายเซ็น'}</button></div>` : ''}
  <div class="card">${M.hist.map(h => `<div class="li"><span>${shortDate(h.day)}</span><span class="grow">${h.in_t || h.out_t ? `${h.in_t || '–'} ถึง ${h.out_t || '–'}` : ''}</span>${tags(h)}</div>`).join('') || '<p class="sub">ยังไม่มีข้อมูล</p>'}</div>
  ${M.reqs.length ? `<h2>เรื่องที่แจ้งไว้</h2><div class="card">${M.reqs.map(r => `<div class="li"><span>${shortDate(r.day)}</span><span class="grow">${r.type === 'trip' ? 'ไปราชการ' : 'ลืมลงเวลา'}</span><span class="pill ${{ wait: 'late', ok: 'ok', no: 'none' }[r.status]}">${{ wait: 'รอรับรอง', ok: 'รับรองแล้ว', no: 'ไม่รับรอง' }[r.status]}</span></div>`).join('')}</div>` : ''}`;
  $('#app').innerHTML = `<main class="stack">${head(M.name)}${tab === 'home' ? home : tab === 'book' ? bookHtml(c.slice(0, 10)) : hist}</main><nav class="tabs" aria-label="เมนูหลัก">${[['home', 'ลงเวลา'], ['hist', 'เวลาของฉัน'], ...(s.teacherBook === 'off' ? [] : [['book', 'เล่ม']])].map(x => `<button aria-pressed="${tab === x[0]}" onclick="tab='${x[0]}';render()">${x[1]}</button>`).join('')}</nav>`;
  if (tab === 'book') openBook();
}
const tags = h => h.trip ? '<span class="pill trip">ไปราชการ</span>' : h.late ? '<span class="pill late">สาย</span>' : h.in_zone === 'out' || h.out_zone === 'out' ? '<span class="pill trip">นอกโรงเรียน</span>' : '<span class="pill ok">ปกติ</span>';

async function punch(kind, btn) {
  const msg = $('#msg'), b = btn.querySelector('b') || btn, old = b.textContent; if (msg) msg.textContent = '';
  btn.disabled = true; b.textContent = M.needGps ? 'กำลังเช็คตำแหน่ง...' : 'กำลังบันทึก...';
  try { const p = M.needGps ? await locate() : {}; await api('punch', { kind, ...p }); if ($('#dlg').open) closeSheet(); await load(); toast(kind === 'in' ? 'ลงเวลามาแล้ว' : 'ลงเวลากลับแล้ว'); }
  catch (e) { if ($('#dlg').open) closeSheet(); if (e.status === 401) return load(); btn.disabled = false; b.textContent = old; const m = $('#msg'); if (m) m.textContent = e.message; }
}
function askOut() { sheet(`<div class="stack"><h2>กลับบ้านแล้วใช่ไหม</h2><p>ระบบจะบันทึกเวลากลับตอนนี้</p><button class="btn" onclick="punch('out',this)">ใช่ ลงเวลากลับ</button><button class="btn l" onclick="closeSheet()">ยังไม่กลับ</button></div>`); }

/* ---------- ดูเล่มลงเวลา (ดูอย่างเดียว) ---------- */
function bookHtml(t) {
  bday = bday || t;
  return `<h1>เล่มลงเวลา</h1><div class="row" style="flex-wrap:nowrap"><button class="btn l" onclick="moveBook(-1)">ก่อน</button><input type="date" aria-label="เลือกวันที่" value="${bday}" max="${t}" onchange="if(this.value){bday=this.value;render()}" style="min-width:0"><button class="btn l" onclick="moveBook(1)" ${bday >= t ? 'disabled' : ''}>ถัดไป</button></div>
  <p style="text-align:center">${longDate(bday)}</p><p class="sub" id="bmsg" role="status" style="text-align:center">กำลังเปิดเล่ม...</p><div id="bpages" class="stack"></div>`;
}
function moveBook(n) { bday = new Date(Date.parse(bday) + n * 864e5).toISOString().slice(0, 10); render(); }
async function openBook() {
  const k = ++bTick, off = () => k !== bTick || !$('#bpages');
  try {
    const r = await api('book?d=' + bday); if (off()) return; D = r;
    const pages = await makeBook(D, [bday], null, off); if (!pages) return;
    bUrls.forEach(u => URL.revokeObjectURL(u)); bUrls = pages.map(p => URL.createObjectURL(p.blob));
    $('#bpages').innerHTML = bUrls.map((u, i) => `<a href="${u}" target="_blank" aria-label="เปิดหน้า ${i + 1} ขนาดเต็ม"><img class="page" src="${u}" alt="${esc(pages[i].title)}"></a>`).join('');
    $('#bmsg').textContent = r.leaveOk ? 'แตะที่หน้าเพื่อขยาย' : 'ดึงข้อมูลการลาไม่ได้ ข้อมูลอาจไม่ครบ';
  } catch (e) { if (!off()) { $('#bmsg').textContent = e.message; $('#bmsg').className = 'err'; } }
}

/* ---------- ไปราชการ / ลืมลงเวลา / ลา ---------- */
function other() {
  sheet(`<div class="stack"><h2>เลือกเรื่องที่ต้องการแจ้ง</h2><button class="big" onclick="reqForm('trip')"><b>ไปราชการ</b><span class="sub">บอกสถานที่ แล้วส่งให้ ผอ. รับรอง</span></button><button class="big" onclick="reqForm('forgot')"><b>ลืมลงเวลา</b><span class="sub">ขอแก้ย้อนหลัง พร้อมเหตุผล</span></button><button class="big" onclick="location.href='/'"><b>ลา</b><span class="sub">ไปที่ระบบลาออนไลน์</span></button><button class="btn l" onclick="closeSheet()">ปิด</button></div>`);
}
function reqForm(type) {
  const d = clock().slice(0, 10), trip = type === 'trip';
  sheet(`<form class="stack" id="rf"><h2>${trip ? 'ไปราชการ' : 'ลืมลงเวลา'}</h2>
  ${trip ? `<div class="two"><div><label for="d1">ตั้งแต่วันที่</label><input type="date" id="d1" value="${d}" required></div><div><label for="d2">ถึงวันที่</label><input type="date" id="d2" value="${d}" required></div></div>`
      : `<div><label for="d1">วันที่ลืม</label><input type="date" id="d1" value="${d}" max="${d}" required></div><div class="two"><div><label for="t1">เวลามา</label><input type="time" id="t1"></div><div><label for="t2">เวลากลับ</label><input type="time" id="t2"></div></div><p class="sub">กรอกเฉพาะเวลาที่ลืม</p>`}
  <div><label for="why">${trip ? 'สถานที่และเรื่อง' : 'เหตุผล'}</label><input id="why" maxlength="200" required></div><p class="err" role="alert"></p>
  <button class="btn">ส่งให้ ผอ. รับรอง</button><button type="button" class="btn l" onclick="closeSheet()">ยกเลิก</button></form>`);
  $('#rf').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => {
    await api('request', { type, day: $('#d1').value, day2: trip ? $('#d2').value : undefined, in_t: trip ? undefined : $('#t1').value, out_t: trip ? undefined : $('#t2').value, reason: $('#why').value });
    closeSheet(); tab = 'hist'; await load(); toast('ส่งแล้ว รอ ผอ. รับรอง');
  }); };
}
/* ---------- ลายเซ็นของฉัน: เซ็นด้วยนิ้ว / อัปโหลดรูป / ลบพื้นหลัง / ปรับขนาดและตำแหน่ง ---------- */
const SW = 780, SH = 234;   // สัดส่วนเท่าช่องลายมือชื่อในเล่ม
let SG = null;              // { src: canvas, s, x, y, own, dirty }
const newCv = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const loadPic = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('เปิดรูปนี้ไม่ได้ กรุณาใช้รูป JPG หรือ PNG')); i.src = u; });
function toCv(i, max = 1200) { const k = Math.min(1, max / Math.max(i.width, i.height)), c = newCv(i.width * k, i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c; }
// ตัดขอบว่างรอบลายเซ็น
function trimCv(c) {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let l = c.width, t = c.height, r = -1, b = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
  if (r < 0) return null;
  const o = newCv(r - l + 1, b - t + 1); o.getContext('2d').drawImage(c, -l, -t); return o;
}
// ลบพื้นหลังกระดาษ: เทียบกับสีกระดาษจริงในรูป ใช้ได้กับรูปถ่ายที่กระดาษไม่ขาวสนิท
function clearPaper(c) {
  const o = newCv(c.width, c.height), x = o.getContext('2d'); x.drawImage(c, 0, 0);
  const im = x.getImageData(0, 0, o.width, o.height), p = im.data, h = new Uint32Array(256); let n = 0;
  for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 200) { h[Math.min(p[i], p[i + 1], p[i + 2])]++; n++; }
  let paper = 255, k = 0; for (let v = 0, q = 0; v < 256; v++) { q += h[v]; if (q >= n * .6) { paper = v; break; } }
  if (!n || paper < 90) return null;
  const hi = paper * .84, lo = paper * .6;
  for (let i = 0; i < p.length; i += 4) { const m = Math.min(p[i], p[i + 1], p[i + 2]); if (m >= hi) p[i + 3] = 0; else if (m > lo) p[i + 3] = Math.round(p[i + 3] * (hi - m) / (hi - lo)); if (p[i + 3] > 40) k++; }
  if (!k) return null; x.putImageData(im, 0, 0); return trimCv(o);
}
function bake(w = SW, h = SH) {
  const o = newCv(w, h), c = SG.src, k = Math.min(w / c.width, h / c.height) * SG.s / 100, x = o.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.drawImage(c, (w - c.width * k) / 2 + SG.x / 100 * w, (h - c.height * k) / 2 + SG.y / 100 * h, c.width * k, c.height * k); return o;
}
async function sigEdit(btn) {
  await busy(btn, async () => { const r = await api('sig'); SG = { src: r.sig ? toCv(await loadPic(r.sig)) : null, s: 100, x: 0, y: 0, own: r.own, dirty: false }; sigUI(); });
}
function sigUI(msg = '') {
  const h = !!SG.src, sl = (k, l, a, b) => `<label class="sl"><span>${l}</span><input type="range" min="${a}" max="${b}" value="${SG[k]}" oninput="SG.${k}=+this.value;SG.dirty=true;sigShow()"></label>`;
  sheet(`<div class="stack"><h2>ลายเซ็นของฉัน</h2><div class="sigbox"><canvas id="sv" width="${SW}" height="${SH}" role="img" aria-label="ตัวอย่างลายเซ็น"></canvas><span>${h ? '' : 'ยังไม่มีลายเซ็น'}</span></div>
  <div class="two"><button class="btn" onclick="sigDraw()">เซ็นด้วยนิ้ว</button><button class="btn" onclick="$('#sf').click()">อัปโหลดรูป</button></div><input type="file" id="sf" accept="image/*" hidden onchange="sigFile(this)">
  ${h ? `<button class="btn l" onclick="sigClear()">ลบพื้นหลังขาว</button>${sl('s', 'ขนาด', 30, 200)}${sl('x', 'ซ้าย–ขวา', -40, 40)}${sl('y', 'บน–ล่าง', -40, 40)}` : ''}
  <p class="sub">ระบบจะใส่ลายเซ็นนี้ในเล่มลงเวลาเมื่อคุณกดลงเวลา</p><p class="err" role="alert">${esc(msg)}</p>
  <button class="btn g" id="ss" ${h ? '' : 'disabled'} onclick="sigSave(this)">บันทึกลายเซ็น</button>${SG.own ? '<button class="btn r" onclick="sigDel(this)">ลบลายเซ็น</button>' : ''}<button class="btn l" onclick="closeSheet()">ปิด</button></div>`);
  sigShow();
}
function sigShow() { const x = $('#sv').getContext('2d'); x.clearRect(0, 0, SW, SH); if (SG.src) x.drawImage(bake(), 0, 0); }
async function sigFile(i) {
  const f = i.files[0]; if (!f) return; const u = URL.createObjectURL(f);
  try { const c = toCv(await loadPic(u)); Object.assign(SG, { src: trimCv(c) || c, s: 100, x: 0, y: 0, dirty: true }); sigUI(); } catch (e) { sigUI(e.message); } finally { URL.revokeObjectURL(u); }
}
function sigClear() { const c = clearPaper(SG.src); if (!c) return sigUI('ลบพื้นหลังไม่ได้ ลองถ่ายใหม่บนกระดาษขาวในที่สว่าง'); Object.assign(SG, { src: c, dirty: true }); sigUI(); }
function sigDraw() {
  sheet(`<div class="stack"><h2>เซ็นชื่อในกรอบ</h2><canvas class="sig" id="pad" width="${SW}" height="${SW / 2}"></canvas><p class="err" role="alert"></p><button class="btn g" id="sk">ใช้ลายเซ็นนี้</button><button class="btn l" onclick="sigDraw()">ล้าง</button><button class="btn l" onclick="sigUI()">ย้อนกลับ</button></div>`);
  const c = $('#pad'), x = c.getContext('2d'); let on = false; x.lineWidth = 7; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#10204a';
  const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  c.onpointerdown = e => { on = true; $('#dlg .err').textContent = ''; c.setPointerCapture(e.pointerId); const p = at(e); x.beginPath(); x.arc(...p, 3.5, 0, 7); x.fill(); x.beginPath(); x.moveTo(...p); };
  c.onpointermove = e => { if (on) { x.lineTo(...at(e)); x.stroke(); } }; c.onpointerup = c.onpointercancel = () => on = false;
  $('#sk').onclick = () => { const t = trimCv(c); if (!t) { $('#dlg .err').textContent = 'ยังไม่ได้เซ็น'; return; } Object.assign(SG, { src: t, s: 100, x: 0, y: 0, dirty: true }); sigUI(); };
}
const sigSave = b => busy(b, async () => {
  let u = ''; for (const k of [1, .75, .5]) { const o = bake(SW * k, SH * k); if (!trimCv(o)) throw new Error('ลายเซ็นหลุดออกนอกกรอบ กรุณาปรับตำแหน่งใหม่'); u = o.toDataURL('image/png'); if (u.length <= 200000) break; }
  if (u.length > 200000) throw new Error('รูปละเอียดเกินไป กรุณากด "ลบพื้นหลังขาว" ก่อนบันทึก');
  await api('sig', { sig: u }); closeSheet(); await load(); toast('บันทึกลายเซ็นแล้ว');
});
const sigDel = b => { if (confirm('ลบลายเซ็นนี้ ถ้ามีลายเซ็นในระบบลา ระบบจะใช้ลายเซ็นนั้นแทน')) busy(b, async () => { await api('sig', { sig: '' }); closeSheet(); await load(); toast('ลบลายเซ็นแล้ว'); }); };
// นาฬิกาเดินเอง และเปลี่ยนปุ่มเป็น "ลงเวลากลับ" เมื่อถึงเวลา
let last = '';
setInterval(() => { if (!M || !M.bound) return; const c = clock(), t = c.slice(11, 16); if (t === last) return; const day = M.now.day !== c.slice(0, 10); last = t; if (day) load(); else if (tab === 'home' && !$('button.punch:disabled')) { const keep = $('#msg').textContent; render(); $('#msg').textContent = keep; } }, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && M && M.bound && !$('#dlg').open && !$('button.punch:disabled')) load(); });
load();
