import * as mesh from "./mesh-ui.js";
import { receipt, acceptReceipt } from "./core.mjs";
import {
  Map as map,
  Radio as radio,
  Network as network,
  CircleHelp as help,
  Plus as plus,
  Minus as minus,
  MapPin as pin,
  Waves as waves,
  ChevronDown as down,
  LocateFixed as focus,
  Layers as layers,
  X as x,
  Cross as cross,
  Users as users,
  LifeBuoy as buoy,
  Package as box,
  Ambulance as truck,
  ArrowRight as arrow,
  Info as info,
  Check as check,
  QrCode as qr,
  ScanLine as scan,
  Upload as upload,
  Clipboard as copy,
  Navigation as navigate,
  CircleAlert as alert,
  RotateCcw as reset,
  ChevronRight as right,
  Route as path,
  UserRound as person,
  Clock as clock,
  Download as download,
} from "lucide";
import QRCode from "qrcode";
import jsQR from "jsqr";
import { makeMap } from "./map.js";
import {
  levels,
  types,
  city,
  units,
  seeds,
  options,
  centers,
  stages,
  encode,
  decode,
  addReport,
  route,
} from "./core.mjs";
import { allocate } from "./allocation.mjs";
const icons = {
  map,
  radio,
  network,
  help,
  plus,
  minus,
  pin,
  waves,
  down,
  focus,
  layers,
  x,
  cross,
  users,
  buoy,
  box,
  truck,
  arrow,
  info,
  check,
  qr,
  scan,
  upload,
  copy,
  navigate,
  alert,
  reset,
  right,
  path,
  person,
  clock,
  download,
};
const $ = (id) => document.getElementById(id);
const icon = (k) =>
  `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[
    k
  ]
    .map(
      ([t, a]) =>
        "<" +
        t +
        " " +
        Object.entries(a)
          .map(([k, v]) => k + '="' + v + '"')
          .join(" ") +
        "/>",
    )
    .join("")}</svg>`;
document
  .querySelectorAll("[data-i]")
  .forEach((el) => (el.outerHTML = icon(el.dataset.i)));
const safe = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const btn = (id, label, ic = "", css = "outline") =>
  `<button id="${id}" class="${css}">${ic ? icon(ic) : ""}${label}</button>`;
const statuses = ["waiting", "assigned", "resolved"];
const labels = ["Waiting", "Assigned", "Resolved"];
const symbol = (t) => ["cross", "users", "buoy", "box"][types.indexOf(t.type)];
const km = (r) => (r.length / 1000).toFixed(2) + " km";
const via = (r) =>
  r.bridges.length
    ? "Via " + r.bridges.slice().reverse().join(" & ") + " Bridge"
    : "Local streets";
const slot = "aegis-portland-drill-v1";
let items = structuredClone(seeds),
  fleet = structuredClone(units),
  stage = 0,
  selected = items[0].id,
  tab = 0,
  stream,
  timer,
  noticeTimer,
  draft = null,
  choice = null,
  canStore = true;
try {
  const saved = JSON.parse(localStorage.getItem(slot));
  if (saved) {
    items = saved.items;
    stage = saved.stage;
    fleet = saved.fleet;
    selected = saved.selected;
    tab = saved.tab;
  }
} catch {
  canStore = false;
}
function save() {
  try {
    localStorage.setItem(
      slot,
      JSON.stringify({ items, stage, fleet, selected, tab }),
    );
  } catch {
    canStore = false;
  }
}
const current = () => items.find((t) => t.id === selected);
const available = () =>
  fleet.filter(
    (u) => !items.some((t) => t.status === "assigned" && t.unit === u.id),
  );
