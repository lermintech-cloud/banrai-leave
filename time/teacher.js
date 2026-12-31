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
  else box = `<button class="punch" id="pin" onclick="pressIn(this)">${IN}<b>ลงเวลามา</b><span>แตะครั้งเดียว เสร็จเลย</span></button>`;
  const wait = M.reqs.find(r => r.type === 'forgot' && r.status === 'wait' && r.in_t && r.day === c.slice(0, 10));
  const home = `<div class="clock"><p>${longDate(c.slice(0, 10))}</p><b id="clk">${time}</b></div>${box}
  ${M.hist.some(h => h.au) ? `<div class="card row"><span class="grow"><b class="late">ลืมกดออก ${shortDate(M.hist.find(h => h.au).day)}</b><br><span class="sub">ระบบลงเวลาออกให้ ${M.hist.find(h => h.au).au} น. แตะเพื่อยืนยันเวลาจริงและใส่ลายเซ็น</span></span><button class="btn s" onclick="askClosed()">ยืนยัน</button></div>` : ''}
  ${M.owed.length ? `<div class="card row"><span class="grow"><b class="late">ค้างลงเวลา ${M.owed.length} วัน</b><br><span class="sub">${M.owed.slice(0, 3).map(o => shortDate(o.day)).join(', ')}${M.owed.length > 3 ? ' และอื่น ๆ' : ''}</span></span><button class="btn s" onclick="fixOwed()">ช่วยจัดการ</button></div>` : ''}
  <p class="err" id="msg" role="alert" style="text-align:center"></p>
  <div class="two">${[['เวลามา', t.in_t, t.in_zone, t.late], ['เวลากลับ', t.out_t, t.out_zone]].map(x => `<div class="card time"><span class="sub">${x[0]}</span><b>${x[1] ? x[1] + '<small> น.</small>' : '–'}</b>${x[1] ? `<span class="pill ${x[3] ? 'late' : 'ok'}">${x[3] && wait ? `รอรับรอง ${wait.in_t} น.` : x[3] ? `สาย ${x[3]} นาที` : x[2] === 'out' ? '' : 'เรียบร้อย'}</span>${x[2] === 'out' ? '<span class="pill trip" style="margin:0">นอกโรงเรียน</span>' : ''}` : ''}</div>`).join('')}</div>
  <p class="sub" style="text-align:center">${M.needGps ? `ในระยะ ${s.near} เมตรนับว่าอยู่ในโรงเรียน` : 'กรุณาลงเวลาเมื่อถึงโรงเรียน ระบบไม่ได้เช็คตำแหน่ง'}</p>
  ${s.sigMode === 'auto' && !M.hasSig ? `<div class="card row"><span class="grow">ยังไม่มีลายเซ็นในเล่ม</span><button class="btn s" onclick="sigEdit(this)">เพิ่มลายเซ็น</button></div>` : ''}<button class="btn l" onclick="other()">ไปราชการ / ลืมลงเวลา / ลา</button>`;
  const hist = `<h1>เวลาของฉัน</h1><div class="card row"><span class="grow">${M.owed.length ? `<b class="late">ค้างลงเวลา ${M.owed.length} วัน</b>` : '<b class="ok">ไม่มีวันค้างลงเวลา</b>'}</span>${M.owed.length ? '<button class="btn s" onclick="fixOwed()">ช่วยจัดการ</button>' : ''}</div>${s.sigMode === 'auto' ? `<div class="card row"><span class="grow">${M.hasSig ? 'มีลายเซ็นสำหรับใส่ในเล่มแล้ว' : 'ยังไม่มีลายเซ็นสำหรับพิมพ์ลงเล่ม'}</span><button class="btn s ${M.hasSig ? 'l' : ''}" onclick="sigEdit(this)">${M.hasSig ? 'จัดการลายเซ็น' : 'เพิ่มลายเซ็น'}</button></div>` : ''}
  <div class="card">${M.hist.map(h => `<div class="li"><span>${shortDate(h.day)}</span><span class="grow">${h.in_t || h.out_t ? `${h.in_t ? h.in_t + '\u00a0น.' : '–'} ถึง ${h.out_t ? h.out_t + '\u00a0น.' : h.au ? h.au + '\u00a0น. <span class="sub">(ระบบปิดให้)</span>' : '–'}` : ''}</span>${tags(h)}</div>`).join('') || '<p class="sub">ยังไม่มีข้อมูล</p>'}</div>
  ${M.reqs.length ? `<h2>เรื่องที่แจ้งไว้</h2><div class="card">${M.reqs.map(r => `<div class="li"><span>${shortDate(r.day)}</span><span class="grow">${r.type === 'trip' ? 'ไปราชการ' : 'ลืมลงเวลา'}</span><span class="pill ${{ wait: 'late', ok: 'ok', no: 'none' }[r.status]}">${{ wait: 'รอรับรอง', ok: 'รับรองแล้ว', no: 'ไม่รับรอง' }[r.status]}</span></div>`).join('')}</div>` : ''}`;
  $('#app').innerHTML = `<main class="stack">${head(M.name)}${tab === 'home' ? home : tab === 'book' ? bookHtml(c.slice(0, 10)) : hist}</main><nav class="tabs" aria-label="เมนูหลัก">${[['home', 'ลงเวลา'], ['hist', 'เวลาของฉัน'], ...(s.teacherBook === 'off' ? [] : [['book', 'เล่ม']])].map(x => `<button aria-pressed="${tab === x[0]}" onclick="tab='${x[0]}';render()">${x[1]}</button>`).join('')}</nav>`;
  if (tab === 'book') openBook();
}
const tags = h => !h.trip && !h.late && (h.cl || h.co) ? '<span class="pill ok">ผอ. รับรอง</span>' : h.trip ? '<span class="pill trip">ไปราชการ</span>' : h.late ? '<span class="pill late">สาย</span>' : h.in_zone === 'out' || h.out_zone === 'out' ? '<span class="pill trip">นอกโรงเรียน</span>' : '<span class="pill ok">ปกติ</span>';

