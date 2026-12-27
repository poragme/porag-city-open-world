import puppeteer from 'puppeteer-core';
import http from 'http';import fs from 'fs';import path from 'path';
const root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.png':'image/png'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';
 const f=path.join(root,p);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8934,r));
const browser=await puppeteer.launch({executablePath:process.env.HOME+'/.cache/puppeteer/chrome/linux-160.0.8195.19/chrome-linux64/chrome',
 args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();await page.setViewport({width:1280,height:720});
page.on('pageerror',e=>console.log('[err]',e.message));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const state=async()=>page.evaluate('window.__porag.state()');
const shot=async n=>{await wait(500);await page.screenshot({path:'screenshots/'+n+'.png'});console.log('shot',n,JSON.stringify(await state()))};
await page.goto(process.argv[2]||'http://localhost:8934/',{waitUntil:'load',timeout:60000});
await page.waitForFunction('window.__porag && __porag.state().vehicles>=18 && __porag.state().heroReady',{timeout:90000});
await page.click('#playBtn');await wait(500);
/* heli: stand beside it, E, Space+W */
await page.evaluate('__porag.teleport(247,-112);__porag.face(Math.PI)');
await page.keyboard.press('KeyE');await wait(400);console.log('heli in',JSON.stringify(await state()));
await page.keyboard.down('Space');await page.keyboard.down('KeyW');await wait(9000);
await page.keyboard.up('KeyW');await page.keyboard.up('Space');
await shot('08-helicopter');
await page.evaluate('__porag.teleport(252,-112,0)');await wait(300);
await page.keyboard.press('KeyE');await wait(400);console.log('heli out',JSON.stringify(await state()));
/* plane on runway heading north */
await page.evaluate('__porag.teleport(223,-128);__porag.face(Math.PI)');
await page.keyboard.press('KeyE');await wait(400);console.log('plane in',JSON.stringify(await state()));
await page.keyboard.down('KeyW');await wait(10000);await page.keyboard.down('Space');await wait(5000);
await page.keyboard.up('Space');await page.keyboard.up('KeyW');
await shot('09-plane');
await page.evaluate('__porag.teleport(228,-180,0)');await wait(300);
await page.keyboard.press('KeyE');await wait(400);console.log('plane out',JSON.stringify(await state()));
/* jet takeoff south */
await page.evaluate('__porag.teleport(223,-205);__porag.face(0)');
await page.keyboard.press('KeyE');await wait(400);console.log('jet in',JSON.stringify(await state()));
await page.keyboard.down('KeyW');await wait(9000);await page.keyboard.down('Space');await wait(4500);
await page.keyboard.up('Space');await page.keyboard.up('KeyW');
await shot('13-jet-flight');
console.log('FINAL',JSON.stringify(await state()));
await browser.close();srv.close();
