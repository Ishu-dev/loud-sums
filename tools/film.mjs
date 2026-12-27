// PW=... node tools/film.mjs <outdir>: records the page for the README and takes the share card.
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)(process.env.PW), out = process.argv[2], root = new URL('../docs/', import.meta.url).pathname, T = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }).end(fs.readFileSync(f)); }).listen(0);
const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] }), size = { width: 1200, height: 630 }, c = await b.newContext({ viewport: size }), p = await c.newPage();
await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForTimeout(900);
await p.uncheck('#auto'); await p.click('#play'); await p.waitForTimeout(1500); await p.screenshot({ path: 'docs/card.png' });
const cdp = await c.newCDPSession(p), shots = []; cdp.on('Page.screencastFrame', f => { shots.push([f.metadata.timestamp, f.data]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92 }); await p.waitForTimeout(1800);
for (let y = 0; y <= 720; y += 9) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(12); } await p.waitForTimeout(1800); await cdp.send('Page.stopScreencast'); await p.screenshot({ path: 'media/voices.png' });
let list = ''; shots.forEach(([t, d], k) => { const f = `${out}/s${String(k).padStart(4, '0')}.jpg`; fs.writeFileSync(f, Buffer.from(d, 'base64')); list += `file '${f}'\nduration ${((shots[k + 1]?.[0] ?? t + .05) - t).toFixed(4)}\n`; });
fs.writeFileSync(`${out}/film.txt`, list); console.log(shots.length, 'frames', (shots.at(-1)[0] - shots[0][0]).toFixed(1), 's'); await b.close(); srv.close();
