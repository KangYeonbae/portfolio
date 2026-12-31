// node shots.mjs walk | rooms : records the real gallery being walked (frames + list.txt for ffmpeg), or photographs rooms with the 3D blocked
import { spawn } from "node:child_process"; import { writeFile, mkdtemp } from "node:fs/promises"; import { tmpdir } from "node:os"; import { join } from "node:path";
const mode = process.argv[2], port = mode === "walk" ? 9811 : 9812, dir = await mkdtemp(join(tmpdir(), "sh-")), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", "--hide-scrollbars", `--user-data-dir=${dir}`, `--remote-debugging-port=${port}`, "--use-angle=d3d11", "about:blank"]);
let page; for (let i = 0; i < 60 && !page; i++) { await sleep(200); try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"); } catch {} }
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0; const w = new Map(), frames = [];
const cmd = (method, params = {}) => new Promise((r) => { w.set(++id, (m) => r(m.result)); ws.send(JSON.stringify({ id, method, params })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.method === "Page.screencastFrame") { frames.push([m.params.metadata.timestamp, m.params.data]); cmd("Page.screencastFrameAck", { sessionId: m.params.sessionId }); } w.get(m.id)?.(m); };
const js = async (expression) => (await cmd("Runtime.evaluate", { expression, returnByValue: true })).result.value;
const shot = async (n) => writeFile(`shots/${n}.png`, Buffer.from((await cmd("Page.captureScreenshot")).data, "base64"));
const until = async (expression, ms = 45000) => { const t = Date.now(); while (!(await js(expression))) { if (Date.now() - t > ms) throw new Error("timeout " + expression); await sleep(150); } };
try { await cmd("Page.enable"); await cmd("Network.enable"); await cmd("Emulation.setDeviceMetricsOverride", { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
  const errors = []; const on = ws.onmessage; ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.method === "Runtime.exceptionThrown" || (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")) errors.push(JSON.stringify(m.params).slice(0, 250)); on(e); }; await cmd("Runtime.enable");
  // Start beside the frame before the new one (index 8), then really walk to 9 and on to 10
  const name = () => js(`document.querySelector('[class*=galleryMarker] span').textContent + ' ' + document.querySelector('[class*=galleryControls] span').textContent`);
  const next = `document.querySelector('[aria-label="다음 프로젝트"]').click()`;
  await cmd("Page.navigate", { url: "http://localhost:3111/explore" }); await until(`!!document.querySelector('[aria-label="다음 프로젝트"]')`); 
  for (let k = 0; k < 100 && !(await name()).includes("9 /"); k++) { await js(next); await sleep(60); }
  await until(`!!document.querySelector('[data-ready="true"] canvas') && !document.querySelector('[class*=entrance]')`); await js(`document.querySelector("nextjs-portal")?.remove()`); await sleep(800); console.log("start", await name()); await shot("hang-0");
  for (const k of [1, 2]) { const t = Date.now(); await js(next); await sleep(k === 1 ? 6000 : 17000); console.log("after", (Date.now() - t) / 1000, await name()); await shot("hang-" + k);
    if (k === 1) { await js(`document.querySelector('[class*=galleryMarker]').click()`); await until(`!!document.querySelector('dialog[open] h2')`); await sleep(800); await shot("hang-room"); console.log("room", await js(`document.querySelector('dialog h1').textContent`)); await js(`[...document.querySelectorAll('dialog button')].find(b=>b.textContent.includes('돌아가기')).click()`); await sleep(700); console.log("closed", await js(`!document.querySelector('dialog[open]')`), await name()); } }
  console.log("errors", errors.length, errors[0] ?? "");
} finally { ws.close(); chrome.kill(); }
