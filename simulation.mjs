import { sites, needs, request, plan, fresh, options } from "./engine.mjs";
const now = 1800000000000;
const solver = process.argv.includes("--solver");
if (!solver)
  console.log(
    "seed,scenario,greedy_score,joint_score,greedy_cases,joint_cases,greedy_critical,joint_critical,greedy_m,joint_m",
  );
for (let seed = 1; seed <= 100; seed++) {
  let x = seed;
  const pick = (a) => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return a[Math.floor((x / 4294967296) * a.length)];
  };
  const tasks = Array.from({ length: 8 }, (_, i) => ({
    ...request(
      pick(Object.keys(sites)),
      pick(needs),
      pick([2, 3, 4, 5, 6, 7, 10, 12]),
      pick([0, 1, 2]),
      "",
      now - i * 60000,
    ),
    id: String(i),
    role: "Desk",
  }));
  for (const [label, closed] of Object.entries({
    open: [],
    holkar: [1],
    two: [1, 2],
    isolated: [1, 2, 3],
  })) {
    const s = { ...fresh("BENCH", false), items: tasks, closed };
    const rows = [true, false].map((g) => {
      const p = plan(s, g, now);
      return [
        p.score.toFixed(2),
        p.set.length,
        p.set.filter(([i]) => !tasks[i].priority).length,
        p.set.reduce(
          (d, [i, u]) =>
            d + options(tasks[i], s).find((v) => v.id === u).r.meters,
          0,
        ),
      ];
    });
    if (solver) {
      const pairs = tasks.flatMap((task, index) =>
        options(task, s)
          .filter((u) => u.r)
          .map((u) => [
            index,
            u.id,
            100 * ([120, 70, 40][task.priority] + index) -
              Math.min(3000, u.r.meters),
          ]),
      );
      console.log(
        JSON.stringify({
          seed,
          label,
          pairs,
          greedy: rows[0][0],
          joint: rows[1][0],
        }),
      );
      continue;
    }
    console.log(
      [seed, label, ...rows[0].flatMap((v, j) => [v, rows[1][j]])].join(","),
    );
  }
}
