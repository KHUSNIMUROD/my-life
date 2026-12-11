/* MY LIFE — представления (render). */
(function () {
'use strict';
const { esc, ic, cat, CATS, PRIO, REPEAT, ptype, PLACE_TYPES, mapLink, gisLink, Store, Cloud, Sync, now, today, addDays, dow, weekStart, diffDays, hm, mh, durTxt, dateFull, dateLong, dateShort, relDay, relMin, WD, WD_S, MONTHS, MONTHS_C, D,
  plansOn, plansRange, endMin, freeSlots, freeTotal, taskBucket, overdue } = ML;
const V = {};
const prefs = () => window.APP.prefs;

/* ---------- общие части ---------- */
function timeTxt(o) { if (!o.p.start) return 'Весь день'; return o.p.end ? `${o.p.start}–${o.p.end}` : o.p.start; }
function placeName(p) { const pl = p.placeId && Store.places.get(p.placeId); return p.location || (pl && pl.name) || ''; }
function prioBadge(pr) { return pr === 'high' ? `<span class="badge b-high">${ic('flag', 'sm')}Высокая</span>` : pr === 'mid' ? '<span class="badge b-mid">Средняя</span>' : ''; }
function planItem(o, opt = {}) {
  const c = cat(o.p.category), n = now();
  const past = o.date < n.date || (o.date === n.date && endMin(o) != null && endMin(o) < n.min);
  const place = placeName(o.p);
  const meta = [];
  if (!opt.noTime) meta.push(`<span class="num">${ic('clock')}${opt.showDate ? esc(relDay(o.date)) + ' · ' : ''}${timeTxt(o)}</span>`);
  if (place) meta.push(`<span>${ic('map-pin')}${esc(place)}</span>`);
  meta.push(`<span class="badge b-cat" style="--c:${c.color}">${esc(c.name)}</span>`);
  const pb = prioBadge(o.p.priority); if (pb) meta.push(pb);
  const flags = [];
  if (o.p.pinned) flags.push(`<span class="pinned" title="Важное (закреплено)">${ic('pin')}</span>`);
  if (o.rep) flags.push(`<span title="${esc(REPEAT[o.p.repeat])}">${ic('repeat')}</span>`);
  if (o.p.remind != null && o.p.start) flags.push(`<span title="Напоминание">${ic('bell')}</span>`);
  return `<div class="pi ${o.done ? 'done' : ''} ${past ? 'past' : ''} ${opt.compact ? 'compact' : ''}" style="--c:${c.color};animation-delay:${Math.min(opt.i || 0, 12) * 30}ms" data-k="${esc(o.key)}" data-drag="${opt.drag ? 1 : ''}">
    <button class="ck ${o.done ? 'on' : ''}" data-act="done" data-k="${esc(o.key)}" aria-label="${o.done ? 'Отметить как невыполненное' : 'Отметить как выполненное'}" aria-pressed="${o.done}">${ic('check')}</button>
    <div class="body" data-act="open" data-k="${esc(o.key)}" role="button" tabindex="0">
      <div class="t">${esc(o.p.title)}</div>
      <div class="m">${meta.join('')}</div>
    </div>
    <div class="flags">${flags.join('')}</div>
  </div>`;
}
function empty(icon, title, text, btn) {
  return `<div class="empty"><div class="ei">${ic(icon, 'lg')}</div><b>${title}</b>${text ? `<p>${text}</p>` : ''}${btn || ''}</div>`;
}
function taskRow(t, i = 0) {
  const od = overdue(t);
  const m = [];
  if (t.deadline) m.push(`<span class="badge ${od ? 'b-over' : 'b-low'}">${ic('calendar', 'sm')}${od ? 'Просрочено · ' : ''}${esc(relDay(t.deadline))}</span>`);
  const pb = prioBadge(t.priority); if (pb) m.push(pb);
  if (t.note) m.push(`<span>${ic('book-open', 'sm')}</span>`);
  return `<div class="ti-row ${t.done ? 'done' : ''}" style="animation-delay:${Math.min(i, 12) * 25}ms">
    <button class="ck ${t.done ? 'on' : ''}" data-act="tdone" data-id="${t.id}" aria-label="${t.done ? 'Вернуть' : 'Выполнено'}" aria-pressed="${!!t.done}">${ic('check')}</button>
    <div class="body" data-act="topen" data-id="${t.id}" role="button" tabindex="0"><span class="t">${esc(t.title)}</span>${m.length ? `<span class="m">${m.join('')}</span>` : ''}</div>
    <button class="btn ghost ic sm" data-act="tdel" data-id="${t.id}" aria-label="Удалить">${ic('trash-2', 'sm')}</button>
  </div>`;
}
V.planItem = planItem;

/* ---------- Главная ---------- */
function greet(min) { return min < 5 * 60 ? 'Доброй ночи' : min < 12 * 60 ? 'Доброе утро' : min < 18 * 60 ? 'Добрый день' : 'Добрый вечер'; }
function nextPlan() {
  const n = now();
  for (let i = 0; i < 14; i++) {
    const d = addDays(n.date, i);
    for (const o of plansOn(d)) {
      if (o.done) continue;
      if (i === 0) {
        if (o.s == null) continue;
        const e = endMin(o);
        if (e <= n.min) continue;
        return { o, live: o.s <= n.min };
      }
      return { o, live: false };
    }
  }
  return null;
}
V.home = function () {
  const n = now(), t = n.date, list = plansOn(t);
  const done = list.filter(o => o.done).length, total = list.length, left = total - done;
  const pct = total ? Math.round(done / total * 100) : 0;
  const C = 2 * Math.PI * 52, off = C * (1 - pct / 100);
  const tmr = plansOn(addDays(t, 1));
  const nx = nextPlan();
  const tasksToday = [...Store.tasks.values()].filter(x => taskBucket(x) === 'today').sort((a, b) => (a.deadline || '9') < (b.deadline || '9') ? -1 : 1);
  const pinned = plansRange(t, addDays(t, 30)).filter(o => o.p.pinned && !o.done).slice(0, 4);
  const name = prefs().name;
  let progMsg = total === 0 ? 'На сегодня планов нет. Спланируйте свой день.' : pct === 100 ? 'Все планы выполнены. Отлично!' : `Осталось ${ML.pn(left, ['план', 'плана', 'планов'])}.`;
  let nextHtml;
  if (nx) {
    const o = nx.o, c = cat(o.p.category), place = placeName(o.p), addr = o.p.address || (o.p.placeId && (Store.places.get(o.p.placeId) || {}).address) || '';
    let when;
    if (nx.live) when = `<span class="when live">${ic('zap', 'sm')}Идёт сейчас${o.p.end ? ' · до ' + o.p.end : ''}</span>`;
    else if (o.date === t) when = `<span class="when">${ic('alarm-clock', 'sm')}${o.p.start} · ${relMin(o.s - n.min)}</span>`;
    else when = `<span class="when">${ic('calendar', 'sm')}${esc(relDay(o.date))}${o.p.start ? ' · ' + o.p.start : ''}</span>`;
    nextHtml = `<div class="card next" style="border-left-color:${c.color}">
      <div class="card-h" style="margin:0"><h2>Ближайший план</h2><span class="sp"></span><span class="badge b-cat" style="--c:${c.color}">${esc(c.name)}</span></div>
      ${when}
      <h3>${esc(o.p.title)}</h3>
      <div class="meta"><span class="num">${ic('clock', 'sm')}${timeTxt(o)}</span>${place ? `<span>${ic('map-pin', 'sm')}${esc(place)}</span>` : ''}${addr ? `<span>${ic('navigation', 'sm')}${esc(addr)}</span>` : ''}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn pri sm" data-act="done" data-k="${esc(o.key)}">${ic('check', 'sm')}Выполнено</button>
        <button class="btn sm" data-act="open" data-k="${esc(o.key)}">Подробнее</button>
        ${addr ? `<a class="btn sm" href="${esc(mapLink(addr))}" target="_blank" rel="noopener">${ic('map', 'sm')}Карта</a>` : ''}
      </div></div>`;
  } else {
    nextHtml = `<div class="card">${empty('sparkles', 'Ближайших планов нет', 'Следующие 2 недели свободны. Добавьте новый план.', `<button class="btn pri" data-act="new">${ic('plus', 'sm')}Добавить план</button>`)}</div>`;
  }
  return `
  <div class="hero">
    <div class="card hello">
      <div><div class="greet">${greet(n.min)}${name ? ', ' + esc(name) : ''}</div><h1>${esc(dateFull(t).split(', ')[0])}, ${esc(dateLong(t))}</h1></div>
      <div class="clock num"><b id="clk">${n.time}</b><span id="clks">:${String(n.sec).padStart(2, '0')}</span><small>${ic('map-pin', 'sm')} Алматы</small></div>
    </div>
    <div class="card prog">
      <div class="ring" role="img" aria-label="Прогресс дня ${pct}%">
        <svg viewBox="0 0 120 120"><circle class="bgc" cx="60" cy="60" r="52"/><circle class="fg ${pct === 100 ? 'full' : ''}" cx="60" cy="60" r="52" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}" data-off="${off.toFixed(1)}"/></svg>
        <div class="lbl"><div><b class="num">${pct}%</b><small>прогресс</small></div></div>
      </div>
      <div class="prog-t"><b>Выполнено ${done} из ${total}</b><p>${progMsg}</p></div>
    </div>
  </div>
  <div class="tiles">
    <a class="card tile" href="#day/${t}"><span class="ti" style="background:var(--pri-soft);color:var(--pri-text)">${ic('calendar-days')}</span><span class="tv num">${total}</span><span class="tl">Планов сегодня</span></a>
    <a class="card tile" href="#day/${t}"><span class="ti" style="background:var(--ok-soft);color:var(--ok)">${ic('circle-check')}</span><span class="tv num">${done}</span><span class="tl">Выполнено</span></a>
    <a class="card tile" href="#day/${t}"><span class="ti" style="background:var(--warn-soft);color:var(--warn)">${ic('hourglass')}</span><span class="tv num">${left}</span><span class="tl">Не выполнено</span></a>
    <a class="card tile" href="#week/${t}"><span class="ti" style="background:var(--card2);color:var(--ink2)">${ic('coffee')}</span><span class="tv num">${Math.round(freeTotal(t) / 6) / 10}<small style="font-size:15px;color:var(--mute)"> ч</small></span><span class="tl">Свободно сегодня</span></a>
  </div>
  <div class="dash">
    <div class="col">
      ${nextHtml}
      <div class="card">
        <div class="card-h"><h2>Планы на сегодня</h2><span class="sp"></span><a href="#day/${t}">План дня${ic('chevron-right', 'sm')}</a></div>
        ${list.length ? `<div class="plist">${list.map((o, i) => planItem(o, { i })).join('')}</div>` : empty('calendar-days', 'На сегодня планов нет', 'Начните планировать свой день.', `<button class="btn pri" data-act="new" data-date="${t}">${ic('plus', 'sm')}Добавить план</button>`)}
      </div>
    </div>
    <div class="col">
      <div class="card">
        <div class="card-h"><h2>${ic('sunrise')} Завтра</h2><span class="sp"></span><a href="#day/${addDays(t, 1)}">Открыть${ic('chevron-right', 'sm')}</a></div>
        ${tmr.length ? `<div class="daysum"><span>${ML.pn(tmr.length, ['план', 'плана', 'планов'])}</span>${tmr[0].p.start ? `<span>${ic('sunrise', 'sm')}Первый в ${tmr.find(o => o.p.start)?.p.start || ''}</span>` : ''}<span>${ic('coffee', 'sm')}Свободно ${durTxt(freeTotal(addDays(t, 1)))}</span></div>
          <div class="plist">${tmr.slice(0, 5).map((o, i) => planItem(o, { compact: true, i })).join('')}</div>${tmr.length > 5 ? `<a class="btn ghost sm" style="margin-top:8px" href="#day/${addDays(t, 1)}">Ещё ${tmr.length - 5}</a>` : ''}`
          : empty('sunrise', 'Завтра пока свободно', null, `<button class="btn sm" data-act="new" data-date="${addDays(t, 1)}">${ic('plus', 'sm')}План на завтра</button>`)}
      </div>
      ${pinned.length ? `<div class="card"><div class="card-h"><h2>${ic('pin')} Важные планы</h2></div><div class="plist">${pinned.map((o, i) => planItem(o, { compact: true, showDate: true, i })).join('')}</div></div>` : ''}
      <div class="card">
        <div class="card-h"><h2>${ic('list-checks')} Задачи на сегодня</h2><span class="sp"></span><a href="#tasks">Все${ic('chevron-right', 'sm')}</a></div>
        ${tasksToday.length ? `<div class="plist">${tasksToday.slice(0, 6).map(taskRow).join('')}</div>` : `<form class="qadd" data-form="qtask" style="margin:0"><input class="inp" name="title" placeholder="Добавить задачу на сегодня…" aria-label="Название задачи" autocomplete="off"><button class="btn pri ic" aria-label="Добавить">${ic('plus')}</button></form>`}
      </div>
    </div>
  </div>`;
};

/* ---------- План дня ---------- */
V.day = function (date, st) {
  const t = today(), ws = weekStart(date);
  let list = plansOn(date);
  const total = list.length, done = list.filter(o => o.done).length;
  if (st.f === 'open') list = list.filter(o => !o.done); else if (st.f === 'done') list = list.filter(o => o.done);
  if (st.cat) list = list.filter(o => (o.p.category || 'other') === st.cat);
  const strip = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(ws, i), n = plansOn(d).length;
    return `<a class="sd ${d === t ? 'today' : ''} ${d === date ? 'on' : ''}" href="#day/${d}" aria-label="${esc(dateFull(d))}" ${d === date ? 'aria-current="date"' : ''}><small>${WD_S[i]}</small><b class="num">${D(d).getUTCDate()}</b><span class="dots">${'<i></i>'.repeat(Math.min(n, 3))}</span></a>`;
  }).join('');
  const timed = list.filter(o => o.s != null), untimed = list.filter(o => o.s == null);
  const n = now(), isToday = date === t;
  let tl = '';
  const showFree = !st.f && !st.cat;
  let cur = 8 * 60, nowPlaced = !isToday;
  const gap = (a, b) => (showFree && b - a >= 30 && date >= t) ? `<div class="tl-row"><span></span><button class="gap" data-act="new" data-date="${date}" data-start="${mh(a)}" data-end="${mh(Math.min(b, a + 60))}">${ic('plus', 'sm')}Свободно · ${mh(a)}–${mh(b)} · ${durTxt(b - a)}</button></div>` : '';
  const nowRow = () => `<div class="nowline" aria-hidden="true"><span class="num">${n.time}</span><i></i></div>`;
  if (isToday) cur = Math.max(cur, Math.ceil(n.min / 15) * 15);
  timed.forEach((o, i) => {
    if (!nowPlaced && o.s > n.min) { tl += nowRow(); nowPlaced = true; }
    if (o.s > cur) tl += gap(cur, o.s);
    tl += `<div class="tl-row"><div class="tcol num">${o.p.start}${o.p.end ? `<small>${o.p.end}</small>` : ''}</div>${planItem(o, { noTime: true, i })}</div>`;
    cur = Math.max(cur, endMin(o));
  });
  if (!nowPlaced) tl += nowRow();
  if (timed.length || untimed.length) tl += gap(cur, 22 * 60);
  const catsUsed = [...new Set(plansOn(date).map(o => o.p.category || 'other'))];
  return `
  <div class="ph">
    <div><h1>${esc(relDay(date))}</h1><div class="sub">${esc(dateFull(date))}</div></div>
    <div class="acts">
      <button class="btn ic" data-act="go" data-to="#day/${addDays(date, -1)}" aria-label="Предыдущий день">${ic('chevron-left')}</button>
      <button class="btn" data-act="go" data-to="#day/${t}" ${isToday ? 'disabled' : ''}>Сегодня</button>
      <button class="btn ic" data-act="go" data-to="#day/${addDays(date, 1)}" aria-label="Следующий день">${ic('chevron-right')}</button>
      <label class="btn ic" aria-label="Выбрать дату" style="position:relative">${ic('calendar')}<input type="date" data-act-change="pickday" value="${date}" style="position:absolute;inset:0;opacity:0;cursor:pointer;width:100%"></label>
      <button class="btn" data-act="export" data-date="${date}" aria-label="Экспорт">${ic('download', 'sm')}<span class="lbl-d">Экспорт</span></button>
      <button class="btn pri dsk" data-act="new" data-date="${date}">${ic('plus', 'sm')}План</button>
    </div>
  </div>
  <div class="strip">${strip}</div>
  <div class="toolbar">
    <div class="seg" role="tablist" aria-label="Фильтр по статусу">
      <button class="${!st.f ? 'on' : ''}" data-act="dayf" data-f="">Все <span class="num faint">${total}</span></button>
      <button class="${st.f === 'open' ? 'on' : ''}" data-act="dayf" data-f="open">Осталось <span class="num faint">${total - done}</span></button>
      <button class="${st.f === 'done' ? 'on' : ''}" data-act="dayf" data-f="done">Выполнено <span class="num faint">${done}</span></button>
    </div>
    ${catsUsed.length > 1 ? `<div class="chips">${catsUsed.map(k => `<button class="chip ${st.cat === k ? 'on' : ''}" data-act="daycat" data-c="${k}"><span class="dot" style="background:${cat(k).color}"></span>${esc(cat(k).name)}</button>`).join('')}</div>` : ''}
  </div>
  ${total ? `<div class="daysum"><span>${ic('list-todo', 'sm')}${ML.pn(total, ['план', 'плана', 'планов'])}</span><span>${ic('circle-check', 'sm')}выполнено ${done}</span><span>${ic('coffee', 'sm')}Свободно: ${durTxt(freeTotal(date))}</span></div>` : ''}
  ${untimed.length ? `<div class="sec-t">Весь день <span class="c">${untimed.length}</span></div><div class="plist">${untimed.map((o, i) => planItem(o, { i })).join('')}</div>` : ''}
  ${timed.length || untimed.length ? `${timed.length ? `<div class="sec-t">Расписание <span class="c">${timed.length}</span></div>` : ''}<div class="tl">${tl}</div>` :
    `<div class="card">${empty(st.f || st.cat ? 'search' : 'calendar-days', st.f || st.cat ? 'Подходящих планов нет' : 'На этот день планов нет', st.f || st.cat ? 'Попробуйте изменить фильтр.' : 'Добавьте план — со временем, местом и напоминанием.', st.f || st.cat ? '' : `<button class="btn pri" data-act="new" data-date="${date}">${ic('plus', 'sm')}Добавить план</button>`)}</div>`}
  `;
};

