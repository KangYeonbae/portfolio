// node doors.mjs width height out [reduce|fail] : records the entrance of the real /explore as frames (screencast) -> out-000.jpg ... with ms since the doors began to open
import { spawn } from "node:child_process"; import { writeFile, mkdtemp } from "node:fs/promises"; import { tmpdir } from "node:os"; import { join } from "node:path";
const [W, H, out, mode] = [+process.argv[2], +process.argv[3], process.argv[4], process.argv[5]], port = 9400 + (W % 400) + (mode ? mode.length : 0);
const dir = await mkdtemp(join(tmpdir(), "door-")), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--user-data-dir=${dir}`, `--remote-debugging-port=${port}`, "--use-angle=d3d11", `--window-size=${W},${H}`, "about:blank"]);
let page; for (let i = 0; i < 60 && !page; i++) { await sleep(200); try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"); } catch {} }
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0; const w = new Map(), errors = [], frames = [];
const cmd = (method, params = {}) => new Promise((r) => { w.set(++id, (m) => r(m.result)); ws.send(JSON.stringify({ id, method, params })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data);
  if (m.method === "Page.screencastFrame") { frames.push([m.params.metadata.timestamp * 1000, m.params.data]); cmd("Page.screencastFrameAck", { sessionId: m.params.sessionId }); }
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description?.slice(0, 160)); if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(String(m.params.args[0]?.value).slice(0, 160)); w.get(m.id)?.(m); };
const js = async (expression) => (await cmd("Runtime.evaluate", { expression, returnByValue: true })).result.value;
const shot = async (n) => writeFile(`${out}-${n}.png`, Buffer.from((await cmd("Page.captureScreenshot")).data, "base64"));
try {
  await cmd("Runtime.enable"); await cmd("Network.enable"); await cmd("Page.enable");
  await cmd("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: W < 500 });
  if (mode === "reduce") await cmd("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  if (mode === "fail") await cmd("Network.setBlockedURLs", { urls: ["*gallery-visitor.glb*"] });
  await cmd("Page.addScriptToEvaluateOnNewDocument", { source: `new MutationObserver(()=>{const d=document.querySelector('[data-doors="opening"]');if(d&&!window.__open)window.__open=Date.now();if(window.__open&&!d&&!window.__gone)window.__gone=Date.now()}).observe(document,{subtree:true,childList:true,attributes:true})` });
  const t = Date.now(); await cmd("Page.navigate", { url: "http://localhost:3111/explore" }); await sleep(1500); await shot("closed");
  console.log(W, mode ?? "", "closed inert", await js(`document.querySelectorAll('[inert]').length`));
  await cmd("Page.startScreencast", { format: "jpeg", quality: 70, everyNthFrame: 1 });
  while (!(mode === "fail" ? !(await js(`!!document.querySelector('[data-doors]')`)) : await js("!!window.__gone"))) { if (Date.now() - t > 60000) throw new Error("doors never went away"); await sleep(100); }
  await sleep(400); await cmd("Page.stopScreencast"); const open = await js("window.__open"), gone = await js("window.__gone");
  console.log(W, mode ?? "", "opened after", open - t, "ms, took", gone - open, "inert left", await js(`document.querySelectorAll('[inert]').length`), "overflow", await js("document.documentElement.scrollWidth-innerWidth"));
  const during = frames.filter(([s]) => s >= open - 50 && s <= gone + 300); console.log("frames", during.length, during.map(([s]) => Math.round(s - open)).join(" "));
  for (const [s, d] of during) await writeFile(`${out}-${String(Math.max(0, Math.round(s - open))).padStart(4, "0")}.jpg`, Buffer.from(d, "base64"));
  await sleep(800); await shot("after");
  console.log("canvas", await js(`(()=>{const c=document.querySelector('canvas')?.getBoundingClientRect(),v=document.querySelector('[class*=galleryViewport]').getBoundingClientRect();return c&&[c.width,c.height,v.width,v.height].join()})()`), "errors", JSON.stringify(errors));
} finally { ws.close(); chrome.kill(); }
