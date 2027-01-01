import fs from "node:fs";
import { build } from "esbuild";

const read = (p) => fs.readFileSync(p, "utf8");
const js = (
  await build({
    entryPoints: ["app.mjs"],
    bundle: true,
    write: false,
    minify: true,
    legalComments: "none",
  })
).outputFiles[0].text;
const css = read("style.css").replace(
  "inter.woff2",
  "data:font/woff2;base64," +
    fs.readFileSync("inter.woff2").toString("base64"),
);
const html = read("page.html")
  .replace("/*CSS*/", () => css)
  .replace("/*JS*/", () => js.replaceAll("</script", "<\\/script"));
fs.mkdirSync("public/nashik", { recursive: true });
fs.writeFileSync("public/nashik/index.html", html);
