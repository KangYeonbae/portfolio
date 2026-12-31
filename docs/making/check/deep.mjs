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
  // Photograph the real frame; each round hangs the previous photograph in it. usage: node deep.mjs walk ROUNDS WALK_MS X Y WIDTH
  const [rounds, walk, X, Y, WID] = process.argv.slice(3).map(Number); let picture = null, open = false; const held = []; const release = () => { for (const requestId of held.splice(0)) cmd("Fetch.continueRequest", { requestId }); };
  const { readFile } = await import("node:fs/promises");
  const old = ws.onmessage; ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.method === "Fetch.requestPaused") { const p = m.params; if (/\.glb/.test(p.request.url)) held.push(p.requestId), open && release(); else if (picture) cmd("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200, responseHeaders: [{ name: "Content-Type", value: "image/png" }], body: picture }); else cmd("Fetch.continueRequest", { requestId: p.requestId }); } old(e); };
  await cmd("Fetch.enable", { patterns: [{ urlPattern: "*gallery-portfolio.webp*" }, { urlPattern: "*.glb*" }] }); await cmd("Network.setCacheDisabled", { cacheDisabled: false });
  await cmd("Emulation.setDeviceMetricsOverride", { width: 1900, height: 1100, deviceScaleFactor: 1, mobile: false });
  const title = await readFile("title.html", "utf8").catch(() => "");
  if (process.env.START) picture = (await readFile(process.env.START)).toString("base64");
  for (let r = 0; r < rounds; r++) { open = false;
    await cmd("Page.navigate", { url: "about:blank" }); await cmd("Page.navigate", { url: "http://localhost:3111/explore" }); await until(`!!document.querySelector('[aria-label="다음 프로젝트"]')`);
    for (let k = 0; k < 100 && !(await js(`document.querySelector('[class*=galleryControls] span').textContent`)).includes("10 /"); k++) { await js(`document.querySelector('[aria-label="다음 프로젝트"]').click()`); await sleep(60); }
    if (!(await js(`document.querySelector('[class*=galleryControls] span').textContent`)).includes("10 /")) throw new Error("not at the frame"); await sleep(400); open = true; release();
    await until(`!!document.querySelector('[data-ready="true"] canvas') && !document.querySelector('[class*=entrance]')`);
    await js(`(()=>{const s=document.createElement('style');s.textContent='[class*=galleryIntro],[class*=galleryMarker],[class*=galleryControls],[class*=galleryDirectoryLink],nextjs-portal{opacity:0!important}';document.head.append(s)})()`); await sleep(2500);
    if (walk) { await cmd("Input.dispatchKeyEvent", { type: "keyDown", key: "w", code: "KeyW", windowsVirtualKeyCode: 87 }); await sleep(walk); if (process.env.STOP) await cmd("Input.dispatchKeyEvent", { type: "keyUp", key: "w", code: "KeyW", windowsVirtualKeyCode: 87 }); if (process.env.STOP) await sleep(900); }
    if (WID) await js(`document.body.insertAdjacentHTML('beforeend', ${JSON.stringify(`<div id="t" style="position:fixed;z-index:99;left:${X}px;top:${Y}px;width:${WID}px;height:${WID * .525}px">`)} + ${JSON.stringify(title)})`);
    const { data } = await cmd("Page.captureScreenshot", WID ? { clip: { x: X, y: Y, width: WID, height: WID * .525, scale: 1800 / WID } } : {}); picture = data; await writeFile(`shots/deep-${r}.png`, Buffer.from(data, "base64")); console.log("round", r);
  }
  console.log("errors", errors.length, errors[0] ?? "");
} finally { ws.close(); chrome.kill(); }
