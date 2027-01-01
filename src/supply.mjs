import QR from "qrcode";
import { openVault } from "./vault.mjs";
let jsQR;
async function loadScanner() {
  jsQR ??= (await import("jsqr")).default;
}
import { device } from "./sign.mjs";
import {
  supplies,
  create,
  acknowledge,
  accept,
  readMessage,
  status,
  csv,
} from "./handoff.mjs";
const $ = (id) => document.getElementById(id),
  modal = document.querySelector("dialog"),
  video = document.querySelector("video");
let rows = [],
  vault,
  stream,
  timer,
  generation = 0,
  notice,
  busy = false;
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const date = (t) => new Date(t).toLocaleString();
function fail(e) {
  const message = e.message || "Could not complete this action.";
  if (modal.open) {
    $("error").textContent = message;
    return;
  }
  $("toast").hidden = false;
  $("toast").textContent = message;
  clearTimeout(notice);
  notice = setTimeout(() => ($("toast").hidden = true), 6500);
}
function action(fn) {
  return async (e) => {
    e?.preventDefault();
    if (busy) return;
    busy = true;
    try {
      await fn(e);
    } catch (e) {
      fail(e);
    } finally {
      busy = false;
    }
  };
}
function show(title, html) {
  stop();
  $("heading").textContent = title;
  $("error").textContent = "";
  $("content").innerHTML = html;
  if (!modal.open) modal.showModal();
  $("heading").focus();
  modal.scrollTop = 0;
}
$("close").onclick = () => modal.close();
async function save(next) {
  await vault.save(next);
  rows = next;
  render();
}
function summary(q) {
  return esc(q.qty + " " + q.unit + " · " + q.item + " · " + q.site);
}
function render() {
  $("total").textContent = rows.length;
  $("empty").hidden = !!rows.length;
  $("export").disabled = !rows.length;
  $("stats").textContent = rows.length
    ? rows.length +
      (rows.length === 1 ? " record · " : " records · ") +
      rows.filter((r) => !r.receipt && status(r) !== "Expired").length +
      " without a receipt · This device only"
    : "";
  $("records").replaceChildren();
  for (const r of rows) {
    const q = r.request,
      b = document.createElement("button");
    b.className = "record";
    b.dataset.status = status(r);
    b.innerHTML =
      "<strong>" +
      esc(status(r)) +
      " · " +
      { desk: "Coordinator", origin: "Requesting site", courier: "Courier" }[
        r.role
      ] +
      "</strong>" +
      summary(q) +
      "<span>#" +
      esc(q.id.slice(0, 8)) +
      " · " +
      date(q.time) +
      "</span>";
    b.onclick = action(() => openRecord(r));
    $("records").append(b);
  }
}
async function openRecord(r) {
  const q = r.request,
    m = r.receipt || q,
    expired = status(r) === "Expired" || r.filled;
  const image = expired
    ? null
    : await QR.toDataURL(m.text, {
        width: 800,
        margin: 4,
        errorCorrectionLevel: "M",
      });
  const ack = r.role === "desk" && !r.receipt && !expired;
  const transfer = r.receipt
    ? "Carry this receipt back to the requesting site."
    : "Have a courier or coordinator scan this request.";
  show(
    status(r),
    "<h3>" +
      summary(q) +
      "</h3><p>#" +
      esc(q.id.slice(0, 8)) +
      " · " +
      date(q.time) +
      "</p>" +
      (r.receipt
        ? "<p class=note>Receipt from " +
          esc(r.receipt.item) +
          " · " +
          date(r.receipt.time) +
          ". Check this with the desk. Receipt alone does not confirm delivery.</p>"
        : "") +
      (ack
        ? '<form id=ack><label>Coordinating desk<input name=desk required maxlength=48 placeholder="e.g. Depot A"></label><button class=primary>Acknowledge receipt</button></form>'
        : "") +
      (r.filled
        ? "<p>Delivery recorded locally · " + date(r.filled) + "</p>"
        : "") +
      (image
        ? "<p>" +
          (r.role === "origin" && r.receipt
            ? "Confirm delivery separately before closing this request."
            : transfer) +
          "</p>"
        : "") +
      (!expired && r.receipt && r.role !== "courier"
        ? "<button id=filled>Log actual delivery</button>"
        : "") +
      (image
        ? '<img alt="Supply transfer QR" src="' +
          image +
          '"><a download="handoff.png" href="' +
          image +
          '">Save QR image</a><details><summary>Transfer code</summary><textarea aria-label="Transfer code" id=code readonly rows=4>' +
          esc(m.text) +
          "</textarea></details>"
        : "") +
      '<p class="key">Signing key · <code>' +
      esc(m.signer) +
      "</code><br>Check the sender independently. Anyone can read this code.</p><button id=remove>Remove local record</button>",
  );
  if (ack)
    $("ack").onsubmit = action(async (e) => {
      const receipt = await acknowledge(
        await device(),
        r,
        new FormData(e.target).get("desk").trim(),
      );
      await save(await accept(rows, receipt));
      await openRecord(rows.find((x) => x.request.id === q.id));
    });
  if ($("filled"))
    $("filled").onclick = action(async () => {
      if (
        confirm(
          "Have you independently confirmed the supplies arrived? This updates only your device.",
        )
      ) {
        await save(
          rows.map((x) => (x === r ? { ...r, filled: Date.now() } : x)),
        );
        modal.close();
      }
    });
  $("remove").onclick = action(async () => {
    if (
      confirm(
        "Remove this record? Its ID stays blocked until expiry. Other devices keep their copies.",
      )
    ) {
      await save(rows.filter((x) => x !== r));
      modal.close();
    }
  });
}
for (const s of supplies) $("items").add(new Option(s, s));
$("items").onchange = () => {
  const i = $("items").selectedIndex;
  $("custom").hidden = i !== 5;
  $("new").elements.other.required = i === 5;
  $("unit").value = ["litres", "portions", "pieces", "kits", "packs", ""][i];
};
$("new").onsubmit = action(async (e) => {
  const v = Object.fromEntries(new FormData(e.target));
  const q = await create(await device(), {
    site: v.site.trim(),
    item: (v.item === "Other" ? v.other : v.item).trim(),
    qty: +v.qty,
    unit: v.unit.trim(),
  });
  await save(await accept(rows, q, "origin"));
  $("new").reset();
  $("items").onchange();
  await openRecord(rows[0]);
});
async function review(text) {
  const m = await readMessage(text.trim()),
    role = $("role").value;
  vault.check(m);
  const pending = await accept(rows, m, role);
  const r = pending.find((x) => x.request.id === m.id);
  show(
    "Check this handoff",
    "<h3>" +
      summary(r.request) +
      "</h3><p>" +
      (m.kind === "receipt"
        ? "Receipt from " + esc(m.item)
        : role === "desk"
          ? "Review as coordinator"
          : "Carry as courier") +
      " · " +
      date(m.time) +
      "</p><p class=note>Signature matches the included key " +
      esc(m.signer) +
      ". Compare this fingerprint with the sender through a trusted channel. A signature alone cannot identify them.</p><button class=primary id=confirm>Save to log</button>",
  );
  $("confirm").onclick = action(async () => {
    await save(await accept(rows, await readMessage(text.trim()), role));
    $("paste").value = "";
    await openRecord(rows.find((x) => x.request.id === m.id));
  });
}
$("import").onsubmit = action(() => review($("paste").value));
function stop() {
  generation++;
  clearTimeout(timer);
  if (stream) canvas.width = canvas.height = 1;
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  video.srcObject = null;
  video.hidden = true;
  $("cameraLabel").textContent = "Scan with camera";
}
const canvas = document.createElement("canvas");
function decode(source, w, h) {
  if (!w || !h) return;
  const scale = Math.min(1, 1200 / Math.max(w, h));
  const width = Math.max(1, Math.round(w * scale)),
    height = Math.max(1, Math.round(h * scale));
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return jsQR(
    ctx.getImageData(0, 0, canvas.width, canvas.height).data,
    canvas.width,
    canvas.height,
  )?.data;
}
$("file").onchange = action(async (e) => {
  stop();
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  if (file.size > 4e6 || !["image/png", "image/jpeg"].includes(file.type))
    throw Error("Choose a PNG or JPEG under 4 MB.");
  await loadScanner();
  let img, text;
  try {
    img = await createImageBitmap(file, { resizeWidth: 1000 });
    text = decode(img, img.width, img.height);
  } catch {
    throw Error("Unreadable image. Try another PNG or JPEG.");
  } finally {
    img?.close();
    canvas.width = canvas.height = 1;
  }
  if (!text)
    throw Error("No QR found. Try the original image or paste its code.");
  await review(text);
});
$("camera").onclick = action(async () => {
  if (stream) return stop();
  const start = ++generation;
  try {
    await loadScanner();
    if (start !== generation) return;
    const media = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false,
    });
    if (start !== generation) {
      media.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = media;
    video.srcObject = media;
    video.hidden = false;
    await video.play();
    if (start !== generation) return;
    $("cameraLabel").textContent = "Stop camera";
    let attempts = 0;
    async function tick() {
      if (start !== generation) return;
      try {
        const text = decode(video, video.videoWidth, video.videoHeight);
        if (text) {
          stop();
          await review(text);
          return;
        }
        if (++attempts > 100)
          throw Error("Scan timed out. Try again or import a QR image.");
        timer = setTimeout(tick, 200);
      } catch (e) {
        stop();
        fail(e);
      }
    }
    tick();
  } catch {
    stop();
    throw Error("Camera unavailable. Allow access or import a QR image.");
  }
});
for (const id of ["write", "scan"])
  $(id).onclick = () => {
    stop();
    $("new").hidden = id === "scan";
    $("import").hidden = id === "write";
    for (const tab of ["write", "scan"])
      $(tab).setAttribute("aria-pressed", String(tab === id));
  };
