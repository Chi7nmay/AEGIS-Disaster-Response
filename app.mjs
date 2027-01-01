import {
  panel,
  summary,
  policy,
  selectDay,
  metrics,
  restore,
} from "./src/intelligence.mjs";
import { translate } from "./src/language.mjs";
let tabName = "Replay";
import { device, share, parseKey, sign, check } from "./src/sign.mjs";
import { quickDrill } from "./quick.mjs";
import {
  base,
  frame,
  sites,
  needs,
  fleet,
  crossings,
  request,
  packet,
  decode,
  receive,
  options,
  decide,
  plan,
  fresh,
  uid,
} from "./engine.mjs";
import { draw, zoom } from "./canvas.mjs";
import QR from "qrcode";
import jsQR from "jsqr";
import {
  createElement,
  RadioTower,
  ScanLine,
  FlaskConical,
  CircleHelp,
  Settings2,
  Plus,
  MapPin,
  Construction,
  Minus,
  LocateFixed,
  History,
  Workflow,
  ChevronRight,
  Truck,
  Users,
  Clock3,
  X,
  Ambulance,
  Bus,
  Package,
  ArrowRight,
  ScanQrCode,
  Camera,
  Download,
  Upload,
  Route,
  Copy,
  ShieldCheck,
  ListFilter,
} from "lucide";
const icons = {
  RadioTower,
  ScanLine,
  FlaskConical,
  CircleHelp,
  Settings2,
  Plus,
  MapPin,
  Construction,
  Minus,
  LocateFixed,
  History,
  Workflow,
  ChevronRight,
  Truck,
  Users,
  Clock3,
  X,
  Ambulance,
  Bus,
  Package,
  ArrowRight,
  ScanQrCode,
  Camera,
  Download,
  Upload,
  Route,
  Copy,
  ShieldCheck,
  ListFilter,
};
const $ = (id) => document.getElementById(id);
const esc = (t) =>
  String(t)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("@", "&#64;");
const icon = (t) =>
  t.replace(/@(\w+)/g, (a, k) =>
    icons[k]
      ? createElement(icons[k], { width: 17, height: 17, "stroke-width": 1.9 })
          .outerHTML
      : a,
  );
document
  .querySelectorAll("button,.maptop span")
  .forEach((el) => (el.innerHTML = icon(el.innerHTML)));
const modal = document.querySelector("dialog");
const btn = (a, t, c = "outline") =>
  '<button type="button" class="' +
  c +
  '" data-a="' +
  a +
  '">' +
  t +
  "</button>";
const opt = (xs, v) =>
  xs
    .map(
      (x) =>
        "<option " + (v === x ? "selected" : "") + ">" + esc(x) + "</option>",
    )
    .join("");
if (window === window.top) document.documentElement.classList.add("standalone");
const key = "aegis.training.nashik.1";
let stale = false;
let s,
  view = "All",
  stream,
  timer,
  session = 0,
  trial,
  filterId,
  locked = false,
  toastTimer;
function warn(m) {
  $("warn").hidden = false;
  $("warn").textContent = m;
}
// Earlier versions wrote expired local releases as impossible on-wire receipts.
// Discard only that specific late event. Validate every other field as usual.
function repairExpiredRelease(t) {
  const e = t.event;
  if (
    t.role === "Desk" &&
    !t.unit &&
    Array.isArray(e) &&
    e.length === 4 &&
    Number.isSafeInteger(e[0]) &&
    e[0] > 1 &&
    e[1] === "Released" &&
    fleet.some((u) => u.id === e[2]) &&
    Number.isSafeInteger(e[3]) &&
    e[3] >= t.until &&
    e[3] <= Date.now()
  )
    t.event = null;
}
function load() {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      const first = fresh();
      localStorage.setItem(key, JSON.stringify(first));
      return first;
    }
    const data = JSON.parse(raw);
    if (
      (data.policy &&
        (!["off", "unready", "risk"].every((k) =>
          Array.isArray(data.policy[k]),
        ) ||
          ![...data.policy.off, ...data.policy.unready].every((id) =>
            fleet.some((u) => u.id === id),
          ) ||
          (data.policy.day && !/^\d{4}-\d{2}-\d{2}$/.test(data.policy.day)))) ||
      (data.strict !== undefined && typeof data.strict !== "boolean") ||
      (data.pins !== undefined && !Array.isArray(data.pins)) ||
      (data.seen !== undefined && !Array.isArray(data.seen)) ||
      typeof data.drill !== "string" ||
      typeof data.rev !== "string" ||
      !Array.isArray(data.items) ||
      !Array.isArray(data.events) ||
      !Array.isArray(data.trials) ||
      !Array.isArray(data.closed) ||
      !data.closed.every((x) => [1, 2, 3].includes(x)) ||
      !/^[A-Z0-9-]{3,16}$/.test(data.drill)
    )
      throw Error();
    if (
      new Set(data.items.map((t) => t.id)).size !== data.items.length ||
      new Set(data.items.filter((t) => t.unit).map((t) => t.unit)).size !==
        data.items.filter((t) => t.unit).length
    )
      throw Error();
    for (const t of data.items) {
      repairExpiredRelease(t);
      if (
        (t.role === "Desk" && t.reply) ||
        (t.role !== "Desk" && (t.event || t.unit)) ||
        (t.unit &&
          (!t.event || t.event[1] !== "Assigned" || t.event[2] !== t.unit)) ||
        !["Shelter", "Courier", "Desk"].includes(t.role) ||
        (t.unit && !fleet.some((u) => u.id === t.unit))
      )
        throw Error();
      decode(
        frame(["NASHIK-1", data.drill, ...base(t), null, 0]),
        data,
        t.created,
      );
      for (const field of ["reply", "event"])
        if (t[field])
          decode(
            frame(["NASHIK-1", data.drill, ...base(t), t[field], 0]),
            data,
            t.created + 3599999,
          );
    }
    return data;
  } catch {
    locked = true;
    warn(
      "Storage unavailable or damaged. Read-only sample. Export the stored record or reset in settings.",
    );
    return fresh();
  }
}
s = load();
restore(s);
translate($("language"));
let demo = null,
  loadingDemo = false;
