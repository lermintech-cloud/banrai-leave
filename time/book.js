// วาดเล่มลงเวลา A4 เป็นภาพ 200 dpi: ตัวอย่างบนเว็บ งานพิมพ์ และ PDF ใช้ภาพชุดเดียวกัน จึงตรงกันทุกเครื่อง
// หน่วยพิกัดเป็นมิลลิเมตร ขนาดตัวอักษรเป็น pt

/* ---------- รวมข้อมูล 1 วัน ---------- */
// สถานะเรียงตามความสำคัญ: ลงเวลา > ไปราชการ > ลา > ยังไม่ลงเวลา
function rowsOf(d) {
  const att = new Map(D.att.filter(a => a.day === d).map(a => [a.teacher_id, a]));
  return D.teachers.filter(t => t.active || att.has(t.id)).map(t => {
    const a = att.get(t.id) || {}, l = D.leaves.find(x => x.id === t.id && x.a <= d && x.b >= d);
    const came = !!(a.in_t || a.out_t), kind = came ? 'come' : a.trip ? 'trip' : l && l.s === 'ok' ? 'leave' : 'none';
    return { t, a, l, came, kind, away: a.in_zone === 'out' || a.out_zone === 'out' };
  });
}
const leaveName = l => /ป่วย/.test(l.type) ? 'ลาป่วย' : /กิจ/.test(l.type) ? 'ลากิจ' : 'ลา' + l.type.replace(/^ลา/, '');
const count = (rs, f) => rs.filter(f).length;

const BK = { W: 210, H: 297, K: 200 / 25.4, F: '"TH Sarabun New", Sarabun, sans-serif' };
const bkImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

