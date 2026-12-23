/* وِرد — app: router, actions, sheets */
(function () {
  const W = window.W;
  const E = W.engine;
  const S = () => W.S;
  const V = W.views;
  const esc = W.esc;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ---------- routing ---------- */
  function parse() {
    const h = (location.hash || '#/').replace(/^#/, '');
    const parts = h.split('/').filter(Boolean);
    return { path: '/' + parts.join('/'), parts };
  }
  W.go = function (to) {
    if (location.hash === '#' + to) render();
    else location.hash = to;
  };

  const TABS = [
    ['/', 'home', 'الرئيسية'],
    ['/today', 'today', 'اليوم'],
    ['/reader', 'book', 'المصحف'],
    ['/progress', 'chart', 'التقدم'],
    ['/more', 'more', 'المزيد']
  ];

  function currentView(p) {
    const parts = p.parts;
    const a = parts[0] || '';
    if (a === 'today') return V.today();
    if (a === 'reader') return V.reader({ mode: parts[1] });
    if (a === 'read') return V.readSurah({ s: parts[1] });
    if (a === 'page') return V.readPage({ p: parts[1] });
    if (a === 'progress') return V.progress({ tab: parts[1], mode: parts[2] });
    if (a === 'more') return V.more();
    if (a === 'plan') return V.plan();
    if (a === 'sessions') return V.sessions();
    if (a === 'library') return V.library();
    if (a === 'mutash') return V.mutash();
    if (a === 'goals') return V.goals();
    if (a === 'achievements') return V.achievements();
    if (a === 'reminders') return V.reminders();
    if (a === 'settings') return V.settings();
    if (a === 'backup') return V.backup();
    if (a === 'guide') return V.guide();
    if (a === 'onboard') return V.onboard();
    return V.home();
  }

  function render() {
    const p = parse();
    const s = S();
    if (!s.profile.onboarded && p.path !== '/onboard' && !/demo=1/.test(location.search)) {
      location.replace('#/onboard');
      return;
    }
    const v = currentView(p) || {};
    const appbar = $('#appbar');
    const tabbar = $('#tabbar');
    const screen = $('#screen');

    if (v.plain) {
      appbar.style.display = 'none';
      tabbar.style.display = 'none';
      screen.style.paddingBottom = '28px';
    } else {
      appbar.style.display = '';
      tabbar.style.display = '';
      screen.style.paddingBottom = '';
      appbar.innerHTML = `
        ${v.back ? `<button class="iconbtn" data-back>${W.icon('back', 22)}</button>` : ''}
        <div class="title">${esc(v.title || 'وِرد')}${v.sub ? `<span class="sub">${v.sub}</span>` : ''}</div>
        ${v.actions || ''}`;
      const tab = TABS.find((t) => t[0] === p.path || (t[0] !== '/' && p.path.indexOf(t[0]) === 0));
      tabbar.innerHTML = TABS.map(([go, ic, label]) => `<a href="#${go}" class="${tab && tab[0] === go ? 'on' : ''}">${W.icon(ic)}<span>${label}</span></a>`).join('');
    }
    screen.innerHTML = v.body || '';
    window.scrollTo(0, 0);
    if (v.onMount) v.onMount(screen);
  }
  W.render = render;

  window.addEventListener('hashchange', render);

  /* ---------- theme / status bar ---------- */
  W.applyTheme();

  /* ---------- onboarding ---------- */
  W.buildPlanFromOb = function (ob) {
    let startSurah = ob.startSurah, startAyah = ob.startAyah, endSurah, endAyah;
    if (ob.goalType === 'full') { endSurah = 114; endAyah = 6; }
    else if (ob.goalType === 'surah') { endSurah = ob.goalSurah; endAyah = W.surahs[ob.goalSurah - 1].ayahs.length; startSurah = ob.goalSurah; startAyah = 1; }
    else {
      const f = W.juzFirst(ob.goalJuzFrom), l = W.juzLast(ob.goalJuzTo);
      startSurah = f.s; startAyah = f.a; endSurah = l.s; endAyah = l.a;
    }
    return {
      goalType: ob.goalType, goalSurah: ob.goalSurah, goalJuzFrom: ob.goalJuzFrom, goalJuzTo: ob.goalJuzTo,
      startSurah, startAyah, endSurah, endAyah,
      startDate: W.todayKey(), mode: 'daily',
      daysPerWeek: ob.daysPerWeek, restDays: ob.restDays.slice(),
      unit: ob.unit, dailyPages: ob.dailyPages, dailyAyahs: ob.dailyAyahs,
      maxMinutes: ob.maxMinutes, extras: ob.extras, deadline: ob.deadline || null
    };
  };

  function finishOnboarding() {
    const ob = W._ob;
    const s = S();
    s.plan = W.buildPlanFromOb(ob);
    s.profile.name = ob.name || '';
    s.profile.created = W.todayKey();
    s.profile.onboarded = true;
    s.settings.budget = ob.maxMinutes;
    W.save(true);
    W._ob = null;
    W.toast('خطتك جاهزة — بالتوفيق 🌿');
    W.go('/');
    render();
  }

  W._finishOnboarding = finishOnboarding;

  /* ---------- sheets ---------- */
  const GRADES = [
    ['excellent', 'ممتاز', 'ثابت وسهل', 'var(--green-soft)'],
    ['good', 'جيد', 'أخطأت قليلًا', 'var(--green-soft)'],
    ['more', 'يحتاج مراجعة', 'اتلخبطت في أجزاء', 'var(--gold-soft)'],
    ['weak', 'ضعيف', 'محتاج أعيد تثبيته', 'var(--danger-soft)']
  ];

  function gradingSheet(task) {
    const s = W.openSheet({
      title: 'كيف كانت المراجعة؟',
      sub: `${esc(task.desc)} · ${task.pages} صفحة`,
      body: `<div class="stack" style="margin-bottom:8px">
        ${GRADES.map(([v, t, d, bg]) => `<button class="card tight" style="text-align:right;background:${bg};border-color:transparent" data-grade="${v}">
          <div class="row between"><b>${t}</b><span class="tiny muted">${d}</span></div>
        </button>`).join('')}
      </div>
      <p class="tiny muted">التقييم بيحدد ميعاد المراجعة الجاي — إنت اللي بتقيّم، التطبيق مش بيسمّع.</p>`
    });
    $$('[data-grade]', s).forEach((b) => {
      b.onclick = () => {
        const g = b.getAttribute('data-grade');
        E.completeRevision(task, g);
        W.closeSheet();
        W.haptic(12);
        W.toast(g === 'weak' ? 'سجّلناها — هترجع بعد يوم بإذن الله' : 'تم تسجيل المراجعة');
        render();
      };
    });
  }

  function manualLogSheet(preset) {
    const today = W.todayKey();
    const st = preset || { type: 'hifz', s: 1, a1: 1, a2: 1, date: today, status: 'mem', mastery: 2, minutes: 15, reps: 0, notes: '' };
    const s = W.openSheet({
      title: 'تسجيل جلسة',
      sub: 'سجّل حفظك أو مراجعتك — حتى لو خارج الخطة',
      body: `
      <div class="seg" style="margin-bottom:14px">
        ${[['hifz', 'حفظ جديد'], ['rev', 'مراجعة'], ['tathbeet', 'تثبيت'], ['read', 'قراءة']].map(([v, l]) => `<button class="${st.type === v ? 'on' : ''}" data-ml="type" data-v="${v}">${l}</button>`).join('')}
      </div>
      <div class="field"><label>السورة</label>
        <select class="input" id="ml-surah">${W.surahs.map((su) => `<option value="${su.n}" ${st.s === su.n ? 'selected' : ''}>${su.n}. ${esc(su.name)}</option>`).join('')}</select>
      </div>
      <div class="row" style="gap:10px">
        <div class="field grow"><label>من الآية</label><input class="input" type="number" min="1" id="ml-a1" value="${st.a1}"></div>
        <div class="field grow"><label>إلى الآية</label><input class="input" type="number" min="1" id="ml-a2" value="${st.a2}"></div>
      </div>
      <div class="field"><label>التاريخ</label><input class="input" type="date" id="ml-date" value="${st.date}" max="${today}"></div>
      <div class="field"><label>حالة الحفظ</label>
        <select class="input" id="ml-status">
          <option value="mem">تم الحفظ</option>
          <option value="needs">يحتاج تثبيت</option>
          <option value="mastered">متقن</option>
        </select>
      </div>
      <div class="row" style="gap:10px">
        <div class="field grow"><label>الدقائق</label><input class="input" type="number" min="0" id="ml-min" value="${st.minutes}"></div>
        <div class="field grow"><label>مرات التكرار</label><input class="input" type="number" min="0" id="ml-reps" value="${st.reps}"></div>
      </div>
      <div class="field"><label>ملاحظة</label><textarea class="input" id="ml-notes" rows="2" placeholder="اختياري">${esc(st.notes || '')}</textarea></div>
      <button class="btn primary block" id="ml-save">حفظ الجلسة</button>`
    });
    let type = st.type;
    $$('[data-ml="type"]', s).forEach((b) => {
      b.onclick = () => {
        type = b.getAttribute('data-v');
        $$('[data-ml="type"]', s).forEach((x) => x.classList.toggle('on', x === b));
      };
    });
    $('#ml-save', s).onclick = () => {
      const su = parseInt($('#ml-surah', s).value, 10);
      const maxA = W.surahs[su - 1].ayahs.length;
      let a1 = Math.max(1, Math.min(maxA, parseInt($('#ml-a1', s).value, 10) || 1));
      let a2 = Math.max(a1, Math.min(maxA, parseInt($('#ml-a2', s).value, 10) || a1));
      E.logManual({
        type, s: su, a1, a2,
        date: $('#ml-date', s).value || today,
        status: $('#ml-status', s).value,
        minutes: parseInt($('#ml-min', s).value, 10) || 0,
        reps: parseInt($('#ml-reps', s).value, 10) || 0,
        mastery: 2,
        notes: $('#ml-notes', s).value
      });
      W.closeSheet();
      W.toast('تم تسجيل الجلسة ✓');
      render();
    };
  }

  /* ---------- session timer ---------- */
  let timer = null;
  function sessionSheet() {
    if (timer) { clearInterval(timer.h); timer = null; }
    const s = W.openSheet({
      title: 'جلسة جديدة',
      sub: 'اختار النوع وابدأ — المؤقت اختياري',
      body: `
      <div class="seg" style="margin-bottom:16px">
        ${[['hifz', 'حفظ'], ['rev', 'مراجعة'], ['read', 'تدبر']].map(([v, l], i) => `<button class="${i === 0 ? 'on' : ''}" data-ss="type" data-v="${v}">${l}</button>`).join('')}
      </div>
      <div class="card center" style="padding:22px">
        <div id="ss-clock" style="font-size:38px;font-weight:800;font-variant-numeric:tabular-nums">00:00</div>
        <div class="small muted" id="ss-state">جاهز</div>
        <div class="row" style="gap:8px;justify-content:center;margin-top:14px">
          <button class="btn primary" id="ss-toggle">ابدأ</button>
          <button class="btn ghost" id="ss-finish">إنهاء وتسجيل</button>
        </div>
      </div>
      <div class="field" style="margin-top:14px"><label>السورة</label>
        <select class="input" id="ss-surah">${W.surahs.map((su) => `<option value="${su.n}">${su.n}. ${esc(su.name)}</option>`).join('')}</select></div>
      <div class="row" style="gap:10px">
        <div class="field grow"><label>من</label><input class="input" type="number" id="ss-a1" value="1" min="1"></div>
        <div class="field grow"><label>إلى</label><input class="input" type="number" id="ss-a2" value="1" min="1"></div>
      </div>`
    });
    let type = 'hifz', running = false, seconds = 0;
    const clock = $('#ss-clock', s), state = $('#ss-state', s), toggle = $('#ss-toggle', s);
    const tick = () => {
      seconds++;
      clock.textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    };
    toggle.onclick = () => {
      running = !running;
      if (running) { timer = { h: setInterval(tick, 1000) }; toggle.textContent = 'إيقاف مؤقت'; state.textContent = 'شغالة…'; }
      else { clearInterval(timer.h); toggle.textContent = 'استكمال'; state.textContent = 'متوقفة'; }
    };
    $$('[data-ss="type"]', s).forEach((b) => (b.onclick = () => {
      type = b.getAttribute('data-v');
      $$('[data-ss="type"]', s).forEach((x) => x.classList.toggle('on', x === b));
    }));
    $('#ss-finish', s).onclick = () => {
      if (timer) clearInterval(timer.h);
      timer = null;
      const su = parseInt($('#ss-surah', s).value, 10);
      const maxA = W.surahs[su - 1].ayahs.length;
      const a1 = Math.max(1, Math.min(maxA, parseInt($('#ss-a1', s).value, 10) || 1));
      const a2 = Math.max(a1, Math.min(maxA, parseInt($('#ss-a2', s).value, 10) || a1));
      const mins = Math.max(1, Math.round(seconds / 60));
      W.closeSheet();
      E.logManual({ type, s: su, a1, a2, date: W.todayKey(), status: type === 'rev' ? 'mem' : 'mem', minutes: mins, mastery: 2 });
      W.toast(`تم تسجيل ${mins} دقيقة ✓`);
      render();
    };
  }

  /* ---------- notes / mutash / goals ---------- */
  function noteSheet() {
    const s = W.openSheet({
      title: 'ملاحظة جديدة',
      body: `
      <div class="seg" style="margin-bottom:14px">
        ${[['faida', 'فائدة'], ['tadabbur', 'تدبر'], ['diff', 'صعوبة'], ['mutash', 'متشابه']].map(([v, l], i) => `<button class="${i === 0 ? 'on' : ''}" data-nn="type" data-v="${v}">${l}</button>`).join('')}
      </div>
      <div class="field"><label>السورة</label>
        <select class="input" id="nn-surah"><option value="">بدون ربط</option>${W.surahs.map((su) => `<option value="${su.n}">${su.n}. ${esc(su.name)}</option>`).join('')}</select></div>
      <div class="field"><label>رقم الآية (اختياري)</label><input class="input" type="number" min="1" id="nn-ayah"></div>
      <div class="field"><label>الملاحظة</label><textarea class="input" id="nn-text" rows="4" placeholder="اكتب الفائدة أو التدبر…"></textarea></div>
      <button class="btn primary block" id="nn-save">حفظ</button>`
    });
    let type = 'faida';
    $$('[data-nn="type"]', s).forEach((b) => (b.onclick = () => {
      type = b.getAttribute('data-v');
      $$('[data-nn="type"]', s).forEach((x) => x.classList.toggle('on', x === b));
    }));
    $('#nn-save', s).onclick = () => {
      const text = $('#nn-text', s).value.trim();
      if (!text) return W.toast('اكتب الملاحظة الأول');
      S().notes.push({
        id: 'n' + Date.now().toString(36), type, text,
        s: parseInt($('#nn-surah', s).value, 10) || null,
        a: parseInt($('#nn-ayah', s).value, 10) || null,
        at: W.todayKey()
      });
      W.save(); W.closeSheet(); W.toast('تم الحفظ ✓'); render();
    };
  }

  function mutashSheet() {
    const opts = (sel) => W.surahs.map((su) => `<option value="${su.n}" ${sel === su.n ? 'selected' : ''}>${su.n}. ${esc(su.name)}</option>`).join('');
    const s = W.openSheet({
      title: 'موضع متشابه',
      body: `
      <div class="card tight" style="margin-bottom:12px">
        <div class="field"><label>الآية الأولى</label><div class="row" style="gap:8px">
          <select class="input grow" id="mm-s1">${opts(1)}</select>
          <input class="input" type="number" min="1" id="mm-a1" value="1" style="width:80px">
        </div></div>
        <div class="field" style="margin-bottom:0"><label>الآية الثانية</label><div class="row" style="gap:8px">
          <select class="input grow" id="mm-s2">${opts(2)}</select>
          <input class="input" type="number" min="1" id="mm-a2" value="1" style="width:80px">
        </div></div>
      </div>
      <div class="field"><label>الفرق بينهم</label><textarea class="input" id="mm-diff" rows="3" placeholder="مثال: الأولى «وما هم بمؤمنين» والتانية «وما كانوا مؤمنين»"></textarea></div>
      <div class="field"><label>درجة الصعوبة</label>
        <div class="seg" id="mm-diffsel">
          <button data-v="0">سهل</button><button class="on" data-v="1">متوسط</button><button data-v="2">صعب</button>
        </div>
      </div>
      <button class="btn primary block" id="mm-save">حفظ</button>`
    });
    let diff = 1;
    $$('#mm-diffsel button', s).forEach((b) => (b.onclick = () => {
      diff = parseInt(b.getAttribute('data-v'), 10);
      $$('#mm-diffsel button', s).forEach((x) => x.classList.toggle('on', x === b));
    }));
    $('#mm-save', s).onclick = () => {
      S().mutash.push({
        id: 'm' + Date.now().toString(36),
        s1: parseInt($('#mm-s1', s).value, 10), a1: parseInt($('#mm-a1', s).value, 10) || 1,
        s2: parseInt($('#mm-s2', s).value, 10), a2: parseInt($('#mm-a2', s).value, 10) || 1,
        diff, diffText: $('#mm-diff', s).value, at: W.todayKey()
      });
      W.save(); W.closeSheet(); W.toast('تم الحفظ ✓'); render();
    };
  }

  function goalSheet(preset) {
    const p = preset || { title: '', metric: 'weekly_pages', target: 7, unit: 'صفحة/أسبوع' };
    const s = W.openSheet({
      title: 'هدف جديد',
      body: `
      <div class="field"><label>الاسم</label><input class="input" id="gl-title" value="${esc(p.title)}" placeholder="مثال: حفظ جزء في شهر"></div>
      <div class="field"><label>المقياس</label>
        <select class="input" id="gl-metric">
          <option value="weekly_pages">صفحات حفظ في الأسبوع</option>
          <option value="rev_pages_week">صفحات مراجعة في الأسبوع</option>
          <option value="monthly_pages">صفحات حفظ في الشهر</option>
          <option value="streak">أيام استمرار متتابعة</option>
          <option value="juz">أجزاء مكتملة</option>
          <option value="surah">سور مكتملة</option>
        </select></div>
      <div class="field"><label>القيمة المطلوبة</label><input class="input" type="number" id="gl-target" value="${p.target}"></div>
      <button class="btn primary block" id="gl-save">إضافة</button>`
    });
    $('#gl-save', s).onclick = () => {
      const title = $('#gl-title', s).value.trim() || 'هدف';
      const metric = $('#gl-metric', s).value;
      const target = Math.max(1, parseInt($('#gl-target', s).value, 10) || 1);
      S().goals.push({ id: 'g' + Date.now().toString(36), title, metric, target, unit: '', at: W.todayKey() });
      W.save(); W.closeSheet(); W.toast('تم إضافة الهدف ✓'); render();
    };
  }

  function planEditSheet() {
    const p = S().plan || {};
    const s = W.openSheet({
      title: 'تعديل الخطة',
      sub: 'أي تعديل مش بيمس أي إنجاز سابق',
      body: `
      <div class="field"><label>المعدل اليومي</label>
        <div class="seg" style="margin-bottom:10px">
          <button class="${p.unit === 'pages' ? 'on' : ''}" data-pe="unit" data-v="pages">صفحات</button>
          <button class="${p.unit === 'ayahs' ? 'on' : ''}" data-pe="unit" data-v="ayahs">آيات</button>
        </div>
        <div class="row" style="gap:10px">
          <input class="input grow" type="number" id="pe-pages" value="${p.dailyPages || 1}" min="0.25" step="0.25" placeholder="صفحات">
          <input class="input grow" type="number" id="pe-ayahs" value="${p.dailyAyahs || 5}" min="1" placeholder="آيات">
        </div>
      </div>
      <div class="field"><label>أيام الحفظ في الأسبوع</label><input class="input" type="number" id="pe-dpw" min="1" max="7" value="${p.daysPerWeek || 6}"></div>
      <div class="field"><label>أيام الراحة</label>
        <div class="row" style="gap:5px;flex-wrap:wrap" id="pe-rest">
          ${W.AR_DOW.map((d, i) => `<button class="chip ${(p.restDays || []).indexOf(i) >= 0 ? 'on' : ''}" data-rest="${i}" style="height:32px;padding:0 10px;font-size:12px">${d.slice(0, 3)}</button>`).join('')}
        </div>
      </div>
      <div class="field"><label>الوقت اليومي المتاح (دقيقة)</label><input class="input" type="number" id="pe-max" min="10" max="240" value="${p.maxMinutes || 30}"></div>
      <div class="row between" style="margin:6px 0 14px"><span>مهام إضافية (تدبر/تفسير)</span>
        <button class="switch ${p.extras ? 'on' : ''}" id="pe-extras"></button></div>
      <button class="btn primary block" id="pe-save">حفظ التعديل</button>`
    });
    let unit = p.unit || 'pages';
    $$('[data-pe="unit"]', s).forEach((b) => (b.onclick = () => {
      unit = b.getAttribute('data-v');
      $$('[data-pe="unit"]', s).forEach((x) => x.classList.toggle('on', x === b));
    }));
    $('#pe-extras', s).onclick = (e) => e.currentTarget.classList.toggle('on');
    $('#pe-save', s).onclick = () => {
      const plan = S().plan;
      plan.unit = unit;
      plan.dailyPages = parseFloat($('#pe-pages', s).value) || 1;
      plan.dailyAyahs = parseInt($('#pe-ayahs', s).value, 10) || 5;
      plan.daysPerWeek = Math.max(1, Math.min(7, parseInt($('#pe-dpw', s).value, 10) || 6));
      plan.restDays = $$('#pe-rest .chip.on', s).map((b) => parseInt(b.getAttribute('data-rest'), 10));
      plan.maxMinutes = parseInt($('#pe-max', s).value, 10) || 30;
      plan.extras = $('#pe-extras', s).classList.contains('on');
      S().settings.budget = plan.maxMinutes;
      W.save(); W.closeSheet(); W.toast('اتعدلت الخطة ✓'); render();
    };
  }

  function gotoSheet() {
    const s = W.openSheet({
      title: 'انتقل إلى',
      body: `
      <div class="stack">
        <div class="card tight">
          <b style="font-size:14px">سورة</b>
          <select class="input" id="gt-surah" style="margin-top:8px">${W.surahs.map((su) => `<option value="${su.n}">${su.n}. ${esc(su.name)}</option>`).join('')}</select>
          <button class="btn ghost sm block" style="margin-top:8px" id="gt-surah-go">فتح</button>
        </div>
        <div class="card tight">
          <b style="font-size:14px">جزء</b>
          <input class="input" type="number" min="1" max="30" id="gt-juz" value="1" style="margin-top:8px">
          <button class="btn ghost sm block" style="margin-top:8px" id="gt-juz-go">فتح</button>
        </div>
        <div class="card tight">
          <b style="font-size:14px">صفحة</b>
          <input class="input" type="number" min="1" max="604" id="gt-page" value="1" style="margin-top:8px">
          <button class="btn ghost sm block" style="margin-top:8px" id="gt-page-go">فتح</button>
        </div>
        <div class="card tight">
          <b style="font-size:14px">المرجعيات</b>
          <div style="margin-top:8px">${(S().bookmarks || []).length ? (S().bookmarks || []).map((b) => `<button class="chip" style="margin:3px" data-goto-bm="${b.s}:${b.a}">${esc(W.surahName(b.s))} : ${b.a}</button>`).join('') : '<span class="tiny muted">مفيش مرجعيات</span>'}</div>
        </div>
      </div>`
    });
    $('#gt-surah-go', s).onclick = () => { W.closeSheet(); W.go('/read/' + $('#gt-surah', s).value); };
    $('#gt-juz-go', s).onclick = () => {
      const j = Math.max(1, Math.min(30, parseInt($('#gt-juz', s).value, 10) || 1));
      const f = W.juzFirst(j);
      W.closeSheet(); W.go('/read/' + f.s);
    };
    $('#gt-page-go', s).onclick = () => {
      const pg = Math.max(1, Math.min(604, parseInt($('#gt-page', s).value, 10) || 1));
      W.closeSheet(); W.go('/page/' + pg);
    };
    $$('[data-goto-bm]', s).forEach((b) => (b.onclick = () => {
      const [su, ay] = b.getAttribute('data-goto-bm').split(':').map(Number);
      W.closeSheet(); W.go('/read/' + su);
    }));
  }

  function dayDetail(k) {
    const di = E.dayInfo(k);
    const tasks = E.todayTasks(k);
    W.openSheet({
      title: W.fmtGreg(k),
      sub: W.hijri(k),
      body: `<div class="statgrid three" style="margin-bottom:12px">
        <div class="stat"><div class="n">${di.hifzPages}</div><div class="l">صفحة حفظ</div></div>
        <div class="stat"><div class="n">${di.revPages}</div><div class="l">صفحة مراجعة</div></div>
        <div class="stat"><div class="n">${di.minutes}</div><div class="l">دقيقة</div></div>
      </div>
      <div class="stack">${tasks.map((t) => `<div class="task ${t.kind} ${t.status === 'done' ? 'done' : ''}">
        <div class="lead">${W.icon(t.kind === 'rev' ? 'refresh' : 'book2', 18)}</div>
        <div class="body"><div class="t">${esc(t.title)}</div><div class="d">${esc(t.desc)}</div></div>
      </div>`).join('')}</div>`
    });
  }

  function surahMenu(su) {
    const s = W.openSheet({
      title: 'سورة ' + W.surahName(su),
      body: `<div class="stack">
        <button class="btn ghost block" data-sm="mark-all">تحديد السورة كاملة كمحفوظة</button>
        <button class="btn ghost block" data-sm="log">تسجيل جلسة في السورة</button>
        <button class="btn ghost block" data-sm="note">إضافة ملاحظة</button>
        <button class="btn ghost block" data-sm="bookmark">إضافة مرجعية</button>
      </div>`
    });
    $$('[data-sm]', s).forEach((b) => (b.onclick = async () => {
      const a = b.getAttribute('data-sm');
      if (a === 'mark-all') {
        W.closeSheet();
        const ok = await W.confirmSheet('تأكيد', `تحسب سورة ${W.surahName(su)} كلها محفوظة؟`, 'نعم، محفوظة');
        if (!ok) return;
        const total = W.surahs[su - 1].ayahs.length;
        E.logManual({ type: 'hifz', s: su, a1: 1, a2: total, date: W.todayKey(), status: 'mem', minutes: 0, mastery: 3 });
        W.toast('تم ✓'); render();
      } else if (a === 'log') { W.closeSheet(); manualLogSheet({ type: 'hifz', s: su, a1: 1, a2: 1, date: W.todayKey(), minutes: 15, reps: 0, status: 'mem' }); }
      else if (a === 'note') { W.closeSheet(); noteSheet(); }
      else if (a === 'bookmark') {
        S().bookmarks.push({ s: su, a: 1, at: W.todayKey() });
        W.save(); W.closeSheet(); W.toast('تمت إضافة المرجعية');
      }
    }));
  }

  W._sheets = { gradingSheet, manualLogSheet, sessionSheet, noteSheet, mutashSheet, goalSheet, planEditSheet, gotoSheet, dayDetail, surahMenu };

  /* ---------- actions ---------- */
  const ACTIONS = {
    'quick-hifz': () => manualLogSheet(),
    'quick-session': () => sessionSheet(),
    'manual-log': () => manualLogSheet(),
    'add-note': () => noteSheet(),
    'add-mutash': () => mutashSheet(),
    'add-goal': () => goalSheet(),
    'plan-edit': () => planEditSheet(),
    goto: () => gotoSheet(),
    'reader-back': () => W.go('/reader'),
    'mark-page': (el) => {
      const su = parseInt(el.getAttribute('data-s'), 10);
      const cur = S().lastRead || { a: 1 };
      S().bookmarks.push({ s: su, a: cur.a || 1, at: W.todayKey() });
      W.save(); W.toast('تمت إضافة المرجعية');
    },
    'surah-menu': (el) => surahMenu(parseInt(el.getAttribute('data-s'), 10)),
    'print-report': () => {
      if (window.Wird && Wird.printPage) Wird.printPage();
      else window.print();
    },
    'do-backup': () => {
      const json = W.exportJSON();
      const name = `wird-backup-${W.todayKey()}.json`;
      if (window.Wird && Wird.saveBackup) {
        const res = Wird.saveBackup(json, name);
        W.toast(res.indexOf('ERR') === 0 ? 'تعذّر الحفظ: ' + res : 'اتحفظت في ' + res);
      } else {
        const blob = new Blob([json], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        W.toast('اتحفظت النسخة');
      }
    },
    'do-restore': () => {
      const inp = document.getElementById('restore-file');
      if (inp) inp.click();
    },
    'restore-snap': async () => {
      const keys = Object.keys(localStorage).filter((k) => k.indexOf('wird.snap.') === 0).sort().reverse();
      if (!keys.length) return W.toast('مفيش نسخة تلقائية');
      const ok = await W.confirmSheet('استعادة', `استعادة نسخة ${keys[0].replace('wird.snap.', '')}؟ البيانات الحالية هتتستبدل.`, 'استعادة', true);
      if (!ok) return;
      const obj = JSON.parse(localStorage.getItem(keys[0]));
      W.importJSON(JSON.stringify({ data: obj.data }));
      W.toast('تمت الاستعادة ✓');
      render();
    },
    'save-reminders': () => {
      const rs = S().settings.reminders || [];
      if (window.Wird && Wird.setReminders) Wird.setReminders(JSON.stringify(rs));
      if (window.Wird && Wird.requestNotificationPermission) Wird.requestNotificationPermission();
      W.save(true);
      W.toast('اتحفظت التذكيرات ✓');
    },
    'save-intervals': () => {
      const vals = $$('[data-interval]').map((i) => Math.max(1, parseInt(i.value, 10) || 1));
      S().settings.intervals = vals;
      W.save(true);
      W.toast('اتحفظ إيقاع المراجعة ✓');
      render();
    },
    'save-name': () => {
      S().profile.name = $('#set-name').value.trim();
      W.save(true);
      W.toast('تم ✓');
    },
    'reset-all': async () => {
      const ok = await W.confirmSheet('مسح كل البيانات', 'هتمسح الخطة والحفظ والملاحظات نهائيًا. خد نسخة احتياطية الأول لو محتاج.', 'مسح نهائي', true);
      if (!ok) return;
      localStorage.removeItem('wird.v1');
      W.S = W.defaults();
      W.save(true);
      location.hash = '/onboard';
      render();
    },
    'review-mutash': (el) => {
      const id = el.getAttribute('data-id');
      const m = (S().mutash || []).find((x) => x.id === id);
      if (!m) return;
      W.openSheet({
        title: 'مراجعة المتشابه',
        body: `<div class="quran-line">${esc(W.ayah(m.s1, m.a1).t)}</div>
        <div class="divider"></div>
        <div class="quran-line" style="color:var(--gold)">${esc(W.ayah(m.s2, m.a2).t)}</div>
        <div class="divider"></div>
        <div class="small"><b>الفرق:</b> ${esc(m.diffText || '—')}</div>`
      });
    }
  };

  document.addEventListener('click', (e) => {
    const goEl = e.target.closest('[data-go]');
    if (goEl) { W.go(goEl.getAttribute('data-go')); return; }

    const back = e.target.closest('[data-back]');
    if (back) { history.back(); return; }

    const act = e.target.closest('[data-act]');
    if (act) {
      const name = act.getAttribute('data-act');
      if (name === 'done' || name === 'partial' || name === 'skip') {
        const id = act.getAttribute('data-id');
        const tasks = E.todayTasks();
        const t = tasks.find((x) => x.id === id);
        if (!t) return;
        if (name === 'skip') { E.markSkip(t); W.toast('تم التأجيل — هتفضل في الخطة'); render(); return; }
        if (name === 'partial') { E.markPartial(t); W.toast('سجلناها جزئية'); render(); return; }
        if (t.kind === 'rev') { gradingSheet(t); return; }
        if (t.kind === 'extra') { E.completeExtra(t); W.haptic(10); W.toast('تم ✓'); render(); return; }
        E.completeHifz(t);
        W.haptic(14);
        W.toast('تم تسجيل الحفظ — وجدولنا مراجعته ✓');
        render();
        return;
      }
      const fn = ACTIONS[name];
      if (fn) { fn(act); return; }
    }

    const budget = e.target.closest('[data-budget]');
    if (budget) {
      S().settings.budget = parseInt(budget.getAttribute('data-budget'), 10) || 0;
      W.save();
      render();
      return;
    }

    const rm = e.target.closest('[data-readmode]');
    if (rm) { W.go('/reader/' + rm.getAttribute('data-readmode')); return; }

    const pg = e.target.closest('[data-page]');
    if (pg) { W.go('/page/' + pg.getAttribute('data-page')); return; }

    const jz = e.target.closest('[data-juz]');
    if (jz) {
      const j = parseInt(jz.getAttribute('data-juz'), 10);
      const f = W.juzFirst(j);
      W.go('/read/' + f.s);
      return;
    }

    const cal = e.target.closest('[data-cal]');
    if (cal) {
      const d = parseInt(cal.getAttribute('data-cal'), 10);
      const m = W._calMonth || (W._calMonth = { y: new Date().getFullYear(), m: new Date().getMonth() });
      let nm = m.m + d, ny = m.y;
      if (nm < 0) { nm = 11; ny--; } if (nm > 11) { nm = 0; ny++; }
      W._calMonth = { y: ny, m: nm };
      render();
      return;
    }

    const day = e.target.closest('[data-day]');
    if (day) { dayDetail(day.getAttribute('data-day')); return; }

    const th = e.target.closest('[data-theme-set]');
    if (th) {
      S().settings.theme = th.getAttribute('data-theme-set');
      W.save(true);
      W.applyTheme();
      render();
      return;
    }

    const rt = e.target.closest('[data-rem-toggle]');
    if (rt) {
      const id = parseInt(rt.getAttribute('data-rem-toggle'), 10);
      const r = (S().settings.reminders || []).find((x) => x.id === id);
      if (r) { r.enabled = !r.enabled; W.save(); render(); }
      return;
    }
    const rd = e.target.closest('[data-rem-day]');
    if (rd) {
      const [id, d] = rd.getAttribute('data-rem-day').split(':').map(Number);
      const r = (S().settings.reminders || []).find((x) => x.id === id);
      if (r) { r.days ^= 1 << d; W.save(); render(); }
      return;
    }

    const dn = e.target.closest('[data-del-note]');
    if (dn) {
      const id = dn.getAttribute('data-del-note');
      S().notes = (S().notes || []).filter((n) => n.id !== id);
      W.save(); render(); return;
    }
    const dm = e.target.closest('[data-del-mutash]');
    if (dm) {
      const id = dm.getAttribute('data-del-mutash');
      S().mutash = (S().mutash || []).filter((n) => n.id !== id);
      W.save(); render(); return;
    }
    const dg = e.target.closest('[data-del-goal]');
    if (dg) {
      const id = dg.getAttribute('data-del-goal');
      S().goals = (S().goals || []).filter((n) => n.id !== id);
      W.save(); render(); return;
    }
    const prg = e.target.closest('[data-preset-goal]');
    if (prg) {
      const idx = parseInt(prg.getAttribute('data-preset-goal'), 10);
      const presets = [
        { title: 'حفظ يومي', metric: 'weekly_pages', target: 7, unit: 'صفحة/أسبوع' },
        { title: 'مراجعة جزء أسبوعيًا', metric: 'rev_pages_week', target: 20, unit: 'صفحة مراجعة' },
        { title: '٣٠ يوم استمرار', metric: 'streak', target: 30, unit: 'يوم' },
        { title: 'إتمام جزء جديد', metric: 'juz', target: 1, unit: 'جزء' }
      ];
      goalSheet(presets[idx]);
      return;
    }

    /* onboarding */
    const obv = e.target.closest('[data-ob]');
    if (obv) {
      const k = obv.getAttribute('data-ob');
      const v = obv.getAttribute('data-v');
      if (k === 'extras') W._ob.extras = !W._ob.extras;
      else if (v != null) W._ob[k] = isNaN(Number(v)) ? v : Number(v);
      render();
      return;
    }
    const obs = e.target.closest('[data-ob-step]');
    if (obs) {
      const k = obs.getAttribute('data-ob-step');
      const d = parseInt(obs.getAttribute('data-d'), 10);
      const limits = { dailyPages: [0.25, 10, 0.25], dailyAyahs: [1, 60, 1], daysPerWeek: [1, 7, 1] };
      const [lo, hi, step] = limits[k];
      W._ob[k] = Math.max(lo, Math.min(hi, Math.round((W._ob[k] + d * step) * 100) / 100));
      render();
      return;
    }
    const obr = e.target.closest('[data-ob-rest]');
    if (obr) {
      const i = parseInt(obr.getAttribute('data-ob-rest'), 10);
      const arr = W._ob.restDays;
      const at = arr.indexOf(i);
      if (at >= 0) arr.splice(at, 1); else arr.push(i);
      render();
      return;
    }
    const obn = e.target.closest('[data-ob-nav]');
    if (obn) {
      const d = parseInt(obn.getAttribute('data-ob-nav'), 10);
      const step = W._ob.step + d;
      if (step < 0) { W._ob.step = 0; render(); return; }
      if (step > 3) { finishOnboarding(); return; }
      W._ob.step = step;
      render();
      return;
    }

    const ay = e.target.closest('[data-ayah]');
    if (ay) {
      const su = parseInt(ay.getAttribute('data-s'), 10) || (parse().parts[1] ? parseInt(parse().parts[1], 10) : 1);
      const a = parseInt(ay.getAttribute('data-ayah'), 10);
      W.openSheet({
        title: W.rangeLabel(su, a, a),
        body: `<div class="quran-line">${esc(W.ayah(su, a).t)}</div>
        <div class="divider"></div>
        <div class="stack">
          <button class="btn ghost block" data-ayah-act="mem">تحديد كمحفوظ</button>
          <button class="btn ghost block" data-ayah-act="mastered">تحديد كمتقن</button>
          <button class="btn ghost block" data-ayah-act="note">إضافة ملاحظة</button>
          <button class="btn ghost block" data-ayah-act="log">تسجيل جلسة</button>
        </div>`
      });
      $$('[data-ayah-act]').forEach((b) => (b.onclick = () => {
        const act2 = b.getAttribute('data-ayah-act');
        if (act2 === 'note') { W.closeSheet(); noteSheet(); setTimeout(() => { const el = document.getElementById('nn-surah'); if (el) el.value = su; }, 50); return; }
        if (act2 === 'log') { W.closeSheet(); manualLogSheet({ type: 'hifz', s: su, a1: a, a2: a, date: W.todayKey(), minutes: 5, reps: 0, status: 'mem' }); return; }
        S().ayahs[W.key(su, a)] = { st: act2, d: W.todayKey(), m: act2 === 'mastered' ? 3 : 2 };
        W.save(); W.closeSheet(); W.toast('تم ✓'); render();
      }));
      return;
    }
  });

  /* ---------- change events ---------- */
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.matches('[data-ob-sel]')) {
      const k = t.getAttribute('data-ob-sel');
      W._ob[k] = parseInt(t.value, 10) || 1;
      render();
    }
    if (t.matches('[data-rem-time]')) {
      const id = parseInt(t.getAttribute('data-rem-time'), 10);
      const r = (S().settings.reminders || []).find((x) => x.id === id);
      const [h, m] = t.value.split(':').map(Number);
      if (r) { r.hour = h; r.minute = m; W.save(); }
    }
    if (t.matches('[data-qsize]')) {
      S().settings.quranSize = parseInt(t.value, 10);
      W.save(true);
    }
    if (t.id === 'restore-file' && t.files && t.files[0]) {
      const f = t.files[0];
      const rd = new FileReader();
      rd.onload = async () => {
        try {
          W.importJSON(rd.result);
          W.toast('تمت الاستعادة ✓');
          render();
        } catch (err) {
          W.toast('الملف مش صالح');
        }
      };
      rd.readAsText(f);
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.id === 'qsearch') {
      const q = W.norm(e.target.value);
      if (q.length < 2) return;
      const list = document.getElementById('screen');
      const rows = [];
      for (const su of W.surahs) if (W.norm(su.name).indexOf(q) >= 0) rows.push({ s: su.n, a: null });
      if (rows.length < 6) {
        let found = 0;
        for (const a of W.ayahs) {
          if (W.norm(a.t).indexOf(q) >= 0) {
            rows.push({ s: a.s, a: a.a, t: a.t });
            if (++found > 25) break;
          }
        }
      }
      W.openSheet({
        title: 'نتائج البحث',
        sub: `${rows.length} نتيجة`,
        body: rows.slice(0, 30).map((r) => `<button class="list-item" data-goto-ayah="${r.s}:${r.a || 1}">
          <div class="num-badge">${r.s}</div>
          <div class="grow"><div class="li-title">${esc(W.surahName(r.s))}${r.a ? ' : ' + r.a : ''}</div>
          ${r.t ? `<div class="li-sub">${esc(r.t.slice(0, 70))}…</div>` : ''}</div>
        </button>`).join('')
      });
      $$('[data-goto-ayah]').forEach((b) => (b.onclick = () => {
        const [su, a] = b.getAttribute('data-goto-ayah').split(':').map(Number);
        W.closeSheet();
        W.go('/read/' + su);
      }));
    }
  });

  /* ---------- back handling ---------- */
  window.wirdBack = function () {
    const ov = document.getElementById('overlay');
    if (ov && !ov.hidden) { W.closeSheet(); return true; }
    if (location.hash && location.hash !== '#/') { history.back(); return true; }
    return false;
  };

  /* ---------- appbar scroll shadow ---------- */
  window.addEventListener('scroll', () => {
    const ab = document.getElementById('appbar');
    if (ab) ab.classList.toggle('scrolled', window.scrollY > 4);
  });

  /* ---------- boot ---------- */
  function boot() {
    if (!location.hash) location.hash = '/';
    W.applyTheme();
    render();
    // splash
    const sp = document.createElement('div');
    sp.className = 'splash';
    sp.innerHTML = `<div style="width:110px;height:110px;border-radius:30px;background:rgba(255,255,255,.08);display:grid;place-items:center">
        <span style="font-family:'WirdQuran',serif;font-size:42px;color:#F7F2E3">وِرد</span></div>
      <h1>وِرد</h1><div class="b">${W.Q.bismillah}</div>`;
    document.body.appendChild(sp);
    setTimeout(() => sp.classList.add('hide'), 650);
    setTimeout(() => sp.remove(), 1300);
    if (S().settings.reminders && window.Wird && Wird.setReminders) {
      try { Wird.setReminders(JSON.stringify(S().settings.reminders)); } catch (e) {}
    }
  }
  boot();
})();
