export function predict(model, x) {
  if (x.some((n) => !Number.isFinite(n)))
    throw Error("Missing historical inputs");
  if (model.type === "hold") return x[0];
  if (model.type === "ridge")
    return x[0] + model.w.reduce((sum, w, i) => sum + w * x[i], model.bias);
  const sum = model.trees.reduce((s, tree) => {
    let n = tree[0];
    while (n[2] >= 0)
      n =
        tree[
          (model.type === "forest" ? Math.fround(x[n[2]]) : x[n[2]]) <= n[3]
            ? n[0]
            : n[1]
        ];
    return s + n[4];
  }, 0);
  return (
    x[0] +
    (model.type === "forest" ? sum / model.trees.length : sum + model.bias)
  );
}
export function forecast(m, x) {
  const experimental = predict(m.export, x);
  const use = m.metrics[m.selected].mae < m.metrics.Persistence.mae;
  const name = use ? m.selected : "Persistence";
  return {
    name,
    value: use ? experimental : x[0],
    experimental,
    ...m.metrics[name],
  };
}
