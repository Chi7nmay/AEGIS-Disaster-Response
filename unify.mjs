import { build } from "esbuild";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const out = "public/";
fs.mkdirSync(out, { recursive: true });
for (const cwd of [".", "portland"])
  execFileSync(process.execPath, ["build.mjs"], { cwd });
const files = [
  "index.html",
  "training.html",
  "supply.css",
  "mono.woff2",
  "handoff.svg",
  "workspace.js",
  "inter.woff2",
  "manifest.webmanifest",
  "icon.svg",
  "THIRD-PARTY.txt",
];
for (const file of files) fs.copyFileSync(file, out + file);
const result = await build({
  entryPoints: ["src/supply.mjs"],
  format: "esm",
  splitting: true,
  metafile: true,
  outdir: out,
  chunkNames: "supply-[name]",
  bundle: true,
  minify: true,
});
files.push(
  ...Object.keys(result.metafile.outputs).map((file) => file.slice(out.length)),
);
for (const [name, path, css] of [
  [
    "nashik",
    "public/nashik",
    "main{height:max(540px,calc(100dvh - 220px))}@media(max-width:1000px){main{height:auto}}",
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
      () =>
        ":root:not(.standalone) header{display:none!important}" +
        css +
        fs.readFileSync("workspace.css", "utf8") +
        fs.readFileSync(name + ".css", "utf8") +
        "</style>",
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
