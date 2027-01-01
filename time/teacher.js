let D = null, bday = '', bTick = 0, bUrls = [];
let M = null, tab = 'home', skew = 0;
const head = n => `<header class="head"><img src="logo.png" alt="ตราโรงเรียน"><div class="grow"><h3>${esc(n)}</h3><p class="sub">${esc(M.s.school)}</p></div></header>`;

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
  <form class="card stack" id="bf"><h1>เริ่มใช้งาน</h1><p>ใส่รหัส 6 หลักที่ได้จากแอดมิน ทำครั้งเดียว ครั้งต่อไประบบจะจำเครื่องนี้ได้เอง</p>
  <div><label for="code">รหัส 6 หลัก</label><input id="code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" required></div>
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
  const s = M.s, t = M.today || {}, c = clock(), day = c.slice(0, 10), time = c.slice(11, 16), late = time >= s.outFrom;
  const wait = M.reqs.find(r => r.type === 'forgot' && r.status === 'wait' && r.in_t && r.day === day);
  const state = (tone, icon, b, sub) => `<div class="punch wait ${tone}" role="status"><i>${ic(icon)}</i><div><b>${b}</b><span>${sub}</span></div></div>`;
  let box;
  if (!s.placed) box = state('off', 'warn', 'ยังไม่พร้อมใช้', 'แอดมินยังไม่ได้ตั้งตำแหน่งโรงเรียน');
  else if (t.out_t) box = state('', 'ok', 'ลงเวลาครบแล้ว', 'บันทึกเวลากลับแล้ว');
  else if (late) box = `<button class="punch out" onclick="askOut()"><i>${ic('home')}</i><div><b>ลงเวลากลับ</b><span>${t.in_t ? 'แตะตอนเลิกงาน' : 'วันนี้ยังไม่มีเวลามา'}</span></div></button>`;
  else if (t.in_t) box = state('', 'ok', 'ลงเวลามาแล้ว', `กดกลับได้ตั้งแต่ ${s.outFrom} น.`);
  else box = `<button class="punch" id="pin" onclick="pressIn(this)"><i>${ic('in')}</i><div><b>ลงเวลามา</b><span>แตะครั้งเดียว เสร็จเลย</span></div></button>`;
  const slot = (l, v, zone, note) => `<div><span>${l}</span><b>${v ? v + '<small> น.</small>' : '–'}</b>${v && (note || zone === 'out') ? `<em>${note || 'นอกโรงเรียน'}</em>` : ''}</div>`;
  const note = (b, sub, btn, go) => `<div class="note">${ic('warn')}<div class="grow"><b>${b}</b><span class="sub">${sub}</span></div><button class="btn s" onclick="${go}">${btn}</button></div>`;
  const home = `<section class="hero">${head(M.name)}<div class="clock"><p>${longDate(day)}</p><b id="clk">${time}</b></div>
  <div class="slots">${slot('เวลามา', t.in_t, t.in_zone, wait ? `รอรับรอง ${wait.in_t} น.` : t.late ? `สาย ${t.late} นาที` : '')}${slot('เวลากลับ', t.out_t, t.out_zone, '')}</div></section>
  ${box}<p class="err" id="msg" role="alert" style="text-align:center"></p>
  ${M.closed.length ? note(`ลืมกดออก ${M.closed.length} วัน`, 'รวบยืนยันทีเดียวได้', 'ยืนยัน', 'askClosed()') : ''}
  ${M.owed.length ? note(`ค้างลงเวลา ${M.owed.length} วัน`, M.owed.slice(0, 2).map(o => shortDate(o.day)).join(', ') + (M.owed.length > 2 ? ` และอีก ${M.owed.length - 2} วัน` : ''), 'ช่วยจัดการ', 'fixOwed()') : ''}
  ${s.sigMode === 'auto' && !M.hasSig ? note('ยังไม่มีลายเซ็น', 'เพิ่มครั้งเดียว ใช้ในเล่มได้ตลอด', 'เพิ่ม', 'sigEdit(this)') : ''}
  <div class="tiles">${[['t1', 'car', 'ไปราชการ', "reqForm('trip')"], ['t2', 'edit', 'ลืมลงเวลา', "reqForm('forgot')"], ['t3', 'leave', 'ลา', "location.href='/'"]].map(x => `<button onclick="${x[3]}"><i class="${x[0]}">${ic(x[1])}</i>${x[2]}</button>`).join('')}</div>
  <h2 class="sec">สัปดาห์นี้</h2>${week(day)}
  <p class="sub" style="text-align:center">${M.needGps ? `ในระยะ ${s.near} เมตรนับว่าอยู่ในโรงเรียน` : 'กรุณาลงเวลาเมื่อถึงโรงเรียน ระบบไม่ได้เช็คตำแหน่ง'}</p>`;
  const mo = M.hist.filter(h => h.day.slice(0, 7) === day.slice(0, 7));
  const hist = `${head(M.name)}<h1>เวลาของฉัน</h1>
  <div class="card tot">${[['มา', mo.filter(h => h.in_t || h.out_t).length, 'วัน'], ['สาย', mo.filter(h => h.late).length, 'ครั้ง'], ['ค้างลงเวลา', M.owed.length, 'วัน']].map(x => `<div><b>${x[1]}</b><span>${x[0]} (${x[2]})</span></div>`).join('')}</div>
  <p class="sub" style="margin-top:-4px">มาและสาย นับเฉพาะเดือน${MON[+day.slice(5, 7) - 1]}</p>
  ${M.owed.length ? note(`ค้างลงเวลา ${M.owed.length} วัน`, 'กรอกครั้งเดียวหลายวันได้', 'ช่วยจัดการ', 'fixOwed()') : ''}
  <div class="card">${M.hist.map(h => `<div class="li"><span>${shortDate(h.day)}<small>${DAY[wd(h.day)]}</small></span><span class="grow">${h.in_t || h.out_t ? `${h.in_t || '–'} ถึง ${h.out_t ? h.out_t + '\u00a0น.' : h.au ? h.au + '\u00a0น.' : '–'}${h.au ? '<br><span class="sub">ลืมกดออก รอยืนยัน</span>' : ''}` : ''}</span>${h.au ? '<button class="btn s l" onclick="askClosed()">ยืนยัน</button>' : tags(h)}</div>`).join('') || '<p class="sub">ยังไม่มีข้อมูล เริ่มนับเมื่อลงเวลาครั้งแรก</p>'}</div>
  ${M.reqs.length ? `<h2 class="sec">เรื่องที่แจ้งไว้</h2><div class="card">${M.reqs.map(r => `<div class="li"><span>${shortDate(r.day)}</span><span class="grow">${r.type === 'trip' ? 'ไปราชการ' : 'ลืมลงเวลา'}</span><span class="pill ${{ wait: 'late', ok: 'ok', no: 'none' }[r.status]}">${{ wait: 'รอรับรอง', ok: 'รับรองแล้ว', no: 'ไม่รับรอง' }[r.status]}</span></div>`).join('')}</div>` : ''}
  ${s.sigMode === 'auto' ? `<h2 class="sec">ลายเซ็น</h2><div class="card row"><span class="grow">${M.hasSig ? 'มีลายเซ็นสำหรับใส่ในเล่มแล้ว' : 'ยังไม่มีลายเซ็นสำหรับใส่ในเล่ม'}</span><button class="btn s ${M.hasSig ? 'l' : ''}" onclick="sigEdit(this)">${M.hasSig ? 'จัดการ' : 'เพิ่มลายเซ็น'}</button></div>` : ''}`;
  $('#app').innerHTML = `<main class="stack">${tab === 'home' ? home : tab === 'book' ? bookHtml(day) : hist}</main><nav class="tabs" aria-label="เมนูหลัก">${[['home', 'ลงเวลา', 'clock'], ['hist', 'เวลาของฉัน', 'list'], ...(s.teacherBook === 'off' ? [] : [['book', 'เล่ม', 'book']])].map(x => `<button aria-pressed="${tab === x[0]}" onclick="tab='${x[0]}';render();scrollTo(0,0)">${ic(x[2])}${x[1]}</button>`).join('')}</nav>`;
  if (tab === 'book') openBook();
}
// จันทร์–ศุกร์ของสัปดาห์นี้ (เสาร์–อาทิตย์แสดงสัปดาห์ที่เพิ่งผ่านไป)
function week(day) {
  const mon = addDay(day, -((wd(day) + 6) % 7));
  return `<div class="card week">${[0, 1, 2, 3, 4].map(i => { const d = addDay(mon, i), h = M.hist.find(x => x.day === d), v = h?.trip ? ['trip', 'ราชการ'] : h?.in_t ? [h.late ? 'late' : 'ok', h.in_t] : M.owed.some(o => o.day === d) ? ['late', 'ค้าง'] : ['', '–']; return `<div class="${d === day ? 'now' : ''}">${['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.'][i]}<b>${+d.slice(8)}</b><strong class="${v[0]}">${v[1]}</strong></div>`; }).join('')}</div>`;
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
  try { const p = M.needGps ? await locate() : {}; await api('punch', { kind, ...p }); if ($('#dlg').open) closeSheet(); await load(); toast(kind === 'in' ? 'ลงเวลามาแล้ว' : 'ลงเวลากลับแล้ว'); }
  catch (e) { if ($('#dlg').open) closeSheet(); if (e.status === 401) return load(); btn.disabled = false; b.textContent = old; const m = $('#msg'); if (m) m.textContent = e.message; }
}
// วันที่ลืมกดออก: ครูเลือกเวลาที่กลับเป็นส่วนใหญ่ครั้งเดียว แก้เฉพาะวันที่ต่าง แล้วยืนยันพร้อมกัน
function askClosed() {
  const list = M.closed; if (!list.length) return; const one = list.length === 1;
  sheet(`<form class="stack" id="cf"><h2>ลืมกดออก ${list.length} วัน</h2><p>${one ? 'วันนั้นกลับกี่โมง' : 'ส่วนใหญ่กลับกี่โมง แตะแล้วจะใส่ให้ทุกวัน วันไหนต่างค่อยแก้'}</p>
  <div class="chips c4">${['16:30', '17:00', '17:30', '18:00'].map(x => `<button type="button" onclick="fillOut(this,'${x}')" aria-pressed="false">${x}</button>`).join('')}</div>
  <div class="cd">${list.map((h, i) => `<div><label for="c${i}">${DAY[wd(h.day)]} ${shortDate(h.day)}<small>มา ${h.in_t} น.</small></label><input type="time" id="c${i}" oninput="countOut()"></div>`).join('')}</div>
  ${one ? '' : '<p class="sub">วันที่จำไม่ได้ เว้นว่างไว้ก่อนได้</p>'}<p class="err" role="alert"></p><button class="btn g" id="cb" disabled>ยืนยันเวลากลับ</button><button type="button" class="btn l" onclick="closeSheet()">ไว้ทีหลัง</button></form>`);
  $('#cf').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => {
    const r = await api('confirmout', { items: list.map((h, i) => ({ day: h.day, out_t: $('#c' + i).value })).filter(x => x.out_t) });
    await load(); closeSheet(); toast(`ยืนยันแล้ว ${r.done} วัน` + (M.hasSig ? ' ลายเซ็นเข้าเล่มแล้ว' : ' กรุณาเพิ่มลายเซ็นด้วย'));
  }); };
}
function fillOut(b, v) { $$('#cf .chips button').forEach(x => x.setAttribute('aria-pressed', x === b)); M.closed.forEach((h, i) => { if (v > h.in_t) $('#c' + i).value = v; }); countOut(); }
function countOut() { const n = $$('#cf .cd input').filter(x => x.value).length; $('#cb').disabled = !n; $('#cb').textContent = n ? `ยืนยัน ${n} วัน` : 'ยืนยันเวลากลับ'; }
function askOut() { sheet(`<div class="stack"><h2>กลับบ้านแล้วใช่ไหม</h2><p>ระบบจะบันทึกเวลากลับตอนนี้</p><button class="btn" onclick="punch('out',this)">ใช่ ลงเวลากลับ</button><button class="btn l" onclick="closeSheet()">ยังไม่กลับ</button></div>`); }

