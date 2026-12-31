import { city, centers, stages, nearest, dist } from "./core.mjs";
export function makeMap(root, onPoint) {
  const canvas = root.querySelector("canvas"),
    ctx = canvas.getContext("2d");
  const overlay = root.querySelector(".overlay");
  let w,
    h,
    dpr,
    k,
    tilt = 0.83,
    zoom = 1,
    center = [0, 0],
    start = null,
    labels = true,
    state,
    drag = false;
  const xy = ([x, y], z = 0) => [
    w / 2 + (x - center[0]) * k,
    h * 0.45 + (y - center[1]) * k * tilt - z * k * (1 - tilt) * 2.5,
  ];
  const world = (x, y) => [
    (x - w / 2) / k + center[0],
    (y - h * 0.45) / (k * tilt) + center[1],
  ];
  function path(p, z = 0) {
    ctx.beginPath();
    for (const pt of p) ctx.lineTo(...xy(pt, z));
  }
  function line(c, l) {
    ctx.lineWidth = l;
    ctx.strokeStyle = c;
    ctx.stroke();
  }
  function fill(c) {
    ctx.fillStyle = c;
    ctx.fill();
  }
  function text(s, loc, c, size, angle = 0, weight = 600) {
    const [x, y] = xy(loc);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.textAlign = "center";
    ctx.font = weight + " " + size + "px Inter, sans-serif";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#101924bb";
    ctx.strokeText(s, 0, 0);
    ctx.fillStyle = c;
    ctx.fillText(s, 0, 0);
    ctx.restore();
  }
  city.buildings.sort((a, b) => a[1][0][1] - b[1][0][1]);
  function paint() {
    if (!state || !w) return;
    const { stage } = state;
    k = Math.min(w / (w < 540 ? 2410 : 2110), h / 2040) * zoom;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.fillStyle = "#111820";
    ctx.fillRect(0, 0, w, h);
    ctx.beginPath();
    const xmin = xy([-1250, 0])[0],
      ymin = xy([0, -1220])[1];
    for (let i = -40; i <= 40; i++) {
      ctx.moveTo(...xy([i * 100, -4000]));
      ctx.lineTo(...xy([i * 100, 4000]));
      ctx.moveTo(...xy([-4000, i * 100]));
      ctx.lineTo(...xy([4000, i * 100]));
    }
    line("#1c2631", 0.8);
    ctx.fillStyle = "#1d2730";
    ctx.fillRect(xmin, ymin, 2500 * k, 2440 * k * tilt);
    for (const p of city.parks) {
      path(p);
      fill("#1e3937");
    }
    for (const p of city.river) {
      path(p);
      line("#295267", 6);
      fill("#0b3855");
      ctx.save();
      ctx.clip();
      const grad = ctx.createLinearGradient(0, ymin, 0, ymin + 2440 * k * tilt);
      grad.addColorStop(0, "#0b243a");
      grad.addColorStop(0.48, "#0b4666");
      grad.addColorStop(1, "#0c2d49");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      let seed = 501;
      const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      ctx.beginPath();
      for (let i = 0; i < 4300; i++) {
        const [x, y] = xy([r() * 1300 - 880, r() * 2500 - 1250]);
        ctx.moveTo(x, y);
        ctx.lineTo(x + 2 + r() * 9, y - 0.6);
      }
      line("#72cfee23", 0.65);
      ctx.restore();
    }
    for (let pass = 0; pass < 2; pass++)
      for (const [rank, p, bridge] of city.roads) {
        path(p);
        const width = [2, 6, 10, 14][rank] * k;
        line(
          pass ? ["#333e49", "#455362", "#536273", "#586775"][rank] : "#111b24",
          Math.max(0.7, width) + (pass ? 0 : 1.7),
        );
      }
    for (const [z, p] of city.buildings) {
      const [x, y] = xy(p[0]);
      if (x < -200 || y < -200 || x > w + 200 || y > h + 300) continue;
      const ht = Math.min(z, 80);
      if (tilt !== 1) {
        ctx.save();
        ctx.translate(-ht * k * 0.43, ht * k * 0.24);
        path(p);
        fill("#0a111b86");
        ctx.restore();
        ctx.beginPath();
        for (let i = 1; i < p.length; i++) {
          ctx.moveTo(...xy(p[i - 1]));
          ctx.lineTo(...xy(p[i]));
          ctx.lineTo(...xy(p[i], ht));
          ctx.lineTo(...xy(p[i - 1], ht));
          ctx.closePath();
        }
        fill("#141e2a");
      }
      path(p, ht);
      const l = 17 + Math.min(z * 0.13, 13) + (Math.abs(p[0][1]) % 5);
      fill("hsl(211,18%," + l + "%)");
      line("#899aad3d", 0.75);
    }
    if (labels) {
      text("P E A R L   D I S T R I C T", [-765, -807], "#b4c2d3", 11);
      text("O L D   T O W N", [-497, -254], "#cfdae6", 11);
      text("D O W N T O W N", [-566, 381], "#c6d1df", 12);
      text("L L O Y D", [705, -1020], "#c8d4e1", 12);
      text("E A S T S I D E", [709, 774], "#c6d1df", 11);
      text(
        "W i l l a m e t t e   R i v e r",
        [76, 321],
        "#80bddc",
        11,
        -1.35,
        500,
      );
      for (const [b, pos] of Object.entries(centers)) {
        if (!stages[stage].includes(b))
          text(
            b + " Bridge",
            [pos[0], pos[1] + (b === "Burnside" ? 85 : 56)],
            "#aec0d1",
            10,
            b === "Steel" ? -0.55 : b === "Broadway" ? -0.56 : 0,
            500,
          );
      }
    }
    for (const [rank, p, b] of city.roads)
      if (stages[stage].includes(b)) {
        path(p);
        line("#762d32", 6);
        ctx.setLineDash([6, 6]);
        line("#ff7567", 3);
        ctx.setLineDash([]);
      }
    const shade = ctx.createRadialGradient(
      w * 0.5,
      h * 0.46,
      Math.min(w, h) * 0.23,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.73,
    );
    shade.addColorStop(0, "#08111d00");
    shade.addColorStop(1, "#07121eca");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
    const active = state.route;
    if (active) {
      path(active.path.map((i) => city.nodes[i]));
      ctx.shadowBlur = 14;
      ctx.shadowColor = "#28dfc9";
      line("#0a434a", 10);
      ctx.shadowBlur = 0;
      line("#4ff4d8", 5);
      ctx.setLineDash([4, 12]);
      line("#ffffffcf", 2.2);
      ctx.setLineDash([]);
    }
    const px = (w < 540 ? 200 : 100) * k;
    root.querySelector(".scale").style.width = px + "px";
    root.querySelector(".scale").textContent = w < 540 ? "200 m" : "100 m";
    overlay.innerHTML = state
      .markers()
      .map(({ pt, html }) => {
        const [x, y] = xy(pt);
        return (
          '<div class="loc" style="left:' +
          x +
          "px;top:" +
          y +
          'px">' +
          html +
          "</div>"
        );
      })
      .join("");
  }
  function reset() {
    zoom = 1;
    center = [0, 0];
    paint();
  }
  function focus(node, route) {
    const pts = (route?.path || [node]).map((i) => city.nodes[i]);
    const xx = pts.map((p) => p[0]),
      yy = pts.map((p) => p[1]);
    const left = Math.min(...xx),
      right = Math.max(...xx),
      top = Math.min(...yy),
      bottom = Math.max(...yy);
    center = [(left + right) / 2, (top + bottom) / 2];
    const unit = Math.min(w / (w < 540 ? 2410 : 2110), h / 2040);
    zoom = Math.max(
      0.81,
      Math.min(
        1.6,
        (w - 146) / Math.max(1, right - left) / unit,
        (h - 350) / Math.max(1, bottom - top) / unit / tilt,
      ),
    );
    paint();
  }
  function change(f, x = w / 2, y = h * 0.45) {
    const p = world(x, y);
    zoom = Math.max(0.81, Math.min(4, zoom * f));
    k = Math.min(w / (w < 540 ? 2410 : 2110), h / 2040) * zoom;
    const b = world(x, y);
    center = center.map((v, i) => v + p[i] - b[i]);
    paint();
  }
  canvas.onpointerdown = (e) => {
    start = [e.clientX, e.clientY, ...center];
    drag = false;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!start) return;
    const dx = e.clientX - start[0],
      dy = e.clientY - start[1];
    if (Math.hypot(dx, dy) > 4) drag = true;
    if (!drag) return;
    center = [
      Math.max(-1200, Math.min(1200, start[2] - dx / k)),
      Math.max(-1200, Math.min(1200, start[3] - dy / k / tilt)),
    ];
    paint();
  };
  canvas.onpointercancel = () => (start = null);
  canvas.onpointerup = (e) => {
    if (!start) return;
    start = null;
    if (!drag) {
      const p = world(e.offsetX, e.offsetY),
        n = nearest(p);
      onPoint(n, dist(city.nodes[n], p));
    }
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    change(Math.exp(-0.001 * e.deltaY), e.offsetX, e.offsetY);
  };
  new ResizeObserver(() => {
    w = root.clientWidth;
    h = root.clientHeight;
    dpr = Math.min(devicePixelRatio, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    paint();
  }).observe(root);
  document.fonts.ready.then(paint);
  return {
    paint,
    reset,
    focus,
    update: (s) => {
      state = s;
      paint();
    },
    zoom: change,
    tilt: () => {
      tilt = tilt === 1 ? 0.83 : 1;
      paint();
      return tilt !== 1;
    },
    labels: () => {
      labels = !labels;
      paint();
      return labels;
    },
  };
}
