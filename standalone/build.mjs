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
const version = Date.now();
fs.writeFileSync(
  "public/sw.js",
  read("worker.js").replace("BUILD_ID", String(version)),
);
