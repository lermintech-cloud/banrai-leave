const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MON = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const MS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const DAY = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const wd = d => new Date(d + 'T00:00:00Z').getUTCDay();
const longDate = d => `วัน${DAY[wd(d)]}ที่ ${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]} ${+d.slice(0, 4) + 543}`;
const shortDate = d => `${+d.slice(8)} ${MS[+d.slice(5, 7) - 1]}`;
async function api(path, body) {
  let r, d;
  try { r = await fetch('/api/time/' + path, body === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); d = await r.json(); }
  catch { throw new Error('เชื่อมต่อระบบไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่'); }
  if (!r.ok) { const e = new Error(d.error || 'เกิดข้อผิดพลาด'); e.status = r.status; throw e; }
  return d;
}
let toastT;
function toast(m) { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); } t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3500); }
function sheet(html) { const d = $('#dlg'); d.innerHTML = html; if (!d.open) d.showModal(); return d; }
const closeSheet = () => $('#dlg').close();
// ปุ่มกันกดซ้ำระหว่างรอ + แสดงข้อผิดพลาดใน .err ใกล้ที่สุด
async function busy(btn, fn) {
  const box = btn.closest('dialog,form,.card') || document, e = box.querySelector('.err'); if (e) e.textContent = '';
  btn.disabled = true;
  try { await fn(); } catch (x) { if (e && e.isConnected) e.textContent = x.message; else toast(x.message); } finally { btn.disabled = false; }
}
function locate() {
  return new Promise((ok, no) => {
    if (!navigator.geolocation) return no(new Error('มือถือนี้ไม่รองรับการอ่านตำแหน่ง'));
    navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }),
      e => no(new Error(e.code === 1 ? 'ยังไม่ได้อนุญาตตำแหน่ง กรุณาเปิดตำแหน่งให้เบราว์เซอร์ในการตั้งค่ามือถือ' : 'หาตำแหน่งไม่ได้ ลองเปิด GPS หรือออกไปที่โล่งแล้วกดใหม่')),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 15000 });
  });
}
