// ระบบลงเวลาครู โรงเรียนบ้านไร่ — Cloudflare Pages Function + D1 ใช้ฐานข้อมูลเดียวกับระบบลา (binding ชื่อ DB) ตารางของระบบนี้ขึ้นต้นด้วย time_ ทั้งหมด
// เวลาทุกค่ามาจากเซิร์ฟเวอร์ (เวลาไทย) ไม่ใช้นาฬิกาของมือถือ • ไม่เก็บพิกัดของครู เก็บแค่ "ในโรงเรียน/นอกโรงเรียน"

const DEFAULTS = {
  school: 'โรงเรียนบ้านไร่',
  area: 'สำนักงานเขตพื้นที่การศึกษาประถมศึกษาเชียงใหม่ เขต 5',
  director: 'นายชโยทิต น้ำดอกไม้',
  checker: '',
  lat: null, lng: null,
  near: 250,        // เมตร: ไม่เกินนี้นับว่า "ในโรงเรียน"
  max: 7000,        // เมตร: ไกลกว่านี้ลงเวลาไม่ได้
  gpsMode: 'always', // always = เช็คตำแหน่งทุกครั้ง, first = เช็คแค่ครั้งแรกของแต่ละเครื่อง
  lateAfter: '08:30',
  outFrom: '16:30',
  startDay: '2027-01-04', // วันเริ่มใช้จริง: วันก่อนหน้านี้ไม่นับว่าค้างลงเวลา
  teacherBook: 'all', // ครูดูเล่ม: all = ทั้งเล่ม, own = เฉพาะของตัวเอง, off = ปิด
  sigMode: 'auto',  // blank = พิมพ์แล้วเซ็นเอง, auto = ใส่ลายเซ็นของครูเมื่อลงเวลา
};
const TABLES = [
  `CREATE TABLE IF NOT EXISTS time_settings(k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS time_teachers(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, pos TEXT DEFAULT '', ord INTEGER DEFAULT 0, active INTEGER DEFAULT 1, code_hash TEXT, code_exp INTEGER, sig TEXT, leave_id TEXT DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS time_devices(id INTEGER PRIMARY KEY AUTOINCREMENT, teacher_id INTEGER NOT NULL, token_hash TEXT UNIQUE NOT NULL, label TEXT, created INTEGER, last INTEGER)`,
  `CREATE TABLE IF NOT EXISTS time_att(teacher_id INTEGER NOT NULL, day TEXT NOT NULL, in_t TEXT, out_t TEXT, in_zone TEXT, out_zone TEXT, in_dev INTEGER, out_dev INTEGER, late INTEGER DEFAULT 0, trip TEXT, note TEXT, PRIMARY KEY(teacher_id, day))`,
  `CREATE INDEX IF NOT EXISTS time_att_day ON time_att(day)`,
  `CREATE TABLE IF NOT EXISTS time_requests(id INTEGER PRIMARY KEY AUTOINCREMENT, teacher_id INTEGER NOT NULL, type TEXT NOT NULL, day TEXT NOT NULL, day2 TEXT NOT NULL, in_t TEXT, out_t TEXT, reason TEXT, status TEXT DEFAULT 'wait', created INTEGER, decided INTEGER)`,
  `CREATE TABLE IF NOT EXISTS time_sessions(token_hash TEXT PRIMARY KEY, role TEXT NOT NULL, exp INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS time_tries(k TEXT PRIMARY KEY, n INTEGER, ts INTEGER)`,
  `CREATE TABLE IF NOT EXISTS time_dirsig(id INTEGER PRIMARY KEY AUTOINCREMENT, sig TEXT NOT NULL, ts INTEGER)`,
  `CREATE TABLE IF NOT EXISTS time_signs(day TEXT PRIMARY KEY, sig_id INTEGER NOT NULL, name TEXT, ts INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS time_after(day TEXT PRIMARY KEY, ts INTEGER NOT NULL)`, // แอดมินแก้เวลาหลัง ผอ. ลงนาม
  `CREATE TABLE IF NOT EXISTS time_cert(teacher_id INTEGER NOT NULL, day TEXT NOT NULL, late INTEGER DEFAULT 0, noout INTEGER DEFAULT 0, ts INTEGER, PRIMARY KEY(teacher_id, day))`,
  `CREATE TABLE IF NOT EXISTS time_use(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, teacher_id INTEGER, kind TEXT NOT NULL, ok INTEGER NOT NULL, detail TEXT, agent TEXT, ip TEXT)`, // การใช้งาน ลบเองเมื่อครบ 90 วัน
  `CREATE INDEX IF NOT EXISTS time_use_ts ON time_use(ts)`,
  `CREATE TABLE IF NOT EXISTS time_audit(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, who TEXT, action TEXT, detail TEXT)`
];
let ready = false;
const LEAVE_DEFAULT = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4'; // 1234

class Err extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const json = (d, status = 200, headers = {}) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const now = () => { const s = new Date(Date.now() + 7 * 3600e3).toISOString(); return { day: s.slice(0, 10), time: s.slice(11, 16) }; };
const isDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s)) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const isTime = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const text = (s, n = 200) => String(s ?? '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n);
const mins = t => +t.slice(0, 2) * 60 + +t.slice(3);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const rand = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)));
async function pinHash(pin, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 20000 }, k, 256));
}
const cookie = (req, name) => { const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|; )' + name + '=([^;]+)')); return m ? m[1] : ''; };
const setCookie = (url, name, v, age) => `${name}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${url.protocol === 'https:' ? '; Secure' : ''}`;
const YEAR = 395 * 86400;
function weekday(day) { const w = new Date(day + 'T00:00:00Z').getUTCDay(); return w > 0 && w < 6; }
function meters(a, b, c, d) {
  const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(x));
}
// รุ่นเครื่อง: Chrome บน Android ซ่อนรุ่นไว้ (ขึ้นเป็น K) หน้าเว็บจึงส่งรุ่นมาใน x-hw = รุ่น|เวอร์ชันระบบ • iPhone ไม่บอกรุ่นให้เว็บใด
function hw(req) { let v = ''; try { v = decodeURIComponent(req.headers.get('x-hw') || ''); } catch { } const [m, os] = v.slice(0, 120).split('|').map(x => (x || '').replace(/[^\p{L}\p{M}\p{N} ._()+\/-]/gu, '').trim().slice(0, 40)); return { m: m || '', os: (os || '').split('.')[0].replace(/\D/g, '') }; }
function deviceLabel(req) {
  const ua = req.headers.get('user-agent') || '', h = hw(req);
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua)) return 'iPad';
  const m = ua.match(/Android [\d.]+; ([^;)]+)/); if (m) { const n = h.m || text(m[1].replace(/ Build.*/, ''), 40); return n === 'K' ? 'Android' : 'Android ' + n; }
  if (/Android/.test(ua)) return h.m ? 'Android ' + h.m : 'Android';
  if (/Windows/.test(ua)) return 'คอมพิวเตอร์ Windows';
  if (/Macintosh/.test(ua)) return 'คอมพิวเตอร์ Mac';
  return 'อุปกรณ์อื่น';
}
function agentOf(req) {
  const ua = req.headers.get('user-agent') || '', h = hw(req), v = re => (ua.match(re) || [])[1];
  const os = v(/OS (\d+)[_\d]* like Mac/) ? 'iOS ' + v(/OS (\d+)[_\d]* like Mac/) : /Android/.test(ua) ? 'Android ' + (h.os || v(/Android (\d+)/) || '') : '';
  const b = [['LINE', /\bLine\/(\d+)/], ['Facebook', /FB(?:AV|SV)\/(\d+)/], ['Samsung Internet', /SamsungBrowser\/(\d+)/], ['Edge', /Edg(?:A|iOS)?\/(\d+)/], ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/], ['Chrome', /(?:Chrome|CriOS)\/(\d+)/], ['Safari', /Version\/(\d+)[\d.]* .*Safari/]].find(x => x[1].test(ua));
  return [deviceLabel(req), os.trim(), b ? `${b[0]} ${v(b[1])}` : 'เบราว์เซอร์อื่น'].filter(Boolean).join(' • ');
}

