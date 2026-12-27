import puppeteer from 'puppeteer-core';
import http from 'http';import fs from 'fs';import path from 'path';
const root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.png':'image/png','.css':'text/css'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';
 const f=path.join(root,p);fs.readFile(f,(e,d)=>{if(e){console.log('404',p);res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8932,r));
const browser=await puppeteer.launch({executablePath:process.env.HOME+'/.cache/puppeteer/chrome/linux-160.0.8195.19/chrome-linux64/chrome',
 args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();await page.setViewport({width:1280,height:720});
const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('[err]',e.message)});
page.on('console',m=>{if(m.type()=='error'||m.type()=='warning')console.log('[page]',m.type(),m.text().slice(0,200))});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const state=async()=>page.evaluate('window.__porag.state()');
const shot=async n=>{await wait(650);await page.screenshot({path:'screenshots/'+n+'.png'});console.log('shot',n,JSON.stringify(await state()))};
const hold=async(k,ms)=>{await page.keyboard.down(k);await wait(ms);await page.keyboard.up(k)};
await page.goto(process.argv[2]||'http://localhost:8932/',{waitUntil:'load',timeout:60000});
await page.waitForFunction('window.__porag && __porag.state().vehicles>=18 && __porag.state().heroReady',{timeout:90000});
await wait(2500);await shot('01-menu');
await page.click('#playBtn');await wait(600);
console.log('start',JSON.stringify(await state()));
await hold('KeyW',3500);await shot('02-walk-town');
/* mission 1 via real walking into beacon */
await page.evaluate('__porag.teleport(-42,38);__porag.face(Math.PI)');
await hold('KeyW',4200);console.log('after mission walk',JSON.stringify(await state()));
/* car */
await page.evaluate('__porag.teleport(10.5,11);__porag.face(0)');
await page.keyboard.press('KeyE');await wait(500);console.log('in car?',JSON.stringify(await state()));
await hold('KeyW',4500);await shot('03-driving');
await page.keyboard.press('KeyE');await wait(400);
/* village / bank / police views */
await page.evaluate('__porag.teleport(-150,8);__porag.face(-Math.PI/2);__porag.setCam(-Math.PI/2,.3,15)');
await shot('04-village');
await page.evaluate('__porag.teleport(21,-24);__porag.face(Math.PI);__porag.setCam(Math.PI,.26,17)');
await shot('05-bank');
await page.evaluate('__porag.teleport(-21,-60);__porag.face(Math.PI);__porag.setCam(Math.PI,.26,17)');
await shot('06-police');
/* boat */
await page.evaluate('__porag.teleport(146,42);__porag.face(0)');
await page.keyboard.press('KeyE');await wait(500);console.log('in boat?',JSON.stringify(await state()));
await hold('KeyW',5000);await shot('07-boat');
await page.keyboard.press('KeyE');await wait(400);
/* helicopter */
await page.evaluate('__porag.teleport(248,-108);__porag.face(Math.PI)');
await page.keyboard.press('KeyE');await wait(500);console.log('in heli?',JSON.stringify(await state()));
await page.keyboard.down('Space');await page.keyboard.down('KeyW');await wait(6500);
await page.keyboard.up('KeyW');await page.keyboard.up('Space');
await shot('08-helicopter');
/* plane: exit heli first by teleporting heli down via test hook then E */
await page.evaluate('__porag.teleport(252,-112,0)');
await page.keyboard.press('KeyE');await wait(400);
await page.evaluate('__porag.teleport(224,-124);__porag.face(Math.PI)');
await page.keyboard.press('KeyE');await wait(500);console.log('in plane?',JSON.stringify(await state()));
await page.keyboard.down('KeyW');await wait(7000);await page.keyboard.down('Space');await wait(3500);
await page.keyboard.up('Space');await page.keyboard.up('KeyW');
await shot('09-plane');
/* jet view + night town */
await page.evaluate('__porag.teleport(220,-198,0)');
await page.keyboard.press('KeyE');await wait(300);
await page.evaluate('__porag.teleport(219,-192);__porag.face(Math.PI);__porag.setCam(2.6,.24,19)');
await shot('10-jet-airport');
await page.evaluate('__porag.teleport(6,20);__porag.face(Math.PI);__porag.setCam(Math.PI,.3,14);__porag.setTime(21.6)');
await wait(1200);await shot('11-night');
console.log('FINAL',JSON.stringify(await state()),'errors:',errors.length);
await browser.close();srv.close();
