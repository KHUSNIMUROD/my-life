/* MY LIFE — ko‘rinishlar (render). */
(function () {
'use strict';
const { esc, ic, cat, CATS, PRIO, REPEAT, ptype, PLACE_TYPES, mapLink, gisLink, Store, Cloud, Sync, now, today, addDays, dow, weekStart, diffDays, hm, mh, durTxt, dateFull, dateLong, dateShort, relDay, relMin, WD, WD_S, MONTHS, MONTHS_C, D,
  plansOn, plansRange, endMin, freeSlots, freeTotal, taskBucket, overdue } = ML;
const V = {};
const prefs = () => window.APP.prefs;

/* ---------- umumiy bo‘laklar ---------- */
function timeTxt(o) { if (!o.p.start) return 'Kun davomida'; return o.p.end ? `${o.p.start}–${o.p.end}` : o.p.start; }
function placeName(p) { const pl = p.placeId && Store.places.get(p.placeId); return p.location || (pl && pl.name) || ''; }
function prioBadge(pr) { return pr === 'high' ? `<span class="badge b-high">${ic('flag', 'sm')}Yuqori</span>` : pr === 'mid' ? '<span class="badge b-mid">O‘rta</span>' : ''; }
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
  if (o.p.pinned) flags.push(`<span class="pinned" title="Muhim (pin)">${ic('pin')}</span>`);
  if (o.rep) flags.push(`<span title="${esc(REPEAT[o.p.repeat])}">${ic('repeat')}</span>`);
  if (o.p.remind != null && o.p.start) flags.push(`<span title="Eslatma">${ic('bell')}</span>`);
  return `<div class="pi ${o.done ? 'done' : ''} ${past ? 'past' : ''} ${opt.compact ? 'compact' : ''}" style="--c:${c.color};animation-delay:${Math.min(opt.i || 0, 12) * 30}ms" data-k="${esc(o.key)}" data-drag="${opt.drag ? 1 : ''}">
    <button class="ck ${o.done ? 'on' : ''}" data-act="done" data-k="${esc(o.key)}" aria-label="${o.done ? 'Bajarilmagan deb belgilash' : 'Bajarildi deb belgilash'}" aria-pressed="${o.done}">${ic('check')}</button>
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
  if (t.deadline) m.push(`<span class="badge ${od ? 'b-over' : 'b-low'}">${ic('calendar', 'sm')}${od ? 'Muddati o‘tdi · ' : ''}${esc(relDay(t.deadline))}</span>`);
  const pb = prioBadge(t.priority); if (pb) m.push(pb);
  if (t.note) m.push(`<span>${ic('book-open', 'sm')}</span>`);
  return `<div class="ti-row ${t.done ? 'done' : ''}" style="animation-delay:${Math.min(i, 12) * 25}ms">
    <button class="ck ${t.done ? 'on' : ''}" data-act="tdone" data-id="${t.id}" aria-label="${t.done ? 'Qaytarish' : 'Bajarildi'}" aria-pressed="${!!t.done}">${ic('check')}</button>
    <div class="body" data-act="topen" data-id="${t.id}" role="button" tabindex="0"><span class="t">${esc(t.title)}</span>${m.length ? `<span class="m">${m.join('')}</span>` : ''}</div>
    <button class="btn ghost ic sm" data-act="tdel" data-id="${t.id}" aria-label="O‘chirish">${ic('trash-2', 'sm')}</button>
  </div>`;
}
V.planItem = planItem;

/* ---------- Bosh sahifa ---------- */
function greet(min) { return min < 5 * 60 ? 'Xayrli tun' : min < 12 * 60 ? 'Xayrli tong' : min < 18 * 60 ? 'Xayrli kun' : 'Xayrli kech'; }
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
  let progMsg = total === 0 ? 'Bugun uchun reja yo‘q. Kuningizni rejalashtiring.' : pct === 100 ? 'Barcha rejalar bajarildi. Ajoyib!' : left === 1 ? 'Yana bitta reja qoldi.' : `Yana ${left} ta reja qoldi.`;
  let nextHtml;
  if (nx) {
    const o = nx.o, c = cat(o.p.category), place = placeName(o.p), addr = o.p.address || (o.p.placeId && (Store.places.get(o.p.placeId) || {}).address) || '';
    let when;
    if (nx.live) when = `<span class="when live">${ic('zap', 'sm')}Hozir davom etmoqda · ${o.p.end || ''}gacha</span>`;
    else if (o.date === t) when = `<span class="when">${ic('alarm-clock', 'sm')}${o.p.start} · ${relMin(o.s - n.min)}</span>`;
    else when = `<span class="when">${ic('calendar', 'sm')}${esc(relDay(o.date))}${o.p.start ? ' · ' + o.p.start : ''}</span>`;
    nextHtml = `<div class="card next" style="border-left-color:${c.color}">
      <div class="card-h" style="margin:0"><h2>Eng yaqin reja</h2><span class="sp"></span><span class="badge b-cat" style="--c:${c.color}">${esc(c.name)}</span></div>
      ${when}
      <h3>${esc(o.p.title)}</h3>
      <div class="meta"><span class="num">${ic('clock', 'sm')}${timeTxt(o)}</span>${place ? `<span>${ic('map-pin', 'sm')}${esc(place)}</span>` : ''}${addr ? `<span>${ic('navigation', 'sm')}${esc(addr)}</span>` : ''}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn pri sm" data-act="done" data-k="${esc(o.key)}">${ic('check', 'sm')}Bajarildi</button>
        <button class="btn sm" data-act="open" data-k="${esc(o.key)}">Batafsil</button>
        ${addr ? `<a class="btn sm" href="${esc(mapLink(addr))}" target="_blank" rel="noopener">${ic('map', 'sm')}Xarita</a>` : ''}
      </div></div>`;
  } else {
    nextHtml = `<div class="card">${empty('sparkles', 'Yaqin rejalar yo‘q', 'Keyingi 2 hafta bo‘sh. Yangi reja qo‘shing.', `<button class="btn pri" data-act="new">${ic('plus', 'sm')}Reja qo‘shish</button>`)}</div>`;
  }
  return `
  <div class="hero">
    <div class="card hello">
      <div><div class="greet">${greet(n.min)}${name ? ', ' + esc(name) : ''}</div><h1>${esc(dateFull(t).split(', ')[0])}, ${esc(dateLong(t))}</h1></div>
      <div class="clock num"><b id="clk">${n.time}</b><span id="clks">:${String(n.sec).padStart(2, '0')}</span><small>${ic('map-pin', 'sm')} Almaty</small></div>
    </div>
    <div class="card prog">
      <div class="ring" role="img" aria-label="Kunlik progress ${pct} foiz">
        <svg viewBox="0 0 120 120"><circle class="bgc" cx="60" cy="60" r="52"/><circle class="fg ${pct === 100 ? 'full' : ''}" cx="60" cy="60" r="52" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}" data-off="${off.toFixed(1)}"/></svg>
        <div class="lbl"><div><b class="num">${pct}%</b><small>progress</small></div></div>
      </div>
      <div class="prog-t"><b>${done} / ${total} bajarildi</b><p>${progMsg}</p></div>
    </div>
  </div>
  <div class="tiles">
    <a class="card tile" href="#day/${t}"><span class="ti" style="background:var(--pri-soft);color:var(--pri-text)">${ic('calendar-days')}</span><span class="tv num">${total}</span><span class="tl">Bugungi rejalar</span></a>
    <a class="card tile" href="#day/${t}"><span class="ti" style="background:var(--ok-soft);color:var(--ok)">${ic('circle-check')}</span><span class="tv num">${done}</span><span class="tl">Bajarildi</span></a>
    <a class="card tile" href="#day/${t}"><span class="ti" style="background:var(--warn-soft);color:var(--warn)">${ic('hourglass')}</span><span class="tv num">${left}</span><span class="tl">Bajarilmagan</span></a>
    <a class="card tile" href="#week/${t}"><span class="ti" style="background:var(--card2);color:var(--ink2)">${ic('coffee')}</span><span class="tv num">${Math.round(freeTotal(t) / 6) / 10}<small style="font-size:15px;color:var(--mute)"> soat</small></span><span class="tl">Bo‘sh vaqt bugun</span></a>
  </div>
  <div class="dash">
    <div class="col">
      ${nextHtml}
      <div class="card">
        <div class="card-h"><h2>Bugungi rejalar</h2><span class="sp"></span><a href="#day/${t}">Kun rejasi${ic('chevron-right', 'sm')}</a></div>
        ${list.length ? `<div class="plist">${list.map((o, i) => planItem(o, { i })).join('')}</div>` : empty('calendar-days', 'Bugun reja yo‘q', 'Bugungi kuningizni rejalashtirishni boshlang.', `<button class="btn pri" data-act="new" data-date="${t}">${ic('plus', 'sm')}Reja qo‘shish</button>`)}
      </div>
    </div>
    <div class="col">
      <div class="card">
        <div class="card-h"><h2>${ic('sunrise')} Ertaga</h2><span class="sp"></span><a href="#day/${addDays(t, 1)}">Ochish${ic('chevron-right', 'sm')}</a></div>
        ${tmr.length ? `<div class="daysum"><span>${tmr.length} ta reja</span>${tmr[0].p.start ? `<span>${ic('sunrise', 'sm')}Birinchisi ${tmr.find(o => o.p.start)?.p.start || ''}</span>` : ''}<span>${ic('coffee', 'sm')}Bo‘sh ${durTxt(freeTotal(addDays(t, 1)))}</span></div>
          <div class="plist">${tmr.slice(0, 5).map((o, i) => planItem(o, { compact: true, i })).join('')}</div>${tmr.length > 5 ? `<a class="btn ghost sm" style="margin-top:8px" href="#day/${addDays(t, 1)}">Yana ${tmr.length - 5} ta</a>` : ''}`
          : empty('sunrise', 'Ertaga hali bo‘sh', null, `<button class="btn sm" data-act="new" data-date="${addDays(t, 1)}">${ic('plus', 'sm')}Ertaga uchun reja</button>`)}
      </div>
      ${pinned.length ? `<div class="card"><div class="card-h"><h2>${ic('pin')} Muhim rejalar</h2></div><div class="plist">${pinned.map((o, i) => planItem(o, { compact: true, showDate: true, i })).join('')}</div></div>` : ''}
      <div class="card">
        <div class="card-h"><h2>${ic('list-checks')} Bugungi vazifalar</h2><span class="sp"></span><a href="#tasks">Hammasi${ic('chevron-right', 'sm')}</a></div>
        ${tasksToday.length ? `<div class="plist">${tasksToday.slice(0, 6).map(taskRow).join('')}</div>` : `<form class="qadd" data-form="qtask" style="margin:0"><input class="inp" name="title" placeholder="Bugungi vazifa qo‘shish…" aria-label="Vazifa nomi" autocomplete="off"><button class="btn pri ic" aria-label="Qo‘shish">${ic('plus')}</button></form>`}
      </div>
    </div>
  </div>`;
};

/* ---------- Kunlik reja ---------- */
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
  const gap = (a, b) => (showFree && b - a >= 30 && date >= t) ? `<div class="tl-row"><span></span><button class="gap" data-act="new" data-date="${date}" data-start="${mh(a)}" data-end="${mh(Math.min(b, a + 60))}">${ic('plus', 'sm')}Bo‘sh vaqt · ${mh(a)}–${mh(b)} · ${durTxt(b - a)}</button></div>` : '';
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
      <button class="btn ic" data-act="go" data-to="#day/${addDays(date, -1)}" aria-label="Oldingi kun">${ic('chevron-left')}</button>
      <button class="btn" data-act="go" data-to="#day/${t}" ${isToday ? 'disabled' : ''}>Bugun</button>
      <button class="btn ic" data-act="go" data-to="#day/${addDays(date, 1)}" aria-label="Keyingi kun">${ic('chevron-right')}</button>
      <label class="btn ic" aria-label="Sanani tanlash" style="position:relative">${ic('calendar')}<input type="date" data-act-change="pickday" value="${date}" style="position:absolute;inset:0;opacity:0;cursor:pointer;width:100%"></label>
      <button class="btn" data-act="export" data-date="${date}" aria-label="Eksport">${ic('download', 'sm')}<span class="lbl-d">Eksport</span></button>
      <button class="btn pri dsk" data-act="new" data-date="${date}">${ic('plus', 'sm')}Reja</button>
    </div>
  </div>
  <div class="strip">${strip}</div>
  <div class="toolbar">
    <div class="seg" role="tablist" aria-label="Holat bo‘yicha filter">
      <button class="${!st.f ? 'on' : ''}" data-act="dayf" data-f="">Hammasi <span class="num faint">${total}</span></button>
      <button class="${st.f === 'open' ? 'on' : ''}" data-act="dayf" data-f="open">Qolgan <span class="num faint">${total - done}</span></button>
      <button class="${st.f === 'done' ? 'on' : ''}" data-act="dayf" data-f="done">Bajarilgan <span class="num faint">${done}</span></button>
    </div>
    ${catsUsed.length > 1 ? `<div class="chips">${catsUsed.map(k => `<button class="chip ${st.cat === k ? 'on' : ''}" data-act="daycat" data-c="${k}"><span class="dot" style="background:${cat(k).color}"></span>${esc(cat(k).name)}</button>`).join('')}</div>` : ''}
  </div>
  ${total ? `<div class="daysum"><span>${ic('list-todo', 'sm')}${total} ta reja</span><span>${ic('circle-check', 'sm')}${done} bajarildi</span><span>${ic('coffee', 'sm')}Bo‘sh vaqt: ${durTxt(freeTotal(date))}</span></div>` : ''}
  ${untimed.length ? `<div class="sec-t">Kun davomida <span class="c">${untimed.length}</span></div><div class="plist">${untimed.map((o, i) => planItem(o, { i })).join('')}</div>` : ''}
  ${timed.length || untimed.length ? `${timed.length ? `<div class="sec-t">Jadval <span class="c">${timed.length}</span></div>` : ''}<div class="tl">${tl}</div>` :
    `<div class="card">${empty(st.f || st.cat ? 'search' : 'calendar-days', st.f || st.cat ? 'Mos reja topilmadi' : 'Bu kun uchun reja yo‘q', st.f || st.cat ? 'Filterni o‘zgartirib ko‘ring.' : 'Reja qo‘shing — vaqt, joy va eslatma bilan.', st.f || st.cat ? '' : `<button class="btn pri" data-act="new" data-date="${date}">${ic('plus', 'sm')}Reja qo‘shish</button>`)}</div>`}
  `;
};