window.addEventListener("pagehide", stop);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
  else if (vault) render();
});
$("guide").onclick = () => {
  stop();
  show(
    "How to pass a request",
    '<p>Open AEGIS on each device before an outage. Wait for <b>Offline ready</b> and agree on one coordinating desk.</p><p class="step"><b>Site volunteer</b><br>Create one request per item. Show its QR to a courier or the desk.</p><p class="step"><b>Courier</b><br>Scan or import as courier. Save and pass the same QR to the coordinator.</p><p class="step"><b>Coordinator</b><br>Import as coordinator, check the request, then acknowledge it. Return the receipt by courier to the original device.</p><p>Only log delivery after checking it happened. Export CSV to reconcile with your organization’s records. Records stay in this browser until removed or cleared.</p><a href="./training.html">Practice with fictional requests ↗</a>',
  );
};
$("export").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "supply-log.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
async function start() {
  try {
    vault = await openVault();
    rows = vault.rows;
    render();
    $("controls").inert = false;
    setInterval(() => {
      if (
        rows.some(
          (r, i) => $("records").children[i]?.dataset.status !== status(r),
        )
      )
        render();
    }, 30000);
  } catch {
    $("storageError").hidden = false;
  }
}
start();
async function prepareOffline() {
  const indicator = $("net");
  const timeout = setTimeout(() => {
    indicator.textContent = "Cache pending";
    indicator.dataset.error = "";
  }, 20000);
  try {
    const reg = await navigator.serviceWorker.register("./sw.js");
    const worker = reg.installing || reg.waiting || reg.active;
    if (!worker) throw Error();
    if (worker.state !== "activated")
      await new Promise((resolve, reject) => {
        const update = () => {
          if (worker.state === "activated") resolve();
          if (worker.state === "redundant") reject(Error());
        };
        worker.addEventListener("statechange", update);
        update();
      });
    if (!navigator.serviceWorker.controller)
      await new Promise((resolve) =>
        navigator.serviceWorker.addEventListener("controllerchange", resolve, {
          once: true,
        }),
      );
    indicator.textContent = "Offline ready";
    delete indicator.dataset.error;
  } catch {
    indicator.dataset.error = "";
    indicator.textContent = "Cache failed · reconnect and reload";
  } finally {
    clearTimeout(timeout);
  }
}
prepareOffline();

function updateClock() {
  const d = new Date();
  $("clock").dateTime = d.toISOString();
  $("clock").textContent =
    d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }) +
    "  /  " +
    d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) +
    " local";
}
updateClock();
setInterval(updateClock, 10000);
