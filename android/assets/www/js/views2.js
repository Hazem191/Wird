/* وِرد — views part 2: progress, more, sub-screens, onboarding */
(function () {
  const W = window.W;
  const E = W.engine;
  const S = () => W.S;
  const V = (W.views = W.views || {});
  const esc = W.esc;

  const juzFirst = (j) => W.ayahs.find((a) => a.j === j);
  const juzLast = (j) => {
    for (let i = W.ayahs.length - 1; i >= 0; i--) if (W.ayahs[i].j === j) return W.ayahs[i];
    return W.ayahs[0];
  };
  W.juzFirst = juzFirst;
  W.juzLast = juzLast;

  const STATUS = {
    none: { label: 'لم يبدأ', cls: '' },
    doing: { label: 'قيد الحفظ', cls: 'gold' },
    mem: { label: 'محفوظ', cls: '' },
    needs: { label: 'يحتاج تثبيت', cls: 'gold' },
    mastered: { label: 'متقن', cls: 'gold' }
  };

  function surahStatus(n) {
    const total = W.surahs[n - 1].ayahs.length;
    let mem = 0, needs = 0, mastered = 0;
    for (let a = 1; a <= total; a++) {
      const r = S().ayahs[W.key(n, a)];
      if (r) { mem++; if (r.st === 'needs') needs++; if (r.st === 'mastered') mastered++; }
    }
    if (!mem) return { key: 'none', mem, total };
    if (mem >= total) return { key: needs ? 'needs' : mastered >= total ? 'mastered' : 'mem', mem, total };
    return { key: 'doing', mem, total };
  }

  /* ---------- progress hub ---------- */
  V.progress = function (params) {
    const tab = params.tab || 'map';
    const st = E.stats();
    const tabs = [
      ['map', 'الخريطة'],
      ['calendar', 'التقويم'],
      ['stats', 'الإحصائيات'],
      ['report', 'التقرير']
    ];
    const head = `<div class="row" style="gap:6px;margin:10px 0 14px;overflow-x:auto">
      ${tabs.map(([id, label]) => `<button class="chip ${tab === id ? 'on' : ''}" data-go="/progress/${id}">${label}</button>`).join('')}
    </div>`;

    if (tab === 'calendar') return { title: 'التقدم', body: head + V.calendarTab() };
    if (tab === 'stats') return { title: 'التقدم', body: head + V.statsTab() };
    if (tab === 'report') return { title: 'التقدم', body: head + V.reportTab() };

    const mapMode = params.mode || 'surahs';
    let map = '';
    if (mapMode === 'juz') {
      map = `<div class="grid2" style="gap:8px">${Array.from({ length: 30 }, (_, i) => {
        const j = i + 1;
        const list = W.ayahs.filter((a) => a.j === j);
        const mem = list.filter((a) => E.isMem(W.key(a.s, a.a))).length;
        const pct = Math.round((mem / list.length) * 100);
        return `<button class="card tight" data-juz="${j}" style="padding:11px;text-align:right">
          <div class="row between"><b>الجزء ${j}</b><span class="tiny muted">${pct}%</span></div>
          <div class="bar thin" style="margin-top:7px"><i style="width:${pct}%"></i></div>
        </button>`;
      }).join('')}</div>`;
    } else {
      map = `<div class="grid2" style="gap:8px">${W.surahs.map((su) => {
        const s = surahStatus(su.n);
        const pct = Math.round((s.mem / s.total) * 100);
        const style = s.key === 'none' ? '' : s.key === 'doing' ? 'background:var(--gold-soft);border-color:transparent' : s.key === 'needs' ? 'background:var(--gold-soft)' : 'background:var(--green-soft);border-color:transparent';
        return `<button class="card tight" data-go="/read/${su.n}" style="padding:10px;text-align:right;${style}">
          <div class="row between"><b style="font-size:13.5px">${esc(su.name)}</b><span class="tiny muted">${su.n}</span></div>
          <div class="tiny muted">${W.pl(s.total, 'آية', 'آيتان', 'آيات', 'آية')}${s.mem ? ' · ' + pct + '%' : ''}</div>
        </button>`;
      }).join('')}</div>`;
    }

    return {
      title: 'التقدم',
      body: head + `
      <div class="hero" style="padding:16px;margin-bottom:14px">
        ${V.ornament()}
        <div class="hero-row">
          ${V.ring(st.pct)}
          <div class="grow">
            <div style="font-size:15px;font-weight:700">${st.mem} آية محفوظة</div>
            <div class="date">${st.juzCount} جزء · ${st.surahCount} سورة</div>
            <div class="date">${st.mastered} آية متقنة · ${st.needs} تحتاج تثبيت</div>
          </div>
        </div>
      </div>
      <div class="row between" style="margin-bottom:10px">
        <h2 style="font-size:15px">خريطة القرآن</h2>
        <div class="row" style="gap:6px">
          <button class="chip ${mapMode === 'surahs' ? 'on' : ''}" data-go="/progress/map/surahs">سور</button>
          <button class="chip ${mapMode === 'juz' ? 'on' : ''}" data-go="/progress/map/juz">أجزاء</button>
        </div>
      </div>
      ${map}
      <div class="row" style="gap:12px;margin-top:14px;flex-wrap:wrap;font-size:11.5px" class="muted">
        <span class="muted"><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:var(--green-soft);margin-inline-end:4px"></i>محفوظ</span>
        <span class="muted"><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:var(--gold-soft);margin-inline-end:4px"></i>قيد الحفظ / يحتاج تثبيت</span>
        <span class="muted"><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:var(--card2);border:1px solid var(--line);margin-inline-end:4px"></i>لم يبدأ</span>
      </div>`
    };
  };

  /* ---------- calendar tab ---------- */
  V.calendarTab = function () {
    const now = new Date();
    if (!W._calMonth) W._calMonth = { y: now.getFullYear(), m: now.getMonth() };
    const { y, m } = W._calMonth;
    const first = new Date(y, m, 1);
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const padStart = first.getDay();
    const today = W.todayKey();
    let cells = '';
    for (let i = 0; i < padStart; i++) cells += '<div class="cal-day out"></div>';
    for (let d = 1; d <= daysInMonth; d++) {
      const k = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const di = E.dayInfo(k);
      const lv = E.level(di.pages);
      const cls = ['', 'l1', 'l2', 'l3', 'l4'][lv] || '';
      cells += `<button class="cal-day ${cls} ${k === today ? 'today' : ''}" data-day="${k}">${d}${di.hifz ? '<span class="dot"></span>' : ''}</button>`;
    }
    const heat = E.heatmap(26);
    const heatHtml = `<div class="heat">${heat.map((col) => col.map((c) => `<i class="${c.level > 0 ? 'l' + c.level : ''}" title="${c.k}"></i>`).join('')).join('')}</div>`;
    const mo = E.summary(daysInMonth);
    return `
    <div class="card">
      <div class="cal-head">
        <button class="iconbtn" data-cal="-1">${W.icon('back', 20)}</button>
        <b>${W.AR_MON[m]} ${y}</b>
        <button class="iconbtn" data-cal="1" style="transform:rotate(180deg)">${W.icon('back', 20)}</button>
      </div>
      <div class="cal-grid">
        ${W.AR_DOW.map((d) => `<div class="dow">${d.slice(0, 3)}</div>`).join('')}
        ${cells}
      </div>
      <div class="divider"></div>
      <div class="row between small muted">
        <span>أيام نشاط: ${E.summary(daysInMonth).active}</span>
        <span>صفحات: ${mo.hifzPages + mo.revPages}</span>
      </div>
    </div>
    <div class="section">
      <div class="section-head"><h2>خريطة الاستمرارية</h2><span class="tiny muted">٦ أشهر</span></div>
      <div class="card">${heatHtml}
        <div class="row" style="gap:6px;margin-top:10px;justify-content:flex-end;align-items:center">
          <span class="tiny muted">أقل</span>
          <i style="width:11px;height:11px;border-radius:3px;background:var(--card2);border:1px solid var(--line)"></i>
          <i style="width:11px;height:11px;border-radius:3px;background:var(--green-soft)"></i>
          <i style="width:11px;height:11px;border-radius:3px;background:color-mix(in srgb, var(--green2) 40%, var(--green-soft))"></i>
          <i style="width:11px;height:11px;border-radius:3px;background:var(--green2)"></i>
          <i style="width:11px;height:11px;border-radius:3px;background:var(--green)"></i>
          <span class="tiny muted">أكثر</span>
        </div>
      </div>
    </div>`;
  };

  /* ---------- stats tab ---------- */
  V.statsTab = function () {
    const wk = E.weekly();
    const maxV = Math.max(1, ...wk.map((w) => w.hifz + w.rev));
    const s7 = E.summary(7), s30 = E.summary(30);
    const adh = E.adherence();
    const st = E.stats();
    const chart = `<div class="chart">${wk.map((w) => {
      const h = (w.hifz / maxV) * 100, r = (w.rev / maxV) * 100;
      return `<div class="col"><div class="b1" style="height:${h}%"></div><div class="b2" style="height:${r}%"></div></div>`;
    }).join('')}</div>
    <div class="row" style="gap:8px">${wk.map((w) => `<div class="lbl" style="flex:1">${esc(w.label)}</div>`).join('')}</div>
    <div class="legend"><span><i style="background:var(--green2)"></i>حفظ</span><span><i style="background:var(--gold2)"></i>مراجعة</span></div>`;

    return `
    <div class="statgrid">
      <div class="stat accent"><div class="n" dir="ltr">${st.pct.toFixed(1)}%</div><div class="l">نسبة الحفظ</div></div>
      <div class="stat"><div class="n">${(s30.hifzPages / 30).toFixed(1)}</div><div class="l">صفحة/يوم (٣٠ يوم)</div></div>
      <div class="stat"><div class="n">${(s30.revPages / 30).toFixed(1)}</div><div class="l">مراجعة/يوم</div></div>
      <div class="stat"><div class="n">${Math.round(adh)}%</div><div class="l">الالتزام بالخطة</div></div>
      <div class="stat"><div class="n">${st.needs}</div><div class="l">آية تحتاج تثبيت</div></div>
      <div class="stat"><div class="n">${s30.minutes}</div><div class="l">دقيقة (٣٠ يوم)</div></div>
    </div>
    <div class="section">
      <div class="section-head"><h2>آخر ٨ أسابيع</h2><span class="tiny muted">صفحات</span></div>
      <div class="card">${chart}</div>
    </div>
    <div class="section">
      <div class="section-head"><h2>ملخص</h2></div>
      <div class="card">
        <div class="row between"><span class="muted small">صفحات حفظ هذا الأسبوع</span><b>${s7.hifzPages}</b></div>
        <div class="divider"></div>
        <div class="row between"><span class="muted small">صفحات مراجعة هذا الأسبوع</span><b>${s7.revPages}</b></div>
        <div class="divider"></div>
        <div class="row between"><span class="muted small">أطول فترة استمرار</span><b>${st.bestStreak} يوم</b></div>
        <div class="divider"></div>
        <div class="row between"><span class="muted small">أيام الالتزام (٣٠ يوم)</span><b>${s30.active}</b></div>
      </div>
    </div>`;
  };

  /* ---------- yearly report ---------- */
  V.reportTab = function () {
    const year = new Date().getFullYear();
    const r = E.yearly(year);
    const maxM = Math.max(1, ...r.months);
    const st = E.stats();
    return `
    <div class="card" id="report-card">
      <div class="center" style="padding:6px 0 12px">
        <div style="font-family:'WirdQuran',serif;font-size:24px;color:var(--green)">وِرد</div>
        <div class="small muted">تقرير رحلة الحفظ · ${year}</div>
      </div>
      <div class="divider"></div>
      <div class="statgrid" style="margin-bottom:12px">
        <div class="stat"><div class="n">${r.hifzPages}</div><div class="l">صفحة حفظ</div></div>
        <div class="stat"><div class="n">${r.revPages}</div><div class="l">صفحة مراجعة</div></div>
        <div class="stat"><div class="n">${r.activeDays}</div><div class="l">يوم نشاط</div></div>
        <div class="stat"><div class="n">${Math.round(r.minutes / 60)}</div><div class="l">ساعة</div></div>
        <div class="stat"><div class="n">${r.juzCount}</div><div class="l">جزء محفوظ</div></div>
        <div class="stat"><div class="n">${r.surahCount}</div><div class="l">سورة مكتملة</div></div>
      </div>
      <div class="row between small" style="margin-bottom:6px"><span class="muted">توزيع الشهور</span><span class="muted">${r.sessions} جلسة</span></div>
      <div class="chart" style="height:90px">${r.months.map((v) => `<div class="col"><div class="b1" style="height:${(v / maxM) * 100}%"></div></div>`).join('')}</div>
      <div class="row" style="gap:2px">${W.AR_MON.map((m, i) => `<div class="lbl" style="flex:1;overflow:hidden">${i % 2 === 0 ? esc(m.slice(0, 3)) : ''}</div>`).join('')}</div>
      <div class="divider"></div>
      <div class="small">
        <p>• نسبة إتمام الحفظ الحالية: <b dir="ltr">${st.pct.toFixed(1)}%</b></p>
        <p>• أطول فترة استمرار: <b>${r.bestStreak} يوم</b></p>
        <p>• آيات محفوظة: <b>${r.mem}</b> من ${W.TOTAL}</p>
      </div>
    </div>
    <div class="row" style="gap:8px;margin-top:12px" class="noprint">
      <button class="btn primary grow" data-act="print-report">${W.icon('download', 18)} تصدير PDF</button>
    </div>
    <p class="tiny muted center" style="margin-top:8px">التصدير بيفتح نافذة الطباعة — اختار «حفظ كـ PDF».</p>`;
  };

  /* ---------- more ---------- */
  V.more = function () {
    const s = S();
    const items = [
      ['/plan', 'target', 'خطة الحفظ', s.plan ? 'تعديل الهدف والمعدل اليومي' : 'لسه ما اتعملتش'],
      ['/sessions', 'clock', 'سجل الجلسات', `${(s.sessions || []).length} جلسة`],
      ['/library', 'note', 'دفتر رحلة الحفظ', `${(s.notes || []).length} ملاحظة`],
      ['/mutash', 'layers', 'المتشابهات', `${(s.mutash || []).length} موضع`],
      ['/goals', 'trophy', 'الأهداف والتحديات', `${(s.goals || []).length} هدف`],
      ['/achievements', 'trophy', 'الإنجازات', ''],
      ['/reminders', 'bell', 'التذكيرات', (s.settings.reminders || []).filter((r) => r.enabled).length + ' مفعّل'],
      ['/settings', 'settings', 'الإعدادات', ''],
      ['/backup', 'download', 'النسخ الاحتياطي', 'حفظ واستعادة'],
      ['/guide', 'book', 'كيف تستخدم وِرد', '']
    ];
    return {
      title: 'المزيد',
      body: `<div class="card" style="margin-top:8px;background:linear-gradient(160deg,#0F4A3C,#0A3229);color:#F5F0E1;border:none">
        <div class="row" style="gap:12px">
          <div style="width:46px;height:46px;border-radius:14px;background:rgba(255,255,255,.12);display:grid;place-items:center;font-family:'WirdQuran',serif;font-size:22px">وِ</div>
          <div class="grow"><b>${esc(s.profile.name || 'ضيف')}</b>
          <div class="tiny" style="color:#BFD6C9">بدأت رحلتك ${s.profile.created ? W.fmtShort(s.profile.created) : 'النهاردة'}</div></div>
          <span class="pill gold">وِرد</span>
        </div>
      </div>
      <div class="list" style="margin-top:14px">
        ${items.map(([go, ic, t, sub]) => `<button class="list-item" data-go="${go}">
          <div class="num-badge">${W.icon(ic, 18)}</div>
          <div class="grow"><div class="li-title">${esc(t)}</div>${sub ? `<div class="li-sub">${esc(sub)}</div>` : ''}</div>
          <span class="chev muted">‹</span></button>`).join('')}
      </div>
      <p class="center tiny muted" style="margin-top:18px">وِرد · نسخة ${window.Wird && Wird.appVersion ? Wird.appVersion() : '1.0.0'}</p>`
    };
  };

  /* ---------- plan screen ---------- */
  V.plan = function () {
    const p = S().plan;
    const tgt = p ? E.dailyTarget() : null;
    if (!p) return V.onboard();
    const remain = tgt ? E.curriculum().length - tgt.startIdx : 0;
    const days = Math.ceil(remain / Math.max(1, tgt && tgt.ayahs ? tgt.ayahs : 5));
    return {
      title: 'خطة الحفظ',
      back: true,
      actions: `<button class="iconbtn" data-act="plan-edit">${W.icon('settings', 20)}</button>`,
      body: `
      <div class="card" style="margin-top:8px">
        <div class="row between"><b>الهدف</b><span class="pill">${p.goalType === 'full' ? 'القرآن كامل' : p.goalType === 'juz' ? 'أجزاء' : p.goalType === 'surah' ? 'سورة' : 'مقطع'}</span></div>
        <div class="divider"></div>
        <div class="row between small"><span class="muted">من</span><b>${esc(W.surahName(p.startSurah))} : ${p.startAyah}</b></div>
        <div class="row between small" style="margin-top:6px"><span class="muted">إلى</span><b>${esc(W.surahName(p.endSurah))} : ${p.endAyah}</b></div>
        <div class="divider"></div>
        <div class="row between small"><span class="muted">المعدل اليومي</span><b>${p.unit === 'pages' ? p.dailyPages + ' صفحة' : p.dailyAyahs + ' آية'}</b></div>
        <div class="row between small" style="margin-top:6px"><span class="muted">أيام الحفظ أسبوعيًا</span><b>${p.daysPerWeek} يوم</b></div>
        <div class="row between small" style="margin-top:6px"><span class="muted">أيام الراحة</span><b>${(p.restDays || []).map((d) => W.AR_DOW[d]).join(' · ') || 'بدون'}</b></div>
        <div class="row between small" style="margin-top:6px"><span class="muted">الوقت اليومي المتاح</span><b>${p.maxMinutes ? p.maxMinutes + ' دقيقة' : 'مفتوح'}</b></div>
        <div class="divider"></div>
        <div class="row between small"><span class="muted">الباقي من الهدف</span><b>${remain} آية</b></div>
        <div class="row between small" style="margin-top:6px"><span class="muted">تقريبًا</span><b>${days} يوم دراسي</b></div>
        ${p.deadline ? `<div class="row between small" style="margin-top:6px"><span class="muted">الموعد النهائي</span><b>${W.fmtShort(p.deadline)}</b></div>` : ''}
      </div>
      <div class="card" style="margin-top:12px">
        <div class="row between"><b style="font-size:14px">إيقاع المراجعة</b><span class="tiny muted">قابل للتعديل</span></div>
        <div class="small muted" style="margin-top:6px">بعد ${(S().settings.intervals || []).join(' · ')} يوم</div>
        <button class="btn ghost sm" style="margin-top:10px" data-go="/settings">تعديل الإيقاع</button>
      </div>
      <button class="btn primary block" style="margin-top:14px" data-act="plan-edit">تعديل الخطة</button>
      <p class="tiny muted center" style="margin-top:8px">تعديل الخطة لا يمس أي إنجاز سابق.</p>`
    };
  };

  /* ---------- sessions ---------- */
  V.sessions = function () {
    const list = (S().sessions || []).slice().reverse();
    const typeLabel = { hifz: 'حفظ', rev: 'مراجعة', read: 'قراءة وتدبر', tathbeet: 'تثبيت' };
    return {
      title: 'سجل الجلسات',
      back: true,
      actions: `<button class="iconbtn" data-act="manual-log">${W.icon('plus', 22)}</button>`,
      body: list.length ? `<div class="list" style="margin-top:8px">${list.slice(0, 200).map((x) => `
        <div class="list-item">
          <div class="num-badge">${typeLabel[x.type] ? typeLabel[x.type][0] : 'ح'}</div>
          <div class="grow">
            <div class="li-title">${esc(typeLabel[x.type] || 'جلسة')} · ${esc(W.surahName(x.s || 1))}${x.a1 ? ' : ' + x.a1 + (x.a2 && x.a2 !== x.a1 ? '–' + x.a2 : '') : ''}</div>
            <div class="li-sub">${W.fmtShort(x.at)} · ${x.pages || 0} صفحة · ${x.minutes || 0} دقيقة${x.grade ? ' · ' + ({ excellent: 'ممتاز', good: 'جيد', more: 'يحتاج مراجعة', weak: 'ضعيف' }[x.grade] || '') : ''}</div>
          </div>
        </div>`).join('')}</div>`
        : `<div class="empty"><div class="big">🕰️</div>مفيش جلسات مسجلة بعد</div>`
    };
  };

  /* ---------- library ---------- */
  V.library = function () {
    const notes = (S().notes || []).slice().reverse();
    const TYPES = { faida: 'فائدة', tadabbur: 'تدبر', diff: 'صعوبة', mutash: 'متشابه' };
    return {
      title: 'دفتر رحلة الحفظ',
      back: true,
      actions: `<button class="iconbtn" data-act="add-note">${W.icon('plus', 22)}</button>`,
      body: notes.length ? `<div class="stack" style="margin-top:8px">${notes.map((n) => `
        <div class="note">
          <div class="h"><span class="pill ${n.type === 'tadabbur' ? 'gold' : ''}">${esc(TYPES[n.type] || 'ملاحظة')}</span>
          <span class="ref">${n.s ? esc(W.surahName(n.s)) + (n.a ? ' : ' + n.a : '') : ''}</span></div>
          <div class="b">${esc(n.text)}</div>
          <div class="row between" style="margin-top:8px">
            <span class="tiny muted">${W.fmtShort(n.at)}</span>
            <button class="tiny" style="color:var(--danger)" data-del-note="${n.id}">حذف</button>
          </div>
        </div>`).join('')}</div>`
        : `<div class="empty"><div class="big">📝</div>اكتب أول فائدة أو تدبر في رحلتك</div>
           <button class="btn primary block" data-act="add-note">إضافة ملاحظة</button>`
    };
  };

  /* ---------- mutashabihat ---------- */
  V.mutash = function () {
    const list = (S().mutash || []).slice().reverse();
    return {
      title: 'المتشابهات',
      back: true,
      actions: `<button class="iconbtn" data-act="add-mutash">${W.icon('plus', 22)}</button>`,
      body: list.length ? `<div class="stack" style="margin-top:8px">${list.map((m) => `
        <div class="card">
          <div class="row between"><span class="pill gold">${['سهل', 'متوسط', 'صعب'][m.diff] || 'متوسط'}</span>
          <span class="tiny muted">${esc(W.rangeLabel(m.s1, m.a1, m.a1))}</span></div>
          <div class="quran-line" style="margin-top:8px">${esc(W.ayah(m.s1, m.a1).t)}</div>
          <div class="quran-line" style="margin-top:6px;color:var(--gold)">${esc(W.ayah(m.s2, m.a2).t)}</div>
          ${m.diffText ? `<div class="small" style="margin-top:8px;color:var(--ink2)"><b>الفرق:</b> ${esc(m.diffText)}</div>` : ''}
          <div class="row between" style="margin-top:10px">
            <button class="btn ghost sm" data-act="review-mutash" data-id="${m.id}">راجعها في ورد خاص</button>
            <button class="tiny" style="color:var(--danger)" data-del-mutash="${m.id}">حذف</button>
          </div>
        </div>`).join('')}</div>`
        : `<div class="empty"><div class="big">🧩</div>سجّل الآيات اللي بتتشابه عليك، والفرق بينها</div>
           <button class="btn primary block" data-act="add-mutash">إضافة موضع</button>`
    };
  };

  /* ---------- goals ---------- */
  V.goals = function () {
    const list = S().goals || [];
    const presets = [
      { title: 'حفظ يومي', metric: 'weekly_pages', target: 7, unit: 'صفحة/أسبوع' },
      { title: 'مراجعة جزء أسبوعيًا', metric: 'rev_pages_week', target: 20, unit: 'صفحة مراجعة' },
      { title: '٣٠ يوم استمرار', metric: 'streak', target: 30, unit: 'يوم' },
      { title: 'إتمام جزء جديد', metric: 'juz', target: 1, unit: 'جزء' }
    ];
    return {
      title: 'الأهداف والتحديات',
      back: true,
      actions: `<button class="iconbtn" data-act="add-goal">${W.icon('plus', 22)}</button>`,
      body: `
      ${list.length ? `<div class="stack" style="margin-top:8px">${list.map((g) => {
        const pr = E.goalProgress(g);
        const pct = Math.min(100, Math.round((pr.cur / Math.max(1, pr.target)) * 100));
        return `<div class="card">
          <div class="row between"><b>${esc(g.title)}</b><span class="pill ${pct >= 100 ? '' : 'gold'}">${pct >= 100 ? 'تم ✓' : pct + '%'}</span></div>
          <div class="bar" style="margin-top:10px"><i style="width:${pct}%"></i></div>
          <div class="row between tiny muted" style="margin-top:6px"><span>${W.num(pr.cur)} / ${W.num(pr.target)} ${esc(g.unit || '')}</span>
          <button style="color:var(--danger)" data-del-goal="${g.id}">حذف</button></div>
        </div>`;
      }).join('')}</div>` : `<div class="empty"><div class="big">🎯</div>مفيش أهداف شخصية بعد — اختار من المقترحات</div>`}
      <div class="section">
        <div class="section-head"><h2>مقترحات</h2></div>
        <div class="stack">${presets.map((p, i) => `<button class="card tight" style="text-align:right" data-preset-goal="${i}">
          <div class="row between"><b style="font-size:14px">${esc(p.title)}</b><span class="pill gray">${p.target} ${esc(p.unit)}</span></div>
        </button>`).join('')}</div>
      </div>`
    };
  };

  /* ---------- achievements ---------- */
  V.achievements = function () {
    const list = E.achievements();
    const on = list.filter((a) => a.on).length;
    return {
      title: 'الإنجازات',
      back: true,
      body: `<div class="card center" style="margin-top:8px">
        <div style="font-size:32px">🏅</div>
        <div style="font-weight:800;font-size:18px;margin-top:4px">${on} من ${list.length}</div>
        <div class="small muted">إنجازات مفتوحة</div>
      </div>
      <div class="card" style="margin-top:12px">
        ${list.map((a) => `<div class="ach ${a.on ? 'on' : ''}">
          <div class="medal">${a.icon}</div>
          <div class="grow"><div class="t">${esc(a.t)}</div><div class="d">${esc(a.d)}</div></div>
          ${a.on ? `<span class="pill">مفتوح</span>` : `<span class="pill gray">مغلق</span>`}
        </div>`).join('')}
      </div>`
    };
  };

  /* ---------- reminders ---------- */
  V.reminders = function () {
    const rs = S().settings.reminders || [];
    return {
      title: 'التذكيرات',
      back: true,
      body: `<p class="small muted" style="margin:8px 0 14px">تذكيرات لطيفة، مش مزعجة. بتوصل حتى لو التطبيق مقفول.</p>
      <div class="stack">
        ${rs.map((r) => `<div class="card">
          <div class="row between">
            <div><b>${esc(r.title)}</b><div class="tiny muted">${esc(r.body || '')}</div></div>
            <button class="switch ${r.enabled ? 'on' : ''}" data-rem-toggle="${r.id}"></button>
          </div>
          <div class="divider"></div>
          <div class="row between">
            <span class="small muted">الوقت</span>
            <input class="input" type="time" value="${String(r.hour).padStart(2, '0')}:${String(r.minute).padStart(2, '0')}" data-rem-time="${r.id}" style="width:130px;height:40px">
          </div>
          <div class="row" style="gap:5px;margin-top:10px;flex-wrap:wrap">
            ${W.AR_DOW.map((d, i) => `<button class="chip ${r.days & (1 << i) ? 'on' : ''}" data-rem-day="${r.id}:${i}" style="height:30px;padding:0 9px;font-size:11.5px">${d.slice(0, 3)}</button>`).join('')}
          </div>
        </div>`).join('')}
      </div>
      <button class="btn primary block" style="margin-top:14px" data-act="save-reminders">حفظ التذكيرات</button>`
    };
  };

  /* ---------- settings ---------- */
  V.settings = function () {
    const s = S().settings;
    return {
      title: 'الإعدادات',
      back: true,
      body: `
      <div class="card" style="margin-top:8px">
        <b style="font-size:14px">المظهر</b>
        <div class="seg" style="margin-top:10px">
          ${[['light', 'فاتح'], ['dark', 'غامق'], ['system', 'تلقائي']].map(([v, l]) => `<button class="${s.theme === v ? 'on' : ''}" data-theme-set="${v}">${l}</button>`).join('')}
        </div>
      </div>
      <div class="card" style="margin-top:12px">
        <div class="row between"><b style="font-size:14px">حجم خط المصحف</b><span class="mono">${s.quranSize}</span></div>
        <input type="range" min="16" max="30" value="${s.quranSize}" data-qsize style="width:100%;margin-top:10px">
      </div>
      <div class="card" style="margin-top:12px">
        <b style="font-size:14px">إيقاع المراجعة (بالأيام)</b>
        <p class="tiny muted" style="margin:4px 0 10px">بعد الحفظ: ${(s.intervals || []).join(' · ')}</p>
        <div class="row" style="gap:6px;flex-wrap:wrap">
          ${(s.intervals || []).map((v, i) => `<input class="input" type="number" value="${v}" data-interval="${i}" style="width:64px;height:40px;text-align:center">`).join('')}
        </div>
        <button class="btn ghost sm" style="margin-top:10px" data-act="save-intervals">حفظ الإيقاع</button>
      </div>
      <div class="card" style="margin-top:12px">
        <div class="row between"><b style="font-size:14px">الاسم</b></div>
        <input class="input" id="set-name" value="${esc(S().profile.name || '')}" placeholder="اسمك (اختياري)" style="margin-top:10px">
        <button class="btn ghost sm" style="margin-top:10px" data-act="save-name">حفظ</button>
      </div>
      <button class="btn danger block" style="margin-top:16px" data-act="reset-all">مسح كل البيانات</button>
      <p class="center tiny muted" style="margin-top:10px">كل بياناتك محفوظة على جهازك فقط.</p>`
    };
  };

  /* ---------- backup ---------- */
  V.backup = function () {
    return {
      title: 'النسخ الاحتياطي',
      back: true,
      body: `<div class="card" style="margin-top:8px">
        <b>حفظ نسخة</b>
        <p class="small muted" style="margin:6px 0 12px">بتنزل ملف JSON في مجلد Downloads فيه كل حاجة: الخطة، الحفظ، المراجعات، الملاحظات.</p>
        <button class="btn primary block" data-act="do-backup">${W.icon('download', 18)} حفظ نسخة الآن</button>
      </div>
      <div class="card" style="margin-top:12px">
        <b>استعادة نسخة</b>
        <p class="small muted" style="margin:6px 0 12px">اختار ملف النسخة اللي حفظتها. الاستعادة بتستبدل البيانات الحالية.</p>
        <input type="file" id="restore-file" accept=".json,application/json" style="display:none">
        <button class="btn ghost block" data-act="do-restore">${W.icon('upload', 18)} استعادة من ملف</button>
        <button class="btn ghost block" style="margin-top:8px" data-act="restore-snap">استعادة آخر نسخة تلقائية</button>
      </div>
      <div class="card" style="margin-top:12px">
        <b>تصدير تقرير السنة</b>
        <p class="small muted" style="margin:6px 0 12px">تقرير PDF برحلة السنة.</p>
        <button class="btn ghost block" data-go="/progress/report">فتح التقرير</button>
      </div>`
    };
  };

  /* ---------- guide ---------- */
  V.guide = function () {
    const rows = [
      ['١', 'افتح وِرد كل يوم', 'هتلاقي في الرئيسية «ماذا أفعل الآن؟» — مهمة واحدة واضحة تبدأ بيها.'],
      ['٢', 'سجّل إنجازك بضغطة', 'بعد ما تخلص الحفظ اضغط «تم». التطبيق يسجّل الآيات ويجدول المراجعة لوحده.'],
      ['٣', 'المراجعة هي القلب', 'كل حفظ بيدخل تلقائيًا في مواعيد مراجعة: بعد يوم، ٣، أسبوع، أسبوعين، شهر. قيّم نفسك بعد كل مراجعة وهو يظبط الموعد الجاي.'],
      ['٤', 'لو اتأخرت، مفيش عقاب', 'المهام مش بتتلغي — بتتوزع على الأيام الجاية. ولو المراجعة كتير، التطبيق يقلل الحفظ الجديد تلقائيًا لحد ما تلحق.'],
      ['٥', 'المصحف جوه التطبيق', 'اقرأ بالرسم العثماني، علّم آية كمرجعية، وشوف المحفوظ بلون مختلف.'],
      ['٦', 'دفترك الشخصي', 'اكتب الفوائد والتدبرات والصعوبات في «دفتر رحلة الحفظ»، والمتشابهات في قسم لوحده.'],
      ['٧', 'خد نسخة احتياطية', 'من «النسخ الاحتياطي» نزّل ملف فيه كل بياناتك قبل أي تحديث.']
    ];
    return {
      title: 'كيف تستخدم وِرد',
      back: true,
      body: `<div class="stack" style="margin-top:8px">${rows.map(([n, t, d]) => `
        <div class="card">
          <div class="row" style="gap:10px;align-items:flex-start">
            <div class="num-badge">${n}</div>
            <div class="grow"><b style="font-size:14.5px">${esc(t)}</b>
            <div class="small muted" style="margin-top:3px">${esc(d)}</div></div>
          </div>
        </div>`).join('')}</div>
      <div class="card" style="margin-top:12px;background:var(--green-soft);border-color:transparent">
        <b style="font-size:14px">وِرد مش بيسمّع ولا بيصحح</b>
        <p class="small" style="margin-top:6px">مفيش ميكروفون ولا تعرف على صوت. إنت اللي بتسجّل وتقيّم حفظك — والتطبيق بينظّم ويوزّع ويتابع.</p>
      </div>`
    };
  };

  /* ---------- onboarding ---------- */
  V.onboard = function () {
    const ob = W._ob || (W._ob = {
      step: 0, name: '', goalType: 'full', goalSurah: 1, goalJuzFrom: 1, goalJuzTo: 1,
      startSurah: 1, startAyah: 1, unit: 'pages', dailyPages: 1, dailyAyahs: 5,
      daysPerWeek: 6, restDays: [5], maxMinutes: 30, extras: true, deadline: null
    });
    const steps = ['البداية', 'الهدف', 'المعدل', 'الوقت'];
    const dots = `<div class="row" style="gap:6px;justify-content:center;margin-bottom:18px">
      ${steps.map((s, i) => `<span style="height:5px;width:${i === ob.step ? 22 : 8}px;border-radius:9px;background:${i <= ob.step ? 'var(--gold)' : 'var(--line)'}"></span>`).join('')}
    </div>`;

    let body = '';
    if (ob.step === 0) {
      body = `<div class="center" style="padding:18px 0">
        <div style="width:120px;height:120px;margin:0 auto 18px;border-radius:34px;background:linear-gradient(160deg,#0F4A3C,#0A3229);display:grid;place-items:center;box-shadow:0 20px 40px -24px rgba(15,74,60,.8)">
          <span style="font-family:'WirdQuran',serif;font-size:46px;color:#F7F2E3">وِرد</span>
        </div>
        <h1>وِرد</h1>
        <p class="muted" style="margin-top:8px">مساعدك في تنظيم حفظ القرآن ومراجعته.<br>افتحه كل يوم، وستعرف بالضبط ماذا تحفظ وماذا تراجع.</p>
        <div class="bism" style="margin:18px 0">${W.Q.bismillah}</div>
        <div class="field" style="text-align:right;margin-top:10px">
          <label>اسمك (اختياري)</label>
          <input class="input" id="ob-name" value="${esc(ob.name)}" placeholder="هيظهر في الترحيب فقط">
        </div>
      </div>`;
    } else if (ob.step === 1) {
      const goalOpts = [['full', 'القرآن كامل'], ['juz', 'جزء أو أجزاء'], ['surah', 'سورة محددة']];
      body = `<h1 style="margin-bottom:6px">إيه هدفك؟</h1>
      <p class="muted small" style="margin-bottom:16px">تقدر تغيّره في أي وقت من غير ما تفقد أي إنجاز.</p>
      <div class="seg" style="margin-bottom:16px">
        ${goalOpts.map(([v, l]) => `<button class="${ob.goalType === v ? 'on' : ''}" data-ob="goalType" data-v="${v}">${l}</button>`).join('')}
      </div>
      ${ob.goalType === 'surah' ? `<div class="field"><label>السورة</label>
        <select class="input" data-ob-sel="goalSurah">${W.surahs.map((s) => `<option value="${s.n}" ${ob.goalSurah === s.n ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>` : ''}
      ${ob.goalType === 'juz' ? `<div class="row" style="gap:10px">
        <div class="field grow"><label>من الجزء</label><select class="input" data-ob-sel="goalJuzFrom">${Array.from({ length: 30 }, (_, i) => `<option value="${i + 1}" ${ob.goalJuzFrom === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></div>
        <div class="field grow"><label>إلى الجزء</label><select class="input" data-ob-sel="goalJuzTo">${Array.from({ length: 30 }, (_, i) => `<option value="${i + 1}" ${ob.goalJuzTo === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></div>
      </div>` : ''}
      <div class="field"><label>هتبدأ منين؟</label>
        <div class="row" style="gap:10px">
          <select class="input grow" data-ob-sel="startSurah">${W.surahs.map((s) => `<option value="${s.n}" ${ob.startSurah === s.n ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
          <input class="input" type="number" min="1" data-ob="startAyah" value="${ob.startAyah}" style="width:90px" placeholder="آية">
        </div>
      </div>`;
    } else if (ob.step === 2) {
      body = `<h1 style="margin-bottom:6px">إيه معدلك اليومي؟</h1>
      <p class="muted small" style="margin-bottom:16px">اختار حاجة تقدر عليها كل يوم — الأفضل قليل مستمر من كثير متقطع.</p>
      <div class="seg" style="margin-bottom:14px">
        <button class="${ob.unit === 'pages' ? 'on' : ''}" data-ob="unit" data-v="pages">بالصفحات</button>
        <button class="${ob.unit === 'ayahs' ? 'on' : ''}" data-ob="unit" data-v="ayahs">بالآيات</button>
      </div>
      ${ob.unit === 'pages' ? `<div class="card"><div class="row between"><b>صفحات في اليوم</b>
        <div class="stepper"><button data-ob-step="dailyPages" data-d="-1">−</button><div class="v">${ob.dailyPages}</div><button data-ob-step="dailyPages" data-d="1">+</button></div></div></div>`
        : `<div class="card"><div class="row between"><b>آيات في اليوم</b>
        <div class="stepper"><button data-ob-step="dailyAyahs" data-d="-1">−</button><div class="v">${ob.dailyAyahs}</div><button data-ob-step="dailyAyahs" data-d="1">+</button></div></div></div>`}
      <div class="card" style="margin-top:12px">
        <div class="row between"><b>أيام الحفظ في الأسبوع</b>
        <div class="stepper"><button data-ob-step="daysPerWeek" data-d="-1">−</button><div class="v">${ob.daysPerWeek}</div><button data-ob-step="daysPerWeek" data-d="1">+</button></div></div>
        <div class="divider"></div>
        <div class="small muted" style="margin-bottom:8px">أيام الراحة</div>
        <div class="row" style="gap:5px;flex-wrap:wrap">
          ${W.AR_DOW.map((d, i) => `<button class="chip ${ob.restDays.indexOf(i) >= 0 ? 'on' : ''}" data-ob-rest="${i}" style="height:32px;padding:0 10px;font-size:12px">${d.slice(0, 3)}</button>`).join('')}
        </div>
      </div>`;
    } else {
      const tmpPlan = W.buildPlanFromOb ? W.buildPlanFromOb(ob) : null;
      const est = tmpPlan ? Math.ceil((E.idx(tmpPlan.endSurah, tmpPlan.endAyah) - E.idx(tmpPlan.startSurah, tmpPlan.startAyah) + 1) / Math.max(1, ob.unit === 'pages' ? ob.dailyPages * 15 : ob.dailyAyahs)) : 0;
      body = `<h1 style="margin-bottom:6px">وقتك في اليوم</h1>
      <p class="muted small" style="margin-bottom:16px">التطبيق يوزّع المهام على الوقت المتاح، والأهم الأول.</p>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:16px">
        ${[15, 20, 30, 45, 60, 90].map((m) => `<button class="chip ${ob.maxMinutes === m ? 'on' : ''}" data-ob="maxMinutes" data-v="${m}">${m} دقيقة</button>`).join('')}
      </div>
      <div class="card">
        <div class="row between"><b style="font-size:14px">مهام إضافية (تدبر/تفسير)</div>
        <button class="switch ${ob.extras ? 'on' : ''}" data-ob="extras"></button>
      </div>
      <div class="card" style="margin-top:12px">
        <div class="row between"><span class="muted small">المدة التقريبية للهدف</span><b>${est} يوم</b></div>
        <div class="row between" style="margin-top:6px"><span class="muted small">أيام الحفظ أسبوعيًا</span><b>${ob.daysPerWeek}</b></div>
      </div>`;
    }

    return {
      plain: true,
      body: `<div style="padding:14px 4px 0">
        ${dots}
        ${body}
        <div class="row" style="gap:10px;margin-top:22px">
          ${ob.step > 0 ? `<button class="btn ghost" data-ob-nav="-1">رجوع</button>` : ''}
          <button class="btn primary grow" data-ob-nav="1">${ob.step === 3 ? 'ابدأ رحلتي' : 'التالي'}</button>
        </div>
        ${ob.step === 0 ? `<p class="center tiny muted" style="margin-top:14px">بياناتك كلها على جهازك، بدون حساب ولا إنترنت.</p>` : ''}
      </div>`
    };
  };
})();
