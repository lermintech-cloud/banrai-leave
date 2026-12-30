// รูปรหัสผูกเครื่อง: 1 คนต่อ 1 รูป (1080×1350) สร้างในเครื่องแอดมิน ไม่ส่งรหัสออกไปที่อื่น
const canShareImgs = f => matchMedia('(pointer: coarse)').matches && !!navigator.canShare && navigator.canShare({ files: [f] });
function saveFile(b, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
async function makeCards(list) {
  const F = '"Noto Sans Thai", sans-serif', W = 1080, H = 1350, url = location.host + '/time';
  const [logo] = await Promise.all([bkImg('logo-book.png'), ...[400, 600, 700].map(w => document.fonts.load(`${w} 40px "Noto Sans Thai"`, 'กA1').catch(() => { }))]);
  const q = qrcode(0, 'M'); q.addData(location.origin + '/time/'); q.make(); const N = q.getModuleCount();
  const exp = new Date(Date.now() + 7 * 864e5 + 7 * 3600e3).toISOString().slice(0, 10);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  const box = (l, t, w, h, r, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(l, t, w, h, r); x.fill(); };
  const say = (t, cx, y, size, w, color, max = 960, align = 'center') => { let s = size; do { x.font = `${w} ${s}px ${F}`; } while (x.measureText(t).width > max && --s > 20); x.fillStyle = color; x.textAlign = align; x.fillText(t, cx, y); };
  for (const [i, r] of list.entries()) {
    const g = x.createLinearGradient(0, 0, W, 420); g.addColorStop(0, '#1E88E5'); g.addColorStop(1, '#0052C4');
    x.fillStyle = '#F2F2F7'; x.fillRect(0, 0, W, H); x.fillStyle = g; x.fillRect(0, 0, W, 330);
    box(60, 60, 150, 150, 34, '#fff'); if (logo) { const k = Math.min(126 / logo.width, 126 / logo.height); x.drawImage(logo, 135 - logo.width * k / 2, 135 - logo.height * k / 2, logo.width * k, logo.height * k); }
    say('รหัสลงเวลาออนไลน์', 240, 128, 58, 700, '#fff', 780, 'left'); say('โรงเรียนบ้านไร่', 240, 190, 38, 400, '#fff', 780, 'left');
    box(60, 250, 960, 380, 44, '#fff');
    say(r.name, W / 2, 340, 56, 700, '#1c1c1e', 880);
    box(150, 380, 780, 170, 34, '#E6F0FC'); say(r.code.slice(0, 3) + ' ' + r.code.slice(3), W / 2, 502, 124, 700, '#0052C4', 740);
    say(`ใช้ได้ครั้งเดียว ภายใน ${shortDate(exp)} ${+exp.slice(0, 4) + 543}`, W / 2, 602, 34, 600, '#7A4100', 860);
    box(60, 660, 960, 630, 44, '#fff');
    const S = 300, m = S / N; x.fillStyle = '#000'; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (q.isDark(a, b)) x.fillRect(Math.floor(110 + b * m), Math.floor(720 + a * m), Math.ceil(m), Math.ceil(m));
    say('เปิดหน้าลงเวลา', 460, 775, 42, 700, '#1c1c1e', 520, 'left'); say(url, 460, 835, 38, 600, '#0052C4', 520, 'left'); say('หรือกดค้างที่ QR ในรูปนี้', 460, 895, 33, 400, '#4a4a50', 520, 'left'); say('หรือเปิดกล้องมือถือสแกน', 460, 945, 33, 400, '#4a4a50', 520, 'left');
    ['ใส่รหัส 6 หลักด้านบน', 'ตรวจชื่อ แล้วกดยืนยัน ทำครั้งเดียว', 'มือถือถามตำแหน่ง ให้กด อนุญาต'].forEach((t, k) => { const y = 1100 + k * 68; box(110, y - 40, 52, 52, 26, '#1B7F3A'); say(String(k + 1), 136, y - 2, 32, 700, '#fff'); say(t, 186, y, 37, 600, '#1c1c1e', 780, 'left'); });
    say('รหัสเฉพาะบุคคล กรุณาอย่าส่งต่อ', W / 2, 1330, 28, 600, '#5a5a60');
    const blob = await new Promise(ok => cv.toBlob(ok, 'image/png')); if (!blob) throw new Error('image');
    r.file = new File([blob], `${String(i + 1).padStart(2, '0')} ${r.name.replace(/[\\/:*?"<>|]/g, '')}.png`, { type: 'image/png' });
  }
}
// ZIP แบบไม่บีบอัด (ชื่อไฟล์ภาษาไทย UTF-8)
async function zipFiles(fs) {
  const T = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = d => { let c = ~0; for (const b of d) c = T[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; }, out = [], dir = []; let at = 0;
  const d = new Date(), tm = d.getHours() << 11 | d.getMinutes() << 5, dt = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate();
  const head = (sig, n, len, c, cd) => { const v = new DataView(new ArrayBuffer(cd ? 46 : 30)); let p = 0; const s = x => { v.setUint16(p, x, true); p += 2; }, l = x => { v.setUint32(p, x, true); p += 4; }; l(sig); if (cd) s(20); s(20); s(0x800); s(0); s(tm); s(dt); l(c); l(len); l(len); s(n); s(0); if (cd) { s(0); s(0); s(0); l(0); l(at); } return new Uint8Array(v.buffer); };
  for (const f of fs) { const b = new Uint8Array(await f.arrayBuffer()), n = new TextEncoder().encode(f.name), c = crc(b); dir.push(head(0x02014b50, n.length, b.length, c, true), n); const h = head(0x04034b50, n.length, b.length, c); out.push(h, n, b); at += h.length + n.length + b.length; }
  const sz = dir.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, fs.length, true); e.setUint16(10, fs.length, true); e.setUint32(12, sz, true); e.setUint32(16, at, true);
  return new Blob([...out, ...dir, e.buffer], { type: 'application/zip' });
}
