/* demo data for screenshots only: index.html?demo=1 */
(function () {
  const p = new URLSearchParams(location.search);
  if (!p.get('demo')) return;
  const W = window.W, E = W.engine, S = W.S;
  if (S.profile.onboarded) return;
  if (p.get('fresh') === '1') {
    W._ob = { step: 3, name: '', goalType: 'juz', goalSurah: 1, goalJuzFrom: 30, goalJuzTo: 30,
      startSurah: 78, startAyah: 1, unit: 'pages', dailyPages: 1, dailyAyahs: 5,
      daysPerWeek: 6, restDays: [5], maxMinutes: 30, extras: true, deadline: null };
    setTimeout(() => { W._finishOnboarding(); }, 80);
    return;
  }
  S.profile = { name: '', created: '2026-10-18', onboarded: true };
  S.plan = { goalType: 'full', startSurah: 2, startAyah: 1, endSurah: 114, endAyah: 6,
    startDate: '2026-10-18', mode: 'daily', daysPerWeek: 6, restDays: [5],
    unit: 'pages', dailyPages: 1, dailyAyahs: 5, maxMinutes: 30, extras: true };
  S.settings.budget = 30;
  const today = W.todayKey();
  let cursor = W.surahStart[2];
  let revs = [];
  for (let back = 62; back >= 0; back--) {
    const k = W.addDays(today, -back);
    if (W.dow(k) === 5) continue;
    if (back % 9 === 4) continue; // a few missed days
    const take = 8 + Math.floor(Math.random() * 6);
    const seg = W.ayahs.slice(cursor, cursor + take);
    if (!seg.length) break;
    cursor += take;
    seg.forEach((a) => { S.ayahs[W.key(a.s, a.a)] = { st: back < 20 && Math.random() > 0.7 ? 'mastered' : 'mem', d: k, m: 2 }; });
    const first = seg[0], last = seg[seg.length - 1];
    const pages = E.pagesOf(first.s, first.a, last.a);
    S.days[k] = { tasks: { hifz: 'done', 'rev:near': 'done' }, minutes: 30 + Math.floor(Math.random() * 20),
      hifz: { s: first.s, a1: first.a, a2: last.a, segments: [{ s: first.s, a1: first.a, a2: last.a, pages }], pages, ayahs: seg.length },
      rev: { pages: 2 + Math.floor(Math.random() * 3), count: 2, grade: 'good' } };
    S.sessions.push({ id: 'd' + back, type: 'hifz', s: first.s, a1: first.a, a2: last.a, pages, ayahs: seg.length, at: k, ts: Date.now(), minutes: 30 });
    revs.push({ id: 'rd' + back, s: first.s, a1: first.a, a2: last.a, pages, created: k, due: W.addDays(k, 3), stage: back % 5, lastGrade: 'good', done: back > 4, hist: ['good'] });
  }
  S.revisions = revs.filter((r) => !r.done);
  S.revisions.push({ id: 'rn1', s: 2, a1: 30, a2: 45, pages: 2, created: W.addDays(today, -2), due: W.addDays(today, -1), stage: 1, done: false, hist: [] });
  S.revisions.push({ id: 'rn2', s: 3, a1: 1, a2: 12, pages: 1, created: W.addDays(today, -9), due: today, stage: 3, done: false, hist: [] });
  S.revisions.push({ id: 'rn3', s: 4, a1: 1, a2: 20, pages: 2, created: W.addDays(today, -40), due: W.addDays(today, -3), stage: 5, done: false, hist: [] });
  S.notes = [
    { id: 'n1', type: 'tadabbur', s: 2, a: 255, text: 'آية الكرسي — أعظم آية في القرآن، وفيها توحيد وإثبات صفات الله.', at: W.addDays(today, -4) },
    { id: 'n2', type: 'diff', s: 3, a: 7, text: 'بتلخبط بين «هو الذي أنزل عليك الكتاب» و«هو الذي أنزل عليكم» — التانية في المائدة.', at: W.addDays(today, -11) }
  ];
  S.mutash = [{ id: 'm1', s1: 2, a1: 3, s2: 2, a2: 5, diff: 2, diffText: 'الأولى «الذين يؤمنون بالغيب» والتانية «الذين يؤمنون بما أنزل إليك».', at: W.addDays(today, -6) }];
  S.goals = [{ id: 'g1', title: 'حفظ جزء في شهر', metric: 'monthly_pages', target: 20, unit: 'صفحة', at: W.addDays(today, -20) }];
  S.lastRead = { s: 2, a: 142, p: 22 };
  S.bookmarks = [{ s: 18, a: 1, at: today }, { s: 36, a: 1, at: today }];
  if (p.get('theme') === 'dark') S.settings.theme = 'dark';
  W.save(true);
  setTimeout(() => {
    W.render();
    W.applyTheme();
    const open = p.get('open');
    const sh = W._sheets || {};
    if (open === 'grade') {
      const t = W.engine.todayTasks().find((x) => x.kind === 'rev');
      if (t) sh.gradingSheet(t);
    } else if (open === 'log') sh.manualLogSheet();
    else if (open === 'session') sh.sessionSheet();
    else if (open === 'plan') sh.planEditSheet();
    else if (open === 'note') sh.noteSheet();
  }, 150);
})();
