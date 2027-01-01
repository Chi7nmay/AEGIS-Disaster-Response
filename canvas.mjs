import { overlay } from "./src/intelligence.mjs";
import { points, sites, layers, fleet } from "./engine.mjs";
const c = document.querySelector("canvas"),
  g = c.getContext("2d");
let w,
  h,
  z = 1,
  side = 0,
  top = 0,
  s,
  t,
  choice,
  targets = [],
  drag = null;
const shapes = {};
for (const [k, rows] of Object.entries(layers)) {
  const a = (shapes[k] = new Path2D());
  for (const row of rows) {
    a.moveTo(...row[0]);
    for (const p of row.slice(1)) a.lineTo(...p);
  }
}
const project = ([x, y]) => [
  (x - 1160) * z + w / 2 + side,
  (y - 805) * z + h / 2 + top,
];
function render() {
  if (!s) return;
  const d = Math.min(devicePixelRatio, 2);
  c.width = w * d;
  c.height = h * d;
  g.scale(d, d);
  g.fillStyle = "#14263c";
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(...project([0, 0]));
  g.scale(z, z);
  for (const [k, color] of Object.entries({
    p: "#192e45",
    g: "#1d4144",
    b: "#243951",
    w: "#184979",
  })) {
    g.fillStyle = color;
    g.fill(shapes[k]);
  }
  g.lineJoin = "round";
  g.lineCap = "round";
  function stroke(path, color, size) {
    g.strokeStyle = color;
    g.lineWidth = size / z;
    g.stroke(path);
  }
  stroke(shapes.t, "#184979", Math.max(4, z * 28));
  for (const [k, color, size] of [
    ["s", "#2c4055", 0.8],
    ["r", "#40556a", 1.6],
    ["h", "#12243a", 5],
    ["h", "#66778d", 3],
  ])
    stroke(shapes[k], color, size);
  overlay(g);
  g.restore();
  function text(txt, x, y, color = "#99acc0", font = "600 11px Inter") {
    g.textAlign = "center";
    g.font = font;
    g.fillStyle = color;
    g.fillText(txt, x, y);
  }
  for (const [name, x, y] of [
    ["P A N C H A V A T I", 1290, 235],
    ["N A S H I K", 1000, 1370],
    ["R A M K U N D", 1510, 855],
    ["R A V I V A R   K A R A N J A", 795, 990],
  ]) {
    let [a, b] = project([x, y]);
    text(name, a, b, "#a7b7c9", "600 10px Inter");
  }
  const river = project([1000, 700]);
  g.save();
  g.translate(...river);
  g.rotate(0.28);
  text("Godavari River", 0, 0, "#77c4ff", "italic 13px Georgia");
  g.restore();
  if (choice?.r) {
    const p = new Path2D();
    choice.r.path.forEach((i, j) =>
      p[j ? "lineTo" : "moveTo"](...project(points[i])),
    );
    g.lineJoin = "round";
    g.lineCap = "round";
    g.shadowBlur = 14;
    g.shadowColor = "#22ebde";
    g.strokeStyle = "#063f4f";
    g.lineWidth = 8;
    g.stroke(p);
    g.shadowBlur = 0;
    g.strokeStyle = "#4cf1d2";
    g.lineWidth = 4;
    g.stroke(p);
  }
  targets = [];
  function pin(x, y, color, unit, label, cb, focus = false) {
    const r = focus ? 16 : 12;
    g.fillStyle = color + "30";
    g.beginPath();
    g.arc(x, y, r + 7, 0, 7);
    g.fill();
    g.fillStyle = color;
    g.strokeStyle = "#fff";
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(x - r, y - r, 2 * r, 2 * r, unit ? 6 : r);
    g.fill();
    g.stroke();
    text(
      unit || "!",
      x,
      y + 4,
      "white",
      "bold " + (unit ? 11 : 14) + "px Inter",
    );
    if (label) {
      g.font = "600 12px Inter";
      const length = g.measureText(label).width + 19;
      g.fillStyle = "#0a182ded";
      g.beginPath();
      g.roundRect(x - length / 2, y - r - 33, length, 25, 6);
      g.fill();
      text(label, x, y - r - 16, "white", "600 12px Inter");
    }
    targets.unshift([x, y, cb]);
  }
  for (let i of s.closed) {
    const [x, y] = project(
      [
        [0, 0],
        [1230, 818],
        [690, 670],
        [1495, 1280],
      ][i],
    );
    pin(x, y, "#d63939", "×", "Closed", "closures");
  }
  for (const a of s.items)
    if (a.site !== t?.site)
      pin(
        ...project(points[sites[a.site]]),
        ["#f05c55", "#ff9849", "#19a58d"][a.priority],
        null,
        "",
        "select:" + a.id,
      );
  for (const u of fleet)
    pin(
      ...project(points[u.node]),
      "#2776f5",
      u.id,
      choice?.id === u.id ? u.name : "",
      "units",
      u.id === choice?.id,
    );
  if (t)
    pin(
      ...project(points[sites[t.site]]),
      ["#f05c55", "#fc8933", "#19a58d"][t.priority],
      null,
      t.site,
      "select:" + t.id,
      true,
    );
}
export function draw(state, task, opt) {
  s = state;
  t = task;
  choice = opt;
  render();
}
export function zoom(k) {
  w = c.clientWidth;
  h = c.clientHeight;
  if (!k) {
    z = Math.min(w / 1720, h / 1440);
    side = top = 0;
  } else {
    const f = Math.min(3, Math.max(0.13, z * k)) / z;
    z *= f;
    side *= f;
    top *= f;
  }
  render();
}
new ResizeObserver(() => zoom(0)).observe(c);
c.onpointerdown = (e) => {
  c.setPointerCapture(e.pointerId);
  drag = [e.offsetX, e.offsetY, side, top];
};
c.onpointermove = (e) => {
  if (drag) {
    side = drag[2] + e.offsetX - drag[0];
    top = drag[3] + e.offsetY - drag[1];
    render();
  }
};
c.onpointercancel = () => (drag = null);
c.onpointerup = (e) => {
  if (drag && Math.hypot(e.offsetX - drag[0], e.offsetY - drag[1]) < 6) {
    const p = targets.find(
      ([x, y]) => Math.hypot(x - e.offsetX, y - e.offsetY) < 20,
    );
    if (p) window.act(p[2]);
  }
  drag = null;
};
c.onwheel = (e) => {
  e.preventDefault();
  zoom(e.deltaY > 0 ? 0.85 : 1.18);
};