/* กดหลังเวลาสาย: ถามก่อนว่าเพิ่งมาถึง หรือมาแล้วแต่ลืมกด • เวลาที่กดจริงบันทึกไว้เสมอ เวลาที่มาถึงใช้เมื่อ ผอ. รับรอง */
function pressIn(btn) {
  const c = clock(), now = c.slice(11, 16), w = wd(c.slice(0, 10));
  if (!(w % 6) || now <= M.s.lateAfter) return punch('in', btn);
  sheet(`<div class="stack"><h2>เลย ${M.s.lateAfter} น. แล้ว</h2><button class="btn g" style="min-height:64px;font-size:19px" onclick="forgotIn()">มาถึงแล้ว แต่ลืมกด</button><button class="btn l" style="min-height:56px" onclick="closeSheet();punch('in',$('#pin'))">เพิ่งมาถึง</button><button class="btn l" onclick="closeSheet()">ปิด</button></div>`);
}
function forgotIn() {
  const l = +M.s.lateAfter.slice(0, 2) * 60 + +M.s.lateAfter.slice(3), f = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  sheet(`<form class="stack" id="ff"><h2>มาถึงโรงเรียนจริงกี่โมง</h2><div class="chips">${[75, 60, 45, 30, 15, 5].map(d => `<button type="button" onclick="$('#ft').value='${f(l - d)}';$$('.chips button').forEach(b=>b.setAttribute('aria-pressed',b===this))" aria-pressed="false">${f(l - d)}</button>`).join('')}</div>
  <div><label for="ft">หรือใส่เวลาเอง</label><input type="time" id="ft" max="${clock().slice(11, 16)}" required></div><p class="sub">ผอ. จะเห็นทั้งเวลานี้และเวลาที่กดจริง เมื่อรับรองแล้วเล่มจะใช้เวลาที่มาถึง</p><p class="err" role="alert"></p><button class="btn g">ลงเวลาและส่งให้ ผอ. รับรอง</button><button type="button" class="btn l" onclick="closeSheet()">ยกเลิก</button></form>`);
  $('#ff').onsubmit = e => { e.preventDefault(); const t = $('#ft').value, day = clock().slice(0, 10); busy(e.submitter, async () => {
    if (t >= clock().slice(11, 16)) throw new Error('เวลาที่มาถึงต้องก่อนเวลาตอนนี้');
    const p = M.needGps ? await locate() : {}; await api('punch', { kind: 'in', ...p });
    try { await api('request', { type: 'forgot', day, in_t: t, reason: 'มาถึงแล้วแต่ลืมกดลงเวลา' }); } catch (x) { closeSheet(); await load(); return toast('ลงเวลาแล้ว แต่ส่งเรื่องไม่สำเร็จ กรุณาแจ้งลืมลงเวลาอีกครั้ง'); }
    await load();
    closeSheet(); toast('ลงเวลาแล้ว รอ ผอ. รับรอง');
  }); };
}
async function punch(kind, btn) {
  const msg = $('#msg'), b = btn.querySelector('b') || btn, old = b.textContent; if (msg) msg.textContent = '';
  btn.disabled = true; b.textContent = M.needGps ? 'กำลังเช็คตำแหน่ง...' : 'กำลังบันทึก...';
  try { const p = M.needGps ? await locate() : {}; await api('punch', { kind, ...p }); if ($('#dlg').open) closeSheet(); await load(); toast(kind === 'in' ? 'ลงเวลามาแล้ว' : 'ลงเวลากลับแล้ว'); if (kind === 'in') askClosed(); }
  catch (e) { if ($('#dlg').open) closeSheet(); if (e.status === 401) return load(); btn.disabled = false; b.textContent = old; const m = $('#msg'); if (m) m.textContent = e.message; }
}
// วันที่ลืมกดออก: ถามเวลากลับจริงทีละวัน
function askClosed() {
  const h = M.hist.find(x => x.au); if (!h) return;
  const c = ['16:30', '17:00', '17:30', '18:00'].filter(x => x > h.in_t);
  sheet(`<form class="stack" id="cf"><h2>${longDate(h.day)}<br>กลับกี่โมง</h2><p>วันนั้นลืมกดออก ระบบลงเวลาออกให้ ${h.au} น. ไว้ก่อน เลือกเวลาที่กลับจริง แล้วลายเซ็นของคุณจะเข้าเล่ม</p><div class="chips">${c.map(x => `<button type="button" onclick="$('#ct').value='${x}';$$('.chips button').forEach(b=>b.setAttribute('aria-pressed',b===this))" aria-pressed="false">${x}</button>`).join('')}</div>
  <div><label for="ct">หรือใส่เวลาเอง</label><input type="time" id="ct" required></div><p class="err" role="alert"></p><button class="btn g">ยืนยันเวลานี้</button><button type="button" class="btn l" onclick="closeSheet()">ไว้ทีหลัง</button></form>`);
  $('#cf').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => {
    await api('confirmout', { day: h.day, out_t: $('#ct').value }); await load(); closeSheet(); toast(M.hasSig ? 'ยืนยันแล้ว ลายเซ็นเข้าเล่มแล้ว' : 'ยืนยันแล้ว กรุณาเพิ่มลายเซ็นด้วย'); askClosed();
  }); };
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

