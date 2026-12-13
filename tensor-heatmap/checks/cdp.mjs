// Shared harness: a static server for the built Netron web app ($MODJOLT_BUILD/web) plus test models,
// and headless Chrome driven over the DevTools protocol. Requests to any other host are refused.
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const findChrome = () => {
  const found = [
    process.env.CHROME,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  ].filter(Boolean).find((c) => fs.existsSync(c));
  if (!found) throw new Error("no Chrome/Chromium found; set CHROME");
  return found;
};

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".png": "image/png", ".ico": "image/x-icon", ".onnx": "application/octet-stream" };

// models: { "fixture.onnx": Buffer, ... } served under /models/
export async function start({ root, models, width = 1280, height = 860, scale = 1 }) {
  if (!fs.existsSync(path.join(root, "index.html"))) throw new Error(`no built web app at ${root} (run the build first)`);
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.startsWith("/models/") && models[p.slice(8)]) {
      res.writeHead(200, { "content-type": "application/octet-stream" });
      return res.end(models[p.slice(8)]);
    }
    const file = path.join(root, path.normalize(p === "/" ? "/index.html" : p));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const origin = `http://127.0.0.1:${server.address().port}`;

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "heatmap-chrome-"));
  const chrome = spawn(findChrome(), [
    // --no-sandbox: the check already runs inside the operating-system sandbox
    "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter", "--disable-breakpad",
    "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking",
    "--disable-sync", "--hide-scrollbars", `--force-device-scale-factor=${scale}`, `--window-size=${width},${height}`,
    `--user-data-dir=${profile}`, "--remote-debugging-port=0", "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"] });
  let chromeErr = "";
  chrome.stderr.on("data", (d) => (chromeErr += d));
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    try { chrome.kill("SIGKILL"); } catch {}
    try { server.close(); } catch {}
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  };
  process.on("exit", close);

  let port;
  for (let i = 0; i < 300 && !port; i++) {
    const f = path.join(profile, "DevToolsActivePort");
    if (fs.existsSync(f)) port = fs.readFileSync(f, "utf8").split("\n")[0].trim() || undefined;
    if (!port) await sleep(100);
  }
  if (!port) { close(); throw new Error(`Chrome did not start: ${chromeErr.slice(-500)}`); }
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const target = targets.find((t) => t.type === "page");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let nextId = 1;
  const pending = new Map();
  const handlers = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    } else if (msg.method) {
      for (const h of handlers) h(msg);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`no answer from Chrome to ${method}`)); }, 30_000);
    pending.set(id, { resolve: (v) => { clearTimeout(timer); resolve(v); }, reject: (e) => { clearTimeout(timer); reject(e); } });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const errors = [];
  handlers.push((msg) => {
    if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text);
    if (msg.method === "Fetch.requestPaused") {
      const { requestId, request } = msg.params;
      if (request.url.startsWith(origin + "/")) send("Fetch.continueRequest", { requestId }).catch(() => {});
      else send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" }).catch(() => {});
    }
  });
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Network.enable");
  await send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }, { name: "prefers-reduced-motion", value: "reduce" }] });
  // Netron's own first-run message (anonymous usage reporting) is answered as already seen; every
  // request to another host is refused above, so nothing leaves this machine.
  await send("Network.setCookie", { name: "consent", value: "1", url: origin });

  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`page error: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
    return r.result.value;
  };
  const waitFor = async (expression, what, ms = 30_000) => {
    const end = Date.now() + ms;
    for (;;) {
      let ok = false;
      try { ok = await evaluate(`!!(${expression})`); } catch {}
      if (ok) return;
      if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
      await sleep(100);
    }
  };
  const click = async (x, y) => {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  };
  // Clicks the centre of the element the expression returns (must be visible and not covered).
  const clickElement = async (expression, what) => {
    await waitFor(expression, what);
    const box = await evaluate(`(() => { const e = (${expression}); e.scrollIntoView({ block: "nearest" });
      const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const hit = document.elementFromPoint(x, y);
      return { x, y, ok: r.width > 0 && r.height > 0 && !!hit && (hit === e || e.contains(hit) || hit.contains(e)) }; })()`);
    if (!box.ok) throw new Error(`${what} is not visible or is covered`);
    await click(box.x, box.y);
  };
  const open = async (model) => {
    errors.length = 0;
    await send("Page.navigate", { url: `${origin}/index.html?url=${encodeURIComponent(`${origin}/models/${model}`)}` });
    await waitFor(`document.body.classList.contains("default") && document.querySelector("#canvas .node")`, `${model} to render`, 60_000);
    await sleep(300);
  };
  const screenshot = async (file, clip) => {
    const r = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
    fs.writeFileSync(file, Buffer.from(r.data, "base64"));
  };
  return { origin, send, evaluate, waitFor, click, clickElement, open, screenshot, errors, close };
}