/* ---------- Неделя ---------- */
function lanes(list) {
  const ev = list.map(o => ({ o, s: o.s, e: Math.max(endMin(o), o.s + 20) })).sort((a, b) => a.s - b.s || b.e - a.e);
  let cluster = [], clEnd = -1; const out = [];
  const flush = () => { const lanesEnd = []; cluster.forEach(x => { let l = lanesEnd.findIndex(e => e <= x.s); if (l < 0) { l = lanesEnd.length; lanesEnd.push(0); } lanesEnd[l] = x.e; x.lane = l; }); cluster.forEach(x => { x.n = lanesEnd.length; out.push(x); }); cluster = []; };
  ev.forEach(x => { if (x.s >= clEnd && cluster.length) flush(); cluster.push(x); clEnd = Math.max(clEnd, x.e); });
  if (cluster.length) flush();
  return out;
}
V.week = function (date, st) {
  const ws = weekStart(date), we = addDays(ws, 6), t = today(), n = now();
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const per = days.map(d => plansOn(d));
  const a = D(ws), b = D(we);
  const title = a.getUTCMonth() === b.getUTCMonth() ? `${a.getUTCDate()}–${b.getUTCDate()} ${MONTHS[b.getUTCMonth()]} ${b.getUTCFullYear()}` : `${a.getUTCDate()} ${MONTHS[a.getUTCMonth()]} – ${b.getUTCDate()} ${MONTHS[b.getUTCMonth()]} ${b.getUTCFullYear()}`;
  const total = per.reduce((s, l) => s + l.length, 0), done = per.reduce((s, l) => s + l.filter(o => o.done).length, 0);
  const mode = st.mode || (window.innerWidth >= 900 ? 'grid' : 'list');
  const head = `
  <div class="ph"><div><h1>Неделя</h1><div class="sub">${esc(title)} · ${ML.pn(total, ['план', 'плана', 'планов'])}, выполнено ${done}</div></div>
    <div class="acts">
      <button class="btn ic" data-act="go" data-to="#week/${addDays(ws, -7)}" aria-label="Предыдущая неделя">${ic('chevron-left')}</button>
      <button class="btn" data-act="go" data-to="#week/${t}" ${ws === weekStart(t) ? 'disabled' : ''}>Эта неделя</button>
      <button class="btn ic" data-act="go" data-to="#week/${addDays(ws, 7)}" aria-label="Следующая неделя">${ic('chevron-right')}</button>
      <div class="seg" aria-label="Вид"><button class="${mode === 'grid' ? 'on' : ''}" data-act="wmode" data-m="grid">${ic('layout-grid', 'sm')}Сетка</button><button class="${mode === 'list' ? 'on' : ''}" data-act="wmode" data-m="list">${ic('list-todo', 'sm')}Список</button></div>
      <button class="btn pri dsk" data-act="new" data-date="${days.includes(t) ? t : ws}">${ic('plus', 'sm')}План</button>
    </div></div>`;
  if (mode === 'list') {
    return head + `<p class="mute" style="margin:-8px 0 14px;font-size:13px">${ic('move', 'sm')} Чтобы перенести план на другой день, нажмите и удерживайте его, затем перетащите — или откройте план и выберите «Перенести».</p>
    <div class="wlist">${days.map((d, i) => {
      const l = per[i], fs = d >= t ? freeSlots(d) : [];
      return `<section class="wday ${d === t ? 'today' : ''}" data-drop="${d}">
        <div class="wday-h"><div class="dn"><small>${WD_S[i]}</small><b class="num">${D(d).getUTCDate()}</b></div>
          <div class="info"><b>${WD[i]}${d === t ? ' · Сегодня' : ''}</b><small>${l.length ? `${ML.pn(l.length, ['план', 'плана', 'планов'])} · выполнено ${l.filter(o => o.done).length}` : 'Планов нет'}${d >= t ? ` · свободно ${durTxt(fs.reduce((s, [x, y]) => s + y - x, 0))}` : ''}</small></div>
          <button class="btn ghost ic sm" data-act="new" data-date="${d}" aria-label="Добавить план: ${WD[i]}">${ic('plus', 'sm')}</button></div>
        ${l.length ? `<div class="plist">${l.map((o, j) => planItem(o, { compact: true, drag: true, i: j })).join('')}</div>` : ''}
        ${fs.length ? `<div class="freeline">${fs.slice(0, 4).map(([x, y]) => `<button class="fs" data-act="new" data-date="${d}" data-start="${mh(x)}" data-end="${mh(Math.min(y, x + 60))}">${ic('coffee', 'sm')}${mh(x)}–${mh(y)}</button>`).join('')}</div>` : ''}
      </section>`;
    }).join('')}</div>`;
  }
  // grid
  let H0 = 7, H1 = 22;
  per.flat().forEach(o => { if (o.s != null) { H0 = Math.min(H0, Math.floor(o.s / 60)); H1 = Math.max(H1, Math.ceil(endMin(o) / 60)); } });
  H1 = Math.min(H1, 24);
  const hh = 48;
  let html = `<div class="wgrid" id="wgrid" style="--hh:${hh}px" data-h0="${H0}" data-hh="${hh}"><div class="corner"></div>`;
  days.forEach((d, i) => { const fr = d >= t ? freeTotal(d) : 0; html += `<div class="hd ${d === t ? 'today' : ''}" data-act="go" data-to="#day/${d}" title="${esc(dateFull(d))}"><small>${WD_S[i]}</small><b class="num">${D(d).getUTCDate()}</b><span class="free">${d >= t ? 'свободно ' + Math.round(fr / 6) / 10 + ' ч' : ML.pn(per[i].length, ['план', 'плана', 'планов'])}</span></div>`; });
  html += `<div class="adl">день</div>`;
  days.forEach((d, i) => { html += `<div class="ad" data-drop="${d}">${per[i].filter(o => o.s == null).map(o => `<div class="ev adev ${o.done ? 'done' : ''}" style="--c:${cat(o.p.category).color}" data-k="${esc(o.key)}" data-ev="1"><b>${esc(o.p.title)}</b></div>`).join('')}</div>`; });
  html += `<div class="hours">${Array.from({ length: H1 - H0 }, (_, i) => `<div class="hl num">${i ? String(H0 + i).padStart(2, '0') + ':00' : ''}</div>`).join('')}</div>`;
  days.forEach((d, i) => {
    html += `<div class="dcol ${d === t ? 'today' : ''}" data-col="${d}" style="height:${(H1 - H0) * hh}px">`;
    lanes(per[i].filter(o => o.s != null)).forEach(x => {
      const o = x.o, top = (x.s - H0 * 60) / 60 * hh, h = Math.max(22, (x.e - x.s) / 60 * hh - 2), w = 100 / x.n;
      html += `<div class="ev ${o.done ? 'done' : ''}" style="--c:${cat(o.p.category).color};top:${top}px;height:${h}px;left:calc(${x.lane * w}% + 3px);right:auto;width:calc(${w}% - 6px)" data-k="${esc(o.key)}" data-ev="1" title="${esc(o.p.title)} · ${timeTxt(o)}"><b>${o.p.pinned ? '★ ' : ''}${esc(o.p.title)}</b>${h > 34 ? `<span class="num">${timeTxt(o)}</span>` : ''}</div>`;
    });
    if (d === t && n.min >= H0 * 60 && n.min <= H1 * 60) html += `<div class="wnow" style="top:${(n.min - H0 * 60) / 60 * hh}px"></div>`;
    html += `</div>`;
  });
  html += `</div>`;
  return head + `<p class="mute" style="margin:-8px 0 14px;font-size:13px">${ic('move', 'sm')} Перетащите план мышью на другой день или время. Нажмите на пустое место — новый план.</p>` + html;
};

