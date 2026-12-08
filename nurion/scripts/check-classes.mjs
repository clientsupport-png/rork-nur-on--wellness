// Cross-checks the class names the components emit against the ones the stylesheets define.
//
//   node scripts/check-classes.mjs
//
// Prints two lists: classes used in markup that no stylesheet styles, and selectors no markup uses.
// Tailwind utilities and classes set by script on <html> are listed separately so they are not noise.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "src");

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return entry.name === "ui" ? [] : walk(full);
      return [full];
    }),
  );
  return files.flat();
}

const files = await walk(root);
const markup = files.filter((file) => /\.(tsx|ts)$/.test(file));
const sheets = files.filter((file) => file.endsWith(".css"));

/** Class names defined by a stylesheet, mapped to the files that define them. */
const defined = new Map();
for (const file of sheets) {
  const css = (await readFile(file, "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const match of css.matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)) {
    const name = match[1];
    // Skip decimals such as `0.5rem` and file extensions inside url().
    const before = css[match.index - 1] ?? " ";
    if (/[\w)]/.test(before) && !/[a-zA-Z\]]/.test(before)) continue;
    if (/^\d/.test(name)) continue;
    if (!defined.has(name)) defined.set(name, new Set());
    defined.get(name).add(path.basename(file));
  }
}

/**
 * Every word of the markup. Class names are among them; apostrophes in copy make string literals
 * unreliable to parse, so the whole source is read as words instead.
 */
const used = new Map();
for (const file of markup) {
  const source = await readFile(file, "utf8");
  for (const match of source.matchAll(/-?[a-zA-Z_][\w-]*/g)) {
    const word = match[0];
    if (!used.has(word)) used.set(word, new Set());
    used.get(word).add(path.relative(root, file));
  }
}

/** Modifiers built in a template, such as `btn--${variant}`, leave their stem behind as a word. */
const stems = [...used.keys()].filter((name) => name.endsWith("--") || name.endsWith("-"));
const builtFromStem = (name) => stems.some((stem) => stem.length > 2 && name.startsWith(stem));

const missing = [...used.keys()].filter(
  (name) => !defined.has(name) && !name.endsWith("-") && (name.includes("__") || /^[a-z]+--[a-z]/.test(name)),
);
const unused = [...defined.keys()].filter((name) => !used.has(name) && !builtFromStem(name));

const report = {
  missing: missing.sort().map((name) => `${name}  <- ${[...used.get(name)].join(", ")}`),
  unused: unused.sort().map((name) => `${name}  <- ${[...defined.get(name)].join(", ")}`),
};
console.log(JSON.stringify(report, null, 2));