export async function onRequest({ request, env, params }) {
  if (!env.DB) return json({ error: 'ยังไม่ได้ผูกฐานข้อมูล D1 (Settings → Bindings → ตั้งชื่อ DB)' }, 500);
  try {
    if (!ready) { await env.DB.batch(TABLES.map(t => env.DB.prepare(t))); ready = true; }
    const url = new URL(request.url), path = (params.path || []).join('/');
    let body = {};
    if (request.method === 'POST') {
      // รับเฉพาะ JSON จากเว็บนี้เอง กันเว็บอื่นยิงคำสั่งแทนผู้ใช้
      if (!(request.headers.get('content-type') || '').includes('application/json')) throw new Err('รูปแบบไม่ถูกต้อง', 415);
      const o = request.headers.get('origin'); if (o && o !== url.origin) throw new Err('ไม่อนุญาต', 403);
      body = await request.json().catch(() => { throw new Err('ข้อมูลไม่ถูกต้อง'); });
      if (!body || typeof body !== 'object') throw new Err('ข้อมูลไม่ถูกต้อง');
    }
    const h = ROUTES[request.method + ' ' + path];
    if (!h) throw new Err('ไม่พบคำสั่งนี้', 404);
    const c = { db: env.DB, req: request, url, body, q: url.searchParams, ip: request.headers.get('cf-connecting-ip') || 'local', S: await getSettings(env.DB) };
    if (h.role) { c.role = await session(c); if (!c.role) throw new Err('กรุณาเข้าสู่ระบบ', 401); if (h.role !== 'any' && c.role !== h.role) throw new Err(h.role === 'director' ? 'เฉพาะ ผอ. เท่านั้น' : 'เฉพาะแอดมินเท่านั้น', 403); }
    if (h.device) { c.me = await device(c); if (!c.me) throw new Err('เครื่องนี้ยังไม่ได้ผูกกับครู', 401); }
    const r = await h.run(c);
    return r instanceof Response ? r : json(r ?? { ok: true });
  } catch (e) {
    if (e instanceof Err) return json({ error: e.message }, e.status);
    console.error(e); return json({ error: 'ระบบขัดข้อง กรุณาลองใหม่' }, 500);
  }
}

/* ---------- ตัวช่วยฐานข้อมูล ---------- */
const one = (db, sql, ...a) => db.prepare(sql).bind(...a).first();
const all = async (db, sql, ...a) => (await db.prepare(sql).bind(...a).all()).results;
const run = (db, sql, ...a) => db.prepare(sql).bind(...a).run();
async function kv(db, k) { const r = await one(db, 'SELECT v FROM time_settings WHERE k=?', k); return r ? JSON.parse(r.v) : null; }
const kvSet = (db, k, v) => run(db, 'INSERT OR REPLACE INTO time_settings(k,v) VALUES(?,?)', k, JSON.stringify(v));
const getSettings = async db => ({ ...DEFAULTS, ...(await kv(db, 'main')) });
const audit = (c, action, detail) => run(c.db, 'INSERT INTO time_audit(ts,who,action,detail) VALUES(?,?,?,?)', Date.now(), c.role || 'ครู', action, text(detail, 500));
// บันทึกการใช้งาน (แอดมินเห็นคนเดียว) • บันทึกพลาดต้องไม่ทำให้ครูลงเวลาไม่ได้ • ไม่เก็บพิกัด ระยะ หรือรหัสที่พิมพ์ • IP เก็บเฉพาะการเข้าหน้าจัดการ
const USE_DAYS = 90;
async function use(c, kind, ok, detail = '', tid = c.me?.id || null) {
  try {
    await c.db.batch([c.db.prepare('INSERT INTO time_use(ts,teacher_id,kind,ok,detail,agent,ip) VALUES(?,?,?,?,?,?,?)').bind(Date.now(), tid, kind, ok ? 1 : 0, text(detail, 200), agentOf(c.req), kind === 'login' ? c.ip : null),
      c.db.prepare('DELETE FROM time_use WHERE ts<?').bind(Date.now() - USE_DAYS * 864e5)]);
  } catch (e) { console.error(e); }
}
async function session(c) {
  const t = cookie(c.req, 'bt_admin'); if (!t) return null;
  const r = await one(c.db, 'SELECT role FROM time_sessions WHERE token_hash=? AND exp>?', await sha(t), Date.now());
  return r ? r.role : null;
}
async function device(c) {
  const t = cookie(c.req, 'bt_dev'); if (!t) return null;
  return one(c.db, 'SELECT d.id dev, t.id, t.name, t.pos, t.sig, t.leave_id FROM time_devices d JOIN time_teachers t ON t.id=d.teacher_id WHERE d.token_hash=? AND t.active=1', await sha(t));
}
// กันเดารหัส: ผิดได้ 10 ครั้งต่อ 15 นาที
async function guard(c, kind) {
  const r = await one(c.db, 'SELECT n,ts FROM time_tries WHERE k=?', kind + c.ip);
  if (r && r.n >= 10 && Date.now() - r.ts < 9e5) throw new Err('ใส่รหัสผิดหลายครั้ง กรุณารอ 15 นาที', 429);
}
const miss = (c, kind) => run(c.db, 'INSERT INTO time_tries(k,n,ts) VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN ?2-ts<900000 THEN n+1 ELSE 1 END, ts=?2', kind + c.ip, Date.now());
// โหมดเช็คครั้งแรก: เครื่องที่เคยลงเวลาผ่านการเช็คตำแหน่งแล้ว ไม่ต้องเช็คอีก
const needGps = async (c, me) => c.S.gpsMode !== 'first' || !(await one(c.db, "SELECT 1 x FROM time_att WHERE teacher_id=?1 AND ((in_dev=?2 AND in_zone IN ('in','out')) OR (out_dev=?2 AND out_zone IN ('in','out'))) LIMIT 1", me.id, me.dev));
const lateMin = (S, day, t) => weekday(day) && t > S.lateAfter ? mins(t) - mins(S.lateAfter) : 0;

/* ---------- อ่านข้อมูลจากระบบลา (ฐานข้อมูลเดียวกัน) ใบลาอ่านอย่างเดียว • ตาราง settings แก้ได้เฉพาะรายชื่อครู ทีละคน ผ่าน leaveAdd/leaveEdit/leaveCut เท่านั้น ---------- */
async function leaves(c, a, b) {
  try {
    const list = await all(c.db, `SELECT json_extract(data,'$.name') n, json_extract(data,'$.type') type, json_extract(data,'$.start') a, json_extract(data,'$.end') b, json_extract(data,'$.status') s, json_extract(data,'$.decided') d
      FROM leaves WHERE json_extract(data,'$.start')<=? AND json_extract(data,'$.end')>=?`, b, a);
    return { ok: true, list: list.map(l => ({ n: norm(l.n), type: text(l.type, 40), a: l.a, b: l.b, s: l.s === 'อนุญาต' ? 'ok' : l.d ? 'no' : 'wait' })).filter(l => l.s !== 'no' && isDay(l.a) && isDay(l.b)) };
  } catch (e) { console.error(e); return { ok: false, list: [] }; }
}
const HAS_LIST = `FROM settings s, json_each(s.v,'$.teachers') j WHERE s.k='main' AND json_type(s.v,'$.teachers')='array'`;
// เพิ่ม/แก้ชื่อครูตามระบบลา • ไม่ปิดใช้ครูเองเมื่อชื่อหายไปจากระบบลา กันข้อมูลหาย
async function syncTeachers(c) {
  let src; try { src = await all(c.db, `SELECT json_extract(j.value,'$.id') id, json_extract(j.value,'$.n') n, json_extract(j.value,'$.p') p ${HAS_LIST}`); } catch (e) { console.error(e); return; }
  const mine = await all(c.db, 'SELECT id,name,pos,ord,leave_id FROM time_teachers'), q = [], aka = []; let m = Math.max(0, ...mine.map(t => t.ord));
  for (const t of src) {
    const name = norm(t.n), pos = text(t.p, 80), lid = String(t.id || ''); if (!name) continue;
    const old = (lid && mine.find(x => x.leave_id === lid)) || mine.find(x => !x.leave_id && norm(x.name) === name) || (!lid && mine.find(x => norm(x.name) === name));
    if (!old) { mine.push({ name, leave_id: lid }); q.push(c.db.prepare('INSERT INTO time_teachers(name,pos,ord,leave_id) VALUES(?,?,?,?)').bind(name, pos, ++m, lid)); }
    else if (old.id && (old.name !== name || old.pos !== pos || (lid && old.leave_id !== lid))) { if (norm(old.name) !== name) aka.push([norm(old.name), old.id]); q.push(c.db.prepare('UPDATE time_teachers SET name=?,pos=?,leave_id=? WHERE id=?').bind(name, pos, lid || old.leave_id, old.id)); }
  }
  if (q.length) await c.db.batch(q);
  if (aka.length) await kvSet(c.db, 'aka', { ...(await kv(c.db, 'aka') || {}), ...Object.fromEntries(aka) });
}
// แก้รายชื่อครูในระบบลาทีละคนด้วยคำสั่งเดียว ไม่เขียนทับการตั้งค่าอื่นของระบบลา
const AT = `(SELECT key FROM json_each(settings.v,'$.teachers') WHERE json_extract(value,'$.id')=?1)`, LIST_OK = `k='main' AND json_valid(v) AND json_type(v,'$.teachers')='array'`;
const leaveAdd = async (c, o) => (await run(c.db, `UPDATE settings SET v=json_insert(v,'$.teachers[#]',json(?1)) WHERE ${LIST_OK} AND NOT EXISTS (SELECT 1 FROM json_each(settings.v,'$.teachers') WHERE json_extract(value,'$.id')=?2)`, JSON.stringify(o), o.id)).meta.changes > 0;
const leaveEdit = (c, id, n, p, t) => run(c.db, `UPDATE settings SET v=json_set(v,'$.teachers['||${AT}||'].n',?2,'$.teachers['||${AT}||'].p',?3,'$.teachers['||${AT}||'].t',?4) WHERE ${LIST_OK} AND ${AT} IS NOT NULL`, id, n, p, t);
const leaveCut = (c, id) => run(c.db, `UPDATE settings SET v=json_remove(v,'$.teachers['||${AT}||']') WHERE ${LIST_OK} AND ${AT} IS NOT NULL`, id);
async function leaveList(c) { try { return await all(c.db, `SELECT json_extract(j.value,'$.id') id, json_extract(j.value,'$.n') n, json_extract(j.value,'$.t') t ${HAS_LIST}`); } catch (e) { console.error(e); return null; } }
// ชื่อเดิมของครูที่เคยเปลี่ยนชื่อ เพื่อให้ใบลาเก่ายังขึ้นในเล่ม
const nameIds = async (c, ts) => new Map([...Object.entries(await kv(c.db, 'aka') || {}), ...ts.map(t => [norm(t.name), t.id])]);
// ลายเซ็น: ที่เซ็นในระบบลงเวลา → ที่ตั้งไว้ในระบบลา → ใบลาล่าสุด
const okSig = s => typeof s === 'string' && s.length < 1500000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
async function fillSigs(c, list) {
  const need = () => list.filter(t => !t.sig); if (!need().length) return;
  try {
    const set = await all(c.db, `SELECT json_extract(j.value,'$.id') id, json_extract(j.value,'$.n') n, CASE json_type(j.value,'$.sig') WHEN 'object' THEN json_extract(j.value,'$.sig.img') WHEN 'text' THEN json_extract(j.value,'$.sig') END img ${HAS_LIST}`);
    for (const t of need()) { const s = set.find(x => (t.leave_id && String(x.id) === t.leave_id) || norm(x.n) === norm(t.name)); if (s && okSig(s.img)) t.sig = s.img; }
    const rest = need(); if (!rest.length) return;
    const r = await c.db.batch(rest.map(t => c.db.prepare(`SELECT CASE json_type(data,'$.sig') WHEN 'object' THEN json_extract(data,'$.sig.img') WHEN 'text' THEN json_extract(data,'$.sig') END img FROM leaves WHERE trim(json_extract(data,'$.name'))=? ORDER BY updated DESC LIMIT 1`).bind(t.name)));
    rest.forEach((t, i) => { const g = r[i].results[0]; if (g && okSig(g.img)) t.sig = g.img; });
  } catch (e) { console.error(e); }
}
const norm = s => text(s, 120).replace(/\s+/g, ' ');

