// The practice exam's logic, pure (no DOM): runs in the page (index.html) and in node (bim/tests/exam.test.mjs).
//   rng(seed)                    -> a function giving numbers in [0, 1), the same sequence for the same seed
//   SIZES                        -> the exam lengths offered: "full" one question per objective, "long" two per
//                                   objective, "short" about half the objectives, each domain in proportion to how
//                                   many objectives it has (largest remainder)
//   drawExam(bank, {size, seed}) -> question ids, in a shuffled order; every objective at most once per round (twice in
//                                   a long one); questions marked with a topic are not drawn
//   optionOrder(seed, id, n)     -> the order the options of question id are shown in for a round (a permutation of
//                                   0 … n-1, the same for the same seed): options are shuffled, so the stored position
//                                   of the right answer is no cue (facts review P4); answers are kept as stored indexes
//   minutesFor(n)                -> the time offered by default: one minute per question (our own rule; the page does
//                                   not claim to know the real exam's time or length)
//   score(bank, ids, answers)    -> {correct, total, domains: {name: {correct, total}}, objectives: {...}, wrong: [ids]}
// Proportion: every objective weighs the same (the objectives record gives no weights), so a domain's share of a
// short exam is its share of the objectives.
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shuffle = (list, r) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const SIZES = { short: 0.5, full: 1, long: 2 };

// how many questions each domain gets when n objectives are drawn: its share of the objectives, largest remainder
export function domainShares(bank, n) {
  const by = new Map();
  for (const o of bank.objectives) by.set(o.domain, (by.get(o.domain) || 0) + 1);
  const all = bank.objectives.length, rows = [...by].map(([d, k]) => ({ d, k, exact: (n * k) / all }));
  rows.forEach(x => { x.n = Math.floor(x.exact); });
  let left = n - rows.reduce((s, x) => s + x.n, 0);
  for (const x of [...rows].sort((a, b) => (b.exact - b.n) - (a.exact - a.n) || b.k - a.k)) { if (left <= 0) break; x.n++; left--; }
  return Object.fromEntries(rows.map(x => [x.d, x.n]));
}

export function drawExam(bank, { size = "full", seed = 1 } = {}) {
  const r = rng(seed), byObj = new Map();
  // (a question marked with a topic is about the plan's P2b row, not its objective: it is not drawn for the objective)
  for (const q of bank.questions) if (!q.topic) (byObj.get(q.objective) || byObj.set(q.objective, []).get(q.objective)).push(q.id);
  const pickFrom = (objs, rounds) => {
    const out = [], left = new Map(objs.map(o => [o, shuffle(byObj.get(o) || [], r)]));
    for (let k = 0; k < rounds; k++) for (const o of objs) { const q = left.get(o).shift(); if (q) out.push(q); }
    return out;
  };
  const ids = bank.objectives.map(o => o.id);
  if (size === "short") {
    const shares = domainShares(bank, Math.round(ids.length * SIZES.short)), objs = [];
    for (const [d, n] of Object.entries(shares)) objs.push(...shuffle(bank.objectives.filter(o => o.domain === d).map(o => o.id), r).slice(0, n));
    return shuffle(pickFrom(objs, 1), r);
  }
  return shuffle(pickFrom(ids, size === "long" ? 2 : 1), r);
}

export const minutesFor = (n) => n;

// a seed for one question of a round: the round's seed and the question's id
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
export function optionOrder(seed, id, n) { return shuffle([...Array(n).keys()], rng((seed ^ hash(id)) >>> 0)); }

export function score(bank, ids, answers) {
  const q = new Map(bank.questions.map(x => [x.id, x])), dom = new Map(bank.objectives.map(o => [o.id, o.domain]));
  const res = { correct: 0, total: ids.length, domains: {}, objectives: {}, wrong: [] };
  for (const id of ids) {
    const x = q.get(id), ok = answers[id] === x.answer, d = dom.get(x.objective);
    if (ok) res.correct++; else res.wrong.push(id);
    for (const [map, k] of [[res.domains, d], [res.objectives, x.objective]]) { map[k] ??= { correct: 0, total: 0 }; map[k].total++; if (ok) map[k].correct++; }
  }
  return res;
}
