/* MY LIFE — ядро: время (Asia/Almaty), база данных (IndexedDB + синхронизация Supabase), модель. */
(function () {
'use strict';
const TZ = 'Asia/Almaty';

/* ---------------- Vaqt ---------------- */
const MONTHS = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MONTHS_C = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const MON_S = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const WD = ['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];
const WD_S = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const pl = (n, f) => { const a = Math.abs(n) % 100, b = a % 10; return f[a > 10 && a < 20 ? 2 : b === 1 ? 0 : b >= 2 && b <= 4 ? 1 : 2]; };
const pn = (n, f) => n + ' ' + pl(n, f);
const FMT = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
function parts(ts) { const p = {}; for (const x of FMT.formatToParts(ts)) p[x.type] = x.value; if (p.hour === '24') p.hour = '00'; return p; }
function now(ts = Date.now()) { const p = parts(ts); return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, min: +p.hour * 60 + +p.minute, sec: +p.second, ts }; }
const today = () => now().date;
const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const ds = dt => dt.toISOString().slice(0, 10);
const addDays = (s, n) => ds(new Date(D(s).getTime() + n * 864e5));
const dow = s => (D(s).getUTCDay() + 6) % 7;            // 0 = Dushanba
const weekStart = s => addDays(s, -dow(s));
const diffDays = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const addMonths = (s, n) => { const d = D(s); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); return ds(d); };
const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
function tzOff(ts) { const p = parts(ts); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ts / 1000) * 1000; }
function localToTs(date, time = '00:00') { const [y, m, d] = date.split('-').map(Number); const [h, mi] = time.split(':').map(Number); const g = Date.UTC(y, m - 1, d, h, mi); let t = g - tzOff(g); t = g - tzOff(t); return t; }
const hm = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const mh = m => { m = Math.max(0, Math.min(24 * 60 - 1, Math.round(m))); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
function durTxt(min) { min = Math.round(min); if (min < 60) return min + ' мин'; const h = Math.floor(min / 60), m = min % 60; return m ? `${h} ч ${m} мин` : `${h} ч`; }
function dateLong(s) { const d = D(s); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; }
function dateFull(s) { const d = D(s); return `${WD[dow(s)]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; }
function dateShort(s) { const d = D(s); return `${d.getUTCDate()} ${MON_S[d.getUTCMonth()]}`; }
function relDay(s, base = today()) {
  const n = diffDays(base, s);
  if (n === 0) return 'Сегодня'; if (n === 1) return 'Завтра'; if (n === -1) return 'Вчера';
  if (n > 1 && n < 7) return WD[dow(s)];
  return dateShort(s) + (D(s).getUTCFullYear() !== D(base).getUTCFullYear() ? ' ' + D(s).getUTCFullYear() : '');
}
function relMin(min) { if (min <= 0) return 'сейчас'; if (min < 60) return `через ${pn(min, ['минуту','минуты','минут'])}`; const h = Math.floor(min / 60), m = min % 60; if (h < 24) return m ? `через ${h} ч ${m} мин` : `через ${pn(h, ['час','часа','часов'])}`; return `через ${pn(Math.round(h / 24), ['день','дня','дней'])}`; }

/* ---------------- Yordamchilar ---------------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/-/g, '').slice(0, 20);
const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${(window.ICONS && ICONS[n]) || ''}</svg>`;
const clone = o => JSON.parse(JSON.stringify(o));

const CATS = {
  work:     { name: 'Работа',   color: '#2563EB', icon: 'briefcase' },
  sport:    { name: 'Спорт',    color: '#059669', icon: 'dumbbell' },
  meet:     { name: 'Встреча',  color: '#7C3AED', icon: 'users' },
  shop:     { name: 'Покупки',  color: '#D97706', icon: 'shopping-bag' },
  family:   { name: 'Семья',    color: '#DB2777', icon: 'heart' },
  personal: { name: 'Личное',   color: '#0891B2', icon: 'user-round' },
  study:    { name: 'Учёба',    color: '#4F46E5', icon: 'book-open' },
  health:   { name: 'Здоровье', color: '#DC2626', icon: 'heart-pulse' },
  other:    { name: 'Другое',   color: '#64748B', icon: 'tag' }
};
const cat = k => CATS[k] || CATS.other;
const PRIO = { low: 'Низкая', mid: 'Средняя', high: 'Высокая' };
const PRIO_W = { high: 0, mid: 1, low: 2 };
const REMIND = [[null, 'Без напоминания'], [0, 'В момент начала'], [5, 'За 5 минут'], [10, 'За 10 минут'], [30, 'За 30 минут'], [60, 'За 1 час'], [120, 'За 2 часа'], [1440, 'За 1 день']];
const REPEAT = { none: 'Не повторять', daily: 'Каждый день', weekdays: 'По будням (Пн–Пт)', weekly: 'Каждую неделю', monthly: 'Каждый месяц', yearly: 'Каждый год' };
const PLACE_TYPES = {
  work: { name: 'Работа', cat: 'work', icon: 'briefcase' },
  gym: { name: 'Спортзал', cat: 'sport', icon: 'dumbbell' },
  meet: { name: 'Встреча', cat: 'meet', icon: 'users' },
  shop: { name: 'Магазин', cat: 'shop', icon: 'shopping-bag' },
  family: { name: 'Время с семьёй', cat: 'family', icon: 'heart' },
  personal: { name: 'Личные дела', cat: 'personal', icon: 'user-round' },
  home: { name: 'Дом', cat: 'personal', icon: 'house' },
  other: { name: 'Другое', cat: 'other', icon: 'map-pin' }
};
const ptype = k => PLACE_TYPES[k] || PLACE_TYPES.other;
const mapLink = (addr, url) => url || (addr ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(addr) : '');
const gisLink = addr => addr ? 'https://2gis.kz/almaty/search/' + encodeURIComponent(addr) : '';

/* ---------------- IndexedDB ---------------- */
function idb(name) {
  return new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('no idb'));
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) db.createObjectStore('items', { keyPath: 'id' }); if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked'));
  });
}
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
class Local {
  async open(scope) {
    this.scope = scope;
    try { this.db = await idb('mylife-' + scope); this.mode = 'idb'; }
    catch (e) { this.mode = 'ls'; this.key = 'mylife-ls-' + scope; }
  }
  async all() {
    if (this.mode === 'idb') return req(this.db.transaction('items').objectStore('items').getAll());
    try { return Object.values(JSON.parse(localStorage.getItem(this.key) || '{}')); } catch (e) { return []; }
  }
  async put(recs) {
    if (!recs.length) return;
    if (this.mode === 'idb') {
      return new Promise((res, rej) => { const tx = this.db.transaction('items', 'readwrite'); const st = tx.objectStore('items'); recs.forEach(r => st.put(r)); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); });
    }
    const o = JSON.parse(localStorage.getItem(this.key) || '{}'); recs.forEach(r => o[r.id] = r); localStorage.setItem(this.key, JSON.stringify(o));
  }
  async clear() {
    if (this.mode === 'idb') { const tx = this.db.transaction(['items', 'kv'], 'readwrite'); tx.objectStore('items').clear(); tx.objectStore('kv').clear(); return new Promise(r => tx.oncomplete = r); }
    localStorage.removeItem(this.key); localStorage.removeItem(this.key + ':kv');
  }
  async get(k) {
    if (this.mode === 'idb') return req(this.db.transaction('kv').objectStore('kv').get(k));
    try { return JSON.parse(localStorage.getItem(this.key + ':kv') || '{}')[k]; } catch (e) { return undefined; }
  }
  async set(k, v) {
    if (this.mode === 'idb') { const tx = this.db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); return new Promise(r => tx.oncomplete = r); }
    const o = JSON.parse(localStorage.getItem(this.key + ':kv') || '{}'); o[k] = v; localStorage.setItem(this.key + ':kv', JSON.stringify(o));
  }
  close() { try { this.db && this.db.close(); } catch (e) {} }
}