/* ---------- วันที่ค้างลงเวลา: กรอกเวลาจริงหลายวันในหน้าเดียว ส่งให้ ผอ. รับรอง ---------- */
function fixOwed() {
  const list = M.owed.slice(0, 10);
  sheet(`<form class="stack" id="of"><h2>ค้างลงเวลา ${M.owed.length} วัน</h2><p>ใส่เวลาที่มาและกลับจริง วันไหนยังไม่แน่ใจให้เว้นว่างไว้ก่อน</p>
  ${list.map((o, i) => `<fieldset class="owe"><legend>${DAY[wd(o.day)]} ${shortDate(o.day)}</legend><div class="two">${[['in', 'เวลามา', o.in, o.in_t], ['out', 'เวลากลับ', o.out, o.out_t]].map(x => `<div><label for="o${x[0]}${i}">${x[1]}</label>${x[2] ? `<input type="time" id="o${x[0]}${i}">` : `<b id="o${x[0]}${i}" class="ok had">${x[3] ? x[3] + ' น.' : x[0] === 'out' && o.au ? 'ระบบปิดให้' : 'ส่งแล้ว'}</b>`}</div>`).join('')}</div>${o.in && o.out ? `<button type="button" class="btn s l" onclick="reqForm('trip','${o.day}')">วันนั้นไปราชการ</button> <button type="button" class="btn s l" onclick="location.href='/'">วันนั้นลา</button>` : ''}</fieldset>`).join('')}
  ${M.owed.length > 10 ? '<p class="sub">แสดงครั้งละ 10 วัน ส่งแล้ววันที่เหลือจะขึ้นมาต่อ</p>' : ''}<div><label for="ow">เหตุผล</label><input id="ow" maxlength="200" value="ลืมกดลงเวลา" required></div>
  <p class="err" role="alert"></p><button class="btn g">ส่งให้ ผอ. รับรอง</button><button type="button" class="btn l" onclick="closeSheet()">ไว้ทีหลัง</button></form>`);
  $('#of').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => {
    const v = id => $('#' + id).value || undefined, reason = $('#ow').value;
    const go = list.map((o, i) => ({ type: 'forgot', day: o.day, in_t: o.in ? v('oin' + i) : undefined, out_t: o.out ? v('oout' + i) : undefined, a: o.in_t, b: o.out_t })).filter(r => r.in_t || r.out_t);
    if (!go.length) throw new Error('กรุณาใส่เวลาอย่างน้อย 1 วัน');
    for (const r of go) if ((r.in_t || r.a) && (r.out_t || r.b) && (r.in_t || r.a) >= (r.out_t || r.b)) throw new Error(`${shortDate(r.day)} เวลากลับต้องหลังเวลามา`);
    let n = 0, bad = ''; for (const { a, b, ...r } of go) { try { await api('request', { ...r, reason }); n++; } catch (x) { bad = x.message; break; } }
    await load(); if (!bad) closeSheet(); else { fixOwed(); $('#of .err').textContent = `ส่งแล้ว ${n} วัน ที่เหลือส่งไม่สำเร็จ: ${bad}`; }
    if (n) toast(`ส่งแล้ว ${n} วัน รอ ผอ. รับรอง`);
  }); };
}

