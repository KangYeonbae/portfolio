// node page.mjs url out W H ... : full-page screenshots at given sizes, with overflow and console errors
import { spawn } from "node:child_process"; import { writeFile, mkdtemp } from "node:fs/promises"; import { tmpdir } from "node:os"; import { join } from "node:path";
const [url, out, ...s] = process.argv.slice(2), dir = await mkdtemp(join(tmpdir(), "pg-")), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", "--hide-scrollbars", `--user-data-dir=${dir}`, "--remote-debugging-port=9555", "about:blank"]);
let page; for (let i = 0; i < 60 && !page; i++) { await sleep(200); try { page = (await (await fetch("http://127.0.0.1:9555/json")).json()).find((t) => t.type === "page"); } catch {} }
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0; const w = new Map(), errors = [];
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.method === "Runtime.exceptionThrown" || (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")) errors.push(JSON.stringify(m.params).slice(0, 200)); w.get(m.id)?.(m); };
const cmd = (method, params = {}) => new Promise((r) => { w.set(++id, (m) => r(m.result)); ws.send(JSON.stringify({ id, method, params })); });
try { await cmd("Runtime.enable"); await cmd("Page.enable");
  for (let i = 0; i < s.length; i += 2) { const [W, H] = [+s[i], +s[i + 1]];
    await cmd("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: W < 500 }); await cmd("Page.navigate", { url }); await sleep(3500);
    const v = (await cmd("Runtime.evaluate", { returnByValue: true, expression: `[document.documentElement.scrollWidth-innerWidth, document.title, document.body.scrollHeight].join(" | ")` })).result.value;
    await writeFile(`${out}-${W}.png`, Buffer.from((await cmd("Page.captureScreenshot", { captureBeyondViewport: true, clip: { x: 0, y: 0, width: W, height: +v.split(" | ")[2], scale: W > 500 ? .7 : .6 } })).data, "base64")); console.log(W, "overflow", v, "errors", errors.length, errors[0] ?? ""); }
} finally { ws.close(); chrome.kill(); }