/* ---------- Haftalik kalendar ---------- */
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
  <div class="ph"><div><h1>Hafta</h1><div class="sub">${esc(title)} · ${total} reja, ${done} bajarildi</div></div>
    <div class="acts">
      <button class="btn ic" data-act="go" data-to="#week/${addDays(ws, -7)}" aria-label="Oldingi hafta">${ic('chevron-left')}</button>
      <button class="btn" data-act="go" data-to="#week/${t}" ${ws === weekStart(t) ? 'disabled' : ''}>Shu hafta</button>
      <button class="btn ic" data-act="go" data-to="#week/${addDays(ws, 7)}" aria-label="Keyingi hafta">${ic('chevron-right')}</button>
      <div class="seg" aria-label="Ko‘rinish"><button class="${mode === 'grid' ? 'on' : ''}" data-act="wmode" data-m="grid">${ic('layout-grid', 'sm')}Jadval</button><button class="${mode === 'list' ? 'on' : ''}" data-act="wmode" data-m="list">${ic('list-todo', 'sm')}Ro‘yxat</button></div>
      <button class="btn pri dsk" data-act="new" data-date="${days.includes(t) ? t : ws}">${ic('plus', 'sm')}Reja</button>
    </div></div>`;
  if (mode === 'list') {
    return head + `<p class="mute" style="margin:-8px 0 14px;font-size:13px">${ic('move', 'sm')} Rejani boshqa kunga ko‘chirish uchun bosib turing va torting — yoki rejani ochib «Ko‘chirish»ni tanlang.</p>
    <div class="wlist">${days.map((d, i) => {
      const l = per[i], fs = d >= t ? freeSlots(d) : [];
      return `<section class="wday ${d === t ? 'today' : ''}" data-drop="${d}">
        <div class="wday-h"><div class="dn"><small>${WD_S[i]}</small><b class="num">${D(d).getUTCDate()}</b></div>
          <div class="info"><b>${WD[i]}${d === t ? ' · Bugun' : ''}</b><small>${l.length ? `${l.length} reja · ${l.filter(o => o.done).length} bajarildi` : 'Reja yo‘q'}${d >= t ? ` · bo‘sh ${durTxt(fs.reduce((s, [x, y]) => s + y - x, 0))}` : ''}</small></div>
          <button class="btn ghost ic sm" data-act="new" data-date="${d}" aria-label="${WD[i]} uchun reja qo‘shish">${ic('plus', 'sm')}</button></div>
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
  days.forEach((d, i) => { const fr = d >= t ? freeTotal(d) : 0; html += `<div class="hd ${d === t ? 'today' : ''}" data-act="go" data-to="#day/${d}" title="${esc(dateFull(d))}"><small>${WD_S[i]}</small><b class="num">${D(d).getUTCDate()}</b><span class="free">${d >= t ? 'bo‘sh ' + Math.round(fr / 6) / 10 + ' s' : per[i].length + ' reja'}</span></div>`; });
  html += `<div class="adl">kun</div>`;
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
  return head + `<p class="mute" style="margin:-8px 0 14px;font-size:13px">${ic('move', 'sm')} Rejani sichqoncha bilan boshqa kun yoki vaqtga torting. Bo‘sh joyni bosing — yangi reja.</p>` + html;
};

/* ---------- Vazifalar ---------- */
V.tasks = function (st) {
  const all = [...Store.tasks.values()];
  const g = { today: [], week: [], later: [], done: [] };
  all.forEach(t => g[taskBucket(t)].push(t));
  const srt = (a, b) => (overdue(b) - overdue(a)) || ((a.deadline || '9999') < (b.deadline || '9999') ? -1 : (a.deadline || '9999') > (b.deadline || '9999') ? 1 : 0) || (ML.PRIO_W[a.priority] ?? 1) - (ML.PRIO_W[b.priority] ?? 1);
  g.today.sort(srt); g.week.sort(srt); g.later.sort(srt); g.done.sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const grp = (k, title, icon, sub) => `<section class="card tgroup"><div class="card-h"><h2>${ic(icon)} ${title}</h2><span class="badge b-low num">${g[k].length}</span><span class="sp"></span>${k !== 'done' ? `<button class="btn ghost ic sm" data-act="tnew" data-b="${k}" aria-label="${title}: vazifa qo‘shish">${ic('plus', 'sm')}</button>` : ''}</div>
    ${g[k].length ? `<div class="list">${g[k].slice(0, k === 'done' ? 30 : 500).map(taskRow).join('')}</div>` : `<p class="mute" style="margin:0;font-size:14px">${sub}</p>`}</section>`;
  return `<div class="ph"><div><h1>Vazifalar</h1><div class="sub">${g.today.length + g.week.length + g.later.length} ta faol · ${g.done.length} ta bajarilgan</div></div>
    <div class="acts"><button class="btn pri" data-act="tnew" data-b="today">${ic('plus', 'sm')}Vazifa</button></div></div>
  <form class="qadd" data-form="qtask">
    <input class="inp" name="title" placeholder="Tezkor vazifa: masalan, «Kommunal to‘lov»" aria-label="Vazifa nomi" autocomplete="off" required>
    <select class="inp" name="bucket" aria-label="Qachon" style="flex:0 0 150px"><option value="today">Bugun</option><option value="week">Bu hafta</option><option value="later">Keyinroq</option></select>
    <input class="inp" type="date" name="deadline" aria-label="Deadline" style="flex:0 0 170px">
    <button class="btn pri" type="submit">${ic('plus', 'sm')}Qo‘shish</button>
  </form>
  <div class="tgroups">
    ${grp('today', 'Bugun bajarish kerak', 'sun', 'Bugun uchun vazifa yo‘q.')}
    ${grp('week', 'Bu hafta', 'calendar-range', 'Bu hafta uchun vazifa yo‘q.')}
    ${grp('later', 'Keyinroq', 'inbox', 'Keyinroq qilinadigan vazifalar shu yerda.')}
    ${grp('done', 'Bajarilgan', 'circle-check', 'Hali bajarilgan vazifa yo‘q.')}
  </div>`;
};

/* ---------- Joylar ---------- */
V.places = function () {
  const list = [...Store.places.values()].sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name));
  const t = today(), up = plansRange(t, addDays(t, 30));
  return `<div class="ph"><div><h1>Joylar</h1><div class="sub">Tez-tez boradigan joylaringiz — manzil va xarita havolasi bilan</div></div>
    <div class="acts"><button class="btn pri" data-act="pnew">${ic('plus', 'sm')}Joy qo‘shish</button></div></div>
  ${list.length ? `<div class="places">${list.map((p, i) => {
    const ty = ptype(p.type), c = cat(ty.cat).color, cnt = up.filter(o => o.p.placeId === p.id && !o.done).length, link = mapLink(p.address, p.mapUrl);
    return `<article class="card place" style="--c:${c};animation-delay:${i * 30}ms">
      <div class="pt"><span class="pic">${ic(ty.icon)}</span><div style="flex:1"><h3>${esc(p.name)}</h3><small class="mute">${esc(ty.name)}${cnt ? ` · ${cnt} ta reja` : ''}</small></div>
        <button class="btn ghost ic sm" data-act="pedit" data-id="${p.id}" aria-label="Tahrirlash">${ic('pencil', 'sm')}</button></div>
      <div class="addr">${ic('map-pin', 'sm')}<span>${p.address ? esc(p.address) : '<span class="faint">Manzil kiritilmagan</span>'}</span></div>
      ${p.note ? `<div class="mute" style="font-size:13px">${esc(p.note)}</div>` : ''}
      <div class="acts">
        ${link ? `<a class="btn sm" href="${esc(link)}" target="_blank" rel="noopener">${ic('map', 'sm')}Xarita</a>` : `<button class="btn sm" data-act="pedit" data-id="${p.id}">${ic('map-pin', 'sm')}Manzil qo‘shish</button>`}
        ${p.address ? `<a class="btn sm" href="${esc(gisLink(p.address))}" target="_blank" rel="noopener">${ic('navigation', 'sm')}2GIS</a>` : ''}
        <button class="btn sm" data-act="new" data-place="${p.id}">${ic('plus', 'sm')}Reja</button>
      </div></article>`;
  }).join('')}</div>` : `<div class="card">${empty('map-pin', 'Joylar yo‘q', 'Ish, sport zal, do‘kon kabi joylarni qo‘shing — reja tuzishda bir bosishda tanlanadi.', `<button class="btn pri" data-act="pnew">${ic('plus', 'sm')}Joy qo‘shish</button>`)}</div>`}`;
};

/* ---------- Qidiruv ---------- */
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
  if (!active) body = `<div class="card">${empty('search', 'Rejalarni qidiring', 'Nom, joy, manzil yoki izoh bo‘yicha qidiring. Sana oralig‘i, kategoriya va holat bo‘yicha filterlang.')}</div>`;
  else if (!res.length && !tasks.length) body = `<div class="card">${empty('search', 'Hech narsa topilmadi', 'Boshqa so‘z yoki kengroq sana oralig‘ini sinab ko‘ring.')}</div>`;
  else {
    let last = '';
    body = `<p class="mute" style="font-size:13px;font-weight:600">${res.length} ta reja${tasks.length ? `, ${tasks.length} ta vazifa` : ''} topildi</p><div class="plist">`;
    res.slice(0, 300).forEach((o, i) => { if (o.date !== last) { last = o.date; body += `<div class="sec-t">${esc(relDay(o.date))} · ${esc(dateLong(o.date))}</div>`; } body += planItem(o, { i }); });
    body += '</div>';
    if (tasks.length) body += `<div class="sec-t">Vazifalar</div><div class="plist">${tasks.map(taskRow).join('')}</div>`;
  }
  return `<div class="ph"><div><h1>Qidiruv</h1><div class="sub">Rejalar va vazifalar bo‘yicha</div></div></div>
  <form class="card form" data-form="search" style="margin-bottom:16px">
    <div class="searchbox">${ic('search')}<input class="inp" type="search" name="q" value="${esc(st.q || '')}" placeholder="Masalan: sport, uchrashuv, Abay…" aria-label="Qidiruv" autocomplete="off" id="sq"></div>
    <div class="grid g4" style="gap:10px">
      <label class="fld"><span>Sanadan</span><input class="inp" type="date" name="from" value="${esc(st.from || '')}"></label>
      <label class="fld"><span>Sanagacha</span><input class="inp" type="date" name="to" value="${esc(st.to || '')}"></label>
      <label class="fld"><span>Kategoriya</span><select class="inp" name="cat"><option value="">Hammasi</option>${Object.entries(CATS).map(([k, c]) => `<option value="${k}" ${st.cat === k ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="fld"><span>Holat</span><select class="inp" name="status"><option value="">Hammasi</option><option value="open" ${st.status === 'open' ? 'selected' : ''}>Bajarilmagan</option><option value="done" ${st.status === 'done' ? 'selected' : ''}>Bajarilgan</option><option value="pinned" ${st.status === 'pinned' ? 'selected' : ''}>Muhim (pin)</option></select></label>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="mute" style="font-size:13px">Tezkor:</span>
      <button type="button" class="chip" data-act="srange" data-r="today">Bugun</button><button type="button" class="chip" data-act="srange" data-r="week">Shu hafta</button><button type="button" class="chip" data-act="srange" data-r="month">Shu oy</button><button type="button" class="chip" data-act="srange" data-r="past">O‘tgan 30 kun</button><button type="button" class="chip" data-act="srange" data-r="clear">Tozalash</button></div>
  </form>${body}`;
};

/* ---------- Statistika ---------- */
V.stats = function () {
  const t = today();
  const pastRange = (n) => { let tot = 0, dn = 0; for (let i = 0; i < n; i++) { const l = plansOn(addDays(t, -i)); tot += l.length; dn += l.filter(o => o.done).length; } return { tot, dn }; };
  const w = pastRange(7), m = pastRange(30);
  const missed = []; for (let i = 1; i <= 14; i++) plansOn(addDays(t, -i)).forEach(o => { if (!o.done) missed.push(o); });
  let streak = 0; for (let i = 0; i < 365; i++) { const l = plansOn(addDays(t, -i)); if (!l.length) { if (i === 0) continue; break; } if (l.every(o => o.done)) streak++; else { if (i === 0) continue; break; } }
  const tOver = [...Store.tasks.values()].filter(x => overdue(x)).length;
  const tDoneW = [...Store.tasks.values()].filter(x => x.done && x.doneAt && x.doneAt >= ML.localToTs(addDays(t, -6))).length;
  return `<div class="ph"><div><h1>Statistika</h1><div class="sub">Samaradorligingiz grafiklarda</div></div></div>
  <div class="kpis">
    <div class="card kpi"><div class="tv num">${w.tot ? Math.round(w.dn / w.tot * 100) : 0}%</div><div class="tl">Haftalik samaradorlik</div></div>
    <div class="card kpi"><div class="tv num">${m.dn}</div><div class="tl">30 kunda bajarilgan rejalar</div></div>
    <div class="card kpi"><div class="tv num" style="color:${missed.length ? 'var(--bad)' : 'inherit'}">${missed.length + tOver}</div><div class="tl">Bajarilmagan (14 kun) + muddati o‘tgan vazifa</div></div>
    <div class="card kpi"><div class="tv num">${streak}<small style="font-size:14px;color:var(--mute)"> kun</small></div><div class="tl">Ketma-ket 100% kunlar · ${tDoneW} vazifa/hafta</div></div>
  </div>
  <div class="grid g2" style="margin-bottom:14px">
    <div class="card"><div class="card-h"><h2>Kunlik bajarilganlar</h2><span class="sp"></span><small class="mute">so‘nggi 14 kun</small></div><div class="chart"><canvas id="chDaily" role="img" aria-label="Kunlik bajarilgan va bajarilmagan rejalar"></canvas></div></div>
    <div class="card"><div class="card-h"><h2>Haftalik samaradorlik</h2><span class="sp"></span><small class="mute">so‘nggi 8 hafta, %</small></div><div class="chart"><canvas id="chWeekly" role="img" aria-label="Haftalik samaradorlik foizda"></canvas></div></div>
    <div class="card"><div class="card-h"><h2>Oylik bajarilgan rejalar</h2><span class="sp"></span><small class="mute">so‘nggi 6 oy</small></div><div class="chart"><canvas id="chMonthly" role="img" aria-label="Oylik bajarilgan rejalar"></canvas></div></div>
    <div class="card"><div class="card-h"><h2>Vaqt kategoriyalar bo‘yicha</h2><span class="sp"></span><small class="mute">so‘nggi 30 kun, soat</small></div><div class="chart"><canvas id="chCats" role="img" aria-label="Kategoriyalar bo‘yicha sarflangan vaqt"></canvas></div><div id="catLegend" class="chips" style="flex-wrap:wrap;margin-top:10px"></div></div>
  </div>
  <div class="card"><div class="card-h"><h2>${ic('circle-alert')} Bajarilmagan rejalar</h2><span class="badge b-low num">${missed.length}</span><span class="sp"></span><small class="mute">so‘nggi 14 kun</small></div>
    ${missed.length ? `<div class="plist">${missed.slice(0, 20).map((o, i) => `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center">${planItem(o, { showDate: true, i })}<button class="btn sm" data-act="totoday" data-k="${esc(o.key)}" title="Bugunga ko‘chirish">${ic('arrow-right-left', 'sm')}Bugunga</button></div>`).join('')}</div>` : empty('circle-check', 'Hammasi bajarilgan', 'So‘nggi 14 kunda bajarilmay qolgan reja yo‘q.')}
  </div>`;
};
V.statsData = function () {
  const t = today();
  const daily = { labels: [], done: [], open: [] };
  for (let i = 13; i >= 0; i--) { const d = addDays(t, -i), l = plansOn(d); daily.labels.push(i === 0 ? 'Bugun' : WD_S[dow(d)] + ' ' + D(d).getUTCDate()); daily.done.push(l.filter(o => o.done).length); daily.open.push(l.filter(o => !o.done).length); }
  const weekly = { labels: [], pct: [] }; const ws = weekStart(t);
  for (let i = 7; i >= 0; i--) { const s = addDays(ws, -7 * i); const e = i === 0 ? t : addDays(s, 6); const l = plansRange(s, e); weekly.labels.push(dateShort(s)); weekly.pct.push(l.length ? Math.round(l.filter(o => o.done).length / l.length * 100) : 0); }
  const monthly = { labels: [], done: [], total: [] };
  for (let i = 5; i >= 0; i--) { const s = ML.addMonths(t.slice(0, 8) + '01', -i); const dd = D(s); const e0 = ML.ds(new Date(Date.UTC(dd.getUTCFullYear(), dd.getUTCMonth() + 1, 0))); const e = e0 > t ? t : e0; const l = plansRange(s, e); monthly.labels.push(MONTHS_C[dd.getUTCMonth()].slice(0, 3)); monthly.done.push(l.filter(o => o.done).length); monthly.total.push(l.length); }
  const cats = {}; plansRange(addDays(t, -29), t).forEach(o => { if (o.s == null) return; const k = o.p.category || 'other'; cats[k] = (cats[k] || 0) + (endMin(o) - o.s); });
  const ck = Object.keys(cats).sort((a, b) => cats[b] - cats[a]);
  return { daily, weekly, monthly, cats: { keys: ck, labels: ck.map(k => cat(k).name), hours: ck.map(k => Math.round(cats[k] / 6) / 10), colors: ck.map(k => cat(k).color) } };
};

/* ---------- Sozlamalar ---------- */
V.settings = function () {
  const p = prefs(), notif = 'Notification' in window ? Notification.permission : 'unsupported';
  const nTxt = { granted: 'Ruxsat berilgan', denied: 'Brauzerda bloklangan — sayt sozlamalaridan ruxsat bering', default: 'Hali ruxsat so‘ralmagan', unsupported: 'Bu brauzer bildirishnomalarni qo‘llamaydi' }[notif];
  const cnt = { plan: Store.plans.size, task: Store.tasks.size, place: Store.places.size };
  let acc;
  if (Cloud.user) {
    const st = { ok: ['ok', 'cloud', 'Sinxronlangan' + (Sync.last ? ' · ' + new Date(Sync.last).toLocaleTimeString('ru-RU', { timeZone: ML.TZ, hour: '2-digit', minute: '2-digit' }) : '')], sync: ['pri', 'refresh-cw', 'Sinxronlanmoqda…'], error: ['warn', 'cloud-off', 'Xato: ' + (Sync.err || '')], offline: ['warn', 'cloud-off', 'Internet yo‘q — o‘zgarishlar keyin yuboriladi'], off: ['pri', 'cloud', 'Ulanmoqda…'] }[Sync.state] || ['pri', 'cloud', ''];
    acc = `<div class="srow"><span class="ava">${esc((p.name || Cloud.user.email || '?')[0].toUpperCase())}</span><div class="sl"><b>${esc(p.name || 'Foydalanuvchi')}</b><small>${esc(Cloud.user.email || '')}</small></div><button class="btn" data-act="logout">${ic('log-out', 'sm')}Chiqish</button></div>
      <div class="note ${st[0]}">${ic(st[1])}<span>${esc(st[2])}</span></div>
      <div class="srow"><div class="sl"><b>Hozir sinxronlash</b><small>Ma’lumotlar bulutdagi bazada saqlanadi va barcha qurilmalaringizda bir xil bo‘ladi.</small></div><button class="btn" data-act="syncnow">${ic('refresh-cw', 'sm')}Sinxronlash</button></div>`;
  } else if (Cloud.enabled) {
    acc = `<div class="note warn">${ic('cloud-off')}<span>Siz lokal rejimdasiz. Hisobga kiring — ma’lumotlar bulutda saqlanadi va telefon/kompyuterda bir xil bo‘ladi.</span></div>
      <div class="srow"><div class="sl"><b>Hisobga kirish</b><small>Email va parol bilan</small></div><button class="btn pri" data-act="login">${ic('log-in', 'sm')}Kirish</button></div>`;
  } else {
    acc = `<div class="note">${ic('database')}<span>Ma’lumotlar shu qurilmadagi bazada (IndexedDB) saqlanadi va sahifa yangilansa ham yo‘qolmaydi. Login va bir nechta qurilmada sinxronlash uchun <b>js/config.js</b> faylida Supabase kalitlarini kiriting (README’da yo‘riqnoma bor).</span></div>`;
  }
  return `<div class="ph"><div><h1>Sozlamalar</h1><div class="sub">Hisob, ko‘rinish, eslatmalar va zaxira nusxa</div></div></div>
  <div class="set">
    <section class="card"><div class="card-h"><h2>${ic('user')} Hisob</h2></div>${acc}
      <div class="srow"><label class="sl" for="pname"><b>Ismingiz</b><small>Bosh sahifadagi salomlashuv uchun</small></label><input class="inp" id="pname" data-act-change="name" value="${esc(p.name || '')}" placeholder="Ism" style="max-width:220px" autocomplete="given-name"></div>
    </section>
    <section class="card"><div class="card-h"><h2>${ic('sun')} Ko‘rinish</h2></div>
      <div class="srow"><div class="sl"><b>Mavzu</b><small>Yorug‘, qorong‘i yoki tizimga moslashuvchi</small></div>
        <div class="seg" role="radiogroup" aria-label="Mavzu">${[['light', 'sun', 'Yorug‘'], ['dark', 'moon', 'Qorong‘i'], ['system', 'monitor', 'Tizim']].map(([k, i, n]) => `<button role="radio" aria-checked="${p.theme === k}" class="${p.theme === k ? 'on' : ''}" data-act="theme" data-v="${k}">${ic(i, 'sm')}${n}</button>`).join('')}</div></div>
      <div class="srow"><div class="sl"><b>Vaqt zonasi</b><small>Barcha sana va vaqtlar shu zonada</small></div><span class="badge b-low">Asia/Almaty (UTC+5)</span></div>
    </section>
    <section class="card"><div class="card-h"><h2>${ic('bell')} Eslatmalar</h2></div>
      <div class="srow"><div class="sl"><b>Brauzer bildirishnomalari</b><small>${esc(nTxt)}</small></div>${notif === 'granted' ? `<button class="btn" data-act="testnotif">${ic('bell-ring', 'sm')}Sinash</button>` : notif === 'default' ? `<button class="btn pri" data-act="asknotif">${ic('bell', 'sm')}Yoqish</button>` : ''}</div>
      <div class="srow"><label class="sl" for="defrem"><b>Standart eslatma</b><small>Yangi rejalar uchun</small></label><select class="inp" id="defrem" data-act-change="defrem" style="max-width:200px">${ML.REMIND.map(([v, n]) => `<option value="${v}" ${String(p.defRemind) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="note">${ic('info')}<span>Eslatmalar ilova ochiq (yoki fonda) bo‘lganda keladi. iPhone’da: Safari → «Ulashish» → «Bosh ekranga qo‘shish», so‘ng ilovadan bildirishnomaga ruxsat bering.</span></div>
    </section>
    <section class="card"><div class="card-h"><h2>${ic('database')} Ma’lumotlar va zaxira</h2></div>
      <div class="srow"><div class="sl"><b>Bazada</b><small>${cnt.plan} reja · ${cnt.task} vazifa · ${cnt.place} joy</small></div></div>
      <div class="srow"><div class="sl"><b>Zaxira nusxa (backup)</b><small>Barcha ma’lumotlarni JSON faylga yuklab olish</small></div><button class="btn" data-act="backup">${ic('download', 'sm')}Yuklab olish</button></div>
      <div class="srow"><div class="sl"><b>Zaxiradan tiklash</b><small>JSON faylni tanlang — ma’lumotlar qo‘shiladi</small></div><label class="btn">${ic('upload', 'sm')}Tiklash<input type="file" accept="application/json,.json" data-act-change="restore" hidden></label></div>
      <div class="srow"><div class="sl"><b>Bugungi rejalar eksporti</b><small>PDF (chop etish) yoki Excel</small></div><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" data-act="pdf" data-date="${today()}">${ic('printer', 'sm')}PDF</button><button class="btn" data-act="xlsx" data-date="${today()}">${ic('file-spreadsheet', 'sm')}Excel</button></div></div>
      <div class="srow"><div class="sl"><b>Namuna ma’lumotlar</b><small>Ilovani sinab ko‘rish uchun shu hafta rejalarini qo‘shadi</small></div><button class="btn" data-act="sample">${ic('sparkles', 'sm')}Qo‘shish</button></div>
      <div class="srow"><div class="sl"><b style="color:var(--bad)">Barcha ma’lumotlarni o‘chirish</b><small>Qaytarib bo‘lmaydi — avval zaxira oling</small></div><button class="btn danger" data-act="wipe">${ic('trash-2', 'sm')}O‘chirish</button></div>
    </section>
    <p class="faint" style="font-size:12px;text-align:center">MY LIFE · Personal Planner · v1.0</p>
  </div>`;
};

/* ---------- Ko‘proq (mobil) ---------- */
V.more = function () {
  const p = prefs();
  const row = (href, icon, title, sub) => `<a class="srow" href="${href}" style="text-decoration:none;color:inherit"><span class="ti" style="width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--card2);color:var(--ink2)">${ic(icon)}</span><span class="sl"><b>${title}</b><small>${sub}</small></span>${ic('chevron-right', 'faint')}</a>`;
  return `<div class="ph"><div><h1>Ko‘proq</h1></div></div>
  <a class="userbox" href="#settings" style="margin-bottom:14px"><span class="ava">${esc((p.name || 'M')[0].toUpperCase())}</span><span style="flex:1"><b>${esc(p.name || 'Mening hisobim')}</b><small>${Cloud.user ? ic('cloud', 'sm') + esc(Cloud.user.email) : ic('smartphone', 'sm') + 'Lokal rejim'}</small></span>${ic('chevron-right', 'faint')}</a>
  <div class="card" style="padding:4px 16px">
    ${row('#search', 'search', 'Qidiruv', 'Rejalar va vazifalarni qidirish, sana bo‘yicha filter')}
    ${row('#places', 'map-pin', 'Joylar', 'Manzillar va xarita havolalari')}
    ${row('#stats', 'chart-column', 'Statistika', 'Grafiklar va samaradorlik')}
    ${row('#settings', 'settings', 'Sozlamalar', 'Mavzu, eslatmalar, zaxira nusxa')}
  </div>`;
};

/* ---------- Kirish ---------- */
V.auth = function (mode = 'in', msg = '') {
  return `<div class="auth"><form class="card auth-card" data-form="auth" data-mode="${mode}" novalidate>
    <div class="brand"><span class="mk">${ic('calendar-days')}</span>MY LIFE</div>
    <p>${mode === 'up' ? 'Yangi hisob yarating — rejalaringiz bulutda xavfsiz saqlanadi.' : mode === 'reset' ? 'Emailingizga parolni tiklash havolasi yuboriladi.' : 'Shaxsiy rejalashtiruvchingizga xush kelibsiz.'}</p>
    ${msg ? `<div class="note ${msg.startsWith('!') ? 'warn' : 'ok'}">${ic(msg.startsWith('!') ? 'circle-alert' : 'circle-check')}<span>${esc(msg.replace(/^!/, ''))}</span></div>` : ''}
    ${mode === 'up' ? `<label class="fld"><span>Ism</span><input class="inp" name="name" autocomplete="given-name" required></label>` : ''}
    <label class="fld"><span>Email</span><input class="inp" type="email" name="email" autocomplete="email" inputmode="email" required></label>
    ${mode !== 'reset' ? `<label class="fld"><span>Parol</span><div class="pwd"><input class="inp" type="password" name="password" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}" minlength="6" required><button type="button" data-act="pwd" aria-label="Parolni ko‘rsatish">${ic('eye')}</button></div>${mode === 'up' ? '<span class="hint">Kamida 6 belgi</span>' : ''}</label>` : ''}
    <button class="btn pri lg" type="submit">${mode === 'up' ? 'Ro‘yxatdan o‘tish' : mode === 'reset' ? 'Havola yuborish' : 'Kirish'}</button>
    <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:14px">
      ${mode === 'in' ? `<a href="#" data-act="authmode" data-m="up">Hisob yaratish</a><a href="#" data-act="authmode" data-m="reset">Parolni unutdingizmi?</a>` : `<a href="#" data-act="authmode" data-m="in">Kirish sahifasiga qaytish</a>`}
    </div>
    <button type="button" class="btn ghost" data-act="localmode">${ic('smartphone', 'sm')}Hisobsiz, shu qurilmada davom etish</button>
  </form></div>`;
};

window.VIEWS = V;
})();
