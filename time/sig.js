/* ---------- ลายเซ็นของฉัน: เซ็นด้วยนิ้ว / อัปโหลดรูป / ลบพื้นหลัง / ปรับขนาดและตำแหน่ง ---------- */
const SW = 780, SH = 234;   // สัดส่วนเท่าช่องลายมือชื่อในเล่ม
let SIGC = null;            // { path, note, del, done } กำหนดโดยหน้าที่เรียกใช้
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
  await busy(btn, async () => { const r = await api(SIGC.path); SG = { src: r.sig ? toCv(await loadPic(r.sig)) : null, s: 100, x: 0, y: 0, own: r.own, dirty: false }; sigUI(); });
}
function sigUI(msg = '') {
  const h = !!SG.src, sl = (k, l, a, b) => `<label class="sl"><span>${l}</span><input type="range" min="${a}" max="${b}" value="${SG[k]}" oninput="SG.${k}=+this.value;SG.dirty=true;sigShow()"></label>`;
  sheet(`<div class="stack"><h2>ลายเซ็นของฉัน</h2><div class="sigbox"><canvas id="sv" width="${SW}" height="${SH}" role="img" aria-label="ตัวอย่างลายเซ็น"></canvas><span>${h ? '' : 'ยังไม่มีลายเซ็น'}</span></div>
  <div class="two"><button class="btn" onclick="sigDraw()">เซ็นด้วยนิ้ว</button><button class="btn" onclick="$('#sf').click()">อัปโหลดรูป</button></div><input type="file" id="sf" accept="image/*" hidden onchange="sigFile(this)">
  ${h ? `<button class="btn l" onclick="sigClear()">ลบพื้นหลังขาว</button>${sl('s', 'ขนาด', 30, 200)}${sl('x', 'ซ้าย–ขวา', -40, 40)}${sl('y', 'บน–ล่าง', -40, 40)}` : ''}
  <p class="sub">${SIGC.note}</p><p class="err" role="alert">${esc(msg)}</p>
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
  await api(SIGC.path, { sig: u }); closeSheet(); await SIGC.done(); toast('บันทึกลายเซ็นแล้ว');
});
const sigDel = b => { if (confirm(SIGC.del)) busy(b, async () => { await api(SIGC.path, { sig: '' }); closeSheet(); await SIGC.done(); toast('ลบลายเซ็นแล้ว'); }); };
