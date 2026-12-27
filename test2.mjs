import puppeteer from 'puppeteer-core';
import http from 'http';import fs from 'fs';import path from 'path';
const root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.png':'image/png'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';
 const f=path.join(root,p);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8933,r));
const browser=await puppeteer.launch({executablePath:process.env.HOME+'/.cache/puppeteer/chrome/linux-160.0.8195.19/chrome-linux64/chrome',
 args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();await page.setViewport({width:1280,height:720});
page.on('pageerror',e=>console.log('[err]',e.message));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const state=async()=>page.evaluate('window.__porag.state()');
const shot=async n=>{await wait(500);await page.screenshot({path:'screenshots/'+n+'.png'});console.log('shot',n,JSON.stringify(await state()))};
const hold=async(k,ms)=>{await page.keyboard.down(k);await wait(ms);await page.keyboard.up(k)};
await page.goto(process.argv[2]||'http://localhost:8933/',{waitUntil:'load',timeout:60000});
await page.waitForFunction('window.__porag && __porag.state().vehicles>=18 && __porag.state().heroReady',{timeout:90000});
await page.click('#playBtn');await wait(500);
/* car orientation + drive */
await page.evaluate('__porag.teleport(10.5,11);__porag.face(0)');
await page.keyboard.press('KeyE');await wait(400);
await hold('KeyW',5000);await shot('03-driving');
await page.keyboard.press('KeyE');await wait(300);
/* police sign */
await page.evaluate('__porag.teleport(-21,-60);__porag.face(Math.PI);__porag.setCam(Math.PI,.26,17)');
await shot('06-police');
/* boat on visible river */
await page.evaluate('__porag.teleport(146,42);__porag.face(0)');
await page.keyboard.press('KeyE');await wait(400);
await hold('KeyW',4500);await shot('07-boat');
await page.keyboard.press('KeyE');await wait(300);
/* heli */
await page.evaluate('__porag.teleport(248,-108);__porag.face(Math.PI)');
await page.keyboard.press('KeyE');await wait(400);console.log('heli',JSON.stringify(await state()));
await page.keyboard.down('Space');await page.keyboard.down('KeyW');await wait(8000);
await page.keyboard.up('KeyW');await page.keyboard.up('Space');
await shot('08-helicopter');
await page.evaluate('__porag.teleport(252,-112,0)');
await page.keyboard.press('KeyE');await wait(300);
/* plane */
await page.evaluate('__porag.teleport(224,-124);__porag.face(Math.PI)');
await page.keyboard.press('KeyE');await wait(400);console.log('plane',JSON.stringify(await state()));
await page.keyboard.down('KeyW');await wait(9000);await page.keyboard.down('Space');await wait(4500);
await page.keyboard.up('Space');await page.keyboard.up('KeyW');
await shot('09-plane');
await page.evaluate('__porag.teleport(228,-160,0)');
await page.keyboard.press('KeyE');await wait(300);
/* jet + airport */
await page.evaluate('__porag.teleport(219,-192);__porag.face(Math.PI);__porag.setCam(2.6,.24,19)');
await shot('10-jet-airport');
/* night */
await page.evaluate('__porag.teleport(6,20);__porag.face(Math.PI);__porag.setCam(Math.PI,.3,14);__porag.setTime(21.6)');
await wait(1000);await shot('11-night');
/* big map */
await page.keyboard.press('KeyM');await wait(700);
await page.screenshot({path:'screenshots/12-bigmap.png'});console.log('shot 12-bigmap');
console.log('FINAL',JSON.stringify(await state()));
await browser.close();srv.close();
