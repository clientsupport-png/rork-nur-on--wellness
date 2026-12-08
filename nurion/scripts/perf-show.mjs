// One line for each report written by perf.mjs, so two runs can be read side by side.
//
//   node scripts/perf.mjs <url> --scenario scroll --gl stub --throttle 4 > before.json
//   node scripts/perf-show.mjs before.json after.json
//
// TOP=1 also prints where the time went and the long tasks.
import { readFileSync } from "node:fs";

for (const file of process.argv.slice(2)) {
  let r;
  try { r = JSON.parse(readFileSync(file, "utf8")); } catch (error) { console.log(file, "unreadable:", readFileSync(file, "utf8").slice(0, 400)); continue; }
  const m = r.mainPerFrameMs ?? {};
  const f = r.frameTaskMs ?? {};
  console.log(`${file.split("/").pop().replace(".json", "").padEnd(26)} frames=${r.frames} main/frame=${m.total} [script ${m.script} style ${m.style} layout ${m.layout} paint ${m.paint} other ${m.other}] task p50=${f.p50} p95=${f.p95} p99=${f.p99} max=${f.max} >8ms=${f.over8} >16ms=${f.over16} styleEls=${r.styleElementsPerFrame} forced=${r.forced?.count} gaps p95=${r.gapMs?.p95} missed=${r.gapMs?.missed} fps=${r.rafFps} to=${r.scrolledTo ?? ""} water=${r.water}${r.readyAfterMs ? ` ready=${r.readyAfterMs} blocking=${r.blockingMs} longest=${r.longestTaskMs}` : ""}${r.console?.length || r.pageErrors?.length ? ` ERR ${JSON.stringify([r.console, r.pageErrors]).slice(0, 300)}` : ""}`);
  if (process.env.TOP) console.log("   top:", JSON.stringify(r.topSelfMs), "\n   long:", JSON.stringify(r.longCalls), JSON.stringify(r.longTasks));
}
