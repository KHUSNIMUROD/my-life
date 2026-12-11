/* MY LIFE — управление: маршруты, действия, формы, напоминания, экспорт, вход. */
(function () {
'use strict';
const { esc, ic, clone, cat, CATS, PRIO, REMIND, REPEAT, PLACE_TYPES, ptype, mapLink, gisLink, Store, Cloud, Sync, now, today, addDays, dow, weekStart, hm, mh, durTxt, dateFull, dateLong, relDay, WD, D,
  plansOn, getOcc, setDone, moveOcc, deleteOcc, endMin, taskBucket } = ML;
const V = window.VIEWS;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------------- Sozlamalar (prefs) ---------------- */
const PKEY = 'mylife:prefs';
const prefs = Object.assign({ theme: 'system', defRemind: 10, name: '', onboarded: false }, (() => { try { return JSON.parse(localStorage.getItem(PKEY) || '{}'); } catch (e) { return {}; } })());
const savePrefs = () => { try { localStorage.setItem(PKEY, JSON.stringify(prefs)); } catch (e) {} };
const APP = window.APP = { prefs, scope: 'local' };

/* ---------------- Mavzu ---------------- */
const mq = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const dark = prefs.theme === 'dark' || (prefs.theme === 'system' && mq.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const m = $('meta[name=theme-color]'); if (m) m.content = dark ? '#0B0D12' : '#F6F7F9';
}
mq.addEventListener ? mq.addEventListener('change', applyTheme) : mq.addListener(applyTheme);
applyTheme();

/* ---------------- Toast ---------------- */
function toast(msg, opt = {}) {
  const box = $('#toasts'); const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status');
  el.innerHTML = `${opt.icon ? ic(opt.icon, 'sm') : ''}<span>${esc(msg)}</span>${opt.action ? `<button type="button">${esc(opt.action)}</button>` : ''}`;
  if (opt.action) el.querySelector('button').onclick = () => { el.remove(); opt.fn && opt.fn(); };
  box.appendChild(el); while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => { el.style.transition = 'opacity .2s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 220); }, opt.ms || (opt.action ? 6000 : 2800));
}

/* ---------------- Sheet (modal) ---------------- */
let sheetEl = null, lastFocus = null;
function openSheet({ title, body, foot = '', wide = false, cls = '' }) {
  closeSheet(true);
  lastFocus = document.activeElement;
  const o = document.createElement('div'); o.className = 'ovl'; o.id = 'sheet';
  o.innerHTML = `<div class="sheet ${wide ? 'wide' : ''} ${cls}" role="dialog" aria-modal="true" aria-labelledby="sheetT"><span class="grab" aria-hidden="true"></span>
    <div class="sheet-h"><h2 id="sheetT">${title}</h2><button class="btn ghost ic" data-act="close" aria-label="Закрыть">${ic('x')}</button></div>
    <div class="sheet-b">${body}</div>${foot ? `<div class="sheet-f">${foot}</div>` : ''}</div>`;
  o.addEventListener('mousedown', e => { if (e.target === o) closeSheet(); });
  document.body.appendChild(o); sheetEl = o; document.body.style.overflow = 'hidden';
  setTimeout(() => { const f = o.querySelector('[autofocus]') || o.querySelector('.sheet-b input:not([type=hidden]),.sheet-b button,.sheet-b select'); if (f && matchMedia('(pointer:fine)').matches) f.focus(); else o.querySelector('.sheet').focus && o.querySelector('.sheet').setAttribute('tabindex', '-1'); }, 30);
  return o;
}
function closeSheet(instant) {
  if (!sheetEl) return; const o = sheetEl; sheetEl = null; document.body.style.overflow = '';
  if (instant) o.remove(); else { o.classList.add('closing'); setTimeout(() => o.remove(), 210); }
  if (lastFocus && lastFocus.focus && document.contains(lastFocus)) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
}
function confirmSheet(title, text, ok = 'Подтвердить', danger = false) {
  return new Promise(res => {
    const o = openSheet({ title: esc(title), body: `<p style="margin:0;color:var(--ink2)">${text}</p>`, foot: `<span class="sp"></span><button class="btn" data-x="0">Отмена</button><button class="btn ${danger ? 'danger' : 'pri'}" data-x="1" ${danger ? 'style="background:var(--bad);color:#fff;border-color:var(--bad)"' : ''}>${esc(ok)}</button>` });
    let done = false; const fin = v => { if (done) return; done = true; closeSheet(); res(v); };
    o.querySelectorAll('[data-x]').forEach(b => b.onclick = () => fin(b.dataset.x === '1'));
    o.querySelector('[data-act=close]').onclick = e => { e.stopPropagation(); fin(false); };
    o.addEventListener('mousedown', e => { if (e.target === o) fin(false); });
  });
}

/* ---------------- Marshrut ---------------- */
const S = { route: 'home', arg: null, day: { f: '', cat: '' }, week: { mode: '' }, search: {}, charts: [] };
const TITLES = { home: 'Главная', day: 'План дня', week: 'Неделя', tasks: 'Задачи', places: 'Места', stats: 'Статистика', search: 'Поиск', settings: 'Настройки', more: 'Ещё' };
function parseHash() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, '')); const [r, a] = h.split('/');
  const valid = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(D(d));
  if (r === 'day' || r === 'week') return { route: r, arg: valid(a) ? a : today() };
  if (TITLES[r]) return { route: r, arg: null };
  return { route: 'home', arg: null };
}
function go(h) { if (location.hash === h) render(); else location.hash = h; }

