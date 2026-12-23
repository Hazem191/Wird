/* وِرد — views part 1: shell, home, today, reader */
(function () {
  const W = window.W;
  const E = W.engine;
  const S = () => W.S;
  const V = (W.views = W.views || {});
  const esc = W.esc;

  /* ---------- icons ---------- */
  const ICONS = {
    home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    today: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18M8.5 15.5l2.2 2.2 4-4"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    back: '<path d="M9 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    bookmark: '<path d="M6 4h12v17l-6-4.5L6 21z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M10 13v4h4v-4M8 21h8"/>',
    note: '<path d="M5 4h9l5 5v11H5z"/><path d="M14 4v5h5M8 13h8M8 17h5"/>',
    layers: '<path d="M12 3 3 8l9 5 9-5z"/><path d="M3 13l9 5 9-5"/>',
    bell: '<path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a1.7 1.7 0 0 0-1.6-1H1a2 2 0 1 1 0-4h.4A1.7 1.7 0 0 0 3 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 7 4.6h.1A1.7 1.7 0 0 0 8 3V3a2 2 0 1 1 4 0v.4A1.7 1.7 0 0 0 14 5a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 19.4 9v.1a1.7 1.7 0 0 0 1.6 1H21a2 2 0 1 1 0 4h-.4a1.7 1.7 0 0 0-1.2 1z"/>',
    download: '<path d="M12 4v11M8 11l4 4 4-4M5 20h14"/>',
    upload: '<path d="M12 20V9M8 13l4-4 4 4M5 4h14"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    pause: '<path d="M8 4v16M16 4v16"/>',
    check: '<path d="M5 12.5l5 5L19 7"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    chev: '<path d="M14 6l-6 6 6 6"/>',
    flame: '<path d="M12 22c4 0 7-3 7-7 0-5-4-7-4-11 0 0-3 2-3 6 0 2-2 2-2 0 0-1 0-2-1-3-2 2-4 5-4 8 0 4 3 7 7 7z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4"/>',
    book2: '<path d="M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1z"/><path d="M12 6v14"/>'
  };
  W.icon = (name, size) =>
    `<svg viewBox="0 0 24 24" width="${size || 24}" height="${size || 24}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;

  /* ---------- shared bits ---------- */
  V.ring = function (pct, label) {
    const r = 44, c = 2 * Math.PI * r;
    const off = c - (Math.min(100, pct) / 100) * c;
    return `<div class="ring">
      <svg width="104" height="104">
        <circle cx="52" cy="52" r="${r}" stroke="rgba(255,255,255,.16)" stroke-width="7" fill="none"/>
        <circle cx="52" cy="52" r="${r}" stroke="#D9B75F" stroke-width="7" fill="none"
          stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}"/>
      </svg>
      <div class="val">${Math.round(pct)}%<small>${esc(label || 'من القرآن')}</small></div>
    </div>`;
  };

  V.ornament = function () {
    return `<div class="orn"><svg viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="46"/>
      <path d="M50 4 61 39 96 50 61 61 50 96 39 61 4 50 39 39z"/>
      <circle cx="50" cy="50" r="26"/>
      <path d="M50 24v52M24 50h52"/>
    </svg></div>`;
  };

  V.taskCard = function (t, opts) {
    opts = opts || {};
    const iconName = t.kind === 'rev' ? 'refresh' : t.kind === 'extra' ? 'note' : t.kind === 'done' ? 'check' : 'book2';
    const statusLabel = t.status === 'done' ? '<span class="pill">تم ✓</span>'
      : t.status === 'partial' ? '<span class="pill gold">جزئي</span>'
      : t.status === 'skip' ? '<span class="pill gray">مؤجل</span>' : '';
    const acts = opts.noActs ? '' : t.status === 'done' ? '' : `
      <div class="acts">
        <button class="btn primary sm" data-act="done" data-id="${esc(t.id)}">${t.kind === 'rev' ? 'قيّم المراجعة' : 'تم'}</button>
        ${t.kind !== 'done' ? `<button class="btn ghost sm" data-act="partial" data-id="${esc(t.id)}">جزئي</button>` : ''}
        <button class="btn ghost sm" data-act="skip" data-id="${esc(t.id)}">لاحقًا</button>
      </div>`;
    return `<div class="task ${t.kind} ${t.status === 'done' ? 'done' : ''}" data-task="${esc(t.id)}">
      <div class="lead">${W.icon(iconName, 20)}</div>
      <div class="body">
        <div class="row between">
          <div class="t">${esc(t.title)}</div>
          ${statusLabel}
        </div>
        <div class="d">${esc(t.desc || '')}</div>
        ${t.meta ? `<div class="d" style="color:var(--gold)">${esc(t.meta)}</div>` : ''}
        <div class="d row" style="gap:10px;margin-top:4px">
          <span>${W.icon('clock', 13)} ${t.est} د</span>
          ${t.included === false ? '<span class="pill gray">مؤجلة لوقت أوسع</span>' : ''}
        </div>
        ${acts}
      </div>
    </div>`;
  };

  /* ---------- home ---------- */
  V.home = function () {
    const s = S();
    const st = E.stats();
    const tasks = E.todayTasks();
    const next = tasks.find((t) => t.status !== 'done' && t.kind !== 'done');
    const wk = E.summary(7), mo = E.summary(30);
    const bal = E.balance();
    const di = E.dayInfo(W.todayKey());
    const name = s.profile.name ? `، ${s.profile.name}` : '';
    const hour = new Date().getHours();
    const greet = hour < 12 ? 'صباح الورد' : hour < 18 ? 'نهارك ورد' : 'مساء الورد';

    if (!s.plan) {
      return {
        title: 'وِرد',
        body: `<div class="card center" style="padding:28px 20px">
            <div style="font-size:38px;margin-bottom:6px">🌿</div>
            <h2>أهلًا بك في وِرد</h2>
            <p class="muted" style="margin:6px 0 18px">ابدأ بخطة حفظ تناسبك، وهنبني لك مهام يومية واضحة</p>
            <button class="btn primary block" data-go="/onboard">إنشاء خطة الحفظ</button>
          </div>`
      };
    }

    const cont = s.lastRead;
    const contCard = cont ? `<button class="card tight" style="width:100%;text-align:right" data-go="/read/${cont.s}">
        <div class="row between">
          <div class="row" style="gap:10px">
            <div class="num-badge">${cont.p}</div>
            <div><div style="font-weight:700;font-size:14px">متابعة القراءة</div>
            <div class="tiny muted">${esc(W.surahName(cont.s))} · صفحة ${cont.p}</div></div>
          </div>
          <span class="chev muted">‹</span>
        </div></button>` : '';

    return {
      title: greet,
      sub: `${W.fmtGreg(W.todayKey())} · ${W.hijri(W.todayKey())}`,
      body: `
      <div class="hero">
        ${V.ornament()}
        <div class="hero-row">
          ${V.ring(st.pct)}
          <div class="grow">
            <h1>السلام عليكم${esc(name)}</h1>
            <div class="date">${esc(W.hijri(W.todayKey()))}</div>
            <div class="date">${esc(W.fmtGreg(W.todayKey()))}</div>
          </div>
        </div>
        <div class="divider" style="background:rgba(255,255,255,.14);margin:16px 0 12px"></div>
        <div class="row" style="justify-content:space-between;text-align:center">
          <div class="grow"><div style="font-size:19px;font-weight:800">${st.juzCount}</div><div class="tiny" style="color:#BFD6C9">جزء</div></div>
          <div class="grow"><div style="font-size:19px;font-weight:800">${st.surahCount}</div><div class="tiny" style="color:#BFD6C9">سورة</div></div>
          <div class="grow"><div style="font-size:19px;font-weight:800">${st.mem}</div><div class="tiny" style="color:#BFD6C9">آية</div></div>
          <div class="grow"><div style="font-size:19px;font-weight:800">${st.streak}</div><div class="tiny" style="color:#BFD6C9">يوم متتابع</div></div>
        </div>
      </div>

      ${bal.active ? `<div class="card tight" style="margin-top:14px;background:var(--gold-soft);border-color:transparent">
        <div class="row" style="gap:8px"><span>${W.icon('refresh', 18)}</span>
        <div class="small" style="font-weight:600">${esc(bal.msg)}</div></div></div>` : ''}

      <div class="section">
        <div class="section-head"><h2>ماذا أفعل الآن؟</h2><a class="link" data-go="/today">كل مهام اليوم</a></div>
        ${next ? V.taskCard(next) : `<div class="card center"><div style="font-size:26px">✅</div>
          <div style="font-weight:700;margin-top:6px">خلصت مهام النهاردة</div>
          <div class="muted small">تقبّل الله — ولو حابب تزيد، ابدأ جلسة من الزر تحت</div></div>`}
      </div>

      <div class="section">
        <div class="statgrid three">
          <div class="stat"><div class="n">${wk.hifzPages}</div><div class="l">صفحات حفظ (٧ أيام)</div></div>
          <div class="stat"><div class="n">${wk.revPages}</div><div class="l">صفحات مراجعة</div></div>
          <div class="stat"><div class="n">${mo.active}</div><div class="l">يوم نشاط (٣٠ يوم)</div></div>
        </div>
      </div>

      <div class="section">
        <div class="grid2">
          <button class="card tight" style="text-align:right" data-act="quick-hifz">
            <div class="row" style="gap:8px">${W.icon('plus', 18)}<b style="font-size:14px">تسجيل حفظ</b></div>
            <div class="tiny muted" style="margin-top:2px">سجّل وردًا خارج الخطة</div>
          </button>
          <button class="card tight" style="text-align:right" data-act="quick-session">
            <div class="row" style="gap:8px">${W.icon('play', 18)}<b style="font-size:14px">بدء جلسة</b></div>
            <div class="tiny muted" style="margin-top:2px">حفظ أو مراجعة بمؤقت</div>
          </button>
        </div>
      </div>

      ${contCard ? `<div class="section">${contCard}</div>` : ''}

      <div class="section">
        <div class="card">
          <div class="row between" style="margin-bottom:8px">
            <b style="font-size:14px">إنجاز اليوم</b>
            <span class="badge-num">${di.hifzPages + di.revPages} صفحة</span>
          </div>
          <div class="bar"><i style="width:${Math.min(100, ((di.hifzPages + di.revPages) / Math.max(1, (S().plan.unit === 'pages' ? S().plan.dailyPages : 1) * 2)) * 100)}%"></i></div>
          <div class="row between tiny muted" style="margin-top:6px">
            <span>حفظ ${di.hifzPages} · مراجعة ${di.revPages}</span>
            <span>${di.minutes} دقيقة</span>
          </div>
        </div>
      </div>`
    };
  };

  /* ---------- today ---------- */
  V.today = function () {
    const k = W.todayKey();
    const s = S();
    if (!s.plan) return V.home();
    const tasks = E.todayTasks(k);
    const budget = s.settings.budget || 0;
    const fitted = budget ? E.fitToBudget(tasks, budget) : { tasks: tasks.map((t) => Object.assign({ included: true }, t)), used: tasks.reduce((a, t) => a + t.est, 0) };
    const bal = E.balance();
    const pending = E.pendingDays();
    const di = E.dayInfo(k);

    return {
      title: 'مهام اليوم',
      sub: `${W.fmtGreg(k)} · ${W.hijri(k)}`,
      body: `
      <div class="section" style="margin-top:8px">
        <div class="card tight">
          <div class="row between">
            <b style="font-size:13.5px">الوقت المتاح النهاردة</b>
            <span class="tiny muted">${fitted.used} دقيقة مخططة</span>
          </div>
          <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap">
            ${[0, 20, 30, 45, 60, 90].map((m) => `<button class="chip ${budget === m ? 'on' : ''}" data-budget="${m}">${m ? m + ' د' : 'مفتوح'}</button>`).join('')}
          </div>
          ${budget ? `<div class="tiny muted" style="margin-top:8px">الترتيب اتظبط على ${budget} دقيقة: الأهم الأول، والباقي مؤجل مش ملغي.</div>` : ''}
        </div>
      </div>

      ${bal.active ? `<div class="card tight" style="background:var(--gold-soft);border-color:transparent;margin-bottom:12px">
        <div class="row" style="gap:8px"><span>${W.icon('refresh', 18)}</span><div class="small" style="font-weight:600">${esc(bal.msg)}</div></div></div>` : ''}

      ${pending > 2 ? `<div class="card tight" style="margin-bottom:12px">
        <div class="small"><b>${pending} يوم فيه مهام ناقصة.</b> مش مشكلة — بنوزعها على الأيام الجاية بالتدريج، ومفيش حاجة بتتلغي.</div></div>` : ''}

      <div class="stack">
        ${fitted.tasks.map((t) => V.taskCard(t)).join('') || '<div class="empty">مفيش مهام — اضبط الخطة</div>'}
      </div>

      <div class="section">
        <div class="row between" style="margin-bottom:8px"><b style="font-size:14px">ملخص اليوم</b></div>
        <div class="statgrid three">
          <div class="stat"><div class="n">${di.hifzPages}</div><div class="l">صفحة حفظ</div></div>
          <div class="stat"><div class="n">${di.revPages}</div><div class="l">صفحة مراجعة</div></div>
          <div class="stat"><div class="n">${di.minutes}</div><div class="l">دقيقة</div></div>
        </div>
      </div>

      <button class="btn ghost block" data-act="quick-session" style="margin-top:6px">${W.icon('play', 18)} بدء جلسة حرة</button>`
    };
  };

  /* ---------- reader ---------- */
  V.reader = function (params) {
    const s = S();
    const st = E.stats();
    const mode = params.mode || 'surahs';
    const head = `<div class="section" style="margin-top:6px">
      <div class="row" style="gap:8px">
        <div class="row grow" style="gap:8px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:0 12px;height:44px">
          ${W.icon('search', 18)}<input id="qsearch" placeholder="ابحث عن سورة أو آية" style="border:none;background:transparent;outline:none;flex:1;height:100%">
        </div>
        <button class="iconbtn" style="background:var(--card);border:1px solid var(--line)" data-act="goto">${W.icon('target', 20)}</button>
      </div>
      <div class="row" style="gap:6px;margin-top:10px">
        <button class="chip ${mode === 'surahs' ? 'on' : ''}" data-readmode="surahs">السور</button>
        <button class="chip ${mode === 'juz' ? 'on' : ''}" data-readmode="juz">الأجزاء</button>
        <button class="chip ${mode === 'pages' ? 'on' : ''}" data-readmode="pages">الصفحات</button>
        <div class="grow"></div>
        ${s.lastRead ? `<button class="chip gold" data-go="/read/${s.lastRead.s}">${W.icon('play', 14)} متابعة</button>` : ''}
      </div>
    </div>`;

    if (mode === 'juz') {
      let html = '';
      for (let j = 1; j <= 30; j++) {
        const list = W.ayahs.filter((a) => a.j === j);
        const mem = list.filter((a) => E.isMem(W.key(a.s, a.a))).length;
        const pct = Math.round((mem / list.length) * 100);
        html += `<div class="list-item" data-juz="${j}">
          <div class="num-badge">${j}</div>
          <div class="grow"><div class="li-title">الجزء ${j}</div>
          <div class="li-sub">${mem} من ${list.length} آية · صفحة ${list[0].p}</div>
          <div class="bar thin" style="margin-top:6px"><i style="width:${pct}%"></i></div></div>
          <span class="chev muted">‹</span></div>`;
      }
      return { title: 'المصحف', body: head + `<div class="list">${html}</div>` };
    }

    if (mode === 'pages') {
      return {
        title: 'المصحف',
        body: head + `<div class="section"><div class="grid2" id="pagegrid">
          ${Array.from({ length: 604 }, (_, i) => {
            const p = i + 1;
            return `<button class="card tight" style="text-align:center;padding:10px" data-page="${p}">
              <div style="font-weight:700">${p}</div>
              <div class="tiny muted">${esc(W.surahName(W.ayahs.find((a) => a.p === p).s))}</div></button>`;
          }).join('')}
        </div></div>`
      };
    }

    // surah list
    let html = '';
    for (const su of W.surahs) {
      const total = su.ayahs.length;
      let mem = 0;
      for (let a = 1; a <= total; a++) if (E.isMem(W.key(su.n, a))) mem++;
      const pct = Math.round((mem / total) * 100);
      html += `<button class="list-item" data-go="/read/${su.n}">
        <div class="num-badge">${su.n}</div>
        <div class="grow">
          <div class="row between"><div class="li-title">${esc(su.name)}</div>
          <div class="tiny muted">${W.pl(total, 'آية', 'آيتان', 'آيات', 'آية')}</div></div>
          <div class="li-sub">${esc(su.type)} · صفحة ${su.ayahs[0].p}</div>
          ${mem ? `<div class="bar thin" style="margin-top:6px"><i style="width:${pct}%"></i></div>` : ''}
        </div>
        <span class="chev muted">‹</span>
      </button>`;
    }
    return { title: 'المصحف', body: head + `<div class="list">${html}</div>` };
  };

  V.readSurah = function (params) {
    const su = parseInt(params.s, 10) || 1;
    const data = W.surahs[su - 1];
    const fs = S().settings.quranSize || 20;
    const cur = S().lastRead;
    let ayahs = '';
    data.ayahs.forEach((a, i) => {
      const k = W.key(su, i + 1);
      const rec = S().ayahs[k];
      const cls = rec && rec.st === 'mastered' ? 'mem' : rec ? 'mem' : (cur && cur.s === su && cur.a === i + 1 ? 'cur' : '');
      ayahs += `<span class="ay ${cls}" data-ayah="${i + 1}">${a.t}<span class="aynum">${i + 1}</span></span> `;
    });
    const showBism = su !== 1 && su !== 9;
    return {
      title: data.name,
      sub: `${data.type} · ${data.ayahs.length} آية · صفحة ${data.ayahs[0].p}`,
      back: true,
      actions: `<button class="iconbtn" data-act="surah-menu" data-s="${su}">${W.icon('more', 22)}</button>`,
      body: `<div class="mushaf" id="mushaf" style="font-size:${fs}px">
        <div class="surah-head"><div class="nm">سورة ${esc(data.name)}</div>
        <div class="meta">${esc(data.type)} · ${data.ayahs.length} آية</div></div>
        ${showBism ? `<div class="bism">${W.Q.bismillah}</div>` : ''}
        ${ayahs}
      </div>
      <div class="row" style="gap:8px;margin-top:14px">
        <button class="btn ghost grow" data-readmode="surahs" data-act="reader-back">كل السور</button>
        <button class="btn grow" data-act="mark-page" data-s="${su}">${W.icon('bookmark', 17)} مرجعية</button>
      </div>`
    };
  };

  V.readPage = function (params) {
    const p = parseInt(params.p, 10) || 1;
    const list = W.ayahs.filter((a) => a.p === p);
    const fs = S().settings.quranSize || 20;
    let body = '';
    let lastS = 0;
    for (const a of list) {
      if (a.s !== lastS) {
        body += `<div class="surah-head" style="padding:8px 0 2px"><div class="nm" style="font-size:18px">سورة ${esc(W.surahName(a.s))}</div></div>`;
        if (a.a === 1 && a.s !== 1 && a.s !== 9) body += `<div class="bism">${W.Q.bismillah}</div>`;
        lastS = a.s;
      }
      const k = W.key(a.s, a.a);
      body += `<span class="ay ${E.isMem(k) ? 'mem' : ''}" data-ayah="${a.a}" data-s="${a.s}">${a.t}<span class="aynum">${a.a}</span></span> `;
    }
    return {
      title: `صفحة ${p}`,
      sub: `${esc(W.surahName(list[0].s))}${list[list.length - 1].s !== list[0].s ? ' — ' + esc(W.surahName(list[list.length - 1].s)) : ''}`,
      back: true,
      body: `<div class="mushaf" style="font-size:${fs}px">${body}</div>
        <div class="row" style="gap:8px;margin-top:14px">
          <button class="btn ghost grow" data-page="${Math.max(1, p - 1)}">الصفحة السابقة</button>
          <button class="btn ghost grow" data-page="${Math.min(604, p + 1)}">الصفحة التالية</button>
        </div>`
    };
  };
})();
