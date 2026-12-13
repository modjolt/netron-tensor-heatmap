// Drives the built Netron web app ($MODJOLT_BUILD/web) in headless Chrome with small ONNX models
// (checks/fixture.onnx, and demo.onnx written by models.mjs) and reads what a person sees.
//
//   node heatmap.mjs shown      selecting a weight in the graph and opening its values in the Tensor
//                               Properties sidebar shows a heatmap under the values: the right grid,
//                               the min and max cells in the scale's end colours, the legend's min and
//                               max, 1D as a strip, rank 4 as dim 0 x the rest, large ones downsampled (proof)
//   node heatmap.mjs unchanged  the graph, the Node Properties sidebar and the Tensor Properties sidebar
//                               (values text included; the heatmap block taken out) equal stock v9.4.0,
//                               as recorded in stock-dom.json                                     (guard)
//   node heatmap.mjs record     writes stock-dom.json (run on stock only)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { start, sleep } from "./cdp.mjs";
import { fixture, demo } from "./models.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const mode = process.argv[2];
if (!["shown", "unchanged", "record"].includes(mode)) {
  console.error("usage: node heatmap.mjs shown|unchanged|record");
  process.exit(2);
}
const ROOT = path.join(process.env.MODJOLT_BUILD || process.env.APEX_BUILD || "", "web");
const BASELINE = path.join(HERE, "stock-dom.json");

const committed = fs.readFileSync(path.join(HERE, "fixture.onnx"));
if (!committed.equals(fixture())) {
  console.error("FAIL: checks/fixture.onnx differs from what models.mjs writes");
  process.exit(1);
}

let b;
const fail = (msg) => { console.error(`FAIL: ${msg}`); try { b?.close(); } catch {} process.exit(1); };
process.on("unhandledRejection", (e) => fail(String(e?.stack || e)));
setTimeout(() => fail("timed out"), 400_000);

b = await start({ root: ROOT, models: { "fixture.onnx": committed, "demo.onnx": demo() } });

// --- steps a person takes ---------------------------------------------------------------------
const argument = (node, name) =>
  `[...document.querySelectorAll("#node-name-${node} .node-argument")].find((g) => g.querySelector("tspan")?.textContent === ${JSON.stringify(name)})`;
const SIDEBAR_TITLE = `document.querySelector("#sidebar-title")?.textContent`;
const VALUE_ENTRY = `[...document.querySelectorAll("#sidebar-content .sidebar-item")].find((e) => e.querySelector(".sidebar-item-name input")?.value === "value")`;

// Clicks the weight's row in the graph node, then the value button in Tensor Properties.
async function openValues(node, name) {
  await b.clickElement(argument(node, name), `the ${name} row of node ${node}`);
  await b.waitFor(`${SIDEBAR_TITLE} === "Tensor Properties" && ${VALUE_ENTRY}`, `Tensor Properties for ${name}`);
  await b.clickElement(`${VALUE_ENTRY}.querySelector(".sidebar-item-value-button")`, `the value button of ${name}`);
  await b.waitFor(`(${VALUE_ENTRY}).querySelector("pre") && !(${VALUE_ENTRY}).querySelector("pre").textContent.includes("\\u23F3")`, `the values of ${name}`);
  await sleep(300);
}

// Everything under the values text: the heatmap a person sees (canvas grid, label, legend).
const readHeatmap = () => b.evaluate(`(() => {
  const entry = ${VALUE_ENTRY};
  const pre = entry.querySelector("pre");
  const after = [];
  for (let n = pre.nextSibling; n; n = n.nextSibling) after.push(n);
  const canvases = after.flatMap((n) => n.nodeType === 1 ? [...(n.matches("canvas") ? [n] : []), ...n.querySelectorAll("canvas")] : []);
  const grid = canvases.find((c) => c.getAttribute("role") === "img");
  if (!grid) return { found: false, text: after.map((n) => n.textContent).join(" ").trim() };
  const legendBar = canvases.find((c) => c !== grid);
  const px = (c, x, y) => [...c.getContext("2d").getImageData(x, y, 1, 1).data];
  const r = grid.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  const sidebar = document.querySelector("#sidebar").getBoundingClientRect();
  const lines = after.map((n) => n.innerText || n.textContent).join("\\n").split("\\n").map((s) => s.trim()).filter(Boolean);
  return {
    found: true, width: grid.width, height: grid.height,
    shownWidth: Math.round(r.width), shownHeight: Math.round(r.height),
    visible: r.width >= grid.width && r.height >= Math.min(grid.height, 8) && hit === grid && r.left >= sidebar.left && r.right <= sidebar.right,
    pixels: Array.from({ length: grid.height }, (_, y) => Array.from({ length: grid.width }, (_, x) => px(grid, x, y))),
    legendEnds: legendBar ? [px(legendBar, 0, 0), px(legendBar, legendBar.width - 1, 0)] : null,
    label: grid.getAttribute("aria-label"),
    lines,
    valuesText: pre.textContent,
  };
})()`);
// The grid pixels can be large for the downsampled case: read only what we need there.
const readGridSize = () => b.evaluate(`(() => {
  const entry = ${VALUE_ENTRY};
  const grid = entry.querySelector("canvas[role=img]");
  if (!grid) return null;
  return { width: grid.width, height: grid.height, lines: (grid.parentNode.innerText || "").split("\\n").map((s) => s.trim()).filter(Boolean) };
})()`);

