const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MON = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const MS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const DAY = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const wd = d => new Date(d + 'T00:00:00Z').getUTCDay();
const longDate = d => `วัน${DAY[wd(d)]}ที่ ${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]} ${+d.slice(0, 4) + 543}`;
const shortDate = d => `${+d.slice(8)} ${MS[+d.slice(5, 7) - 1]}`;
// รุ่นเครื่องกับเวอร์ชันระบบ (เฉพาะเบราว์เซอร์ที่บอกได้ เช่น Chrome บน Android) ส่งไปกับการลงเวลา ผูกเครื่อง และเข้าระบบเท่านั้น
const HW = (async () => { try { const h = await navigator.userAgentData.getHighEntropyValues(['model', 'platformVersion']); return h.model ? encodeURIComponent(`${h.model}|${h.platformVersion || ''}`) : ''; } catch { return ''; } })();
async function api(path, body) {
  let r, d; const hw = body !== undefined && ['punch', 'bind', 'login', 'setup', 'gpsfail'].includes(path) ? await Promise.race([HW, new Promise(ok => setTimeout(ok, 800, ''))]) : '';
  try { r = await fetch('/api/time/' + path, body === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'content-type': 'application/json', ...(hw ? { 'x-hw': hw } : {}) }, body: JSON.stringify(body) }); d = await r.json(); }
  catch { throw new Error('เชื่อมต่อระบบไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่'); }
  if (!r.ok) { const e = new Error(d.error || 'เกิดข้อผิดพลาด'); e.status = r.status; throw e; }
  return d;
}
let toastT;
function toast(m) { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); } t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3500); }
// ไอคอนเส้นชุดเดียวทั้งระบบ
const IC = {
  in: '<path d="M14 3h5a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-5M3 12h12M11 8l4 4-4 4"/>', home: '<path d="m3 11 9-7 9 7M5 10v10h14V10M10 20v-6h4v6"/>', ok: '<circle cx="12" cy="12" r="9.5"/><path d="m7.5 12.5 3 3 6-6.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', book: '<path d="M4 5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-2zM4 18a2 2 0 0 1 2-2h13M9 7h6"/>',
  car: '<path d="M4 16v-4l2-6h12l2 6v4zM4 12h16M6 16v3M18 16v3M7.5 14h.01M16.5 14h.01"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>', leave: '<rect x="4" y="5" width="16" height="16" rx="2.5"/><path d="M4 10h16M8 3v4M16 3v4M9.5 15.5h5"/>',
  cal: '<rect x="4" y="5" width="16" height="16" rx="2.5"/><path d="M4 10h16M8 3v4M16 3v4"/>', warn: '<path d="M12 4 2.8 20h18.4zM12 10v4M12 17h.01"/>', prev: '<path d="m15 5-7 7 7 7"/>', next: '<path d="m9 5 7 7-7 7"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.4c2.1.8 3.5 2.8 3.5 5.6"/>', sign: '<path d="M3 17c3-8 6-11 7.5-10S8 15 10 15s3-4 4.500-4-.5 4 1.500 4 2.500-1 5-1M3 21h18"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
  chart: '<path d="M4 20V4M4 20h16M8.500 16v-4M13 16V8M17.500 16v-6"/>', qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2M14 18v2h2M20 18v2h-2"/>', gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100"/>', log: '<path d="M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500M12 8v4.500l3 1.500"/>', out: '<path d="M10 3H5a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h5M9 12h12M17 8l4 4-4 4"/>', find: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', pin: '<path d="M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>', key: '<circle cx="8" cy="15" r="4.500"/><path d="m11.300 11.700 8.200-8.200M16 7l3 3"/>'
};
const ic = n => `<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${n === 'more' ? 3.4 : 1.9}" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;
const tinyDate = d => `${['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'][wd(d)]} ${shortDate(d)} ${+d.slice(0, 4) + 543}`;
const addDay = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), addMonth = (m, n) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + n, 1)).toISOString().slice(0, 7);
// แถบเลือกวัน/เดือนแบบไทย: ปุ่มก่อน–ถัดไป และแตะตรงกลางเพื่อเปิดปฏิทินของเครื่อง • go = ชื่อฟังก์ชันรับค่าใหม่
function dateNav(v, go, max = '') {
  const m = v.length === 7, st = n => m ? addMonth(v, n) : addDay(v, n), b = (n, i, l) => `<button type="button" class="btn l" aria-label="${l}" ${n > 0 && max && v >= max ? 'disabled' : ''} onclick="${go}('${st(n)}')">${ic(i)}</button>`;
  return `<div class="dnav">${b(-1, 'prev', m ? 'เดือนก่อน' : 'วันก่อน')}<label class="dpick" onclick="const i=this.querySelector('input');try{i.showPicker()}catch{}">${ic('cal')}<span>${m ? `${MON[+v.slice(5) - 1]} ${+v.slice(0, 4) + 543}` : tinyDate(v)}</span><input type="${m ? 'month' : 'date'}" aria-label="${m ? 'เลือกเดือน' : 'เลือกวันที่'}" value="${v}" ${max ? `max="${max}"` : ''} onchange="if(this.value)${go}(this.value)"></label>${b(1, 'next', m ? 'เดือนถัดไป' : 'วันถัดไป')}</div>`;
}
function sheet(html) { const d = $('#dlg'); d.innerHTML = html; d.tabIndex = -1; if (!d.open) d.showModal(); d.scrollTop = 0; d.focus(); return d; }
const closeSheet = () => $('#dlg').close();
// ปุ่มกันกดซ้ำระหว่างรอ + แสดงข้อผิดพลาดใน .err ใกล้ที่สุด
async function busy(btn, fn) {
  const box = btn.closest('dialog,form,.card') || document, e = box.querySelector('.err'); if (e) e.textContent = '';
  btn.disabled = true;
  try { await fn(); } catch (x) { if (e && e.isConnected) e.textContent = x.message; else toast(x.message); } finally { btn.disabled = false; }
}
function locate() {
  return new Promise((ok, no) => {
    const fail = (why, m) => no(Object.assign(new Error(m), { why }));
    if (!navigator.geolocation) return fail('none', 'มือถือนี้ไม่รองรับการอ่านตำแหน่ง');
    navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }),
      e => fail({ 1: 'denied', 3: 'timeout' }[e.code] || 'off', e.code === 1 ? 'ยังไม่ได้อนุญาตตำแหน่ง กรุณาเปิดตำแหน่งให้เบราว์เซอร์ในการตั้งค่ามือถือ' : 'หาตำแหน่งไม่ได้ ลองเปิด GPS หรือออกไปที่โล่งแล้วกดใหม่'),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 15000 });
  });
}
