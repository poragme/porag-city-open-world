import puppeteer from 'puppeteer-core';
import http from 'http';import fs from 'fs';import path from 'path';
const root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';
 const f=path.join(root,p);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8935,r));
const browser=await puppeteer.launch({executablePath:process.env.HOME+'/.cache/puppeteer/chrome/linux-160.0.8195.19/chrome-linux64/chrome',
 args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();await page.setViewport({width:1280,height:720});
const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('[err]',e.message)});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const shot=async n=>{await wait(900);await page.screenshot({path:'screenshots/'+n+'.png'});console.log('shot',n,JSON.stringify(await page.evaluate('__porag.state()')))};
await page.goto('http://localhost:8935/',{waitUntil:'load',timeout:60000});
await page.waitForFunction('window.__porag && __porag.state().heroReady && window.__v2Placed>20',{timeout:90000});
await wait(1200);await page.click('#playBtn');await wait(700);
/* character close-up front + walk */
await page.evaluate('__porag.teleport(6,26);__porag.face(0);__porag.setCam(Math.PI,.12,5.2);__porag.setTime(10.4)');
await shot('v2-character');
await page.evaluate('__porag.face(Math.PI);__porag.setCam(Math.PI,.3,15)');
await page.keyboard.down('KeyW');await wait(2600);await page.keyboard.up('KeyW');
await shot('v2-spawn');
/* police */
await page.evaluate('__porag.teleport(-21,-58);__porag.face(Math.PI);__porag.setCam(Math.PI,.26,17)');
await shot('v2-police');
/* bank */
await page.evaluate('__porag.teleport(21,-22);__porag.face(Math.PI);__porag.setCam(Math.PI,.24,19)');
await shot('v2-bank');
/* jet flight */
await page.evaluate('__porag.teleport(242,-150);__porag.face(Math.PI)');
await page.keyboard.press('KeyE');await wait(600);
console.log('in jet?',JSON.stringify(await page.evaluate('__porag.state()')));
await page.keyboard.down('KeyW');await wait(6500);await page.keyboard.down('Space');await wait(4200);
await shot('v2-jet-flight');
await page.keyboard.up('Space');await page.keyboard.up('KeyW');
/* village + night */
await page.evaluate('__porag.teleport(246,-154,0)');await page.keyboard.press('KeyE');await wait(400);
await page.evaluate('__porag.teleport(-156,16);__porag.face(-Math.PI/2);__porag.setCam(-Math.PI/2,.3,16);__porag.setTime(10.6)');
await shot('v2-village');
await page.evaluate('__porag.teleport(6,24);__porag.face(Math.PI);__porag.setCam(Math.PI,.3,15);__porag.setTime(21.6)');
await wait(1200);await shot('v2-night');
console.log('FINAL errors',errors.length);
await browser.close();srv.close();
