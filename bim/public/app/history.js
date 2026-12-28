// Undo and redo over immutable projects (p1-spec.md §4): a stack of projects, at most CAP kept behind.
//   start(p) -> h; push(h, p) -> h; undo(h) -> h; redo(h) -> h; canUndo(h), canRedo(h); h.present is the project
export const CAP = 100;
export const start = (p) => ({ past: [], present: p, future: [] });
export function push(h, p) {
  if (p === h.present) return h;
  const past = [...h.past, h.present];
  return { past: past.length > CAP ? past.slice(past.length - CAP) : past, present: p, future: [] };
}
export const canUndo = (h) => h.past.length > 0;
export const canRedo = (h) => h.future.length > 0;
export const undo = (h) => (canUndo(h) ? { past: h.past.slice(0, -1), present: h.past.at(-1), future: [h.present, ...h.future] } : h);
export const redo = (h) => (canRedo(h) ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h);
