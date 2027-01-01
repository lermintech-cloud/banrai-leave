let role = null, view = 'day', day = '', month = '', D = null, bookSpan = 'day', noNote = false; try { noNote = localStorage.getItem('bt_nonote') === '1'; } catch { }
// [หน้า, ชื่อเต็ม (คอม), ชื่อสั้น (มือถือ), ไอคอน, แสดงในแถบล่างของมือถือ: a = แอดมิน, d = ผอ.]
const NAV = [['day', 'วันนี้', 'วันนี้', 'clock', 'ad'], ['sign', 'ผอ. รับรอง / ลงนาม', 'ลงนาม', 'sign', 'ad'], ['book', 'เล่มลงเวลา', 'เล่ม', 'book', 'ad'], ['teachers', 'รายชื่อครู', 'ครู', 'users', 'a'], ['month', 'สรุปรายเดือน', 'รายเดือน', 'chart', 'd'], ['qr', 'QR ติดโรงเรียน', '', 'qr', ''], ['settings', 'ตั้งค่า', '', 'gear', ''], ['log', 'บันทึกของระบบ', '', 'log', '']];
const navOf = () => NAV.filter(n => role === 'admin' || !['teachers', 'qr', 'settings', 'log'].includes(n[0]));
const app = $('#app');

let wantSign = location.hash === '#sign';   // มาจากปุ่ม "ผอ. ลงนาม" ในหน้าหลัก
async function start() {
  try { const s = await api('session'); role = s.role; if (role) { if (wantSign) { view = 'sign'; goneSign(); } show(view); } else loginPage(s.fresh); }
  catch (e) { app.innerHTML = `<p class="err">${esc(e.message)}</p><button class="btn" onclick="start()">ลองใหม่</button>`; }
}
const goneSign = () => { wantSign = false; history.replaceState(null, '', location.pathname); };
/* ---------- เข้าสู่ระบบ ---------- */
function loginPage(fresh) {
  app.innerHTML = `<form class="card stack" id="lf" style="max-width:430px;width:100%;margin:7vh auto 0;gap:18px;padding:26px 22px"><div style="text-align:center"><img src="logo.png" alt="ตราโรงเรียน" style="height:92px"><h1>ระบบลงเวลาครู</h1><p class="sub">โรงเรียนบ้านไร่</p></div>
  ${fresh ? '<p>ใช้ครั้งแรก ยืนยันด้วยรหัสผู้ดูแลของระบบลา แล้วตั้งรหัสใหม่สำหรับระบบลงเวลาอย่างน้อย 6 ตัว</p><div><label for="lv">รหัสผู้ดูแลระบบลา</label><input id="lv" type="password" autocomplete="off" required></div>' : `<div role="group" aria-label="เข้าใช้ในฐานะ" class="seg">${[['admin', 'แอดมิน / ธุรการ'], ['director', 'ผู้อำนวยการ']].map(x => `<button type="button" data-role="${x[0]}" aria-pressed="${(wantSign ? 'director' : 'admin') === x[0]}" onclick="$('#lr').value='${x[0]}';$$('.seg button').forEach(b=>b.setAttribute('aria-pressed',b===this));$('#lp').focus()">${x[1]}</button>`).join('')}</div><input type="hidden" id="lr" value="${wantSign ? 'director' : 'admin'}">`}
  <div><label for="lp">${fresh ? 'ตั้งรหัสแอดมิน' : 'รหัส'}</label><input id="lp" type="password" autocomplete="${fresh ? 'new-password' : 'current-password'}" required></div>
  <p class="err" role="alert"></p><button class="btn">${fresh ? 'ตั้งรหัสและเริ่มใช้' : 'เข้าสู่ระบบ'}</button><a class="btn l" href="/">กลับหน้าหลัก</a></form>`;
  $('#lf').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { const r = await api(fresh ? 'setup' : 'login', { pin: $('#lp').value, leavePin: fresh ? $('#lv').value : undefined, role: fresh ? 'admin' : $('#lr').value }); role = r.role; view = fresh ? 'settings' : wantSign && role === 'director' ? 'sign' : 'day'; goneSign(); show(view); }); };
}
function moreMenu() {
  const k = role === 'director' ? 'd' : 'a';
  sheet(`<div class="more">${navOf().filter(n => !n[4].includes(k)).map(n => `<button onclick="closeSheet();show('${n[0]}')">${ic(n[3])}${n[1]}</button>`).join('')}<a href="/">${ic('home')}หน้าหลัก</a><button onclick="closeSheet();logout()">${ic('out')}ออกจากระบบ</button></div><button class="btn l" style="width:100%;margin-top:12px" onclick="closeSheet()">ปิด</button>`);
}
async function logout() { await api('logout', {}).catch(() => { }); role = null; app.innerHTML = ''; start(); }

async function show(v) {
  const moved = view !== v; view = v; document.body.classList.remove('pslips'); $('#slips')?.remove();
  const nav = navOf(), k = role === 'director' ? 'd' : 'a', inBar = nav.some(n => n[0] === v && n[4].includes(k));
  if (moved || !$('#v')) {
    app.innerHTML = `<div class="shell"><header class="top noprint"><img src="logo.png" alt="ตราโรงเรียน"><div class="grow"><b>ระบบลงเวลาครู</b><p class="sub">${role === 'director' ? 'ผู้อำนวยการ' : 'แอดมิน / ธุรการ'}</p></div></header>
    <nav class="menu noprint" aria-label="เมนู">${nav.map(n => `<button class="${n[4].includes(k) ? '' : 'x'}" aria-pressed="${v === n[0]}" onclick="show('${n[0]}')">${ic(n[3])}<span class="lg">${n[1]}</span><span class="sm">${n[2]}</span></button>`).join('')}<button class="mo" aria-pressed="${!inBar}" onclick="moreMenu()">${ic('more')}เพิ่มเติม</button><hr><a class="x" href="/">${ic('home')}หน้าหลัก</a><button class="x" onclick="logout()">${ic('out')}ออกจากระบบ</button></nav>
    <div id="v" class="stack" style="margin-top:14px"></div></div>`;
    scrollTo(0, 0);
  }
  if (moved || !$('#v').children.length) $('#v').innerHTML = '<div role="status" aria-label="กำลังโหลด" class="stack"><div class="sk"></div><div class="sk" style="height:220px"></div></div>';
  try { await VIEWS[v](); }
  catch (e) { if (e.status === 401) { role = null; return start(); } if (view === v) $('#v').innerHTML = `<p class="err">${esc(e.message)}</p><button class="btn" onclick="show('${v}')">ลองใหม่</button>`; }
}

const status = r => [r.a.au ? `<span class="pill trip">ลืมกดออก ${r.a.au} น.</span>` : '', r.a.cl ? '<span class="pill ok">ผอ. รับรองว่ามาก่อนเวลา</span>' : '', r.a.co && !r.a.out_t ? '<span class="pill ok">ผอ. รับรองว่าอยู่ถึงเลิกงาน</span>' : '', r.came && r.a.late ? `<span class="pill late">สาย ${r.a.late} นาที</span>` : r.came && !r.away && !r.a.cl ? '<span class="pill ok">ปกติ</span>' : '', r.away ? '<span class="pill trip">นอกโรงเรียน</span>' : '', r.a.trip ? `<span class="pill trip">ไปราชการ</span>` : '', r.l ? `<span class="pill leave">${esc(leaveName(r.l))}${r.l.s === 'wait' ? ' (รออนุญาต)' : ''}</span>` : '', r.kind === 'none' && !r.l ? '<span class="pill none">ยังไม่ลงเวลา</span>' : ''].join('');
const leaveWarn = () => D.leaveOk ? '' : '<p class="err noprint">ดึงข้อมูลจากระบบลาไม่ได้ ข้อมูลการลาอาจไม่ครบ</p>';
let dayF = '';
const goDay = d => { day = d; show(view); }, goMonth = m => { month = m; show(view); };
function filterD() {
  const q = $('#dq').value.trim().toLowerCase(); let n = 0;
  $$('.kpi').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === dayF));
  $$('.pr').forEach(e => { const k = e.dataset.k.split(' '), ok = e.dataset.q.includes(q) && (!dayF || k.includes(dayF)); e.hidden = !ok; if (ok) n++; });
  $('#dn').textContent = `${n} คน`; $('#dz').hidden = n > 0 || !$$('.pr').length;
}
const monthEnd = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).toISOString().slice(0, 10);
async function today() { if (!day) { const g = new Date(Date.now() + 7 * 3600e3).toISOString(); day = g.slice(0, 10); month = g.slice(0, 7); } }

