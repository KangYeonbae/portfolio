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
try { await cmd("Page.enable"); await cmd("Network.enable"); await cmd("Emulation.setDeviceMetricsOverride", { width: 1100, height: 860, deviceScaleFactor: 1, mobile: false });
  if (mode === "rooms") await cmd("Network.setBlockedURLs", { urls: ["*.glb*"] });
  await cmd("Page.navigate", { url: "http://localhost:3111/explore" }); await sleep(2500);
  if (mode === "walk") {
    await until(`!!document.querySelector('[data-ready="true"] canvas') && !document.querySelector('[class*=entrance]')`);
    await js(`(()=>{const s=document.createElement('style');s.textContent='[class*=galleryIntro],[class*=galleryMarker],[class*=galleryControls],[class*=galleryDirectoryLink],nextjs-portal{opacity:0!important}';document.head.append(s)})()`); await sleep(700);
    await cmd("Page.startScreencast", { format: "jpeg", quality: 92, everyNthFrame: 1 }); await sleep(400);
    await js(`document.querySelector('[aria-label="다음 프로젝트"]').click()`); await sleep(7500); await cmd("Page.stopScreencast");
    let list = ""; for (let i = 0; i < frames.length; i++) { const n = `shots/w${String(i).padStart(4, "0")}.jpg`; await writeFile(n, Buffer.from(frames[i][1], "base64")); list += `file 'w${String(i).padStart(4, "0")}.jpg'\nduration ${((frames[i + 1]?.[0] ?? frames[i][0] + .05) - frames[i][0]).toFixed(4)}\n`; }
    await writeFile("shots/list.txt", list); console.log("frames", frames.length, "seconds", (frames.at(-1)[0] - frames[0][0]).toFixed(1));
  } else {
    await until(`!document.querySelector('[data-doors]')`);
    for (let i = 0; i < 9; i++) { const name = await js(`document.querySelector('[class*=galleryMarker] span').textContent`); if ((process.env.ONLY ?? "1,11,12,13").split(",").includes(String(i))) { await js(`document.querySelector('[class*=galleryMarker]').click()`); await until(`!!document.querySelector('dialog[open] h1')`, 20000); await sleep(3500); await js(`document.querySelector("nextjs-portal")?.remove()`); if (i === 0) { await js(`[...document.querySelectorAll('dialog button')].find(b=>b.textContent.includes('바로 시작'))?.click()`); await sleep(3500); console.log(await js(`[...document.querySelectorAll('dialog button')].map(b=>b.textContent).join(' / ')`)); } await js(`document.querySelectorAll('dialog form').forEach(f=>f.style.visibility='hidden')`); await shot(`room-${i}`); console.log(i, name); await js(`document.querySelector('dialog[open]').close()`); await sleep(300); } await js(`document.querySelector('[aria-label="다음 프로젝트"]').click()`); await sleep(120); }
  }
} finally { ws.close(); chrome.kill(); }
