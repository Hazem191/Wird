/* وِرد — engine: plan, daily tasks, revision scheduling, stats */
(function () {
  const W = window.W;
  const E = (W.engine = {});
  const S = () => W.S;

  const MEM = { mem: 1, mastered: 1, needs: 1 };
  const isMem = (k) => {
    const r = W.S.ayahs[k];
    return !!(r && MEM[r.st]);
  };
  E.isMem = isMem;

  /* ---------- plan geometry ---------- */
  const idx = (s, a) => W.surahStart[s] + a - 1;
  const at = (i) => W.ayahs[i];
  E.idx = idx;

  E.curriculum = function () {
    const p = S().plan;
    if (!p) return [];
    const a = idx(p.startSurah, p.startAyah);
    const b = idx(p.endSurah, p.endAyah);
    if (b < a) return [];
    return W.ayahs.slice(a, b + 1);
  };

  E.nextIndex = function (cur) {
    cur = cur || E.curriculum();
    for (let i = 0; i < cur.length; i++) if (!isMem(W.key(cur[i].s, cur[i].a))) return i;
    return cur.length;
  };

  E.segments = function (ayahs) {
    const out = [];
    for (const a of ayahs) {
      const last = out[out.length - 1];
      if (last && last.s === a.s && last.a2 === a.a - 1) last.a2 = a.a;
      else out.push({ s: a.s, a1: a.a, a2: a.a });
    }
    for (const seg of out) {
      let p = 0, prev = -1;
      for (let a = seg.a1; a <= seg.a2; a++) {
        const pg = W.ayah(seg.s, a).p;
        if (pg !== prev) { p++; prev = pg; }
      }
      seg.pages = p;
      seg.ayahs = seg.a2 - seg.a1 + 1;
    }
    return out;
  };
  E.pagesOf = function (s, a1, a2) {
    let p = 0, prev = -1;
    for (let a = a1; a <= a2; a++) {
      const pg = W.ayah(s, a).p;
      if (pg !== prev) { p++; prev = pg; }
    }
    return p;
  };

  /* ---------- day log ---------- */
  E.day = function (k) {
    const d = S().days;
    if (!d[k]) d[k] = { tasks: {}, minutes: 0 };
    return d[k];
  };
  E.dayInfo = function (k) {
    const d = S().days[k];
    const hifz = d && d.hifz ? d.hifz : null;
    const rev = d && d.rev ? d.rev : null;
    const extra = d && d.extra ? d.extra : null;
    const hp = hifz ? hifz.pages : 0;
    const rp = rev ? rev.pages : 0;
    return {
      hifz, rev, extra,
      hifzPages: hp, revPages: rp,
      pages: hp + rp,
      any: !!(hifz || rev || extra),
      minutes: d ? d.minutes || 0 : 0,
      tasks: d ? d.tasks || {} : {}
    };
  };

  /* ---------- daily target ---------- */
  E.dailyTarget = function () {
    const p = S().plan;
    if (!p) return null;
    const cur = E.curriculum();
    const startIdx = E.nextIndex(cur);
    if (startIdx >= cur.length) return { finished: true, segments: [], pages: 0, ayahs: 0 };
    let count;
    if (p.unit === 'ayahs') {
      count = p.dailyAyahs || 5;
    } else {
      const pages = new Set();
      let i = startIdx;
      while (i < cur.length && pages.size < (p.dailyPages || 1)) {
        pages.add(cur[i].p);
        i++;
      }
      count = Math.max(1, i - startIdx);
    }
    // gentle redistribution of unfinished days (max 1.5x, never a punishment)
    const pending = E.pendingDays();
    let factor = Math.min(1.5, 1 + 0.08 * Math.min(6, pending));
    // smart balance: revision debt slows new hifz
    const bal = E.balance();
    if (bal && bal.active) factor *= bal.factor;
    count = Math.max(1, Math.round(count * factor));
    const take = cur.slice(startIdx, Math.min(cur.length, startIdx + count));
    const segments = E.segments(take);
    const pages = segments.reduce((a, s) => a + s.pages, 0);
    return { segments, pages, ayahs: take.length, startIdx, pending, factor };
  };

  E.pendingDays = function () {
    const p = S().plan;
    if (!p) return 0;
    const today = W.todayKey();
    let n = 0, k = p.startDate;
    let guard = 0;
    while (k < today && guard++ < 400) {
      const rest = (p.restDays || []).indexOf(W.dow(k)) >= 0;
      if (!rest) {
        const di = E.dayInfo(k);
        if (!di.hifz) n++;
      }
      k = W.addDays(k, 1);
    }
    return n;
  };

  /* ---------- revisions ---------- */
  E.dueRevisions = function (dateKey) {
    const t = dateKey || W.todayKey();
    return S().revisions.filter((r) => !r.done && r.due <= t);
  };

  E.bucketOf = function (r) {
    if (r.stage <= 1) return 'near';
    if (r.stage <= 3) return 'mid';
    return 'far';
  };
  E.BUCKET_LABEL = { near: 'مراجعة قريبة', mid: 'مراجعة متوسطة', far: 'مراجعة بعيدة' };

  E.scheduleRevisions = function (s, a1, a2, dateKey) {
    const p = S().plan;
    const iv = (S().settings.intervals || [1, 3, 7, 14, 30, 60]);
    S().revisions.push({
      id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      s, a1, a2,
      pages: E.pagesOf(s, a1, a2),
      created: dateKey,
      due: W.addDays(dateKey, iv[0] || 1),
      stage: 0,
      lastGrade: null,
      lastAt: null,
      done: false,
      hist: []
    });
  };

  E.gradeRevision = function (r, grade, dateKey) {
    const iv = S().settings.intervals || [1, 3, 7, 14, 30, 60];
    const t = dateKey || W.todayKey();
    r.lastGrade = grade;
    r.lastAt = t;
    r.hist = (r.hist || []).concat([grade]).slice(-6);
    if (grade === 'excellent') r.stage = Math.min(iv.length - 1, r.stage + 1);
    else if (grade === 'good') r.stage = Math.min(iv.length - 1, r.stage);
    else if (grade === 'more') r.stage = Math.max(0, r.stage - 1);
    else if (grade === 'weak') r.stage = 0;
    const gap = grade === 'weak' ? 1 : grade === 'more' ? Math.max(1, iv[r.stage] - 1) : iv[r.stage];
    r.due = W.addDays(t, gap);
    r.done = false;
    // update ayah mastery
    for (let a = r.a1; a <= r.a2; a++) {
      const k = W.key(r.s, a);
      const rec = S().ayahs[k] || (S().ayahs[k] = { st: 'mem', d: r.created, m: 2 });
      if (grade === 'weak') { rec.st = 'needs'; rec.m = 1; }
      else if (grade === 'more') { rec.st = 'needs'; rec.m = Math.min(rec.m || 2, 2); }
      else if (grade === 'excellent' && r.stage >= iv.length - 2) { rec.st = 'mastered'; rec.m = 3; }
      else { if (rec.st !== 'mastered') { rec.st = 'mem'; rec.m = Math.max(rec.m || 2, 2); } }
    }
    return r;
  };

  /* ---------- smart balance ---------- */
  E.balance = function () {
    const p = S().plan;
    const due = E.dueRevisions();
    if (!due.length) return { active: false, factor: 1, due: 0, duePages: 0, msg: '' };
    const duePages = due.reduce((a, r) => a + (r.pages || 1), 0);
    const daily = p ? (p.unit === 'ayahs' ? (p.dailyAyahs || 5) : (p.dailyPages || 1) * 15) : 0;
    const planPages = p && p.unit === 'pages' ? p.dailyPages || 1 : Math.max(1, Math.round(daily / 15));
    const heavy = duePages >= Math.max(3, planPages * 2.5);
    let factor = 1;
    if (heavy) factor = duePages >= planPages * 4 ? 0.4 : 0.6;
    return {
      active: heavy,
      factor,
      due: due.length,
      duePages,
      msg: heavy
        ? `عندك ${W.pl(duePages, 'صفحة مراجعة', 'صفحتين مراجعة', 'صفحات مراجعة', 'صفحة مراجعة')} مستحقة — قلّلنا الحفظ الجديد النهاردة لحد ما تلحق المراجعة`
        : ''
    };
  };

  /* ---------- today's tasks ---------- */
  E.todayTasks = function (dateKey) {
    const k = dateKey || W.todayKey();
    const p = S().plan;
    const out = [];
    const di = E.dayInfo(k);

    if (p) {
      const tgt = E.dailyTarget();
      if (tgt && tgt.finished) {
        out.push({ id: 'finished', kind: 'done', title: 'أتممت هدف الخطة', desc: 'بارك الله فيك — واصل المراجعة', est: 0, status: 'done' });
      } else if (tgt && tgt.segments.length) {
        const label = tgt.segments.map((s) => (s.a1 === s.a2 ? `${W.surahName(s.s)} : ${s.a1}` : `${W.surahName(s.s)} : ${s.a1}–${s.a2}`)).join(' · ');
        out.push({
          id: 'hifz', kind: 'hifz', title: 'حفظ جديد', desc: label,
          meta: `${W.pl(tgt.pages, 'صفحة', 'صفحتان', 'صفحات', 'صفحة')} · ${W.pl(tgt.ayahs, 'آية', 'آيتان', 'آيات', 'آية')}`,
          segments: tgt.segments, pages: tgt.pages, ayahs: tgt.ayahs,
          est: Math.max(5, Math.round(tgt.pages * 9)),
          status: (di.tasks || {}).hifz || null
        });
      }
    }

    const due = E.dueRevisions(k);
    const groups = { near: [], mid: [], far: [] };
    due.forEach((r) => groups[E.bucketOf(r)].push(r));
    ['near', 'mid', 'far'].forEach((b) => {
      const list = groups[b];
      if (!list.length) return;
      const pages = list.reduce((a, r) => a + (r.pages || 1), 0);
      const oldest = list.map((r) => r.due).sort()[0];
      out.push({
        id: 'rev:' + b, kind: 'rev', bucket: b,
        title: E.BUCKET_LABEL[b],
        desc: list.length === 1
          ? `${W.rangeLabel(list[0].s, list[0].a1, list[0].a2)}`
          : `${list.length} ${list.length === 2 ? 'مقطعان' : 'مقاطع'} · ${W.pl(pages, 'صفحة', 'صفحتان', 'صفحات', 'صفحة')}`,
        meta: `مستحقة من ${W.diffDays(oldest, k) === 0 ? 'النهاردة' : W.diffDays(oldest, k) + ' يوم'}`,
        refs: list.map((r) => r.id), pages,
        est: Math.max(4, Math.round(pages * 3.5)),
        status: (di.tasks || {})['rev:' + b] || null
      });
    });

    if (p && p.extras) {
      out.push({
        id: 'extra', kind: 'extra', title: 'تدبّر وقراءة',
        desc: 'قراءة تفسير أو تدبر صفحة من وردك', est: 10,
        status: (di.tasks || {}).extra || null
      });
    }
    return out;
  };

  /* ---------- time budget (smart daily scheduling) ---------- */
  E.fitToBudget = function (tasks, minutes) {
    // keep the natural order (hifz, near, mid, far, extra) but decide inclusion by priority
    const rank = (t) => {
      if (t.kind === 'hifz') return 0;
      if (t.kind === 'rev') return t.bucket === 'near' ? 1 : t.bucket === 'mid' ? 2 : 3;
      if (t.kind === 'extra') return 5;
      return 6;
    };
    const order = tasks.map((t, i) => ({ t, i })).sort((a, b) => rank(a.t) - rank(b.t) || a.i - b.i);
    let used = 0;
    const included = {};
    order.forEach(({ t }) => {
      const fits = used + t.est <= minutes || used === 0;
      included[t.id] = fits;
      if (fits) used += t.est;
    });
    return { tasks: tasks.map((t) => Object.assign({}, t, { included: included[t.id] })), used, over: used > minutes };
  };

  /* ---------- completion ---------- */
  E.completeHifz = function (task, dateKey) {
    const k = dateKey || W.todayKey();
    const d = E.day(k);
    const first = task.segments[0], last = task.segments[task.segments.length - 1];
    d.hifz = {
      s: first.s, a1: first.a1, a2: last.a2,
      segments: task.segments,
      pages: task.pages, ayahs: task.ayahs,
      at: new Date().toISOString()
    };
    d.tasks.hifz = 'done';
    d.minutes = (d.minutes || 0) + task.est;
    task.segments.forEach((seg) => {
      for (let a = seg.a1; a <= seg.a2; a++) {
        S().ayahs[W.key(seg.s, a)] = { st: 'mem', d: k, m: 2 };
      }
      E.scheduleRevisions(seg.s, seg.a1, seg.a2, k);
    });
    S().sessions.push({
      id: 's' + Date.now().toString(36),
      type: 'hifz', s: first.s, a1: first.a1, a2: last.a2,
      segments: task.segments, pages: task.pages, ayahs: task.ayahs,
      at: k, ts: Date.now(), minutes: task.est, auto: true
    });
    S().lastRead = { s: first.s, a: first.a1, p: W.ayah(first.s, first.a1).p };
    W.save();
    return d;
  };

  E.markPartial = function (task, dateKey) {
    const k = dateKey || W.todayKey();
    const d = E.day(k);
    d.tasks[task.id] = 'partial';
    W.save();
  };
  E.markSkip = function (task, dateKey) {
    const k = dateKey || W.todayKey();
    const d = E.day(k);
    d.tasks[task.id] = 'skip';
    W.save();
  };

  E.completeRevision = function (task, grade, dateKey) {
    const k = dateKey || W.todayKey();
    const d = E.day(k);
    const refs = S().revisions.filter((r) => task.refs.indexOf(r.id) >= 0);
    refs.forEach((r) => E.gradeRevision(r, grade, k));
    const pages = refs.reduce((a, r) => a + (r.pages || 1), 0);
    const s0 = refs[0];
    d.rev = { pages, count: refs.length, grade, at: new Date().toISOString() };
    d.tasks[task.id] = 'done';
    d.minutes = (d.minutes || 0) + task.est;
    S().sessions.push({
      id: 's' + Date.now().toString(36) + 'r',
      type: 'rev', s: s0.s, a1: s0.a1, a2: s0.a2,
      pages, count: refs.length, grade, at: k, ts: Date.now(), minutes: task.est, auto: true
    });
    W.save();
    return d;
  };

  E.completeExtra = function (task, dateKey) {
    const k = dateKey || W.todayKey();
    const d = E.day(k);
    d.extra = { at: new Date().toISOString() };
    d.tasks.extra = 'done';
    d.minutes = (d.minutes || 0) + task.est;
    S().sessions.push({ id: 's' + Date.now().toString(36) + 'x', type: 'read', pages: 0, at: k, ts: Date.now(), minutes: task.est, auto: true });
    W.save();
    return d;
  };

  /* log hifz outside the plan (spec §4) */
  E.logManual = function (o) {
    const k = o.date || W.todayKey();
    const d = E.day(k);
    const pages = E.pagesOf(o.s, o.a1, o.a2);
    for (let a = o.a1; a <= o.a2; a++) {
      S().ayahs[W.key(o.s, a)] = { st: o.status || 'mem', d: k, m: o.mastery || 2 };
    }
    if (o.type !== 'read') E.scheduleRevisions(o.s, o.a1, o.a2, k);
    d.tasks = d.tasks || {};
    if (!d.hifz && o.type === 'hifz') {
      d.hifz = { s: o.s, a1: o.a1, a2: o.a2, segments: [{ s: o.s, a1: o.a1, a2: o.a2, pages }], pages, ayahs: o.a2 - o.a1 + 1, at: new Date().toISOString() };
      d.tasks.hifz = 'done';
    }
    d.minutes = (d.minutes || 0) + (o.minutes || 0);
    S().sessions.push({
      id: 's' + Date.now().toString(36) + 'm',
      type: o.type || 'hifz', s: o.s, a1: o.a1, a2: o.a2, pages,
      at: k, ts: Date.now(), minutes: o.minutes || 0, reps: o.reps || 0,
      focus: o.focus || 3, mastery: o.mastery || 2, notes: o.notes || '', manual: true
    });
    W.save();
  };

  /* ---------- stats ---------- */
  E.stats = function () {
    const S0 = S();
    let mem = 0, mastered = 0, needs = 0;
    for (const k in S0.ayahs) {
      const r = S0.ayahs[k];
      if (MEM[r.st]) mem++;
      if (r.st === 'mastered') mastered++;
      if (r.st === 'needs') needs++;
    }
    const juzDone = [];
    const surahDone = [];
    for (let j = 1; j <= 30; j++) {
      const list = W.ayahs.filter((a) => a.j === j);
      if (list.every((a) => isMem(W.key(a.s, a.a)))) juzDone.push(j);
    }
    for (let s = 1; s <= 114; s++) {
      const list = W.surahs[s - 1].ayahs;
      let ok = true;
      for (let a = 1; a <= list.length; a++) if (!isMem(W.key(s, a))) { ok = false; break; }
      if (ok) surahDone.push(s);
    }
    const streak = E.streak();
    return {
      mem, mastered, needs,
      total: W.TOTAL,
      pct: (mem / W.TOTAL) * 100,
      juzCount: juzDone.length, juzDone,
      surahCount: surahDone.length, surahDone,
      streak,
      bestStreak: Math.max(S0.bestStreak || 0, streak)
    };
  };

  E.streak = function () {
    const today = W.todayKey();
    let k = E.dayInfo(today).any ? today : W.addDays(today, -1);
    let n = 0, guard = 0;
    while (guard++ < 2000) {
      if (E.dayInfo(k).any) { n++; k = W.addDays(k, -1); }
      else break;
    }
    const best = W.S.bestStreak || 0;
    if (n > best) { W.S.bestStreak = n; }
    return n;
  };

  E.summary = function (days) {
    let hifzPages = 0, revPages = 0, active = 0, minutes = 0, ayahs = 0;
    const today = W.todayKey();
    for (let i = 0; i < days; i++) {
      const k = W.addDays(today, -i);
      const di = E.dayInfo(k);
      hifzPages += di.hifzPages;
      revPages += di.revPages;
      minutes += di.minutes;
      if (di.any) active++;
      if (di.hifz && di.hifz.ayahs) ayahs += di.hifz.ayahs;
    }
    return { hifzPages, revPages, active, minutes, ayahs };
  };

  E.adherence = function () {
    const p = S().plan;
    if (!p) return 0;
    const today = W.todayKey();
    let planned = 0, done = 0, k = p.startDate, guard = 0;
    while (k <= today && guard++ < 1000) {
      const rest = (p.restDays || []).indexOf(W.dow(k)) >= 0;
      if (!rest) {
        planned++;
        if (E.dayInfo(k).hifz) done++;
      }
      k = W.addDays(k, 1);
    }
    return planned ? (done / planned) * 100 : 0;
  };

  E.weekly = function () {
    const today = W.todayKey();
    const out = [];
    for (let i = 7; i >= 0; i--) {
      const end = W.addDays(today, -i * 7);
      const start = W.addDays(end, -6);
      let h = 0, r = 0;
      for (let d = 0; d < 7; d++) {
        const di = E.dayInfo(W.addDays(start, d));
        h += di.hifzPages; r += di.revPages;
      }
      out.push({ label: W.parse(start).getDate() + '/' + (W.parse(start).getMonth() + 1), hifz: h, rev: r });
    }
    return out;
  };

  E.monthActivity = function (year, month) {
    const first = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const days = new Date(year, month + 1, 0).getDate();
    const out = [];
    for (let d = 1; d <= days; d++) {
      const k = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      out.push({ k, d, di: E.dayInfo(k) });
    }
    return out;
  };

  E.level = function (pages) {
    if (!pages) return 0;
    if (pages < 1) return 1;
    if (pages < 2) return 2;
    if (pages < 4) return 3;
    return 4;
  };

  E.heatmap = function (weeks) {
    weeks = weeks || 26;
    const today = W.todayKey();
    const end = W.addDays(today, 6 - W.dow(today));
    const start = W.addDays(end, -(weeks * 7 - 1));
    const cols = [];
    for (let w = 0; w < weeks; w++) {
      const col = [];
      for (let d = 0; d < 7; d++) {
        const k = W.addDays(start, w * 7 + d);
        const future = k > today;
        col.push({ k, level: future ? -1 : E.level(E.dayInfo(k).pages) });
      }
      cols.push(col);
    }
    return cols;
  };

  E.achievements = function () {
    const st = E.stats();
    const su = E.summary(3650);
    const totalPages = su.hifzPages;
    const list = [
      { id: 'first', icon: '🌱', t: 'أول يوم حفظ', d: 'سجّلت أول جلسة حفظ', on: st.mem > 0 },
      { id: 'week', icon: '🌿', t: 'أسبوع استمرار', d: '٧ أيام متتالية', on: st.streak >= 7 || st.bestStreak >= 7 },
      { id: 'surah1', icon: '📖', t: 'أول سورة كاملة', d: 'أتممت حفظ سورة كاملة', on: st.surahCount >= 1 },
      { id: 'juz1', icon: '🕌', t: 'أول جزء', d: 'أتممت حفظ جزء كامل', on: st.juzCount >= 1 },
      { id: 'd30', icon: '⭐', t: '٣٠ يوم استمرار', d: 'شهر كامل بلا انقطاع', on: st.bestStreak >= 30 },
      { id: 'juz10', icon: '🏅', t: '١٠ أجزاء', d: 'عشرة أجزاء محفوظة', on: st.juzCount >= 10 },
      { id: 'pages100', icon: '📚', t: '١٠٠ صفحة', d: 'مئة صفحة حفظًا', on: totalPages >= 100 },
      { id: 'khatm', icon: '🌟', t: 'ختم القرآن حفظًا', d: 'أتممت حفظ القرآن كاملًا', on: st.pct >= 99.9 }
    ];
    return list;
  };

  E.goalProgress = function (g) {
    const st = E.stats();
    const w = E.summary(7), m = E.summary(30);
    switch (g.metric) {
      case 'streak': return { cur: st.streak, target: g.target };
      case 'weekly_pages': return { cur: w.hifzPages, target: g.target };
      case 'monthly_pages': return { cur: m.hifzPages, target: g.target };
      case 'juz': return { cur: st.juzCount, target: g.target };
      case 'surah': return { cur: st.surahCount, target: g.target };
      case 'rev_pages_week': return { cur: w.revPages, target: g.target };
      default: return { cur: 0, target: g.target || 1 };
    }
  };

  E.yearly = function (year) {
    year = year || new Date().getFullYear();
    const prefix = String(year) + '-';
    let hifzPages = 0, revPages = 0, activeDays = 0, minutes = 0, sessions = 0;
    const months = new Array(12).fill(0);
    for (const k in W.S.days) {
      if (k.indexOf(prefix) !== 0) continue;
      const di = E.dayInfo(k);
      hifzPages += di.hifzPages;
      revPages += di.revPages;
      minutes += di.minutes;
      if (di.any) { activeDays++; months[parseInt(k.slice(5, 7), 10) - 1] += di.pages; }
    }
    sessions = (W.S.sessions || []).filter((s) => String(s.at || '').indexOf(prefix) === 0).length;
    const st = E.stats();
    return {
      year, hifzPages, revPages, activeDays, minutes, sessions, months,
      juzCount: st.juzCount, surahCount: st.surahCount, bestStreak: st.bestStreak,
      mem: st.mem, pct: st.pct
    };
  };
})();