/* ---------------- Store (holat) ---------------- */
const listeners = new Set();
const Store = {
  local: null, recs: new Map(), plans: new Map(), tasks: new Map(), places: new Map(), meta: new Map(),
  onChange(fn) { listeners.add(fn); },
  emit(src) { listeners.forEach(f => { try { f(src); } catch (e) { console.error(e); } }); },
  async open(scope) {
    if (this.local) this.local.close();
    this.local = new Local(); await this.local.open(scope);
    this.recs.clear(); this.plans.clear(); this.tasks.clear(); this.places.clear(); this.meta.clear();
    for (const r of await this.local.all()) this._apply(r);
  },
  _bucket(kind) { return kind === 'plan' ? this.plans : kind === 'task' ? this.tasks : kind === 'place' ? this.places : this.meta; },
  _apply(r) {
    this.recs.set(r.id, r);
    const b = this._bucket(r.kind);
    if (r.deleted) b.delete(r.id); else b.set(r.id, Object.assign({}, r.data, { id: r.id }));
  },
  async save(kind, obj, opts = {}) {
    if (!obj.id) obj.id = uid();
    const t = Math.max(Date.now(), ((this.recs.get(obj.id) || {}).updated || 0) + 1);
    const data = Object.assign({}, obj); delete data.id;
    const r = { id: obj.id, kind, data, updated: t, deleted: false, dirty: 1 };
    this._apply(r); await this.local.put([r]);
    if (!opts.silent) this.emit('local');
    Sync.kick();
    return this._bucket(kind).get(obj.id);
  },
  async saveMany(list) {
    const recs = list.map(([kind, obj]) => { if (!obj.id) obj.id = uid(); const data = Object.assign({}, obj); delete data.id; return { id: obj.id, kind, data, updated: Date.now(), deleted: false, dirty: 1 }; });
    recs.forEach(r => this._apply(r)); await this.local.put(recs); this.emit('local'); Sync.kick();
  },
  async remove(kind, id, opts = {}) {
    const old = this.recs.get(id); if (!old) return;
    const r = { id, kind, data: old.data, updated: Math.max(Date.now(), old.updated + 1), deleted: true, dirty: 1 };
    this._apply(r); await this.local.put([r]);
    if (!opts.silent) this.emit('local');
    Sync.kick();
  },
  async restore(id) { const r = this.recs.get(id); if (!r) return; await this.save(r.kind, Object.assign({ id }, r.data)); },
  async merge(remote) {          // bulutdan kelgan yozuvlar (LWW)
    const out = [];
    for (const x of remote) {
      const cur = this.recs.get(x.id);
      if (cur && cur.updated > x.updated) continue;
      if (cur && cur.updated === x.updated && cur.deleted === x.deleted) { if (cur.dirty) { cur.dirty = 0; out.push(cur); } continue; }
      const r = { id: x.id, kind: x.kind, data: x.data || {}, updated: +x.updated, deleted: !!x.deleted, dirty: 0 };
      this._apply(r); out.push(r);
    }
    if (out.length) { await this.local.put(out); this.emit('remote'); }
    return out.length;
  },
  dirty() { return [...this.recs.values()].filter(r => r.dirty); },
  async markClean(list) { const out = []; for (const x of list) { const r = this.recs.get(x.id); if (r && r.updated === x.updated) { r.dirty = 0; out.push(r); } } await this.local.put(out); },
  exportAll() { return [...this.recs.values()].map(r => ({ id: r.id, kind: r.kind, data: r.data, updated: r.updated, deleted: r.deleted })); },
  async importAll(items, mode) {
    if (mode === 'replace') { for (const r of this.recs.values()) if (!r.deleted) await this.remove(r.kind, r.id, { silent: true }); }
    const recs = [];
    for (const x of items) {
      if (!x || !x.id || !['plan', 'task', 'place', 'meta'].includes(x.kind)) continue;
      if (x.deleted) continue;
      const cur = this.recs.get(x.id);
      if (mode !== 'replace' && cur && !cur.deleted && cur.updated >= x.updated) continue;
      recs.push({ id: x.id, kind: x.kind, data: x.data || {}, updated: Math.max(Date.now(), (cur ? cur.updated : 0) + 1), deleted: false, dirty: 1 });
    }
    recs.forEach(r => this._apply(r)); await this.local.put(recs); this.emit('local'); Sync.kick();
    return recs.length;
  },
  async wipe() { await this.local.clear(); this.recs.clear(); this.plans.clear(); this.tasks.clear(); this.places.clear(); this.meta.clear(); this.emit('local'); }
};

