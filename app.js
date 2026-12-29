(() => {
const $ = s => document.querySelector(s), view = $('#view'), dlg = $('#dlg'), toastEl = $('#toast');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = (n, d = 1) => Number(n).toLocaleString('de-DE', { maximumFractionDigits: d });
const kgs = n => num(n, 2), val = s => { const n = parseFloat(String(s).replace(',', '.')); return isFinite(n) && n > 0 ? n : 0; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const pl = (n, a, b) => `${num(n)} ${n === 1 ? a : b}`, tage = n => pl(n, 'Tag', 'Tage');
const DAY = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const fmt = (k, o) => L.parse(k).toLocaleDateString('de-DE', o), short = k => (k === today() ? 'Heute' : fmt(k, { weekday: 'short', day: 'numeric', month: 'long' }).replace('.,', ','));
const today = () => L.key(new Date());

// ---------- Daten ----------
const KEY = 'signet';
const fresh = () => ({ v: 1, ready: false, letter: '', reason: '', wax: 'bordeaux', crest: '', maxLevel: 1, backup: '',
  siegel: { kept: {}, breaks: [], seen: 0, rewards: {}, redeemed: {} }, habits: [], workouts: [], activeId: null,
  plans: [
    { id: 'p1', name: 'Oberkörper', ex: ['Bankdrücken', 'Klimmzüge', 'Schulterdrücken', 'Rudern am Kabel', 'Bizepscurls'] },
    { id: 'p2', name: 'Unterkörper', ex: ['Kniebeugen', 'Rumänisches Kreuzheben', 'Beinpresse', 'Wadenheben'] },
    { id: 'p3', name: 'Ganzkörper', ex: ['Kniebeugen', 'Bankdrücken', 'Rudern am Kabel', 'Schulterdrücken'] }] });
const valid = d => d && d.v === 1 && d.siegel && Array.isArray(d.siegel.breaks) && d.siegel.kept && Array.isArray(d.habits) && Array.isArray(d.workouts) && Array.isArray(d.plans);
let st, bad = false;
try { const raw = localStorage.getItem(KEY), d = raw && JSON.parse(raw); st = valid(d) ? { ...fresh(), ...d } : fresh(); if (raw && !valid(d)) bad = true; } catch { st = fresh(); bad = true; }
if (bad) try { localStorage.setItem(KEY + '-defekt', localStorage.getItem(KEY)); } catch {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { toast('Speichern fehlgeschlagen. Sichere deine Daten jetzt in der Schatulle.'); } }

let tab = 'heute', sel = today(), exName = null, metric = null, point = null, editId = null, openEx = 0, habitId = null, year = new Date().getFullYear(), anim = '', queue = [], tick;
const ROOM = { heute: 'a', siegel: 'v', training: 'b', habits: 'a', schatulle: 'r' };
const lvl = () => L.level(L.points(st)), owns = id => L.UNLOCKS.find(u => u.id === id).l <= lvl();

function commit(fn) { // jede Änderung: speichern, neue Belohnungen feiern, neu zeichnen
  fn(); const b = L.best(st.siegel);
  for (const x of L.reached(b)) if (x.d > st.siegel.seen) { queue.push({ t: 'seal', x }); }
  st.siegel.seen = Math.max(st.siegel.seen, ...L.reached(b).map(x => x.d), 0);
  for (const h of st.habits) if (!h.archived && !h.got && L.habitStreak(h, today()) >= 30) { h.got = true; queue.push({ t: 'habit', h }); }
  const l = lvl(); if (l > st.maxLevel) { queue.push({ t: 'level', l, u: L.UNLOCKS.filter(u => u.l > st.maxLevel && u.l <= l) }); st.maxLevel = l; }
  save(); render(); if (!dlg.open) celebrate();
}

// ---------- Bausteine ----------
const IC = { heute: '<path d="M4 11l8-7 8 7v9H4z"/>', siegel: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>', training: '<path d="M3 9v6M6.5 6v12M17.5 6v12M21 9v6M6.5 12h11"/>', habits: '<path d="M5 6h.01M5 12h.01M5 18h.01M10 6h10M10 12h10M10 18h10"/>', schatulle: '<path d="M4 10h16v10H4zM4 10l2-5h12l2 5M12 9v4"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', back: '<path d="M15 5l-7 7 7 7"/>', fwd: '<path d="M9 5l7 7-7 7"/>' };
const svg = (d, s = 23) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${IC[d]}</svg>`;
const seal = (e, w, s, lock = '') => `<canvas data-e="${esc(e)}" data-w="${w}" data-s="${s}" data-l="${lock}" width="1" height="1" aria-hidden="true"></canvas>`;
const btn = (a, t, c = 'btn', x = '') => `<button class="${c}" data-a="${a}" ${x}>${t}</button>`;
const mainSeal = () => { const n = L.streak(st.siegel), r = L.reached(n).pop(); return (owns('wappen') && st.crest) || (r ? r.e : st.letter || 'S'); };
const waxNow = () => (Seal.WAX[st.wax] ? st.wax : 'bordeaux');
const unit = h => (h.type === 'time' ? 'Minuten' : h.unit || 'Mal');

// ---------- Heute ----------
function vHeute() {
  const t = today(), n = L.streak(st.siegel), nx = L.nextSeal(n), p = L.points(st), mo = L.add(sel, -L.wd(sel));
  const hs = st.habits.filter(h => !h.archived && L.due(h, sel)), ws = st.workouts.filter(w => w.date === sel && w.end), dn = hs.filter(h => L.done(h, sel)).length;
  const stale = (st.siegel.seen || st.habits.length || st.workouts.length) && L.points(st) > 150 && (!st.backup || st.backup < L.add(t, -30));
  return `<div class="row"><div><h1>${fmt(sel, { weekday: 'long' })}</h1><div class="m">${fmt(sel, { day: 'numeric', month: 'long', year: 'numeric' })}</div></div>
  ${btn('tab:schatulle', `<div class="n" style="font-size:21px;text-align:right">Level ${L.level(p)}</div><div class="m s">${pl(p, 'Punkt', 'Punkte')}</div>`, '')}</div>
  <div class="wk">${DAY.map((d, i) => { const k = L.add(mo, i); return btn('day:' + k, `${d}<b>${+k.slice(8)}</b>`, k === sel ? 'on' : '', (k > t ? 'disabled ' : '') + `aria-label="${fmt(k, { weekday: 'long', day: 'numeric', month: 'long' })}"`); }).join('')}</div>
  ${btn('tab:siegel', `<div class="n" style="font-size:58px;line-height:1">${n || 'Tag 0'}</div><div style="font-size:16px;margin-top:4px">${n ? `${n === 1 ? 'Tag' : 'Tage'} ungebrochen` : 'Dein Siegel beginnt'}</div><div class="f">${nx ? `Noch ${nx.d - n} bis: ${nx.n}` : 'Alle Siegel gesammelt'}</div>${seal(mainSeal(), waxNow(), 160)}`, 'hero')}
  ${openNote()}
  ${stale ? `<div class="note"><div class="w">Zeit für ein Backup</div><div class="m s">Deine Daten liegen nur auf diesem Handy.</div><div class="row">${btn('export', 'Jetzt sichern', 'btn sm')}</div></div>` : ''}
  <div class="row mt"><h2>Gewohnheiten</h2><span class="m s">${hs.length ? `${dn} von ${hs.length} erledigt` : ''}</span></div>
  ${hs.map(h => hRow(h, sel)).join('')}
  ${!st.habits.some(h => !h.archived) ? `<p class="m" style="margin:10px 0 16px">Lege deinen ersten Habit an, zum Beispiel Lesen oder genug Wasser trinken.</p>${btn('newHabit', 'Habit anlegen')}` : !hs.length ? '<p class="m" style="margin-top:8px">Für diesen Tag ist nichts geplant.</p>' : ''}
  <div class="hab"><button class="ck ${ws.length ? 'on' : ''}" data-a="tab:training" aria-label="Training öffnen" style="${ws.length ? 'background:var(--bord)' : ''}">${ws.length ? svg('ok', 18) : ''}</button>${btn('tab:training', `<div class="t">Training</div><div class="m s">${ws.length ? ws.map(w => esc(w.name)).join(', ') : st.activeId ? 'Läuft gerade' : 'Noch keine Einheit'}</div>`, '')}</div>
  ${sel !== t ? `<div class="mt">${btn('day:' + t, 'Zurück zu heute', 'btn ln')}</div>` : ''}`;
}
function hRow(h, k) {
  const v = h.log[k] || 0, on = L.done(h, k), s = L.habitStreak(h, today()), pc = Math.min(100, v / L.goal(h) * 100);
  const sub = [h.type === 'check' ? '' : on ? `${num(v)} ${esc(unit(h))}` : `${num(v)} von ${num(h.goal)} ${esc(unit(h))}`, s > 1 ? `${s} Tage in Folge` : ''].filter(Boolean).join(', ') || (on ? 'Erledigt' : 'Noch offen');
  const bg = on ? `background:${h.color}` : pc ? `background:radial-gradient(circle,var(--bg) 58%,#0000 60%),conic-gradient(${h.color} ${pc}%,var(--l) 0)` : '';
  return `<div class="hab"><button class="ck ${on ? 'on' : pc ? 'part' : ''}" style="${bg}" data-a="hit:${h.id}" aria-pressed="${on}" aria-label="${esc(h.name)} ${h.type === 'check' ? 'abhaken' : 'eintragen'}">${on ? svg('ok', 18) : ''}</button>${btn('hit:' + h.id, `<div class="t">${esc(h.name)}</div><div class="m s">${sub}</div>`, '')}</div>`;
}
function openNote() {
  const o = L.openDays(st.siegel, today()); if (!o.length) return '';
  return `<div class="note"><div class="w">${o.length === 1 ? `${o[0] === L.add(today(), -1) ? 'Gestern' : short(o[0])} ist noch offen` : `${o.length} Tage sind noch offen`}</div><div class="m s">Hat dein Siegel gehalten?</div><div class="row">${btn('keepOpen', 'Standgehalten', 'btn sm')}${btn('breakAsk', 'Gebrochen', 'btn sm ln')}</div></div>`;
}

// ---------- Siegel ----------
function vSiegel() {
  const s = st.siegel, t = today(), n = L.streak(s), nx = L.nextSeal(n), pv = L.reached(n).pop()?.d || 0, b = L.best(s), brk = s.breaks.includes(t), kept = s.kept[t], old = nx && nx.d <= b;
  const e = mainSeal(), w = waxNow(), cls = anim; anim = '';
  return `<h1 class="c">Siegel</h1><div class="big ${brk ? 'broken' : ''} ${cls}">${seal(e, w, 296)}${brk ? seal(e, w, 296) : ''}</div>
  <div class="c"><div class="n" style="${n ? 'font-size:70px;line-height:1' : 'font-size:52px;line-height:1.35'}">${n || 'Tag 0'}</div><div style="font-size:17px">${n ? `${n === 1 ? 'Tag' : 'Tage'} ungebrochen` : brk ? 'Heute gebrochen' : 'Dein Siegel beginnt'}</div>${b > n ? `<div class="m s" style="margin-top:4px">Deine längste Serie: ${tage(b)}</div>` : ''}</div>
  <div style="margin-top:22px">${nx ? `<div class="row s" style="margin-bottom:9px"><span>Nächstes Siegel: ${nx.n}</span><span class="m">noch ${tage(nx.d - n)}</span></div><div class="bar"><b style="width:${(n - pv) / (nx.d - pv) * 100}%;background:#B98FA8"></b></div>
  ${btn('seal:' + nx.d, old ? 'Liegt schon in deiner Schatulle' : s.rewards[nx.d] ? `Deine Belohnung dazu: ${esc(s.rewards[nx.d])}` : 'Belohnung dafür festlegen', 'tx m')}` : '<p class="c m">Ein ganzes Jahr. Alle Siegel gehören dir.</p>'}</div>
  ${openNote()}
  <div style="margin-top:10px">${brk ? btn('', 'Morgen beginnt dein neues Siegel', 'btn', 'disabled') : kept ? btn('unkeep', 'Heute standgehalten, morgen weiter', 'btn ln') : btn('keep', 'Heute standgehalten')}</div>
  <div class="row" style="margin-top:8px;padding:0 6px">${btn('help', 'Ich brauche Hilfe', 'tx')}${brk ? btn('unbreak', 'Bruch zurücknehmen', 'tx m') : btn('breakAsk', 'Siegel gebrochen', 'tx m')}</div>`;
}

// ---------- Training ----------
const current = () => st.workouts.find(w => w.id === (editId || st.activeId));
const LIB = ['Bankdrücken', 'Schrägbankdrücken', 'Kurzhanteldrücken', 'Butterfly', 'Dips', 'Liegestütze', 'Klimmzüge', 'Latzug', 'Rudern am Kabel', 'Langhantelrudern', 'Kreuzheben', 'Rumänisches Kreuzheben', 'Kniebeugen', 'Beinpresse', 'Beinstrecker', 'Beinbeuger', 'Ausfallschritte', 'Hip Thrust', 'Wadenheben', 'Schulterdrücken', 'Seitheben', 'Face Pulls', 'Bizepscurls', 'Hammercurls', 'Trizepsdrücken', 'Plank', 'Crunches', 'Beinheben'];
const finished = () => st.workouts.filter(w => w.end);
const exNames = () => [...new Set(L.records ? finished().flatMap(w => w.ex.map(e => e.name)) : [])];
const setTxt = s => (s.kg ? `${kgs(s.kg)} kg × ${s.reps}` : `${s.reps} Wdh.`);
// 70 kg × 8, 8, 7 statt das Gewicht bei jedem Satz zu wiederholen
const setsTxt = ss => ss.reduce((o, x) => { const l = o.at(-1); l && l.kg === (x.kg || 0) ? l.r.push(x.reps) : o.push({ kg: x.kg || 0, r: [x.reps] }); return o; }, []).map(g => (g.kg ? `<span style="white-space:nowrap">${kgs(g.kg)} kg × ${g.r.join(', ')}</span>` : `${g.r.join(', ')} Wdh.`)).join('<br>');
function vTraining() {
  if (exName) return vVerlauf();
  if (current()) return vEinheit(current());
  const f = L.history, ws = [...finished()].sort((a, b) => b.date.localeCompare(a.date) || b.start - a.start), names = exNames(), y = new Date().getFullYear();
  return `<h1>Training</h1><div class="m">${pl(ws.filter(w => w.date.startsWith(y)).length, 'Einheit', 'Einheiten')} in ${y}</div>
  <h2 class="mt" style="margin-bottom:4px">Heute starten</h2>${st.plans.map(p => `<div class="row" style="border-bottom:1px solid var(--l)">${btn('plan:' + p.id, `<div class="w" style="font-size:16px">${esc(p.name)}</div><div class="m s">${esc(p.ex.join(', '))}</div>`, '', 'style="flex:1;padding:13px 0"')}${btn('planDel:' + p.id, 'Löschen', 'tx m')}</div>`).join('')}
  <div style="margin-top:18px">${btn('plan:', 'Freies Training starten')}</div>
  <h2 class="mt">Fortschritt</h2>${names.length ? names.map(n => { const h = f(ws, n), a = h[0], z = h.at(-1), bw = !Math.max(...h.map(x => x.kg)), d = bw ? z.reps - a.reps : z.kg - a.kg; return btn('ex:' + esc(n), `<span class="w">${esc(n)}</span><span class="m">${h.length > 1 && d > 0 ? `+${kgs(d)} ${bw ? 'Wdh.' : 'kg'}, ` : ''}${bw ? z.reps + ' Wdh.' : kgs(z.kg) + ' kg'}</span>`, 'li'); }).join('') : '<p class="m" style="margin-top:6px">Nach deiner ersten Einheit siehst du hier jede Übung mit Diagramm.</p>'}
  ${ws.length ? `<h2 class="mt">Letzte Einheiten</h2>${ws.slice(0, 30).map(w => btn('wk:' + w.id, `<span><span class="w">${esc(w.name)}</span><br><span class="m s">${short(w.date)}</span></span><span class="m s">${pl(w.ex.length, 'Übung', 'Übungen')}</span>`, 'li')).join('')}` : ''}`;
}
const before = w => finished().filter(x => x.id !== w.id && (x.date < w.date || (x.date === w.date && x.start < w.start)));
function vEinheit(w) {
  const ed = !!editId, min = Math.max(0, Math.round((Date.now() - w.start) / 6e4)), rec = L.records([...before(w), w]).filter(r => r.id === w.id);
  return `<div class="row"><div style="flex:1"><input class="n" style="font-size:31px;width:100%" data-c="wname" value="${esc(w.name)}" aria-label="Name der Einheit"><div class="m">${ed ? `<input type="date" data-c="wdate" value="${w.date}" max="${today()}" aria-label="Datum">` : `Heute, seit ${pl(min, 'Minute', 'Minuten')}`}</div></div>${btn('finish', ed ? 'Fertig' : 'Beenden', 'btn sm', 'style="background:var(--bord2);color:#F0DFCD"')}</div>
  ${w.ex.map((e, i) => { const dn = L.okSets(e).length;
    if (i !== openEx) return btn('open:' + i, `<span class="w">${esc(e.name)}</span><span class="m s">${dn === e.sets.length && dn ? pl(dn, 'Satz', 'Sätze') + ' erledigt' : `${dn} von ${e.sets.length} Sätzen`}</span>`, 'li');
    const la = L.history(before(w), e.name).at(-1), nx = e.sets.findIndex(s => !s.done), r = rec.find(r => r.name === e.name);
    return `<section style="padding:20px 0 16px;border-bottom:1px solid var(--l)"><div class="row"><h2 style="font-size:25px">${esc(e.name)}</h2><span class="m s">Übung ${i + 1} von ${w.ex.length}</span></div><div class="m s" style="margin:3px 0 10px">${la ? 'Letztes Mal ' + setsTxt(la.sets).replace(/<br>/g, ', ') : 'Zum ersten Mal dabei'}</div>
    ${e.sets.map((s, j) => `<div class="set ${j === nx ? 'next' : ''}"><span class="n" style="font-size:20px">${j + 1}</span><label class="fld"><input inputmode="decimal" data-c="kg:${i}:${j}" value="${s.kg ? kgs(s.kg).replace(/\./g, '') : ''}" placeholder="0" aria-label="Gewicht Satz ${j + 1}"><small>kg</small></label><label class="fld"><input inputmode="numeric" data-c="reps:${i}:${j}" value="${s.reps || ''}" placeholder="0" aria-label="Wiederholungen Satz ${j + 1}"><small>Wdh.</small></label><button class="ck ${s.done ? 'on' : ''}" data-a="setok:${i}:${j}" aria-pressed="${!!s.done}" aria-label="Satz ${j + 1} erledigt">${s.done ? svg('ok', 18) : ''}</button></div>`).join('')}
    <div class="row">${btn('addset:' + i, 'Satz hinzufügen', 'tx')}<span class="m" id="rest"></span></div>
    <div class="row">${e.sets.length ? btn('delset:' + i, 'Letzten Satz entfernen', 'tx m') : '<span></span>'}${btn('delex:' + i, 'Übung entfernen', 'tx m')}</div>
    ${r ? `<div class="row" style="background:var(--bord);border-radius:20px;padding:15px 18px;margin-top:8px"><div><div class="w">Neuer Rekord: ${r.kg ? kgs(r.kg) + ' kg' : r.reps + ' Wdh.'}</div><div class="s" style="color:#dfb9b3">${kgs(r.plus)} ${r.kg ? 'kg' : 'Wdh.'} mehr als bisher</div></div><span class="n" style="font-size:20px">+50</span></div>` : ''}</section>`; }).join('')}
  <div class="acts">${btn('addex', 'Übung hinzufügen', w.ex.length ? 'btn ln' : 'btn')}${ed ? '' : btn('discard', 'Training verwerfen', 'tx m c')}</div>`;
}
function vVerlauf() {
  const h = L.history(finished(), exName); if (!h.length) { exName = null; return vTraining(); }
  const bw = !Math.max(...h.map(x => x.kg)), mt = metric || (bw ? 'reps' : 'kg'), U = { kg: 'kg', reps: 'Wdh.', vol: 'kg' }[mt], T = { kg: 'Schwerster Satz pro Einheit', reps: 'Meiste Wdh. in einem Satz', vol: 'Gewicht mal Wdh., alle Sätze' }[mt];
  const pts = h.slice(-40), i = point == null || point >= pts.length ? pts.length - 1 : point, vs = pts.map(p => p[mt]), d = vs.at(-1) - vs[0];
  let lo = Math.min(...vs), hi = Math.max(...vs); const span = hi - lo || Math.max(hi * .1, 2), stp = [.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find(s => span / s <= 4) || 1e4;
  lo = Math.max(0, Math.floor(lo / stp - .2) * stp); hi = Math.ceil(hi / stp + .1) * stp;
  const X = j => 44 + (pts.length < 2 ? 149 : j * 286 / (pts.length - 1)), Y = v => 170 - (v - lo) / (hi - lo || 1) * 150, g = []; for (let v = lo; v <= hi + 1e-9; v += stp) g.push(v);
  const dl = k => fmt(k, { day: 'numeric', month: 'short' });
  return `${btn('exback', svg('back', 20) + 'Training', 'tx row m', 'style="justify-content:flex-start;gap:4px;margin:-8px 0 4px -4px"')}<h1>${esc(exName)}</h1><div class="m" style="margin-bottom:18px">${pts.length < 2 ? 'Ab der zweiten Einheit siehst du deinen Verlauf' : d > 0 ? `${kgs(d)} ${U} mehr als am ${dl(pts[0].date)}` : `${pl(h.length, 'Einheit', 'Einheiten')} bisher`}</div>
  <div class="seg">${[['kg', 'Gewicht'], ['reps', 'Wdh.'], ['vol', 'Volumen']].map(x => btn('metric:' + x[0], x[1], mt === x[0] ? 'on' : '', `aria-pressed="${mt === x[0]}"`)).join('')}</div>
  <div class="row" style="margin-top:22px;align-items:flex-end"><div class="n" style="font-size:48px;line-height:1;white-space:nowrap">${kgs(vs[i])} <span style="font-size:22px">${U}</span></div><div class="m s" style="text-align:right;flex-shrink:1">${short(pts[i].date)}<br>${T}</div></div>
  <svg id="chart" viewBox="0 0 342 200" style="width:100%;height:auto;margin-top:14px;overflow:visible;touch-action:pan-y" role="img" aria-label="Verlauf ${esc(exName)}, von ${kgs(vs[0])} auf ${kgs(vs.at(-1))} ${U}">${g.map(v => `<path d="M36 ${Y(v)}H342" stroke-opacity=".14" stroke-width="1"/><text x="28" y="${Y(v) + 4}" fill="#cbb29b" text-anchor="end">${kgs(v)}</text>`).join('')}
  <path d="M${X(i)} 14V170" stroke-opacity=".35" stroke-width="1"/>${pts.length > 1 ? `<path d="M${vs.map((v, j) => X(j) + ' ' + Y(v)).join('L')}" stroke="#D8C5AB" stroke-width="2.5"/>` : ''}
  ${vs.map((v, j) => (j === i || pts.length <= 20 ? `<circle cx="${X(j)}" cy="${Y(v)}" r="${j === i ? 7 : 4}" fill="${j === i ? '#A32A48' : '#D8C5AB'}" stroke="${j === i ? '#F0DFCD' : '#3B251B'}" stroke-width="2"/>` : '')).join('')}
  <text x="${X(0)}" y="195" fill="#cbb29b" text-anchor="${pts.length < 2 ? 'middle' : 'start'}">${dl(pts[0].date)}</text>${pts.length > 1 ? `<text x="330" y="195" fill="#cbb29b" text-anchor="end">${dl(pts.at(-1).date)}</text>` : ''}</svg>
  <h2 style="margin:20px 0 4px">Letzte Einheiten</h2>${[...h].reverse().slice(0, 20).map(x => btn('wk:' + x.id, `<span>${short(x.date)}</span><span class="m">${setsTxt(x.sets)}</span>`, 'li')).join('')}`;
}

// ---------- Habits ----------
function vHabits() {
  const hs = st.habits.filter(h => !h.archived), t = today(), h = hs.find(x => x.id === habitId) || hs[0];
  const head = `<div class="row"><h1>Habits</h1>${btn('newHabit', svg('plus'), '', 'aria-label="Neuer Habit" style="width:46px;height:46px;border-radius:50%;background:var(--bord);color:#F0DFCD;display:grid;place-items:center"')}</div>`;
  if (!h) return `${head}<p class="m" style="margin:16px 0 20px;font-size:16px">Hier siehst du dein ganzes Jahr, Punkt für Punkt. Lege so viele Habits an, wie du willst.</p>${btn('newHabit', 'Ersten Habit anlegen')}`;
  let g = '', dn = 0, du = 0;
  for (let m = 0; m < 12; m++) { g += `<text x="0" y="${m * 17 + 12}" fill="#5b4033" style="font-size:11.5px">${MON[m]}</text>`;
    for (let d = 1; d <= new Date(year, m + 1, 0).getDate(); d++) { const k = L.key(new Date(year, m, d)), ok = L.done(h, k), miss = !ok && L.due(h, k) && k < t; if (ok) dn++; if (ok || miss) du++;
      g += `<circle cx="${34 + (d - 1) * 9.2}" cy="${m * 17 + 8}" r="${ok ? 3.8 : miss ? 2.7 : k === t ? 3 : 1.6}" fill="${ok ? h.color : miss || k === t ? 'none' : '#2a171255'}" stroke="${miss || (k === t && !ok) ? h.color : 'none'}" stroke-width="1.1"/>`; } }
  return `${head}<div class="year"><div class="row"><h2>${esc(h.name)}</h2><span class="m s">${du ? `${dn} von ${tage(du).replace('Tage', 'Tagen')}` : ''}</span></div><svg viewBox="0 0 316 206" role="img" aria-label="${dn} erledigte Tage in ${year}">${g}</svg>
  <div class="row" style="margin-top:4px">${btn('year:-1', svg('back', 20), 'tx', 'aria-label="Vorheriges Jahr" style="width:44px"')}<span class="n" style="font-size:18px">${year}</span>${btn('year:1', svg('fwd', 20), 'tx', 'aria-label="Nächstes Jahr" style="width:44px;display:grid;justify-items:end;align-items:center"')}</div>
  <div class="row"><span class="m s">${h.reward ? `Nach 30 Tagen: ${esc(h.reward)}` : `Serie: ${tage(L.habitStreak(h, t))}`}</span>${btn('editHabit:' + h.id, 'Bearbeiten', 'tx')}</div></div>
  <div style="margin-top:14px">${hs.map(x => btn('pick:' + x.id, `<div><div class="w" style="font-size:16px">${esc(x.name)}</div><div class="m s">${x.type === 'check' ? '' : `${num(x.goal)} ${esc(unit(x))}, `}${daysTxt(x.days)}</div></div><div class="dots" aria-hidden="true">${[6, 5, 4, 3, 2, 1, 0].map(i => { const k = L.add(t, -i); return L.done(x, k) ? `<i style="background:${x.color};box-shadow:none"></i>` : `<i class="${L.due(x, k) ? '' : 'off'}"></i>`; }).join('')}</div>`, 'li', x === h ? 'aria-current="true"' : '')).join('')}</div>`;
}
const daysTxt = d => (d.length === 7 ? 'täglich' : d.join() === '0,1,2,3,4' ? 'Montag bis Freitag' : d.map(i => DAY[i]).join(', '));

// ---------- Schatulle ----------
function vSchatulle() {
  const b = L.best(st.siegel), p = L.points(st), l = L.level(p), a = L.levelStart(l), z = L.levelStart(l + 1);
  return `<div class="row"><h1>Schatulle</h1><span class="m">${L.reached(b).length} von 9 Siegeln</span></div>
  <div class="case">${L.SEALS.map(x => btn('seal:' + x.d, `${seal(x.e, x.d <= b ? x.c : 'leer', 92, x.d <= b ? '' : '1')}${x.n}<span>${x.d} Tage</span>`, '')).join('')}</div>
  <div class="row mt"><h2>Level ${l}</h2><span class="m s">noch ${pl(z - p, 'Punkt', 'Punkte')} bis Level ${l + 1}</span></div><div class="bar" style="margin:10px 0 8px"><b style="width:${(p - a) / (z - a) * 100}%"></b></div>
  <p class="m s">Tag standgehalten 10, Habit 5, Training 25, neuer Rekord 50. Jedes neue Siegel bringt fünfmal so viele Punkte wie Tage.</p>
  <h2 class="mt" style="margin-bottom:4px">Freischaltungen</h2>${L.UNLOCKS.map(u => { const ok = u.l <= l, w = u.id !== 'wappen', on = w && waxNow() === u.id;
    return btn((w ? 'wax:' : 'crest:') + u.id, `<span class="row" style="justify-content:flex-start">${w ? `<i style="width:22px;height:22px;border-radius:50%;background:rgb(${Seal.WAX[u.id]});box-shadow:0 0 0 1px var(--l2);opacity:${ok ? 1 : .4}"></i>` : `<span style="width:22px;opacity:${ok ? 1 : .4}">${svg('siegel', 22)}</span>`}<span>${u.n}</span></span><span class="m s">${on ? 'In Gebrauch' : ok ? (w ? 'Verwenden' : 'Auswählen') : 'Level ' + u.l}</span>`, 'li', ok ? '' : 'disabled'); }).join('')}
  <div class="mt">${btn('settings', '<span class="w">Einstellungen und Backup</span>' + svg('fwd', 20), 'li')}</div>`;
}

// ---------- Zeichnen ----------
const VIEWS = { heute: vHeute, siegel: vSiegel, training: vTraining, habits: vHabits, schatulle: vSchatulle };
function render(top) {
  document.body.className = ROOM[tab]; const bg = getComputedStyle(document.body).getPropertyValue('--bg').trim(); $('meta[name=theme-color]').content = bg;
  view.innerHTML = VIEWS[tab]();
  $('#tabs').innerHTML = Object.entries({ heute: 'Heute', siegel: 'Siegel', training: 'Training', habits: 'Habits', schatulle: 'Schatulle' }).map(([k, n]) => btn('tab:' + k, svg(k) + n, '', k === tab ? 'aria-current="page"' : '')).join('');
  if (top) scrollTo(0, 0); Seal.paint(view); rest();
}
function rest() { const el = $('#rest'), w = current(); if (!el || !w || editId || !w.rest) return; const s = Math.floor((Date.now() - w.rest) / 1000); el.textContent = s < 1200 ? `Pause ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : ''; }
setInterval(rest, 1000);

let tt; function toast(t, undo) { clearTimeout(tt); toastEl.innerHTML = `<span>${esc(t)}</span>${undo ? '<button class="tx">Rückgängig</button>' : ''}`; if (undo) toastEl.lastChild.onclick = () => { toastEl.classList.remove('on'); commit(undo); }; if (toastEl.showPopover) { toastEl.hidePopover(); toastEl.showPopover(); } /* über offene Fenster legen */ toastEl.classList.add('on'); tt = setTimeout(() => toastEl.classList.remove('on'), undo ? 7000 : 3500); }
function sheet(html, room = ROOM[tab], full) { clearInterval(tick); dlg.className = room + (full ? ' full' : ''); dlg.innerHTML = `<div class="sh">${html}</div>`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; Seal.paint(dlg); }
const close = () => dlg.close();
dlg.addEventListener('close', () => { if (dlg.open) return; /* direkt danach öffnete sich schon das nächste Fenster */ clearInterval(tick); draft = null; dlg.innerHTML = ''; if (st.ready) celebrate(); else welcome(); });
dlg.addEventListener('click', e => { if (e.target === dlg && st.ready) close(); });
function ask(title, text, yes, fn, no = 'Abbrechen') { sheet(`<h1>${title}</h1><p class="m" style="margin-top:10px;font-size:16px">${text}</p><div class="acts">${btn('yes', yes)}${btn('close', no, 'btn ln')}</div>`); A.yes = () => { close(); fn(); }; }

function celebrate() {
  const q = queue.shift(); if (!q) return;
  const box = r => `<div class="note" style="padding:18px 20px;margin:26px 0">${r.map((x, i) => `<div class="row" style="justify-content:space-between;margin-top:${i ? 12 : 0}px"><span class="w">${x[0]}</span><span class="m s">${x[1]}</span></div>`).join('')}</div>`;
  if (q.t === 'seal') { const r = st.siegel.rewards[q.x.d], art = { Sonne: 'Die', Krone: 'Die' }[q.x.n] || 'Der'; sheet(`<div class="big stamp" style="margin-top:20px">${seal(q.x.e, q.x.c, 296)}</div><h1 class="c" style="font-size:35px;margin-top:20px">${art} ${q.x.n} gehört dir</h1><p class="m c" style="margin-top:12px;font-size:16px">${q.x.d} Tage ungebrochen. Das Siegel liegt ab jetzt in deiner Schatulle.</p>${box([...(r ? [[esc(r), 'Von dir versprochen']] : []), [`${num(q.x.d * 5)} Punkte`, 'Für dieses Siegel']])}${btn('close', 'In die Schatulle legen')}`, 'r', 1); }
  if (q.t === 'level') sheet(`<div class="big stamp" style="margin-top:20px">${seal(String(q.l), waxNow(), 296)}</div><h1 class="c" style="font-size:38px;margin-top:20px">Level ${q.l}</h1><p class="m c" style="margin-top:12px;font-size:16px">${q.u.length ? 'Du hast etwas Neues freigeschaltet.' : 'Weiter so, die nächste Freischaltung kommt.'}</p>${q.u.length ? box(q.u.map(u => [u.n, 'In der Schatulle'])) : '<div style="height:26px"></div>'}${btn('close', 'Weiter')}`, 'v', 1);
  if (q.t === 'habit') sheet(`<div class="big stamp" style="margin-top:20px">${seal('lorbeer', 'gold', 296)}</div><h1 class="c" style="font-size:33px;margin-top:20px">30 Mal in Folge</h1><p class="m c" style="margin-top:12px;font-size:16px">${esc(q.h.name)} sitzt jetzt.</p>${q.h.reward ? box([[esc(q.h.reward), 'Von dir versprochen']]) : '<div style="height:26px"></div>'}${btn('close', 'Weiter')}`, 'r', 1);
}

// ---------- Fenster ----------
let draft, amount;
const COLORS = ['#5E1023', '#38224A', '#553829', '#8A5F3C', '#8C5A6E'], CNAME = ['Bordeaux', 'Dunkellila', 'Braun', 'Karamell', 'Altrosa'];
function habitForm() {
  const h = draft, ed = !!h.id;
  sheet(`<div class="row"><h1>${ed ? 'Habit bearbeiten' : 'Neuer Habit'}</h1>${btn('close', 'Abbrechen', 'tx m')}</div>
  <label class="lab" for="hn">Name</label><input class="inp" id="hn" data-d="name" value="${esc(h.name)}" placeholder="Zum Beispiel Lesen" maxlength="60" autocomplete="off">
  <span class="lab">Wie misst du es?</span><div class="seg">${[['check', 'Abhaken'], ['amount', 'Menge'], ['time', 'Dauer']].map(x => btn('ht:' + x[0], x[1], h.type === x[0] ? 'on' : '', `aria-pressed="${h.type === x[0]}"`)).join('')}</div>
  ${h.type === 'check' ? '' : `<label class="lab" for="hg">Ziel pro Tag${h.type === 'time' ? ' in Minuten' : ''}</label><div class="row"><input class="inp" id="hg" data-d="goal" inputmode="decimal" value="${kgs(h.goal).replace(/\./g, '')}" style="flex:1">${h.type === 'amount' ? `<input class="inp" data-d="unit" value="${esc(h.unit)}" placeholder="Einheit, z.B. Liter" maxlength="16" aria-label="Einheit" style="flex:1.4">` : ''}</div>`}
  <span class="lab">An welchen Tagen?</span><div class="days">${DAY.map((d, i) => btn('hd:' + i, d, h.days.includes(i) ? 'on' : '', `aria-pressed="${h.days.includes(i)}"`)).join('')}</div>
  <span class="lab">Farbe</span><div class="cols">${COLORS.map((c, i) => btn('hc:' + i, '', h.color === c ? 'on' : '', `style="background:${c}" aria-label="${CNAME[i]}" aria-pressed="${h.color === c}"`)).join('')}</div>
  <label class="lab" for="hr">Deine Belohnung nach 30 Tagen</label><input class="inp" id="hr" data-d="reward" value="${esc(h.reward)}" placeholder="Zum Beispiel ein Wochenende weg" maxlength="80" autocomplete="off">
  <div class="acts">${btn('saveHabit', ed ? 'Änderungen speichern' : 'Habit anlegen')}${ed ? btn('delHabit:' + h.id, 'Habit entfernen', 'tx m c') : ''}</div>`, 'a');
}
function amountSheet(h) { amount = h; const step = h.type === 'time' ? 5 : h.goal <= 5 ? .5 : h.goal <= 20 ? 1 : Math.round(h.goal / 10);
  sheet(`<h1>${esc(h.name)}</h1><p class="m">${short(sel)}, Ziel ${num(h.goal)} ${esc(unit(h))}</p><div class="step mt">${btn('am:' + -step, svg('minus'), '', 'aria-label="Weniger"')}<input id="am" inputmode="decimal" value="${kgs(h.log[sel] || 0).replace(/\./g, '')}" aria-label="${esc(unit(h))}">${btn('am:' + step, svg('plus'), '', 'aria-label="Mehr"')}</div><div class="c m">${esc(unit(h))}</div><div class="acts">${btn('amSave', 'Eintragen')}${btn('amFull', 'Ziel erreicht', 'btn ln')}</div>`); }
function sealSheet(x) { const s = st.siegel, b = L.best(s), ok = x.d <= b;
  sheet(`<div style="display:grid;place-items:center">${seal(x.e, ok ? x.c : 'leer', 180, ok ? '' : '1').replace('<canvas', '<canvas style="width:180px;height:180px"')}</div><h1 class="c" style="margin-top:10px">${x.n}</h1><p class="m c">${ok ? `Verdient mit ${x.d} Tagen` : `Ab ${x.d} Tagen am Stück, deine längste Serie: ${b}`}</p>
  <label class="lab" for="rw">Deine Belohnung</label><input class="inp" id="rw" value="${esc(s.rewards[x.d])}" placeholder="Was gönnst du dir dafür?" maxlength="80" autocomplete="off">
  <div class="acts">${btn('rwSave:' + x.d, 'Belohnung speichern')}${ok && s.rewards[x.d] ? btn('redeem:' + x.d, s.redeemed[x.d] ? 'Eingelöst, wieder öffnen' : 'Als eingelöst markieren', 'btn ln') : ''}</div>`, 'r'); }
function exSheet() { const w = current(), all = [...new Set([...exNames(), ...LIB])].filter(n => !w.ex.some(e => e.name === n));
  const list = q => { const f = all.filter(n => n.toLowerCase().includes(q.toLowerCase())); return (q && ![...all, ...w.ex.map(e => e.name)].some(n => n.toLowerCase() === q.toLowerCase()) ? btn('pickex:' + esc(q), `<span class="w">„${esc(q)}“ neu anlegen</span>`, 'li') : '') + f.map(n => btn('pickex:' + esc(n), `<span>${esc(n)}</span>`, 'li')).join(''); };
  sheet(`<div class="row"><h1>Übung wählen</h1>${btn('close', 'Abbrechen', 'tx m')}</div><input class="inp" id="exq" placeholder="Suchen oder neu eingeben" maxlength="50" autocomplete="off" aria-label="Übung suchen" style="margin:16px 0 8px"><div id="exl" style="min-height:50dvh">${list('')}</div>`, 'b'); $('#exq').oninput = e => { $('#exl').innerHTML = list(e.target.value.trim()); }; }
function helpSheet() { let end = Date.now() + 18e4;
  sheet(`<h1 class="c">Atme mit dem Siegel</h1><p class="m c" style="margin-top:10px;font-size:16px">Der Drang wird schwächer, wenn du ihm Zeit gibst. Bleib kurz hier.</p><div class="br" id="br">${[270, 235, 205].map(r => `<i style="width:${r}px;height:${r}px"></i>`).join('')}${seal(mainSeal(), waxNow(), 190)}</div><div class="c"><div class="n" style="font-size:30px" id="bt">Einatmen</div><div class="m" id="bl"></div></div>
  ${st.reason ? `<div class="note" style="margin:22px 0"><div class="m s">Dein Grund</div><div style="font-size:16.5px;margin-top:3px;overflow-wrap:anywhere">${esc(st.reason)}</div></div>` : '<div style="height:22px"></div>'}${btn('close', 'Es geht wieder')}`, 'v', 1);
  const t0 = Date.now(), f = () => { const l = Math.max(0, Math.ceil((end - Date.now()) / 1000)), inn = (Date.now() - t0) % 1e4 < 4000; if (!$('#bt')) return; $('#bt').textContent = l ? (inn ? 'Einatmen' : 'Ausatmen') : 'Geschafft'; $('#bl').textContent = l ? `noch ${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')} Minuten` : 'Drei Minuten ausgehalten'; $('#br').className = 'br ' + (inn && l ? 'in' : 'out'); }; requestAnimationFrame(f); tick = setInterval(f, 250); }
function settings() { sheet(`<h1>Einstellungen</h1><label class="lab" for="se1">Buchstabe im Siegel</label><input class="inp" id="se1" value="${esc(st.letter)}" maxlength="2" autocomplete="off" autocapitalize="characters"><label class="lab" for="se2">Dein Grund</label><textarea class="inp" id="se2" rows="3" maxlength="240">${esc(st.reason)}</textarea><div class="acts">${btn('setSave', 'Speichern')}</div>
  <h2 class="mt">Backup</h2><p class="m" style="margin:6px 0 14px">Deine Daten liegen nur auf diesem Gerät. ${st.backup ? `Letztes Backup: ${short(st.backup)}.` : 'Du hast noch kein Backup.'}</p>${btn('export', 'Backup sichern', 'btn ln')}<label class="btn ln" style="margin-top:12px;cursor:pointer">Backup einlesen<input type="file" id="imp" accept=".json,application/json" style="position:absolute;opacity:0;width:1px;height:1px"></label><div style="height:14px"></div>${btn('wipe', 'Alle Daten löschen', 'tx m c', 'style="width:100%"')}`, 'r');
  $('#imp').onchange = async e => { const f = e.target.files[0]; if (!f) return; let d; try { d = JSON.parse(await f.text()); } catch {} if (!valid(d)) return toast('Diese Datei ist kein Signet-Backup.'); ask('Backup einlesen?', 'Alles, was jetzt in der App steht, wird ersetzt.', 'Ersetzen', () => { st = { ...fresh(), ...d, ready: true }; editId = exName = null; commit(() => {}); toast('Backup eingelesen'); }); }; }
function welcome() { sheet(`<div style="display:grid;place-items:center">${seal('S', 'bordeaux', 210).replace('<canvas', '<canvas id="wse" style="width:210px;height:210px"')}</div><h1 class="c" style="margin-top:12px">Dein Siegel</h1><p class="m c" style="margin-top:8px;font-size:16px">Es bleibt ungebrochen, solange du standhältst.</p>
  <label class="lab" for="w1">Dein Buchstabe</label><input class="inp" id="w1" maxlength="2" placeholder="Zum Beispiel dein Initial" autocomplete="off" autocapitalize="characters"><label class="lab" for="w2">Warum machst du das?</label><textarea class="inp" id="w2" rows="2" maxlength="240" placeholder="Steht da, wenn es schwer wird"></textarea><label class="lab" for="w3">Wie viele Tage hältst du schon durch?</label><input class="inp" id="w3" inputmode="numeric" placeholder="0"><div style="height:26px"></div>${btn('begin', 'Siegel setzen')}`, 'v', 1);
  $('#w1').oninput = e => { const c = $('#wse'); c.dataset.e = e.target.value.trim().toUpperCase() || 'S'; delete c.dataset.ok; Seal.paint(dlg); }; }

// ---------- Aktionen ----------
const S = () => st.siegel, hab = id => st.habits.find(h => h.id === id);
const snap = () => { const c = JSON.stringify(st); return () => { st = JSON.parse(c); }; };
const newSets = (w, name) => { const la = L.history(before(w), name).at(-1); return la ? la.sets.map(s => ({ kg: s.kg, reps: s.reps, done: false })) : [1, 2, 3].map(() => ({ kg: 0, reps: 0, done: false })); };
function breakOn(k) { const u = snap(), e = mainSeal(); close(); tab = 'siegel'; if (k === today()) anim = 'now'; commit(() => { delete S().kept[k]; if (!S().breaks.includes(k)) S().breaks.push(k); }); scrollTo(0, 0); toast('Neu anfangen zählt. Deine Schatulle bleibt voll.', u); }
const A = {
  close, tab: t => { tab = t; exName = null; if (t === 'heute') sel = today(); render(1); }, day: k => { sel = k; render(); },
  hit: id => { const h = hab(id); if (h.type !== 'check') return amountSheet(h); commit(() => { h.log[sel] ? delete h.log[sel] : h.log[sel] = 1; }); },
  am: d => { const i = $('#am'); i.value = kgs(Math.max(0, val(i.value) + +d)).replace(/\./g, ''); },
  amSave: () => { const v = val($('#am').value), h = amount; close(); commit(() => { v ? h.log[sel] = v : delete h.log[sel]; }); },
  amFull: () => { const h = amount; close(); commit(() => { h.log[sel] = Math.max(h.goal, h.log[sel] || 0); }); },
  keep: () => { anim = 'stamp'; commit(() => { S().kept[today()] = 1; }); }, unkeep: () => { const u = snap(); commit(() => { delete S().kept[today()]; }); toast('Heutiger Eintrag entfernt', u); },
  keepOpen: () => { const o = L.openDays(S(), today()); commit(() => o.forEach(k => { S().kept[k] = 1; })); },
  breakAsk: () => { const t = today(), o = L.openDays(S(), t).slice(-5).reverse(), y = L.add(t, -1), ds = [...new Set([t, y, ...o])]; sheet(`<h1>Siegel gebrochen</h1><p class="m" style="margin-top:10px;font-size:16px">Das passiert. Deine Serie beginnt neu, deine Schatulle und deine Punkte bleiben. An welchem Tag war es?</p><div class="acts">${ds.map(k => btn('breakOn:' + k, k === t ? 'Heute' : k === y ? 'Gestern' : short(k), 'btn ln')).join('')}${btn('close', 'Doch nicht')}</div>`, 'v'); },
  breakOn, unbreak: () => commit(() => { S().breaks = S().breaks.filter(k => k !== today()); }), help: helpSheet,
  seal: d => sealSheet(L.SEALS.find(x => x.d === +d)), rwSave: d => { const v = $('#rw').value.trim(); close(); commit(() => { v ? S().rewards[d] = v : delete S().rewards[d]; }); toast(v ? 'Belohnung gespeichert' : 'Belohnung entfernt'); },
  redeem: d => { close(); commit(() => { S().redeemed[d] ? delete S().redeemed[d] : S().redeemed[d] = today(); }); toast(S().redeemed[d] ? 'Geniess es, du hast es dir verdient' : 'Belohnung wieder offen'); },
  plan: id => { const p = st.plans.find(x => x.id === id), w = { id: uid(), date: today(), start: Date.now(), end: null, name: p ? p.name : 'Freies Training', plan: p ? p.id : null, ex: [] }; w.ex = (p ? p.ex : []).map(n => ({ name: n, sets: newSets(w, n) })); openEx = 0; commit(() => { st.workouts.push(w); st.activeId = w.id; }); scrollTo(0, 0); if (!p) exSheet(); },
  planDel: id => { const u = snap(); commit(() => { st.plans = st.plans.filter(p => p.id !== id); }); toast('Plan gelöscht', u); },
  open: i => { openEx = +i; render(); }, addex: exSheet,
  pickex: n => { const w = current(); close(); commit(() => { openEx = w.ex.push({ name: n, sets: newSets(w, n) }) - 1; }); },
  addset: i => { const s = current().ex[i].sets, z = s.at(-1); commit(() => s.push({ kg: z ? z.kg : 0, reps: z ? z.reps : 0, done: false })); }, delset: i => commit(() => current().ex[i].sets.pop()),
  delex: i => { const u = snap(); commit(() => { current().ex.splice(i, 1); openEx = Math.max(0, i - 1); }); toast('Übung entfernt', u); },
  setok: (i, j) => { const w = current(), s = w.ex[i].sets[j]; if (!s.done && !s.reps) { toast('Trag zuerst deine Wiederholungen ein'); $(`[data-c="reps:${i}:${j}"]`).focus(); return; }
    commit(() => { s.done = !s.done; if (s.done) { w.rest = Date.now(); const n = w.ex[i].sets[+j + 1]; if (n && !n.done && !n.reps) { n.kg = s.kg; n.reps = s.reps; } } }); },
  finish: () => { const w = current(), ok = w.ex.some(e => L.okSets(e).length); if (!ok) return editId ? toast('Hake mindestens einen Satz ab') : A.discard();
    const names = w.ex.filter(e => L.okSets(e).length).map(e => e.name), free = !editId && !w.plan;
    const fin = () => { const isNew = !w.end; commit(() => { w.ex = w.ex.map(e => ({ name: e.name, sets: L.okSets(e) })).filter(e => e.sets.length); w.end = w.end || Date.now(); delete w.rest; if (isNew) st.activeId = null; editId = null; }); scrollTo(0, 0); toast(isNew ? 'Training gespeichert, 25 Punkte' : 'Änderungen gespeichert'); };
    const left = w.ex.some(e => e.sets.some(s => !s.done));
    if (free) { sheet(`<h1>Als Plan speichern?</h1><p class="m" style="margin-top:10px;font-size:16px">Beim nächsten Mal startest du mit denselben Übungen.${left ? ' Nicht abgehakte Sätze werden weggelassen.' : ''}</p><label class="lab" for="pn">Name des Plans</label><input class="inp" id="pn" value="${w.name === 'Freies Training' ? '' : esc(w.name)}" placeholder="Zum Beispiel Push" maxlength="40"><div class="acts">${btn('planSave', 'Plan speichern')}${btn('yes', 'Nur Training speichern', 'btn ln')}</div>`); A.yes = () => { close(); fin(); }; A.planSave = () => { const n = $('#pn').value.trim(); if (!n) return $('#pn').focus(); st.plans.push({ id: uid(), name: n, ex: names }); w.name = n; close(); fin(); }; }
    else if (left && !editId) ask('Training beenden?', 'Nicht abgehakte Sätze werden weggelassen.', 'Beenden', fin, 'Weiter trainieren'); else fin(); },
  discard: () => ask('Training verwerfen?', 'Diese Einheit wird nicht gespeichert.', 'Verwerfen', () => { const u = snap(); commit(() => { st.workouts = st.workouts.filter(w => w.id !== st.activeId); st.activeId = null; }); toast('Training verworfen', u); }, 'Weiter trainieren'),
  wk: id => { const w = st.workouts.find(x => x.id === id), r = L.records(finished()).filter(x => x.id === id); sheet(`<h1>${esc(w.name)}</h1><p class="m">${short(w.date)}</p><div style="margin-top:12px">${w.ex.map(e => `<div class="li"><span class="w">${esc(e.name)}${r.some(x => x.name === e.name) ? '<br><span class="m s" style="font-weight:400">Neuer Rekord</span>' : ''}</span><span class="m">${e.sets.map(setTxt).join('<br>')}</span></div>`).join('')}</div><div class="acts">${btn('wkEdit:' + id, 'Bearbeiten', 'btn ln', st.activeId ? 'disabled' : '')}${btn('wkDel:' + id, 'Einheit löschen', 'tx m c')}</div>`, 'b'); },
  wkEdit: id => { close(); editId = id; openEx = 0; exName = null; render(1); }, wkDel: id => { close(); const u = snap(); commit(() => { st.workouts = st.workouts.filter(w => w.id !== id); }); toast('Einheit gelöscht', u); },
  ex: n => { exName = n; metric = point = null; render(1); }, exback: () => { exName = null; render(1); }, metric: m => { metric = m; render(); },
  pick: id => { habitId = id; render(1); }, year: d => { year += +d; render(); },
  newHabit: () => { draft = { name: '', type: 'check', goal: 1, unit: '', days: [0, 1, 2, 3, 4, 5, 6], color: COLORS[st.habits.length % 5], reward: '' }; habitForm(); }, editHabit: id => { draft = { ...hab(id), days: [...hab(id).days] }; habitForm(); },
  ht: t => { if (t !== draft.type) draft.goal = t === 'time' ? 15 : t === 'amount' ? 2 : 1; draft.type = t; habitForm(); }, hd: i => { i = +i; draft.days = draft.days.includes(i) ? draft.days.filter(x => x !== i) : [...draft.days, i].sort(); habitForm(); }, hc: i => { draft.color = COLORS[i]; habitForm(); },
  saveHabit: () => { const h = draft; h.name = h.name.trim(); if (!h.name) { toast('Gib deinem Habit einen Namen'); return $('#hn').focus(); } if (!h.days.length) return toast('Wähle mindestens einen Tag'); h.goal = val(h.goal) || 1; close(); commit(() => { if (h.id) Object.assign(hab(h.id), h); else { st.habits.push({ ...h, id: uid(), created: today(), log: {} }); habitId = st.habits.at(-1).id; } }); },
  delHabit: id => { close(); const u = snap(); commit(() => { hab(id).archived = true; }); toast('Habit entfernt, Punkte bleiben', u); },
  wax: id => commit(() => { st.wax = id; }),
  crest: () => sheet(`<h1>Eigenes Wappen</h1><p class="m" style="margin-top:8px">Es ersetzt dein Hauptsiegel. Deine Tage zählen normal weiter.</p><div class="case">${['', st.letter || 'S', 'flamme', 'diamant', 'schwert', ...L.reached(L.best(S())).map(x => x.e)].map(e => btn('crestSet:' + esc(e), `${seal(e || L.reached(L.streak(S())).pop()?.e || st.letter || 'S', waxNow(), 92)}${e ? (L.SEALS.find(x => x.e === e)?.n || (e.length < 3 ? esc(e) : e[0].toUpperCase() + e.slice(1))) : 'Nach Serie'}`, '')).join('')}</div>`, 'r'), crestSet: e => { close(); commit(() => { st.crest = e; }); },
  settings, setSave: () => { const l = $('#se1').value.trim().toUpperCase(), r = $('#se2').value.trim(); close(); commit(() => { st.letter = l || 'S'; st.reason = r; }); toast('Gespeichert'); },
  export: async () => { const n = `signet-backup-${today()}.json`, f = new File([JSON.stringify(st)], n, { type: 'application/json' }); try { if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) await navigator.share({ files: [f] }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } } catch (e) { if (e.name !== 'AbortError') toast('Backup hat nicht geklappt. Versuch es noch einmal.'); return; } if (dlg.open) close(); commit(() => { st.backup = today(); }); toast('Backup erstellt'); },
  wipe: () => ask('Alles löschen?', 'Alle Tage, Trainings, Habits und Siegel werden gelöscht. Ohne Backup lässt sich das nicht zurückholen.', 'Alles löschen', () => { st = fresh(); queue = []; save(); tab = 'heute'; render(1); welcome(); }),
  begin: () => { const l = $('#w1').value.trim().toUpperCase(), r = $('#w2').value.trim(), n = Math.min(3650, Math.floor(val($('#w3').value))); st.letter = l || 'S'; st.reason = r; for (let i = 1; i <= n; i++) S().kept[L.add(today(), -i)] = 1; S().seen = Math.max(0, ...L.reached(n).map(x => x.d)); st.maxLevel = lvl(); st.ready = true; tab = 'siegel'; anim = 'stamp'; commit(() => {}); close(); scrollTo(0, 0); navigator.storage?.persist?.(); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [a, ...r] = b.dataset.a.split(':'); if (A[a]) A[a](...(['ex', 'pickex', 'crestSet'].includes(a) ? [r.join(':')] : r)); });
document.addEventListener('input', e => { const k = e.target.dataset.d; if (k && draft) draft[k] = e.target.value; });
document.addEventListener('focusin', e => { if (/^(kg|reps):/.test(e.target.dataset.c || '')) e.target.select(); });
document.addEventListener('change', e => { const c = e.target.dataset.c; if (!c) return; const w = current(), [a, i, j] = c.split(':'), v = e.target.value;
  if (a === 'wname') w.name = v.trim() || 'Training'; else if (a === 'wdate') { if (v && v <= today()) w.date = v; } else w.ex[i].sets[j][a] = a === 'reps' ? Math.round(val(v)) : val(v); save(); });
const pickPoint = e => { const c = e.target.closest?.('#chart'); if (!c || (e.type === 'pointermove' && !e.buttons)) return; const r = c.getBoundingClientRect(), n = Math.min(40, L.history(finished(), exName).length), x = (e.clientX - r.left) / r.width * 342, p = Math.max(0, Math.min(n - 1, Math.round((x - 44) / 286 * (n - 1)))) || 0; if (p !== point) { point = p; render(); } };
document.addEventListener('pointerdown', pickPoint); document.addEventListener('pointermove', pickPoint);
let last = today(); document.addEventListener('visibilitychange', () => { if (!document.hidden && today() !== last) { last = today(); sel = last; if (!dlg.open) render(); } });

render(); document.fonts.load('40px Marcellus', 'N').catch(() => {}).then(() => { if (!st.ready) welcome(); else celebrate(); });
if (bad) toast('Deine Daten waren nicht lesbar. Lies in der Schatulle ein Backup ein.');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
})();
