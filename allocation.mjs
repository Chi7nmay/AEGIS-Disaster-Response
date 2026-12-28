import { options } from "./core.mjs";
// Maximization QUBO. Each bit selects one unit-to-report assignment.
export function allocate(incidents, units, stage, experiment = true) {
  const tasks = incidents
    .filter(
      (t) =>
        t.status === "waiting" && !t.ack && options(t, units, stage).length,
    )
    .sort((a, b) => a.priority - b.priority || b.age - a.age)
    .slice(0, 3);
  const edges = tasks.flatMap((t) =>
    options(t, units, stage).map(({ u, r }) => ({
      t,
      u,
      r,
      reward: [140, 90, 55][t.priority] - Math.min(45, r.length / 100),
    })),
  );
  const n = edges.length,
    N = 1 << n;
  if (!n) return null;
  function compatible(a, b) {
    return a.t.id !== b.t.id && a.u.id !== b.u.id;
  }
  const greedy = [];
  for (const e of edges)
    if (greedy.every((x) => compatible(e, x))) greedy.push(e);
  const states = Array.from({ length: N }, (_, m) => {
    const set = edges.filter((_, i) => m & (1 << i));
    let conflicts = 0;
    for (let a = 0; a < set.length; a++)
      for (let b = 0; b < a; b++) if (!compatible(set[a], set[b])) conflicts++;
    const score = set.reduce((v, e) => v + e.reward, 0) - 300 * conflicts;
    return { set, score, valid: !conflicts };
  });
  const exact = states.reduce((a, b) => (a.score > b.score ? a : b));
  if (!experiment) return { exact, greedy, n, N, tasks };
  // p=1 QAOA. Cost phase then a tensor product of X rotations, simulated with complex amplitudes.
  let best = -Infinity,
    result;
  const re = new Float64Array(N),
    im = new Float64Array(N);
  for (let j = 1; j <= 16; j++)
    for (let k = 1; k <= 12; k++) {
      const gamma = (j * Math.PI) / 8,
        beta = (k * Math.PI) / 24,
        c = Math.cos(beta),
        s = Math.sin(beta);
      for (let i = 0; i < N; i++) {
        const phase = (gamma * states[i].score) / 300;
        re[i] = Math.cos(phase) / Math.sqrt(N);
        im[i] = Math.sin(phase) / Math.sqrt(N);
      }
      for (let b = 1; b < N; b *= 2)
        for (let i = 0; i < N; i++)
          if (!(i & b)) {
            const v = i + b,
              a = re[i],
              d = im[i],
              e = re[v],
              f = im[v];
            re[i] = c * a + s * f;
            im[i] = c * d - s * e;
            re[v] = c * e + s * d;
            im[v] = c * f - s * a;
          }
      let expectation = 0,
        total = 0,
        optimal = 0,
        valid = 0,
        mode = 0,
        peak = -1;
      for (let i = 0; i < N; i++) {
        const p = re[i] ** 2 + im[i] ** 2;
        total += p;
        expectation += p * states[i].score;
        if (states[i].valid) {
          valid += p;
          if (p > peak) {
            peak = p;
            mode = i;
          }
          if (Math.abs(states[i].score - exact.score) < 1e-7) optimal += p;
        }
      }
      if (expectation > best) {
        best = expectation;
        result = { optimal, valid, total, mode: states[mode], gamma, beta };
      }
    }
  return { exact, greedy, result, n, N, tasks };
}