async function startDemo() {
  if (trial) throw Error("Finish the observer trial first.");
  loadingDemo = true;
  $("quick").disabled = true;
  $("quick").textContent = "Reading sample QR…";
  try {
    const { desk, initial } = await quickDrill();
    demo = { saved: s, view, initial };
    s = desk;
    view = "All";
    document.body.classList.add("demo");
    $("walk").hidden = false;
    updateDemo();
  } finally {
    loadingDemo = false;
    $("quick").disabled = false;
    $("quick").textContent = "Judge Quick-Demo";
  }
}
function updateDemo() {
  const closed = s.closed.length > 0;
  const task = active();
  const path = options(task, s).find((u) => u.id === task.unit).r;
  $("change").textContent = closed
    ? dist({ meters: demo.initial }) +
      " → " +
      (path ? dist(path) : "No open route")
    : "Holkar open · " + dist(path);
  $("bridge").textContent = closed
    ? "Reopen Holkar Bridge"
    : "Close Holkar Bridge";
  render();
  zoom(0);
}
function exitDemo() {
  s = demo.saved;
  view = demo.view;
  demo = null;
  document.body.classList.remove("demo");
  $("walk").hidden = true;
  render();
  zoom(0);
}
function commit(message, fn) {
  if (demo) throw Error("Exit the demo before saving.");
  if (locked) throw Error("Storage locked. See settings.");
  const next = structuredClone(s);
  fn(next);
  next.events.unshift({
    time: new Date().toISOString(),
    message,
    id: next.selected,
    closed: [...next.closed],
    ledger: next.items
      .filter((x) => x.unit || x.reply || x.event)
      .map((x) => ({
        id: x.id,
        unit: x.unit,
        observed: x.reply,
        desk: x.event,
      })),
  });
  next.events = next.events.slice(0, 200);
  next.rev = uid();
  try {
    if (JSON.parse(localStorage.getItem(key))?.rev !== s.rev) throw Error();
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    warn("Could not save. Check storage and reload before retrying.");
    throw Error("Write failed or another tab changed the drill");
  }
  s = next;
  view = "All";
  stop();
  modal.close();
  render();
  toast(message);
}
window.onstorage = (e) => {
  if (e.key === key || e.key === null) {
    stale = true;
    locked = true;
    warn("Another tab changed this drill. Reload before continuing.");
  }
};
function toast(m) {
  const o = document.querySelector("output");
  clearTimeout(toastTimer);
  o.textContent = m;
  o.hidden = false;
  toastTimer = setTimeout(() => (o.hidden = true), 2800);
}
function stop() {
  session++;
  clearTimeout(timer);
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
}
modal.addEventListener("cancel", stop);
function show(title, body) {
  stop();
  modal.innerHTML = icon(
    "<div class=row><h2>" +
      title +
      '</h2><button data-a="close" aria-label="Close">@X</button></div><div class=stack><div id=error class=bad hidden></div>' +
      body +
      "</div>",
  );
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function error(e) {
  if (!modal.open) return toast(e.message);
  $("error").hidden = false;
  $("error").textContent = e.message;
  modal.scrollTop = 0;
}
const levels = ["Critical", "High", "Routine"],
  glyph = ["Ambulance", "Bus", "Package"];
const tag = (t) =>
  '<span class="tag p' + t.priority + '">' + levels[t.priority] + "</span>";
const status = (t) =>
  t.until <= Date.now()
    ? "Expired"
    : t.unit
      ? "Assigned"
      : t.role === "Desk"
        ? "Waiting"
        : t.role === "Shelter"
          ? "Pending"
          : "Carrying";
const ref = (t) => "#" + t.id.slice(0, 6).toUpperCase();
const dist = (r) => (r.meters / 1000).toFixed(2) + " km";
const active = () => s.items.find((x) => x.id === s.selected) || s.items[0];
function render() {
  summary(s);
  $("drill").textContent = "Drill / " + s.drill;
  $("last").textContent =
    s.events[0]?.message ||
    (s.items.length
      ? "Scenario loaded · Four fictional shelter requests"
      : "Empty drill · Ready to receive");
  $("road").textContent = s.closed.length
    ? s.closed.length + " closed"
    : "Crossings";
  const tasks = s.items.filter(
    (t) => view === "All" || (view === "Assigned" ? t.unit : !t.unit),
  );
  $("queue").innerHTML = icon(
    "<div class=pad><div class=row><h2>Requests</h2><span class=count>" +
      s.items.length +
      "</span></div><div class=seg>" +
      ["All", "Open", "Assigned"]
        .map((k) => btn("filter:" + k, k, k === view ? "on" : ""))
        .join("") +
      "</div></div><div class=list>" +
      tasks
        .map((t) =>
          btn(
            "select:" + t.id,
            "<div class=row>" +
              tag(t) +
              "<small>" +
              status(t) +
              "</small></div><div class=row><h3>" +
              t.site +
              "</h3>@ChevronRight</div><span class=muted>@" +
              glyph[needs.indexOf(t.need)] +
              " " +
              t.need +
              " &nbsp;·&nbsp; @Users " +
              t.count +
              "</span>",
            "ticket" + (active()?.id === t.id ? " selected" : ""),
          ),
        )
        .join("") +
      (!tasks.length ? "<p class=note>No matching requests.</p>" : "") +
      "</div>" +
      btn(
        "units",
        "@Truck " +
          fleet.filter(
            (u) =>
              !s.items.some((t) => t.unit === u.id) &&
              !s.policy?.off.includes(u.id) &&
              !s.policy?.unready.includes(u.id),
          ).length +
          " of 3 units available @ChevronRight",
        "bottom",
      ),
  );
  const t = active();
  const a = t ? options(t, s) : [],
    u =
      t?.role === "Desk" && t.until > Date.now()
        ? t.unit
          ? a.find((x) => x.id === t.unit)
          : a.find((x) => x.r)
        : null;
  draw(s, t, u);
  if (!t) {
    $("detail").innerHTML = icon(
      "<div class=stack><h2>Ready for a drill</h2><p>Create a fictional shelter request or import one from another device.</p>" +
        btn("create", "@Plus New request", "blue") +
        btn("relay", "@ScanLine Scan QR") +
        "</div>",
    );
    return;
  }
  const e = t.reply;
  let content =
    '<div class="row"><span class=kicker>Request details</span><small>' +
    ref(t) +
    "</small></div><div class=group><div class=row><h2>" +
    t.site +
    "</h2>" +
    tag(t) +
    "</div><span class=chip>@MapPin Nashik · " +
    t.role +
    (t.demo ? " sample" : "") +
    '</span></div><div class="row rule"><div class=group><small>Need</small><b>' +
    t.need +
    "</b></div><div class=group><small>People</small><b>" +
    t.count +
    "</b></div><div class=group><small>Status</small><b>" +
    status(t) +
    "</b></div></div><p class=note>" +
    esc(t.note || "No additional notes.") +
    "</p>";
  if (t.role === "Desk") {
    content +=
      '<div class="row rule"><h3>' +
      (t.unit ? "Assigned unit" : "Suggested unit") +
      "</h3>" +
      btn("units", "Compare", "sub") +
      "</div>";
    if (u?.r)
      content +=
        "<div class=tile><div class=unit><i>@Truck</i><div><h3>" +
        u.name +
        "</h3><small>Capacity " +
        u.capacity +
        " · " +
        t.need +
        "</small></div></div><div class=row><div><div class=big>" +
        dist(u.r) +
        "</div><small>Route distance</small></div><div><div class=big>" +
        Math.max(1, Math.ceil(u.r.meters / 400)) +
        " min</div><small>Drill estimate</small></div></div></div>" +
        (!t.unit
          ? "<p>Lowest modeled travel cost among available units with the required skill and space for " +
            t.count +
            " people.</p>" +
            btn("assign:" + u.id, "Assign " + u.name + " @ArrowRight", "blue")
          : "");
    else
      content +=
        "<div class=bad>" +
        (t.unit
          ? "Assignment held. No open route or request expired. Review and release."
          : "No feasible assignment. Check expiry, crossings and unit limits.") +
        "</div>";
    if (t.event && status(t) !== "Expired")
      content += btn(
        "reply",
        "@ScanQrCode " + t.event[1] + " · Reply QR",
        "blue",
      );
    if (t.unit) content += btn("release", "Release " + t.unit);
  } else {
    content +=
      "<div class=rule><h3>" +
      (e ? "Unverified reply" : "Awaiting desk reply") +
      "</h3></div>";
    if (e)
      content +=
        "<div class=bad>" +
        e[1] +
        " · " +
        e[2] +
        " · v" +
        e[0] +
        " at " +
        new Date(e[3]).toLocaleTimeString() +
        ". Historical message only. Verify with the desk. This case remains open.</div>";
    else
      content +=
        "<p>Generating or scanning a QR does not confirm assignment or arrival.</p>";
    if (status(t) !== "Expired") {
      if (e && t.role === "Courier")
        content += btn("reply", "@ScanQrCode Carry reply", "blue");
      content +=
        btn(
          "send",
          "@ScanQrCode " +
            (t.role === "Courier" ? "Forward request" : "Show request QR"),
          e ? "outline" : "blue",
        ) + btn("relay", "@ScanLine Import reply");
    }
  }
  $("detail").innerHTML = icon(
    "<div class=stack>" +
      content +
      "<small>Expires " +
      new Date(t.until).toLocaleTimeString() +
      " · Simulated only</small></div>",
  );
}
function form(title, html, submit, action) {
  show(
    title,
    "<form class=stack>" +
      html +
      "<button class=blue>" +
      submit +
      "</button></form>",
  );
  modal.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    try {
      await action(Object.fromEntries(new FormData(e.target)));
    } catch (err) {
      error(err);
    }
  };
}
function compose() {
  form(
    "New shelter request",
    "<p>Use fictional information. This drill cannot contact responders.</p><label>Shelter<select name=site>" +
      opt(Object.keys(sites)) +
      "</select></label><div class=two><label>Need<select name=need>" +
      opt(needs) +
      "</select></label><label>People<input name=count type=number required min=1 max=99 value=5></label></div><label>Priority<select name=priority>" +
      opt(levels) +
      '</select></label><label>Note<textarea name=note maxlength=140 placeholder="Fictional details only"></textarea></label>',
    "Generate request QR",
    (v) => {
      const t = {
        ...request(
          v.site,
          v.need,
          +v.count,
          levels.indexOf(v.priority),
          v.note.trim(),
        ),
        role: "Shelter",
      };
      decode(packet(s, t), s);
      commit("Request saved · pending", (d) => {
        if (d.items.length >= 80) throw Error("Drill full");
        d.items.unshift(t);
        d.selected = t.id;
      });
      outgoing(false).catch(error);
    },
  );
}
function download(name, data, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
async function pairing() {
  const pub = await share(await device());
  form(
    "Pair relay devices",
    "<p>Compare the entire public key directly with the other operator before adding it. Each hop signs independently. Anyone with an enrolled device can send a fictional message. No encryption.</p><label>This device<textarea id=publicKey readonly>" +
      esc(pub) +
      "</textarea></label><label>Peer public key<textarea name=peer maxlength=100></textarea></label><p>" +
      (s.pins?.length || 0) +
      " paired · resetting the drill removes all peers</p><label><input name=strict type=checkbox " +
      (s.strict ? "checked" : "") +
      "> Sign outgoing and require paired signatures</label>",
    "Save trust settings",
    async (v) => {
      const key = v.peer.trim();
      if (key) await parseKey(key);
      commit("Relay trust changed", (d) => {
        d.pins ||= [];
        if (key && !d.pins.includes(key)) d.pins.push(key);
        if (v.strict && !d.pins.length)
          throw Error("Pair at least one peer first");
        d.strict = !!v.strict;
      });
    },
  );
}
async function outgoing(reply, retry = false) {
  const t = active(),
    plain = packet(s, t, reply);
  decode(plain, s);
  const p = retry
    ? s.outbox.text
    : s.strict
      ? await sign(await device(), plain)
      : plain;
  if (!retry)
    commit("QR queued · " + t.site, (d) => {
      d.outbox = { text: p, reply, id: t.id };
    });

  const src = await QR.toDataURL(p, {
    width: 720,
    margin: 4,
    errorCorrectionLevel: "M",
  });
  show(
    reply ? "Return reply" : "Carry request",
    "<p>" +
      t.site +
      " · " +
      ref(t) +
      " · " +
      (reply
        ? "Unverified desk message"
        : "Pending. No delivery confirmation.") +
      '</p><img class=qr alt="Drill QR" src="' +
      src +
      '"><a class="outline full" download="drill.png" href="' +
      src +
      '">Download PNG</a><label>Transfer text<textarea readonly id=payload>' +
      esc(p) +
      "</textarea></label>" +
      btn("copy", "@Copy Copy text"),
  );
}
function relay() {
  show(
    "Relay a message",
    "<p>Use separate preloaded devices on drill <b>" +
      s.drill +
      "</b>. QR content is readable. Device signatures only identify the paired last hop.</p><label>Receive new requests as<select id=role>" +
      opt(["Courier", "Desk"]) +
      "</select></label><p>Replies automatically match a local request. Only one device should act as desk.</p>" +
      btn("camera", "@Camera Start camera", "blue") +
      '<video hidden muted playsinline></video><label>Import QR image<input type=file accept="image/png,image/jpeg" id=file></label><label>Or paste message<textarea maxlength=1800 id=paste></textarea></label>' +
      btn("import", "Import message") +
      btn("pair", "Device keys · " + (s.strict ? "Signed only" : "Open mode")) +
      (s.outbox ? btn("retry", "Retry last outgoing QR") : "") +
      "<small>Last local import · " +
      esc(s.lastImport || "none") +
      "</small>",
  );
  $("file").onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    stop();
    const v = session;
    if (!f) return;
    try {
      if (f.size > 3000000) throw Error("Choose an image below 3 MB");
      const img = await createImageBitmap(f, { resizeWidth: 900 });
      if (v === session) {
        const value = read(img, img.width, img.height);
        if (!value) throw Error("No readable QR. Try the original.");
        await incoming(value);
      }
      img.close();
    } catch (e) {
      error(e);
    }
  };
}
async function incoming(text) {
  const role = $("role").value;
  const {
    payload: p,
    id,
    sender,
  } = await check(text, s.pins || [], s.seen || [], s.strict);
  const isReply = decode(p, s).event;
  commit(
    (id ? "Paired hop · " : "Unverified · ") +
      (isReply ? "Reply recorded" : "Request received · " + role),
    (d) => {
      d.selected = receive(d, p, role);
      d.lastImport = new Date().toISOString();
      if (id) {
        (d.seen ??= []).push(id);
        (d.audit ??= []).push({
          id,
          sender,
          time: d.lastImport,
          request: d.selected,
        });
      }
    },
  );
}
const scan = document.createElement("canvas"),
  ctx = scan.getContext("2d", { willReadFrequently: true });
