// Measures the headline strings in the site's typefaces, in em, so the fluid type sizes in
// src/styles/*.css can be set to fit their containers. The faces are the brand deck's: DM Serif Display
// (upright and italic) for headings, Instrument Sans for everything else. Run from the app folder:
//   node scripts/measure-type.mjs
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const playwrightPath = process.env.PLAYWRIGHT_PATH ?? "/usr/local/lib/node_modules/playwright/index.mjs";
const { chromium } = await import(playwrightPath);

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const font = (file) => `data:font/woff2;base64,${readFileSync(resolve(root, "node_modules", file)).toString("base64")}`;

const faces = [
  {
    family: "DM Serif Display",
    style: "normal",
    weight: "400",
    src: font("@fontsource/dm-serif-display/files/dm-serif-display-latin-400-normal.woff2"),
  },
  {
    family: "DM Serif Display",
    style: "italic",
    weight: "400",
    src: font("@fontsource/dm-serif-display/files/dm-serif-display-latin-400-italic.woff2"),
  },
  {
    family: "Instrument Sans",
    style: "normal",
    weight: "400 700",
    src: font("@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2"),
  },
];

// [name in the report, family, style, weight, strings]. First lines of headings are upright, second lines italic.
const samples = [
  ["display", "DM Serif Display", "normal", "400", ["The Beauty of", "Beauty and wellbeing", "Three doors", "An hour that", "Care that", "Considered Care,", "Expert hands.", "Begin with a", "Come Back", "Wholeness", "Individuality", "Renewal", "Thoughtfulness", "Move", "Pause", "Expert Care", "Arrive", "Reset", "Experience", "Return", "Practitioners and Real Results", "This page can't be found.", "01", "02", "03", "04", "404", "H", "x", " "]],
  ["display italic", "DM Serif Display", "italic", "400", ["Feeling Well.", "belong together.", "into NURION.", "belongs to you.", "understands you.", "Personal to You.", "Human understanding.", "conversation.", "to Yourself.", "Wholeness", "Individuality", "Renewal", "H", "x"]],
  ["sans", "Instrument Sans", "normal", "400", ["A more considered way to look after yourself.", "Everything connects; nothing is oversold.", "H", "x"]],
  ["sans label", "Instrument Sans", "normal", "500", ["EXPLORE THE EXPERIENCE", "BOOK A CONSULTATION", "BEGIN YOUR NURION EXPERIENCE", "BEAUTY & LONGEVITY LOUNGE", "THE NURION HOUR"]],
];

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent("<!doctype html><html><body></body></html>");

const result = await page.evaluate(
  async ({ faces, samples }) => {
    for (const face of faces) {
      const loaded = new FontFace(face.family, `url(${face.src})`, { style: face.style, weight: face.weight });
      await loaded.load();
      document.fonts.add(loaded);
    }
    const context = document.createElement("canvas").getContext("2d");
    const size = 1000;
    const out = {};
    for (const [name, family, style, weight, strings] of samples) {
      context.font = `${style} ${weight} ${size}px "${family}"`;
      out[name] = {};
      for (const text of strings) {
        const m = context.measureText(text);
        out[name][text] = {
          advance: +(m.width / size).toFixed(3),
          inkAscent: +(m.actualBoundingBoxAscent / size).toFixed(3),
          inkDescent: +(m.actualBoundingBoxDescent / size).toFixed(3),
        };
      }
      const m = context.measureText("Hxgy");
      out[name].__font = {
        fontAscent: +(m.fontBoundingBoxAscent / size).toFixed(3),
        fontDescent: +(m.fontBoundingBoxDescent / size).toFixed(3),
      };
    }
    return out;
  },
  { faces, samples },
);

console.log(JSON.stringify(result, null, 1));
await browser.close();
