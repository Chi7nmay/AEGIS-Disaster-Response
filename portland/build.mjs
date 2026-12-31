import { createHash } from "node:crypto";
import fs from "node:fs";
import { build } from "esbuild";
const read = (f) => fs.readFileSync(f, "utf8");
const font = (f) =>
  fs.readFileSync("node_modules/@fontsource" + f).toString("base64");
const js = (
  await build({
    entryPoints: ["app.js"],
    bundle: true,
    minify: true,
    write: false,
  })
).outputFiles[0].text;
const css = read("style.css")
  .replace(
    "INTERFONT",
    font("-variable/inter/files/inter-latin-wght-normal.woff2"),
  )
  .replace(
    "MONOFONT",
    font("/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2"),
  );
const page = read("page.html")
  .replace("/*STYLE*/", () => css)
  .replace("/*SCRIPT*/", () => js.replaceAll("</script", "<\\/script"));
const licenses = read("THIRD-PARTY.txt").replaceAll("--", "—");
fs.writeFileSync(
  "public/index.html",
  page +
    "\n<!-- Portland map data derived from OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright . Data embedded in the application.\n" +
    licenses +
    "\n-->",
);
fs.writeFileSync(
  "public/research/index.html",
  read("lab.html").replace("__FLOW__", read("flow.json")),
);
const version = Date.now();
fs.writeFileSync(
  "public/sw.js",
  read("worker.js").replace("BUILD_ID", String(version)),
);

// Limit executable content to the exact bundled application and the local worker.
for (const name of ["public/index.html", "public/research/index.html"]) {
  const html = read(name);
  const script = html.split("<script>")[1].split("</script>")[0];
  const hash = createHash("sha256").update(script).digest("base64");
  const policy = `default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; font-src data:; img-src blob: data: 'self'; media-src blob:; frame-src 'self'; worker-src 'self'; connect-src 'self' https://api.weather.gov; base-uri 'none'; form-action 'none'; object-src 'none'`;
  fs.writeFileSync(
    name,
    html.replace(
      "<head>",
      `<head><meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="referrer" content="no-referrer">`,
    ),
  );
}