/* ---------- Задачи ---------- */
V.tasks = function (st) {
  const all = [...Store.tasks.values()];
  const g = { today: [], week: [], later: [], done: [] };
  all.forEach(t => g[taskBucket(t)].push(t));
  const srt = (a, b) => (overdue(b) - overdue(a)) || ((a.deadline || '9999') < (b.deadline || '9999') ? -1 : (a.deadline || '9999') > (b.deadline || '9999') ? 1 : 0) || (ML.PRIO_W[a.priority] ?? 1) - (ML.PRIO_W[b.priority] ?? 1);
  g.today.sort(srt); g.week.sort(srt); g.later.sort(srt); g.done.sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const grp = (k, title, icon, sub) => `<section class="card tgroup"><div class="card-h"><h2>${ic(icon)} ${title}</h2><span class="badge b-low num">${g[k].length}</span><span class="sp"></span>${k !== 'done' ? `<button class="btn ghost ic sm" data-act="tnew" data-b="${k}" aria-label="${title}: добавить задачу">${ic('plus', 'sm')}</button>` : ''}</div>
    ${g[k].length ? `<div class="list">${g[k].slice(0, k === 'done' ? 30 : 500).map(taskRow).join('')}</div>` : `<p class="mute" style="margin:0;font-size:14px">${sub}</p>`}</section>`;
  return `<div class="ph"><div><h1>Задачи</h1><div class="sub">Активных: ${g.today.length + g.week.length + g.later.length} · выполнено: ${g.done.length}</div></div>
    <div class="acts"><button class="btn pri" data-act="tnew" data-b="today">${ic('plus', 'sm')}Задача</button></div></div>
  <form class="qadd" data-form="qtask">
    <input class="inp" name="title" placeholder="Быстрая задача: например, «Оплатить коммуналку»" aria-label="Название задачи" autocomplete="off" required>
    <select class="inp" name="bucket" aria-label="Когда" style="flex:0 0 150px"><option value="today">Сегодня</option><option value="week">На этой неделе</option><option value="later">Позже</option></select>
    <input class="inp" type="date" name="deadline" aria-label="Deadline" style="flex:0 0 170px">
    <button class="btn pri" type="submit">${ic('plus', 'sm')}Добавить</button>
  </form>
  <div class="tgroups">
    ${grp('today', 'Сделать сегодня', 'sun', 'На сегодня задач нет.')}
    ${grp('week', 'На этой неделе', 'calendar-range', 'На этой неделе задач нет.')}
    ${grp('later', 'Позже', 'inbox', 'Здесь задачи на потом.')}
    ${grp('done', 'Выполнено', 'circle-check', 'Выполненных задач пока нет.')}
  </div>`;
};

