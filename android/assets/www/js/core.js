/* وِرد — core: state, storage, dates, helpers */
(function () {
  const W = (window.W = {});
  const Q = (W.Q = window.QURAN);

  /* ---------- quran index ---------- */
  const surahs = Q.surahs;
  W.surahs = surahs;
  const flat = [];
  const start = [0];
  for (const s of surahs) {
    start[s.n] = flat.length;
    s.ayahs.forEach((a, i) => flat.push({ s: s.n, a: i + 1, t: a.t, p: a.p, j: a.j, h: a.h }));
  }
  W.ayahs = flat;
  W.surahStart = start;
  W.TOTAL = flat.length; // 6236
  W.ayah = (s, a) => flat[start[s] + a - 1];
  W.surahName = (s) => (surahs[s - 1] ? surahs[s - 1].name : '');
  W.key = (s, a) => s * 1000 + a;
  W.refLabel = (s, a) => `${surahs[s - 1].name} : ${a}`;
  W.rangeLabel = (s, a1, a2) => (a1 === a2 ? `${surahs[s - 1].name} : ${a1}` : `${surahs[s - 1].name} : ${a1}–${a2}`);

  const DIAC = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
  W.norm = (s) =>
    String(s || '')
      .replace(DIAC, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ')
      .trim();

  /* ---------- dates ---------- */
  const pad = (n) => (n < 10 ? '0' + n : '' + n);
  W.dkey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  W.todayKey = () => W.dkey(new Date());
  W.parse = (k) => {
    const [y, m, d] = k.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0);
  };
  W.addDays = (k, n) => {
    const d = W.parse(k);
    d.setDate(d.getDate() + n);
    return W.dkey(d);
  };
  W.diffDays = (a, b) => Math.round((W.parse(b) - W.parse(a)) / 86400000);
  W.dow = (k) => W.parse(k).getDay(); // 0=Sun

  const AR_DOW = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const AR_MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const HIJ_MON = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  W.AR_DOW = AR_DOW;
  W.AR_MON = AR_MON;
  W.fmtGreg = (k) => {
    const d = W.parse(k);
    return `${AR_DOW[d.getDay()]} ${d.getDate()} ${AR_MON[d.getMonth()]} ${d.getFullYear()}`;
  };
  W.fmtShort = (k) => {
    const d = W.parse(k);
    return `${d.getDate()} ${AR_MON[d.getMonth()]}`;
  };
  W.hijri = (k) => {
    const d = W.parse(k);
    try {
      const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
        day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC'
      }).formatToParts(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12)));
      const get = (t) => (parts.find((p) => p.type === t) || {}).value;
      const day = parseInt(get('day'), 10), mon = parseInt(get('month'), 10), yr = get('year');
      if (day && mon && yr) return `${day} ${HIJ_MON[mon - 1]} ${yr} هـ`;
    } catch (e) {}
    return '';
  };

  /* ---------- state ---------- */
  const KEY = 'wird.v1';
  const defaults = () => ({
    v: 1,
    profile: { name: '', created: null, onboarded: false },
    settings: {
      theme: 'system',
      quranSize: 19,
      intervals: [1, 3, 7, 14, 30, 60],
      reminders: [
        { id: 1, hour: 6, minute: 30, days: 127, enabled: true, title: 'وِرد الصباح', body: 'وقت الحفظ — افتح وِرد واعرف مهامك' },
        { id: 2, hour: 20, minute: 0, days: 127, enabled: true, title: 'وِرد المساء', body: 'وقت المراجعة — لا تنسَ محفوظك' }
      ],
      notifications: true
    },
    plan: null,
    ayahs: {}, // "s:a" -> {st:'mem'|'needs'|'mastered', d:'YYYY-MM-DD', m:1..3}
    sessions: [],
    revisions: [], // {id,s,a1,a2,due,stage,lastGrade,lastAt,createdAt,done}
    days: {}, // "YYYY-MM-DD" -> {tasks:{id:'done'|'partial'|'skip'}, hifz:{s,a1,a2,pages,ayahs}, rev:{pages,count}, extra:{}, minutes}
    notes: [],
    mutash: [],
    goals: [],
    bookmarks: [],
    lastRead: null,
    bestStreak: 0
  });

  let S = defaults();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      S = Object.assign(defaults(), d);
      S.settings = Object.assign(defaults().settings, d.settings || {});
      S.profile = Object.assign(defaults().profile, d.profile || {});
    }
  } catch (e) {
    console.error('load failed', e);
  }
  W.S = S;
  W.defaults = defaults;

  let saveTimer = null;
  W.save = function (immediate) {
    const doSave = () => {
      try {
        localStorage.setItem(KEY, JSON.stringify(S));
        snapshot();
      } catch (e) {
        console.error('save failed', e);
        if (window.Wird && Wird.toast) Wird.toast('مساحة التخزين ممتلئة');
      }
    };
    if (immediate) return doSave();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(doSave, 250);
  };
  // daily snapshot, keep 4
  let snapBusy = false;
  function snapshot() {
    if (snapBusy) return;
    snapBusy = true;
    try {
      const k = 'wird.snap.' + W.todayKey();
      if (!localStorage.getItem(k)) {
        localStorage.setItem(k, JSON.stringify({ at: Date.now(), data: S }));
        const keys = Object.keys(localStorage).filter((x) => x.indexOf('wird.snap.') === 0).sort();
        while (keys.length > 4) {
          const old = keys.shift();
          if (old !== k) localStorage.removeItem(old);
        }
      }
    } catch (e) {}
    setTimeout(() => (snapBusy = false), 5000);
  }

  W.exportJSON = () => JSON.stringify({ app: 'wird', version: 1, exportedAt: new Date().toISOString(), data: S });
  W.importJSON = (txt) => {
    const obj = JSON.parse(txt);
    const data = obj.data || obj;
    if (!data || !data.ayahs) throw new Error('ملف غير صالح');
    S = Object.assign(defaults(), data);
    S.settings = Object.assign(defaults().settings, data.settings || {});
    W.S = S;
    W.save(true);
    return true;
  };

  /* ---------- small ui helpers ---------- */
  W.esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  W.num = (n) => (Math.round(n * 10) / 10).toLocaleString('en-US');
  W.pl = (n, one, two, few, many) => {
    if (n === 1) return '1 ' + one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return n + ' ' + few;
    return n + ' ' + many;
  };
  W.toast = (msg) => {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(W._tt);
    W._tt = setTimeout(() => (t.hidden = true), 2200);
  };
  W.haptic = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {} };

  W.openSheet = function (opts) {
    const ov = document.getElementById('overlay');
    const sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.innerHTML = `
      <div class="grab"></div>
      ${opts.title ? `<h2>${W.esc(opts.title)}</h2>` : ''}
      ${opts.sub ? `<div class="sheet-sub">${opts.sub}</div>` : ''}
      <div class="sheet-body">${opts.body || ''}</div>`;
    ov.innerHTML = '';
    ov.appendChild(sheet);
    ov.hidden = false;
    ov.onclick = (e) => {
      if (e.target === ov) W.closeSheet();
    };
    if (opts.onMount) opts.onMount(sheet);
    return sheet;
  };
  W.closeSheet = function () {
    const ov = document.getElementById('overlay');
    ov.hidden = true;
    ov.innerHTML = '';
  };
  W.confirmSheet = function (title, text, okText, danger) {
    return new Promise((resolve) => {
      const s = W.openSheet({
        title,
        body: `<p class="muted" style="margin-bottom:18px">${W.esc(text || '')}</p>
          <div class="row" style="gap:10px">
            <button class="btn ${danger ? 'danger' : 'primary'} grow" id="cf-ok">${W.esc(okText || 'تأكيد')}</button>
            <button class="btn ghost" id="cf-no">إلغاء</button>
          </div>`
      });
      s.querySelector('#cf-ok').onclick = () => { W.closeSheet(); resolve(true); };
      s.querySelector('#cf-no').onclick = () => { W.closeSheet(); resolve(false); };
    });
  };

  /* ---------- theme ---------- */
  W.applyTheme = function () {
    const t = S.settings.theme;
    const dark = t === 'dark' || (t === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute('content', dark ? '#09120F' : '#F6F3EA');
    if (window.Wird && Wird.setStatusBar) {
      try { Wird.setStatusBar(dark ? '#09120F' : '#F6F3EA', !dark); } catch (e) {}
    }
  };
  if (window.matchMedia) {
    try {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => W.applyTheme());
    } catch (e) {}
  }
})();