let renderQ = false;
function scheduleRender() { if (renderQ) return; renderQ = true; requestAnimationFrame(() => { renderQ = false; render(); }); }
function render() {
  if (APP.authScreen) return;
  const { route, arg } = parseHash();
  const changed = route !== S.route || arg !== S.arg;
  if (route === 'day' && changed && S.route === 'day' && arg !== S.arg) { /* kun almashsa filtr saqlanadi */ }
  S.route = route; S.arg = arg;
  // fokusni saqlash
  const ae = document.activeElement, view = $('#view');
  let keep = null;
  if (ae && view.contains(ae) && (ae.id || ae.name)) keep = { id: ae.id, name: ae.name, s: ae.selectionStart, e: ae.selectionEnd };
  S.charts.forEach(c => c.destroy()); S.charts = [];
  let html;
  try {
    switch (route) {
      case 'day': html = V.day(arg, S.day); break;
      case 'week': html = V.week(arg, S.week); break;
      case 'tasks': html = V.tasks(); break;
      case 'places': html = V.places(); break;
      case 'stats': html = V.stats(); break;
      case 'search': html = V.search(S.search); break;
      case 'settings': html = V.settings(); break;
      case 'more': html = V.more(); break;
      default: html = V.home();
    }
  } catch (e) { console.error(e); html = `<div class="card"><div class="empty"><b>Произошла ошибка</b><p>${esc(e.message)}</p></div></div>`; }
  view.innerHTML = html;
  if (changed) { view.style.animation = 'none'; void view.offsetWidth; view.style.animation = ''; window.scrollTo({ top: 0 }); }
  else view.style.animation = 'none';
  // nav
  const navKey = route === 'search' || route === 'places' || route === 'stats' || route === 'settings' ? route : route;
  $$('[data-r]').forEach(a => { const on = a.dataset.r === navKey || (a.dataset.r === 'more' && ['places', 'stats', 'settings', 'search', 'more'].includes(route)); a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  $('#ttl').textContent = TITLES[route];
  document.title = (route === 'home' ? '' : TITLES[route] + ' · ') + 'MY LIFE';
  const t = today();
  $$('a[data-r=day]').forEach(a => a.href = '#day/' + (route === 'day' ? arg : t));
  $$('a[data-r=week]').forEach(a => a.href = '#week/' + (route === 'week' ? arg : t));
  updateCounts(); updateSyncBadge();
  // keyin
  const ring = $('.ring .fg'); if (ring) requestAnimationFrame(() => requestAnimationFrame(() => ring.style.strokeDashoffset = ring.dataset.off));
  if (route === 'stats') drawCharts();
  if (keep) { const el = keep.id ? document.getElementById(keep.id) : $(`[name="${keep.name}"]`, view); if (el) { el.focus({ preventScroll: true }); try { if (keep.s != null) el.setSelectionRange(keep.s, keep.e); } catch (e) {} } }
}
function updateCounts() {
  const n = plansOn(today()).filter(o => !o.done).length, tk = [...Store.tasks.values()].filter(x => taskBucket(x) === 'today').length;
  $$('[data-cnt=day]').forEach(e => { e.textContent = n || ''; e.hidden = !n; });
  $$('[data-cnt=tasks]').forEach(e => { e.textContent = tk || ''; e.hidden = !tk; });
  const nm = prefs.name || (Cloud.user && Cloud.user.email) || '';
  $$('[data-ava]').forEach(e => e.textContent = (nm || 'M')[0].toUpperCase());
  $$('[data-uname]').forEach(e => e.textContent = prefs.name || 'Мой аккаунт');
  $$('[data-usub]').forEach(e => e.innerHTML = Cloud.user ? ic('cloud', 'sm') + esc(Cloud.user.email) : ic('smartphone', 'sm') + 'Локальный режим');
}
function updateSyncBadge() {
  const b = $('#syncb'); if (!b) return;
  if (!Cloud.user) { b.hidden = true; return; }
  b.hidden = false;
  const m = { ok: ['cloud', 'Синхронизировано'], sync: ['refresh-cw', 'Синхронизация…'], error: ['cloud-off', 'Ошибка синхронизации'], offline: ['cloud-off', 'Офлайн'], off: ['cloud', ''] }[Sync.state] || ['cloud', ''];
  b.innerHTML = ic(m[0]); b.title = m[1]; b.setAttribute('aria-label', m[1]); b.style.color = Sync.state === 'error' || Sync.state === 'offline' ? 'var(--warn)' : '';
}

/* ---------------- Grafiklar ---------------- */
function drawCharts() {
  if (!window.Chart) return;
  const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  Chart.defaults.font.family = 'Inter, system-ui, sans-serif'; Chart.defaults.font.size = 12; Chart.defaults.color = v('--mute'); Chart.defaults.borderColor = v('--line2');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const d = V.statsData(), base = { responsive: true, maintainAspectRatio: false, animation: reduce ? false : { duration: 600 }, plugins: { legend: { display: false }, tooltip: { backgroundColor: v('--ink'), titleColor: v('--bg'), bodyColor: v('--bg'), padding: 10, cornerRadius: 10, displayColors: true } } };
  const mk = (id, cfg) => { const el = document.getElementById(id); if (el) S.charts.push(new Chart(el, cfg)); };
  mk('chDaily', { type: 'bar', data: { labels: d.daily.labels, datasets: [{ label: 'Выполнено', data: d.daily.done, backgroundColor: v('--ok'), borderRadius: 6, stack: 's' }, { label: 'Не выполнено', data: d.daily.open, backgroundColor: v('--line'), borderRadius: 6, stack: 's' }] },
    options: Object.assign({}, base, { plugins: Object.assign({}, base.plugins, { legend: { display: true, position: 'bottom', labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true } } }), scales: { x: { stacked: true, grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true } }, y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } } } }) });
  mk('chWeekly', { type: 'line', data: { labels: d.weekly.labels, datasets: [{ label: 'Продуктивность, %', data: d.weekly.pct, borderColor: v('--pri'), backgroundColor: v('--pri-soft'), fill: true, tension: .35, pointRadius: 4, pointBackgroundColor: v('--pri') }] },
    options: Object.assign({}, base, { scales: { x: { grid: { display: false } }, y: { beginAtZero: true, max: 100, ticks: { callback: x => x + '%' } } } }) });
  mk('chMonthly', { type: 'bar', data: { labels: d.monthly.labels, datasets: [{ label: 'Выполнено', data: d.monthly.done, backgroundColor: v('--pri'), borderRadius: 8 }, { label: 'Всего', data: d.monthly.total, backgroundColor: v('--line'), borderRadius: 8 }] },
    options: Object.assign({}, base, { plugins: Object.assign({}, base.plugins, { legend: { display: true, position: 'bottom', labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true } } }), scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { precision: 0 } } } }) });
  const lg = $('#catLegend');
  if (d.cats.keys.length) {
    mk('chCats', { type: 'doughnut', data: { labels: d.cats.labels, datasets: [{ data: d.cats.hours, backgroundColor: d.cats.colors, borderColor: v('--card'), borderWidth: 3 }] }, options: Object.assign({}, base, { cutout: '62%', plugins: Object.assign({}, base.plugins, { tooltip: Object.assign({}, base.plugins.tooltip, { callbacks: { label: c => ` ${c.label}: ${c.raw} ч` } }) }) }) });
    lg.innerHTML = d.cats.keys.map((k, i) => `<span class="chip" style="cursor:default"><span class="dot" style="background:${d.cats.colors[i]}"></span>${esc(d.cats.labels[i])} · ${d.cats.hours[i]} ч</span>`).join('');
  } else { const c = $('#chCats'); c.parentElement.innerHTML = `<div class="empty"><b>Нет данных</b><p>Появится, когда добавите планы со временем.</p></div>`; }
}