/* ---------------- Bulut: Supabase ---------------- */
const CFG = window.MYLIFE_CONFIG || {};
const Cloud = {
  enabled: !!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase),
  sb: null, user: null,
  init() {
    if (!this.enabled) return;
    this.sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'mylife-auth' } });
  },
  async session() { if (!this.sb) return null; const { data } = await this.sb.auth.getSession(); this.user = data.session ? data.session.user : null; return this.user; },
  async signIn(email, password) { const { data, error } = await this.sb.auth.signInWithPassword({ email, password }); if (error) throw error; this.user = data.user; return data.user; },
  async signUp(email, password, name) { const { data, error } = await this.sb.auth.signUp({ email, password, options: { data: { name } } }); if (error) throw error; if (data.session) this.user = data.user; return data; },
  async reset(email) { const { error } = await this.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); if (error) throw error; },
  async signOut() { if (this.sb) await this.sb.auth.signOut(); this.user = null; }
};

const Sync = {
  state: 'off', last: null, timer: null, busy: false, again: false, err: null,
  setState(s, err) { this.state = s; this.err = err || null; Store.emit('sync'); },
  kick(delay = 800) { if (!Cloud.user) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.run(), delay); },
  async run() {
    if (!Cloud.user || !Cloud.sb) return;
    if (this.busy) { this.again = true; return; }
    if (!navigator.onLine) { this.setState('offline'); return; }
    this.busy = true; this.setState('sync');
    try {
      // push
      const dirty = Store.dirty();
      for (let i = 0; i < dirty.length; i += 200) {
        const chunk = dirty.slice(i, i + 200);
        const rows = chunk.map(r => ({ user_id: Cloud.user.id, id: r.id, kind: r.kind, data: r.data, updated: r.updated, deleted: r.deleted }));
        const { error } = await Cloud.sb.from('items').upsert(rows, { onConflict: 'user_id,id' });
        if (error) throw error;
        await Store.markClean(chunk);
      }
      // pull
      let since = (await Store.local.get('pulledAt')) || '1970-01-01T00:00:00Z';
      for (let guard = 0; guard < 50; guard++) {
        const { data, error } = await Cloud.sb.from('items').select('id,kind,data,updated,deleted,synced_at').gt('synced_at', since).order('synced_at', { ascending: true }).limit(1000);
        if (error) throw error;
        if (!data || !data.length) break;
        await Store.merge(data);
        since = data[data.length - 1].synced_at; await Store.local.set('pulledAt', since);
        if (data.length < 1000) break;
      }
      this.last = Date.now(); this.setState('ok');
    } catch (e) {
      console.warn('sync', e); this.setState('error', e.message || String(e));
    } finally {
      this.busy = false;
      if (this.again) { this.again = false; this.kick(300); }
    }
  }
};