const VIEWS = {
  async day() {
    await today(); D = await api(`days?a=${day}&b=${day}`);
    const rs = rowsOf(day), n = f => count(rs, f), order = { none: 0, come: 1, trip: 2, leave: 3 }, came = n(r => r.came), dir = role === 'director', fg = D.reqs.filter(q => q.type === 'forgot').length;
    const todo = (icon, b, sub, btn, go) => `<div class="li"><span>${ic(icon)}</span><span class="grow"><b>${b}</b><br><span class="sub">${sub}</span></span><button class="btn s" onclick="${go}">${btn}</button></div>`;
    const tasks = [D.uncert ? todo('clock', `มีคนกดช้า ${D.uncert} รายการ`, 'รับรองคนที่มาก่อนเวลาแต่ลืมกด', 'รับรอง', "show('sign')") : '', D.unsigned ? todo('sign', `ยังไม่ได้ลงนาม ${D.unsigned} วัน`, 'ลงนามพร้อมกันหลายวันได้', 'ลงนาม', "show('sign')") : ''].join('');
    const reqs = D.reqs.map(q => `<div class="card stack" style="gap:6px"><h3>${esc(q.name)}</h3><p><span class="pill ${q.type === 'trip' ? 'trip' : 'late'}">${q.type === 'trip' ? 'ไปราชการ' : 'ลืมลงเวลา'}</span> ${shortDate(q.day)}${q.day2 !== q.day ? ' ถึง ' + shortDate(q.day2) : ''}${q.in_t ? ' เวลามา ' + q.in_t + ' น.' : ''}${q.out_t ? ' เวลากลับ ' + q.out_t + ' น.' : ''}${q.type === 'forgot' && q.in_t && q.pressed ? `<br><span class="sub">กดจริง ${q.pressed}</span>` : ''}</p><p class="sub">${esc(q.reason)}</p>${dir ? `<p class="err" role="alert"></p><div class="row"><button class="btn g grow" onclick="decide(this,${q.id},true)">รับรอง</button><button class="btn l grow" onclick="decide(this,${q.id},false)">ไม่รับรอง</button></div>` : ''}</div>`).join('');
    $('#v').innerHTML = `<div class="row"><h1 class="grow wide">${day === D.now.day ? 'วันนี้' : 'การลงเวลา'}</h1><div class="grow wide" style="max-width:420px">${dateNav(day, 'goDay')}</div></div>${leaveWarn()}
    <section class="card sum"><div class="n"><b>${came}</b><span class="grow">จาก ${rs.length} คน มาแล้ว</span><button class="btn s l" onclick="bookSpan='day';show('book')">${ic('book')}เปิดเล่ม</button></div><div class="bar"><i style="width:${rs.length ? came / rs.length * 100 : 0}%"></i></div>
    <div class="kpis" role="group" aria-label="กรองรายชื่อตามสถานะ">${[['none', 'ยังไม่ลง', n(r => r.kind === 'none'), 'none'], ['come', 'มาแล้ว', came, 'ok'], ['late', 'สาย', n(r => r.a.late), 'late'], ['trip', 'ราชการ', n(r => r.kind === 'trip'), 'trip'], ['leave', 'ลา', n(r => r.kind === 'leave'), 'leave']].map(k => `<button class="kpi" data-f="${k[0]}" aria-pressed="false" onclick="dayF=dayF==='${k[0]}'?'':'${k[0]}';filterD()"><b class="${k[2] ? k[3] : 'z'}">${k[2]}</b>${k[1]}</button>`).join('')}</div></section>
    ${dir && tasks ? `<h2 class="sec">สิ่งที่ต้องทำ</h2><div class="card todo">${tasks}</div>` : ''}
    ${D.reqs.length ? dir ? `<h2 class="sec">รอรับรอง ${D.reqs.length} เรื่อง</h2>${fg > 1 ? `<div class="card row"><span class="grow wide">ตรวจรายการด้านล่างแล้ว รับรองพร้อมกันได้</span><button class="btn g" onclick="decideAll(this)">รับรองลืมลงเวลาทั้ง ${fg} คน</button></div>` : ''}<div class="form">${reqs}</div>` : `<details class="card" style="padding:8px 18px"><summary>${ic('clock')}รอ ผอ. รับรอง ${D.reqs.length} เรื่อง</summary>${D.hasDirector ? '' : '<p class="err">ยังไม่ได้ตั้งรหัสของ ผอ. ไปที่ ตั้งค่า เพื่อตั้งรหัส</p>'}<div class="form" style="padding:8px 0">${reqs}</div></details>` : ''}
    <h2 class="sec">รายชื่อ <span class="sub" id="dn"></span></h2><div class="srch">${ic('find')}<input id="dq" type="search" aria-label="ค้นหาชื่อครู" placeholder="ค้นหาชื่อครู" oninput="filterD()"></div>
    <div class="card pl">${[...rs].sort((a, b) => order[a.kind] - order[b.kind]).map(r => `<div class="pr" data-q="${esc(r.t.name.toLowerCase())}" data-k="${r.kind}${r.a.late ? ' late' : ''}"><div><h3>${esc(r.t.name)}</h3><div class="st">${status(r)}${r.a.in_zone === 'skip' || r.a.out_zone === 'skip' ? '<span class="pill">ไม่ได้เช็คตำแหน่ง</span>' : ''}${r.a.note ? `<span class="pill">${esc(r.a.note)}</span>` : ''}</div></div><div class="tm"><div><small>มา</small>${r.a.in_t || '–'}</div><div><small>กลับ</small>${r.a.out_t || '–'}</div></div>${role === 'admin' ? `<button class="ib" aria-label="แก้เวลา ${esc(r.t.name)}" onclick="editTime(${r.t.id})">${ic('edit')}</button>` : ''}</div>`).join('') || `<p style="padding:16px 18px">ยังไม่มีรายชื่อครู ${role === 'admin' ? '<button class="btn s" onclick="show(\'teachers\')">เพิ่มครู</button>' : ''}</p>`}<p class="sub" id="dz" hidden style="padding:16px 18px">ไม่พบชื่อในกลุ่มนี้</p></div>`;
    filterD();
  },

  async month() {
    await today(); D = await api(`days?a=${month}-01&b=${monthEnd(month)}`);
    const end = monthEnd(month), sum = monthSum();
    const H = ['มา (วัน)', 'สาย (ครั้ง)', 'นอกโรงเรียน (วัน)', 'ไปราชการ (วัน)', 'ลา (วัน)'], SL = ['มา', 'สาย', 'นอก รร.', 'ราชการ', 'ลา'];
    $('#v').innerHTML = `<div class="row"><h1 class="grow wide">สรุปรายเดือน</h1><div class="grow wide" style="max-width:420px">${dateNav(month, 'goMonth')}</div></div><div class="row half"><button class="btn" onclick="bookSpan='month';show('book')">${ic('book')}เปิดเล่มทั้งเดือน</button><button class="btn l" onclick="csv()">ส่งออก Excel</button></div>${leaveWarn()}
    <div class="card tw"><table class="t m"><thead><tr>${['ชื่อ', ...H].map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${sum.map(r => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map((x, i) => `<td data-l="${SL[i]}" class="${i === 1 && x ? 'late' : ''}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="sub">วันลานับเฉพาะวันจันทร์ถึงศุกร์ ยังไม่ได้หักวันหยุดราชการ</p>`;
  },

  async book() {
    await today();
    const one = bookSpan === 'day', a = one ? day : month + '-01', b = one ? day : monthEnd(month), tick = ++bookTick;
    D = await api(`days?a=${a}&b=${b}&sig=1`); D.noNote = noNote;
    const days = one ? [day] : [...new Set(D.att.map(x => x.day))].sort();   // ทั้งเดือน: เฉพาะวันที่มีการลงเวลา
    const name = `บัญชีลงเวลา_${one ? day : month}.pdf`;
    $('#v').innerHTML = `<h1 class="noprint">เล่มลงเวลา</h1><div class="card stack noprint"><div class="form"><div class="seg" role="group" aria-label="เปิดเล่มแบบ">${[['day', 'วันเดียว'], ['month', 'ทั้งเดือน พร้อมปก']].map(x => `<button aria-pressed="${bookSpan === x[0]}" onclick="bookSpan='${x[0]}';show('book')">${x[1]}</button>`).join('')}</div>
    <div>${one ? dateNav(day, 'goDay') : dateNav(month, 'goMonth')}</div></div><label class="sw"><span>แสดงข้อความในช่องหมายเหตุ</span><input type="checkbox" role="switch" id="bn" ${noNote ? '' : 'checked'} onchange="setNote(this.checked?'1':'0')"></label><div class="row half"><button class="btn" id="bprint" disabled>พิมพ์</button><button class="btn l" id="bpdf" disabled>ดาวน์โหลด PDF</button></div></div>${leaveWarn()}
    <p class="noprint sub" id="bmsg" role="status">${days.length ? 'กำลังเปิดเล่ม...' : 'เดือนนี้ยังไม่มีการลงเวลา'}</p>
    <div class="row noprint" id="bnav" style="justify-content:center;flex-wrap:nowrap" hidden><button class="btn l" id="bprev" aria-label="หน้าก่อน" style="padding:0;width:50px">${ic('prev')}</button><select id="bpage" aria-label="ไปที่หน้า" style="width:auto;min-width:0"></select><button class="btn l" id="bnext" aria-label="หน้าถัดไป" style="padding:0;width:50px">${ic('next')}</button></div><div id="book" tabindex="0" aria-label="เล่มลงเวลา"></div>`;
    if (!days.length) return;
    const pages = await makeBook(D, days, one ? null : month, () => tick !== bookTick || !$('#book'));
    if (!pages) return;
    const box = $('#book'), sel = $('#bpage'); bookUrls.forEach(u => URL.revokeObjectURL(u)); bookUrls = pages.map(p => URL.createObjectURL(p.blob));
    box.innerHTML = pages.map((p, i) => `<img src="${bookUrls[i]}" alt="${esc(p.title)}">`).join('');
    await Promise.all([...box.children].map(i => i.decode().catch(() => { }))); if (tick !== bookTick || !$('#bnav')) return;
    sel.innerHTML = pages.map((p, i) => `<option value="${i}">${i + 1}/${pages.length} ${esc(p.title)}</option>`).join('');
    $('#bmsg').hidden = true; $('#bnav').hidden = pages.length < 2; $('#bpdf').disabled = $('#bprint').disabled = false;
    let cur = 0;
    const mark = () => { if (!$('#bprev')) return; sel.value = cur; $('#bprev').disabled = cur === 0; $('#bnext').disabled = cur === pages.length - 1; };
    const go = i => { cur = Math.max(0, Math.min(pages.length - 1, i)); box.scrollTo({ left: box.children[cur].offsetLeft - box.offsetLeft - (box.clientWidth - box.children[cur].clientWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); mark(); };
    $('#bprev').onclick = () => go(cur - 1); $('#bnext').onclick = () => go(cur + 1); sel.onchange = () => go(+sel.value);
    let st; box.onscroll = () => { clearTimeout(st); st = setTimeout(() => { const m = box.scrollLeft + box.clientWidth / 2; cur = [...box.children].reduce((k, e, i, l) => Math.abs(e.offsetLeft - box.offsetLeft + e.clientWidth / 2 - m) < Math.abs(l[k].offsetLeft - box.offsetLeft + l[k].clientWidth / 2 - m) ? i : k, 0); mark(); }, 120); };
    mark();
    $('#bprint').onclick = () => print();
    $('#bpdf').onclick = e => busy(e.target, async () => { const u = URL.createObjectURL(await makePdf(pages)), l = document.createElement('a'); l.href = u; l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); });
  },

  async sign() {
    const r = await api('signs'), dir = role === 'director', wait = r.days.filter(d => !d.ts), done = r.days.filter(d => d.ts);
    const info = d => `มา ${d.come || 0} คน${d.late ? ` สาย ${d.late}` : ''}${d.trip ? ` ไปราชการ ${d.trip}` : ''}`, name = d => `${DAY[wd(d)]} ${shortDate(d)} ${+d.slice(0, 4) + 543}`, look = d => `<button type="button" class="btn s l" onclick="day='${d}';bookSpan='day';show('book')">เปิดดู</button>`;
    SIGC = { path: 'dirsig', note: 'ใช้ลงนามในเล่มเมื่อ ผอ. กดลงนามเท่านั้น วันที่ลงนามไปแล้วจะไม่เปลี่ยนตาม', del: 'ลบลายเซ็นนี้ วันที่ลงนามไปแล้วยังอยู่เหมือนเดิม', done: () => show('sign') };
    $('#v').innerHTML = `<h1>${dir ? 'รับรองและลงนาม' : 'สถานะการลงนาม'}</h1>
    ${dir ? `<div class="card row">${r.hasSig ? `<img src="${esc(r.sig)}" alt="ลายเซ็นของ ผอ." style="height:54px;max-width:180px;object-fit:contain">` : ''}<span class="grow">${r.hasSig ? 'ลายเซ็นที่จะใช้' : 'ยังไม่มีลายเซ็น กรุณาเพิ่มก่อนลงนาม'}</span><button class="btn ${r.hasSig ? 'l' : ''}" onclick="sigEdit(this)">${r.hasSig ? 'จัดการลายเซ็น' : 'เพิ่มลายเซ็น'}</button></div>` : '<div class="card row"><span class="grow wide">แอดมินดูสถานะได้อย่างเดียว การลงนามใช้รหัสของ ผอ.</span><button class="btn s" onclick="wantSign=true;logout()">เข้าด้วยรหัส ผอ.</button></div>'}
    ${certBox(r, dir, name)}
    <form class="card stack" id="gf"><h3>${dir ? '2. ' : ''}รอลงนาม ${wait.length} วัน</h3>${wait.length ? `${dir ? `<div class="row"><button type="button" class="btn s l" data-p="1">เลือกทั้งหมด</button><button type="button" class="btn s l" data-p="0">ไม่เลือก</button></div>` : ''}
    <div class="ck sg">${wait.map(d => `<div>${dir ? `<label><input type="checkbox" value="${d.day}" ${d.open ? '' : 'disabled'}><span>${name(d.day)}<small>${d.open ? info(d) : 'ลงนามได้หลังเวลาเลิกงาน'}</small></span></label>` : `<span class="grow">${name(d.day)}<small>${info(d)}</small></span>`}${look(d.day)}</div>`).join('')}</div>${dir ? '<p class="err" role="alert"></p><button class="btn g" id="gg" disabled>เลือกวันที่จะลงนาม</button>' : ''}` : '<p class="sub">ลงนามครบทุกวันแล้ว</p>'}</form>
    ${done.length ? `<div class="card stack"><h3>ลงนามแล้ว ${done.length} วัน</h3><div class="ck sg">${done.map(d => `<div${d.ed ? ' style="flex-wrap:wrap"' : ''}><span class="grow"${d.ed ? ' style="flex:1 0 100%"' : ''}>${name(d.day)}<small>ลงนามเมื่อ ${shortDate(d.on)} ${+d.on.slice(0, 4) + 543}${d.ed ? `<br><b style="color:var(--late,#9a5b00)">แก้เวลาหลังลงนาม ${shortDate(d.ed)}</b>` : ''}</small></span>${look(d.day)}${dir && d.ed ? `<button type="button" class="btn s g" onclick="if(confirm('ดูเวลาที่แก้แล้ว และลงนามใหม่'))busy(this,async()=>{await api('sign',{days:['${d.day}']});toast('ลงนามใหม่แล้ว');show('sign')})">ลงนามใหม่</button>` : ''}${dir ? `<button class="btn s r" onclick="if(confirm('ยกเลิกการลงนามวันนี้'))busy(this,async()=>{await api('unsign',{day:'${d.day}'});show('sign')})">ยกเลิก</button>` : ''}</div>`).join('')}</div></div>` : ''}
    ${dir ? `<form class="card stack" id="mf"><h3>เปลี่ยนรหัสของ ผอ.</h3><p class="sub">ควรเปลี่ยนเป็นรหัสที่ ผอ. รู้คนเดียว เพราะใช้ลงนามแทนลายเซ็นจริง</p><div class="form"><div><label for="mo">รหัสเดิม</label><input id="mo" type="password" autocomplete="current-password" required></div><div><label for="mn">รหัสใหม่ (อย่างน้อย 6 ตัว)</label><input id="mn" type="password" minlength="6" autocomplete="new-password" required></div></div><p class="err" role="alert"></p><button class="btn l">เปลี่ยนรหัส</button></form>` : ''}`;
    if (!dir) return;
    if (r.cert.length) {
      const cx = $$('#cb input[data-k]'), cu = () => { const n = cx.filter(x => x.checked).length; $('#cg2').disabled = !n; $('#cg2').textContent = n ? `รับรองทั้งหมด ${n} รายการ` : 'ยังไม่ได้เลือก'; }; cu();
      cx.forEach(x => x.onchange = cu); $$('#cb [data-p]').forEach(b => b.onclick = () => { cx.forEach(x => x.checked = b.dataset.p === '1'); cu(); });
      $('#cb').onsubmit = e => { e.preventDefault(); const items = cx.filter(x => x.checked).map(x => ({ id: +x.dataset.id, day: x.dataset.d, k: x.dataset.k })); if (confirm(`ข้าพเจ้ารับรองว่าครูที่เลือกมาปฏิบัติงานจริง ${items.length} รายการ`)) busy($('#cg2'), async () => { const k = await api('cert', { items }); toast(`รับรองแล้ว ${k.done} รายการ`); show('sign'); }); };
    }
    $('#mf').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { await api('mypin', { old: $('#mo').value, pin: $('#mn').value }); e.target.reset(); toast('เปลี่ยนรหัสแล้ว'); }); };
    if (!wait.length) return;
    const bx = $$('#gf input:not(:disabled)'), up = () => { const n = bx.filter(x => x.checked).length; $('#gg').disabled = !n || !r.hasSig; $('#gg').textContent = !r.hasSig ? 'เพิ่มลายเซ็นก่อน' : n ? `ลงนาม ${n} วัน` : 'เลือกวันที่จะลงนาม'; }; up();
    bx.forEach(x => x.onchange = up); $$('#gf [data-p]').forEach(b => b.onclick = () => { bx.forEach(x => x.checked = b.dataset.p === '1'); up(); });
    $('#gf').onsubmit = e => { e.preventDefault(); const days = bx.filter(x => x.checked).map(x => x.value); if (confirm(`ลงนามรับรองเล่ม ${days.length} วัน\nวันที่ย้อนหลังจะแสดงวันที่ลงนามจริงในเล่มด้วย`)) busy($('#gg'), async () => { const k = await api('sign', { days }); toast(`ลงนามแล้ว ${k.signed} วัน`); show('sign'); }); };
  },

  async teachers() {
    TS = await api('teachers'); const on = TS.teachers.filter(t => t.active), off = TS.teachers.filter(t => !t.active), n = f => on.filter(f).length;
    $('#v').innerHTML = `<h1>รายชื่อครู ${on.length} คน</h1><div class="row half"><button class="btn" onclick="pickCodes()">${ic('key')}ออกรหัสหลายคน</button><button class="btn l" onclick="addOne()">เพิ่มครู</button><button class="btn l" onclick="addMany()">เพิ่มหลายคน</button></div>
    <p class="sub">${TS.linked ? 'ใช้ร่วมกันทั้งระบบลงเวลาและระบบลา เพิ่ม แก้ หรือปิดใช้ที่นี่ที่เดียว' : 'ยังเชื่อมรายชื่อกับระบบลาไม่ได้ รายชื่อนี้ใช้เฉพาะระบบลงเวลา'}</p>
    <div class="row" style="flex-wrap:nowrap"><div class="srch grow">${ic('find')}<input id="tq" type="search" aria-label="ค้นหาครู" placeholder="ค้นหาครู" oninput="filterT()"></div><select id="tf" aria-label="กรองรายชื่อ" onchange="filterT()" style="width:auto;max-width:46%"><option value="">ทั้งหมด (${on.length})</option><option value="nodev">ยังไม่ผูกเครื่อง (${n(t => !devs(t).length)})</option><option value="nosig">ยังไม่มีลายเซ็น (${n(t => !t.sig)})</option></select></div>
    <div class="people">${on.map((t, i) => person(t, i, on.length)).join('') || '<div class="card">ยังไม่มีรายชื่อครู กด "เพิ่มครู" เพื่อเริ่ม</div>'}</div><p class="sub" id="tn" hidden>ไม่พบครูที่ค้นหา</p>
    ${off.length ? `<h2>ปิดใช้แล้ว ${off.length} คน</h2><div class="card">${off.map(t => `<div class="li" style="flex-wrap:wrap"><span class="grow" style="width:auto">${esc(t.name)}<br><span class="sub" style="font-weight:400">${esc(t.pos)}</span></span><button class="btn s l" onclick="act(this,{id:${t.id},act:'on'})">เปิดใช้</button>${t.used ? '' : `<button class="btn s r" onclick="if(confirm('ลบรายชื่อนี้ถาวร กู้คืนไม่ได้'))act(this,{id:${t.id},act:'del'})">ลบ</button>`}</div>`).join('')}</div>` : ''}`;
  },

  async qr() {
    const q = qrcode(0, 'M'); q.addData(location.origin + '/time/'); q.make();
    $('#v').innerHTML = `<div class="row noprint"><h1 class="grow wide">QR ติดโรงเรียน</h1><button class="btn l" onclick="copy('${location.origin}/time/?openExternalBrowser=1','คัดลอกลิงก์แล้ว')">คัดลอกลิงก์ส่ง LINE</button><button class="btn" onclick="print()">พิมพ์</button></div>
    <div class="card poster"><img src="logo.png" alt="ตราโรงเรียน" style="height:110px"><h1>สแกนลงเวลา</h1><p>โรงเรียนบ้านไร่</p>${q.createSvgTag({ scalable: true, margin: 4 })}<p>เปิดกล้องมือถือ สแกน แล้วแตะ "ลงเวลา"</p></div>`;
  },

  async settings() {
    await today(); const r = await api(`days?a=${day}&b=${day}`), s = r.s, i = (k, l, a = '', h = '') => `<div><label for="s_${k}">${l}</label><input id="s_${k}" value="${esc(s[k])}" ${a}>${h ? `<p class="hint">${h}</p>` : ''}</div>`, hd = (n, t) => `<div class="hd"><i>${ic(n)}</i><h2>${t}</h2></div>`;
    $('#v').innerHTML = `<h1>ตั้งค่า</h1><div class="card stack">${hd('pin', 'ตำแหน่งโรงเรียน')}<p>${s.lat == null ? '<span class="err">ยังไม่ได้ตั้ง ครูจะยังลงเวลาไม่ได้</span>' : `ตั้งแล้ว <a target="_blank" rel="noopener" href="https://www.google.com/maps?q=${s.lat},${s.lng}">ดูในแผนที่</a>`}</p><p class="sub">ไปยืนกลางโรงเรียน เปิดหน้านี้ในมือถือ แล้วกดปุ่ม หรือวางพิกัดจาก Google Maps</p>
    <button class="btn" id="here">ใช้ตำแหน่งที่ฉันยืนอยู่</button><div class="row"><div class="grow"><label for="s_pos">พิกัด (ละติจูด, ลองจิจูด)</label><input id="s_pos" value="${s.lat == null ? '' : s.lat + ', ' + s.lng}" inputmode="text"></div><button class="btn l" id="setpos" style="align-self:flex-end">บันทึกพิกัด</button></div><p class="err" role="alert"></p></div>
    <form class="stack" id="sf"><div class="card stack">${hd('clock', 'เวลาและระยะ')}<div class="form">${i('startDay', 'วันเริ่มใช้จริง', 'type="date" required', 'วันก่อนหน้านี้ไม่นับว่าครูค้างลงเวลา')}${i('lateAfter', 'มาหลังเวลานี้นับว่าสาย', 'type="time" required')}${i('outFrom', 'เริ่มลงเวลากลับได้', 'type="time" required')}${i('near', 'ระยะที่นับว่าอยู่ในโรงเรียน (เมตร)', 'type="number" min="30" max="5000" required')}${i('max', 'ระยะไกลสุดที่ลงเวลาได้ (เมตร)', 'type="number" min="50" max="100000" required')}<div><label for="s_gpsMode">เช็คตำแหน่ง GPS</label><select id="s_gpsMode"><option value="always">ทุกครั้งที่ลงเวลา</option><option value="first" ${s.gpsMode === 'first' ? 'selected' : ''}>แค่ครั้งแรกของแต่ละเครื่อง (ใช้ความไว้ใจ)</option></select></div></div></div>
    <div class="card stack">${hd('book', 'เล่มลงเวลา')}<div class="form">${i('school', 'ชื่อโรงเรียน')}${i('area', 'สังกัด')}${i('director', 'ชื่อผู้อำนวยการ')}${i('checker', 'ชื่อผู้ตรวจสอบ (เว้นว่างได้)')}<div><label for="s_teacherBook">ครูเปิดดูเล่มได้</label><select id="s_teacherBook">${[['all', 'เห็นทั้งเล่มและลายเซ็นทุกคน'], ['own', 'เห็นเฉพาะของตัวเอง'], ['off', 'ปิด']].map(o => `<option value="${o[0]}" ${s.teacherBook === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></div><div><label for="s_sigMode">ช่องลายมือชื่อ</label><select id="s_sigMode"><option value="blank">เว้นว่างไว้เซ็นเอง</option><option value="auto" ${s.sigMode === 'auto' ? 'selected' : ''}>ใส่ลายเซ็นครูอัตโนมัติเมื่อลงเวลา</option></select></div></div></div><div class="savebar stack" style="gap:8px"><p class="err" role="alert"></p><button class="btn">บันทึกเวลา ระยะ และเล่ม</button></div></form>
    <form class="card stack" id="pf">${hd('key', 'รหัสเข้าใช้')}<p class="sub">${r.hasDirector ? 'ตั้งรหัสของ ผอ. แล้ว' : 'ยังไม่ได้ตั้งรหัสของ ผอ. ถ้าไม่ตั้ง จะไม่มีใครกดรับรองได้'}</p><div class="form"><div><label for="pr">รหัสของ</label><select id="pr"><option value="director">ผู้อำนวยการ</option><option value="admin">แอดมิน / ธุรการ</option></select></div><div><label for="pp">รหัสใหม่ (อย่างน้อย 6 ตัว)</label><input id="pp" type="password" minlength="6" autocomplete="new-password" required></div></div><p class="err" role="alert"></p><button class="btn">ตั้งรหัส</button></form>`;
    const setPos = async p => { await api('settings', p); toast('บันทึกตำแหน่งแล้ว'); show('settings'); };
    $('#here').onclick = e => busy(e.target, async () => { const p = await locate(); if (p.acc > 100) throw new Error(`ตำแหน่งยังไม่แม่นพอ (คลาดเคลื่อน ${Math.round(p.acc)} เมตร) ออกไปที่โล่งแล้วกดใหม่`); await setPos({ lat: p.lat, lng: p.lng }); });
    $('#setpos').onclick = e => busy(e.target, async () => { const m = $('#s_pos').value.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/); if (!m) throw new Error('พิกัดไม่ถูกต้อง ตัวอย่าง 17.9512, 98.6847'); await setPos({ lat: +m[1], lng: +m[2] }); });
    $('#sf').oninput = e => e.currentTarget.classList.add('dirty');
    $('#sf').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { await api('settings', Object.fromEntries(['startDay', 'lateAfter', 'outFrom', 'near', 'max', 'school', 'area', 'director', 'checker', 'sigMode', 'teacherBook', 'gpsMode'].map(k => [k, $('#s_' + k).value]))); $('#sf').classList.remove('dirty'); toast('บันทึกแล้ว'); }); };
    $('#pf').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { await api('pin', { role: $('#pr').value, pin: $('#pp').value }); toast('ตั้งรหัสแล้ว'); show('settings'); }); };
  },

  async log() {
    const use = logT === 'use';
    $('#v').innerHTML = `<h1>บันทึกของระบบ</h1><div class="seg" role="group" aria-label="ชนิดบันทึก">${[['edit', 'การแก้ไข'], ['use', 'การใช้งาน']].map(x => `<button aria-pressed="${logT === x[0]}" onclick="logT='${x[0]}';show('log')">${x[1]}</button>`).join('')}</div>
    <p class="sub">${use ? 'การลงเวลา ผูกเครื่อง และเข้าหน้าจัดการ พร้อมรุ่นเครื่อง ลบเองเมื่อครบ 90 วัน ไม่เก็บพิกัด' : 'การแก้เวลา รับรอง ลงนาม และตั้งค่า เก็บไว้ตลอด'}</p><div id="ls"></div>
    <div class="form"><div class="srch">${ic('find')}<input id="lq" type="search" aria-label="ค้นหาในบันทึก" placeholder="${use ? 'ค้นหาชื่อครูหรือรุ่นมือถือ' : 'ค้นหาชื่อครูหรือรายการ'}"></div><div class="row" style="flex-wrap:nowrap"><label class="dpick" onclick="try{this.querySelector('input').showPicker()}catch{}">${ic('cal')}<span id="ldt">ทุกวัน</span><input type="date" id="ld" aria-label="เลือกวันที่"></label><button class="btn l" id="lx" hidden>ทุกวัน</button></div></div>
    ${use ? '<label class="sw card" style="padding:6px 18px"><span>เฉพาะที่ไม่สำเร็จ</span><input type="checkbox" role="switch" id="lb"></label>' : ''}<div class="card pl" id="ll"></div><button class="btn l" id="lm" hidden>ดูเก่ากว่านี้</button>`;
    let last = 0, n = 0, tk = 0, tm;
    const row = use ? useRow : editRow, load = async more => {
      const t = ++tk; if (!more) last = 0;
      const d = $('#ld').value, r = await api((use ? 'use' : 'audit') + '?' + new URLSearchParams({ q: $('#lq').value, day: d, before: last || '', bad: use && $('#lb').checked ? 1 : '' }));
      if (t !== tk || !$('#ll') || logT !== (use ? 'use' : 'edit')) return;
      n = more ? n + r.list.length : r.list.length; last = r.list.at(-1)?.id || 0;
      $('#ldt').textContent = d ? tinyDate(d) : 'ทุกวัน'; $('#lx').hidden = !d; $('#lm').hidden = r.list.length < 50;
      const html = r.list.map(row).join(''); if (more) $('#ll').insertAdjacentHTML('beforeend', html); else $('#ll').innerHTML = html || '<p class="sub" style="padding:16px 18px">ไม่พบรายการ</p>';
      if (use) $('#ls').innerHTML = r.stuck.length ? `<div class="note">${ic('warn')}<div class="grow"><b>วันนี้ยังกดไม่สำเร็จ ${r.stuck.length} คน</b><span class="sub">${r.stuck.map(esc).join(', ')}</span></div></div>` : '';
    }, go = () => load().catch(e => toast(e.message));
    $('#lq').oninput = () => { clearTimeout(tm); tm = setTimeout(go, 300); }; $('#ld').onchange = go; $('#lx').onclick = () => { $('#ld').value = ''; go(); }; if (use) $('#lb').onchange = go;
    $('#lm').onclick = e => busy(e.currentTarget, () => load(true)); await load();
  }
};
let logT = 'edit';
const when = ts => { const d = new Date(ts + 7 * 3600e3).toISOString(); return `${shortDate(d.slice(0, 10))} ${d.slice(11, 19)}`; };
const editRow = x => `<div class="lr"><b>${esc(x.action)}</b><p>${esc(x.detail)}</p><p class="sub">${when(x.ts)} • ${{ admin: 'แอดมิน', director: 'ผอ.' }[x.who] || esc(x.who)}</p></div>`;
const useRow = x => `<div class="lr"><div class="row" style="gap:6px 8px"><b>${esc(x.name || (x.kind === 'login' ? 'หน้าจัดการ' : 'ไม่ทราบชื่อ'))}</b><span class="pill ${x.ok ? 'ok' : 'none'}">${{ in: 'ลงเวลามา', out: 'ลงเวลากลับ', bind: 'ผูกเครื่อง', login: 'เข้าระบบ', gps: 'อ่านตำแหน่ง' }[x.kind]}${x.ok ? 'สำเร็จ' : 'ไม่สำเร็จ'}</span></div>${x.detail ? `<p>${esc(x.detail)}</p>` : ''}<p class="sub">${when(x.ts)} • ${esc(x.agent)}${x.ip ? ' • IP ' + esc(x.ip) : ''}</p></div>`;
// รายการกดช้าให้ ผอ. รับรอง จัดกลุ่มตามวัน
function certBox(r, dir, name) {
  const days = [...new Set(r.cert.map(x => x.day))], what = x => `กดเข้า ${x.in_t} น. (ช้า ${x.late} นาที) → รับรองว่ามาก่อนเวลา`;
  return `<form class="card stack" id="cb"><h3>${dir ? '1. ' : ''}รอรับรอง ${r.cert.length} รายการ</h3>${r.cert.length ? `${dir ? '<p class="sub">เอาเครื่องหมายออกจากคนที่มาสายจริง แล้วกดรับรอง เวลาที่กดจริงจะยังอยู่ในเล่ม</p><div class="row"><button type="button" class="btn s l" data-p="1">เลือกทั้งหมด</button><button type="button" class="btn s l" data-p="0">ไม่เลือก</button></div>' : ''}
  <div class="ck">${days.map(d => `<p class="dh">${name(d)}</p>${r.cert.filter(x => x.day === d).map(x => `<label>${dir ? `<input type="checkbox" checked data-id="${x.id}" data-d="${d}" data-k="${x.k}">` : ''}<span>${esc(x.name)}<small>${what(x)}</small></span></label>`).join('')}`).join('')}</div>${dir ? '<p class="err" role="alert"></p><button class="btn g" id="cg2"></button>' : ''}` : '<p class="sub">ไม่มีรายการค้าง</p>'}
  ${r.certDone.length ? `<details><summary>รับรองแล้ว ${r.certDone.length} รายการล่าสุด</summary><div class="ck sg">${r.certDone.map(x => `<div><span class="grow">${esc(x.name)}<small>${name(x.day)} ${[x.late ? 'มาก่อนเวลา' : '', x.noout ? 'อยู่ถึงเลิกงาน' : ''].filter(Boolean).join(' และ')}</small></span>${dir ? `<button type="button" class="btn s r" onclick="if(confirm('ยกเลิกการรับรองนี้'))busy(this,async()=>{await api('uncert',{id:${x.id},day:'${x.day}'});show('sign')})">ยกเลิก</button>` : ''}</div>`).join('')}</div></details>` : ''}</form>`;
}
const setNote = v => { noNote = v === '0'; try { localStorage.setItem('bt_nonote', noNote ? '1' : '0'); } catch { } show('book'); };
let TS = null, bookTick = 0, bookUrls = [];

/* ---------- คำสั่ง ---------- */
const decideAll = b => { const ids = D.reqs.filter(q => q.type === 'forgot').map(q => q.id); if (confirm(`รับรองเวลาที่แจ้งทั้ง ${ids.length} เรื่อง`)) busy(b, async () => { const r = await api('decideall', { ids }); toast(`รับรองแล้ว ${r.done} เรื่อง`); show('day'); }); };
const decide = (b, id, ok) => busy(b, async () => { await api('decide', { id, ok }); toast(ok ? 'รับรองแล้ว' : 'บันทึกว่าไม่รับรอง'); show('day'); });
const act = (b, body) => busy(b, async () => { await api('teacher', body); show('teachers'); });
const copy = async (t, m) => { try { await navigator.clipboard.writeText(t); toast(m); } catch { prompt('คัดลอกข้อความนี้', t); } };
function unbind(b, id, dev) { if (confirm('ยกเลิกเครื่องนี้ ครูจะต้องขอรหัสใหม่เพื่อผูกอีกครั้ง')) act(b, { id, act: 'unbind', dev }).then(() => { if ($('#dlg').open) closeSheet(); }); }
const codeMsg = r => `${r.name}\nรหัสผูกเครื่องลงเวลา: ${r.code}\nเปิดลิงก์นี้แล้วใส่รหัส (ใช้ได้ครั้งเดียว ภายใน 7 วัน)\n${location.origin}/time/?openExternalBrowser=1`;
/* ออกรหัสหลายคนพร้อมกัน */
let CD = [];
function pickCodes() {
  const on = TS.teachers.filter(t => t.active), st = t => devs(t).length ? 'ผูกเครื่องแล้ว' : t.code_exp > Date.now() ? 'ออกรหัสแล้ว รอผูก' : 'ยังไม่ผูกเครื่อง', fresh = t => !devs(t).length && !(t.code_exp > Date.now());
  sheet(`<form class="stack" id="cf"><h2>ออกรหัสหลายคน</h2><p class="sub">เลือกคนที่ยังไม่มีรหัสไว้ให้แล้ว ถ้าเลือกคนที่รอผูกอยู่ รหัสเดิมจะใช้ไม่ได้</p>
  <div class="row"><button type="button" class="btn s l" data-p="1">ยังไม่มีรหัส</button><button type="button" class="btn s l" data-p="2">ทุกคน</button><button type="button" class="btn s l" data-p="0">ไม่เลือก</button></div>
  <div class="ck">${on.map(t => `<label><input type="checkbox" value="${t.id}" data-f="${fresh(t) ? 1 : 0}" ${fresh(t) ? 'checked' : ''}><span>${esc(t.name)}<small>${st(t)}</small></span></label>`).join('') || '<p>ยังไม่มีรายชื่อครู</p>'}</div>
  <p class="err" role="alert"></p><button class="btn" id="cg"></button><button type="button" class="btn l" onclick="closeSheet()">ยกเลิก</button></form>`);
  const bx = $$('.ck input'), up = () => { const n = bx.filter(x => x.checked).length; $('#cg').textContent = n ? `ออกรหัส ${n} คน` : 'ยังไม่ได้เลือกใคร'; $('#cg').disabled = !n; }; up();
  bx.forEach(x => x.onchange = up); $$('#cf [data-p]').forEach(b => b.onclick = () => { bx.forEach(x => x.checked = b.dataset.p === '2' || (b.dataset.p === '1' && x.dataset.f === '1')); up(); });
  $('#cf').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { CD = (await api('codes', { ids: bx.filter(x => x.checked).map(x => +x.value) })).list; showCodes(); }); };
}
function showCodes() {
  sheet(`<div class="stack"><h2>รหัสของครู ${CD.length} คน</h2><p>ใช้ได้คนละครั้งเดียว ภายใน 7 วัน <b>พิมพ์หรือส่งให้ครบก่อนปิด</b> เพราะรหัสจะไม่แสดงอีก</p>
  <div id="ci"><button class="btn g" disabled style="width:100%">กำลังทำรูป...</button></div><button class="btn l" onclick="printCodes()">พิมพ์ใบรหัส ตัดแจกรายคน</button><p class="err" role="alert"></p>
  <div class="cl">${CD.map((r, i) => `<div><span class="grow">${esc(r.name)}</span><b>${r.code}</b><button class="btn s l" data-i="${i}" disabled aria-label="บันทึกรูปของ ${esc(r.name)}" onclick="saveImgs(this,${i},1)">รูป</button><button class="btn s l" aria-label="คัดลอกข้อความของ ${esc(r.name)}" onclick="copy(codeMsg(CD[${i}]),'คัดลอกของ ${esc(r.name).replace(/&#39;/g, '')} แล้ว')">คัดลอก</button></div>`).join('')}</div>
  <p class="sub">อย่าส่งรหัสทุกคนลงกลุ่มรวม เพราะคนอื่นอาจใช้รหัสผิดคน</p><button class="btn l" onclick="if(confirm('ส่งหรือพิมพ์รหัสครบแล้วใช่ไหม')){CD=[];closeSheet();show('teachers')}">เสร็จแล้ว ปิด</button></div>`);
  $('#dlg').oncancel = e => { if (CD.length) e.preventDefault(); };
  imgButtons(CD);
}
async function imgButtons(list) {
  try { await makeCards(list); } catch (e) { if (CD === list) $('#dlg .err').textContent = 'ทำรูปไม่สำเร็จ ใช้การพิมพ์หรือคัดลอกแทน'; $('#ci')?.remove(); return; }
  if (CD !== list || !$('#ci')) return;
  // มือถือ: เปิดหน้าแชร์เพื่อบันทึกลงคลังภาพ ครั้งละไม่เกิน 10 รูป • คอม: ดาวน์โหลดเป็น ZIP
  const n = list.length, share = canShareImgs(list[0].file), step = share ? 10 : n;
  $('#ci').innerHTML = `<div class="stack" style="gap:8px">${Array.from({ length: Math.ceil(n / step) }, (_, k) => { const a = k * step, m = Math.min(step, n - a); return `<button class="btn g" onclick="saveImgs(this,${a},${m})">${share ? (n > step ? `บันทึกรูปคนที่ ${a + 1}–${a + m}` : `บันทึกรูปทั้งหมด ${n} รูป`) : `ดาวน์โหลดรูปทั้งหมด ${n} รูป (ZIP)`}</button>`; }).join('')}</div>`;
  $$('.cl [data-i]').forEach(b => b.disabled = false);
}
const saveImgs = (b, a, m) => busy(b, async () => {
  const fs = CD.slice(a, a + m).map(r => r.file);
  if (canShareImgs(fs[0])) { try { await navigator.share({ files: fs }); } catch (e) { if (e.name !== 'AbortError') throw new Error('เปิดหน้าบันทึกรูปไม่ได้ ลองกด "รูป" ทีละคน'); return; } }
  else if (fs.length === 1) saveFile(fs[0], fs[0].name); else saveFile(await zipFiles(fs), 'รหัสลงเวลาครู.zip');
  if (m > 1) { b.classList.replace('g', 'l'); if (!b.textContent.endsWith('✓')) b.textContent += ' ✓'; }
});
function printCodes() {
  const q = qrcode(0, 'M'); q.addData(location.origin + '/time/'); q.make(); const svg = q.createSvgTag({ scalable: true, margin: 0 });
  const d = document.createElement('div'); d.id = 'slips'; d.innerHTML = CD.map(r => `<div class="slip"><div class="q">${svg}</div><div><b>${esc(r.name)}</b><strong>${r.code}</strong><p>1. สแกน QR ด้วยกล้องมือถือ<br>2. ใส่รหัส 6 หลักนี้ แล้วกดยืนยัน</p><small>ใช้ได้ครั้งเดียว ภายใน 7 วัน</small></div></div>`).join('');
  $('#slips')?.remove(); document.body.append(d); document.body.classList.add('pslips');
  print();   // ล้างใบรหัสตอนเปลี่ยนหน้า ไม่ล้างตอน afterprint เพราะบางมือถือแจ้งก่อนพิมพ์เสร็จ
}
const code = (b, id) => busy(b, async () => {
  const r = await api('teacher', { id, act: 'code' }), msg = codeMsg(r);
  sheet(`<div class="stack"><h2>รหัสของ ${esc(r.name)}</h2><p class="code">${r.code}</p><p>ใช้ได้ครั้งเดียว ภายใน 7 วัน ส่งให้เจ้าตัวเท่านั้น รหัสจะไม่แสดงอีกหลังปิดหน้านี้</p><button class="btn" id="cp">คัดลอกข้อความส่งครู</button><button class="btn l" onclick="closeSheet();show('teachers')">ปิด</button></div>`);
  $('#cp').onclick = () => copy(msg, 'คัดลอกแล้ว');
});
const devs = t => TS.devices.filter(d => d.teacher_id === t.id);
const initial = n => (n.replace(/^(นางสาว|นาย|นาง|น\.ส\.|ว่าที่ร้อยตรี|ว่าที่ ร\.ต\.|ดร\.|ครู)\s*/, '').match(/[ก-ฮA-Za-z]/) || ['?'])[0];
function person(t, i, len) {
  const d = devs(t), wait = t.code_exp > Date.now();
  return `<article class="card person" data-q="${esc((t.name + ' ' + t.pos).toLowerCase())}" data-dev="${d.length}" data-sig="${t.sig ? 1 : 0}"><div class="ph"><span class="no">${i + 1}</span><span class="av" aria-hidden="true">${esc(initial(t.name))}</span><div class="grow"><h3>${esc(t.name)}</h3><p class="sub">${esc([t.pos, t.phone].filter(Boolean).join(' • ')) || 'ยังไม่ได้ใส่ตำแหน่ง'}</p></div></div>
  <div class="tagsrow"><span class="chip ${d.length ? 'yes' : wait ? 'mid' : 'no'}">${d.length ? `ผูกแล้ว ${d.length} เครื่อง` : wait ? 'ออกรหัสแล้ว รอผูก' : 'ยังไม่ผูกเครื่อง'}</span><span class="chip ${t.sig ? 'yes' : 'no'}">${t.sig ? 'มีลายเซ็น' : 'ยังไม่มีลายเซ็น'}</span>${TS.linked && !t.inLeave ? '<span class="chip mid">ไม่มีในระบบลา</span>' : ''}</div>
  <div class="row acts"><button class="btn s" onclick="code(this,${t.id})">ออกรหัส</button><button class="btn s l" onclick="editT(${t.id})">แก้ไข</button><span class="grow"></span><button class="btn s l sq" aria-label="เลื่อน ${esc(t.name)} ขึ้น" ${i ? '' : 'disabled'} onclick="moveT(this,${t.id},'up')">▲</button><button class="btn s l sq" aria-label="เลื่อน ${esc(t.name)} ลง" ${i < len - 1 ? '' : 'disabled'} onclick="moveT(this,${t.id},'down')">▼</button></div></article>`;
}
function filterT() {
  const q = $('#tq').value.trim().toLowerCase(), f = $('#tf').value; let n = 0;
  $$('.person').forEach(e => { const ok = e.dataset.q.includes(q) && (f !== 'nodev' || e.dataset.dev === '0') && (f !== 'nosig' || e.dataset.sig === '0'); e.hidden = !ok; if (ok) n++; });
  $('#tn').hidden = n > 0 || !$$('.person').length;
}
const moveT = (b, id, a) => busy(b, async () => { const q = $('#tq').value, f = $('#tf').value, y = scrollY; await api('teacher', { id, act: a }); await VIEWS.teachers(); $('#tq').value = q; $('#tf').value = f; filterT(); scrollTo(0, y); });
const POS = ['ครูผู้ช่วย', 'ครู', 'ครูชำนาญการ', 'ครูชำนาญการพิเศษ', 'ครูอัตราจ้าง', 'พนักงานราชการ', 'ธุรการโรงเรียน', 'นักการภารโรง'];
const fields = t => `<div><label for="en">ชื่อ-สกุล (ใส่คำนำหน้าด้วย)</label><input id="en" value="${esc(t.name)}" maxlength="120" required></div><div><label for="ep">ตำแหน่ง</label><input id="ep" list="pos" value="${esc(t.pos)}" maxlength="80"><datalist id="pos">${POS.map(p => `<option value="${p}">`).join('')}</datalist></div>`;
const phoneF = t => `<div><label for="et">โทรศัพท์ (ใช้ในใบลา เว้นว่างได้)</label><input id="et" type="tel" value="${esc(t.phone)}" maxlength="20"></div>`;
const added = r => toast(`เพิ่ม ${r.added} คน${r.skip.length ? ` ข้าม ${r.skip.length} ชื่อที่มีอยู่แล้ว` : ''}`);
function addOne() {
  sheet(`<form class="stack" id="af"><h2>เพิ่มครู</h2>${fields({})}${phoneF({})}<p class="err" role="alert"></p><button class="btn">เพิ่ม</button><button type="button" class="btn l" onclick="closeSheet()">ยกเลิก</button></form>`);
  $('#af').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { const r = await api('teachers', { list: [{ name: $('#en').value, pos: $('#ep').value, phone: $('#et').value }] }); if (!r.added) throw new Error('มีครูชื่อนี้อยู่แล้ว (ดูในกลุ่มปิดใช้ด้วย)'); closeSheet(); added(r); show('teachers'); }); };
}
function addMany() {
  sheet(`<form class="stack" id="af"><h2>เพิ่มหลายคน</h2><div><label for="al">บรรทัดละ 1 คน: ชื่อ | ตำแหน่ง | เบอร์โทร</label><textarea id="al" rows="9" placeholder="นายตัวอย่าง ใจดี | ครูชำนาญการ | 0800000000" required></textarea></div><p class="sub">คัดลอกจาก Excel 3 คอลัมน์มาวางได้เลย ชื่อที่มีอยู่แล้วจะถูกข้าม</p><p class="err" role="alert"></p><button class="btn">เพิ่มทั้งหมด</button><button type="button" class="btn l" onclick="closeSheet()">ยกเลิก</button></form>`);
  $('#af').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { const r = await api('teachers', { list: $('#al').value.split('\n').map(x => x.split(/\||\t/)).map(x => ({ name: x[0], pos: x[1] || '', phone: x[2] || '' })) }); closeSheet(); added(r); show('teachers'); }); };
}
function editT(id) {
  const t = TS.teachers.find(x => x.id === id), d = devs(t);
  sheet(`<form class="stack" id="ef"><h2>แก้ไขครู</h2>${fields(t)}${t.inLeave ? phoneF(t) : ''}<p class="sub">ถ้าเปลี่ยนชื่อ ใบลาเก่าในระบบลายังใช้ชื่อเดิม</p>
  ${d.length ? `<div><label>เครื่องที่ผูกไว้</label>${d.map(x => `<div class="row"><span class="grow">${esc(x.label)} <span class="sub">ผูกเมื่อ ${shortDate(new Date(x.created + 7 * 3600e3).toISOString().slice(0, 10))}</span></span><button type="button" class="btn s r" onclick="unbind(this,${id},${x.id})">ยกเลิกเครื่อง</button></div>`).join('')}</div>` : ''}
  <p class="err" role="alert"></p><button class="btn">บันทึก</button><button type="button" class="btn r" id="eo">ปิดใช้ (ย้ายหรือลาออก)</button><button type="button" class="btn l" onclick="closeSheet()">ยกเลิก</button></form>`);
  $('#ef').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { await api('teacher', { id, act: 'save', name: $('#en').value, pos: $('#ep').value, phone: $('#et') ? $('#et').value : '' }); closeSheet(); toast('บันทึกแล้ว'); show('teachers'); }); };
  $('#eo').onclick = e => { if (confirm(`ปิดใช้ ${t.name}\nชื่อจะหายจากระบบลงเวลาและระบบลา แต่เวลาในเล่มและใบลาเดิมยังอยู่ เปิดใช้ใหม่ได้ภายหลัง`)) busy(e.target, async () => { await api('teacher', { id, act: 'off' }); closeSheet(); toast('ปิดใช้แล้ว'); show('teachers'); }); };
}
function editTime(id) {
  const t = D.teachers.find(x => x.id === id), a = D.att.find(x => x.teacher_id === id && x.day === day) || {};
  sheet(`<form class="stack" id="tf"><h2>แก้เวลา ${esc(t.name)}</h2><p>${longDate(day)}</p><div class="two"><div><label for="ti">เวลามา</label><input type="time" id="ti" value="${a.in_t || ''}"></div><div><label for="to">เวลากลับ</label><input type="time" id="to" value="${a.out_t || ''}"></div></div><div><label for="tn">หมายเหตุในเล่ม</label><input id="tn" maxlength="60" value="${esc(a.note)}"></div><div><label for="tw">เหตุผลที่แก้ (เก็บในประวัติ)</label><input id="tw" required></div><p class="err" role="alert"></p><button class="btn">บันทึก</button><button type="button" class="btn l" onclick="closeSheet()">ยกเลิก</button></form>`);
  $('#tf').onsubmit = e => { e.preventDefault(); busy(e.submitter, async () => { const r = await api('edit', { id, day, in_t: $('#ti').value, out_t: $('#to').value, note: $('#tn').value, why: $('#tw').value }); closeSheet(); toast(r.after ? 'แก้เวลาแล้ว ลายเซ็น ผอ. ยังอยู่ เล่มแสดงว่าแก้หลังลงนาม' : 'แก้เวลาแล้ว'); show('day'); }); };
}

/* ---------- สรุปเดือน ---------- */
function monthSum() {
  const a = month + '-01', b = monthEnd(month), days = [];
  for (let d = Date.parse(a); d <= Date.parse(b); d += 864e5) days.push(new Date(d).toISOString().slice(0, 10));
  return D.teachers.filter(t => t.active || D.att.some(x => x.teacher_id === t.id)).map(t => {
    const at = D.att.filter(x => x.teacher_id === t.id), came = at.filter(x => x.in_t || x.out_t), cd = new Set(came.map(x => x.day)), lv = D.leaves.filter(l => l.id === t.id && l.s === 'ok');
    return [t.name, came.length, came.filter(x => x.late).length, came.filter(x => x.in_zone === 'out' || x.out_zone === 'out').length, at.filter(x => x.trip).length, days.filter(d => wd(d) % 6 && !cd.has(d) && lv.some(l => l.a <= d && l.b >= d)).length];
  });
}
function csv() {
  const q = v => { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
  const rows = [['ชื่อ', 'มา (วัน)', 'สาย (ครั้ง)', 'นอกโรงเรียน (วัน)', 'ไปราชการ (วัน)', 'ลา (วัน)'], ...monthSum()];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = `สรุปลงเวลา_${month}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

start();