/* ---------- ไปราชการ / ลืมลงเวลา / ลา ---------- */
function other() {
  sheet(`<div class="stack"><h2>เลือกเรื่องที่ต้องการแจ้ง</h2><button class="big" onclick="reqForm('trip')"><b>ไปราชการ</b><span class="sub">บอกสถานที่ แล้วส่งให้ ผอ. รับรอง</span></button><button class="big" onclick="reqForm('forgot')"><b>ลืมลงเวลา</b><span class="sub">ขอแก้ย้อนหลัง พร้อมเหตุผล</span></button><button class="big" onclick="location.href='/'"><b>ลา</b><span class="sub">ไปที่ระบบลาออนไลน์</span></button><button class="btn l" onclick="closeSheet()">ปิด</button></div>`);
}
function reqForm(type, on) {
  const d = on || clock().slice(0, 10), trip = type === 'trip';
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
// ลายเซ็นของครู (เครื่องมืออยู่ใน sig.js)
SIGC = { path: 'sig', note: 'ระบบจะใส่ลายเซ็นนี้ในเล่มลงเวลาเมื่อคุณกดลงเวลา', del: 'ลบลายเซ็นนี้ ถ้ามีลายเซ็นในระบบลา ระบบจะใช้ลายเซ็นนั้นแทน', done: () => load() };
// นาฬิกาเดินเอง และเปลี่ยนปุ่มเป็น "ลงเวลากลับ" เมื่อถึงเวลา
let last = '';
setInterval(() => { if (!M || !M.bound) return; const c = clock(), t = c.slice(11, 16); if (t === last) return; const day = M.now.day !== c.slice(0, 10); last = t; if (day) load(); else if (tab === 'home' && !$('button.punch:disabled')) { const keep = $('#msg').textContent; render(); $('#msg').textContent = keep; } }, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && M && M.bound && !$('#dlg').open && !$('button.punch:disabled')) load(); });
load();
