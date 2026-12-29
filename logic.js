// Reine Rechenlogik ohne Oberfläche. Läuft im Browser und in Node (Tests).
(function (root) {
  const pad = n => String(n).padStart(2, '0');
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const add = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
  const wd = k => (parse(k).getDay() + 6) % 7; // 0 = Montag

  const SEALS = [
    { e: 'funke', n: 'Funke', d: 3, c: 'mahagoni' }, { e: 'key', n: 'Schlüssel', d: 7, c: 'bordeaux' },
    { e: 'anker', n: 'Anker', d: 14, c: 'pflaume' }, { e: 'turm', n: 'Turm', d: 30, c: 'sand' },
    { e: 'berg', n: 'Berg', d: 60, c: 'pflaume' }, { e: 'lorbeer', n: 'Lorbeer', d: 90, c: 'bordeaux' },
    { e: 'krone', n: 'Krone', d: 180, c: 'sand' }, { e: 'mond', n: 'Mond', d: 270, c: 'mitternacht' },
    { e: 'sonne', n: 'Sonne', d: 365, c: 'gold' }];

  const UNLOCKS = [
    { l: 1, id: 'bordeaux', n: 'Wachsfarbe Bordeaux' }, { l: 3, id: 'mahagoni', n: 'Wachsfarbe Mahagoni' },
    { l: 5, id: 'pflaume', n: 'Wachsfarbe Pflaume' }, { l: 8, id: 'mitternacht', n: 'Wachsfarbe Mitternacht' },
    { l: 10, id: 'wappen', n: 'Eigenes Wappen' }, { l: 13, id: 'sand', n: 'Wachsfarbe Sand' },
    { l: 16, id: 'onyx', n: 'Wachsfarbe Onyx' }, { l: 20, id: 'gold', n: 'Wachsfarbe Altgold' }];

  // Siegel: kept = bestätigte Tage, breaks = Tage, an denen das Siegel brach.
  const lastBreak = s => s.breaks.reduce((a, b) => (b > a ? b : a), '');
  const streak = s => { const b = lastBreak(s); return Object.keys(s.kept).filter(k => k > b).length; };
  function best(s) {
    const br = [...s.breaks].sort(); let i = 0, n = 0, m = 0;
    for (const k of Object.keys(s.kept).sort()) {
      while (i < br.length && br[i] <= k) { n = 0; i++; }
      m = Math.max(m, ++n);
    }
    return m;
  }
  const reached = n => SEALS.filter(x => x.d <= n);
  const nextSeal = n => SEALS.find(x => x.d > n);
  function openDays(s, today) { // vergangene Tage ohne Eintrag seit Beginn der Serie
    const b = lastBreak(s), first = b ? add(b, 1) : Object.keys(s.kept).sort()[0], out = [];
    if (!first) return out;
    for (let k = first; k < today; k = add(k, 1)) if (!s.kept[k]) out.push(k);
    return out;
  }

  const goal = h => (h.type === 'check' ? 1 : h.goal);
  const done = (h, k) => (h.log[k] || 0) >= goal(h);
  const due = (h, k) => h.days.includes(wd(k)) && k >= h.created;
  function habitStreak(h, today) {
    const keys = Object.keys(h.log).sort(); if (!keys.length) return 0;
    let n = 0;
    for (let k = today; k >= keys[0]; k = add(k, -1)) {
      if (done(h, k)) n++;
      else if (h.days.includes(wd(k)) && k !== today) break;
    }
    return n;
  }

  const okSets = ex => ex.sets.filter(s => s.done && s.reps > 0);
  const maxKg = ex => Math.max(0, ...okSets(ex).map(s => s.kg || 0));
  const maxReps = ex => Math.max(0, ...okSets(ex).map(s => s.reps));
  const volume = ex => okSets(ex).reduce((a, s) => a + (s.kg || 0) * s.reps, 0);
  const order = ws => [...ws].sort((a, b) => (a.date + pad(a.start)).localeCompare(b.date + pad(b.start)));
  // Verlauf einer Übung, älteste Einheit zuerst
  const history = (ws, name) => order(ws).flatMap(w => w.ex.filter(e => e.name === name && okSets(e).length)
    .map(e => ({ id: w.id, date: w.date, kg: maxKg(e), reps: maxReps(e), vol: volume(e), sets: okSets(e) })));
  function records(ws) { // [{id, name, kg, reps, plus}], die erste Einheit zählt nicht als Rekord
    const top = {}, out = [];
    for (const w of order(ws)) for (const e of w.ex) {
      if (!okSets(e).length) continue;
      const kg = maxKg(e), reps = maxReps(e), t = top[e.name];
      if (t) {
        if (kg > t.kg) out.push({ id: w.id, name: e.name, kg, reps, plus: kg - t.kg });
        else if (!kg && !t.kg && reps > t.reps) out.push({ id: w.id, name: e.name, kg: 0, reps, plus: reps - t.reps });
      }
      top[e.name] = { kg: Math.max(kg, t ? t.kg : 0), reps: Math.max(reps, t ? t.reps : 0) };
    }
    return out;
  }

  function points(st) {
    const b = best(st.siegel);
    return Object.keys(st.siegel.kept).length * 10
      + reached(b).reduce((a, x) => a + x.d * 5, 0)
      + st.habits.reduce((a, h) => a + Object.keys(h.log).filter(k => done(h, k)).length * 5, 0)
      + st.workouts.filter(w => w.end).length * 25
      + records(st.workouts.filter(w => w.end)).length * 50;
  }
  const levelStart = l => 100 * (l - 1) + 25 * (l - 1) * (l - 2);
  const level = p => { let l = 1; while (levelStart(l + 1) <= p) l++; return l; };

  const L = { key, parse, add, wd, SEALS, UNLOCKS, lastBreak, streak, best, reached, nextSeal, openDays, goal, done, due,
    habitStreak, okSets, maxKg, maxReps, volume, history, records, points, levelStart, level };
  if (typeof module !== 'undefined') module.exports = L; else root.L = L;
})(this);