const unitFor = (t) => fleet.find((u) => u.id === t?.unit);
function choices(t, at = stage) {
  if (!t || t.status === "resolved" || t.ack) return [];
  return options(t, t.unit ? [unitFor(t)] : available(), at);
}
function pick(t) {
  const list = choices(t);
  return list.find((c) => c.u.id === choice) || list[0];
}
function say(s) {
  clearTimeout(noticeTimer);
  $("toast").textContent = s;
  $("toast").hidden = false;
  noticeTimer = setTimeout(() => ($("toast").hidden = true), 3800);
}
function stop() {
  clearTimeout(timer);
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
}
function close() {
  stop();
  $("dialog").close();
}
$("close").onclick = close;
$("dialog").onclose = stop;
function modal(title, html) {
  stop();
  $("heading").textContent = title;
  $("body").innerHTML =
    html + '<div role="alert" class="error" id="err" hidden></div>';
  if (!$("dialog").open) $("dialog").showModal();
  $("dialog").scrollTop = 0;
}
function err(s) {
  $("err").hidden = false;
  $("err").textContent = s;
}
function select(id, focus = false) {
  const t = items.find((t) => t.id === id);
  selected = id;
  tab = statuses.indexOf(t.ack ? "assigned" : t.status);
  choice = null;
  draft = null;
  if (focus) geo.focus(t.node, pick(t)?.r);
  render();
  $("queue").querySelector(".chosen")?.scrollIntoView({ block: "nearest" });
  if (innerWidth <= 790) window.scrollTo(0, 0);
}
function marks() {
  const html = [];
  for (const b of stages[stage])
    html.push({ pt: centers[b], html: `<span class="closure">× ${b}</span>` });
  for (const t of items) {
    if ((t.status === "resolved" && tab !== 2) || draft) continue;
    const active = t.id === selected;
    html.push({
      pt: city.nodes[t.node],
      html: `<button class="marker p${t.status === "waiting" && !t.ack ? t.priority : 3} ${active ? "active" : ""}" data-event="${t.id}" aria-label="${safe(t.name)} report">${icon(t.status === "resolved" ? "check" : symbol(t))}${active ? '<span class="tag">' + safe(t.name.slice(0, 25)) + "</span>" : ""}</button>`,
    });
  }
  for (const u of fleet) {
    if (draft || (!available().includes(u) && u.id !== current()?.unit))
      continue;
    html.push({
      pt: city.nodes[u.node],
      html: `<button class="truck" data-truck="${u.id}">${icon("truck")} ${u.id}</button>`,
    });
  }
  return html;
}
const geo = makeMap($("map"), (n, d) => {
  if (!draft) return;
  if (d > 160) return say("Choose a street inside the mapped area.");
  draft.node = n;
  compose(draft);
});
function card(t) {
  const active = t.id === selected;
  return `<button data-event="${t.id}" class="event ${active ? "chosen" : ""}">
 <div class="row"><span class="severity p${t.priority}"><span class="dot"></span>${levels[t.priority]}</span><span class="id">${t.id}</span></div>
 <strong>${safe(t.name)}</strong>
 <div class="meta">${icon(symbol(t))}${t.type} <span>·</span> ${icon("person")}${t.people}<b>${t.unit || (t.ack ? "ACK · " + t.ack.unit : null) || (t.hops ? "Relay × " + t.hops : t.age ? t.age + "m ago" : "New")}</b></div></button>`;
}
function render() {
  const visible = items.filter(
    (t) => (t.ack ? "assigned" : t.status) === statuses[tab],
  );
  if (!visible.some((t) => t.id === selected)) selected = visible[0]?.id;
  save();
  $("total").textContent = items.filter((t) => t.status !== "resolved").length;
  $("tabs").innerHTML = labels
    .map(
      (s, i) =>
        `<button data-tab="${i}" class="${i === tab ? "current" : ""}">${s} ${items.filter((t) => (t.ack ? "assigned" : t.status) === statuses[i]).length}</button>`,
    )
    .join("");
  $("queue").innerHTML =
    visible.map(card).join("") ||
    '<p style="padding:20px">No ' + labels[tab].toLowerCase() + " reports.</p>";
  $("fleet").innerHTML =
    `<span class="inline">${icon("truck")}Response units</span><small>${available().length} / ${fleet.length} ready ${icon("right")}</small>`;
  $("level").textContent = stage
    ? stage + " bridge" + (stage === 1 ? "" : "s") + " closed"
    : "Flood controls";
  const t = current(),
    c = pick(t);
  $("map").classList.toggle("picking", !!draft);
  geo.update({ stage, markers: marks, route: draft ? null : c?.r });
  if (draft) {
    $("route").innerHTML =
      `<div class="row"><div><h3>Tap a street to place your SOS</h3><p class="desc">The pin snaps to the closest mapped road.</p></div>${btn("cancelPick", "Cancel")}</div>`;
    $("cancelPick").onclick = () => {
      draft = null;
      render();
    };
    return;
  }
  if (!t) {
    $("route").innerHTML =
      `<div class="row"><h3>No ${labels[tab].toLowerCase()} reports</h3>${btn("receive", "Receive SOS", "scan")}</div>`;
    $("receive").onclick = relay;
    return;
  }
  const assigned = t.status === "assigned",
    done = t.status === "resolved";
  const title = t.ack
    ? "Receipt · " + t.ack.unit
    : done
      ? "Drill pickup complete"
      : c
        ? `${c.u.id} &nbsp;·&nbsp; ${c.r.minutes} min &nbsp;·&nbsp; ${km(c.r)}`
        : !available().length && !assigned
          ? "All units assigned"
          : "No open road route";
  const sub =
    t.ack && !t.unit
      ? "Unverified remote receipt · " + t.ack.unit
      : done
        ? "Unit available at " + safe(t.name)
        : c
          ? `${via(c.r)} · ${t.people} ${t.people === 1 ? "person" : "people"} · ${t.type}`
          : assigned
            ? "Route interrupted. Reopen a crossing or release the unit."
            : "Check closures and team availability.";
  $("route").innerHTML =
    `<div class="row"><div><div class="eyebrow ${!c && !done ? "bad" : ""}">${t.ack ? "Remote acknowledgement" : done ? "Resolved" : !c ? "Dispatch blocked" : assigned ? "Assigned route" : "Recommended route"}</div>
 <h3>${title} <button class="detail" id="details" aria-label="Incident and route details">${icon("info")}</button></h3>
 <div class="desc">${sub}</div></div>
 ${btn("dispatch", done || (t.ack && !t.unit) ? "Details" : c ? (assigned ? "Confirm pickup" : "Dispatch " + c.u.id) : "Review", c ? "arrow" : "info", c ? "orange" : "outline")}</div>`;
  $("details").onclick = () => details(t);
  $("dispatch").onclick = () => {
    if (!c || (t.ack && !t.unit)) return details(t);
    if (assigned) {
      t.status = "resolved";
      c.u.node = t.node;
      select(t.id);
      say("Simulated pickup confirmed · " + c.u.id + " available");
    } else {
      t.status = "assigned";
      t.unit = c.u.id;
      select(t.id);
      if (t.id.startsWith("SOS-")) outgoing(t, true);
      else say("Drill assignment recorded · No responders contacted");
    }
  };
}
function details(t) {
  const opts = t.ack && !t.unit ? [] : choices(t);
  const [x, y] = city.nodes[t.node];
  modal(
    "Incident details",
    `<div class="box stack"><div class="row"><h3>${safe(t.name)}</h3><span class="severity p${t.priority}">${levels[t.priority]}</span></div>
 <p>${safe(t.note) || "No note provided."}</p>
 <small>${t.type} · ${t.people} people · ${t.hops} relay hops<br>${(45.523 - y / 111130).toFixed(5)}, ${(-122.669 + x / 78050).toFixed(5)} · ${t.id}</small></div>
 ${t.ack ? '<div class="warn">Unverified dispatch receipt from ' + t.ack.unit + ". Local units are unchanged.</div>" : ""}
 ${t.id.startsWith("SOS-") && (t.unit || t.ack?.hops < 8) ? btn("receipt", "Return receipt QR", "qr", "orange") : ""}
 ${opts.map((c) => `<button class="outline row" data-select="${c.u.id}"><span>${c.u.id} · ${via(c.r)}</span>${km(c.r)} / ${c.r.minutes} min</button>`).join("")}
 ${t.status === "assigned" ? btn("release", "Release assigned unit") : ""}
 ${t.id.startsWith("SOS-") && t.status === "waiting" && !t.ack && t.hops < 8 ? btn("send", "Show relay QR", "qr", "orange") : ""}
 <small>All reports are drill data. Estimated times use 24 km/h and ignore live conditions, turn restrictions and one-way rules.</small>`,
  );
  $("body")
    .querySelectorAll("[data-select]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          choice = b.dataset.select;
          close();
          render();
        }),
    );
  if ($("receipt")) $("receipt").onclick = () => outgoing(t, true);
  if ($("send")) $("send").onclick = () => outgoing(t);
  if ($("release"))
    $("release").onclick = () => {
      delete t.unit;
      t.status = "waiting";
      close();
      select(t.id);
    };
}
function fleetView() {
  modal(
    "Response units",
    fleet
      .map((u) => {
        const t = items.find((t) => t.unit === u.id && t.status === "assigned");
        return `<button class="outline row" data-view="${u.id}"><span class="inline">${icon("truck")}${u.id}</span>${t ? "Assigned · " + safe(t.name) : "Ready"} ${icon("focus")}</button>`;
      })
      .join("") +
      "<small>Tap a unit to locate it. Units stay at their starting positions until you confirm a simulated pickup.</small>",
  );
  $("body")
    .querySelectorAll("[data-view]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          close();
          geo.focus(fleet.find((u) => u.id === b.dataset.view).node);
        }),
    );
}
$("fleet").onclick = fleetView;
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!e.target.closest("#floodMenu,#flood")) $("floodMenu").hidden = true;
  if (!b) return;
  const d = b.dataset;
  if (d.event) {
    if (d.event === selected && !draft) details(current());
    else select(d.event, !b.closest("#map"));
  }
  if (d.truck) {
    const c = choices(current()).find((c) => c.u.id === d.truck);
    if (c) {
      choice = d.truck;
      render();
      say(d.truck + " selected · " + km(c.r));
    } else fleetView();
  }
  if (d.tab !== undefined) {
    tab = +d.tab;
    choice = null;
    draft = null;
    render();
  }
});
$("home").onclick = geo.reset;
$("layers").onclick = () => say(geo.labels() ? "Labels on" : "Labels off");
$("plus").onclick = () => geo.zoom(1.25);
$("minus").onclick = () => geo.zoom(0.8);
$("tilt").onclick = () => ($("tilt").textContent = geo.tilt() ? "2D" : "3D");
$("operations").onclick = () => {
  close();
  draft = null;
  choice = null;
  geo.reset();
  render();
};
$("flood").onclick = () => {
  const m = $("floodMenu");
  m.hidden = !m.hidden;
  m.innerHTML =
    "<h3>Bridge closures</h3><small>Each stage closes another crossing. Distances show the shortest available route for this incident under fictional conditions.</small>" +
    stages
      .map((names, i) => {
        const c = choices(current(), i)[0];
        return `<button data-stage="${i}" class="${i === stage ? "current" : ""}">${i ? "Stage " + i + " · Close " + names.at(-1) : "Baseline · All open"} <span class="mono">${c ? km(c.r) : "—"} ${i === stage ? icon("check") : ""}</span></button>`;
      })
      .join("");
  m.querySelectorAll("button").forEach(
    (b) =>
      (b.onclick = () => {
        const prev = pick(current());
        stage = +b.dataset.stage;
        choice = null;
        m.hidden = true;
        render();
        const next = pick(current());
        if (next) geo.focus(current().node, next.r);
        say(
          next
            ? (prev ? km(prev.r) + " → " : "") +
                km(next.r) +
                " · " +
                via(next.r)
            : "No available route for this report",
        );
      }),
  );
};