/* ---------------- Model: rejalar ---------------- */
function occursOn(p, date) {
  if (!p.date) return false;
  const r = p.repeat || 'none';
  if (r === 'none') return p.date === date;
  if (date < p.date) return false;
  if (p.until && date > p.until) return false;
  if (p.skip && p.skip.includes(date)) return false;
  if (r === 'daily') return true;
  if (r === 'weekdays') return dow(date) < 5;
  if (r === 'weekly') return dow(date) === dow(p.date);
  if (r === 'monthly') {
    const a = D(p.date).getUTCDate(), d = D(date), dd = d.getUTCDate();
    const last = daysInMonth(d.getUTCFullYear(), d.getUTCMonth() + 1);
    return dd === Math.min(a, last);
  }
  if (r === 'yearly') {
    const a = D(p.date), d = D(date);
    if (a.getUTCMonth() !== d.getUTCMonth()) return false;
    const last = daysInMonth(d.getUTCFullYear(), d.getUTCMonth() + 1);
    return d.getUTCDate() === Math.min(a.getUTCDate(), last);
  }
  return false;
}
function occ(p, date) {
  const rep = p.repeat && p.repeat !== 'none';
  return { p, date, key: p.id + '@' + date, rep, done: rep ? !!(p.doneDates && p.doneDates.includes(date)) : !!p.done, s: hm(p.start), e: hm(p.end) };
}
function sortOcc(a, b) {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  const as = a.s == null ? -1 : a.s, bs = b.s == null ? -1 : b.s;
  if (as !== bs) return as - bs;
  if (!!a.p.pinned !== !!b.p.pinned) return a.p.pinned ? -1 : 1;
  return (PRIO_W[a.p.priority] ?? 1) - (PRIO_W[b.p.priority] ?? 1) || (a.p.title || '').localeCompare(b.p.title || '');
}
function plansOn(date) { const out = []; for (const p of Store.plans.values()) if (occursOn(p, date)) out.push(occ(p, date)); return out.sort(sortOcc); }
function plansRange(from, to) { const out = []; for (let d = from; d <= to; d = addDays(d, 1)) out.push(...plansOn(d)); return out; }
function getOcc(key) { const i = key.lastIndexOf('@'); const p = Store.plans.get(key.slice(0, i)); return p ? occ(p, key.slice(i + 1)) : null; }
function endMin(o) { return o.e != null && o.s != null && o.e > o.s ? o.e : (o.s != null ? o.s + 60 : null); }