/* ---------------- Reja formasi ---------------- */
function planForm(p = {}, o = null) {
  const isNew = !p.id;
  const places = [...Store.places.values()].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  const c0 = p.category || 'personal';
  const body = `<form class="form" id="pf" novalidate>
    <label class="fld"><span>Название *</span><input class="inp" name="title" value="${esc(p.title || '')}" placeholder="Например: сходить в спортзал" required maxlength="140" autocomplete="off" autofocus><span class="emsg" data-e="title"></span></label>
    <div class="row2 keep"><label class="fld"><span>Дата</span><input class="inp" type="date" name="date" value="${esc(p.date || today())}" required></label>
      <label class="fld"><span>Важность</span><select class="inp" name="priority">${Object.entries(PRIO).map(([k, n]) => `<option value="${k}" ${(p.priority || 'mid') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <div class="row2 keep"><label class="fld"><span>Начало</span><input class="inp" type="time" name="start" value="${esc(p.start || '')}" step="300"></label>
      <label class="fld"><span>Конец</span><input class="inp" type="time" name="end" value="${esc(p.end || '')}" step="300"></label></div>
    <span class="emsg" data-e="time" style="margin-top:-8px"></span>
    <div class="fld"><span>Категория</span><div class="catpick" role="radiogroup" aria-label="Категория">${Object.entries(CATS).map(([k, c]) => `<button type="button" role="radio" aria-checked="${c0 === k}" class="${c0 === k ? 'on' : ''}" style="--c:${c.color}" data-cat="${k}">${ic(c.icon)}${esc(c.name)}</button>`).join('')}</div><input type="hidden" name="category" value="${c0}"></div>
    <label class="fld"><span>Куда идти</span><select class="inp" name="placeId"><option value="">— Выбрать из списка —</option>${places.map(x => `<option value="${x.id}" ${p.placeId === x.id ? 'selected' : ''}>${esc(x.name)}${x.address ? ' · ' + esc(x.address) : ''}</option>`).join('')}</select></label>
    <div class="row2"><label class="fld"><span>Место</span><input class="inp" name="location" value="${esc(p.location || '')}" placeholder="Например: Mega Alma-Ata" maxlength="100"></label>
      <label class="fld"><span>Адрес</span><input class="inp" name="address" value="${esc(p.address || '')}" placeholder="Улица, дом" maxlength="200" autocomplete="street-address"></label></div>
    <div class="row2"><label class="fld"><span>Напоминание</span><select class="inp" name="remind">${REMIND.map(([v, n]) => `<option value="${v}" ${String(p.remind === undefined ? prefs.defRemind : p.remind) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select><span class="hint">Нужно время начала</span></label>
      <label class="fld"><span>Повтор</span><select class="inp" name="repeat">${Object.entries(REPEAT).map(([k, n]) => `<option value="${k}" ${(p.repeat || 'none') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <label class="fld" data-until ${(p.repeat || 'none') === 'none' ? 'hidden' : ''}><span>Повторять до</span><input class="inp" type="date" name="until" value="${esc(p.until || '')}"><span class="hint">Если пусто — без ограничения</span><span class="emsg" data-e="until"></span></label>
    <label class="fld"><span>Заметка</span><textarea class="inp" name="note" maxlength="2000" placeholder="Дополнительная информация…">${esc(p.note || '')}</textarea></label>
    <label class="switch"><input type="checkbox" name="pinned" ${p.pinned ? 'checked' : ''}><span class="tr"></span>${ic('pin', 'sm')} Важное — закрепить сверху</label>
    ${!isNew ? `<label class="switch"><input type="checkbox" name="done" ${o ? (o.done ? 'checked' : '') : (p.done ? 'checked' : '')}><span class="tr"></span>${ic('circle-check', 'sm')} Выполнено${o && o.rep ? ' (в этот день)' : ''}</label>` : ''}
    ${o && o.rep ? `<div class="note pri">${ic('repeat')}<span>Это повторяющийся план: изменения применятся ко всем повторам. Чтобы перенести только один день, используйте «Перенести».</span></div>` : ''}
  </form>`;
  const foot = `${!isNew ? `<button class="btn danger" type="button" data-x="del">${ic('trash-2', 'sm')}Удалить</button>` : ''}<span class="sp"></span><button class="btn" type="button" data-act="close">Отмена</button><button class="btn pri" type="submit" form="pf">${ic('check', 'sm')}${isNew ? 'Добавить' : 'Сохранить'}</button>`;
  const sh = openSheet({ title: isNew ? 'Новый план' : 'Редактировать план', body, foot });
  const f = $('#pf', sh);
  f.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { f.querySelectorAll('[data-cat]').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); }); b.classList.add('on'); b.setAttribute('aria-checked', 'true'); f.category.value = b.dataset.cat; });
  f.repeat.onchange = () => { $('[data-until]', f).hidden = f.repeat.value === 'none'; };
  f.placeId.onchange = () => {
    const pl = Store.places.get(f.placeId.value); if (!pl) return;
    f.location.value = pl.name; f.address.value = pl.address || '';
    const ck = ptype(pl.type).cat; const b = f.querySelector(`[data-cat="${ck}"]`); if (b) b.click();
  };
  f.start.onchange = () => { if (f.start.value && !f.end.value) f.end.value = mh(hm(f.start.value) + 60); };
  if (!isNew) $('[data-x=del]', sh).onclick = () => { closeSheet(true); askDelete(o || ML.occ(Store.plans.get(p.id), p.date)); };
  f.onsubmit = async e => {
    e.preventDefault();
    f.querySelectorAll('.emsg').forEach(x => x.textContent = ''); f.querySelectorAll('.err').forEach(x => x.classList.remove('err'));
    const fd = Object.fromEntries(new FormData(f));
    let bad = false; const err = (k, m, el) => { bad = true; $(`[data-e=${k}]`, f).textContent = m; if (el) el.classList.add('err'); };
    if (!fd.title.trim()) err('title', 'Введите название', f.title);
    if (!fd.date) err('until', 'Выберите дату', f.date);
    if (fd.end && !fd.start) err('time', 'Сначала укажите время начала', f.start);
    if (fd.start && fd.end && hm(fd.end) <= hm(fd.start)) err('time', 'Конец должен быть позже начала', f.end);
    if (fd.repeat !== 'none' && fd.until && fd.until < fd.date) err('until', 'Дата окончания не может быть раньше даты начала', f.until);
    if (bad) { const first = f.querySelector('.err'); first && first.focus(); return; }
    const np = Object.assign(clone(p), {
      title: fd.title.trim(), date: fd.date, start: fd.start || '', end: fd.end || '', category: fd.category, priority: fd.priority,
      placeId: fd.placeId || '', location: fd.location.trim(), address: fd.address.trim(), note: fd.note.trim(),
      remind: fd.remind === 'null' ? null : +fd.remind, repeat: fd.repeat, until: fd.repeat === 'none' ? '' : (fd.until || ''), pinned: !!fd.pinned
    });
    if (np.repeat === 'none') { np.skip = []; np.doneDates = []; } else { np.skip = np.skip || []; np.doneDates = np.doneDates || []; }
    if (!isNew) {
      const dv = !!fd.done;
      if (o && o.rep && np.repeat !== 'none') { const s = new Set(np.doneDates); dv ? s.add(o.date) : s.delete(o.date); np.doneDates = [...s].sort(); }
      else { np.done = dv; np.doneAt = dv ? (p.doneAt || Date.now()) : null; }
    } else { np.done = false; np.created = Date.now(); }
    // Takrorlanuvchi bo‘lmagan reja uchun eslatma qayta ishlashi kerak bo‘lsa
    if (p.date !== np.date || p.start !== np.start || p.remind !== np.remind) Rem.reset(np.id);
    const saved = await Store.save('plan', np);
    closeSheet();
    toast(isNew ? 'План добавлен' : 'Сохранено', { icon: 'circle-check' });
    if (isNew && np.remind != null && np.start && 'Notification' in window && Notification.permission === 'default') setTimeout(() => askNotif(true), 600);
    if (isNew && S.route === 'day' && S.arg !== np.date && np.repeat === 'none') toast(`Добавлено: ${relDay(np.date)}`, { action: 'Показать', fn: () => go('#day/' + np.date) });
    return saved;
  };
}
function newPlan(over = {}) {
  const t = today(); const p = Object.assign({ date: S.route === 'day' ? S.arg : t, priority: 'mid', category: 'personal', remind: prefs.defRemind }, over);
  if (over.placeId) { const pl = Store.places.get(over.placeId); if (pl) Object.assign(p, { location: pl.name, address: pl.address || '', category: ptype(pl.type).cat }); }
  planForm(p);
}

/* ---------------- Reja tafsiloti ---------------- */
function openPlan(key) {
  const o = getOcc(key); if (!o) return toast('План не найден');
  const p = o.p, c = cat(p.category), pl = p.placeId && Store.places.get(p.placeId);
  const addr = p.address || (pl && pl.address) || '', place = p.location || (pl && pl.name) || '';
  const link = mapLink(addr, pl && pl.address === addr ? pl.mapUrl : '');
  const rem = REMIND.find(([v]) => String(v) === String(p.remind));
  const body = `<div class="dtl">
    <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="badge b-cat" style="--c:${c.color}">${ic(c.icon, 'sm')}${esc(c.name)}</span><span class="badge b-${p.priority || 'mid'}">${esc(PRIO[p.priority || 'mid'])}</span>${o.done ? '<span class="badge" style="color:var(--ok);background:var(--ok-soft)">Выполнено</span>' : ''}${p.pinned ? `<span class="badge b-mid">${ic('pin', 'sm')}Важное</span>` : ''}</div>
    <div class="dt-t">${esc(p.title)}</div>
    <div class="rowi">${ic('calendar')}<span>${esc(dateFull(o.date))}</span></div>
    <div class="rowi">${ic('clock')}<span class="num">${p.start ? `${p.start}${p.end ? '–' + p.end : ''}${p.end && endMin(o) > o.s ? ' · ' + durTxt(endMin(o) - o.s) : ''}` : 'Весь день'}</span></div>
    ${place ? `<div class="rowi">${ic('map-pin')}<span>${esc(place)}</span></div>` : ''}
    ${addr ? `<div class="rowi">${ic('navigation')}<span>${esc(addr)}<br><a href="${esc(link)}" target="_blank" rel="noopener">Google Maps</a> · <a href="${esc(gisLink(addr))}" target="_blank" rel="noopener">2GIS</a></span></div>` : ''}
    ${o.rep ? `<div class="rowi">${ic('repeat')}<span>${esc(REPEAT[p.repeat])}${p.until ? ' · до ' + esc(dateLong(p.until)) : ''}</span></div>` : ''}
    ${p.start && p.remind != null ? `<div class="rowi">${ic('bell')}<span>${esc(rem ? rem[1] : '')}</span></div>` : ''}
    ${p.note ? `<div class="rowi">${ic('book-open')}<span style="white-space:pre-wrap">${esc(p.note)}</span></div>` : ''}
    <div class="acts-grid" style="margin-top:6px">
      <button class="btn ${o.done ? '' : 'pri'}" data-x="done">${ic(o.done ? 'circle' : 'check')}${o.done ? 'Вернуть' : 'Выполнено'}</button>
      <button class="btn" data-x="edit">${ic('pencil')}Изменить</button>
      <button class="btn" data-x="move">${ic('arrow-right-left')}Перенести</button>
      <button class="btn" data-x="pin">${ic(p.pinned ? 'pin-off' : 'pin')}${p.pinned ? 'Открепить' : 'Закрепить'}</button>
      <button class="btn" data-x="dup">${ic('copy')}Копия</button>
      <button class="btn danger" data-x="del">${ic('trash-2')}Удалить</button>
    </div></div>`;
  const sh = openSheet({ title: 'План', body });
  sh.querySelectorAll('[data-x]').forEach(b => b.onclick = async () => {
    const x = b.dataset.x;
    if (x === 'done') { closeSheet(); toggleDone(key); }
    else if (x === 'edit') { closeSheet(true); planForm(clone(Object.assign({}, p)), o); }
    else if (x === 'move') { closeSheet(true); moveSheet(key); }
    else if (x === 'pin') { const np = clone(p); np.pinned = !np.pinned; await Store.save('plan', np); closeSheet(); toast(np.pinned ? 'Закреплено' : 'Откреплено', { icon: 'pin' }); }
    else if (x === 'dup') { const np = clone(p); delete np.id; np.title = p.title; np.date = o.date; np.repeat = 'none'; np.skip = []; np.doneDates = []; np.done = false; np.until = ''; closeSheet(true); planForm(np); }
    else if (x === 'del') { closeSheet(true); askDelete(o); }
  });
}
async function toggleDone(key) {
  const o = getOcc(key); if (!o) return;
  const snap = clone(o.p);
  await setDone(o, !o.done);
  if (!o.done) { if (navigator.vibrate) navigator.vibrate(12); toast('Выполнено', { icon: 'circle-check', action: 'Отменить', fn: () => Store.save('plan', snap) }); }
}
async function askDelete(o) {
  const snap = clone(o.p);
  const undo = () => Store.save('plan', snap).then(() => toast('Восстановлено'));
  if (!o.rep) { await deleteOcc(o, 'one'); toast('План удалён', { icon: 'trash-2', action: 'Отменить', fn: undo }); return; }
  const sh = openSheet({ title: 'Удалить повторяющийся план', body: `<p style="margin:0 0 12px;color:var(--ink2)">«${esc(o.p.title)}» — какие повторы удалить?</p><div class="form">
    <button class="btn lg" data-s="one">${ic('calendar')}Только этот день (${esc(dateLong(o.date))})</button>
    <button class="btn lg" data-s="future">${ic('calendar-range')}Этот и следующие</button>
    <button class="btn lg danger" data-s="all">${ic('trash-2')}Все повторы</button></div>` });
  sh.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => { closeSheet(); await deleteOcc(o, b.dataset.s); toast('Удалено', { icon: 'trash-2', action: 'Отменить', fn: undo }); });
}

/* ---------------- Ko‘chirish ---------------- */
function moveSheet(key) {
  const o = getOcc(key); if (!o) return;
  const t = today(), nextMon = addDays(weekStart(t), 7);
  const q = [['Сегодня', t], ['Завтра', addDays(t, 1)], ['Послезавтра', addDays(t, 2)], ['След. понедельник', nextMon], ['+1 неделя', addDays(o.date, 7)]].filter(([, d]) => d !== o.date);
  const body = `<form class="form" id="mf"><p style="margin:0;color:var(--ink2)">«${esc(o.p.title)}» — сейчас: <b>${esc(relDay(o.date))}${o.p.start ? ', ' + o.p.start : ''}</b></p>
    <div class="movechips">${q.map(([n, d]) => `<button type="button" class="chip" data-d="${d}">${esc(n)} · ${esc(ML.dateShort(d))}</button>`).join('')}</div>
    <div class="row2 keep"><label class="fld"><span>Новая дата</span><input class="inp" type="date" name="date" value="${o.date}" required></label>
    <label class="fld"><span>Время начала</span><input class="inp" type="time" name="start" value="${esc(o.p.start || '')}" step="300"></label></div>
    ${o.rep ? `<div class="note pri">${ic('repeat')}<span>Переносится только этот день, остальные повторы не меняются.</span></div>` : ''}</form>`;
  const sh = openSheet({ title: 'Перенести на другую дату', body, foot: `<span class="sp"></span><button class="btn" data-act="close">Отмена</button><button class="btn pri" type="submit" form="mf">${ic('arrow-right-left', 'sm')}Перенести</button>` });
  const f = $('#mf', sh);
  sh.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { f.date.value = b.dataset.d; sh.querySelectorAll('[data-d]').forEach(x => x.classList.toggle('on', x === b)); });
  f.onsubmit = async e => { e.preventDefault(); if (!f.date.value) return; closeSheet(); await doMove(o, f.date.value, f.start.value || null); };
}
async function doMove(o, date, start) {
  if (date === o.date && (start == null || start === o.p.start)) return;
  const snap = clone(o.p);
  const res = await moveOcc(o, date, start);
  Rem.reset(o.p.id);
  toast(`Перенесено: ${relDay(date)}${start ? ', ' + start : ''}`, { icon: 'arrow-right-left', action: 'Отменить', fn: async () => { await Store.save('plan', snap); if (o.rep && res && res.id !== snap.id) await Store.remove('plan', res.id); } });
}

/* ---------------- Vazifa formasi ---------------- */
function taskForm(t = {}) {
  const isNew = !t.id, b0 = t.bucket || 'today';
  const body = `<form class="form" id="tf" novalidate>
    <label class="fld"><span>Задача *</span><input class="inp" name="title" value="${esc(t.title || '')}" maxlength="160" required autocomplete="off" autofocus><span class="emsg" data-e="title"></span></label>
    <div class="fld"><span>Когда</span><div class="seg" role="radiogroup">${[['today', 'Сегодня'], ['week', 'На неделе'], ['later', 'Позже']].map(([k, n]) => `<button type="button" role="radio" aria-checked="${b0 === k}" class="${b0 === k ? 'on' : ''}" data-b="${k}">${n}</button>`).join('')}</div><input type="hidden" name="bucket" value="${b0}"></div>
    <div class="row2 keep"><label class="fld"><span>Срок</span><input class="inp" type="date" name="deadline" value="${esc(t.deadline || '')}"><span class="hint">Если есть срок, группа выбирается автоматически</span></label>
      <label class="fld"><span>Важность</span><select class="inp" name="priority">${Object.entries(PRIO).map(([k, n]) => `<option value="${k}" ${(t.priority || 'mid') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <label class="fld"><span>Заметка</span><textarea class="inp" name="note" maxlength="2000">${esc(t.note || '')}</textarea></label>
    ${!isNew ? `<label class="switch"><input type="checkbox" name="done" ${t.done ? 'checked' : ''}><span class="tr"></span>Выполнено</label>` : ''}
  </form>`;
  const sh = openSheet({ title: isNew ? 'Новая задача' : 'Редактировать задачу', body, foot: `${!isNew ? `<button class="btn danger" data-x="del">${ic('trash-2', 'sm')}Удалить</button>` : ''}<span class="sp"></span><button class="btn" data-act="close">Отмена</button><button class="btn pri" type="submit" form="tf">${isNew ? 'Добавить' : 'Сохранить'}</button>` });
  const f = $('#tf', sh);
  f.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { f.querySelectorAll('[data-b]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); f.bucket.value = b.dataset.b; });
  if (!isNew) $('[data-x=del]', sh).onclick = () => { closeSheet(); delTask(t.id); };
  f.onsubmit = async e => {
    e.preventDefault(); const fd = Object.fromEntries(new FormData(f));
    if (!fd.title.trim()) { $('[data-e=title]', f).textContent = 'Введите название задачи'; f.title.classList.add('err'); f.title.focus(); return; }
    const done = !!fd.done;
    await Store.save('task', Object.assign(clone(t), { title: fd.title.trim(), bucket: fd.bucket, deadline: fd.deadline || '', priority: fd.priority, note: fd.note.trim(), done, doneAt: done ? (t.doneAt || Date.now()) : null, created: t.created || Date.now() }));
    closeSheet(); toast(isNew ? 'Задача добавлена' : 'Сохранено', { icon: 'circle-check' });
  };
}
async function delTask(id) { const t = Store.tasks.get(id); if (!t) return; await Store.remove('task', id); toast('Задача удалена', { icon: 'trash-2', action: 'Отменить', fn: () => Store.save('task', t) }); }

/* ---------------- Joy formasi ---------------- */
function placeForm(p = {}) {
  const isNew = !p.id;
  const body = `<form class="form" id="lf" novalidate>
    <label class="fld"><span>Название *</span><input class="inp" name="name" value="${esc(p.name || '')}" maxlength="80" required placeholder="Например: Офис" autofocus><span class="emsg" data-e="name"></span></label>
    <label class="fld"><span>Тип</span><select class="inp" name="type">${Object.entries(PLACE_TYPES).map(([k, x]) => `<option value="${k}" ${(p.type || 'other') === k ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    <label class="fld"><span>Адрес</span><input class="inp" name="address" value="${esc(p.address || '')}" maxlength="200" placeholder="Алматы, пр. Абая 10" autocomplete="street-address"></label>
    <label class="fld"><span>Ссылка на карту</span><input class="inp" type="url" name="mapUrl" value="${esc(p.mapUrl || '')}" placeholder="https://2gis.kz/… или https://maps.google.com/…" inputmode="url"><span class="hint">Необязательно. Если пусто — откроется Google Maps по адресу</span><span class="emsg" data-e="url"></span></label>
    <label class="fld"><span>Заметка</span><textarea class="inp" name="note" maxlength="500" placeholder="Часы работы, код домофона, этаж…">${esc(p.note || '')}</textarea></label>
  </form>`;
  const sh = openSheet({ title: isNew ? 'Новое место' : 'Редактировать место', body, foot: `${!isNew ? `<button class="btn danger" data-x="del">${ic('trash-2', 'sm')}Удалить</button>` : ''}<span class="sp"></span><button class="btn" data-act="close">Отмена</button><button class="btn pri" type="submit" form="lf">${isNew ? 'Добавить' : 'Сохранить'}</button>` });
  const f = $('#lf', sh);
  if (!isNew) $('[data-x=del]', sh).onclick = async () => { closeSheet(); const snap = clone(p); await Store.remove('place', p.id); toast('Место удалено', { action: 'Отменить', fn: () => Store.save('place', snap) }); };
  f.onsubmit = async e => {
    e.preventDefault(); const fd = Object.fromEntries(new FormData(f));
    if (!fd.name.trim()) { $('[data-e=name]', f).textContent = 'Введите название'; f.name.classList.add('err'); f.name.focus(); return; }
    let url = fd.mapUrl.trim(); if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
    try { if (url) new URL(url); } catch (er) { $('[data-e=url]', f).textContent = 'Неверная ссылка'; f.mapUrl.classList.add('err'); return; }
    await Store.save('place', Object.assign(clone(p), { name: fd.name.trim(), type: fd.type, address: fd.address.trim(), mapUrl: url, note: fd.note.trim() }));
    closeSheet(); toast(isNew ? 'Место добавлено' : 'Сохранено', { icon: 'circle-check' });
  };
}

/* ---------------- Eksport ---------------- */
function rowsFor(date) {
  const l = plansOn(date);
  return [['№', 'Время', 'План', 'Место', 'Адрес', 'Категория', 'Важность', 'Повтор', 'Статус', 'Заметка'],
    ...l.map((o, i) => { const pl = o.p.placeId && Store.places.get(o.p.placeId); return [i + 1, o.p.start ? o.p.start + (o.p.end ? '–' + o.p.end : '') : 'Весь день', o.p.title, o.p.location || (pl && pl.name) || '', o.p.address || (pl && pl.address) || '', cat(o.p.category).name, PRIO[o.p.priority || 'mid'], REPEAT[o.p.repeat || 'none'], o.done ? 'Выполнено' : 'Не выполнено', o.p.note || '']; })];
}
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
function exportXlsx(date) {
  const rows = rowsFor(date);
  if (rows.length === 1) return toast('На этот день планов нет');
  download(XLSX_LITE.xlsx(rows, { widths: [5, 13, 34, 20, 30, 13, 11, 16, 14, 40], sheet: date }), `MY-LIFE_${date}.xlsx`);
  toast('Файл Excel скачан', { icon: 'file-spreadsheet' });
}
function exportPdf(date) {
  const rows = rowsFor(date);
  if (rows.length === 1) return toast('На этот день планов нет');
  const l = plansOn(date), dn = l.filter(o => o.done).length;
  $('#print').innerHTML = `<h1>MY LIFE — План на день</h1><div class="sub">${esc(dateFull(date))} · ${ML.pn(l.length, ['план', 'плана', 'планов'])} · выполнено ${dn} · Asia/Almaty</div>
    <table><thead><tr>${rows[0].map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map((c, i) => `<td class="${i === 8 && c === 'Выполнено' ? 'd' : ''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const old = document.title; document.title = `MY-LIFE_${date}`;
  setTimeout(() => { window.print(); document.title = old; }, 50);
}
function exportSheet(date) {
  const sh = openSheet({ title: 'Экспорт', body: `<p style="margin:0 0 12px;color:var(--ink2)">${esc(dateFull(date))} — ${ML.pn(plansOn(date).length, ['план', 'плана', 'планов'])}</p><div class="form">
    <button class="btn lg" data-x="pdf">${ic('printer')}PDF (печать / сохранить)</button>
    <button class="btn lg" data-x="xlsx">${ic('file-spreadsheet')}Excel (.xlsx)</button></div>` });
  sh.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { closeSheet(true); b.dataset.x === 'pdf' ? exportPdf(date) : exportXlsx(date); });
}
function backup() {
  const items = Store.exportAll().filter(x => !x.deleted);
  const data = { app: 'MY LIFE', version: 1, exported: new Date().toISOString(), tz: ML.TZ, items };
  download(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }), `MY-LIFE-backup_${today()}.json`);
  prefs.lastBackup = Date.now(); savePrefs(); toast('Резервная копия скачана', { icon: 'download' });
}
async function restore(file) {
  let data; try { data = JSON.parse(await file.text()); } catch (e) { return toast('Не удалось прочитать файл: это не JSON'); }
  const items = Array.isArray(data) ? data : data && data.items;
  if (!Array.isArray(items)) return toast('Это не резервная копия MY LIFE');
  const sh = openSheet({ title: 'Восстановление из копии', body: `<p style="margin:0 0 12px;color:var(--ink2)">В файле записей: ${items.filter(x => !x.deleted).length}${data.exported ? ` (${esc(new Date(data.exported).toLocaleString('ru-RU', { timeZone: ML.TZ }))})` : ''}.</p><div class="form">
    <button class="btn lg pri" data-m="merge">${ic('copy')}Добавить (текущие сохранятся)</button>
    <button class="btn lg danger" data-m="replace">${ic('refresh-cw')}Заменить (текущие удалятся)</button></div>` });
  sh.querySelectorAll('[data-m]').forEach(b => b.onclick = async () => { closeSheet(); const n = await Store.importAll(items, b.dataset.m); toast(`Восстановлено записей: ${n}`, { icon: 'circle-check' }); });
}

/* ---------------- Eslatmalar ---------------- */
const Rem = {
  key: 'mylife:fired', fired: {},
  load() { try { this.fired = JSON.parse(localStorage.getItem(this.key) || '{}'); } catch (e) { this.fired = {}; } },
  save() { const lim = Date.now() - 3 * 864e5; for (const k in this.fired) if (this.fired[k] < lim) delete this.fired[k]; try { localStorage.setItem(this.key, JSON.stringify(this.fired)); } catch (e) {} },
  reset(id) { for (const k in this.fired) if (k.startsWith(id + '@')) delete this.fired[k]; this.save(); },
  check() {
    const n = Date.now(), t = today();
    for (const d of [t, addDays(t, 1), addDays(t, 2)]) {
      for (const o of plansOn(d)) {
        if (o.done || o.p.remind == null || !o.p.start) continue;
        const at = ML.localToTs(o.date, o.p.start), fireAt = at - o.p.remind * 60000, k = o.key + '#' + o.p.start + '#' + o.p.remind;
        if (n >= fireAt && n - fireAt < 15 * 60000 && !this.fired[k]) { this.fired[k] = n; this.save(); this.fire(o, at); }
      }
    }
  },
  fire(o, at) {
    const mins = Math.round((at - Date.now()) / 60000);
    const when = mins <= 0 ? 'Начинается сейчас' : mins < 60 ? `Через ${ML.pn(mins, ['минуту', 'минуты', 'минут'])}` : `Через ${Math.round(mins / 6) / 10} ч`;
    const place = o.p.location || ((Store.places.get(o.p.placeId) || {}).name) || '';
    const body = `${when} · ${o.p.start}${o.p.end ? '–' + o.p.end : ''}${place ? ' · ' + place : ''}`;
    notify(o.p.title, body, o.key, '#day/' + o.date);
    toast(`${o.p.title} — ${when}`, { icon: 'bell-ring', action: 'Открыть', fn: () => openPlan(o.key), ms: 10000 });
    if (navigator.vibrate) navigator.vibrate([80, 60, 80]);
  }
};
async function notify(title, body, tag, url) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return false;
  const opts = { body, tag, icon: 'icons/icon-192.png', badge: 'icons/badge-72.png', data: { url }, renotify: true };
  try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) { await reg.showNotification(title, opts); return true; } } catch (e) {}
  try { new Notification(title, opts); return true; } catch (e) { return false; }
}
async function askNotif(soft) {
  if (!('Notification' in window)) return toast('Браузер не поддерживает уведомления');
  if (soft) {
    const ok = await confirmSheet('Включить напоминания?', 'Перед началом плана придёт уведомление браузера. В следующем окне нажмите «Разрешить».', 'Включить');
    if (!ok) return;
  }
  const r = await Notification.requestPermission();
  toast(r === 'granted' ? 'Напоминания включены' : 'Разрешение не получено', { icon: r === 'granted' ? 'bell-ring' : 'bell-off' });
  if (S.route === 'settings') render();
}

/* ---------------- Sudrab ko‘chirish (drag & drop) ---------------- */
const Drag = {
  st: null, suppress: 0,
  begin(src, x, y, touch) {
    const key = src.dataset.k, o = getOcc(key); if (!o) return;
    const r = src.getBoundingClientRect();
    const g = src.cloneNode(true); g.classList.add('ghost-drag'); g.classList.remove('drag-src');
    Object.assign(g.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', right: 'auto', margin: 0 });
    document.body.appendChild(g); src.classList.add('drag-src');
    this.st = { src, g, o, key, dx: x - r.left, dy: y - r.top, h: r.height, touch, target: null, start: null };
    document.body.style.userSelect = 'none';
    if (touch && navigator.vibrate) navigator.vibrate(15);
    this.move(x, y);
  },
  move(x, y) {
    const s = this.st; if (!s) return;
    s.g.style.left = (x - s.dx) + 'px'; s.g.style.top = (y - s.dy) + 'px';
    s.g.style.visibility = 'hidden'; const el = document.elementFromPoint(x, y); s.g.style.visibility = '';
    const tgt = el && (el.closest('[data-col]') || el.closest('[data-drop]'));
    $$('.drop').forEach(e => e !== tgt && e.classList.remove('drop'));
    s.target = tgt; s.start = null;
    if (tgt) {
      tgt.classList.add('drop');
      if (tgt.dataset.col && s.o.p.start) {
        const grid = $('#wgrid'), H0 = +grid.dataset.h0, hh = +grid.dataset.hh, r = tgt.getBoundingClientRect();
        const m = Math.round((H0 * 60 + (y - s.dy - r.top) / hh * 60) / 15) * 15;
        s.start = mh(Math.max(0, Math.min(m, 23 * 60 + 45)));
        const sp = s.g.querySelector('span'); if (sp) sp.textContent = s.start;
        else { const b = s.g.querySelector('b'); if (b) b.dataset.t = s.start; }
        s.g.title = s.start;
      }
    }
    // avtomatik aylantirish
    const edge = 60; if (y < edge) window.scrollBy(0, -12); else if (y > innerHeight - edge) window.scrollBy(0, 12);
  },
  async end(cancel) {
    const s = this.st; if (!s) return; this.st = null;
    s.g.remove(); s.src.classList.remove('drag-src'); $$('.drop').forEach(e => e.classList.remove('drop')); document.body.style.userSelect = '';
    this.suppress = Date.now();
    if (cancel || !s.target) return;
    const date = s.target.dataset.col || s.target.dataset.drop;
    await doMove(s.o, date, s.target.dataset.col ? s.start : null);
  }
};
(function initDrag() {
  let pd = null, lp = null;
  const src = e => { const el = e.target.closest('[data-ev], .pi[data-drag="1"]'); if (!el || e.target.closest('button, a, input')) return null; return el; };
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    const el = src(e); if (!el) return;
    pd = { el, x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  document.addEventListener('pointermove', e => {
    if (Drag.st && !Drag.st.touch) { Drag.move(e.clientX, e.clientY); return; }
    if (pd && Math.hypot(e.clientX - pd.x, e.clientY - pd.y) > 6) { Drag.begin(pd.el, pd.x, pd.y, false); pd = null; Drag.move(e.clientX, e.clientY); }
  });
  document.addEventListener('pointerup', () => { pd = null; if (Drag.st && !Drag.st.touch) Drag.end(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && Drag.st) Drag.end(true); });
  // sensorli ekran: bosib turish
  document.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) return; const el = src(e); if (!el) return;
    const t = e.touches[0]; lp = { el, x: t.clientX, y: t.clientY, timer: setTimeout(() => { if (lp) { Drag.begin(lp.el, lp.x, lp.y, true); lp.started = true; } }, 380) };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    const t = e.touches[0];
    if (Drag.st && Drag.st.touch) { e.preventDefault(); Drag.move(t.clientX, t.clientY); lp && (lp.x = t.clientX, lp.y = t.clientY); return; }
    if (lp && !lp.started && Math.hypot(t.clientX - lp.x, t.clientY - lp.y) > 8) { clearTimeout(lp.timer); lp = null; }
  }, { passive: false });
  const tend = cancel => { if (lp) clearTimeout(lp.timer); lp = null; if (Drag.st && Drag.st.touch) Drag.end(cancel); };
  document.addEventListener('touchend', () => tend(false)); document.addEventListener('touchcancel', () => tend(true));
  document.addEventListener('contextmenu', e => { if (Drag.st || e.target.closest('[data-ev], .pi[data-drag="1"]')) e.preventDefault(); });
})();

/* ---------------- Amallar (event delegation) ---------------- */
const A = {
  close: () => closeSheet(),
  go: el => go(el.dataset.to),
  new: el => newPlan(Object.assign({}, el.dataset.date ? { date: el.dataset.date } : {}, el.dataset.start ? { start: el.dataset.start, end: el.dataset.end || '' } : {}, el.dataset.place ? { placeId: el.dataset.place } : {})),
  fab: () => S.route === 'tasks' ? taskForm({ bucket: 'today' }) : S.route === 'places' ? placeForm({}) : newPlan(),
  done: el => toggleDone(el.dataset.k),
  open: el => openPlan(el.dataset.k),
  export: el => exportSheet(el.dataset.date),
  pdf: el => exportPdf(el.dataset.date), xlsx: el => exportXlsx(el.dataset.date),
  dayf: el => { S.day.f = el.dataset.f; render(); },
  daycat: el => { S.day.cat = S.day.cat === el.dataset.c ? '' : el.dataset.c; render(); },
  wmode: el => { S.week.mode = el.dataset.m; render(); },
  totoday: el => { const o = getOcc(el.dataset.k); if (o) doMove(o, today(), null); },
  tdone: async el => { const t = Store.tasks.get(el.dataset.id); if (!t) return; const done = !t.done; await Store.save('task', Object.assign(clone(t), { done, doneAt: done ? Date.now() : null })); if (done) { navigator.vibrate && navigator.vibrate(12); toast('Задача выполнена', { icon: 'circle-check', action: 'Отменить', fn: () => Store.save('task', t) }); } },
  topen: el => { const t = Store.tasks.get(el.dataset.id); t && taskForm(clone(t)); },
  tdel: el => delTask(el.dataset.id),
  tnew: el => taskForm({ bucket: el.dataset.b || 'today' }),
  pnew: () => placeForm({}),
  pedit: el => { const p = Store.places.get(el.dataset.id); p && placeForm(clone(p)); },
  srange: el => {
    const t = today(), r = el.dataset.r, s = S.search;
    if (r === 'today') { s.from = s.to = t; } else if (r === 'week') { s.from = weekStart(t); s.to = addDays(s.from, 6); }
    else if (r === 'month') { s.from = t.slice(0, 8) + '01'; const d = D(t); s.to = ML.ds(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))); }
    else if (r === 'past') { s.from = addDays(t, -30); s.to = t; } else { S.search = {}; }
    render();
  },
  theme: el => { prefs.theme = el.dataset.v; savePrefs(); applyTheme(); render(); },
  asknotif: () => askNotif(false),
  testnotif: async () => { const ok = await notify('MY LIFE', 'Напоминания работают ✓', 'test', '#home'); toast(ok ? 'Тестовое уведомление отправлено' : 'Не удалось отправить уведомление', { icon: 'bell-ring' }); },
  backup, sample: () => addSample(true),
  wipe: async () => { if (await confirmSheet('Удалить всё', 'Будут удалены все планы, задачи и места. Это действие нельзя отменить.', 'Удалить', true)) { for (const r of [...Store.recs.values()]) if (!r.deleted) await Store.remove(r.kind, r.id, { silent: true }); Store.emit('local'); toast('Данные удалены'); } },
  syncnow: () => { Sync.run(); toast('Синхронизация…', { icon: 'refresh-cw' }); },
  login: () => showAuth('in'),
  logout: async () => { if (!await confirmSheet('Выход из аккаунта', 'Вы выйдете из аккаунта на этом устройстве. Ваши данные останутся в облаке.', 'Выйти')) return; await Cloud.signOut(); localStorage.removeItem('mylife:localmode'); location.hash = '#home'; location.reload(); },
  authmode: (el, e) => { e.preventDefault(); showAuth(el.dataset.m); },
  localmode: async () => { localStorage.setItem('mylife:localmode', '1'); APP.authScreen = false; await openScope('local'); },
  pwd: el => { const i = el.parentElement.querySelector('input'); const sh = i.type === 'password'; i.type = sh ? 'text' : 'password'; el.innerHTML = ic(sh ? 'eye-off' : 'eye'); el.setAttribute('aria-label', sh ? 'Скрыть пароль' : 'Показать пароль'); },
  search: () => go('#search')
};
document.addEventListener('click', e => {
  if (Drag.suppress && Date.now() - Drag.suppress < 350) { e.preventDefault(); e.stopPropagation(); return; }
  const ev = e.target.closest('[data-ev]');
  if (ev && !e.target.closest('[data-act]')) { openPlan(ev.dataset.k); return; }
  const el = e.target.closest('[data-act]');
  if (el && A[el.dataset.act]) { if (el.tagName === 'A' && el.getAttribute('href') === '#') e.preventDefault(); A[el.dataset.act](el, e); return; }
  // haftalik jadvalning bo‘sh joyi — yangi reja
  const col = e.target.closest('[data-col]');
  if (col && e.target === col) {
    const grid = $('#wgrid'), H0 = +grid.dataset.h0, hh = +grid.dataset.hh, r = col.getBoundingClientRect();
    const m = Math.floor((H0 * 60 + (e.clientY - r.top) / hh * 60) / 30) * 30;
    newPlan({ date: col.dataset.col, start: mh(m), end: mh(Math.min(m + 60, 1439)) });
  }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-act]')) { e.preventDefault(); e.target.click(); return; }
  if (e.key === 'Escape' && sheetEl) { closeSheet(); return; }
  if (sheetEl || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || APP.authScreen) return;
  if (e.key === 'n' || e.key === 'т') { e.preventDefault(); newPlan(); }
  else if (e.key === '/') { e.preventDefault(); go('#search'); setTimeout(() => $('#sq') && $('#sq').focus(), 50); }
  else if (e.key === 't') go('#day/' + today());
  else if (e.key === 'w') go('#week/' + today());
});
document.addEventListener('change', async e => {
  const el = e.target.closest('[data-act-change]'); if (!el) return;
  const a = el.dataset.actChange;
  if (a === 'pickday' && el.value) go('#day/' + el.value);
  else if (a === 'name') { prefs.name = el.value.trim(); savePrefs(); await Store.save('meta', { id: 'profile', name: prefs.name }); toast('Сохранено'); }
  else if (a === 'defrem') { prefs.defRemind = el.value === 'null' ? null : +el.value; savePrefs(); toast('Сохранено'); }
  else if (a === 'restore' && el.files[0]) { restore(el.files[0]); el.value = ''; }
});
let sTimer;
document.addEventListener('input', e => {
  const f = e.target.closest('form[data-form=search]'); if (!f) return;
  clearTimeout(sTimer); sTimer = setTimeout(() => { S.search = Object.assign(S.search, Object.fromEntries(new FormData(f))); render(); }, e.target.type === 'search' ? 180 : 0);
});
document.addEventListener('submit', async e => {
  const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault();
  const k = f.dataset.form;
  if (k === 'qtask') {
    const fd = Object.fromEntries(new FormData(f)); if (!fd.title || !fd.title.trim()) return;
    await Store.save('task', { title: fd.title.trim(), bucket: fd.bucket || 'today', deadline: fd.deadline || '', priority: 'mid', note: '', done: false, created: Date.now() });
    toast('Задача добавлена', { icon: 'circle-check' });
    setTimeout(() => { const i = $('form[data-form=qtask] [name=title]'); i && i.focus(); }, 30);
  } else if (k === 'search') { S.search = Object.assign(S.search, Object.fromEntries(new FormData(f))); render(); }
  else if (k === 'auth') authSubmit(f);
});

/* ---------------- Kirish / hisob ---------------- */
function showAuth(mode = 'in', msg = '') {
  APP.authScreen = true;
  $('#app').hidden = true; let a = $('#auth'); a.hidden = false; a.innerHTML = V.auth(mode, msg);
  setTimeout(() => { const i = a.querySelector('input'); i && matchMedia('(pointer:fine)').matches && i.focus(); }, 30);
}
async function authSubmit(f) {
  const fd = Object.fromEntries(new FormData(f)), mode = f.dataset.mode, btn = f.querySelector('[type=submit]');
  const email = (fd.email || '').trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return showAuth(mode, '!Введите корректный email');
  if (mode !== 'reset' && (fd.password || '').length < 6) return showAuth(mode, '!Пароль должен быть не короче 6 символов');
  btn.disabled = true; btn.textContent = 'Подождите…';
  try {
    if (mode === 'reset') { await Cloud.reset(email); return showAuth('in', 'Ссылка для сброса пароля отправлена на ваш email.'); }
    if (mode === 'up') {
      const r = await Cloud.signUp(email, fd.password, (fd.name || '').trim());
      if ((fd.name || '').trim()) { prefs.name = fd.name.trim(); savePrefs(); }
      if (!r.session) return showAuth('in', 'Аккаунт создан. Подтвердите его по ссылке из письма, затем войдите.');
    } else await Cloud.signIn(email, fd.password);
    APP.authScreen = false;
    await openScope(Cloud.user.id, true);
  } catch (e) {
    const m = String(e.message || e);
    const tr = /Invalid login/i.test(m) ? 'Неверный email или пароль' : /already registered/i.test(m) ? 'Аккаунт с этим email уже есть — войдите' : /Email not confirmed/i.test(m) ? 'Email не подтверждён. Проверьте почту' : /rate limit/i.test(m) ? 'Слишком много попыток. Попробуйте позже' : /fetch|network/i.test(m) ? 'Нет соединения с интернетом' : m;
    showAuth(mode, '!' + tr);
  }
}
async function openScope(scope, fromLogin) {
  APP.scope = scope;
  $('#auth').hidden = true; $('#app').hidden = false;
  await Store.open(scope === 'local' ? 'local' : 'u-' + scope);
  const prof = Store.meta.get('profile'); if (prof && prof.name) { prefs.name = prof.name; savePrefs(); }
  if (fromLogin && scope !== 'local') {
    // lokal ma’lumotlarni hisobga ko‘chirish taklifi
    try {
      const L = new (Object.getPrototypeOf(Store.local).constructor)(); await L.open('local');
      const items = (await L.all()).filter(r => !r.deleted && !(r.kind === 'meta'));
      if (items.length && !localStorage.getItem('mylife:migrated:' + scope)) {
        const ok = await confirmSheet('Перенос данных', `На этом устройстве есть записи без аккаунта: ${items.length}. Перенести их в ваш аккаунт (в облако)?`, 'Перенести');
        localStorage.setItem('mylife:migrated:' + scope, '1');
        if (ok) { const n = await Store.importAll(items, 'merge'); toast(`Перенесено в аккаунт: ${n}`, { icon: 'cloud' }); }
      }
      L.close();
    } catch (e) { console.warn(e); }
  }
  if (Cloud.user) { await Sync.run(); }
  await ensurePlaces();
  render();
  if (!prefs.onboarded) onboard();
}
async function ensurePlaces() {
  const old = { 'place-work': ['Ish', 'Работа'], 'place-gym': ['Sport zal', 'Спортзал'], 'place-meet': ['Uchrashuv', 'Встреча'], 'place-shop': ['Do‘kon', 'Магазин'], 'place-family': ['Oila bilan vaqt', 'Время с семьёй'], 'place-personal': ['Shaxsiy ishlar', 'Личные дела'] };
  const ren = Object.entries(old).filter(([id, [u]]) => (Store.places.get(id) || {}).name === u).map(([id, [, r]]) => ['place', Object.assign(clone(Store.places.get(id)), { name: r })]);
  if (ren.length) await Store.saveMany(ren);
  if (Store.places.size || Store.recs.has('place-work')) return;
  const def = [['place-work', 'Работа', 'work'], ['place-gym', 'Спортзал', 'gym'], ['place-meet', 'Встреча', 'meet'], ['place-shop', 'Магазин', 'shop'], ['place-family', 'Время с семьёй', 'family'], ['place-personal', 'Личные дела', 'personal']];
  await Store.saveMany(def.map(([id, name, type], i) => ['place', { id, name, type, address: '', mapUrl: '', note: '', order: i }]));
}
function onboard() {
  const sh = openSheet({ title: 'Добро пожаловать в MY LIFE', body: `<form class="form" id="ob">
    <p style="margin:0;color:var(--ink2)">Планы на день, календарь на неделю, задачи, места и напоминания — всё в одном месте. Часовой пояс: <b>Asia/Almaty</b>.</p>
    <label class="fld"><span>Ваше имя</span><input class="inp" name="name" value="${esc(prefs.name || '')}" placeholder="Например: Мурод" autocomplete="given-name" autofocus></label>
    <label class="switch"><input type="checkbox" name="sample" ${Store.plans.size ? '' : 'checked'}><span class="tr"></span>Начать с демо-планов</label>
  </form>`, foot: `<span class="sp"></span><button class="btn pri lg" type="submit" form="ob">Начать</button>` });
  const f = $('#ob', sh);
  const finish = async () => { const fd = Object.fromEntries(new FormData(f)); prefs.onboarded = true; if (fd.name && fd.name.trim()) { prefs.name = fd.name.trim(); await Store.save('meta', { id: 'profile', name: prefs.name }); } savePrefs(); closeSheet(); if (fd.sample) await addSample(false); render(); };
  f.onsubmit = e => { e.preventDefault(); finish(); };
  sh.querySelector('[data-act=close]').onclick = e => { e.stopPropagation(); prefs.onboarded = true; savePrefs(); closeSheet(); };
}
async function addSample(notify) {
  const t = today(), ws = weekStart(t), n = now().min;
  const at = (d, h) => ({ date: d, start: h });
  const P = (o) => ['plan', Object.assign({ priority: 'mid', category: 'personal', remind: 10, repeat: 'none', skip: [], doneDates: [], done: false, pinned: false, note: '', location: '', address: '', placeId: '', end: '' }, o)];
  const nextH = mh(Math.min(Math.ceil((n + 30) / 30) * 30, 21 * 60));
  const list = [
    P({ title: 'Утренняя пробежка', category: 'sport', start: '07:00', end: '07:40', date: ws, repeat: 'weekdays', placeId: 'place-gym', location: 'Спортзал', priority: 'mid', remind: 10 }),
    P({ title: 'Работа: планёрка', category: 'work', ...at(t, '10:00'), end: '11:00', placeId: 'place-work', location: 'Работа', priority: 'high', pinned: true, note: 'Подготовить недельный отчёт' }),
    P({ title: 'Обед', category: 'personal', ...at(t, '13:00'), end: '13:45', remind: null }),
    P({ title: 'Встреча с клиентом', category: 'meet', date: t, start: nextH, end: mh(hm(nextH) + 60), location: 'Coffee Boom, Достык', address: 'Алматы, пр. Достык 85', priority: 'high', remind: 30 }),
    P({ title: 'Покупка продуктов', category: 'shop', date: t, start: '19:00', end: '19:40', placeId: 'place-shop', location: 'Магазин', priority: 'low' }),
    P({ title: 'Чтение — 30 минут', category: 'study', date: ws, start: '22:00', end: '22:30', repeat: 'daily', priority: 'low', remind: null }),
    P({ title: 'Ужин с родителями', category: 'family', date: addDays(t, 1), start: '19:00', end: '21:00', placeId: 'place-family', location: 'Время с семьёй', priority: 'high', remind: 60 }),
    P({ title: 'Приём у стоматолога', category: 'health', date: addDays(t, 2), start: '16:00', end: '16:45', address: 'Алматы, пр. Абая 52', remind: 60, priority: 'high' }),
    P({ title: 'Презентация проекта', category: 'work', date: addDays(t, 3), start: '15:00', end: '16:30', placeId: 'place-work', location: 'Работа', priority: 'high', pinned: true }),
    P({ title: 'Оплатить коммунальные', category: 'personal', date: addDays(t, 1), start: '', remind: null }),
    P({ title: 'Сдать отчёт', category: 'work', date: addDays(t, -1), start: '17:00', end: '18:00', done: true }),
    P({ title: 'Спортзал', category: 'sport', date: addDays(t, -1), start: '19:00', end: '20:00', done: false }),
    P({ title: 'Проверить бюджет на месяц', category: 'personal', date: addDays(t, -2), start: '20:00', end: '20:30', repeat: 'monthly', remind: 60 })
  ];
  for (let i = 3; i <= 12; i++) { const d = addDays(t, -i); list.push(P({ title: ['Код-ревью', 'Звонок клиенту', 'Отчёт', 'Спортзал', 'Покупки'][i % 5], category: ['work', 'meet', 'work', 'sport', 'shop'][i % 5], date: d, start: mh(9 * 60 + (i % 4) * 120), end: mh(10 * 60 + (i % 4) * 120), done: i % 3 !== 0 })); }
  // takrorlanuvchilarning o‘tgan kunlarini qisman bajarilgan qilish
  const run = list[0][1]; run.doneDates = []; for (let i = 1; i <= 14; i++) { const d = addDays(t, -i); if (d >= ws && dow(d) < 5 && i % 3) run.doneDates.push(d); }
  const tasks = [
    { title: 'Сделать копию паспорта', bucket: 'today', deadline: t, priority: 'high' },
    { title: 'Записаться к врачу', bucket: 'today', deadline: '', priority: 'mid' },
    { title: 'Выбрать подарок маме на день рождения', bucket: 'week', deadline: addDays(t, 4), priority: 'high' },
    { title: 'Записаться на курсы английского', bucket: 'later', deadline: '', priority: 'low' },
    { title: 'Пройти техосмотр машины', bucket: 'later', deadline: addDays(t, 20), priority: 'mid' },
    { title: 'Оплатить аренду квартиры', bucket: 'today', deadline: addDays(t, -1), priority: 'high' },
    { title: 'Купить книгу', bucket: 'week', deadline: '', priority: 'low', done: true, doneAt: Date.now() - 3600e3 }
  ].map(x => ['task', Object.assign({ note: '', done: false, created: Date.now() }, x)]);
  await ensurePlaces();
  const pl = Store.places.get('place-work'); if (pl && !pl.address) await Store.save('place', Object.assign(clone(pl), { address: 'Алматы, пр. аль-Фараби 77/7, Esentai Tower' }), { silent: true });
  const gym = Store.places.get('place-gym'); if (gym && !gym.address) await Store.save('place', Object.assign(clone(gym), { address: 'Алматы, ул. Тимирязева 42' }), { silent: true });
  await Store.saveMany([...list, ...tasks]);
  if (notify) toast('Демо-данные добавлены', { icon: 'sparkles' });
}

/* ---------------- Ishga tushirish ---------------- */
Store.onChange(src => {
  if (src === 'sync') { updateSyncBadge(); if (S.route === 'settings' && !sheetEl) scheduleRender(); return; }
  if (!Drag.st) scheduleRender();
});
window.addEventListener('hashchange', () => { closeSheet(true); render(); });
let lastMin = now().min;
setInterval(() => {
  const n = now();
  const c = $('#clk'); if (c) { c.textContent = n.time; $('#clks').textContent = ':' + String(n.sec).padStart(2, '0'); }
  if (n.min !== lastMin) { lastMin = n.min; const ae = document.activeElement; if (!Drag.st && ['home', 'day', 'week'].includes(S.route) && !(ae && $('#view').contains(ae) && /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) render(); }
}, 1000);
setInterval(() => Rem.check(), 20000);
setInterval(() => Sync.run(), 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { Rem.check(); Sync.kick(100); render(); } });
addEventListener('online', () => { $('#offline').hidden = true; Sync.kick(100); });
addEventListener('offline', () => { $('#offline').hidden = false; Sync.setState(Cloud.user ? 'offline' : Sync.state); });
addEventListener('scroll', () => $('.top').classList.toggle('scrolled', scrollY > 8), { passive: true });
addEventListener('resize', (() => { let w = innerWidth, t; return () => { clearTimeout(t); t = setTimeout(() => { if (S.route === 'week' && !S.week.mode && (w >= 900) !== (innerWidth >= 900)) render(); w = innerWidth; }, 150); }; })());

async function boot() {
  Rem.load();
  $('#offline').hidden = navigator.onLine;
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw', e));
    navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.url) location.hash = e.data.url.replace(/^.*#/, '#'); });
  }
  Cloud.init();
  if (Cloud.enabled) {
    Cloud.sb.auth.onAuthStateChange((ev) => {
      if (ev === 'PASSWORD_RECOVERY') {
        const sh = openSheet({ title: 'Новый пароль', body: `<form class="form" id="np"><label class="fld"><span>Новый пароль</span><input class="inp" type="password" name="p" minlength="6" required autocomplete="new-password"></label></form>`, foot: `<span class="sp"></span><button class="btn pri" type="submit" form="np">Сохранить</button>` });
        $('#np', sh).onsubmit = async e => { e.preventDefault(); const { error } = await Cloud.sb.auth.updateUser({ password: e.target.p.value }); toast(error ? error.message : 'Пароль обновлён'); if (!error) closeSheet(); };
      }
      if (ev === 'SIGNED_OUT' && APP.scope !== 'local') { location.reload(); }
    });
    let u = null; try { u = await Cloud.session(); } catch (e) { console.warn(e); }
    if (u) return openScope(u.id);
    if (localStorage.getItem('mylife:localmode') === '1') return openScope('local');
    return showAuth('in');
  }
  return openScope('local');
}
APP.debug = { Store, Rem, Sync, render, S, addSample };
boot().then(() => Rem.check()).catch(e => { console.error(e); $('#view').innerHTML = `<div class="card"><div class="empty"><b>Ошибка загрузки приложения</b><p>${esc(e.message)}</p></div></div>`; });
})();