/* ---------- คำสั่ง ---------- */
const pub = run => ({ run }), dev = run => ({ run, device: true }), staff = run => ({ run, role: 'any' }), admin = run => ({ run, role: 'admin' }), director = run => ({ run, role: 'director' });
// เวลาที่กดจริงไม่ถูกแก้ • cl = ผอ. รับรองว่ามาก่อนเวลา (ไม่นับสาย) • co = ผอ. รับรองว่าอยู่ถึงเวลาเลิกงาน (ไม่ได้กดออก)
// au = ลืมกดออก ระบบปิดวันให้ตอน 18:00 • คำนวณตอนอ่าน ไม่เขียนลงช่องเวลากลับ และเล่มเว้นช่องลายเซ็นว่าง • ครูกดออกเองหลังจากนั้นหรือแจ้งเวลาจริงได้ เวลาจริงจะแทนที่
const AUTO_OUT = '18:00';
const ATT = `(SELECT a.teacher_id, a.day, a.in_t, a.out_t, a.in_zone, a.out_zone, CASE WHEN c.late=1 THEN 0 ELSE a.late END late, CASE WHEN a.late>0 THEN c.late END cl, CASE WHEN a.out_t IS NULL THEN c.noout END co, CASE WHEN a.in_t IS NOT NULL AND a.out_t IS NULL AND a.trip IS NULL AND COALESCE(c.noout,0)=0 AND strftime('%Y-%m-%d %H:%M','now','+7 hours')>=a.day||' ${AUTO_OUT}' THEN '${AUTO_OUT}' END au, a.trip, a.note FROM time_att a LEFT JOIN time_cert c ON c.teacher_id=a.teacher_id AND c.day=a.day)`;
// รายการที่รอ ผอ. รับรอง: กดเข้าช้า (ไม่รวมคนที่ส่งเรื่องลืมกดไว้แล้ว)
const certList = c => all(c.db, `SELECT * FROM (
  SELECT x.teacher_id id, t.name, x.day, 'late' k, x.in_t, x.late FROM ${ATT} x JOIN time_teachers t ON t.id=x.teacher_id WHERE x.late>0 AND x.day<=?1 AND NOT EXISTS (SELECT 1 FROM time_requests r WHERE r.teacher_id=x.teacher_id AND r.day=x.day AND r.type='forgot' AND r.status='wait' AND r.in_t IS NOT NULL)
  ) ORDER BY day DESC, name LIMIT 600`, now().day);
const pubS = S => ({ school: S.school, near: S.near, max: S.max, lateAfter: S.lateAfter, outFrom: S.outFrom, sigMode: S.sigMode, teacherBook: S.teacherBook, gpsMode: S.gpsMode, placed: S.lat != null });

// วันที่ครูยังค้างลงเวลา • นับเฉพาะวันทำงานที่มีครูลงเวลาอย่างน้อย 3 คน (วันหยุดจึงไม่ถูกนับ) ตั้งแต่ครูคนนั้นเริ่มใช้ • ไม่นับวันลา ไปราชการ วันที่ ผอ. รับรอง และวันที่ส่งเรื่องไว้แล้ว
async function owed(c, me, today) {
  const first = await one(c.db, 'SELECT MIN(d) d FROM (SELECT MIN(day) d FROM time_att WHERE teacher_id=?1 UNION ALL SELECT date(MIN(created)/1000+25200,\'unixepoch\') FROM time_devices WHERE teacher_id=?1)', me.id);
  const from = [c.S.startDay, first?.d || today, new Date(Date.parse(today) - 60 * 864e5).toISOString().slice(0, 10)].sort().pop(); if (from >= today) return [];
  const [days, mine, rq, lv, ids] = await Promise.all([
    all(c.db, "SELECT day FROM time_att WHERE day>=? AND day<? AND in_t IS NOT NULL AND strftime('%w',day) NOT IN ('0','6') GROUP BY day HAVING COUNT(*)>=3 ORDER BY day DESC", from, today),
    all(c.db, `SELECT day,in_t,out_t,co,au,trip FROM ${ATT} WHERE teacher_id=? AND day>=?`, me.id, from),
    all(c.db, "SELECT type,day,day2,in_t,out_t FROM time_requests WHERE teacher_id=? AND status='wait' AND day2>=?", me.id, from), leaves(c, from, today), nameIds(c, [me])]);
  return days.map(({ day }) => {
    const a = mine.find(x => x.day === day) || {}, q = rq.filter(r => r.day <= day && r.day2 >= day);
    if (a.trip || q.some(r => r.type === 'trip') || lv.list.some(l => ids.get(l.n) === me.id && l.a <= day && l.b >= day)) return null;
    const i = !a.in_t && !q.some(r => r.in_t), o = !a.out_t && !a.co && !a.au && !q.some(r => r.out_t);
    return i || o ? { day, in: i, out: o, in_t: a.in_t || null, out_t: a.out_t || null, au: a.au || null } : null;
  }).filter(Boolean);
}

async function doPunch(c) {
  const { S, me, body: b } = c, t = now();
  let zone = 'skip';   // skip = ลงเวลาโดยไม่ได้เช็คตำแหน่ง
  if (await needGps(c, me)) {
  if (S.lat == null) throw new Err('แอดมินยังไม่ได้ตั้งตำแหน่งโรงเรียน');
  const { lat, lng, acc } = b;
  if (![lat, lng, acc].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || acc < 0) throw new Err('อ่านตำแหน่งไม่ได้ กรุณาลองใหม่');
  if (acc > 2000) throw new Err('ตำแหน่งไม่แม่นพอ กรุณาเปิด "ตำแหน่งที่แม่นยำ" ในมือถือแล้วลองใหม่');
  const d = meters(S.lat, S.lng, lat, lng);
  if (d > S.max) throw new Err(`อยู่ไกลจากโรงเรียนเกิน ${S.max >= 1000 ? S.max / 1000 + ' กม.' : S.max + ' เมตร'} ลงเวลาไม่ได้ ถ้าไปราชการ กรุณาแจ้งไปราชการ`);
  zone = d - Math.min(acc, 50) <= S.near ? 'in' : 'out';   // เผื่อความคลาดเคลื่อนของมือถือไม่เกิน 50 เมตร
  }
  if (b.kind === 'in') {
    if (t.time >= S.outFrom) throw new Err('เลยเวลาลงเวลามาแล้ว ถ้าลืม กรุณาแจ้งลืมลงเวลา');
    await run(c.db, 'INSERT INTO time_att(teacher_id,day,in_t,in_zone,in_dev,late) VALUES(?,?,?,?,?,?) ON CONFLICT(teacher_id,day) DO UPDATE SET in_t=excluded.in_t,in_zone=excluded.in_zone,in_dev=excluded.in_dev,late=excluded.late WHERE time_att.in_t IS NULL', me.id, t.day, t.time, zone, me.dev, lateMin(S, t.day, t.time));
  } else if (b.kind === 'out') {
    if (t.time < S.outFrom) throw new Err(`ลงเวลากลับได้ตั้งแต่ ${S.outFrom} น.`);
    await run(c.db, 'INSERT INTO time_att(teacher_id,day,out_t,out_zone,out_dev) VALUES(?,?,?,?,?) ON CONFLICT(teacher_id,day) DO UPDATE SET out_t=excluded.out_t,out_zone=excluded.out_zone,out_dev=excluded.out_dev WHERE time_att.out_t IS NULL', me.id, t.day, t.time, zone, me.dev);
  } else throw new Err('คำสั่งไม่ถูกต้อง');
  await run(c.db, 'UPDATE time_devices SET last=?, label=? WHERE id=?', Date.now(), deviceLabel(c.req), me.dev);
  return { ok: true, zone };
}