// --- proof ---------------------------------------------------------------------------------------
const LOW = [68, 1, 84, 255];      // viridis(0)  #440154
const HIGH = [253, 231, 37, 255];  // viridis(1)  #fde725
const same = (a, b, tol = 0) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= tol);
const fmt = (p) => `rgba(${p.join(",")})`;

async function proof() {
  const problems = [];
  const expect = (ok, msg) => { if (!ok) problems.push(msg); };

  await b.open("fixture.onnx");
  // W: 4 x 4, min -2 at row 0 col 1, max 3 at row 2 col 1
  await openValues("gemm", "B");
  let h = await readHeatmap();
  if (!h.found) fail(`fixture W: no heatmap under the values in Tensor Properties (after the values: "${h.text}")`);
  expect(h.width === 4 && h.height === 4, `fixture W: heatmap grid is ${h.width} x ${h.height}, expected 4 x 4`);
  expect(h.visible, `fixture W: heatmap canvas not fully visible in the sidebar (${h.shownWidth} x ${h.shownHeight} px)`);
  if (h.width === 4 && h.height === 4) {
    expect(same(h.pixels[0][1], LOW), `fixture W: min cell (row 0, col 1) is ${fmt(h.pixels[0][1])}, expected the scale's low end ${fmt(LOW)}`);
    expect(same(h.pixels[2][1], HIGH), `fixture W: max cell (row 2, col 1) is ${fmt(h.pixels[2][1])}, expected the scale's high end ${fmt(HIGH)}`);
    // value 1.5 at row 1 col 0 vs -2 at row 0 col 1: orientation (not transposed); 0 at row 0 col 3 is 40% of the scale
    expect(same(h.pixels[1][0], [68, 191, 112, 255], 3), `fixture W: cell (row 1, col 0) = 1.5 is ${fmt(h.pixels[1][0])}, expected about viridis(0.7) rgba(68,191,112,255)`);
    expect(same(h.pixels[0][3], [42, 120, 142, 255], 3), `fixture W: cell (row 0, col 3) = 0 is ${fmt(h.pixels[0][3])}, expected about viridis(0.4) rgba(42,120,142,255)`);
    const others = h.pixels.flat().filter((p, i) => i !== 1 && i !== 9);
    expect(others.every((p) => !same(p, LOW) && !same(p, HIGH)), "fixture W: a cell other than the min and max has an end colour");
  }
  expect(h.legendEnds && same(h.legendEnds[0], LOW) && same(h.legendEnds[1], HIGH), `fixture W: legend bar ends are ${h.legendEnds?.map(fmt).join(" / ")}, expected ${fmt(LOW)} / ${fmt(HIGH)}`);
  expect(JSON.stringify(h.lines) === JSON.stringify(["heatmap: 4 × 4 (rows × columns)", "-2", "3"]),
    `fixture W: heatmap text is ${JSON.stringify(h.lines)}, expected ["heatmap: 4 × 4 (rows × columns)","-2","3"]`);
  expect(/\[\s*\[\s*0\.5,\s*-2,/.test(h.valuesText), "fixture W: the values text is no longer the plain values");

  // b: 1D strip, min -0.25 at index 1, max 1 at index 3
  await openValues("gemm", "C");
  h = await readHeatmap();
  if (!h.found) fail(`fixture b: no heatmap under the values (after the values: "${h.text}")`);
  expect(h.width === 4 && h.height === 1, `fixture b: strip is ${h.width} x ${h.height}, expected 4 x 1`);
  expect(h.visible, "fixture b: strip not fully visible in the sidebar");
  if (h.height === 1) {
    expect(same(h.pixels[0][1], LOW) && same(h.pixels[0][3], HIGH), `fixture b: strip ends are ${fmt(h.pixels[0][1])} / ${fmt(h.pixels[0][3])}`);
  }
  expect(JSON.stringify(h.lines) === JSON.stringify(["heatmap: 1 × 4 (one row)", "-0.25", "1"]),
    `fixture b: heatmap text is ${JSON.stringify(h.lines)}`);

  // demo model: rank 4 flattened, and a large matrix downsampled
  await b.open("demo.onnx");
  await openValues("conv1", "W");
  let g = await readGridSize();
  expect(g && g.width === 25 && g.height === 8, `demo conv1.weight [8,1,5,5]: grid ${g?.width} x ${g?.height}, expected 25 x 8`);
  expect(g && g.lines[0] === "heatmap: 8 × 25 (dim 0 × dims 1–3 flattened)", `demo conv1.weight: label ${JSON.stringify(g?.lines[0])}`);
  await openValues("fc1", "B");
  g = await readGridSize();
  expect(g && g.width === 200 && g.height === 160, `demo fc1.weight [320,600]: grid ${g?.width} x ${g?.height}, expected 200 x 160`);
  expect(g && g.lines[0] === "heatmap: 320 × 600 (rows × columns), downsampled to 160 × 200 (mean of 2 × 3 blocks)",
    `demo fc1.weight: label ${JSON.stringify(g?.lines[0])}`);

  expect(b.errors.length === 0, `page errors: ${b.errors.join(" | ")}`);
  if (problems.length) fail(problems.join("\n      "));
  console.log("PASS: heatmaps under the values: fixture W 4 x 4 with min/max cells at the scale ends and legend -2 / 3; b as a 1 x 4 strip; conv1.weight 8 x 25 flattened; fc1.weight downsampled to 160 x 200");
}

// --- guard ---------------------------------------------------------------------------------------
async function snapshots() {
  const out = {};
  const sidebar = () => b.evaluate(`(() => {
    const c = document.querySelector("#sidebar-content").cloneNode(true);
    for (const e of c.querySelectorAll(".sidebar-item-value-heatmap")) e.remove();
    return document.querySelector("#sidebar-title").textContent + "\\n" + c.outerHTML;
  })()`);
  await b.open("fixture.onnx");
  out["graph"] = await b.evaluate(`document.querySelector("#canvas").outerHTML`);
  await b.clickElement(`document.querySelector("#node-name-gemm .node-item-type")`, "the Gemm node");
  await b.waitFor(`${SIDEBAR_TITLE} === "Node Properties"`, "Node Properties");
  await sleep(300);
  out["node-sidebar"] = await sidebar();
  await openValues("gemm", "B");
  out["tensor-sidebar-W"] = await sidebar();
  out["values-text-W"] = await b.evaluate(`(${VALUE_ENTRY}).querySelector("pre").textContent`);
  out["graph-W-selected"] = await b.evaluate(`document.querySelector("#canvas").outerHTML`);
  await openValues("gemm", "C");
  out["tensor-sidebar-b"] = await sidebar();
  out["values-text-b"] = await b.evaluate(`(${VALUE_ENTRY}).querySelector("pre").textContent`);
  if (b.errors.length) fail(`page errors: ${b.errors.join(" | ")}`);
  return out;
}

if (mode === "shown") {
  await proof();
} else if (mode === "record") {
  const snap = await snapshots();
  fs.writeFileSync(BASELINE, JSON.stringify(snap, null, 1) + "\n");
  console.log(`recorded ${Object.keys(snap).length} snapshots to stock-dom.json`);
} else {
  const base = JSON.parse(fs.readFileSync(BASELINE, "utf8"));
  const snap = await snapshots();
  const diff = Object.keys(base).filter((k) => base[k] !== snap[k]);
  if (diff.length || Object.keys(snap).length !== Object.keys(base).length) {
    for (const k of diff) {
      const a = base[k] || "", c = snap[k] || "";
      let i = 0; while (i < a.length && a[i] === c[i]) i++;
      console.error(`${k} differs at ${i}:\n  stock: ${a.slice(Math.max(0, i - 80), i + 160)}\n  now:   ${c.slice(Math.max(0, i - 80), i + 160)}`);
    }
    fail(`not as stock: ${diff.join(", ")}`);
  }
  console.log(`PASS: ${Object.keys(base).length} snapshots equal stock (graph, node sidebar, tensor sidebars, values text)`);
}
b.close();
process.exit(0);
