import { STOPS, CHECKPOINTS } from '../content/stops.js';
import { HOTSPOTS } from '../content/hotspots.js';
import { CHALLENGES, EXAM } from '../content/questions.js';
import { FIELD_TASKS } from '../content/fieldtasks.js';
import { TRACKER_QS } from '../content/tracker.js';
import { expeditionOf } from '../content/expeditions.js';

const done = (d, qid) => !!(d.answers[qid] && d.answers[qid].done);
const correct = (d, qid) => !!(d.answers[qid] && d.answers[qid].correct);
export const stopIdx = (id) => STOPS.findIndex(s => s.id === id);

export function challengeDone(d, cpId) { return (CHALLENGES[cpId] || []).every(q => done(d, q.id)); }
export function hotspotsFor(cpId, d) {
  const cp = CHECKPOINTS.find(c => c.id === cpId), ex = expeditionOf(d);
  return HOTSPOTS.filter(h => cp.stops.includes(h.stop) && (!ex.hotspots || ex.hotspots.includes(h.id)));
}
export function checkpointStatus(d, cpId) {
  const cp = CHECKPOINTS.find(c => c.id === cpId), ex = expeditionOf(d);
  const stops = cp.stops.filter(s => !ex.stops || ex.stops.includes(s));
  const visited = stops.every(s => d.visited[stopIdx(s)]);
  const hs = hotspotsFor(cpId, d);
  const found = hs.filter(h => d.hotspots[h.id]).length;
  const ch = !ex.challenges || challengeDone(d, cpId);
  return { visited, found, total: hs.length, challenge: ch, complete: visited && found === hs.length && ch };
}
export function fieldTaskComplete(d, t) { return !!(d.fieldTasks && d.fieldTasks[t.id] && d.fieldTasks[t.id].scene && done(d, t.q.id)); }
export function invDone(d, id) { return !!(d.investigations[id] && d.investigations[id].done); }
export function examSectionDone(d, sec) { return sec.questions.every(q => done(d, q.id)); }

/** what the chosen expedition (Express / Core / Full) includes */
export function expeditionScope(d) {
  const ex = expeditionOf(d);
  return {
    ex,
    stops: STOPS.map((s, i) => ({ s, i })).filter(({ s }) => !ex.stops || ex.stops.includes(s.id)),
    hotspots: HOTSPOTS.filter(x => !ex.hotspots || ex.hotspots.includes(x.id)),
    fieldTasks: FIELD_TASKS.filter(t => ex.fieldTasks.includes(t.id)),
    checkpoints: ex.challenges ? CHECKPOINTS : [],
    investigations: ex.investigations,
    exam: ex.exam === 'all' ? EXAM : EXAM.filter(s => ex.exam.includes(s.title))
  };
}

export function computeProgress(d) {
  const sc = expeditionScope(d);
  const frac = (arr, ok) => (arr.length ? arr.filter(ok).length / arr.length : null);
  const parts = [
    [0.12, frac(sc.stops, ({ i }) => d.visited[i])],
    [0.25, frac(sc.hotspots, x => d.hotspots[x.id])],
    [0.12, frac(sc.fieldTasks, t => fieldTaskComplete(d, t))],
    [0.21, frac(sc.checkpoints, cp => challengeDone(d, cp.id))],
    [0.15, frac(sc.investigations, x => invDone(d, x))],
    [0.15, frac(sc.exam, s => examSectionDone(d, s))]
  ];
  const used = parts.filter(p => p[1] !== null);
  const wsum = used.reduce((a, p) => a + p[0], 0);
  const pct = Math.round(100 * used.reduce((a, p) => a + p[0] * p[1], 0) / wsum);
  return { pct, mode: sc.ex.id };
}

const has = (d, ids) => ids.every(id => d.hotspots[id]);
const ft = (d, id) => fieldTaskComplete(d, FIELD_TASKS.find(t => t.id === id));

// Badges reward demonstrated understanding (correct answers, completed investigations), not just clicking.
export const BADGES = [
  { id: 'explorer', name: 'Digestive Explorer', icon: '🧭', desc: 'Reach all 8 checkpoints and put the parts of the alimentary canal in the correct order.',
    check: d => CHECKPOINTS.every(cp => cp.stops.some(s => d.visited[stopIdx(s)])) && (correct(d, 'c8_q2') || correct(d, 'e_c1') || correct(d, 'ft_route_q')) },
  { id: 'enzyme', name: 'Enzyme Expert', icon: '🔑', desc: 'Find the enzyme at work, match enzymes to substrates and products, and complete the temperature investigation (A) or the enzyme animation challenge.',
    check: d => ft(d, 'ft_enzyme') && (invDone(d, 'A') || correct(d, 'enz_spec')) && (done(d, 'c5_q1') || done(d, 'e_d1')) },
  { id: 'tracker', name: 'Nutrient Tracker', icon: '📊', desc: 'Follow the meal to the large intestine and answer the nutrient-tracker questions in the journal correctly.',
    check: d => (d.visited[stopIdx('colon_a')] || d.visited[stopIdx('colon_b')]) && TRACKER_QS.every(q => correct(d, q.id)) },
  { id: 'villus', name: 'Villus Investigator', icon: '🔬', desc: 'Explore inside a villus, complete the Villus engineer field task and the villus challenge or exam question.',
    check: d => d.visited[stopIdx('villus')] && ft(d, 'ft_villi') && has(d, ['h_vil_epi', 'h_vil_cap']) },
  { id: 'practical', name: 'Practical Scientist', icon: '⚗', desc: 'Complete the virtual pH and amylase required practical (B) and the food tests lab (D).',
    check: d => invDone(d, 'B') && invDone(d, 'D') },
  { id: 'master', name: 'Digestive System Master', icon: '★', desc: 'Complete all 8 checkpoint challenges, every exam section (including both 6-mark questions) and all four investigations.',
    check: d => CHECKPOINTS.every(cp => challengeDone(d, cp.id)) && EXAM.every(s => examSectionDone(d, s)) && ['A', 'B', 'C', 'D'].every(x => invDone(d, x)) }
];

export function evaluateBadges(store) {
  const d = store.data, fresh = [];
  BADGES.forEach(b => { if (!d.badges[b.id] && b.check(d)) { d.badges[b.id] = Date.now(); fresh.push(b); } });
  if (fresh.length) store.save();
  return fresh;
}

export function certificateReady(d) {
  const sc = expeditionScope(d), missing = [];
  sc.stops.forEach(({ s, i }) => { if (!d.visited[i]) missing.push(`Visit: ${s.name}`); });
  sc.fieldTasks.forEach(t => { if (!fieldTaskComplete(d, t)) missing.push(`Field task: ${t.title}`); });
  sc.checkpoints.forEach(cp => { if (!challengeDone(d, cp.id)) missing.push(`Checkpoint ${cp.n} challenge`); });
  sc.investigations.forEach(x => { if (!invDone(d, x)) missing.push(`Complete Investigation ${x}`); });
  sc.exam.forEach(s => { if (!examSectionDone(d, s)) missing.push(`Exam practice: ${s.title}`); });
  return { ready: missing.length === 0, missing, mode: sc.ex };
}