const ROUTES = {
  /* ===== ครู ===== */
  'GET me': pub(async c => {
    const me = await device(c), t = now();
    if (!me) return { bound: false, s: pubS(c.S) };
    const hist = await all(c.db, `SELECT day,in_t,out_t,in_zone,out_zone,late,cl,co,au,trip FROM ${ATT} WHERE teacher_id=? ORDER BY day DESC LIMIT 30`, me.id);
    const reqs = await all(c.db, 'SELECT id,type,day,day2,in_t,status FROM time_requests WHERE teacher_id=? ORDER BY id DESC LIMIT 5', me.id);
    if (c.S.sigMode === 'auto') await fillSigs(c, [me]);
    // ต่ออายุการจำเครื่องทุกครั้งที่ใช้งาน
    return json({ bound: true, needGps: await needGps(c, me), name: me.name, hasSig: !!me.sig, now: t, today: hist.find(h => h.day === t.day) || null, owed: await owed(c, me, t.day), hist, reqs, s: pubS(c.S) }, 200, { 'set-cookie': setCookie(c.url, 'bt_dev', cookie(c.req, 'bt_dev'), YEAR) });
  }),
  'POST bind': pub(async c => {
    if (await device(c)) throw new Err('เครื่องนี้ผูกกับครูอยู่แล้ว');
    await guard(c, 'b');
    const code = String(c.body.code || '').replace(/\D/g, '');
    const t = code.length === 6 && await one(c.db, 'SELECT id,name FROM time_teachers WHERE code_hash=? AND code_exp>? AND active=1', await sha('code' + code), Date.now());
    if (!t) { await miss(c, 'b'); await use(c, 'bind', false, 'รหัสไม่ถูกต้องหรือหมดอายุ'); throw new Err('รหัสไม่ถูกต้องหรือหมดอายุ กรุณาขอรหัสใหม่จากแอดมิน'); }
    if (!c.body.confirm) return { name: t.name };
    // รหัสใช้ได้ครั้งเดียว: ลบรหัสก่อน ถ้ามีเครื่องอื่นใช้ไปแล้วจะไม่ผ่าน
    const used = await run(c.db, 'UPDATE time_teachers SET code_hash=NULL, code_exp=NULL WHERE id=? AND code_hash=?', t.id, await sha('code' + code));
    if (!used.meta.changes) throw new Err('รหัสนี้ถูกใช้ไปแล้ว');
    const token = rand(), label = deviceLabel(c.req);
    await run(c.db, 'INSERT INTO time_devices(teacher_id,token_hash,label,created,last) VALUES(?,?,?,?,?)', t.id, await sha(token), label, Date.now(), Date.now());
    await audit(c, 'ผูกเครื่อง', t.name); await use(c, 'bind', true, '', t.id);
    return json({ ok: true, name: t.name }, 200, { 'set-cookie': setCookie(c.url, 'bt_dev', token, YEAR) });
  }),
  'POST punch': dev(async c => {
    const k = c.body.kind === 'out' ? 'out' : 'in';
    try { const r = await doPunch(c); await use(c, k, true, { in: 'ในโรงเรียน', out: 'นอกโรงเรียน', skip: 'ไม่ได้เช็คตำแหน่ง' }[r.zone]); return r; }
    catch (e) { await use(c, k, false, e instanceof Err ? e.message : 'ระบบขัดข้อง'); throw e; }
  }),
  // มือถืออ่านตำแหน่งไม่ได้ จึงยังไม่ถึงขั้นลงเวลา: หน้าเว็บแจ้งแค่สาเหตุ ไม่เกิน 20 ครั้งต่อวัน
  'POST gpsfail': dev(async c => {
    const why = { denied: 'ไม่ได้อนุญาตตำแหน่ง', off: 'ปิดตำแหน่งหรืออ่านไม่ได้', timeout: 'รอตำแหน่งนานเกินไป', none: 'มือถือไม่รองรับตำแหน่ง' }[c.body.why]; if (!why) throw new Err('ข้อมูลไม่ถูกต้อง');
    const n = await one(c.db, "SELECT COUNT(*) n FROM time_use WHERE teacher_id=? AND kind='gps' AND ts>?", c.me.id, Date.now() - 864e5); if (n.n < 20) await use(c, 'gps', false, why);
  }),
  // ครูบอกเวลากลับจริงของวันที่ระบบปิดให้ • ครูยืนยันเอง เล่มจึงใส่เวลานั้นพร้อมลายเซ็นครู และเก็บในประวัติว่ายืนยันทีหลัง
  'POST confirmout': dev(async c => {
    const { day, out_t: o } = c.body, t = now(); if (!isDay(day) || !isTime(o)) throw new Err('กรุณาใส่เวลากลับ');
    if (day === t.day && o > t.time) throw new Err('ใส่เวลาที่ยังมาไม่ถึงไม่ได้');
    const a = await one(c.db, `SELECT in_t,au FROM ${ATT} WHERE teacher_id=? AND day=?`, c.me.id, day);
    if (!a || !a.au) throw new Err('วันนี้ยืนยันเวลากลับไม่ได้หรือยืนยันไปแล้ว');
    if (o <= a.in_t) throw new Err(`เวลากลับต้องหลังเวลามา ${a.in_t} น.`);
    const r = await run(c.db, "UPDATE time_att SET out_t=?, out_zone='skip', out_dev=? WHERE teacher_id=? AND day=? AND out_t IS NULL", o, c.me.dev, c.me.id, day); if (!r.meta.changes) throw new Err('ยืนยันไปแล้ว');
    await run(c.db, 'INSERT INTO time_after(day,ts) SELECT day,?2 FROM time_signs WHERE day=?1 ON CONFLICT(day) DO UPDATE SET ts=?2', day, Date.now());
    await audit(c, 'ครูยืนยันเวลากลับ', `${c.me.name} • ${day} • ${o} (ลืมกดออก เดิมระบบใส่ ${a.au})`);
  }),
  'POST request': dev(async c => {
    const b = c.body, t = now(), type = b.type === 'trip' ? 'trip' : b.type === 'forgot' ? 'forgot' : null;
    const day = b.day, day2 = type === 'trip' ? (b.day2 || b.day) : b.day, reason = text(b.reason);
    if (!type || !isDay(day) || !isDay(day2) || day2 < day) throw new Err('กรุณาเลือกวันที่ให้ถูกต้อง');
    if ((Date.parse(day2) - Date.parse(day)) / 864e5 > 30) throw new Err('แจ้งได้ครั้งละไม่เกิน 31 วัน');
    if (!reason) throw new Err(type === 'trip' ? 'กรุณากรอกสถานที่และเรื่อง' : 'กรุณากรอกเหตุผล');
    const i = isTime(b.in_t) ? b.in_t : null, o = isTime(b.out_t) ? b.out_t : null;
    if (type === 'forgot') {
      if (day > t.day) throw new Err('เลือกวันล่วงหน้าไม่ได้');
      if (day === t.day && ((i && i > t.time) || (o && o > t.time))) throw new Err('ใส่เวลาที่ยังมาไม่ถึงไม่ได้');
      if (!i && !o) throw new Err('กรุณากรอกเวลามาหรือเวลากลับ');
      if (i && o && i >= o) throw new Err('เวลากลับต้องหลังเวลามา');
    }
    const wait = await one(c.db, "SELECT COUNT(*) n FROM time_requests WHERE teacher_id=? AND status='wait'", c.me.id);
    if (wait.n >= 20) throw new Err('มีเรื่องรอรับรองมากเกินไป');
    await run(c.db, 'INSERT INTO time_requests(teacher_id,type,day,day2,in_t,out_t,reason,created) VALUES(?,?,?,?,?,?,?,?)', c.me.id, type, day, day2, type === 'forgot' ? i : null, type === 'forgot' ? o : null, reason, Date.now());
  }),
  // เล่มสำหรับครู: ของคนอื่นส่งเฉพาะชื่อ เวลา ลายเซ็น (เฉพาะคนที่ลงเวลาวันนั้น) สาย ไปราชการ ลา • ไม่ส่งประเภทการลา หมายเหตุ หรือป้ายนอกโรงเรียนของคนอื่น
  'GET book': dev(async c => {
    const { S, me } = c, d = c.q.get('d'), own = S.teacherBook === 'own';
    if (S.teacherBook === 'off') throw new Err('แอดมินปิดการดูเล่มไว้', 403);
    if (!isDay(d) || d > now().day) throw new Err('วันที่ไม่ถูกต้อง');
    const [ts, at, lv] = await Promise.all([all(c.db, 'SELECT id,name,active,sig,leave_id FROM time_teachers ORDER BY ord,id'), all(c.db, `SELECT teacher_id,day,in_t,out_t,in_zone,out_zone,late,cl,co,au,trip,note FROM ${ATT} WHERE day=?`, d), leaves(c, d, d)]);
    const mine = id => id === me.id, ids = await nameIds(c, ts), list = ts.filter(t => !own || mine(t.id)), came = new Set(at.filter(a => a.in_t || a.out_t).map(a => a.teacher_id));
    if (S.sigMode === 'auto') await fillSigs(c, list.filter(t => came.has(t.id)));
    const teachers = list.map(t => ({ id: t.id, name: t.name, active: t.active, ...(S.sigMode === 'auto' && came.has(t.id) && t.sig ? { sig: t.sig } : {}) }));
    return {
      signs: (await all(c.db, 'SELECT s.day,s.ts,e.ts ed FROM time_signs s LEFT JOIN time_after e ON e.day=s.day WHERE s.day=?', d)).map(x => ({ day: x.day, on: thDay(x.ts), ed: x.ed ? thDay(x.ed) : null })),   // ครูเห็นแค่ว่าลงนามแล้ว ไม่ส่งรูปลายเซ็น ผอ.
      view: true, own, leaveOk: lv.ok, teachers, s: { school: S.school, director: S.director, checker: S.checker, sigMode: S.sigMode },
      att: at.filter(a => !own || mine(a.teacher_id)).map(a => mine(a.teacher_id) ? a : { teacher_id: a.teacher_id, day: a.day, in_t: a.in_t, out_t: a.out_t, late: a.late, cl: a.cl, co: a.co, au: a.au, trip: a.trip ? 1 : null }),
      leaves: lv.list.filter(l => l.s === 'ok' && ids.has(l.n) && (!own || mine(ids.get(l.n)))).map(l => ({ id: ids.get(l.n), type: mine(ids.get(l.n)) ? l.type : '', a: l.a, b: l.b, s: l.s }))
    };
  }),
  // ลายเซ็นของตัวเองเท่านั้น • เก็บในตารางของระบบลงเวลา ไม่ส่งไปไว้ในระบบลา
  'GET sig': dev(async c => { const own = !!c.me.sig, m = { ...c.me }; await fillSigs(c, [m]); return { sig: m.sig || '', own }; }),
  'POST sig': dev(async c => {
    const s = c.body.sig;
    if (s !== '' && (typeof s !== 'string' || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s) || s.length > 200000)) throw new Err('ลายเซ็นไม่ถูกต้อง');
    await run(c.db, 'UPDATE time_teachers SET sig=? WHERE id=?', s || null, c.me.id);
    await audit(c, s ? 'บันทึกลายเซ็น' : 'ลบลายเซ็น', c.me.name);
  }),

  /* ===== เข้าสู่ระบบ แอดมิน / ผอ. ===== */
  'GET session': pub(async c => ({ role: await session(c), fresh: !(await kv(c.db, 'pin_admin')) })),
  // ครั้งแรก: ต้องยืนยันด้วยรหัสผู้ดูแลของระบบลา คนอื่นที่เปิดเจอหน้านี้จึงตั้งรหัสแทนไม่ได้
  'POST setup': pub(async c => {
    if (await kv(c.db, 'pin_admin')) throw new Err('ตั้งรหัสแอดมินไปแล้ว', 403);
    await guard(c, 'l');
    const pin = String(c.body.pin || ''); if (pin.length < 6 || pin.length > 64) throw new Err('รหัสใหม่ต้องมีอย่างน้อย 6 ตัว');
    let r; try { r = await one(c.db, "SELECT json_extract(v,'$.pinHash') h FROM settings WHERE k='main'"); } catch { }
    if (!r || !r.h || r.h === LEAVE_DEFAULT) throw new Err('ระบบลายังใช้รหัสเริ่มต้นอยู่ กรุณาเปลี่ยนรหัสผู้ดูแลในระบบลาก่อน (ตั้งค่า → รหัสผ่าน)');
    if (await sha(String(c.body.leavePin || '')) !== r.h) { await miss(c, 'l'); throw new Err('รหัสผู้ดูแลระบบลาไม่ถูกต้อง'); }
    const salt = rand(16), v = JSON.stringify({ salt, hash: await pinHash(pin, salt) });
    const w = await run(c.db, "INSERT OR IGNORE INTO time_settings(k,v) VALUES('pin_admin',?)", v);
    if (!w.meta.changes) throw new Err('ตั้งรหัสแอดมินไปแล้ว', 403);
    return login(c, 'admin');
  }),
  'POST login': pub(async c => {
    await guard(c, 'l');
    const pin = String(c.body.pin || '').slice(0, 64), role = c.body.role === 'director' ? 'director' : 'admin', p = await kv(c.db, 'pin_' + role);
    if (!p) throw new Err(role === 'director' ? 'แอดมินยังไม่ได้ตั้งรหัสของ ผอ.' : 'ยังไม่ได้ตั้งรหัสแอดมิน');
    if (await pinHash(pin, p.salt) !== p.hash) { await miss(c, 'l'); await use(c, 'login', false, (role === 'director' ? 'ผอ.' : 'แอดมิน') + ' • รหัสไม่ถูกต้อง'); throw new Err('รหัสไม่ถูกต้อง'); }
    return login(c, role);
  }),
  'POST logout': pub(async c => {
    const t = cookie(c.req, 'bt_admin'); if (t) await run(c.db, 'DELETE FROM time_sessions WHERE token_hash=?', await sha(t));
    return json({ ok: true }, 200, { 'set-cookie': setCookie(c.url, 'bt_admin', '', 0) });
  }),
  'POST pin': admin(async c => {
    const role = c.body.role === 'director' ? 'director' : 'admin', pin = String(c.body.pin || '');
    if (pin.length < 6 || pin.length > 64) throw new Err('รหัสต้องมีอย่างน้อย 6 ตัว');
    const salt = rand(16); await kvSet(c.db, 'pin_' + role, { salt, hash: await pinHash(pin, salt) });
    await run(c.db, 'DELETE FROM time_sessions WHERE role=? AND token_hash<>?', role, await sha(cookie(c.req, 'bt_admin')));
    await audit(c, 'เปลี่ยนรหัส', role === 'director' ? 'ผอ.' : 'แอดมิน');
  }),

  /* ===== ข้อมูลรายวัน / รายเดือน ===== */
  'GET days': staff(async c => {
    const a = c.q.get('a'), b = c.q.get('b');
    if (!isDay(a) || !isDay(b) || b < a || (Date.parse(b) - Date.parse(a)) / 864e5 > 31) throw new Err('ช่วงวันที่ไม่ถูกต้อง');
    const wantSig = c.S.sigMode === 'auto' && c.q.get('sig') === '1';
    await syncTeachers(c);
    const [teachers, att, lv, hasDir] = await Promise.all([
      all(c.db, `SELECT id,name,pos,active${wantSig ? ',sig,leave_id' : ''} FROM time_teachers ORDER BY ord,id`),
      all(c.db, `SELECT teacher_id,day,in_t,out_t,in_zone,out_zone,late,cl,co,au,trip,note FROM ${ATT} WHERE day BETWEEN ? AND ?`, a, b),
      leaves(c, a, b), kv(c.db, 'pin_director')]);
    if (wantSig) await fillSigs(c, teachers.filter(t => att.some(x => x.teacher_id === t.id && (x.in_t || x.out_t))));
    const ids = await nameIds(c, teachers);
    const reqs = await all(c.db, "SELECT r.id,r.type,r.day,r.day2,r.in_t,r.out_t,r.reason,t.name,a.in_t pressed FROM time_requests r JOIN time_teachers t ON t.id=r.teacher_id LEFT JOIN time_att a ON a.teacher_id=r.teacher_id AND a.day=r.day WHERE r.status='wait' ORDER BY r.id");
    const signs = await all(c.db, `SELECT s.day,s.ts,s.name,e.ts ed${c.q.get('sig') === '1' ? ',d.sig' : ''} FROM time_signs s JOIN time_dirsig d ON d.id=s.sig_id LEFT JOIN time_after e ON e.day=s.day WHERE s.day BETWEEN ? AND ?`, a, b);
    const left = c.role === 'director' ? (await one(c.db, 'SELECT COUNT(DISTINCT day) n FROM time_att WHERE day<? AND day NOT IN (SELECT day FROM time_signs)', now().day)).n : 0;
    return { role: c.role, now: now(), signs: signs.map(x => ({ ...x, on: thDay(x.ts), ed: x.ed ? thDay(x.ed) : null })), unsigned: left, uncert: c.role === 'director' ? (await certList(c)).length : 0, s: c.S, teachers, att, reqs, hasDirector: !!hasDir, leaveOk: lv.ok, leaves: lv.list.filter(l => ids.has(l.n)).map(l => ({ id: ids.get(l.n), type: l.type, a: l.a, b: l.b, s: l.s })) };
  }),
  'POST decide': director(c => decideOne(c, c.body.id, c.body.ok === true)),
  // รับรองเรื่องลืมลงเวลาหลายคนพร้อมกัน
  'POST decideall': director(async c => {
    const ids = [...new Set(Array.isArray(c.body.ids) ? c.body.ids : [])].slice(0, 60); let done = 0;
    for (const id of ids) { const r = await one(c.db, "SELECT id FROM time_requests WHERE id=? AND type='forgot' AND status='wait'", +id || 0); if (!r) continue; await decideOne(c, r.id, true); done++; }
    if (!done) throw new Err('ไม่มีเรื่องที่รอรับรอง');
    return { done };
  }),
  'POST edit': admin(async c => {
    const b = c.body, i = b.in_t || null, o = b.out_t || null, why = text(b.why), note = text(b.note, 60) || null;
    if (!isDay(b.day) || (i && !isTime(i)) || (o && !isTime(o))) throw new Err('วันที่หรือเวลาไม่ถูกต้อง');
    if (i && o && i >= o) throw new Err('เวลากลับต้องหลังเวลามา');
    if (!why) throw new Err('กรุณากรอกเหตุผลที่แก้ไข');
    const t = await one(c.db, 'SELECT id,name FROM time_teachers WHERE id=?', +b.id || 0); if (!t) throw new Err('ไม่พบครู');
    const old = await one(c.db, 'SELECT in_t,out_t,note FROM time_att WHERE teacher_id=? AND day=?', t.id, b.day) || {};
    await run(c.db, `INSERT INTO time_att(teacher_id,day,in_t,out_t,late,note) VALUES(?1,?2,?3,?4,?5,?6) ON CONFLICT(teacher_id,day) DO UPDATE SET
      in_zone=CASE WHEN in_t IS ?3 THEN in_zone END, out_zone=CASE WHEN out_t IS ?4 THEN out_zone END, late=?5, in_t=?3, out_t=?4, note=?6`, t.id, b.day, i, o, i ? lateMin(c.S, b.day, i) : 0, note);
    await audit(c, 'แก้เวลา', `${t.name} • ${b.day} • ${old.in_t || '-'}/${old.out_t || '-'} → ${i || '-'}/${o || '-'} • ${why}`);
    if (!i || (old.in_t && i > old.in_t)) await run(c.db, 'DELETE FROM time_cert WHERE teacher_id=? AND day=?', t.id, b.day);   // การรับรองอยู่ต่อ ยกเว้นเวลามาถูกลบหรือเลื่อนให้ช้าลง
    // ลายเซ็น ผอ. อยู่ต่อ แต่เล่มแสดงว่ามีการแก้หลังลงนาม
    const diff = (old.in_t || null) !== i || (old.out_t || null) !== o || (old.note || null) !== note;
    const after = diff ? (await run(c.db, 'INSERT INTO time_after(day,ts) SELECT day,?2 FROM time_signs WHERE day=?1 ON CONFLICT(day) DO UPDATE SET ts=?2', b.day, Date.now())).meta.changes > 0 : false;
    return { ok: true, after };
  }),

  /* ===== ผอ. ลงนาม ===== */
  'GET signs': staff(async c => {
    const t = now(), rows = await all(c.db, `SELECT a.day, SUM(a.in_t IS NOT NULL OR a.out_t IS NOT NULL) come, SUM(a.late>0) late, SUM(a.trip IS NOT NULL) trip, s.ts, s.name, e.ts ed FROM ${ATT} a LEFT JOIN time_signs s ON s.day=a.day LEFT JOIN time_after e ON e.day=s.day WHERE a.day<=? GROUP BY a.day ORDER BY a.day DESC LIMIT 400`, t.day);
    const g = c.role === 'director' ? await dirSig(c) : null;
    const cert = await certList(c), done = await all(c.db, 'SELECT k.teacher_id id,t.name,k.day,k.late,k.noout,k.ts FROM time_cert k JOIN time_teachers t ON t.id=k.teacher_id ORDER BY k.day DESC,t.name LIMIT 200');
    return { cert, certDone: done, hasSig: !!g, sig: g ? g.sig : '', days: rows.map(r => ({ ...r, on: r.ts ? thDay(r.ts) : null, ed: r.ed ? thDay(r.ed) : null, open: r.day < t.day || t.time >= c.S.outFrom })) };
  }),
  // ผอ. รับรองย้อนหลังได้ทีละหลายคนหลายวัน • ตรวจซ้ำกับรายการจริงเสมอ และไม่สร้างเวลาขึ้นใหม่
  'POST cert': director(async c => {
    const key = x => `${x.id}|${x.day}|${x.k}`, want = new Set((Array.isArray(c.body.items) ? c.body.items : []).slice(0, 600).map(key)), hit = (await certList(c)).filter(x => want.has(key(x)));
    if (!hit.length) throw new Err('กรุณาเลือกรายการที่จะรับรอง');
    for (let i = 0; i < hit.length; i += 50) await c.db.batch(hit.slice(i, i + 50).map(x => c.db.prepare('INSERT INTO time_cert(teacher_id,day,late,noout,ts) VALUES(?1,?2,?3,?4,?5) ON CONFLICT(teacher_id,day) DO UPDATE SET late=MAX(late,?3), noout=MAX(noout,?4), ts=?5').bind(x.id, x.day, x.k === 'late' ? 1 : 0, x.k === 'out' ? 1 : 0, Date.now())));
    const days = [...new Set(hit.map(x => x.day))];
    for (const d of days) await audit(c, 'ผอ. รับรอง', `${d} • ` + hit.filter(x => x.day === d).map(x => `${x.name} ${x.k === 'late' ? `มาก่อนเวลา (กดจริง ${x.in_t})` : 'อยู่ถึงเวลาเลิกงาน (ไม่ได้กดออก)'}`).join(', '));
    return { done: hit.length };
  }),
  'POST uncert': director(async c => {
    const id = +c.body.id || 0, day = c.body.day; if (!isDay(day)) throw new Err('วันที่ไม่ถูกต้อง');
    const r = await run(c.db, 'DELETE FROM time_cert WHERE teacher_id=? AND day=?', id, day); if (!r.meta.changes) throw new Err('ไม่พบรายการ');
    await audit(c, 'ผอ. ยกเลิกการรับรอง', `${(await one(c.db, 'SELECT name FROM time_teachers WHERE id=?', id))?.name || id} • ${day}`); return { ok: true };
  }),
  'POST sign': director(async c => {
    const t = now(), days = [...new Set(Array.isArray(c.body.days) ? c.body.days : [])].filter(d => isDay(d) && (d < t.day || (d === t.day && t.time >= c.S.outFrom))).slice(0, 400);
    if (!days.length) throw new Err('กรุณาเลือกวันที่จะลงนาม');
    let g = await dirSig(c); if (!g) throw new Err('กรุณาเพิ่มลายเซ็นก่อน');
    if (!g.id) g = { ...g, id: (await run(c.db, 'INSERT INTO time_dirsig(sig,ts) VALUES(?,?)', g.sig, Date.now())).meta.last_row_id };
    const has = new Set((await all(c.db, 'SELECT DISTINCT day FROM time_att WHERE day BETWEEN ? AND ?', days.reduce((a, b) => a < b ? a : b), days.reduce((a, b) => a > b ? a : b))).map(x => x.day)), ok = days.filter(d => has.has(d)).sort();
    if (!ok.length) throw new Err('วันที่เลือกไม่มีการลงเวลา');
    const r = await c.db.batch(ok.map(d => c.db.prepare('INSERT INTO time_signs(day,sig_id,name,ts) VALUES(?1,?2,?3,?4) ON CONFLICT(day) DO UPDATE SET sig_id=?2, name=?3, ts=?4 WHERE day IN (SELECT day FROM time_after)').bind(d, g.id, c.S.director, Date.now()))), n = r.reduce((s, x) => s + x.meta.changes, 0);
    await c.db.batch(ok.map(d => c.db.prepare('DELETE FROM time_after WHERE day=?').bind(d)));
    await audit(c, 'ผอ. ลงนามเล่ม', `${n} วัน • ${ok.join(', ')}`);
    return { signed: n };
  }),
  'POST unsign': director(async c => { if (!isDay(c.body.day)) throw new Err('วันที่ไม่ถูกต้อง'); await unsign(c, [c.body.day], 'ผอ. ยกเลิกเอง'); }),
  'GET dirsig': director(async c => { const g = await dirSig(c); return { sig: g ? g.sig : '', own: !!g && g.own }; }),
  'POST dirsig': director(async c => {
    const s = c.body.sig;
    if (s !== '' && (typeof s !== 'string' || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s) || s.length > 200000)) throw new Err('ลายเซ็นไม่ถูกต้อง');
    await run(c.db, 'INSERT INTO time_dirsig(sig,ts) VALUES(?,?)', s, Date.now());   // เก็บแบบเพิ่มใหม่ วันที่ลงนามไปแล้วใช้ลายเซ็นเดิม
    await audit(c, s ? 'ผอ. บันทึกลายเซ็น' : 'ผอ. ลบลายเซ็น', c.S.director);
  }),
  'POST mypin': director(async c => {
    await guard(c, 'l'); const p = await kv(c.db, 'pin_director'), pin = String(c.body.pin || '');
    if (await pinHash(String(c.body.old || '').slice(0, 64), p.salt) !== p.hash) { await miss(c, 'l'); throw new Err('รหัสเดิมไม่ถูกต้อง'); }
    if (pin.length < 6 || pin.length > 64) throw new Err('รหัสใหม่ต้องมีอย่างน้อย 6 ตัว');
    const salt = rand(16); await kvSet(c.db, 'pin_director', { salt, hash: await pinHash(pin, salt) });
    await run(c.db, "DELETE FROM time_sessions WHERE role='director' AND token_hash<>?", await sha(cookie(c.req, 'bt_admin'))); await audit(c, 'เปลี่ยนรหัส', 'ผอ. เปลี่ยนเอง');
  }),

  /* ===== ครูและเครื่อง ===== */
  'GET teachers': admin(async c => {
    await syncTeachers(c);
    const [ts, devices, lv, used] = await Promise.all([all(c.db, 'SELECT id,name,pos,active,code_exp,leave_id,sig FROM time_teachers ORDER BY active DESC,ord,id'), all(c.db, 'SELECT id,teacher_id,label,created,last FROM time_devices ORDER BY id'), leaveList(c), all(c.db, 'SELECT teacher_id id FROM time_att UNION SELECT teacher_id FROM time_requests')]);
    await fillSigs(c, ts.filter(t => t.active));
    const ph = new Map((lv || []).map(x => [String(x.id), x.t])), u = new Set(used.map(x => x.id));
    return { linked: !!lv && !!lv.length, devices, teachers: ts.map(({ sig, ...t }) => ({ ...t, sig: !!sig, phone: t.leave_id ? ph.get(t.leave_id) || '' : '', inLeave: !!t.leave_id && ph.has(t.leave_id), used: u.has(t.id) })) };
  }),
  'POST teachers': admin(async c => {
    await syncTeachers(c);
    const list = (Array.isArray(c.body.list) ? c.body.list : []).slice(0, 100).map(t => ({ name: norm(t.name), pos: text(t.pos, 80), phone: text(t.phone, 20) })).filter(t => t.name);
    if (!list.length) throw new Err('กรุณากรอกชื่อครู');
    const have = new Set((await all(c.db, 'SELECT name FROM time_teachers')).map(t => norm(t.name)));
    let m = (await one(c.db, 'SELECT COALESCE(MAX(ord),0) m FROM time_teachers')).m; const skip = [], done = [];
    for (const t of list) {
      if (have.has(t.name)) { skip.push(t.name); continue; } have.add(t.name);
      const id = 't' + rand(6), ok = await leaveAdd(c, { id, n: t.name, p: t.pos, t: t.phone }).catch(() => false);
      await run(c.db, 'INSERT INTO time_teachers(name,pos,ord,leave_id) VALUES(?,?,?,?)', t.name, t.pos, ++m, ok ? id : ''); done.push(t.name);
    }
    if (done.length) await audit(c, 'เพิ่มครู', done.join(', '));
    return { added: done.length, skip };
  }),
  'POST codes': admin(async c => {
    const ids = [...new Set((Array.isArray(c.body.ids) ? c.body.ids : []).map(Number))].filter(Number.isInteger).slice(0, 100);
    const ts = (await all(c.db, 'SELECT id,name,pos FROM time_teachers WHERE active=1 ORDER BY ord,id')).filter(t => ids.includes(t.id));
    if (!ts.length) throw new Err('กรุณาเลือกครูอย่างน้อย 1 คน');
    return { list: await issueCodes(c, ts) };
  }),
  'POST teacher': admin(async c => {
    const b = c.body, t = await one(c.db, 'SELECT * FROM time_teachers WHERE id=?', +b.id || 0); if (!t) throw new Err('ไม่พบครู');
    if (b.act === 'save') {
      const n = norm(b.name), p = text(b.pos, 80), ph = text(b.phone, 20); if (!n) throw new Err('กรุณากรอกชื่อ');
      if (await one(c.db, 'SELECT id FROM time_teachers WHERE name=? AND id<>?', n, t.id)) throw new Err('มีครูชื่อนี้อยู่แล้ว');
      if (t.leave_id) await leaveEdit(c, t.leave_id, n, p, ph);
      await run(c.db, 'UPDATE time_teachers SET name=?,pos=? WHERE id=?', n, p, t.id);
      if (n !== norm(t.name)) { await kvSet(c.db, 'aka', { ...(await kv(c.db, 'aka') || {}), [norm(t.name)]: t.id }); await audit(c, 'เปลี่ยนชื่อครู', `${t.name} → ${n}`); }
    } else if (b.act === 'off') {
      // เก็บข้อมูลจากระบบลาไว้ก่อนเอาออก เปิดใช้ใหม่แล้วได้ลายเซ็นและเบอร์คืน
      const g = t.leave_id && await one(c.db, `SELECT j.value v ${HAS_LIST} AND json_extract(j.value,'$.id')=?`, t.leave_id);
      if (!t.sig) { const x = { ...t }; await fillSigs(c, [x]); if (x.sig) await run(c.db, 'UPDATE time_teachers SET sig=? WHERE id=?', x.sig, t.id); }   // เล่มเก่าจะได้ยังมีลายเซ็น
      if (g) { await run(c.db, 'INSERT OR REPLACE INTO time_settings(k,v) VALUES(?,?)', 'gone_' + t.id, g.v); await leaveCut(c, t.leave_id); }
      await c.db.batch([c.db.prepare('UPDATE time_teachers SET active=0,code_hash=NULL,code_exp=NULL WHERE id=?').bind(t.id), c.db.prepare('DELETE FROM time_devices WHERE teacher_id=?').bind(t.id)]);
      await audit(c, 'ปิดใช้ครู', t.name);
    } else if (b.act === 'on') {
      const g = await kv(c.db, 'gone_' + t.id);
      if (g && g.id) await leaveAdd(c, g);
      await run(c.db, 'UPDATE time_teachers SET active=1 WHERE id=?', t.id); await run(c.db, 'DELETE FROM time_settings WHERE k=?', 'gone_' + t.id);
      await audit(c, 'เปิดใช้ครู', t.name);
    } else if (b.act === 'del') {
      if (t.active) throw new Err('ต้องปิดใช้ก่อน');
      if (await one(c.db, 'SELECT 1 x FROM time_att WHERE teacher_id=?1 UNION SELECT 1 FROM time_requests WHERE teacher_id=?1', t.id)) throw new Err('ครูคนนี้มีเวลาอยู่ในเล่มแล้ว ลบไม่ได้');
      await c.db.batch([c.db.prepare('DELETE FROM time_teachers WHERE id=?').bind(t.id), c.db.prepare('DELETE FROM time_use WHERE teacher_id=?').bind(t.id), c.db.prepare('DELETE FROM time_settings WHERE k=?').bind('gone_' + t.id)]);
      await audit(c, 'ลบครู', t.name);
    } else if (b.act === 'up' || b.act === 'down') {
      const ids = (await all(c.db, 'SELECT id FROM time_teachers WHERE active=1 ORDER BY ord,id')).map(x => x.id), i = ids.indexOf(t.id), j = b.act === 'up' ? i - 1 : i + 1;
      if (i >= 0 && ids[j]) { [ids[i], ids[j]] = [ids[j], ids[i]]; await c.db.batch(ids.map((id, k) => c.db.prepare('UPDATE time_teachers SET ord=? WHERE id=?').bind(k + 1, id))); }
    } else if (b.act === 'code') {
      return (await issueCodes(c, [t]))[0];
    } else if (b.act === 'unbind') { await run(c.db, 'DELETE FROM time_devices WHERE id=? AND teacher_id=?', +b.dev || 0, t.id); await audit(c, 'ยกเลิกเครื่อง', t.name); }
    else throw new Err('คำสั่งไม่ถูกต้อง');
  }),
  /* ===== ตั้งค่า ===== */
  'POST settings': admin(async c => {
    const b = c.body, s = { ...c.S };
    for (const k of ['school', 'area', 'director', 'checker']) if (k in b) s[k] = text(b[k], 120);
    if ('startDay' in b) { if (!isDay(b.startDay)) throw new Err('วันเริ่มใช้ไม่ถูกต้อง'); s.startDay = b.startDay; }
    for (const k of ['lateAfter', 'outFrom']) if (k in b) { if (!isTime(b[k])) throw new Err('เวลาไม่ถูกต้อง'); s[k] = b[k]; }
    if (s.lateAfter >= s.outFrom) throw new Err('เวลาลงกลับต้องหลังเวลาสาย');
    for (const [k, lo, hi] of [['near', 30, 5000], ['max', 50, 100000]]) if (k in b) { const n = Math.round(+b[k]); if (!(n >= lo && n <= hi)) throw new Err('ระยะไม่ถูกต้อง'); s[k] = n; }
    if (s.max < s.near) throw new Err('ระยะไกลสุดต้องไม่น้อยกว่าระยะในโรงเรียน');
    if ('lat' in b) { const la = b.lat, ln = b.lng; if (!Number.isFinite(la) || !Number.isFinite(ln) || Math.abs(la) > 90 || Math.abs(ln) > 180) throw new Err('ตำแหน่งไม่ถูกต้อง'); s.lat = la; s.lng = ln; }
    if ('gpsMode' in b && b.gpsMode !== s.gpsMode) { s.gpsMode = b.gpsMode === 'first' ? 'first' : 'always'; await audit(c, 'เปลี่ยนการเช็คตำแหน่ง', s.gpsMode === 'first' ? 'เช็คแค่ครั้งแรก' : 'เช็คทุกครั้ง'); }
    if ('teacherBook' in b) s.teacherBook = ['all', 'own', 'off'].includes(b.teacherBook) ? b.teacherBook : 'off';
    if ('sigMode' in b) s.sigMode = b.sigMode === 'auto' ? 'auto' : 'blank';
    await kvSet(c.db, 'main', s); await audit(c, 'แก้ตั้งค่า', Object.keys(b).join(', '));
  }),
  // ค้นหาประวัติ: q = ข้อความ, day = วันที่, before = รายการก่อนหน้า (ครั้งละ 50)
  'GET audit': admin(async c => {
    const f = logFilter(c, 'ts', ["action||' '||detail"]);
    return { list: await all(c.db, `SELECT id,ts,who,action,detail FROM time_audit a ${f.w} ORDER BY id DESC LIMIT 50`, ...f.p) };
  }),
  'GET use': admin(async c => {
    const f = logFilter(c, 'ts', ["COALESCE(t.name,'')", "COALESCE(a.detail,'')", "COALESCE(a.agent,'')"]); if (c.q.get('bad') === '1') { f.w += (f.w ? ' AND' : 'WHERE') + ' a.ok=0'; }
    const s0 = Date.parse(now().day + 'T00:00:00+07:00');
    const [list, bad] = await Promise.all([all(c.db, `SELECT a.id,a.ts,a.kind,a.ok,a.detail,a.agent,a.ip,t.name FROM time_use a LEFT JOIN time_teachers t ON t.id=a.teacher_id ${f.w} ORDER BY a.id DESC LIMIT 50`, ...f.p),
      // ครูที่วันนี้กดไม่สำเร็จ และหลังจากนั้นยังลงเวลาไม่ได้
      all(c.db, "SELECT t.name, MAX(a.ts) ts FROM time_use a JOIN time_teachers t ON t.id=a.teacher_id WHERE a.ts>=?1 AND a.ok=0 AND a.kind IN ('in','out','gps') AND NOT EXISTS(SELECT 1 FROM time_use b WHERE b.teacher_id=a.teacher_id AND b.ok=1 AND b.kind IN ('in','out') AND b.id>a.id) GROUP BY t.id ORDER BY ts DESC", s0)]);
    return { list, stuck: bad.map(x => x.name), days: USE_DAYS };
  })
};
function logFilter(c, ts, cols) {
  const q = (c.q.get('q') || '').trim().slice(0, 60), d = c.q.get('day'), b = +c.q.get('before') || 0, w = [], p = [];
  if (q) { w.push('(' + cols.map(x => `instr(lower(${x}),lower(?))>0`).join(' OR ') + ')'); cols.forEach(() => p.push(q)); }
  if (d) { if (!isDay(d)) throw new Err('วันที่ไม่ถูกต้อง'); const s = Date.parse(d + 'T00:00:00+07:00'); w.push(`a.${ts}>=? AND a.${ts}<?`); p.push(s, s + 864e5); }
  if (b) { w.push('a.id<?'); p.push(b); }
  return { w: w.length ? 'WHERE ' + w.join(' AND ') : '', p };
}
// รหัสผูกเครื่อง 6 หลัก ใช้ได้ครั้งเดียว อายุ 7 วัน เก็บเป็นแฮช • ออกใหม่แล้วรหัสเดิมของคนนั้นใช้ไม่ได้
async function issueCodes(c, ts) {
  const used = new Set((await all(c.db, 'SELECT code_hash h FROM time_teachers WHERE code_hash IS NOT NULL')).map(x => x.h)), exp = Date.now() + 7 * 864e5, out = [], q = [];
  for (const t of ts) {
    let code, h; do { code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0'); h = await sha('code' + code); } while (used.has(h));
    used.add(h); out.push({ id: t.id, name: t.name, code }); q.push(c.db.prepare('UPDATE time_teachers SET code_hash=?,code_exp=? WHERE id=? AND active=1').bind(h, exp, t.id));
  }
  await c.db.batch(q); await audit(c, 'ออกรหัสผูกเครื่อง', ts.map(t => t.name).join(', '));
  return out;
}
// ผอ. ลงนามรับรองเล่มรายวัน • เวลาในวันนั้นถูกแก้ทีหลัง = ลายเซ็นถูกยกเลิก ต้องตรวจและลงนามใหม่
const thDay = ts => new Date(ts + 7 * 3600e3).toISOString().slice(0, 10);
async function unsign(c, days, why) {
  const hit = (await all(c.db, `SELECT day FROM time_signs WHERE day IN (${days.map(() => '?').join(',')})`, ...days)).map(x => x.day);
  if (hit.length) { await c.db.batch(hit.map(d => c.db.prepare('DELETE FROM time_signs WHERE day=?').bind(d)).concat(hit.map(d => c.db.prepare('DELETE FROM time_after WHERE day=?').bind(d)))); await audit(c, 'ยกเลิกลายเซ็น ผอ.', `${hit.join(', ')} • ${why}`); }
  return hit.length;
}
async function dirSig(c) {
  const own = await one(c.db, 'SELECT id,sig FROM time_dirsig ORDER BY id DESC LIMIT 1'); if (own && own.sig) return { ...own, own: true };
  if (own) return null;   // เคยลบไว้
  try { const r = await one(c.db, "SELECT CASE json_type(v,'$.sigs.director') WHEN 'object' THEN json_extract(v,'$.sigs.director.img') WHEN 'text' THEN json_extract(v,'$.sigs.director') END sig FROM settings WHERE k='main'"); if (r && okSig(r.sig)) return { sig: r.sig, own: false }; } catch (e) { console.error(e); }
  return null;
}
// ผอ. พิจารณา 1 เรื่อง
async function decideOne(c, id, ok) {
    const r = await one(c.db, "SELECT r.*,t.name FROM time_requests r JOIN time_teachers t ON t.id=r.teacher_id WHERE r.id=? AND r.status='wait'", +id || 0);
    if (!r) throw new Err('เรื่องนี้ถูกพิจารณาไปแล้ว');
    const q = [c.db.prepare("UPDATE time_requests SET status=?,decided=? WHERE id=? AND status='wait'").bind(ok ? 'ok' : 'no', Date.now(), r.id)];
    if (ok && r.type === 'trip') for (let d = Date.parse(r.day); d <= Date.parse(r.day2); d += 864e5) {
      const day = new Date(d).toISOString().slice(0, 10); if (r.day !== r.day2 && !weekday(day)) continue;
      q.push(c.db.prepare('INSERT INTO time_att(teacher_id,day,trip) VALUES(?,?,?) ON CONFLICT(teacher_id,day) DO UPDATE SET trip=excluded.trip').bind(r.teacher_id, day, r.reason));
    }
    if (ok && r.type === 'forgot') q.push(c.db.prepare(`INSERT INTO time_att(teacher_id,day,in_t,out_t,late,note) VALUES(?1,?2,?3,?4,?5,'ลืมลงเวลา') ON CONFLICT(teacher_id,day) DO UPDATE SET
      in_t=COALESCE(?3,in_t), out_t=COALESCE(?4,out_t), in_zone=CASE WHEN ?3 IS NULL THEN in_zone END, out_zone=CASE WHEN ?4 IS NULL THEN out_zone END, late=CASE WHEN ?3 IS NULL THEN late ELSE ?5 END, note='ลืมลงเวลา'`).bind(r.teacher_id, r.day, r.in_t, r.out_t, r.in_t ? lateMin(c.S, r.day, r.in_t) : 0));
    await c.db.batch(q);
    await audit(c, ok ? 'รับรอง' : 'ไม่รับรอง', `${r.name} • ${r.type === 'trip' ? 'ไปราชการ' : 'ลืมลงเวลา'} • ${r.day}`);
    return { ok: true };
}
async function login(c, role) {
  const t = rand();
  await run(c.db, 'DELETE FROM time_sessions WHERE exp<?', Date.now());
  await run(c.db, 'DELETE FROM time_tries WHERE k=?', 'l' + c.ip);
  await run(c.db, 'INSERT INTO time_sessions(token_hash,role,exp) VALUES(?,?,?)', await sha(t), role, Date.now() + 12 * 3600e3);
  await use(c, 'login', true, role === 'director' ? 'ผอ.' : 'แอดมิน');
  return json({ ok: true, role }, 200, { 'set-cookie': setCookie(c.url, 'bt_admin', t, 12 * 3600) });
}
