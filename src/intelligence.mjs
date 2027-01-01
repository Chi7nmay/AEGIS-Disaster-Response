import report from "../models/forecast.json" with { type: "json" };
import geo from "../models/geography.json" with { type: "json" };
import sar from "../models/sar.json" with { type: "json" };
import { forecast } from "./inference.mjs";
import {
  crossingAlternative,
  crossings,
  options,
  fleet,
  route,
  sites,
  plan,
} from "../engine.mjs";
const rows = report.replay,
  $ = (id) => document.getElementById(id);
const fmt = (n) => (n == null ? "—" : n.toFixed(3));
const pct = (n) => (n * 100).toFixed(1) + "%";
const date = (x) => x.time.slice(0, 10);
const layers = {
  none: "Roads only",
  water: "SAR candidates",
  terrain: "Surface height",
  relative: "Relative height",
  slope: "Slope",
  population: "Residents",
  facilities: "Facilities",
};
let pos = rows.findIndex((r) => date(r) === "2025-09-16"),
  layer = "none";
function snapshot() {
  const row = rows[pos],
    time = Date.parse(row.time.replace(" ", "T") + "+05:30");
  const scene = geo.scenes.find((a) => Date.parse(a.time) <= time);
  const age = scene ? (time - Date.parse(scene.time)) / 3600000 : Infinity;
  return { row, scene, age };
}
export function overlay(g) {
  if (layer === "none") return;
  const { scene } = snapshot();
  if (layer === "water") {
    if (!scene) return;
    g.fillStyle = "#ff9746";
    for (const i of scene.pixels)
      g.fillRect(
        ((i % scene.w) * 2406) / scene.w,
        (Math.floor(i / scene.w) * 1557) / scene.h,
        2406 / scene.w,
        1557 / scene.h,
      );
  } else if (layer === "facilities") {
    geo.facilities.forEach(([x, y, k]) => {
      g.fillStyle =
        k === "school" ? "#ffe16b" : k === "police" ? "#c398ff" : "#ff8697";
      g.beginPath();
      g.arc(x, y, 15, 0, 7);
      g.fill();
    });
  } else {
    const vals = geo[layer],
      w = layer === "population" ? 27 : 80,
      h = vals.length / w,
      min = Math.min(...vals),
      span = Math.max(...vals) - min || 1;
    vals.forEach((v, i) => {
      g.fillStyle =
        "hsla(" + (205 - (175 * (v - min)) / span) + ",85%,57%,.46)";
      g.fillRect(
        ((i % w) * 2406) / w,
        (Math.floor(i / w) * 1557) / h,
        2406 / w + 1,
        1557 / h + 1,
      );
    });
  }
}
function legend() {
  if (layer === "none") return "Access unknown · simulated crossings";
  if (layer === "water") return "Orange · possible water, unverified";
  if (layer === "facilities")
    return "OSM · school yellow / health pink / police purple";
  const v = geo[layer];
  return (
    "Blue → amber · " +
    Math.min(...v) +
    " to " +
    Math.max(...v) +
    " " +
    {
      slope: "degrees",
      terrain: "m DSM",
      relative: "m vs water",
      population: "people / sampled cell",
    }[layer]
  );
}
export function summary(s) {
  const { row, scene, age } = snapshot();
  $("stamp").textContent =
    "Archive · " + date(row) + " · Gangapur " + fmt(row.features[0]) + " m";
  $("keyMap").textContent =
    legend() +
    (layer === "water"
      ? scene
        ? " · " + date(scene) + (age > 72 ? " stale" : "")
        : " · no scene"
      : "");
  $("keyMap").hidden = layer === "none" && !s.policy?.risk?.length;
}
function table(headers, body) {
  return (
    "<div class=scroll><table><thead><tr>" +
    headers.map((x) => "<th>" + x + "</th>").join("") +
    "</tr></thead><tbody>" +
    body
      .map(
        (r) => "<tr>" + r.map((x) => "<td>" + x + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
function models() {
  const data = [];
  for (const [h, m] of Object.entries(report.models))
    for (const [k, v] of Object.entries(m.metrics))
      data.push([
        h,
        k,
        fmt(v.validation),
        fmt(v.mae),
        fmt(v.rmse),
        fmt(v.highMAE),
        v.missed + "/" + v.highN,
        v.falseAlerts,
        pct(v.coverage),
      ]);
  return (
    "<h3>Gangapur 1.0 · Godavari reservoir</h3><p>28,646 raw readings · " +
    report.valid +
    " retained. Train 2022–23, select Jan–Aug 2024, calibrate Sep–Dec 2024, test 2025. Lagged levels, recent trends, seasonal phase and delayed IMD rainfall predict changes. The 6-hour rate of change accounts for 46% of the six-hour forest’s split importance. This is not a causal effect. First performance column is validation MAE. Remaining metrics are held out.</p>" +
    table(
      [
        "h",
        "Method",
        "Val",
        "MAE m",
        "RMSE m",
        "High MAE",
        "Miss / high",
        "False",
        "90% band",
      ],
      data,
    ) +
    table(
      ["Lead", "Train", "Validation", "Calibration", "Test"],
      Object.entries(report.models).map(([h, m]) => [h + " h", ...m.counts]),
    ) +
    "<p>High = training 90th percentile, not an official warning threshold. Counts refer to hourly targets. Bands use calibration residuals and under-cover on test data. 12 h and 24 h default to persistence because selected RF lost on test.</p><h3>SAR 1.0 · India holdout</h3><p>36 Sen1Floods11 chips across six events. Boosted trees on VV, VH, contrast and spatial means. Validation on USA, test on India outside this drill. Missing most water means the estimates are unsuitable for emergency use.</p>" +
    table(
      ["Event", "IoU", "Dice", "Precision", "Recall", "FPR", "FNR"],
      [
        ["USA", sar.validation],
        ["India", sar.india],
      ].map(([k, m]) => [
        k,
        ...["iou", "dice", "precision", "recall", "fpr", "fnr"].map((i) =>
          pct(m[i]),
        ),
      ]),
    ) +
    "<button data-a=metrics class=outline>Export model report</button>"
  );
}
export function metrics() {
  return {
    forecast: {
      ...report,
      models: Object.fromEntries(
        Object.entries(report.models).map(([k, { export: _, ...v }]) => [k, v]),
      ),
    },
    sar,
  };
}
const source =
  "<h3>Archive health · historical only</h3><p>No live feed, official alert, verified shelter or confirmed closure. Cache status refers to this browser. No automatic synchronization. Historical layers compiled December 2026 for 73.779–73.802° E, 20.002–20.016° N.</p>" +
  '<p><a target=_blank rel=noopener href="https://nwdp.nwic.gov.in/en/dataset/river-water-level-telemetry-hourly-maharashtra-surface-water-department">Maharashtra SW</a> · Gangapur Dam, 20.05° N 73.6797° E, hourly June 2022–December 2025. Local time assumed. Off map. No downstream flood conversion.</p>' +
  '<p><a target=_blank rel=noopener href="https://imdpune.gov.in/cmpg/Griddata/Rainfall_25_NetCDF.html">IMD Pune</a> · daily 0.25° cell, 2022–25, three calendar days lag. Open-Meteo ERA5 and ERA5-Land are historical reanalysis context. Reporting latency unknown.</p>' +
  "<p>Microsoft Planetary Computer · ten Sentinel-1 RTC scenes, ~10 m. Sen1Floods11 labels differ from local terrain. Water shadows and permanent water can remain. WorldPop India 2024 R2025A · ~100 m residential estimates. Copernicus GLO-30 DSM · ~30 m surface, buildings included. OSM roads and facility centroids · Dec 2026 snapshot, availability unknown.</p>" +
  '<p><a target=_blank rel=noopener href="https://cdn.s3waas.gov.in/s3b3967a0e938dc2a6340e258630febd5a/uploads/2025/01/2025011623.pdf">District plan 2024–25</a> lists Jalalpur, Nashik, Nandur, Manur, Govardhan and Gangapur among exposed places. No village boundaries verified here.</p>';
export function panel(s, t, tab, show, refresh) {
  const { row, scene, age } = snapshot(),
    v = row.features;
  const tabs = ["Replay", "Exposure", "Dispatch", "Models", "Sources"];
  const nav =
    "<div class=bar>" +
    tabs
      .map(
        (x) =>
          '<button class="' +
          (x === tab ? "on" : "") +
          '" data-a="insight:' +
          x +
          '">' +
          x +
          "</button>",
      )
      .join("") +
    "</div>";
  const timeline =
    "<div class=timeline><label>Historical issue · 12:00 IST<select id=day>" +
    rows
      .map(
        (a, i) =>
          '<option value="' +
          i +
          '" ' +
          (i === pos ? "selected" : "") +
          ">" +
          date(a) +
          "</option>",
      )
      .join("") +
    "</select></label><label>Map overlay<select id=layer>" +
    Object.entries(layers)
      .map(
        ([k, x]) =>
          '<option value="' +
          k +
          '" ' +
          (k === layer ? "selected" : "") +
          ">" +
          x +
          "</option>",
      )
      .join("") +
    "</select></label></div>";
  const note = scene
    ? "<p>Sentinel-1 RTC · " +
      scene.time.slice(0, 16) +
      " UTC · " +
      Math.floor(age) +
      " hours before issue" +
      (age > 72 ? " · stale (>72 h)" : "") +
      ". Historical candidates only.</p>"
    : "<p>No prior radar scene in this archive. Coverage unknown.</p>";
  let body = "";
  if (tab === "Replay") {
    const low = Math.min(...rows.map((r) => r.features[0])),
      high = Math.max(...rows.map((r) => r.features[0]));
    body =
      "<h3>Gangapur Dam · " +
      fmt(v[0]) +
      " m</h3><div class=series>" +
      rows
        .map(
          (r, i) =>
            '<button title="' +
            date(r) +
            " · " +
            fmt(r.features[0]) +
            ' m" data-a="day:' +
            i +
            '" style="height:' +
            (10 + (85 * (r.features[0] - low)) / (high - low)) +
            '%" class="' +
            (i === pos ? "chosen" : "") +
            '"></button>',
        )
        .join("") +
      "</div><small>June–September 2025 · 29 available noons, uneven gaps. Select a bar to replay.</small>" +
      table(
        ["Lead", "Method", "Level m", "± m¹", "Later measured m"],
        Object.entries(report.models).map(([h, m], i) => {
          const q = forecast(m, v);
          return [
            h + " h",
            q.name,
            fmt(q.value),
            fmt(q.radius),
            fmt(row.obs[i]),
          ];
        }),
      ) +
      "<small>¹ Nominal 90% bands. Actual coverage varies. Missing targets shown as —. Reservoir stage does not determine road access.</small><p>IMD prior 3-day total ending D−3 · " +
      v[14].toFixed(1) +
      " mm. ERA5 previous 24 h · " +
      row.eraRain.toFixed(1) +
      " mm. ERA5-Land surface soil moisture · " +
      fmt(row.soil) +
      " m³/m³.</p>" +
      note;
  } else if (tab === "Exposure") {
    body =
      note +
      (scene
        ? "<h3>" +
          scene.area.toLocaleString() +
          " m² candidate water</h3><p>Estimated residential overlap · " +
          scene.estimated +
          " person-equivalents from " +
          scene.coverage.toLocaleString() +
          " modeled residents in frame. " +
          scene.sites.length +
          " mapped facility points and " +
          scene.edges.length +
          " road segments intersect the mask.</p><p>Each WorldPop cell contributes its estimated population multiplied by the candidate area fraction. This assumes evenly distributed residents. No current occupancy or rescue demand is observed.</p>"
        : "") +
      "<p class=bad>Experimental · India holdout recall " +
      pct(sar.india.recall) +
      ". No Nashik validation. Mapped water and stream buffers excluded. Unknown error may dominate any estimate.</p>" +
      table(
        ["Scene UTC", "Candidate m²", "Overlap estimate", "Road segments"],
        geo.scenes
          .filter((a) => a.time.slice(0, 10) <= date(row))
          .map((a) => [date(a), a.area, a.estimated, a.edges.length]),
      );
  } else if (tab === "Dispatch") {
    const candidates = t ? options(t, s) : [],
      u = candidates.find((x) => x.r);
    const alt = u ? crossingAlternative(u.node, sites[t.site], s, u.r) : null;
    const basic = u ? route(u.node, sites[t.site], s.closed) : null;
    body =
      note +
      "<p>Hypothetical desk requests · no verified road conditions. Configure a replay, then approve assignments separately in Allocation. Use the same date for both strategies.</p>" +
      table(
        ["Strategy", "Units used", "Distance", "Drive minutes"],
        [true, false].map((g) => {
          const p = plan(s, g);
          const routes = p.set.map(
            ([id, unit]) =>
              options(
                s.items.find((t) => t.id === id),
                s,
              ).find((u) => u.id === unit).r,
          );
          return [
            g ? "Greedy" : "Joint",
            p.set.length + "/3",
            routes.reduce((a, r) => a + r.meters, 0) + " m",
            routes.reduce((a, r) => a + Math.ceil(r.meters / 400), 0),
          ];
        }),
      ) +
      (basic
        ? "<p>" +
          u.name +
          " · shortest " +
          basic.meters +
          " m / configured " +
          u.r.meters +
          " m. " +
          (alt
            ? "If " +
              crossings[alt.h - 1] +
              " is closed, the alternate path is " +
              alt.path.meters +
              " m. Try this change in Crossings."
            : "No distinct crossing alternative found.") +
          "</p>"
        : "<p>No eligible candidate for selection.</p>") +
      fleet
        .map(
          (u, i) =>
            "<label>" +
            u.name +
            " · " +
            ["ambulance", "bus", "van"][i] +
            '<select id="' +
            u.id +
            '">' +
            ["Ready", "Off shift", "Not ready"]
              .map(
                (k, j) =>
                  "<option " +
                  ((j === 1 && s.policy?.off.includes(u.id)) ||
                  (j === 2 && s.policy?.unready.includes(u.id))
                    ? "selected"
                    : "") +
                  ">" +
                  k +
                  "</option>",
              )
              .join("") +
            "</select></label>",
        )
        .join("") +
      "<label class=check><input type=checkbox id=fair " +
      (s.policy?.fair ? "checked" : "") +
      ">Double wait credit up to 40 points</label><label class=check><input type=checkbox id=risk " +
      (!scene || age > 72
        ? "disabled"
        : s.policy?.risk?.length
          ? "checked"
          : "") +
      ">Apply 4× cost on candidate segments (≤72 h only)</label><button class=blue data-a=policy>Apply drill constraints</button>";
  } else body = tab === "Models" ? models() : source;
  show(
    "Flood intelligence",
    nav +
      (tabs.indexOf(tab) < 3 ? timeline : "") +
      body +
      "<button data-a=close class=outline>Return to map</button>",
  );
  if ($("day")) $("day").onchange = (e) => window.act("day:" + e.target.value);
  if ($("layer"))
    $("layer").onchange = (e) => {
      layer = e.target.value;
      refresh();
      $("keyMap").hidden = false;
    };
}
export function selectDay(i) {
  if (!rows[i]) throw Error("Unknown time");
  pos = i;
}
export function policy() {
  const { row, scene, age } = snapshot();
  const units = (k) =>
    fleet.filter((u) => $(u.id).selectedIndex === k).map((u) => u.id);
  return {
    off: units(1),
    unready: units(2),
    fair: $("fair").checked,
    risk: scene && age <= 72 && $("risk").checked ? scene.edges : [],
    day: date(row),
  };
}
export function restore(s) {
  const idx = rows.findIndex((r) => date(r) === s.policy?.day);
  if (idx >= 0) pos = idx;
  if (s.policy?.risk?.length) {
    const { scene, age } = snapshot();
    s.policy.risk = idx >= 0 && age <= 72 && scene ? scene.edges : [];
  }
}