/* ---------- ดูเล่มลงเวลา (ดูอย่างเดียว) ---------- */
function bookHtml(t) {
  bday = bday || t;
  return `${head(M.name)}<h1>เล่มลงเวลา</h1>${dateNav(bday, 'goBook', t)}<p class="sub" id="bmsg" role="status" style="text-align:center">กำลังเปิดเล่ม...</p><div id="bpages" class="stack"></div>`;
}
function goBook(d) { if (d > clock().slice(0, 10)) return; bday = d; render(); }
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
  ${list.map((o, i) => `<fieldset class="owe"><legend>${DAY[wd(o.day)]} ${shortDate(o.day)}</legend><div class="two">${[['in', 'เวลามา', o.in, o.in_t], ['out', 'เวลากลับ', o.out, o.out_t]].map(x => `<div><label for="o${x[0]}${i}">${x[1]}</label>${x[2] ? `<input type="time" id="o${x[0]}${i}">` : `<b id="o${x[0]}${i}" class="ok had">${x[3] ? x[3] + ' น.' : x[0] === 'out' && o.au ? o.au + ' น.' : 'ส่งแล้ว'}</b>`}</div>`).join('')}</div>${o.in && o.out ? `<button type="button" class="btn s l" onclick="reqForm('trip','${o.day}')">วันนั้นไปราชการ</button> <button type="button" class="btn s l" onclick="location.href='/'">วันนั้นลา</button>` : ''}</fieldset>`).join('')}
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
