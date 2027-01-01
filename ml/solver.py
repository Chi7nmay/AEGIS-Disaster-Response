"""Independent integer optimization of the default 400 matched assignment graphs."""

import json, subprocess, csv
from ortools.sat.python import cp_model

rows = []
for line in subprocess.check_output(
    ["node", "simulation.mjs", "--solver"]
).splitlines():
    task = json.loads(line)
    model = cp_model.CpModel()
    pairs = task["pairs"]
    take = [model.new_bool_var(f"{i}_{u}") for i, u, w in pairs]
    for field in (0, 1):
        for key in set(p[field] for p in pairs):
            model.add_at_most_one([x for x, p in zip(take, pairs) if p[field] == key])
    model.maximize(sum(x * p[2] for x, p in zip(take, pairs)))
    solver = cp_model.CpSolver()
    solver.parameters.num_workers = 1
    assert solver.solve(model) == cp_model.OPTIMAL
    points = sum(p[2] for x, p in zip(take, pairs) if solver.value(x))
    score = f"{points/100:.2f}"
    assert score == task["joint"], (task, score)
    rows.append([task["seed"], task["label"], task["greedy"], task["joint"], score])
assert len(rows) == 400
with open("models/assignment.csv", "w") as f:
    writer = csv.writer(f, lineterminator="\n")
    writer.writerow(["seed", "condition", "greedy", "joint", "cp_sat"])
    writer.writerows(rows)
print("CP-SAT reproduced", len(rows), "optima")
