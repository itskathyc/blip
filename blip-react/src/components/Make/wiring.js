// 노드 그래프 도우미: 도달 · 위상 순서 · 순환 막기 · 자동 배치
export function reach(edges, start) {
  const seen = new Set([start]), q = [start];
  while (q.length) { const a = q.shift(); edges.forEach(([x, y]) => { if (x === a && !seen.has(y)) { seen.add(y); q.push(y); } }); }
  return seen;
}
export const wouldCycle = (edges, a, b) => a === b || reach(edges, b).has(a);
// 위상 순서 (도달 가능한 것만, 동점은 ids 순서)
export function topo(ids, edges, start) {
  const r = reach(edges, start), inDeg = {};
  ids.filter(i => r.has(i)).forEach(i => { inDeg[i] = 0; });
  edges.forEach(([a, b]) => { if (r.has(a) && r.has(b) && b in inDeg) inDeg[b]++; });
  const out = [], q = ids.filter(i => i in inDeg && inDeg[i] === 0);
  while (q.length) {
    q.sort((x, y) => ids.indexOf(x) - ids.indexOf(y));
    const a = q.shift(); out.push(a);
    edges.forEach(([x, y]) => { if (x === a && y in inDeg && --inDeg[y] === 0) q.push(y); });
  }
  return out;
}
// 열 = 가장 긴 경로 깊이, 행 = 그 열 안의 순서
export function layout(ids, edges) {
  const depth = {}; ids.forEach(i => { depth[i] = 0; });
  for (let k = 0; k < ids.length; k++) edges.forEach(([a, b]) => { if (a in depth && b in depth && depth[b] < depth[a] + 1) depth[b] = depth[a] + 1; });
  const cols = {}; ids.forEach(i => { (cols[depth[i]] ||= []).push(i); });
  const pos = {}; Object.entries(cols).forEach(([c, list]) => list.forEach((i, r) => { pos[i] = { c: +c, r, n: list.length }; }));
  return { pos, ncol: Math.max(0, ...Object.keys(cols).map(Number)) + 1, nrow: Math.max(1, ...Object.values(cols).map(l => l.length)) };
}