/* ---------- Места ---------- */
V.places = function () {
  const list = [...Store.places.values()].sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name));
  const t = today(), up = plansRange(t, addDays(t, 30));
  return `<div class="ph"><div><h1>Места</h1><div class="sub">Места, где вы часто бываете — с адресом и ссылкой на карту</div></div>
    <div class="acts"><button class="btn pri" data-act="pnew">${ic('plus', 'sm')}Добавить место</button></div></div>
  ${list.length ? `<div class="places">${list.map((p, i) => {
    const ty = ptype(p.type), c = cat(ty.cat).color, cnt = up.filter(o => o.p.placeId === p.id && !o.done).length, link = mapLink(p.address, p.mapUrl);
    return `<article class="card place" style="--c:${c};animation-delay:${i * 30}ms">
      <div class="pt"><span class="pic">${ic(ty.icon)}</span><div style="flex:1"><h3>${esc(p.name)}</h3><small class="mute">${esc(ty.name)}${cnt ? ` · ${ML.pn(cnt, ['план', 'плана', 'планов'])}` : ''}</small></div>
        <button class="btn ghost ic sm" data-act="pedit" data-id="${p.id}" aria-label="Редактировать">${ic('pencil', 'sm')}</button></div>
      <div class="addr">${ic('map-pin', 'sm')}<span>${p.address ? esc(p.address) : '<span class="faint">Адрес не указан</span>'}</span></div>
      ${p.note ? `<div class="mute" style="font-size:13px">${esc(p.note)}</div>` : ''}
      <div class="acts">
        ${link ? `<a class="btn sm" href="${esc(link)}" target="_blank" rel="noopener">${ic('map', 'sm')}Карта</a>` : `<button class="btn sm" data-act="pedit" data-id="${p.id}">${ic('map-pin', 'sm')}Добавить адрес</button>`}
        ${p.address ? `<a class="btn sm" href="${esc(gisLink(p.address))}" target="_blank" rel="noopener">${ic('navigation', 'sm')}2GIS</a>` : ''}
        <button class="btn sm" data-act="new" data-place="${p.id}">${ic('plus', 'sm')}План</button>
      </div></article>`;
  }).join('')}</div>` : `<div class="card">${empty('map-pin', 'Мест пока нет', 'Добавьте работу, спортзал, магазин и другие места — при создании плана они выбираются в одно касание.', `<button class="btn pri" data-act="pnew">${ic('plus', 'sm')}Добавить место</button>`)}</div>`}`;
};

