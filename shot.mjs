import puppeteer from 'puppeteer-core';
import http from 'http';import fs from 'fs';import path from 'path';
const root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.png':'image/png','.css':'text/css'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';
 const f=path.join(root,p);fs.readFile(f,(e,d)=>{if(e){console.log('404',p);res.writeHead(404);res.end('nf')}else{res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8931,r));
const browser=await puppeteer.launch({executablePath:process.env.HOME+'/.cache/puppeteer/chrome/linux-160.0.8195.19/chrome-linux64/chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();await page.setViewport({width:1280,height:720});
page.on('console',m=>console.log('[page]',m.text()));page.on('pageerror',e=>console.log('[err]',e.message));
const mode=process.argv[2]||'preview';
if(mode=='preview'){
 await page.goto('http://localhost:8931/preview.html',{waitUntil:'load'});
 await page.waitForFunction('window.__done===true',{timeout:25000}).catch(e=>console.log('wait fail'));console.log('done flag',await page.evaluate('window.__done'));
 await new Promise(r=>setTimeout(r,800));
 await page.screenshot({path:'screenshots/models-preview.png'});
 console.log('saved preview');
}
await browser.close();srv.close();