async function setDone(o, val) {
  const p = clone(o.p);
  if (o.rep) { const s = new Set(p.doneDates || []); val ? s.add(o.date) : s.delete(o.date); p.doneDates = [...s].sort(); }
  else { p.done = val; p.doneAt = val ? Date.now() : null; }
  return Store.save('plan', p);
}
/* Bitta uchrashuvni boshqa sana/vaqtga ko‘chirish. Takrorlanuvchida — faqat shu kun ko‘chadi. */
async function moveOcc(o, date, start) {
  const p = clone(o.p);
  let ns = p.start, ne = p.end;
  if (start !== undefined && start !== null && p.start) {
    const len = (hm(p.end) != null && hm(p.end) > hm(p.start)) ? hm(p.end) - hm(p.start) : null;
    ns = start; ne = len != null ? mh(Math.min(hm(start) + len, 1439)) : p.end;
  }
  if (!o.rep) { p.date = date; p.start = ns; p.end = ne; return Store.save('plan', p); }
  p.skip = [...new Set([...(p.skip || []), o.date])].sort();
  const copy = clone(o.p); delete copy.id;
  Object.assign(copy, { date, start: ns, end: ne, repeat: 'none', until: '', skip: [], doneDates: [], done: o.done, parent: p.id });
  await Store.save('plan', p, { silent: true });
  return Store.save('plan', copy);
}
async function deleteOcc(o, scope) {
  if (!o.rep || scope === 'all') return Store.remove('plan', o.p.id);
  const p = clone(o.p);
  if (scope === 'future') { p.until = addDays(o.date, -1); if (p.until < p.date) return Store.remove('plan', p.id); }
  else p.skip = [...new Set([...(p.skip || []), o.date])].sort();
  return Store.save('plan', p);
}
/* Bo‘sh vaqtlar (daqiqalarda). */
function freeSlots(date, from = 8 * 60, to = 22 * 60, minLen = 30) {
  let start = from;
  if (date === today()) start = Math.max(from, Math.ceil(now().min / 15) * 15);
  const busy = plansOn(date).filter(o => o.s != null).map(o => [o.s, endMin(o)]).sort((a, b) => a[0] - b[0]);
  const out = []; let cur = start;
  for (const [s, e] of busy) { if (s - cur >= minLen && s > cur) out.push([cur, Math.min(s, to)]); cur = Math.max(cur, e); if (cur >= to) break; }
  if (to - cur >= minLen) out.push([cur, to]);
  return out.filter(([a, b]) => b - a >= minLen);
}
const freeTotal = date => freeSlots(date).reduce((s, [a, b]) => s + b - a, 0);

/* ---------------- Model: vazifalar ---------------- */
function taskBucket(t, base = today()) {
  if (t.done) return 'done';
  if (t.deadline) { if (t.deadline <= base) return 'today'; if (t.deadline <= addDays(weekStart(base), 6)) return 'week'; return 'later'; }
  return t.bucket || 'today';
}
const overdue = (t, base = today()) => !t.done && t.deadline && t.deadline < base;

window.ML = { TZ, pl, pn, MONTHS, MONTHS_C, MON_S, WD, WD_S, now, today, D, ds, addDays, dow, weekStart, diffDays, addMonths, daysInMonth, localToTs, hm, mh, durTxt, dateLong, dateFull, dateShort, relDay, relMin,
  esc, uid, ic, clone, CATS, cat, PRIO, PRIO_W, REMIND, REPEAT, PLACE_TYPES, ptype, mapLink, gisLink,
  Store, Cloud, Sync, occursOn, occ, sortOcc, plansOn, plansRange, getOcc, endMin, setDone, moveOcc, deleteOcc, freeSlots, freeTotal, taskBucket, overdue };
})();