/* ---------- Поиск ---------- */
V.search = function (st) {
  const t = today();
  const from = st.from || addDays(t, -30), to = st.to || addDays(t, 90);
  const q = (st.q || '').trim().toLowerCase();
  let res = [];
  const active = q || st.cat || st.status || st.prio || st.from || st.to;
  if (active && from <= to && ML.diffDays(from, to) <= 800) {
    res = plansRange(from, to).filter(o => {
      if (st.cat && (o.p.category || 'other') !== st.cat) return false;
      if (st.prio && o.p.priority !== st.prio) return false;
      if (st.status === 'done' && !o.done) return false;
      if (st.status === 'open' && o.done) return false;
      if (st.status === 'pinned' && !o.p.pinned) return false;
      if (q) { const h = [o.p.title, o.p.note, o.p.location, o.p.address, placeName(o.p), cat(o.p.category).name].join(' ').toLowerCase(); if (!h.includes(q)) return false; }
      return true;
    });
  }
  const tasks = q ? [...Store.tasks.values()].filter(x => (x.title + ' ' + (x.note || '')).toLowerCase().includes(q)) : [];
  let body = '';
  if (!active) body = `<div class="card">${empty('search', 'Поиск по планам', 'Ищите по названию, месту, адресу или заметке. Фильтруйте по периоду, категории и статусу.')}</div>`;
  else if (!res.length && !tasks.length) body = `<div class="card">${empty('search', 'Ничего не найдено', 'Попробуйте другое слово или более широкий период.')}</div>`;
  else {
    let last = '';
    body = `<p class="mute" style="font-size:13px;font-weight:600">Найдено: ${ML.pn(res.length, ['план', 'плана', 'планов'])}${tasks.length ? `, ${ML.pn(tasks.length, ['задача', 'задачи', 'задач'])}` : ''}</p><div class="plist">`;
    res.slice(0, 300).forEach((o, i) => { if (o.date !== last) { last = o.date; body += `<div class="sec-t">${esc(relDay(o.date))} · ${esc(dateLong(o.date))}</div>`; } body += planItem(o, { i }); });
    body += '</div>';
    if (tasks.length) body += `<div class="sec-t">Задачи</div><div class="plist">${tasks.map(taskRow).join('')}</div>`;
  }
  return `<div class="ph"><div><h1>Поиск</h1><div class="sub">По планам и задачам</div></div></div>
  <form class="card form" data-form="search" style="margin-bottom:16px">
    <div class="searchbox">${ic('search')}<input class="inp" type="search" name="q" value="${esc(st.q || '')}" placeholder="Например: спорт, встреча, Абая…" aria-label="Поиск" autocomplete="off" id="sq"></div>
    <div class="grid g4" style="gap:10px">
      <label class="fld"><span>С даты</span><input class="inp" type="date" name="from" value="${esc(st.from || '')}"></label>
      <label class="fld"><span>По дату</span><input class="inp" type="date" name="to" value="${esc(st.to || '')}"></label>
      <label class="fld"><span>Категория</span><select class="inp" name="cat"><option value="">Все</option>${Object.entries(CATS).map(([k, c]) => `<option value="${k}" ${st.cat === k ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="fld"><span>Статус</span><select class="inp" name="status"><option value="">Все</option><option value="open" ${st.status === 'open' ? 'selected' : ''}>Не выполнено</option><option value="done" ${st.status === 'done' ? 'selected' : ''}>Выполнено</option><option value="pinned" ${st.status === 'pinned' ? 'selected' : ''}>Важные (закреплённые)</option></select></label>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="mute" style="font-size:13px">Быстро:</span>
      <button type="button" class="chip" data-act="srange" data-r="today">Сегодня</button><button type="button" class="chip" data-act="srange" data-r="week">Эта неделя</button><button type="button" class="chip" data-act="srange" data-r="month">Этот месяц</button><button type="button" class="chip" data-act="srange" data-r="past">Прошлые 30 дней</button><button type="button" class="chip" data-act="srange" data-r="clear">Сбросить</button></div>
  </form>${body}`;
};

/* ---------- Статистика ---------- */
V.stats = function () {
  const t = today();
  const pastRange = (n) => { let tot = 0, dn = 0; for (let i = 0; i < n; i++) { const l = plansOn(addDays(t, -i)); tot += l.length; dn += l.filter(o => o.done).length; } return { tot, dn }; };
  const w = pastRange(7), m = pastRange(30);
  const missed = []; for (let i = 1; i <= 14; i++) plansOn(addDays(t, -i)).forEach(o => { if (!o.done) missed.push(o); });
  let streak = 0; for (let i = 0; i < 365; i++) { const l = plansOn(addDays(t, -i)); if (!l.length) { if (i === 0) continue; break; } if (l.every(o => o.done)) streak++; else { if (i === 0) continue; break; } }
  const tOver = [...Store.tasks.values()].filter(x => overdue(x)).length;
  const tDoneW = [...Store.tasks.values()].filter(x => x.done && x.doneAt && x.doneAt >= ML.localToTs(addDays(t, -6))).length;
  return `<div class="ph"><div><h1>Статистика</h1><div class="sub">Ваша продуктивность в графиках</div></div></div>
  <div class="kpis">
    <div class="card kpi"><div class="tv num">${w.tot ? Math.round(w.dn / w.tot * 100) : 0}%</div><div class="tl">Продуктивность за неделю</div></div>
    <div class="card kpi"><div class="tv num">${m.dn}</div><div class="tl">Выполнено планов за 30 дней</div></div>
    <div class="card kpi"><div class="tv num" style="color:${missed.length ? 'var(--bad)' : 'inherit'}">${missed.length + tOver}</div><div class="tl">Не выполнено (14 дней) + просроченные задачи</div></div>
    <div class="card kpi"><div class="tv num">${streak}<small style="font-size:14px;color:var(--mute)"> ${ML.pl(streak, ['день', 'дня', 'дней'])}</small></div><div class="tl">Дней подряд на 100% · задач за неделю: ${tDoneW}</div></div>
  </div>
  <div class="grid g2" style="margin-bottom:14px">
    <div class="card"><div class="card-h"><h2>Выполнено по дням</h2><span class="sp"></span><small class="mute">последние 14 дней</small></div><div class="chart"><canvas id="chDaily" role="img" aria-label="Выполненные и невыполненные планы по дням"></canvas></div></div>
    <div class="card"><div class="card-h"><h2>Продуктивность по неделям</h2><span class="sp"></span><small class="mute">последние 8 недель, %</small></div><div class="chart"><canvas id="chWeekly" role="img" aria-label="Продуктивность по неделям в процентах"></canvas></div></div>
    <div class="card"><div class="card-h"><h2>Выполнено планов по месяцам</h2><span class="sp"></span><small class="mute">последние 6 месяцев</small></div><div class="chart"><canvas id="chMonthly" role="img" aria-label="Выполненные планы по месяцам"></canvas></div></div>
    <div class="card"><div class="card-h"><h2>Время по категориям</h2><span class="sp"></span><small class="mute">последние 30 дней, часы</small></div><div class="chart"><canvas id="chCats" role="img" aria-label="Время по категориям"></canvas></div><div id="catLegend" class="chips" style="flex-wrap:wrap;margin-top:10px"></div></div>
  </div>
  <div class="card"><div class="card-h"><h2>${ic('circle-alert')} Невыполненные планы</h2><span class="badge b-low num">${missed.length}</span><span class="sp"></span><small class="mute">последние 14 дней</small></div>
    ${missed.length ? `<div class="plist">${missed.slice(0, 20).map((o, i) => `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center">${planItem(o, { showDate: true, i })}<button class="btn sm" data-act="totoday" data-k="${esc(o.key)}" title="Перенести на сегодня">${ic('arrow-right-left', 'sm')}На сегодня</button></div>`).join('')}</div>` : empty('circle-check', 'Всё выполнено', 'За последние 14 дней невыполненных планов нет.')}
  </div>`;
};
V.statsData = function () {
  const t = today();
  const daily = { labels: [], done: [], open: [] };
  for (let i = 13; i >= 0; i--) { const d = addDays(t, -i), l = plansOn(d); daily.labels.push(i === 0 ? 'Сегодня' : WD_S[dow(d)] + ' ' + D(d).getUTCDate()); daily.done.push(l.filter(o => o.done).length); daily.open.push(l.filter(o => !o.done).length); }
  const weekly = { labels: [], pct: [] }; const ws = weekStart(t);
  for (let i = 7; i >= 0; i--) { const s = addDays(ws, -7 * i); const e = i === 0 ? t : addDays(s, 6); const l = plansRange(s, e); weekly.labels.push(dateShort(s)); weekly.pct.push(l.length ? Math.round(l.filter(o => o.done).length / l.length * 100) : 0); }
  const monthly = { labels: [], done: [], total: [] };
  for (let i = 5; i >= 0; i--) { const s = ML.addMonths(t.slice(0, 8) + '01', -i); const dd = D(s); const e0 = ML.ds(new Date(Date.UTC(dd.getUTCFullYear(), dd.getUTCMonth() + 1, 0))); const e = e0 > t ? t : e0; const l = plansRange(s, e); monthly.labels.push(MONTHS_C[dd.getUTCMonth()].slice(0, 3)); monthly.done.push(l.filter(o => o.done).length); monthly.total.push(l.length); }
  const cats = {}; plansRange(addDays(t, -29), t).forEach(o => { if (o.s == null) return; const k = o.p.category || 'other'; cats[k] = (cats[k] || 0) + (endMin(o) - o.s); });
  const ck = Object.keys(cats).sort((a, b) => cats[b] - cats[a]);
  return { daily, weekly, monthly, cats: { keys: ck, labels: ck.map(k => cat(k).name), hours: ck.map(k => Math.round(cats[k] / 6) / 10), colors: ck.map(k => cat(k).color) } };
};

/* ---------- Настройки ---------- */
V.settings = function () {
  const p = prefs(), notif = 'Notification' in window ? Notification.permission : 'unsupported';
  const nTxt = { granted: 'Разрешены', denied: 'Заблокированы в браузере — разрешите в настройках сайта', default: 'Разрешение ещё не запрашивалось', unsupported: 'Этот браузер не поддерживает уведомления' }[notif];
  const cnt = { plan: Store.plans.size, task: Store.tasks.size, place: Store.places.size };
  let acc;
  if (Cloud.user) {
    const st = { ok: ['ok', 'cloud', 'Синхронизировано' + (Sync.last ? ' · ' + new Date(Sync.last).toLocaleTimeString('ru-RU', { timeZone: ML.TZ, hour: '2-digit', minute: '2-digit' }) : '')], sync: ['pri', 'refresh-cw', 'Синхронизация…'], error: ['warn', 'cloud-off', 'Ошибка: ' + (Sync.err || '')], offline: ['warn', 'cloud-off', 'Нет интернета — изменения отправятся позже'], off: ['pri', 'cloud', 'Подключение…'] }[Sync.state] || ['pri', 'cloud', ''];
    acc = `<div class="srow"><span class="ava">${esc((p.name || Cloud.user.email || '?')[0].toUpperCase())}</span><div class="sl"><b>${esc(p.name || 'Пользователь')}</b><small>${esc(Cloud.user.email || '')}</small></div><button class="btn" data-act="logout">${ic('log-out', 'sm')}Выйти</button></div>
      <div class="note ${st[0]}">${ic(st[1])}<span>${esc(st[2])}</span></div>
      <div class="srow"><div class="sl"><b>Синхронизировать сейчас</b><small>Данные хранятся в облачной базе и одинаковы на всех ваших устройствах.</small></div><button class="btn" data-act="syncnow">${ic('refresh-cw', 'sm')}Синхронизировать</button></div>`;
  } else if (Cloud.enabled) {
    acc = `<div class="note warn">${ic('cloud-off')}<span>Вы в локальном режиме. Войдите в аккаунт — данные будут храниться в облаке и совпадать на телефоне и компьютере.</span></div>
      <div class="srow"><div class="sl"><b>Вход в аккаунт</b><small>По email и паролю</small></div><button class="btn pri" data-act="login">${ic('log-in', 'sm')}Войти</button></div>`;
  } else {
    acc = `<div class="note">${ic('database')}<span>Данные хранятся в базе на этом устройстве (IndexedDB) и не пропадают после обновления страницы. Для входа и синхронизации между устройствами укажите ключи Supabase в файле <b>js/config.js</b> (инструкция в README).</span></div>`;
  }
  return `<div class="ph"><div><h1>Настройки</h1><div class="sub">Аккаунт, оформление, напоминания и резервная копия</div></div></div>
  <div class="set">
    <section class="card"><div class="card-h"><h2>${ic('user')} Аккаунт</h2></div>${acc}
      <div class="srow"><label class="sl" for="pname"><b>Ваше имя</b><small>Для приветствия на главной</small></label><input class="inp" id="pname" data-act-change="name" value="${esc(p.name || '')}" placeholder="Имя" style="max-width:220px" autocomplete="given-name"></div>
    </section>
    <section class="card"><div class="card-h"><h2>${ic('sun')} Оформление</h2></div>
      <div class="srow"><div class="sl"><b>Тема</b><small>Светлая, тёмная или как в системе</small></div>
        <div class="seg" role="radiogroup" aria-label="Тема">${[['light', 'sun', 'Светлая'], ['dark', 'moon', 'Тёмная'], ['system', 'monitor', 'Система']].map(([k, i, n]) => `<button role="radio" aria-checked="${p.theme === k}" class="${p.theme === k ? 'on' : ''}" data-act="theme" data-v="${k}">${ic(i, 'sm')}${n}</button>`).join('')}</div></div>
      <div class="srow"><div class="sl"><b>Часовой пояс</b><small>Все даты и время — в этом поясе</small></div><span class="badge b-low">Asia/Almaty (UTC+5)</span></div>
    </section>
    <section class="card"><div class="card-h"><h2>${ic('bell')} Напоминания</h2></div>
      <div class="srow"><div class="sl"><b>Уведомления браузера</b><small>${esc(nTxt)}</small></div>${notif === 'granted' ? `<button class="btn" data-act="testnotif">${ic('bell-ring', 'sm')}Проверить</button>` : notif === 'default' ? `<button class="btn pri" data-act="asknotif">${ic('bell', 'sm')}Включить</button>` : ''}</div>
      <div class="srow"><label class="sl" for="defrem"><b>Напоминание по умолчанию</b><small>Для новых планов</small></label><select class="inp" id="defrem" data-act-change="defrem" style="max-width:200px">${ML.REMIND.map(([v, n]) => `<option value="${v}" ${String(p.defRemind) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="note">${ic('info')}<span>Напоминания приходят, пока приложение открыто (или в фоне). На iPhone: Safari → «Поделиться» → «На экран „Домой“», затем разрешите уведомления в приложении.</span></div>
    </section>
    <section class="card"><div class="card-h"><h2>${ic('database')} Данные и резервная копия</h2></div>
      <div class="srow"><div class="sl"><b>В базе</b><small>Планов: ${cnt.plan} · задач: ${cnt.task} · мест: ${cnt.place}</small></div></div>
      <div class="srow"><div class="sl"><b>Резервная копия</b><small>Скачать все данные в JSON-файл</small></div><button class="btn" data-act="backup">${ic('download', 'sm')}Скачать</button></div>
      <div class="srow"><div class="sl"><b>Восстановить из копии</b><small>Выберите JSON-файл — данные будут добавлены</small></div><label class="btn">${ic('upload', 'sm')}Восстановить<input type="file" accept="application/json,.json" data-act-change="restore" hidden></label></div>
      <div class="srow"><div class="sl"><b>Экспорт планов на сегодня</b><small>PDF (печать) или Excel</small></div><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" data-act="pdf" data-date="${today()}">${ic('printer', 'sm')}PDF</button><button class="btn" data-act="xlsx" data-date="${today()}">${ic('file-spreadsheet', 'sm')}Excel</button></div></div>
      <div class="srow"><div class="sl"><b>Демо-данные</b><small>Добавит планы на эту неделю, чтобы опробовать приложение</small></div><button class="btn" data-act="sample">${ic('sparkles', 'sm')}Добавить</button></div>
      <div class="srow"><div class="sl"><b style="color:var(--bad)">Удалить все данные</b><small>Нельзя отменить — сначала сделайте копию</small></div><button class="btn danger" data-act="wipe">${ic('trash-2', 'sm')}Удалить</button></div>
    </section>
    <p class="faint" style="font-size:12px;text-align:center">MY LIFE · Personal Planner · v1.0</p>
  </div>`;
};

/* ---------- Ещё (мобильные) ---------- */
V.more = function () {
  const p = prefs();
  const row = (href, icon, title, sub) => `<a class="srow" href="${href}" style="text-decoration:none;color:inherit"><span class="ti" style="width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--card2);color:var(--ink2)">${ic(icon)}</span><span class="sl"><b>${title}</b><small>${sub}</small></span>${ic('chevron-right', 'faint')}</a>`;
  return `<div class="ph"><div><h1>Ещё</h1></div></div>
  <a class="userbox" href="#settings" style="margin-bottom:14px"><span class="ava">${esc((p.name || 'M')[0].toUpperCase())}</span><span style="flex:1"><b>${esc(p.name || 'Мой аккаунт')}</b><small>${Cloud.user ? ic('cloud', 'sm') + esc(Cloud.user.email) : ic('smartphone', 'sm') + 'Локальный режим'}</small></span>${ic('chevron-right', 'faint')}</a>
  <div class="card" style="padding:4px 16px">
    ${row('#search', 'search', 'Поиск', 'Поиск планов и задач, фильтр по датам')}
    ${row('#places', 'map-pin', 'Места', 'Адреса и ссылки на карту')}
    ${row('#stats', 'chart-column', 'Статистика', 'Графики и продуктивность')}
    ${row('#settings', 'settings', 'Настройки', 'Тема, напоминания, резервная копия')}
  </div>`;
};

/* ---------- Вход ---------- */
V.auth = function (mode = 'in', msg = '') {
  return `<div class="auth"><form class="card auth-card" data-form="auth" data-mode="${mode}" novalidate>
    <div class="brand"><span class="mk">${ic('calendar-days')}</span>MY LIFE</div>
    <p>${mode === 'up' ? 'Создайте аккаунт — ваши планы будут надёжно храниться в облаке.' : mode === 'reset' ? 'Мы отправим ссылку для сброса пароля на ваш email.' : 'Добро пожаловать в ваш личный планировщик.'}</p>
    ${msg ? `<div class="note ${msg.startsWith('!') ? 'warn' : 'ok'}">${ic(msg.startsWith('!') ? 'circle-alert' : 'circle-check')}<span>${esc(msg.replace(/^!/, ''))}</span></div>` : ''}
    ${mode === 'up' ? `<label class="fld"><span>Имя</span><input class="inp" name="name" autocomplete="given-name" required></label>` : ''}
    <label class="fld"><span>Email</span><input class="inp" type="email" name="email" autocomplete="email" inputmode="email" required></label>
    ${mode !== 'reset' ? `<label class="fld"><span>Пароль</span><div class="pwd"><input class="inp" type="password" name="password" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}" minlength="6" required><button type="button" data-act="pwd" aria-label="Показать пароль">${ic('eye')}</button></div>${mode === 'up' ? '<span class="hint">Минимум 6 символов</span>' : ''}</label>` : ''}
    <button class="btn pri lg" type="submit">${mode === 'up' ? 'Зарегистрироваться' : mode === 'reset' ? 'Отправить ссылку' : 'Войти'}</button>
    <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:14px">
      ${mode === 'in' ? `<a href="#" data-act="authmode" data-m="up">Создать аккаунт</a><a href="#" data-act="authmode" data-m="reset">Забыли пароль?</a>` : `<a href="#" data-act="authmode" data-m="in">Вернуться ко входу</a>`}
    </div>
    <button type="button" class="btn ghost" data-act="localmode">${ic('smartphone', 'sm')}Продолжить без аккаунта на этом устройстве</button>
  </form></div>`;
};

window.VIEWS = V;
})();