function read(src, w, h) {
  if (!w || !h || w / h > 6 || h / w > 6) return null;
  const k = Math.min(1, 1100 / Math.max(w, h));
  scan.width = w * k;
  scan.height = h * k;
  ctx.drawImage(src, 0, 0, scan.width, scan.height);
  return jsQR(
    ctx.getImageData(0, 0, scan.width, scan.height).data,
    scan.width,
    scan.height,
  )?.data;
}
async function camera() {
  stop();
  const v = session;
  if (!navigator.mediaDevices)
    throw Error("Camera requires HTTPS or localhost. Import an image instead.");
  const st = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: { ideal: "environment" } },
  });
  if (v !== session) {
    st.getTracks().forEach((t) => t.stop());
    return;
  }
  stream = st;
  const video = modal.querySelector("video");
  video.hidden = false;
  video.srcObject = st;
  await video.play();
  let attempts = 0;
  async function tick() {
    if (v !== session) return;
    try {
      const value = read(video, video.videoWidth, video.videoHeight);
      if (value) {
        stop();
        await incoming(value);
        return;
      }
      if (++attempts >= 110)
        throw Error(
          "No readable code. Retry with more light or use image import.",
        );
      timer = setTimeout(tick, 150);
    } catch (e) {
      stop();
      error(e);
    }
  }
  tick();
}
function units(t) {
  const rows = t ? options(t, s) : fleet;
  show(
    "Unit availability",
    "<p>Simulated units · " +
      (t ? t.site : "no request selected") +
      "</p>" +
      rows
        .map(
          (u) =>
            '<div class="group rule"><div class=row><b>' +
            u.name +
            "</b><small>" +
            (u.reason || (u.r ? dist(u.r) : "Ready")) +
            "</small></div><p>" +
            u.skills.join(" / ") +
            " · Capacity " +
            u.capacity +
            "</p>" +
            (t?.role === "Desk" && !t.unit && u.r
              ? btn("assign:" + u.id, "Assign " + u.name)
              : "") +
            "</div>",
        )
        .join("") +
      "<p>Only one unit per group. Capacity is the number of people supported in this drill. No real travel estimates.</p>",
  );
}
function batch() {
  const now = Date.now(),
    g = plan(s, true, now),
    a = plan(s, false, now);
  modal.dataset.plan = JSON.stringify(a.set);
  const block = (title, p) =>
    '<div class="group rule"><div class=row><h3>' +
    title +
    "</h3><b>" +
    p.score.toFixed(1) +
    " pts</b></div>" +
    p.set
      .map(
        ([id, u]) =>
          "<p>" +
          s.items.find((t) => id === t.id).site +
          " → " +
          fleet.find((x) => x.id === u).name +
          "</p>",
      )
      .join("") +
    "<small>" +
    p.set.length +
    " new assignments</small></div>";
  show(
    "Allocation comparison",
    (s.policy
      ? "<p>Custom policy · " +
        (s.policy.day || "local") +
        " · " +
        s.policy.risk.length +
        " weighted road segments · " +
        (s.policy.fair ? "double" : "normal") +
        " wait credit</p>"
      : "") +
      "<p>Same pending desk requests and crossings. Greedy takes the nearest feasible unit by priority and age. Joint search compares all feasible pairings across three units.</p>" +
      block("Greedy baseline", g) +
      block("Joint assignment", a) +
      "<p>Drill points = priority (120, 70 or 40) + minutes waiting (up to 20) − one point per 100 m (up to 30). No improvement in actual outcomes is implied.</p>" +
      (a.set.length
        ? btn("apply", "Assign proposed units", "blue")
        : "<p>No feasible new pairings.</p>") +
      btn("evidence", "@FlaskConical View 400 simulated comparisons"),
  );
}
function trials() {
  const rows = s.trials;
  const result = ["QR", "Transcription", "Original paper"]
    .map((m) => {
      let r = rows.filter((x) => x.method === m),
        wins = r
          .filter((x) => x.ok)
          .map((x) => x.seconds)
          .sort((a, b) => a - b),
        n = wins.length;
      return (
        "<div class=group><div class=row><b>" +
        m +
        "</b><small>" +
        wins.length +
        " / " +
        r.length +
        " correct</small></div><small>" +
        (n
          ? "Median " +
            (
              (wins[Math.floor((n - 1) / 2)] + wins[Math.floor(n / 2)]) /
              2
            ).toFixed(1) +
            " s · P90 " +
            wins[Math.ceil(0.9 * n) - 1] +
            " s"
          : "No completed times") +
        "</small></div>"
      );
    })
    .join("");
  form(
    "Observer trials",
    "<p>Adult-supervised fictional exercises only. Obtain consent. Use matching codes and identical tasks across methods. Alternate which method goes first. Time limit 180 seconds.</p>" +
      result +
      '<div class="two rule"><label>Anonymous pair ID<input required name=pair pattern="[a-zA-Z0-9]{1,10}" placeholder="T1A"></label><label>Method<select name=method>' +
      opt(["QR", "Transcription", "Original paper"]) +
      "</select></label></div><div class=two><label>Length<select name=length>" +
      opt(["Short", "Long"]) +
      "</select></label><label>Conditions<select name=condition>" +
      opt(["Offline", "Connected", "Interrupted", "Dim light"]) +
      '</select></label></div><label>Device group code<input name=devices required pattern="[a-zA-Z0-9]{1,10}" placeholder="D1"></label>' +
      btn("csv", "@Download Export trial CSV"),
    "Start timer",
    (v) => {
      if (
        rows.some(
          (x) =>
            x.pair === v.pair &&
            (x.method === v.method ||
              x.condition !== v.condition ||
              x.length !== v.length ||
              x.devices !== v.devices),
        )
      )
        throw Error("Use a new pair or match conditions and change method.");
      trial = {
        ...v,
        date: new Date().toISOString(),
        start: performance.now(),
      };
      modal.close();
      showTimer();
    },
  );
}
function showTimer() {
  const o = $("last");
  if (!trial) return;
  o.textContent =
    "Stop trial · " +
    trial.method +
    " · " +
    Math.floor((performance.now() - trial.start) / 1000) +
    "s / 180s";
  if (
    performance.now() - trial.start >= 180000 &&
    !trial.seconds &&
    !modal.open
  ) {
    finish();
    return;
  }
  if (!trial.seconds) setTimeout(showTimer, 250);
}
function finish() {
  trial.seconds ??= Math.max(
    0.1,
    Math.round((performance.now() - trial.start) / 100) / 10,
  );
  const flags = {
    desk: "Exact report at desk",
    assigned: "Feasible unit assigned",
    ack: "Correct reply returned",
    understood: "Understood status",
    help: "Extra help needed",
    wrong: "Incorrect field accepted",
    duplicate: "Duplicate rejected",
    first: "First-attempt delivery",
  };
  form(
    "Record trial · " + trial.seconds + "s",
    Object.entries(flags)
      .map(
        ([k, v]) =>
          '<label class=check><input type=checkbox name="' +
          k +
          '">' +
          v +
          "</label>",
      )
      .join("") +
      "<label>Retries<input name=retries required type=number min=0 max=99 value=0></label><label>Failure stage<select name=failure>" +
      opt([
        "None",
        "Setup",
        "Outbound",
        "Desk",
        "Reply",
        "Comprehension",
        "Timeout",
      ]) +
      "</select></label>",
    "Save observation",
    (v) => {
      const { start, ...r } = trial;
      for (const k in flags) r[k] = !!v[k];
      r.retries = +v.retries;
      r.failure = r.seconds > 180 ? "Timeout" : v.failure;
      r.ok =
        r.desk &&
        r.assigned &&
        r.ack &&
        r.understood &&
        !r.wrong &&
        r.failure === "None";
      if (!r.ok && r.failure === "None")
        throw Error("Select the failure stage.");
      commit("Observation saved", (d) => d.trials.push(r));
      trial = null;
      trials();
    },
  );
}
window.addEventListener("beforeunload", (e) => {
  if (trial) {
    e.preventDefault();
    e.returnValue = true;
  }
});
function csv() {
  const keys = Object.keys(s.trials[0] || {});
  if (!keys.length) throw Error("No observations recorded.");
  download(
    "observer.csv",
    [
      keys.join(","),
      ...s.trials.map((r) => keys.map((k) => r[k]).join(",")),
    ].join("\n"),
    "text/csv",
  );
}
function settings() {
  form(
    "Drill settings",
    "<p>Choose the same drill code on all devices. Use a new code for every exercise. Clear sample cases before physical trials. Reset removes local requests, history and observations. Export first.</p>" +
      btn("export", "@Download Export local record") +
      '<label>Drill code<input name=drill required pattern="[A-Z0-9\\-]{3,16}" value="' +
      esc(s.drill) +
      '"></label><label>Starting state<select name=setup>' +
      opt(["Empty desk", "Four samples"]) +
      "</select></label><label class=check><input required type=checkbox> I understand this replaces local drill data.</label>",
    "Reset drill",
    (v) => {
      if (trial) throw Error("Finish the active trial first");
      if (stale) throw Error("Reload the changed drill before resetting.");
      const next = fresh(v.drill, v.setup === "Four samples");
      localStorage.setItem(key, JSON.stringify(next));
      location.reload();
    },
  );
}
async function act(a) {
  if (loadingDemo) return;
  if (demo) {
    if (a === "exitDemo") return exitDemo();
    if (a === "closures") {
      s.closed = s.closed.length ? [] : [1];
      return updateDemo();
    }
    if (!["fit", "plus", "minus", "home"].includes(a)) exitDemo();
  }
  if (a === "quick") return startDemo();
  const [op, arg] = a.split(":"),
    t = active();
  switch (op) {
    case "day":
      if (s.policy?.day)
        commit("Reset historical risk on date change", (d) => {
          d.policy.risk = [];
          delete d.policy.day;
        });
      selectDay(+arg);
      render();
      return panel(s, active(), tabName, show, render);
    case "insight":
      tabName = arg;
      return panel(s, active(), arg, show, render);
    case "policy": {
      const rules = policy();
      commit("Applied drill policy · " + rules.day, (d) => {
        d.policy = rules;
      });
      return panel(s, active(), "Dispatch", show, render);
    }
    case "metrics":
      return download(
        "model-report.json",
        JSON.stringify(metrics(), null, 2),
        "application/json",
      );
    case "home":
    case "fit":
      view = "All";
      zoom(0);
      render();
      break;
    case "help":
      show(
        "Offline drill guide",
        "<p>Training only. This app cannot contact emergency services or verify safe routes. Never use it for real incidents. All reports are fictional.</p><h3>Try a closure</h3><p>Assign Medic 01 to Lotus School. Close Holkar under Crossings. The same unit takes a longer route. Close all three groups to block travel.</p><h3>Use three devices</h3><p>Load on HTTPS, check cache, set the same fresh empty drill in Settings, then disconnect. Create a request on A. On B use Relay as courier, then forward to C as desk. Assign a unit. Carry its reply via B to A. Replies are readable, unverified history. Verify against the single desk ledger. Use only invented data.</p><p>AI-assisted portfolio build. Street geometry © OpenStreetMap contributors. Local storage is specific to this browser. Drills expire after one hour.</p>" +
          btn("settings", "Start a fresh drill"),
      );
      break;
    case "close":
      stop();
      modal.close();
      break;
    case "filter":
      view = arg;
      render();
      break;
    case "select":
      s.selected = arg;
      render();
      if (innerWidth <= 680)
        $("detail").scrollIntoView({ behavior: "smooth", block: "nearest" });
      break;
    case "plus":
      zoom(1.3);
      break;
    case "minus":
      zoom(0.77);
      break;
    case "create":
      compose();
      break;
    case "pair":
      return pairing();
    case "retry": {
      const o = s.outbox,
        t = s.items.find((t) => t.id === o.id);
      if (
        !t ||
        !o.text ||
        (s.strict !== undefined && s.strict !== o.text.startsWith("["))
      )
        throw Error("Create a fresh QR under current trust settings");
      if (
        packet(s, t, o.reply) !==
        (o.text.startsWith("[") ? JSON.parse(o.text)[3] : o.text)
      )
        throw Error("Outbox superseded. Generate the latest QR.");
      s.selected = t.id;
      render();
      return outgoing(o.reply, true);
    }
    case "relay":
      relay();
      break;
    case "camera":
      try {
        await camera();
      } catch (e) {
        stop();
        throw e;
      }
      break;
    case "import":
      await incoming($("paste").value.trim());
      break;
    case "send":
    case "reply":
      await outgoing(op === "reply");
      break;
    case "copy":
      await navigator.clipboard.writeText($("payload").value);
      toast("Copied");
      modal.close();
      break;
    case "units":
      units(t);
      break;
    case "plan":
      batch();
      break;
    case "evidence":
      show(
        "Simulation results",
        "<p>100 synthetic demand sets × four crossing states. Eight fictional requests per set. These numbers compare algorithms, not human performance.</p><div class=tile><div class=big>31 of 400</div><p>Joint allocation assigned one extra case in 31 comparisons. Both methods assigned the same number in the other 369.</p></div><p>Mean cases assigned per round: 2.69 greedy, 2.77 joint. The joint plan covered more critical requests in 41 comparisons. Its total modeled distance was longer in 61, sometimes because it assigned more units.</p><p>The scoring rule favors urgency. No rescue times or real outcomes were measured. Reproduce with simulation.mjs in the source package.</p>" +
          btn("plan", "Return to comparison"),
      );
      break;
    case "apply":
      commit("Assignments recorded", (d) => {
        const list = plan(d).set;
        if (JSON.stringify(list) !== modal.dataset.plan)
          throw Error("Plan changed. Compare again.");
        for (const [id, u] of list) decide(d, id, u);
      });
      break;
    case "assign":
    case "release":
      commit(
        arg
          ? "Assigned " + arg + " · reply available"
          : t.until <= Date.now()
            ? "Expired · unit freed locally"
            : "Released · carry updated reply",
        (d) => decide(d, t.id, arg || null),
      );
      break;
    case "closures":
      form(
        "Simulated crossings",
        "<p>Check crossings to close them. Assigned units stay fixed. South cluster includes Gadge Maharaj and nearby local crossings.</p>" +
          crossings
            .map(
              (name, i) =>
                '<label class="check note"><input type=checkbox name="' +
                (i + 1) +
                '" ' +
                (s.closed.includes(i + 1) ? "checked" : "") +
                ">" +
                name +
                "</label>",
            )
            .join(""),
        "Recalculate routes",
        (v) =>
          commit(
            "Crossings updated · routes recalculated",
            (d) => (d.closed = Object.keys(v).map(Number)),
          ),
      );
      break;
    case "history":
      if (trial) {
        finish();
        break;
      }
      show(
        "Local activity",
        btn("export", "@Download Export local record") +
          (s.events
            .map(
              (x) =>
                "<p class=rule>" +
                esc(x.message) +
                "<br><small>" +
                new Date(x.time).toLocaleString() +
                " · " +
                esc(x.id?.slice(0, 6) || "") +
                "</small></p>",
            )
            .join("") || "<p>No recorded changes yet.</p>"),
      );
      break;
    case "export":
      download("drill.json", localStorage.getItem(key), "application/json");
      break;
    case "settings":
      settings();
      break;
    case "trials":
      trial ? finish() : trials();
      break;
    case "csv":
      csv();
      break;
  }
}
window.act = (a) => act(a).catch(error);
document.onclick = (e) => {
  const b = e.target.closest("[data-a]");
  if (b) window.act(b.dataset.a);
};
render();
setInterval(() => {
  if (
    !modal.open &&
    !trial &&
    s.items.some(
      (t) => Date.now() - t.until >= 0 && Date.now() - t.until < 65000,
    )
  )
    render();
}, 30000);
$("net").textContent = "Local mode";
if (
  window === window.top &&
  "serviceWorker" in navigator &&
  location.protocol !== "file:"
) {
  navigator.serviceWorker
    .register("../sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      $("net").textContent = "Cached offline";
    })
    .catch(() => {
      $("net").textContent = "Cache unavailable";
    });
}

import { points, edges } from "./engine.mjs";
window.desk = {
  map() {
    const t = active();
    if (!t) return null;
    const u = fleet.find((x) => x.id === t.unit) || options(t, s)[0];
    return {
      stage:
        s.closed.map((i) => crossings[i - 1] + " closed").join(", ") ||
        "All crossings open",
      data: {
        nodes: points,
        roads: edges.filter((e) => !e[2] || !s.closed.includes(e[2])),
        buildings: [],
        sites: [
          { name: u.id, node: u.node },
          { name: t.site, node: sites[t.site] },
        ],
      },
    };
  },
  compose(data) {
    if (demo) exitDemo();
    compose();
    const field = (name) => modal.querySelector('[name="' + name + '"]');
    field("count").value = data.people;
    field("need").value = needs.includes(data.type) ? data.type : "Transport";
    field("note").value = (
      data.name +
      " · " +
      data.type +
      " · " +
      data.note
    ).slice(0, 140);
    field("site").insertAdjacentHTML(
      "afterbegin",
      '<option value="">Choose matching drill shelter</option>',
    );
    field("site").value = "";
    field("site").required = true;
    modal.querySelector("p").textContent =
      "Review the translated need and choose a fictional shelter. No location is inferred.";
  },
};