function compose(
  d = {
    name: "",
    people: 1,
    priority: 0,
    node: 1477,
    note: "",
    type: "Medical",
  },
) {
  draft = null;
  render();
  const [x, y] = city.nodes[d.node];
  modal(
    "New SOS",
    `<div class="warn">Simulation only. No emergency services are contacted. Use fictional information.</div>
 <form class="stack" id="form">
 <label>Location label<input id="name" maxlength="48" placeholder="e.g. Old Town Library" required value="${safe(d.name)}"></label>
 <div class="row"><small>Street pin · ${(45.523 - y / 111130).toFixed(5)}, ${(-122.669 + x / 78050).toFixed(5)}</small><button class="outline" type="button" id="locate">${icon("pin")}Set on map</button></div>
 <div class="pair"><label>Need<select id="need">${types.map((v) => "<option>" + v + "</option>").join("")}</select></label>
 <label>Priority<select id="priority">${levels.map((v, i) => '<option value="' + i + '">' + v + "</option>").join("")}</select></label></div>
 <label>People<input type="number" id="people" min="1" max="99" step="1" required value="${d.people}"></label>
 <label>Short note<textarea id="note" maxlength="160" placeholder="Describe the situation">${safe(d.note)}</textarea></label>
 ${btn("issue", "Create SOS & relay QR", "qr", "orange")}</form>`,
  );
  $("need").value = d.type;
  $("priority").value = d.priority;
  function data() {
    return {
      name: $("name").value.trim(),
      priority: +$("priority").value,
      people: +$("people").value,
      type: $("need").value,
      node: d.node,
      note: $("note").value.trim(),
    };
  }
  $("locate").onclick = () => {
    draft = data();
    close();
    render();
    window.scrollTo(0, 0);
  };
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const body = data();
    if (!body.name) return err("Enter a location label.");
    const id =
      "SOS-" +
      Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) =>
        n.toString(16).padStart(2, "0"),
      )
        .join("")
        .toUpperCase();
    const t = { ...body, id, age: 0, status: "waiting", hops: 0 };
    items = addReport(items, t);
    select(id);
    outgoing(t);
  };
}
$("create").onclick = () => compose();
function outgoing(t, ack = false) {
  const code = ack ? receipt(t) : encode(t);
  modal(
    ack ? "Return dispatch receipt" : "Carry this SOS",
    `<p>${ack ? "Send this simulated assignment receipt back along the same chain. Each device must already have the matching SOS." : "Scan on another device using <strong>Relay → Scan QR</strong>. The code carries the entire drill report, including its note."}</p>
 <canvas id="code" aria-label="Report QR code"></canvas>
 <div class="row"><strong>${safe(t.name)}</strong><span class="mono">HOPS ${ack ? (t.unit ? 0 : t.ack.hops) : t.hops}/8</span></div>
 <div class="pair">${btn("download", "Save QR", "download")}${btn("copy", "Copy code", "copy")}</div>
 <button class="outline" id="meshSend" hidden>Broadcast over mesh</button>
 <details><summary>Text fallback</summary><textarea readonly id="raw">${safe(code)}</textarea></details>
 ${btn("view", "View incident", "map", "orange")}`,
  );
  mesh.offer(code, say);
  QRCode.toCanvas($("code"), code, {
    width: 800,
    margin: 4,
    errorCorrectionLevel: "M",
  }).catch(() => err("Use the text fallback."));
  $("download").onclick = () => {
    const a = document.createElement("a");
    a.href = $("code").toDataURL();
    a.download = t.id + (ack ? "-receipt" : "") + ".png";
    a.click();
  };
  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(code);
      $("copy").textContent = "Copied";
    } catch {
      $("raw").parentElement.open = true;
      $("raw").select();
    }
  };
  $("view").onclick = () => {
    close();
    select(t.id, true);
  };
}
function receive(text) {
  try {
    if (text.trim().startsWith("AEGIS-ACK1:")) {
      const t = acceptReceipt(items, text.trim());
      select(t.id);
      modal(
        "Receipt matched",
        `<div class="box stack"><h3>${safe(t.name)} · ${t.ack.unit}</h3><p>Simulated dispatch acknowledged. Unverified receipt, ${t.ack.hops} hops back. No local units changed.</p></div>
 ${t.hops > 0 && t.ack.hops < 8 ? btn("returnQR", "Pass receipt back", "qr", "orange") : btn("finish", "Finish drill", "check", "orange")}`,
      );
      if ($("returnQR")) $("returnQR").onclick = () => outgoing(t, true);
      if ($("finish")) $("finish").onclick = close;
      return;
    }
    const t = decode(text.trim());
    items = addReport(items, t);
    select(t.id);
    modal(
      "Report received",
      `<div class="box stack"><h3>${safe(t.name)}</h3><p>${safe(t.note)}</p><small>${t.type} · ${t.people} people · ${t.hops} hops · ${t.id}</small></div>
 <p>Sender identity and report content are unverified. Check the report before assigning a simulated unit.</p>
 ${t.hops < 8 ? btn("forward", "Forward by QR", "qr") : ""}${btn("view", "View route", "path", "orange")}`,
    );
    if ($("forward")) $("forward").onclick = () => outgoing(t);
    $("view").onclick = () => {
      close();
      geo.reset();
      select(t.id);
    };
  } catch (e) {
    err(
      e instanceof SyntaxError
        ? "Unreadable report. Check the entire code."
        : e.message,
    );
  }
}
function scanFrame(source, w, h) {
  if (!w || !h) return;
  const c = document.createElement("canvas"),
    scale = Math.min(1, 1024 / Math.max(w, h));
  c.width = w * scale;
  c.height = h * scale;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, c.width, c.height);
  const image = ctx.getImageData(0, 0, c.width, c.height);
  return jsQR(image.data, image.width, image.height)?.data;
}
function relay() {
  const reports = items.filter(
    (t) =>
      t.id.startsWith("SOS-") &&
      (t.unit || (t.ack ? t.ack.hops < 8 : t.hops < 8)),
  );
  modal(
    "Offline relay",
    `<p>Open AEGIS on each device before disconnecting. Pass a drill report by showing its QR to the next device. No internet or pairing required after loading.</p>
 <div class="pair">${btn("scan", "Scan QR", "scan", "orange")}${btn("image", "Import QR", "upload")}</div>
 <input type="file" id="file" accept="image/*" hidden>
 <video playsinline muted id="camera" hidden></video>
 ${mesh.controls}
 <details><summary>Paste a report code</summary><div class="stack"><textarea id="payload" maxlength="1800" placeholder="AEGIS1:…"></textarea>${btn("import", "Receive report")}</div></details>
 <div class="row"><h3>Outbox · ${reports.length}</h3>${btn("new", "New SOS", "plus")}</div>
 ${reports.map((t) => `<button data-send="${t.id}" class="outline row">${safe(t.name)} · ${t.unit || t.ack ? "Receipt" : t.hops + " hops"} ${icon("qr")}</button>`).join("") || "<small>Create or receive a drill report to forward it.</small>"}
 <small>Anyone with the code can read it. Reports stay on this device. Each device tracks assignments separately.</small>`,
  );
  mesh.bind(receive, say);
  $("new").onclick = () => compose();
  $("body")
    .querySelectorAll("[data-send]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const t = items.find((t) => t.id === b.dataset.send);
          outgoing(t, !!(t.unit || t.ack));
        }),
    );
  $("import").onclick = () => receive($("payload").value);
  $("image").onclick = () => {
    stop();
    $("camera").hidden = true;
    $("file").click();
  };
  $("file").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const img = await createImageBitmap(f);
      const value = scanFrame(img, img.width, img.height);
      img.close();
      if (value) receive(value);
      else err("No readable QR found. Try a closer crop.");
    } catch {
      err("Choose a readable QR image.");
    }
    e.target.value = "";
  };
  $("scan").onclick = async () => {
    stop();
    const v = $("camera");
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      if (!v.isConnected || !$("dialog").open) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = s;
      v.hidden = false;
      v.srcObject = stream;
      await v.play();
      function tick() {
        if (!stream) return;
        const value = scanFrame(v, v.videoWidth, v.videoHeight);
        if (value) {
          stop();
          v.hidden = true;
          receive(value);
        } else timer = setTimeout(tick, 180);
      }
      tick();
    } catch {
      stop();
      v.hidden = true;
      err("Camera unavailable. Use Import QR or paste the report code.");
    }
  };
}
$("relay").onclick = relay;
$("allocation").onclick = () => {
  const result = allocate(items, available(), stage, false);
  if (!result)
    return modal(
      "Unit allocation",
      "<p>No reachable waiting reports with ready units. Review assigned units and bridge closures.</p>",
    );
  const { greedy, exact } = result;
  const distance = (set) => set.reduce((s, c) => s + c.r.length, 0) / 1000;
  const score = (set) => set.reduce((s, c) => s + c.reward, 0).toFixed(1);
  const summary = (title, set) =>
    `<div class="row record"><strong>${title}<small>${set.length} jobs · ${distance(set).toFixed(2)} km</small></strong><span class="mono">${score(set)} pts</span></div>`;
  modal(
    "Unit allocation",
    `<p>Compare assignments for up to three waiting incidents, ordered by urgency and drill age. Higher scores favor urgent reports and shorter routes.</p>
 <div class="box">${summary("Nearest unit first", greedy)}${summary("Exact search", exact.set)}</div>
 <h3>Exact dispatch proposal</h3>
 <div>${exact.set.map(({ u, r, t }) => `<div class="row record"><strong>${u.id} → ${safe(t.name)}<small>${levels[t.priority]} · ${via(r)}</small></strong><span>${km(r)}</span></div>`).join("")}</div>
 <details><summary>Scoring</summary>
 <p>Critical, high and moderate reports earn 140, 90 and 55 points. Subtract one point per 100 m up to 45, then 300 per conflicting pair. Each unit and report can appear only once. Exact enumeration determines the proposal.</p></details>
 ${btn("accept", "Assign " + exact.set.length + " simulated units", "truck", "orange")}`,
  );
  $("accept").onclick = () => {
    for (const { u, t } of exact.set) {
      t.unit = u.id;
      t.status = "assigned";
    }
    close();
    select(exact.set[0].t.id);
    say("Drill assignments recorded");
  };
};
$("guide").onclick = () => {
  modal(
    "Run the flood drill",
    `<div class="warn">Training simulation only. This app cannot contact emergency services or provide safe navigation.</div>
 <h3>1 · Break the route</h3><p>Start with Old Town. Open Flood controls and close Burnside Bridge. Watch the recommended unit and route change. Close all five crossings to test isolation.</p>
 <h3>2 · Carry a report offline</h3><p>Load this page on three devices. Disconnect them. Create a fictional SOS on A, scan it with Relay on B, then forward to C. Dispatch on C and scan its receipt on B, then A. Duplicate reports are rejected.</p>
 <h3>3 · Dispatch</h3><p>Tap an incident twice to see its note, or tap a blue unit to choose a different route. Compare team assignments in Allocation. Confirm pickup manually to free the unit.</p>
 <small>Portland roads and building footprints © OpenStreetMap contributors, ODbL. Heights include estimates. A* uses two-way roads, 24 km/h and scripted closures. Simulated ages are fixed. QR codes carry unverified plaintext and have an eight-hop limit. ${canStore ? "Progress persists locally in this browser." : "Storage unavailable. Keep this tab open."}</small>
 ${btn("export", "Save drill log", "download")}${btn("reset", "Reset this device’s drill", "reset")}`,
  );
  $("export").onclick = () => {
    const data = {
      exercise: "AEGIS / Portland — simulation only",
      closures: stages[stage],
      units: fleet,
      reports: items.map((t) => {
        const c = pick(t);
        return {
          ...t,
          route: c
            ? {
                unit: c.u.id,
                metres: Math.round(c.r.length),
                bridges: c.r.bridges,
                minutes: c.r.minutes,
              }
            : null,
        };
      }),
    };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    a.download = "aegis-drill.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $("reset").onclick = () => {
    modal(
      "Reset local drill?",
      `<p>This removes your local reports, assignments and closures and restores the five sample incidents.</p>${btn("confirm", "Reset local drill", "reset", "orange")}`,
    );
    $("confirm").onclick = () => {
      items = structuredClone(seeds);
      fleet = structuredClone(units);
      tab = stage = 0;
      choice = draft = null;
      selected = items[0].id;
      close();
      geo.reset();
      render();
    };
  };
};
function status() {
  $("offline").innerHTML =
    '<span class="dot"></span>' +
    (!navigator.onLine
      ? "Offline mode"
      : location.protocol === "file:"
        ? "Standalone"
        : navigator.serviceWorker?.controller
          ? "Offline ready"
          : "Local mode");
}
status();
window.addEventListener("online", status);
window.addEventListener("offline", status);
if (location.protocol !== "file:" && "serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("controllerchange", status);
  navigator.serviceWorker.register("./sw.js").catch(status);
}
render();

const frame = $("labFrame");
const labButton = document.querySelector(".lablink");
function hideLab() {
  frame.hidden = true;
  document.querySelector("main").inert = false;
  document.querySelector("header").inert = false;
  labButton.focus();
}
window.drill = {
  close: hideLab,
  compose(data) {
    const node = current().node;
    hideLab();
    compose({ ...data, node, priority: 2 });
    document.querySelector("#body .warn").textContent =
      "Drill only. Pin starts at the selected incident. Verify location, note and priority before creating a QR.";
  },
  map() {
    const t = current(),
      u = pick(t)?.u || fleet[0];
    return {
      stage,
      data: structuredClone({
        ...city,
        edges: city.edges.filter((e) => !stages[stage].includes(e[2])),
        sites: [
          { name: u.id, node: u.node },
          { name: t.name, node: t.node },
        ],
      }),
    };
  },
};
labButton.onclick = (e) => {
  if (location.protocol === "file:") return;
  e.preventDefault();
  frame.hidden = false;
  if (!frame.src) frame.src = "./research/";
  document.querySelector("main").inert = true;
  document.querySelector("header").inert = true;
  frame.focus();
};
