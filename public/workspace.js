const $ = (id) => document.getElementById(id);
const city = $("city"),
  panels = ["nashik", "portland", "research"];
const actions = {
  nashik: {
    trials: "[data-a=trials]",
    relay: "[data-a=relay]",
    plan: "[data-a=plan]",
    help: "[data-a=help]",
    settings: "[data-a=settings]",
  },
  portland: { relay: "#relay", plan: "#allocation", help: "#guide" },
};
const desk = () => $(city.value).contentWindow;
const api = () => desk().desk || desk().drill;
let mode = "ops";
function highlight(id) {
  for (const button of document.querySelectorAll("nav button")) {
    button.classList.toggle("active", button.id === id);
    button.setAttribute("aria-pressed", String(button.id === id));
  }
}
function view(next) {
  mode = next;
  const shown = next === "lab" ? "research" : city.value;
  for (const p of panels) $(p).hidden = p !== shown;
  $("settings").hidden = city.value !== "nashik" || next === "lab";
  $("trials").hidden = $("settings").hidden;
  highlight(next);
  sessionStorage.setItem("aegis.workspace", city.value + "/" + next);
  $(shown).contentWindow.dispatchEvent(new Event("resize"));
}
window.drill = {
  close() {
    view("ops");
  },
  map() {
    const result = api().map();
    return result && { ...result, city: city.selectedOptions[0].text };
  },
  compose(data) {
    view("ops");
    api().compose(data);
  },
};
function activate(action) {
  const doc = desk().document;
  const open = doc.querySelector("dialog[open]");
  if (open) {
    const current = document.querySelector("nav button.active")?.id;
    if (current === action && action !== "ops") {
      open.focus();
      return;
    }
    if (
      open.dataset.edited &&
      !confirm("Leave this form and switch views? Unsaved edits will be lost.")
    )
      return;
    if (city.value === "nashik") desk().act("close");
    else open.close();
    if (action === "ops") {
      highlight("ops");
      return;
    }
  }
  if (action === "lab") {
    if (mode === "lab") return;
    view("lab");
    const lab = $("research").contentDocument;
    lab.querySelector("[data-id=terrain]").click();
    lab.getElementById("deskMap").click();
    return;
  }
  if (mode === "lab")
    $("research").contentDocument.querySelector("header a").click();
  view("ops");
  if (action === "ops") return;
  doc.querySelector(actions[city.value][action]).click();
  if (action === "relay" || action === "plan") highlight(action);
}
async function init() {
  const saved = (sessionStorage.getItem("aegis.workspace") || "").split("/");
  if (Object.hasOwn(actions, saved[0])) city.value = saved[0];
  const controls = document.querySelectorAll("header button,select");
  controls.forEach((c) => (c.disabled = true));
  await Promise.all(
    panels.map(
      (p) =>
        new Promise((resolve) => {
          const el = $(p);
          el.onload = resolve;
          el.src = "./" + p + "/";
        }),
    ),
  );
  for (const name of Object.keys(actions)) {
    const dialog = $(name).contentDocument.querySelector("dialog");
    dialog.addEventListener("input", (e) => {
      if (e.target.closest("form") && !e.target.readOnly)
        dialog.dataset.edited = "yes";
    });
    new MutationObserver(() => {
      if (!dialog.open) delete dialog.dataset.edited;
      if (city.value !== name) return;
      city.disabled = dialog.open;
      if (!dialog.open) highlight(mode);
    }).observe(dialog, { attributes: true, attributeFilter: ["open"] });
  }
  controls.forEach((c) => (c.disabled = false));
  for (const b of document.querySelectorAll("header button"))
    b.onclick = () => activate(b.id);
  city.onchange = () => activate("ops");
  activate(saved[1] === "lab" ? "lab" : "ops");
}
init().catch(() => {
  $("status").textContent = "Load failed · reload";
});
if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("./sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      $("status").textContent = "Offline ready";
    })
    .catch(() => {
      $("status").textContent = "Cache unavailable";
    });
}