function pen(x) {
  const font = (pt, bold) => { x.font = `${bold ? 700 : 400} ${pt * 25.4 / 72}px ${BK.F}`; };
  const p = {
    width(t, pt, bold) { font(pt, bold); return x.measureText(t).width; },
    text(t, l, y, pt, o = {}) { let s = pt; if (o.max) while (s > 7 && p.width(t, s, o.bold) > o.max) s -= .5; font(s, o.bold); x.textAlign = o.align || 'left'; x.fillText(t, l, y); return x.measureText(t).width; },
    line(a, b, c, d, w = .3, dash) { x.lineWidth = w; x.setLineDash(dash || []); x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); x.setLineDash([]); },
    img(i, l, t, w, h) { if (!i) return 0; const k = Math.min(w / i.width, h / i.height); x.drawImage(i, l + (w - i.width * k) / 2, t + (h - i.height * k) / 2, i.width * k, i.height * k); },
    // ข้อความสลับช่องจุดไข่ปลา: ['วัน', ['พุธ', 25], 'ที่', ...]
    fill(parts, l, y, pt, gap = 1.5) { for (const q of parts) { if (Array.isArray(q)) { p.line(l, y + .9, l + q[1], y + .9, .3, [.35, .7]); if (q[0] !== '') p.text(String(q[0]), l + q[1] / 2, y, pt, { align: 'center', max: q[1] }); l += q[1] + gap; } else l += p.text(q, l, y, pt) + gap; } return l; },
    fillWidth(parts, pt, gap = 1.5) { return parts.reduce((s, q) => s + (Array.isArray(q) ? q[1] : p.width(q, pt)) + gap, -gap); }
  };
  return p;
}
function drawCover(p, D, m, logo) {
  const x = p.ctx, c = 109.5; x.lineWidth = .8; x.strokeRect(20, 12, 179, 273); x.lineWidth = .3; x.strokeRect(22.4, 14.4, 174.2, 268.2);
  const mid = (t, y, pt, bold) => p.text(t, c, y, pt, { align: 'center', bold, max: 168 });
  p.img(logo, c - 30, 36, 60, 58);
  mid('บัญชีลงเวลา', 126, 46, 1); mid('ปฏิบัติราชการ', 145, 46, 1); mid('ข้าราชการครูและบุคลากรทางการศึกษา', 159, 22);
  const f = ['ประจำเดือน', [MON[+m.slice(5) - 1], 50], 'พ.ศ.', [+m.slice(0, 4) + 543, 24]]; p.fill(f, c - p.fillWidth(f, 22) / 2, 196, 22);
  mid(D.s.school, 244, 32, 1); mid(D.s.area, 256, 20);
}
async function drawDay(p, D, d, rs, n, pages, logo, sigs) {
  const L = 20, R = 199, S = D.s, y0 = 38, h = 9;
  p.img(logo, L, 10, 16, 21);
  p.text(`บัญชีลงเวลาปฏิบัติราชการ ${S.school}`, 41, 19, 22, { bold: 1, max: R - 41 });
  p.fill(['วัน', [DAY[wd(d)], 25], 'ที่', [+d.slice(8), 12], 'เดือน', [MON[+d.slice(5, 7) - 1], 34], 'พ.ศ.', [+d.slice(0, 4) + 543, 18], ...(pages > 1 ? [`แผ่นที่ ${n + 1}/${pages}`] : [])], 41, 28, 16);
  const cols = [['ที่', 9], ['ชื่อ-สกุล', 53], ['เวลามา', 18], ['ลายมือชื่อ', 28], ['เวลากลับ', 18], ['ลายมือชื่อ', 28], ['หมายเหตุ', 25]];
  const X = [L]; cols.forEach(c => X.push(X.at(-1) + c[1]));
  p.ctx.fillStyle = '#ececec'; p.ctx.fillRect(L, y0, R - L, h); p.ctx.fillStyle = '#000';
  cols.forEach((c, i) => p.text(c[0], (X[i] + X[i + 1]) / 2, y0 + 6.1, 14.5, { align: 'center', bold: 1, max: c[1] - 1.5 }));
  for (let i = 0; i <= 21; i++) p.line(L, y0 + i * h, R, y0 + i * h);
  X.forEach(v => p.line(v, y0, v, y0 + 21 * h));
  for (let i = 0; i < 20; i++) {
    const k = n * 20 + i, r = rs[k], t = y0 + (i + 1) * h, y = t + 6.1, mid = j => (X[j] + X[j + 1]) / 2;
    p.text(String(k + 1), mid(0), y, 14.5, { align: 'center' }); if (!r) continue;
    p.text(r.t.name, X[1] + 1.5, y, 14.5, { max: 50 });
    [[2, 'in_t'], [4, 'out_t']].forEach(([j, f]) => { if (!r.a[f]) return; p.text(r.a[f] + ' น.', mid(j), y, 14.5, { align: 'center', max: 17 }); if (S.sigMode === 'auto') p.img(sigs.get(r.t.id), X[j + 1] + 1, t + .6, 26, h - 1.2); });
    if (r.a.au) { p.text(r.a.au + ' น.', mid(4), y, 14.5, { align: 'center', max: 17 }); p.text('ระบบปิดให้', mid(5), y - .2, 12, { align: 'center' }); }
    if (r.a.co && !r.a.out_t) p.text('ผอ. รับรอง', mid(5), y - .2, 12, { align: 'center' });
    const note = D.noNote ? [] : [r.a.trip ? 'ไปราชการ' : '', r.l && r.l.s === 'ok' ? leaveName(r.l) : '', r.a.note].filter(Boolean);   // สาย นอกโรงเรียน และการรับรอง ดูได้ในหน้าผู้ดูแล ไม่พิมพ์ในช่องหมายเหตุ
    if (p.width(note.join(', '), 12) <= 23 || note.length < 2) p.text(note.join(', '), mid(6), y - .2, 12, { align: 'center', max: 23 });
    else { const q = Math.ceil(note.length / 2); p.text(note.slice(0, q).join(', '), mid(6), t + 4, 10.5, { align: 'center', max: 23 }); p.text(note.slice(q).join(', '), mid(6), t + 7.7, 10.5, { align: 'center', max: 23 }); }
  }
  const come = count(rs, r => r.came), trip = count(rs, r => r.kind === 'trip'), lv = t => count(rs, r => r.kind === 'leave' && leaveName(r.l) === t), sick = lv('ลาป่วย'), biz = lv('ลากิจ');
  if (!D.own) p.text('สรุป', L, 237, 16, { bold: 1 });
  const sum = D.view ? [['ลา', count(rs, r => r.kind === 'leave')], ['อื่น ๆ', count(rs, r => r.kind === 'none')]] : [['ลาป่วย', sick], ['ลากิจ', biz], ['อื่น ๆ', rs.length - come - trip - sick - biz]];   // หน้าครูไม่แยกประเภทการลา
  if (!D.own) [['ทั้งหมด', rs.length], ['มา', come], ['สาย', count(rs, r => r.a.late)], ['ไปราชการ', trip], ...sum].forEach((q, i) => p.fill([q[0], [q[1], 10], 'คน'], [L, 68, 113, 158][(i + 1) % 4], i < 3 ? 237 : 245, 16));
  [[S.checker, 'ผู้ตรวจสอบการลงเวลา', 64], [S.director, 'ผู้อำนวยการ' + S.school, 154]].forEach(([nm, pos, c]) => {
    const s = ['ลงชื่อ', ['', 50]]; p.fill(s, c - p.fillWidth(s, 16) / 2, 263, 16);
    if (nm) p.text(`(${nm})`, c, 271, 16, { align: 'center', max: 84 }); else { const e = ['(', ['', 48], ')']; p.fill(e, c - p.fillWidth(e, 16, .3) / 2, 271, 16, .3); }
    p.text(pos, c, 279, 16, { align: 'center', max: 84 });
  });
  const sg = (D.signs || []).find(x => x.day === d);
  if (sg) {
    if (sigs.get('dir' + d)) p.img(sigs.get('dir' + d), 138, 249.5, 42, 14); else p.text('ลงนามแล้ว', 159, 262, 14, { align: 'center' });
    const ty = v => `${shortDate(v)} ${+v.slice(0, 4) + 543}`, ln = [sg.on !== d ? 'ลงนามเมื่อ ' + ty(sg.on) : '', sg.ed ? 'แก้เวลาหลังลงนาม ' + ty(sg.ed) : ''].filter(Boolean).join(' • ');
    if (ln) p.text(ln, 154, 285.5, 12, { align: 'center', max: 88 });   // เซ็นย้อนหลัง: แสดงวันที่เซ็นจริง
  }
}
async function makeBook(D, days, month, stop) {
  const [logo] = await Promise.all([bkImg('logo-book.png'), document.fonts.load('400 20px "TH Sarabun New"', 'ก'), document.fonts.load('700 20px "TH Sarabun New"', 'ก')]);
  const sigs = new Map(await Promise.all(D.teachers.filter(t => t.sig).map(async t => [t.id, await bkImg(t.sig)])));
  for (const g of D.signs || []) if (g.sig && days.includes(g.day)) sigs.set('dir' + g.day, await bkImg(g.sig));
  const cv = document.createElement('canvas'); cv.width = Math.round(BK.W * BK.K); cv.height = Math.round(BK.H * BK.K);
  const x = cv.getContext('2d'), p = pen(x), out = []; p.ctx = x;
  const page = async (title, draw) => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.setTransform(BK.K, 0, 0, BK.K, 0, 0); x.fillStyle = x.strokeStyle = '#000';
    await draw(); const blob = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .9)); if (!blob) throw new Error('สร้างหน้าเล่มไม่สำเร็จ'); out.push({ title, blob, w: cv.width, h: cv.height });
  };
  if (month) await page('ปก', () => drawCover(p, D, month, logo));
  for (const d of days) {
    const rs = rowsOf(d), n = Math.max(1, Math.ceil(rs.length / 20));
    for (let i = 0; i < n; i++) { if (stop()) return null; await page(shortDate(d) + (n > 1 ? ` แผ่นที่ ${i + 1}` : ''), () => drawDay(p, D, d, rs, i, n, logo, sigs)); }
  }
  return stop() ? null : out;
}
// รวมภาพทุกหน้าเป็นไฟล์ PDF ขนาด A4
async function makePdf(pages) {
  const parts = [], at = [], enc = new TextEncoder(); let len = 0;
  const put = v => { const b = typeof v === 'string' ? enc.encode(v) : v; parts.push(b); len += b.length; }, obj = (n, f) => { at[n] = len; put(`${n} 0 obj\n`); f(); put('\nendobj\n'); };
  put('%PDF-1.4\n%\u00e2\u00e3\n');
  obj(1, () => put('<</Type/Catalog/Pages 2 0 R>>'));
  obj(2, () => put(`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`));
  for (let i = 0; i < pages.length; i++) {
    const n = 3 + i * 3, img = new Uint8Array(await pages[i].blob.arrayBuffer()), c = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
    obj(n, () => put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`));
    obj(n + 1, () => put(`<</Length ${c.length}>>stream\n${c}\nendstream`));
    obj(n + 2, () => { put(`<</Type/XObject/Subtype/Image/Width ${pages[i].w}/Height ${pages[i].h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.length}>>stream\n`); put(img); put('\nendstream'); });
  }
  const start = len, total = 3 + pages.length * 3;
  put(`xref\n0 ${total}\n0000000000 65535 f \n${at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${total}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
