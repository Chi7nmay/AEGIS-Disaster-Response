import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const out = "dist/";
fs.mkdirSync(out, { recursive: true });
for (const cwd of [".", "portland"])
  execFileSync(process.execPath, ["build.mjs"], { cwd });
const files = ["index.html", "workspace.js", "inter.woff2"];
for (const file of files)
  fs.copyFileSync(file === "inter.woff2" ? "public/" + file : file, out + file);
for (const [name, path, css] of [
  [
    "nashik",
    "public",
    "main{height:max(540px,calc(100dvh - 184px))}@media(max-width:1000px){main{height:auto}}",
  ],
  [
    "portland",
    "portland/public",
    "@media(min-width:801px){main{height:100dvh}}",
  ],
  ["research", "portland/public/research", ""],
]) {
  fs.mkdirSync(out + name, { recursive: true });
  const html = fs.readFileSync(path + "/index.html", "utf8");
  fs.writeFileSync(
    out + name + "/index.html",
    html.replace(
      "</style>",
      () => "header{display:none!important}" + css + "</style>",
    ),
  );
  files.push(name + "/");
}
const hash = createHash("sha256");
for (const f of files)
  hash.update(fs.readFileSync(out + f + (f.endsWith("/") ? "index.html" : "")));
fs.writeFileSync(
  out + "sw.js",
  'const version="' +
    hash.digest("hex") +
    '", files=' +
    JSON.stringify(files) +
    ";\n" +
    fs.readFileSync("cache.js", "utf8"),
);
