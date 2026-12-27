import { buildSync } from "esbuild";
import fs from "fs";
import { createRequire } from "module";

const resolve = createRequire(import.meta.url).resolve;
const read = name => fs.readFileSync(resolve("katex/" + name), "utf8");

// srcdoc has an opaque origin. Bundle fonts as data URLs instead of granting network access.
export default () => {
  const css = read("dist/katex.min.css").replace(/src:url\((fonts\/[^)]+\.woff2)\)[^}]+/g, (_, file) => {
    const font = fs.readFileSync(resolve("katex/dist/" + file));
    return "src:url(data:font/woff2;base64," + font.toString("base64") + ') format("woff2")';
  });
  if (/url\((?!data:)/.test(css)) throw new Error("Unexpected external KaTeX asset");
  const entry = resolve("./mathRuntime.js");
  const script = buildSync({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: "iife",
    minify: true,
    target: "es2017",
    banner: { js: "/* " + read("LICENSE") + " */" }
  }).outputFiles[0].text;
  const styles = css + ".katex-display{overflow-x:auto;overflow-y:hidden;padding:.2em 0}";
  return {
    watchFiles: [entry],
    data: "<style>" + styles + "</style><script>" + script.replace(/<\/script/gi, "<\\/script") + "</script>"
  };
};
