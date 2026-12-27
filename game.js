import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js';

/* Porag City — Open World. Stylized-real low-poly city: real GLB vehicle/character
   models + procedurally textured detailed geometry. No weapons/violence. */

const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(()=>{let s=20261227;return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();
const pick=a=>a[Math.floor(rnd()*a.length)];

/* ---------------- renderer / scene ---------------- */
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
$('game').appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xa8c8e0,230,820);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,1400);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

const hemi=new THREE.HemisphereLight(0xcfe8ff,0x5a7a4a,.95);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff2d8,2.4);sun.castShadow=true;
sun.shadow.mapSize.set(1536,1536);
sun.shadow.camera.left=-95;sun.shadow.camera.right=95;sun.shadow.camera.top=95;sun.shadow.camera.bottom=-95;
sun.shadow.camera.far=420;sun.shadow.bias=-0.0006;scene.add(sun,sun.target);

/* sky dome + clouds + stars */
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
 uniforms:{top:{value:new THREE.Color(0x3d8fd1)},bot:{value:new THREE.Color(0xcfe8f5)}},
 vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 top;uniform vec3 bot;varying vec3 vP;void main(){float h=clamp(normalize(vP).y*1.6+.25,0.,1.);gl_FragColor=vec4(mix(bot,top,h),1.);}'});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(900,24,14),skyMat));
function canvasTex(w,h,fn,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;t.colorSpace=THREE.SRGBColorSpace;return t}
const cloudTex=canvasTex(256,128,(g)=>{g.clearRect(0,0,256,128);for(let i=0;i<26;i++){const x=30+rnd()*196,y=45+rnd()*40,r=16+rnd()*30;
 const gr=g.createRadialGradient(x,y,2,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.92)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}});
const clouds=new THREE.Group();
for(let i=0;i<34;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,transparent:true,opacity:.85,depthWrite:false,fog:false}));
 m.position.set(-520+rnd()*1040,120+rnd()*70,-520+rnd()*1040);const s=90+rnd()*130;m.scale.set(s,s*.42,1);clouds.add(m)}
scene.add(clouds);
const starGeo=new THREE.BufferGeometry();{const p=[];for(let i=0;i<700;i++){const a=rnd()*Math.PI*2,e=Math.acos(rnd()*.95);
 p.push(Math.cos(a)*Math.sin(e)*850,Math.cos(e)*850+20,Math.sin(a)*Math.sin(e)*850)}
 starGeo.setAttribute('position',new THREE.Float32BufferAttribute(p,3))}
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,transparent:true,opacity:0,fog:false}));
scene.add(stars);

/* ---------------- procedural textures ---------------- */
const grassTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#4e8a3e';g.fillRect(0,0,w,h);
 for(let i=0;i<9000;i++){g.fillStyle=`hsl(${95+rnd()*35},${38+rnd()*30}%,${26+rnd()*22}%)`;g.fillRect(rnd()*w,rnd()*h,2,3+rnd()*4)}
 for(let i=0;i<26;i++){g.fillStyle='rgba(120,105,60,.16)';g.beginPath();g.arc(rnd()*w,rnd()*h,8+rnd()*22,0,7);g.fill()}},280,280);
const asphaltTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#3c4046';g.fillRect(0,0,w,h);
 for(let i=0;i<7000;i++){const v=48+rnd()*40;g.fillStyle=`rgb(${v},${v+3},${v+8})`;g.fillRect(rnd()*w,rnd()*h,2,2)}},1,1);
const dirtTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#9a7a52';g.fillRect(0,0,w,h);
 for(let i=0;i<6000;i++){g.fillStyle=`hsl(${28+rnd()*16},${30+rnd()*26}%,${30+rnd()*24}%)`;g.fillRect(rnd()*w,rnd()*h,3,3)}},8,8);
const roofTex=base=>canvasTex(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);
 for(let y=0;y<h;y+=24){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,y,w,4);g.fillStyle='rgba(255,255,255,.13)';g.fillRect(0,y+4,w,3);
  for(let x=(y/24%2)*22;x<w;x+=44){g.fillStyle='rgba(0,0,0,.22)';g.fillRect(x,y,3,24)}}},3,3);
const brickTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#cbb9a0';g.fillRect(0,0,w,h);
 for(let y=0;y<h;y+=20)for(let x=-40;x<w;x+=64){const ox=(y/20%2)*32;g.fillStyle=`hsl(${12+rnd()*14},${42+rnd()*22}%,${36+rnd()*16}%)`;
  g.fillRect(x+ox+2,y+2,60,16)}},2,2);
const waterTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#1d6f9e';g.fillRect(0,0,w,h);
 for(let i=0;i<340;i++){g.strokeStyle=`rgba(${170+rnd()*70},${220+rnd()*30},255,${.12+rnd()*.3})`;g.lineWidth=1.6;
  const y=rnd()*h,x=rnd()*w,l=14+rnd()*44;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l/2,y-4-rnd()*5,x+l,y);g.stroke()}},3,40);
function facadeTex(wall,trim,floors,cols,shop=false){return canvasTex(512,512,(g,w,h)=>{
 g.fillStyle=wall;g.fillRect(0,0,w,h);
 for(let i=0;i<2600;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.07})`;g.fillRect(rnd()*w,rnd()*h,3,3)}
 g.fillStyle=trim;g.fillRect(0,0,w,20);g.fillRect(0,h-16,w,16);
 for(let f=1;f<floors;f++){g.fillStyle='rgba(0,0,0,.14)';g.fillRect(0,44+f*(h-130)/Math.max(1,floors),w,5)}
 const top=shop?70:44,bot=shop?h-190:h-90;
 for(let f=0;f<floors;f++)for(let c=0;c<cols;c++){
  const x=34+c*(w-68)/cols,y=top+f*(bot-top)/Math.max(1,floors),ww=(w-68)/cols-26,hh=Math.min(86,(bot-top)/Math.max(1,floors)-30);
  g.fillStyle='#f4f1e8';g.fillRect(x-5,y-5,ww+10,hh+10);
  const gr=g.createLinearGradient(x,y,x+ww,y+hh);gr.addColorStop(0,'#9fd3e8');gr.addColorStop(.5,'#4a7d99');gr.addColorStop(1,'#274b63');
  g.fillStyle=gr;g.fillRect(x,y,ww,hh);
  g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=4;g.beginPath();g.moveTo(x+ww/2,y);g.lineTo(x+ww/2,y+hh);g.moveTo(x,y+hh/2);g.lineTo(x+ww,y+hh/2);g.stroke();
  if(rnd()<.55){g.fillStyle=trim;g.fillRect(x-16,y,10,hh);g.fillRect(x+ww+6,y,10,hh);
   g.fillStyle='rgba(255,255,255,.25)';for(let sy=y+6;sy<y+hh-4;sy+=9){g.fillRect(x-15,sy,8,2);g.fillRect(x+ww+7,sy,8,2)}}
  if(rnd()<.6){g.fillStyle=`hsla(${rnd()*360},45%,72%,.55)`;g.fillRect(x+3,y+3,ww*.3,hh-6);g.fillRect(x+ww*.67,y+3,ww*.3,hh-6)}
  g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(x+6,y+hh-6);g.lineTo(x+ww*.45,y+6);g.lineTo(x+ww*.68,y+6);g.lineTo(x+ww*.3,y+hh-6);g.fill();
  g.fillStyle=trim;g.fillRect(x-8,y+hh+6,ww+16,7);}
 if(shop){g.fillStyle='#1c2f3a';g.fillRect(26,h-176,w-52,132);
  const gr=g.createLinearGradient(0,h-176,w,h-44);gr.addColorStop(0,'#bfe6f2');gr.addColorStop(1,'#3d6d85');g.fillStyle=gr;g.fillRect(38,h-164,w-176,108);
  g.fillStyle='#5a3d24';g.fillRect(w-126,h-164,88,132);g.fillStyle='#c9a24a';g.beginPath();g.arc(w-108,h-96,6,0,7);g.fill();
  for(let x=38;x<w-138;x+=34){g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=3;g.beginPath();g.moveTo(x,h-164);g.lineTo(x,h-56);g.stroke()}}
 else{g.fillStyle='#5a3d24';g.fillRect(w/2-34,h-118,68,102);g.fillStyle='#7a5636';g.fillRect(w/2-26,h-108,52,40);
  g.fillStyle='#c9a24a';g.beginPath();g.arc(w/2+20,h-62,5,0,7);g.fill();
  g.fillStyle=trim;g.fillRect(w/2-48,h-132,96,14);}
})}
function signTex(text,bg,fg='#ffffff',sub=''){return canvasTex(1024,192,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);
 g.strokeStyle=fg;g.lineWidth=8;g.strokeRect(12,12,w-24,h-24);
 g.fillStyle=fg;g.textAlign='center';g.font='bold 92px Arial';g.fillText(text,w/2,sub?98:122);
 if(sub){g.font='bold 44px Arial';g.fillText(sub,w/2,158)}})}
const mat=(c,r=.85,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const texMat=(t,r=.9)=>new THREE.MeshStandardMaterial({map:t,roughness:r});
function box(w,h,d,material,x=0,y=0,z=0,shadow=true){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
 o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;return o}
function cyl(rt,rb,h,material,x=0,y=0,z=0,seg=14){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),material);
 o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o}

/* ---------------- world layout ---------------- */
const WORLD=310, solids=[], roads=[], dashList=[], edgeList=[];
const RIVER={x0:138,x1:174};
const inRiver=(x,z)=>x>RIVER.x0&&x<RIVER.x1;
const onBridge=(x,z)=>Math.abs(z)<7&&x>126&&x<190;
function groundY(x,z){if(onBridge(x,z)){const t=clamp((x-132)/52,0,1);return Math.sin(t*Math.PI)*1.5+.25}
 if(inRiver(x,z))return-1.1;return 0}

const groundMat=texMat(grassTex,1);groundMat.color.set(0x93b57f);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(WORLD*2+260,WORLD*2+260),groundMat);
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

/* fields (village west + east farmland) */
const fieldCols=[0x7fae3f,0xa8b545,0x5f9a44,0xc2a94e,0x86b04a];
for(let i=0;i<26;i++){const west=i<15;const x=west?-285+rnd()*95:205+rnd()*95,z=-285+rnd()*570;
 if(!west&&z>-235&&z<-95)continue;
 const fm=texMat(grassTex,1);fm.color.set(pick(fieldCols)).lerp(new THREE.Color(0xffffff),.45);
 const f=new THREE.Mesh(new THREE.PlaneGeometry(34+rnd()*30,26+rnd()*24),fm);
 f.rotation.x=-Math.PI/2;f.rotation.z=(rnd()-.5)*.14;f.position.set(x,.03,z);f.receiveShadow=true;scene.add(f);
}

function road(x,z,w,d,dirt=false){const t=asphaltTex.clone();t.needsUpdate=true;t.repeat.set(Math.max(1,w/9),Math.max(1,d/9));
 let dm=null;if(dirt){dm=dirtTex.clone();dm.needsUpdate=true;dm.repeat.set(Math.max(1,w/8),Math.max(1,d/8))}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),dirt?texMat(dm,1):texMat(t,.95));
 m.rotation.x=-Math.PI/2;m.position.set(x,.06,z);m.receiveShadow=true;scene.add(m);roads.push({x,z,w,d});
 if(!dirt){const alongZ=d>w;const len=alongZ?d:w;
  for(let s=-len/2+4;s<len/2-3;s+=9)dashList.push([alongZ?x:x+s,alongZ?z+s:z,alongZ]);
  for(const side of[-1,1])edgeList.push([alongZ?x+side*(w/2-.4):x,alongZ?z:z+side*(d/2-.4),alongZ?d:w,alongZ])}
 return m}
/* town grid + main roads */
for(const x of[-84,-42,0,42,84])road(x,0,10,236);
for(const z of[-105,-63,-21,21,63,105])road(0,z,236,10);
road(112,0,60,12);            /* to bridge */
road(196,0,52,12);            /* bridge to east */
road(222,-70,12,150);         /* airport road */
road(-140,0,120,9,true);      /* village dirt road */
road(-168,0,8,190,true);
road(0,150,10,80);road(-84,150,10,80);
const paveTex=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#b8b2a2';g.fillRect(0,0,w,h);
 for(let i=0;i<1800;i++){g.fillStyle=`rgba(70,64,50,${rnd()*.16})`;g.fillRect(rnd()*w,rnd()*h,2,2)}
 g.strokeStyle='rgba(80,74,60,.65)';g.lineWidth=3;g.strokeRect(0,0,w,h);
 g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke()},1,60);
/* sidewalks town */
for(const x of[-84,-42,0,42,84])for(const s of[-1,1]){const sw=box(2.4,.16,236,texMat(paveTex,1),x+s*6.1,.08,0,false);scene.add(sw)}

/* crosswalks at town intersections */
for(const cx of[-84,-42,0,42,84])for(const cz of[-63,-21,21,63]){
 for(let i=-2;i<=2;i++){const stripe=new THREE.Mesh(new THREE.PlaneGeometry(.85,4.6),mat(0xf2f0e4,.9));
  stripe.rotation.x=-Math.PI/2;stripe.position.set(cx+i*1.75,.095,cz+7.6);stripe.receiveShadow=true;scene.add(stripe)}}
/* river + banks + bridge */
const waterMat=new THREE.MeshStandardMaterial({map:waterTex,roughness:.22,metalness:.05,transparent:true,opacity:.94});
const river=new THREE.Mesh(new THREE.PlaneGeometry(RIVER.x1-RIVER.x0,640),waterMat);
river.rotation.x=-Math.PI/2;river.position.set((RIVER.x0+RIVER.x1)/2,.03,0);river.receiveShadow=true;scene.add(river);
for(const bx of[RIVER.x0-3,RIVER.x1+3]){const bank=box(7,1.1,640,texMat(dirtTex,1),bx,-.35,0,false);scene.add(bank)}
{const deck=box(64,.7,13,texMat(asphaltTex,.95),158,1.55,0);deck.rotation.z=0;scene.add(deck);roads.push({x:158,z:0,w:64,d:13});
 for(const s of[-1,1]){const rail=box(64,.18,.18,mat(0xd84a3a,.6,.3),158,2.75,s*6.2);scene.add(rail);
  for(let x=128;x<=188;x+=6)scene.add(cyl(.09,.09,1.1,mat(0xe8e2d2,.7),x,2.25,s*6.2,6))}
 for(const px of[146,158,170])scene.add(cyl(1.1,1.4,3.4,mat(0x9a968c,1),px,-.2,0,10));
 for(const rx of[126,190]){const ramp=box(16,.5,13,texMat(asphaltTex,.95),rx,0.75,0);ramp.rotation.z=rx<158?.09:-.09;scene.add(ramp)}}
/* dock */
{const dock=box(16,.35,5,texMat(dirtTex,1),132,.45,42);scene.add(dock);
 for(let i=0;i<6;i++)scene.add(cyl(.16,.16,1.6,mat(0x6b4a2c,1),126+i*2.6,-.2,44.2,7))}
/* pond village + park pond */
function pond(x,z,r){const p=new THREE.Mesh(new THREE.CircleGeometry(r,26),waterMat.clone());
 p.material.map=waterTex.clone();p.material.map.repeat.set(2,2);p.rotation.x=-Math.PI/2;p.position.set(x,.04,z);scene.add(p);
 const rim=new THREE.Mesh(new THREE.RingGeometry(r,r+1.1,26),texMat(dirtTex,1));rim.rotation.x=-Math.PI/2;rim.position.set(x,.045,z);scene.add(rim)}
pond(-150,52,15);pond(63,84,10);
{const dm=new THREE.InstancedMesh(new THREE.PlaneGeometry(.32,3.4),mat(0xf5f2df,.8),dashList.length);
 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),eu=new THREE.Euler();
 dashList.forEach(([x,z,az],i)=>{eu.set(-Math.PI/2,0,az?0:Math.PI/2);q.setFromEuler(eu);
  m4.compose(new THREE.Vector3(x,.09,z),q,new THREE.Vector3(1,1,1));dm.setMatrixAt(i,m4)});
 dm.receiveShadow=true;scene.add(dm);
 const em=new THREE.InstancedMesh(new THREE.PlaneGeometry(.3,1),mat(0xd8d5c8,.9),edgeList.length);
 edgeList.forEach(([x,z,len,az],i)=>{eu.set(-Math.PI/2,0,az?0:Math.PI/2);q.setFromEuler(eu);
  m4.compose(new THREE.Vector3(x,.085,z),q,new THREE.Vector3(1,len,1));em.setMatrixAt(i,m4)});
 em.receiveShadow=true;scene.add(em)}

/* ---------------- buildings ---------------- */
const roofMats=[0xa8432f,0x7a4a35,0x546e7a,0x8c5a2b,0x5d7a4a,0xb0623a].map(c=>texMat(roofTex('#'+c.toString(16).padStart(6,'0')),.95));
const wallCols=['#f2e3c2','#e8cfa8','#dfe8dd','#f0d8d0','#d8e2ee','#f5ecd7','#e6d3b3','#d9e6cf'];
const trimCols=['#7a4a2e','#31556b','#6b3a2e','#2e5d43','#54456b'];
function prismRoof(w,d,h,material){const hw=w/2,hd=d/2;
 const v=new Float32Array([-hw,0,-hd, hw,0,-hd, 0,h,-hd,  hw,0,hd, -hw,0,hd, 0,h,hd,
  -hw,0,hd, -hw,0,-hd, 0,h,-hd,  -hw,0,hd, 0,h,-hd, 0,h,hd,
  hw,0,-hd, hw,0,hd, 0,h,hd,  hw,0,-hd, 0,h,hd, 0,h,-hd]);
 const uv=new Float32Array([0,0,1,0,.5,1, 0,0,1,0,.5,1, 0,0,2,0,2,1, 0,0,2,1,0,1, 0,0,2,0,2,1, 0,0,2,1,0,1]);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(v,3));
 g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.computeVertexNormals();
 const m=new THREE.Mesh(g,material);m.castShadow=true;m.receiveShadow=true;return m}
const modelPlacements=[];
function building(x,z,w,d,h,opts={}){const g=new THREE.Group();
 modelPlacements.push({g,x,z,w,d,h,opts});g.position.set(x,0,z);g.rotation.y=opts.rot||0;
 const floors=opts.floors||Math.max(1,Math.round(h/3.4)),cols=opts.cols||Math.max(2,Math.round(w/3.4));
 const front=texMat(facadeTex(opts.wall||pick(wallCols),opts.trim||pick(trimCols),floors,cols,opts.shop),.92);
 const side=texMat(facadeTex(opts.wall||'#e9dfc8',opts.trim||'#6b4a33',floors,Math.max(2,Math.round(d/3.6)),false),.92);
 const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),[side,side,mat(0x8a8578,1),mat(0x8a8578,1),front,side]);
 body.position.y=h/2;body.castShadow=true;body.receiveShadow=true;g.add(body);
 g.add(box(w+.7,.5,d+.7,mat(0xcfc8b8,1),0,.25,0));                       /* plinth */
 g.add(box(w+.55,.42,d+.55,mat(0xf0ead8,1),0,h+.1,0));                   /* cornice */
 if(opts.flat){g.add(box(w-.4,.35,d-.4,mat(0x7d7a70,1),0,h+.42,0));
  g.add(box(w*.34,1.1,d*.3,side,-w*.22,h+1.05,-d*.18));                  /* roof room */
  const tank=cyl(.85,.85,1.5,mat(0x22262b,.7),w*.3,h+1.3,-d*.22,14);g.add(tank)}
 else{const roof=prismRoof(w+1.1,d+1.1,opts.roofH||Math.min(3.2,w*.32),opts.roofMat||pick(roofMats));
  roof.position.y=h+.28;g.add(roof);
  g.add(box(.55,1.3,.55,texMat(brickTex,1),w*.28,h+(opts.roofH||2)*.72,-d*.15))} /* chimney */
 if(opts.shop){const awnMat=texMat(canvasTex(128,64,(c2)=>{for(let i=0;i<8;i++){c2.fillStyle=i%2?(opts.awn||'#c23b2e'):'#f6f0e2';c2.fillRect(i*16,0,16,64)}},4,1),.9);
  const awn=box(w*.92,.14,2.3,awnMat,0,3.55,d/2+1.05);awn.rotation.x=.32;g.add(awn)}
 if(opts.sign){const s=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w*.82,opts.signW||w*.82),(opts.signW||w)*.14),
   new THREE.MeshStandardMaterial({map:signTex(opts.sign,opts.signBg||'#14406b','#ffffff',opts.signSub||''),roughness:.7}));
  s.position.set(0,Math.min(opts.signY||h-.4,h*.82),d/2+.3);g.add(s);
  const back=box(Math.min(w*.82,opts.signW||w*.82)+.25,(opts.signW||w)*.14+.25,.16,mat(0x2c343a,.8),0,Math.min(opts.signY||h-.4,h*.82),d/2+.05);g.add(back)}
 /* v2 detail: AC units, balcony, downpipe */
 const acN=1+Math.floor(rnd()*3);
 for(let i=0;i<acN;i++){const ac=box(1.05,.75,.42,mat(0xd8dde0,.6,.35),(rnd()-.5)*(w-3),2.6+rnd()*Math.max(1,h-3.6),d/2+.24);
  g.add(ac);const fan=cyl(.27,.27,.06,mat(0x5a646a,.7,.3),ac.position.x,ac.position.y,d/2+.48,14);fan.rotation.x=Math.PI/2;g.add(fan)}
 if(h>6&&rnd()<.65){const by=3.4+rnd()*(h-5);g.add(box(w*.62,.18,1.25,mat(0xcfc8b8,1),0,by,d/2+.62));
  for(let rx=-w*.3;rx<=w*.3;rx+=.55)g.add(box(.06,.85,.06,mat(0x3a4248,.6,.5),rx,by+.5,d/2+1.2));
  g.add(box(w*.62,.08,.08,mat(0x3a4248,.6,.5),0,by+.94,d/2+1.2));
  for(let i=0;i<4;i++){const pot=cyl(.2,.15,.34,mat(0xa85a35,.95),-w*.26+i*w*.17,by+.32,d/2+.95,8);g.add(pot);
   const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(.34,1),mat(0x2e7a3e,.95));bush.position.set(pot.position.x,by+.72,d/2+.95);bush.castShadow=true;g.add(bush)}}
 const pipe=cyl(.09,.09,h,mat(0x8a9296,.6,.4),w/2-.35,h/2,d/2+.14,7);g.add(pipe);
 if(opts.porch){for(const px of[-w*.32,w*.32])g.add(cyl(.13,.13,2.7,mat(0xf0ead8,1),px,1.35,d/2+1.5,8));
  const pr=box(w*.85,.16,2.1,pick(roofMats),0,2.85,d/2+1.2);pr.rotation.x=.16;g.add(pr)}
 g.children.forEach(c=>{if(!c.userData.keep)c.userData.codePart=true});
 scene.add(g);
 const rot=Math.abs(Math.sin(opts.rot||0))>.5;
 solids.push({x,z,hw:(rot?d:w)/2+.25,hd:(rot?w:d)/2+.25});
 return g}
/* town houses + shops around grid blocks */
const shopNames=[['TEA STALL','#8a4a1d'],['GROCERY','#1d6b3a'],['PHARMACY','#0f6b6b'],['MOBILE SHOP','#3a3a8a'],
 ['HOTEL','#8a1d3a'],['BAKERY','#a86a1d'],['BOOK HOUSE','#4a2e6b'],['CYCLE SHOP','#22556b']];
let shopI=0;
for(const bx of[-63,-21,21,63])for(const bz of[-84,-42,0,42,84]){
 if(bx==21&&bz==-42)continue; /* bank */ if(bx==-21&&bz==-84)continue; /* police */
 if(bx==63&&bz==84)continue;  /* park pond */
 const n=2+Math.floor(rnd()*2);
 for(let i=0;i<n;i++){const x=bx+(i-(n-1)/2)*12.5+(rnd()-.5)*2,z=bz+(rnd()-.5)*7;
  const isShop=rnd()<.42&&Math.abs(bz)<90;
  if(isShop){const [nm,bg]=shopNames[shopI++%shopNames.length];
   building(x,z,10.5,9,7+rnd()*3.5,{shop:true,sign:nm,signBg:bg,signY:5.6,floors:2,flat:rnd()<.5,awn:bg,rot:bz>0?0:Math.PI})}
  else building(x,z,9.5+rnd()*2.5,8.5+rnd()*2,6+rnd()*5.5,{flat:rnd()<.45,porch:rnd()<.5,rot:bz>0?0:Math.PI})}}
/* BANK */
{const g=building(21,-42,17,13,10,{wall:'#e8e2d2',trim:'#14406b',floors:2,cols:4,flat:true,
  sign:'PORAG BANK',signBg:'#0d3d24',signSub:'SAFE  -  FAST  -  TRUSTED',signY:8.9,signW:16});
 /* gen-bank model has its own columns */
 scene.add(box(19,.5,4.6,mat(0xcfc8b8,1),21,.25,-42+8.6));
 scene.add(box(19,.42,3.2,mat(0xded6c4,1),21,.62,-42+8.1));
 }
/* POLICE STATION */
{building(-21,-84,16,12,8,{wall:'#dfe6ee',trim:'#173a5e',floors:2,cols:4,flat:true,
  sign:'POLICE STATION',signBg:'#122f52',signSub:'PORAG CITY POLICE',signY:7.1,signW:15});
 const stripe=box(16.3,1.1,12.3,mat(0x173a5e,.8),-21,3.1,-84);scene.add(stripe);
 scene.add(box(20,.18,16,mat(0x9aa0a4,1),-21,.09,-70));}
/* village homes */
for(let i=0;i<22;i++){const x=-196+rnd()*72,z=-96+rnd()*192;
 if(Math.abs(z)<9||Math.hypot(x+150,z-52)<21)continue;
 building(x,z,7+rnd()*2.5,6.5+rnd()*2,4.4+rnd()*1.4,{wall:pick(['#f0e2c4','#e8d8b8','#dfe4d2','#f2ddc8']),
  trim:'#6b4a2e',floors:1,cols:2,porch:true,roofH:2.1,roofMat:pick(roofMats),
  rot:x<-168?Math.PI/2:-Math.PI/2})}
/* mosque */
{const g=new THREE.Group();g.position.set(-168,0,-34);scene.add(g);window.__mosqueGroup=g;
 const wall=texMat(facadeTex('#eef3ea','#1d6b4a',1,4,false),.9);
 const body=new THREE.Mesh(new THREE.BoxGeometry(15,6.5,12),wall);body.position.y=3.25;body.castShadow=true;g.add(body);
 const dome=new THREE.Mesh(new THREE.SphereGeometry(4.6,24,14,0,Math.PI*2,0,Math.PI/2),mat(0x1d8a5f,.45,.25));
 dome.position.y=6.5;dome.castShadow=true;g.add(dome);
 g.add(cyl(.09,.09,2.2,mat(0xc9a24a,.35,.8),0,12.2,0,8));
 const cres=new THREE.Mesh(new THREE.TorusGeometry(.55,.13,8,20,Math.PI*1.45),mat(0xc9a24a,.35,.8));
 cres.position.y=13.5;cres.rotation.z=Math.PI*.78;g.add(cres);
 const min=cyl(1.05,1.35,17,wall,9.5,8.5,-3,14);g.add(min);
 g.add(cyl(1.7,1.7,.5,mat(0x1d6b4a,.8),9.5,13.6,-3,14));
 const cap=new THREE.Mesh(new THREE.ConeGeometry(1.65,3.4,14),mat(0x1d8a5f,.5,.2));cap.position.set(9.5,15.6,-3);cap.castShadow=true;g.add(cap);
 solids.push({x:-168,z:-34,hw:8,hd:6.5},{x:-158.5,z:-37,hw:1.6,hd:1.6})}
/* school */
{building(-150,96,20,11,7,{wall:'#f2e6c8',trim:'#8a3a2e',floors:2,cols:6,sign:'PORAG GOVT. HIGH SCHOOL',
  signBg:'#5e2a1d',signY:6.2,signW:19});
 const pole=cyl(.07,.07,8.5,mat(0xd8d8d8,.5,.6),-150,4.25,106,8);scene.add(pole);
 const flagTex=canvasTex(256,154,(g)=>{g.fillStyle='#006a4e';g.fillRect(0,0,256,154);
  g.fillStyle='#f42a41';g.beginPath();g.arc(118,77,46,0,7);g.fill()});
 const flag=new THREE.Mesh(new THREE.PlaneGeometry(3.1,1.85,10,4),
  new THREE.MeshStandardMaterial({map:flagTex,side:THREE.DoubleSide,roughness:.9}));
 flag.position.set(-148.4,7.5,106);flag.name='flag';scene.add(flag);window.__flag=flag}
/* airport terminal + tower */
{building(248,-196,20,12,7,{wall:'#dde4e8',trim:'#22556b',floors:2,cols:5,flat:true,
  sign:'PORAG AIRPORT',signBg:'#14406b',signY:6.2,signW:18});
 const tw=cyl(2.2,2.9,15,texMat(facadeTex('#e8e2d2','#22556b',4,2,false),.9),262,7.5,-176,12);scene.add(tw);
 const cab=cyl(3.4,3.4,2.6,new THREE.MeshStandardMaterial({color:0x7fc4de,roughness:.15,metalness:.35}),262,16.2,-176,12);scene.add(cab);
 const troof=new THREE.Mesh(new THREE.ConeGeometry(4,1.8,12),mat(0xa8432f,.9));troof.position.set(262,18.4,-176);troof.castShadow=true;scene.add(troof);
 solids.push({x:262,z:-176,hw:3.4,hd:3.4});
 const strip=box(17,.14,150,texMat(asphaltTex,.95),228,.07,-168,false);scene.add(strip);roads.push({x:228,z:-168,w:17,d:150});
 for(let z=-238;z<=-98;z+=12){const d=new THREE.Mesh(new THREE.PlaneGeometry(.7,6),mat(0xffffff,.8));
  d.rotation.x=-Math.PI/2;d.position.set(228,.16,z);scene.add(d)}
 for(const s of[-1,1])for(let z=-240;z<=-96;z+=16){const lamp=new THREE.Mesh(new THREE.SphereGeometry(.32,10,8),
   new THREE.MeshStandardMaterial({color:0xfff2c0,emissive:0xffca55,emissiveIntensity:.4}));
  lamp.position.set(228+s*9.2,.55,z);scene.add(lamp)}
 const apron=box(38,.12,44,mat(0x8f9296,1),252,.06,-140,false);scene.add(apron);
 const pad=cyl(7,7,.16,mat(0x4a4f55,1),252,.1,-112,26);scene.add(pad);
 const ring=new THREE.Mesh(new THREE.RingGeometry(5.6,6.3,30),mat(0xffd23e,.8));
 ring.rotation.x=-Math.PI/2;ring.position.set(252,.2,-112);scene.add(ring);
 const hTex=signTex('H','#4a4f55','#ffd23e');const hPlane=new THREE.Mesh(new THREE.PlaneGeometry(4.5,4.5),
  new THREE.MeshBasicMaterial({map:hTex,transparent:true}));hPlane.rotation.x=-Math.PI/2;hPlane.position.set(252,.21,-112);scene.add(hPlane)}
/* park gazebo + benches + market stalls */
{const gz=new THREE.Group();gz.position.set(63,0,63);scene.add(gz);
 gz.add(cyl(4.6,4.9,.5,mat(0xcfc8b8,1),0,.25,0,8));
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2;gz.add(cyl(.14,.14,3.1,mat(0xf0ead8,1),Math.cos(a)*4,2,Math.sin(a)*4,8))}
 const gr=new THREE.Mesh(new THREE.ConeGeometry(5.6,2.6,8),pick(roofMats));gr.position.y=4.8;gr.castShadow=true;gz.add(gr);
 solids.push({x:63,z:63,hw:4.6,hd:4.6});
 for(let i=0;i<10;i++){const x=44+rnd()*38,z=44+rnd()*38;if(Math.hypot(x-63,z-63)<8)continue;
  const b=new THREE.Group();b.position.set(x,0,z);b.rotation.y=rnd()*3;
  b.add(box(2.2,.14,.62,mat(0x7a5636,.95),0,.55,0));b.add(box(2.2,.55,.12,mat(0x7a5636,.95),0,.95,-.3));
  b.add(box(.14,.55,.55,mat(0x333a40,.8),-.9,.27,0));b.add(box(.14,.55,.55,mat(0x333a40,.8),.9,.27,0));scene.add(b)}
 for(let i=0;i<7;i++){const x=-58+i*7.5,z=31;const st=new THREE.Group();st.position.set(x,0,z);scene.add(st);(window.__stallGroups=window.__stallGroups||[]).push(st);
  st.add(box(3.6,1.05,2,mat(0x8a6a44,1),0,.55,0));
  for(const px of[-1.65,1.65])for(const pz of[-.9,.9])st.add(cyl(.07,.07,2.7,mat(0x6b4a2c,1),px,1.35,pz,6));
  const awn=box(4.1,.12,2.9,texMat(canvasTex(128,64,(c2)=>{for(let j=0;j<8;j++){c2.fillStyle=j%2?pick(['#c23b2e','#1d7a4a','#2255aa','#e08a1d']):'#f6f0e2';c2.fillRect(j*16,0,16,64)}},3,1),.95),0,2.85,0);
  awn.rotation.x=.18;st.add(awn);
  for(let f=0;f<9;f++){const fr=new THREE.Mesh(new THREE.SphereGeometry(.27,9,7),mat(pick([0xe84a2e,0xf2a41d,0x7ab648,0xd83a5e]),.7));
   fr.position.set(-1.4+rnd()*2.8,1.22,-.6+rnd()*1.2);fr.castShadow=true;st.add(fr)}
  solids.push({x,z,hw:2,hd:1.3})}}

/* ---------------- trees / lamps / hills ---------------- */
const treePos=[];
function treeSpot(x,z,s=1){treePos.push({x,z,s})}
for(let i=0;i<330;i++){const x=-300+rnd()*600,z=-300+rnd()*600;
 if(Math.abs(x)<118&&Math.abs(z)<122&&rnd()<.82)continue;
 if(inRiver(x,z)||Math.abs(z)<10&&x>110)continue;
 if(x>208&&x<272&&z>-248&&z<-88)continue;
 if(solids.some(s=>Math.abs(x-s.x)<s.hw+2.4&&Math.abs(z-s.z)<s.hd+2.4))continue;
 if(roads.some(r=>Math.abs(x-r.x)<r.w/2+1.6&&Math.abs(z-r.z)<r.d/2+1.6))continue;
 treeSpot(x,z,.8+rnd()*.75)}
for(let i=0;i<44;i++)treeSpot(44+rnd()*40,42+rnd()*42,.9+rnd()*.6);       /* park */
for(let i=0;i<26;i++){const a=rnd()*Math.PI*2;treeSpot(-150+Math.cos(a)*18,52+Math.sin(a)*18,.85+rnd()*.5)}
for(const x of[-90,-48,-6,36,78])for(let z=-112;z<=112;z+=28)if(rnd()<.75)treeSpot(x,z+(rnd()-.5)*5,.75+rnd()*.4);
{const trunkG=new THREE.CylinderGeometry(.17,.3,2.5,7);trunkG.translate(0,1.25,0);
 const canG=new THREE.IcosahedronGeometry(1.85,1);canG.translate(0,4.1,0);
 const can2G=new THREE.IcosahedronGeometry(1.25,1);can2G.translate(.9,3.2,.4);
 const trunkM=texMat(canvasTex(64,128,(g)=>{g.fillStyle='#6b4a2e';g.fillRect(0,0,64,128);
  for(let i=0;i<130;i++){g.fillStyle=`rgba(40,24,12,${.25+rnd()*.4})`;g.fillRect(rnd()*64,rnd()*128,3,9+rnd()*18)}}),1);
 const leafTex=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#ffffff';g.fillRect(0,0,w,h);
 for(let i=0;i<2600;i++){const v=120+rnd()*135;g.fillStyle=`rgb(${v*.55|0},${v|0},${v*.5|0})`;
  g.beginPath();g.ellipse(rnd()*w,rnd()*h,2.4+rnd()*3.4,1.4+rnd()*2.2,rnd()*3,0,7);g.fill()}},2,2);
 const canM=new THREE.MeshStandardMaterial({map:leafTex,roughness:.95,flatShading:true,color:0xffffff});
 const trunks=new THREE.InstancedMesh(trunkG,trunkM,treePos.length);
 const cans=new THREE.InstancedMesh(canG,canM,treePos.length);
 const cans2=new THREE.InstancedMesh(can2G,canM,treePos.length);
 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),col=new THREE.Color();
 treePos.forEach((t,i)=>{e.set(0,rnd()*Math.PI*2,0);q.setFromEuler(e);
  m4.compose(new THREE.Vector3(t.x,0,t.z),q,new THREE.Vector3(t.s,t.s*(0.9+rnd()*.35),t.s));
  trunks.setMatrixAt(i,m4);cans.setMatrixAt(i,m4);cans2.setMatrixAt(i,m4);
  col.setHSL(.27+rnd()*.05,.42+rnd()*.18,.24+rnd()*.11);cans.setColorAt(i,col);
  col.offsetHSL(.01,0,.045);cans2.setColorAt(i,col)});
 trunks.castShadow=cans.castShadow=cans2.castShadow=true;
 const can3G=new THREE.IcosahedronGeometry(.95,1);can3G.translate(-.95,3.45,-.35);
 const cans3=new THREE.InstancedMesh(can3G,canM,treePos.length);
 treePos.forEach((t,i)=>{e.set(0,i*1.7,0);q.setFromEuler(e);
  m4.compose(new THREE.Vector3(t.x,0,t.z),q,new THREE.Vector3(t.s,t.s,t.s));cans3.setMatrixAt(i,m4);
  col.setHSL(.27+((i*37)%10)*.006,.55,.3+((i*53)%10)*.012);cans3.setColorAt(i,col)});
 cans3.castShadow=true;scene.add(trunks,cans,cans2,cans3)}
/* palms by river/pond */
for(let i=0;i<20;i++){const x=i<12?RIVER.x0-6.5:-150+(rnd()-.5)*36,z=i<12?-260+rnd()*520:52+(rnd()-.5)*36;
 if(Math.abs(z)<10)continue;const p=new THREE.Group();p.position.set(x,0,z);p.rotation.y=rnd()*3;scene.add(p);
 let px=0;for(let sgm=0;sgm<5;sgm++){const seg=cyl(.15,.2,1.25,mat(0x8a6a48,1),px,.6+sgm*1.15,0,7);
  seg.rotation.z=.1;px+=.13;p.add(seg)}
 for(let f=0;f<8;f++){const fr=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.62,6,1),
   new THREE.MeshStandardMaterial({color:0x2e8a4a,side:THREE.DoubleSide,roughness:.95}));
  const pos=fr.geometry.attributes.position;
  for(let vi=0;vi<pos.count;vi++){const vx=pos.getX(vi);pos.setY(vi,-Math.pow(Math.max(0,vx),2)*.16)}
  fr.geometry.computeVertexNormals();
  fr.position.set(px+.7,6.1,0);fr.rotation.y=f/8*Math.PI*2;fr.rotation.z=.5;fr.castShadow=true;
  const holder=new THREE.Group();holder.rotation.y=f/8*Math.PI*2;fr.position.set(1.55,6.15,0);fr.rotation.set(0,0,.42);
  holder.add(fr);holder.position.x=px;p.add(holder)}}
/* river bank rocks */
{const rockG=new THREE.IcosahedronGeometry(.8,0);
 const rocks=new THREE.InstancedMesh(rockG,mat(0x8a8d90,1),130);
 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
 for(let i=0;i<130;i++){const side=i%2?RIVER.x0-2.2:RIVER.x1+2.2;
  e.set(rnd()*3,rnd()*3,rnd()*3);q.setFromEuler(e);const sc=.5+rnd()*1.3;
  m4.compose(new THREE.Vector3(side+(rnd()-.5)*2.4,.05,-300+rnd()*600),q,new THREE.Vector3(sc,sc*.65,sc));
  rocks.setMatrixAt(i,m4)}
 rocks.castShadow=true;rocks.receiveShadow=true;scene.add(rocks)}
/* street lamps (emissive at night) */
const lampHeads=[];const lampHeadMat=new THREE.MeshStandardMaterial({color:0xfff2c0,emissive:0xffca55,emissiveIntensity:.15});
for(const x of[-84,-42,0,42,84])for(let z=-105;z<=105;z+=35){const side=(z/35)%2?1:-1;
 const pole=cyl(.08,.11,5.6,mat(0x3a4248,.6,.5),x+side*6,2.8,z,7);scene.add(pole);
 const arm=box(1.7,.1,.1,mat(0x3a4248,.6,.5),x+side*5.2,5.6,z);scene.add(arm);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),lampHeadMat);
 head.position.set(x+side*4.5,5.5,z);scene.add(head);lampHeads.push(head)}
const hillTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#6d8d58';g.fillRect(0,0,w,h);
 for(let i=0;i<5200;i++){g.fillStyle=`hsla(${95+rnd()*35},42%,${18+rnd()*26}%,.85)`;
  g.beginPath();g.arc(rnd()*w,rnd()*h,2+rnd()*5,0,7);g.fill()}},6,3);
/* hills ring */
for(let i=0;i<26;i++){const a=i/26*Math.PI*2,d=480+rnd()*140;
 const hg=new THREE.ConeGeometry(130+rnd()*110,44+rnd()*46,36,5);
 const hp=hg.attributes.position;
 for(let vi=0;vi<hp.count;vi++){const vy=hp.getY(vi);
  if(vy>-20){hp.setX(vi,hp.getX(vi)*(1+(rnd()-.5)*.34));hp.setZ(vi,hp.getZ(vi)*(1+(rnd()-.5)*.34));
   hp.setY(vi,vy+(rnd()-.5)*7)}}
 hg.computeVertexNormals();
 const hill=new THREE.Mesh(hg,
  new THREE.MeshStandardMaterial({map:hillTex,color:new THREE.Color().setHSL(.35,.3,.3+rnd()*.08),roughness:1,flatShading:true}));
 hill.position.set(Math.cos(a)*d,-4,Math.sin(a)*d);hill.rotation.y=rnd()*3;scene.add(hill)}
/* grass tufts + wildflowers near town/village/park */
{const tuftTex=canvasTex(64,64,(g)=>{g.clearRect(0,0,64,64);
  for(let i=0;i<26;i++){g.strokeStyle=`hsl(${95+rnd()*30},55%,${28+rnd()*22}%)`;g.lineWidth=2.4;
   const x=8+rnd()*48;g.beginPath();g.moveTo(x,64);g.quadraticCurveTo(x+(rnd()-.5)*14,34,x+(rnd()-.5)*26,4+rnd()*20);g.stroke()}});
 const tuftG=new THREE.PlaneGeometry(1.15,1.0);tuftG.translate(0,.48,0);
 const tuftM=new THREE.MeshStandardMaterial({map:tuftTex,transparent:true,alphaTest:.32,side:THREE.DoubleSide,roughness:1});
 const spots=[];
 for(let i=0;i<2600&&spots.length<1500;i++){const x=-230+rnd()*430,z=-150+rnd()*300;
  if(roads.some(r=>Math.abs(x-r.x)<r.w/2+1&&Math.abs(z-r.z)<r.d/2+1))continue;
  if(solids.some(s2=>Math.abs(x-s2.x)<s2.hw+1&&Math.abs(z-s2.z)<s2.hd+1))continue;
  if(inRiver(x,z))continue;if(Math.abs(x)<112&&Math.abs(z)<118&&rnd()<.86)continue;spots.push([x,z])}
 const tufts=new THREE.InstancedMesh(tuftG,tuftM,spots.length*2);
 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
 spots.forEach(([x,z],i)=>{const sc=.7+rnd()*.9;
  e.set(0,rnd()*3,0);q.setFromEuler(e);
  m4.compose(new THREE.Vector3(x,0,z),q,new THREE.Vector3(sc,sc,sc));tufts.setMatrixAt(i*2,m4);
  e.set(0,rnd()*3+Math.PI/2,0);q.setFromEuler(e);
  m4.compose(new THREE.Vector3(x,0,z),q,new THREE.Vector3(sc,sc,sc));tufts.setMatrixAt(i*2+1,m4)});
 scene.add(tufts);
 const flG=new THREE.IcosahedronGeometry(.13,0);
 const flM=new THREE.MeshStandardMaterial({roughness:.8});
 const flowers=new THREE.InstancedMesh(flG,flM,420);const col=new THREE.Color();
 for(let i=0;i<420;i++){const [x,z]=spots[Math.floor(rnd()*spots.length)]||[0,0];
  m4.compose(new THREE.Vector3(x+(rnd()-.5)*2,.34,z+(rnd()-.5)*2),new THREE.Quaternion(),new THREE.Vector3(1,1,1));
  flowers.setMatrixAt(i,m4);col.setHSL(rnd(),.75,.62);flowers.setColorAt(i,col)}
 scene.add(flowers)}
/* boundary fence posts village */
for(let x=-205;x<=-118;x+=7){scene.add(box(.14,1,.14,mat(0x8a6a44,1),x,.5,-104));scene.add(box(.14,1,.14,mat(0x8a6a44,1),x,.5,112))}

/* ---------------- v2 props & detail ---------------- */
/* traffic lights */
const trafficLights=[];
for(const cx of[-42,42])for(const cz of[-21,63])for(const [ox,oz] of[[6.4,6.4],[-6.4,-6.4]]){
 const g=new THREE.Group();g.position.set(cx+ox,0,cz+oz);scene.add(g);
 g.add(cyl(.09,.12,4.6,mat(0x2c343a,.6,.5),0,2.3,0,8));
 g.add(box(.42,1.15,.34,mat(0x1c2126,.7),0,4.35,0));
 const cols=[0xff3b30,0xffcc00,0x2ecc71];const bulbs=[];
 cols.forEach((c,i)=>{const b=new THREE.Mesh(new THREE.CircleGeometry(.13,14),
  new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.15}));
  b.position.set(0,4.72-i*.37,.18);g.add(b);bulbs.push(b.material)});
 g.rotation.y=ox>0?Math.PI:0;trafficLights.push(bulbs)}
/* village haystacks, tube wells, clotheslines */
for(let i=0;i<14;i++){const x=-205+rnd()*80,z=-110+rnd()*220;
 if(Math.abs(z)<9||Math.abs(x+168)<7)continue;
 const hay=new THREE.Mesh(new THREE.ConeGeometry(1.7,2.7,12),texMat(canvasTex(128,128,(g)=>{
  g.fillStyle='#c2a24e';g.fillRect(0,0,128,128);
  for(let j=0;j<700;j++){g.strokeStyle=`hsla(42,55%,${32+rnd()*30}%,.8)`;const xx=rnd()*128,yy=rnd()*128;
   g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+(rnd()-.5)*8,yy+9+rnd()*14);g.stroke()}},2,2),1));
 hay.position.set(x,1.35,z);hay.castShadow=true;scene.add(hay)}
for(const [x,z] of[[-176,18],[-158,-58],[-186,72],[-146,-88]]){
 const tw=new THREE.Group();tw.position.set(x,0,z);scene.add(tw);
 tw.add(cyl(.32,.38,1.15,mat(0x1d7a4a,.55,.35),0,.58,0,12));
 const spout=cyl(.09,.09,.85,mat(0x1d7a4a,.55,.35),.42,.95,0,8);spout.rotation.z=1.05;tw.add(spout);
 const handle=box(1.25,.09,.09,mat(0x8a2e2e,.6,.3),-.45,1.5,0);handle.rotation.z=-.42;tw.add(handle);
 tw.add(box(1.7,.18,1.7,mat(0xbdb8aa,1),0,.09,0));solids.push({x,z,hw:.8,hd:.8})}
for(const [x,z,ry] of[[-182,-18,.4],[-154,34,-.3],[-190,58,.9]]){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
 for(const px of[-2.6,2.6])g.add(cyl(.06,.06,2.3,mat(0x6b4a2c,1),px,1.15,0,6));
 const line=cyl(.02,.02,5.2,mat(0xe8e8e8,.8),0,2.24,0,5);line.rotation.z=Math.PI/2;g.add(line);
 for(let i=0;i<5;i++){const cloth=box(.82,1.05,.05,mat(pick([0xe84a6e,0x2e8ad8,0xf2c41d,0x3ab648,0xf2f2f2]),.95),-2+i,1.68,0);
  cloth.rotation.x=(rnd()-.5)*.14;g.add(cloth)}}
/* airport hangar + fuel tanks + windsock */
{const hangar=new THREE.Group();hangar.position.set(262,0,-128);scene.add(hangar);
 const shell=new THREE.Mesh(new THREE.CylinderGeometry(8.5,8.5,17,20,1,true,0,Math.PI),
  new THREE.MeshStandardMaterial({color:0x7d94a6,roughness:.55,metalness:.45,side:THREE.DoubleSide}));
 shell.rotation.z=Math.PI/2;shell.rotation.y=Math.PI/2;shell.position.y=.2;shell.castShadow=true;hangar.add(shell);
 const back=new THREE.Mesh(new THREE.CircleGeometry(8.5,20,0,Math.PI),mat(0x5d7484,.7,.3));
 back.position.set(0,.2,-8.5);hangar.add(back);
 solids.push({x:262,z:-128,hw:8.5,hd:8.5});
 for(const [x,z] of[[238,-206],[243,-206]]){const tank=cyl(2.1,2.1,4.6,mat(0xe8e2d2,.5,.4),x,2.3,z,16);scene.add(tank);
  scene.add(cyl(2.2,2.2,.35,mat(0xc23b2e,.7),x,4.75,z,16));solids.push({x,z,hw:2.2,hd:2.2})}
 const ws=new THREE.Group();ws.position.set(216,0,-150);scene.add(ws);
 ws.add(cyl(.07,.1,6.5,mat(0xd8d8d8,.5,.6),0,3.25,0,8));
 const sock=new THREE.Mesh(new THREE.ConeGeometry(.55,2.6,12,1,true),
  new THREE.MeshStandardMaterial({color:0xf26a1d,side:THREE.DoubleSide,roughness:.9}));
 sock.rotation.z=Math.PI/2.25;sock.position.set(1.35,6.15,0);sock.name='windsock';ws.add(sock);window.__sock=sock}
/* birds */
const birds=[];
for(let i=0;i<14;i++){const b=new THREE.Group();
 const wingM=new THREE.MeshBasicMaterial({color:0x2c3e50,side:THREE.DoubleSide});
 const w1=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.42),wingM);w1.position.x=-.72;
 const w2=w1.clone();w2.position.x=.72;b.add(w1,w2);
 b.position.set(-160+rnd()*320,42+rnd()*26,-160+rnd()*320);
 b.userData={w1,w2,ph:rnd()*7,sp:5+rnd()*4,dir:rnd()*Math.PI*2};scene.add(b);birds.push(b)}
/* town plaza paving under blocks */
for(const bx of[-63,-21,21,63])for(const bz of[-84,-42,0,42,84]){
 const slab=box(27,.1,27,texMat(paveTex,1),bx,.04,bz,false);scene.add(slab)}
/* ---------------- v2 real 3D models (generated + CC0) ---------------- */
const V2_MODELS={genHouse:'gen-house',genBank:'gen-bank',genTree:'gen-tree',
 shop1:'shop1',shop2:'shop2',shop3:'shop3',house2:'house2',house3:'house3',
 policeStation:'police',mosque:'mosque',stall:'stall',bench:'bench',lamp:'lamp',crate:'crate',pine:'tree-pine'};
const v2Cache={};
function loadV2(name){if(!v2Cache[name])v2Cache[name]=new Promise((res,rej)=>
 new GLTFLoader().load('assets/models-v2/'+V2_MODELS[name]+'.glb',g=>res(g.scene),undefined,rej));
 return v2Cache[name]}
function placeModel(sceneObj,w,h,d,tint){
 const inner=sceneObj.clone(true);
 inner.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;
  if(tint&&o.material&&o.material.color){o.material=o.material.clone();o.material.color.lerp(new THREE.Color(tint),.68)}}});
 const b=new THREE.Box3().setFromObject(inner),sz=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
 inner.scale.set(w/Math.max(sz.x,.01),h/Math.max(sz.y,.01),d/Math.max(sz.z,.01));
 inner.position.set(-c.x*inner.scale.x,-b.min.y*inner.scale.y,-c.z*inner.scale.z);
 const wrap=new THREE.Group();wrap.add(inner);return wrap}
const TINTS=[0xffffff,0xffd9a0,0x9fe3b8,0xffa8a8,0x9fc4f2,0xf2e38a,0xc8a8f2,0x8fe0d8,0xf2b8d8];
async function populateV2Models(){
 const names=Object.keys(V2_MODELS);const loaded={};
 await Promise.all(names.map(async n=>{try{loaded[n]=await loadV2(n)}catch(e){console.warn('v2 model failed',n,e)}}));
 let placed=0;
 for(const pl of modelPlacements){
  const o=pl.opts;let key=o.model;
  if(!key){if(o.sign=='PORAG BANK')key='genBank';
   else if(o.sign=='POLICE STATION')key='policeStation';
   else if(o.shop)key=pick(['shop1','shop2','shop3']);
   else if(pl.h<5.4)key=pick(['genHouse','genHouse','house2','house3']);
   else key=pick(['shop2','shop3','house3'])}
  const src=loaded[key];if(!src)continue;
  /* remove code-built parts, keep sign plane + its backing */
  [...pl.g.children].forEach(c=>{if(c.userData.codePart&&!(c.geometry&&c.geometry.type=='PlaneGeometry'))pl.g.remove(c)});
  const tint=pick(TINTS);
  pl.g.add(placeModel(src,pl.w,pl.h,pl.d,tint));placed++}
 /* mosque model replaces code mosque */
 if(loaded.mosque&&window.__mosqueGroup){window.__mosqueGroup.clear();
  window.__mosqueGroup.add(placeModel(loaded.mosque,17,11,14,null))}
 /* generated trees: park + town streets + village (clones, shared geometry) */
 if(loaded.genTree){const spots=treePos.filter((t,i)=>i%7==0).slice(0,64);
  for(const t of spots){const m=placeModel(loaded.genTree,4.6*t.s,6.4*t.s,4.6*t.s,pick(TINTS));
   m.position.set(t.x,0,t.z);m.rotation.y=t.x*1.3+t.z;scene.add(m)}}
 if(loaded.pine){const spots=treePos.filter((t,i)=>i%5==2).slice(0,70);
  for(const t of spots){const m=placeModel(loaded.pine,3.4*t.s,7*t.s,3.4*t.s,null);
   m.position.set(t.x,0,t.z);m.rotation.y=t.z*1.7;scene.add(m)}}
 /* benches + crates + stalls props */
 if(loaded.bench)for(let i=0;i<12;i++){const m=placeModel(loaded.bench,2.2,1,0.8,null);
  m.position.set(46+rnd()*34,0,46+rnd()*34);m.rotation.y=rnd()*3;scene.add(m)}
 if(loaded.stall&&(window.__stallGroups))for(const st of window.__stallGroups){st.clear();
  st.add(placeModel(loaded.stall,4.2,3,3,null))}
 if(loaded.lamp)for(const x of[-42,42])for(let z=-84;z<=84;z+=42){
  const m=placeModel(loaded.lamp,1.2,5.6,2.4,null);m.position.set(x+6,0,z);m.rotation.y=Math.PI/2;scene.add(m)}
 if(loaded.crate)for(let i=0;i<16;i++){const m=placeModel(loaded.crate,1,1,1,null);
  m.position.set(-56+rnd()*44,0,34.5+rnd()*3);m.rotation.y=rnd()*3;scene.add(m)}
 console.log('v2 models placed',placed,'of',modelPlacements.length);
 window.__v2Placed=placed;
}
populateV2Models();
/* ---------------- models ---------------- */
const loader=new GLTFLoader();
const modelCache={};
function loadModel(name){if(!modelCache[name])modelCache[name]=new Promise((res,rej)=>
 loader.load('assets/models/'+name+'.glb',g=>res(g),undefined,rej));return modelCache[name]}
function fitModel(obj,targetLen,axis='z'){const b=new THREE.Box3().setFromObject(obj);
 const s=b.getSize(new THREE.Vector3());const cur=axis=='y'?s.y:Math.max(s.x,s.z);
 obj.scale.setScalar(targetLen/cur);
 const b2=new THREE.Box3().setFromObject(obj);obj.position.y=-b2.min.y;
 const wrap=new THREE.Group();wrap.add(obj);return wrap}
const MODEL_DEF={ /* name: [length, rotOffset] front conventions measured from preview render */
 sedan:[4.5,0],sports:[4.5,0],pickup:[5,0],police:[4.6,0],
 heli:[10.5,0],plane:[9.5,0],jet:[13,0],boat:[6.2,0]};
async function vehicleMesh(kind){const g=await loadModel(kind);const [len,off]=MODEL_DEF[kind];
 const inner=skeletonClone(g.scene);inner.rotation.y=off;
 inner.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 return fitModel(inner,len)}
async function personMesh(name,height=1.75){const g=await loadModel(name);
 const inner=skeletonClone(g.scene);
 inner.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});
 const wrap=fitModel(inner,height,'y');
 return {wrap,anims:g.animations}}

/* ---------------- player ---------------- */
const player={pos:new THREE.Vector3(6,0,14),heading:Math.PI,vy:0,onGround:true,speed:0,
 group:new THREE.Group(),mixer:null,walk:null,run:null,idle:null,mode:'foot',vehicle:null};
scene.add(player.group);
let heroReady=false;
(async()=>{try{const g=await new Promise((res,rej)=>loader.load('assets/models-v2/hero-jacket.glb',res,undefined,rej));
  const inner=g.scene;inner.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});
  const wrap=fitModel(inner,1.8,'y');player.group.add(wrap);
  player.mixer=new THREE.AnimationMixer(inner);
  const clip=g.animations.find(a=>/walk/i.test(a.name))||g.animations[0];
  if(clip){player.walk=player.mixer.clipAction(clip);player.walk.play();player.walk.paused=true}
  heroReady=true;console.log('hero loaded',g.animations.map(a=>a.name));
 }catch(e){console.warn('hero failed, fallback man',e);
  const {wrap,anims}=await personMesh('Casual_Male',1.8);player.group.add(wrap);
  player.mixer=new THREE.AnimationMixer(wrap);
  const clip=anims.find(a=>a.name=='Walk');if(clip){player.walk=player.mixer.clipAction(clip);player.walk.play();player.walk.paused=true}
  heroReady=true}
 checkReady()})();

/* ---------------- NPC people + police officers ---------------- */
const npcs=[];
async function makeNPC(model,x,z,route,radius=1,police=false){
 const {wrap,anims}=await personMesh(model,1.72+rnd()*.1);wrap.position.set(x,0,z);scene.add(wrap);
 if(police)wrap.traverse(o=>{if(o.isMesh&&o.material&&o.material.color){o.material=o.material.clone();o.material.color.lerp(new THREE.Color(0x8fb6dd),.38)}});
 const mixer=new THREE.AnimationMixer(wrap);
 const walkC=anims.find(a=>a.name=='Walk'),idleC=anims.find(a=>a.name=='Idle');
 const walk=walkC?mixer.clipAction(walkC):null,idle=idleC?mixer.clipAction(idleC):null;
 if(walk)walk.play();
 const npc={group:wrap,mixer,walk,idle,route,wp:Math.floor(rnd()*route.length),speed:1.1+rnd()*.7,police,heading:0,pause:rnd()*3};
 npcs.push(npc);return npc}
const sidewalkRoute=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
(async()=>{
 const models=['Casual_Male','Casual_Female','Worker_Male'];
 for(let i=0;i<16;i++){const bx=pick([-84,-42,0,42,84])+pick([-6.1,6.1]),bz=-100+rnd()*200;
  makeNPC(models[i%3],bx,bz,sidewalkRoute(bx-14,bz-16,bx+14,bz+16))}
 for(let i=0;i<6;i++)makeNPC(models[i%3],-185+rnd()*55,-70+rnd()*140,sidewalkRoute(-190,-60,-130,60));
 for(let i=0;i<4;i++)makeNPC('BlueSoldier_Male',-30+i*6,-70,sidewalkRoute(-34,-72,-8,-66),1,true);
 makeNPC('BlueSoldier_Male',27,-31,sidewalkRoute(14,-30,30,-30),1,true);   /* bank guard */
 makeNPC('Worker_Male',246,-188,sidewalkRoute(240,-190,256,-186));
})();

/* ---------------- vehicles ---------------- */
const vehicles=[];let vehSeq=0;
async function makeVehicle(kind,type,x,z,heading,opts={}){
 const mesh=await vehicleMesh(kind);mesh.position.set(x,opts.y||0,z);scene.add(mesh);
 const v={id:vehSeq++,kind,type,mesh,pos:mesh.position,heading,speed:0,vy:0,name:opts.name||kind,
  maxSpeed:opts.maxSpeed||30,accel:opts.accel||13,turn:opts.turn||1.7,radius:opts.radius||2.1,
  police:!!opts.police,traffic:!!opts.traffic,route:opts.route||null,wp:0,parked:!opts.traffic,
  lightBar:null,rotor:null};
 if(type=='heli'){const rotor=new THREE.Group();
  for(let i=0;i<2;i++){const blade=box(10.6,.07,.42,mat(0x22262b,.5,.4),0,0,0);blade.rotation.y=i*Math.PI/2;rotor.add(blade)}
  rotor.position.y=4.35;mesh.add(rotor);v.rotor=rotor}
 if(v.police){const bar=new THREE.Group();
  const red=box(.62,.24,.4,new THREE.MeshStandardMaterial({color:0xff2a2a,emissive:0xff2222,emissiveIntensity:.4}),-.36,0,0);
  const blue=box(.62,.24,.4,new THREE.MeshStandardMaterial({color:0x2244ff,emissive:0x2244ff,emissiveIntensity:.4}),.36,0,0);
  bar.add(red,blue);bar.position.y=1.62;mesh.add(bar);v.lightBar={red:red.material,blue:blue.material}}
 mesh.rotation.y=heading;vehicles.push(v);checkReady();return v}
const carSpots=[[8,8,'sedan','City Sedan'],[-8,-30,'sports','Sports Car'],[48,14,'pickup','Pickup Truck'],
 [-48,48,'sedan','City Sedan'],[90,-14,'sports','Sports Car'],[-90,-70,'pickup','Pickup Truck'],
 [14,70,'sedan','Taxi Sedan'],[-140,7,'pickup','Village Pickup'],[196,7,'sedan','City Sedan'],[48,-70,'sports','Sports Car']];
carSpots.forEach(([x,z,k,n],i)=>makeVehicle(k,'car',x,z,(i%4)*Math.PI/2,{name:n,maxSpeed:k=='sports'?40:31,accel:k=='sports'?19:13}));
makeVehicle('police','car',-27,-70,Math.PI/2,{name:'Police Car',police:true,maxSpeed:38,accel:17});
makeVehicle('police','car',-14,-70,Math.PI/2,{name:'Police Car',police:true,maxSpeed:38,accel:17});
makeVehicle('boat','boat',150,42,0,{name:'Speed Boat',y:-.28,maxSpeed:24,accel:9,turn:1.1,radius:2.6});
makeVehicle('boat','boat',162,-58,Math.PI,{name:'Speed Boat',y:-.28,maxSpeed:24,accel:9,turn:1.1,radius:2.6});
makeVehicle('heli','heli',252,-112,Math.PI,{name:'Helicopter',maxSpeed:34,accel:14,turn:1.5,radius:3.4});
makeVehicle('heli','heli',84,126,0,{name:'Helicopter',maxSpeed:34,accel:14,turn:1.5,radius:3.4});
makeVehicle('plane','plane',228,-128,Math.PI,{name:'Propeller Plane',maxSpeed:52,accel:15,turn:.85,radius:3.6});
makeVehicle('jet','jet',246,-154,Math.PI,{name:'Fighter Jet',maxSpeed:86,accel:20,turn:.7,radius:4.2});
/* traffic */
const trafficRoutes=[sidewalkRoute(-42,-63,42,63),sidewalkRoute(-84,-105,84,105),sidewalkRoute(0,-21,84,63)];
['sedan','pickup','sports','sedan','pickup','sedan'].forEach((k,i)=>{
 const r=trafficRoutes[i%3];makeVehicle(k,'car',r[0][0]+3,r[0][1],0,{name:'Traffic',traffic:true,route:r,maxSpeed:11,accel:6,turn:1.6})});
/* police chasers (spawned from station cars) */
const chasers=[];

/* ---------------- game state / missions ---------------- */
const game={started:false,paused:false,money:500,wanted:0,wantedCool:0,hitCool:0,time:10.2,mapOpen:false};
const MISSIONS=[
 {title:'Delivery Run',text:'Take the parcel to the Tea Stall market.',stages:[{x:-42,z:31,r:5}],reward:150},
 {title:'Taxi Ride',text:'Pick up the passenger at the park gazebo.',stages:[{x:63,z:63,r:6},{x:21,z:-31,r:6,note:'Drop the passenger at Porag Bank.'}],reward:250},
 {title:'Bank Deposit',text:'Drive to Porag Bank and deposit the cash.',stages:[{x:21,z:-31,r:6}],reward:200},
 {title:'Village Visit',text:'Cross the bridge road west and visit the village mosque.',stages:[{x:-168,z:-26,r:7}],reward:300},
 {title:'Checkpoint Race',text:'Hit every checkpoint. Fast!',stages:[{x:84,z:-105,r:7},{x:84,z:105,r:7},{x:-84,z:105,r:7},{x:-84,z:-105,r:7},{x:0,z:0,r:7}],reward:500},
 {title:'Boat Delivery',text:'Get in a boat and sail to the south dock marker.',stages:[{x:156,z:120,r:9,need:'boat'}],reward:400},
 {title:'Airport Run',text:'Drive over the bridge to Porag Airport.',stages:[{x:240,z:-186,r:9}],reward:350},
 {title:'Helicopter Ring',text:'Fly a helicopter through the golden ring over the river.',stages:[{x:156,z:0,y:26,r:10,need:'heli'}],reward:600},
 {title:'School Delivery',text:'Take the books to Porag Govt. High School.',stages:[{x:-150,z:104,r:7}],reward:300},
 {title:'Jet Flight',text:'Fly the fighter jet through the ring over the town.',stages:[{x:0,z:-40,y:55,r:14,need:'jet'}],reward:800},
];
let missionI=0,stageI=0;
const beacon=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.6,42,20,1,true),
 new THREE.MeshBasicMaterial({color:0xffd23e,transparent:true,opacity:.34,side:THREE.DoubleSide,depthWrite:false}));
scene.add(beacon);
const ringMesh=new THREE.Mesh(new THREE.TorusGeometry(6,.45,10,30),
 new THREE.MeshStandardMaterial({color:0xffd23e,emissive:0xcc9900,emissiveIntensity:.7,roughness:.4}));
scene.add(ringMesh);
function curStage(){return MISSIONS[missionI%MISSIONS.length].stages[stageI]}
function refreshMissionUI(){const m=MISSIONS[missionI%MISSIONS.length],s=curStage();
 $('missionTitle').textContent='Mission: '+m.title+(m.stages.length>1?` (${stageI+1}/${m.stages.length})`:'');
 $('missionText').textContent=s.note||m.text;
 beacon.position.set(s.x,(s.y||0)+21,s.z);
 ringMesh.visible=!!s.y;if(s.y)ringMesh.position.set(s.x,s.y,s.z)}
function toast(msg,ms=2600){const t=$('toast');t.textContent=msg;t.style.display='block';
 clearTimeout(t._h);t._h=setTimeout(()=>t.style.display='none',ms)}
function addMoney(n){game.money=Math.max(0,game.money+n);$('money').textContent='TK '+game.money}
function refreshStars(){$('stars').textContent=game.wanted?'★'.repeat(game.wanted)+'☆'.repeat(5-game.wanted):''}
function addWanted(n,why){if(game.wantedCool>0)return;game.wanted=clamp(game.wanted+n,0,5);game.wantedCool=4;refreshStars();
 if(n>0)toast('Wanted! '+why+'  Police are coming!',2200)}

/* ---------------- audio (synth, no files) ---------------- */
let AC=null;function beep(f,d=.16,type='sine',g=.12){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();
 const o=AC.createOscillator(),gn=AC.createGain();o.type=type;o.frequency.value=f;
 gn.gain.setValueAtTime(g,AC.currentTime);gn.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);
 o.connect(gn).connect(AC.destination);o.start();o.stop(AC.currentTime+d)}catch(e){}}
const horn=()=>{beep(392,.32,'square',.07);beep(494,.32,'square',.05)};
const jingle=()=>{[660,880,1100].forEach((f,i)=>setTimeout(()=>beep(f,.2,'triangle',.12),i*110))};

/* ---------------- input ---------------- */
const keys={};
addEventListener('keydown',e=>{keys[e.code]=true;
 if(['Space','ArrowUp','ArrowDown','Tab'].includes(e.code))e.preventDefault();
 if(!game.started)return;
 if(e.code=='KeyE')toggleVehicle();
 if(e.code=='KeyH'&&player.vehicle)horn();
 if(e.code=='KeyM'||e.code=='Tab')toggleMap();
 if(e.code=='KeyP'||e.code=='Escape'){game.paused=!game.paused;$('pause').style.display=game.paused?'flex':'none'}});
addEventListener('keyup',e=>keys[e.code]=false);
let camYaw=Math.PI,camPitch=.34,camDist=11,dragging=false,lastMX=0,lastMY=0;
renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastMX=e.clientX;lastMY=e.clientY});
addEventListener('pointerup',()=>dragging=false);
addEventListener('pointermove',e=>{if(!dragging)return;
 camYaw-=(e.clientX-lastMX)*.005;camPitch=clamp(camPitch+(e.clientY-lastMY)*.004,.05,1.15);
 lastMX=e.clientX;lastMY=e.clientY});
addEventListener('wheel',e=>{camDist=clamp(camDist+e.deltaY*.02,6,30)},{passive:true});
if('ontouchstart'in window)$('touch').style.display='flex';
document.querySelectorAll('.tbtn').forEach(b=>{const k=b.dataset.k;
 b.addEventListener('touchstart',e=>{e.preventDefault();keys[k]=true;if(k=='KeyE')toggleVehicle()},{passive:false});
 b.addEventListener('touchend',()=>keys[k]=false)});

function nearestVehicle(){let best=null,bd=1e9;
 for(const v of vehicles){if(v.traffic)continue;const d=Math.hypot(v.pos.x-player.pos.x,v.pos.z-player.pos.z);
  if(d<Math.max(5.2,v.radius+3.4)&&d<bd){bd=d;best=v}}return best}
function toggleVehicle(){if(!game.started||game.paused)return;
 if(player.vehicle){const v=player.vehicle;
  if((v.type=='heli'||v.type=='plane'||v.type=='jet')&&v.pos.y>3){toast('Land first, then press E to get out.');return}
  player.pos.set(v.pos.x+Math.cos(v.heading)*3.2,groundY(v.pos.x,v.pos.z),v.pos.z-Math.sin(v.heading)*3.2);
  player.heading=v.heading;v.speed=0;player.vehicle=null;player.mode='foot';
  player.group.visible=true;$('vehName').textContent='On foot';beep(520,.12,'triangle',.08)}
 else{const v=nearestVehicle();if(!v)return;
  player.vehicle=v;player.mode=v.type;player.group.visible=false;
  $('vehName').textContent=v.name;beep(740,.14,'triangle',.09);
  const tips={car:'W drive, S brake/reverse, A/D steer, Space brake, H horn',
   boat:'W sail, A/D steer. Stay on the river!',
   heli:'Space up, C down, W forward, A/D turn',
   plane:'Hold W to speed up on the runway, then Space to climb, C to descend',
   jet:'Hold W for full speed, Space climb, C descend. Very fast!'};
  toast(v.name+' — '+tips[v.type],3400)}}

/* ---------------- collision ---------------- */
function collide(pos,radius){let hit=false;
 for(const s of solids){const dx=pos.x-s.x,dz=pos.z-s.z;
  const px=s.hw+radius-Math.abs(dx),pz=s.hd+radius-Math.abs(dz);
  if(px>0&&pz>0){hit=true;if(px<pz)pos.x=s.x+Math.sign(dx||1)*(s.hw+radius);
   else pos.z=s.z+Math.sign(dz||1)*(s.hd+radius)}}
 pos.x=clamp(pos.x,-WORLD,WORLD);pos.z=clamp(pos.z,-WORLD,WORLD);return hit}

/* ---------------- updates ---------------- */
function updateFoot(dt){const run=keys.ShiftLeft||keys.ShiftRight;
 let mx=0,mz=0;
 if(keys.KeyW||keys.ArrowUp)mz+=1;if(keys.KeyS||keys.ArrowDown)mz-=1;
 if(keys.KeyA||keys.ArrowLeft)mx-=1;if(keys.KeyD||keys.ArrowRight)mx+=1;
 const moving=(mx||mz);
 const inWater=inRiver(player.pos.x,player.pos.z)&&!onBridge(player.pos.x,player.pos.z);
 const spd=(run?8.2:4.6)*(inWater?.45:1);
 if(moving){const moveAng=camYaw+Math.atan2(mx,mz);
  let dh=moveAng-player.heading;while(dh>Math.PI)dh-=Math.PI*2;while(dh<-Math.PI)dh+=Math.PI*2;
  player.heading+=dh*Math.min(1,dt*11);
  player.pos.x+=Math.sin(player.heading)*spd*dt;
  player.pos.z+=Math.cos(player.heading)*spd*dt;player.speed=spd}
 else player.speed=0;
 collide(player.pos,.55);
 const gy=groundY(player.pos.x,player.pos.z);
 if(keys.Space&&player.onGround&&!inWater){player.vy=6.4;player.onGround=false;beep(440,.1,'sine',.05)}
 player.vy-=19*dt;player.pos.y+=player.vy*dt;
 const floor=inWater?-.55:gy;
 if(player.pos.y<=floor){player.pos.y=floor;player.vy=0;player.onGround=true}
 player.group.position.copy(player.pos);player.group.rotation.y=player.heading;
 if(player.walk){player.walk.paused=!moving;player.walk.timeScale=run?1.65:1}
 if(player.mixer)player.mixer.update(dt);
 /* bump NPCs */
 for(const n of npcs){const d=Math.hypot(n.group.position.x-player.pos.x,n.group.position.z-player.pos.z);
  if(d<1&&player.speed>6)addWanted(1,'You knocked someone over!')}}
function updateVehicle(dt){const v=player.vehicle;const fwd=(keys.KeyW||keys.ArrowUp)?1:0,back=(keys.KeyS||keys.ArrowDown)?1:0;
 const left=(keys.KeyA||keys.ArrowLeft)?1:0,right=(keys.KeyD||keys.ArrowRight)?1:0;
 const brake=keys.Space;
 if(v.type=='car'||v.type=='boat'){
  if(fwd)v.speed+=v.accel*dt;if(back)v.speed-=(v.speed>1?v.accel*1.7:v.accel*.65)*dt;
  if(brake)v.speed-=Math.sign(v.speed)*Math.min(Math.abs(v.speed),26*dt);
  v.speed-=v.speed*(v.type=='boat'?.35:.55)*dt;
  v.speed=clamp(v.speed,-11,v.maxSpeed);
  const steer=(left-right)*v.turn*clamp(Math.abs(v.speed)/9,0,1)*(v.speed<0?-1:1);
  v.heading+=steer*dt;
  const px=v.pos.x,pz=v.pos.z;
  v.pos.x+=Math.sin(v.heading)*v.speed*dt;v.pos.z+=Math.cos(v.heading)*v.speed*dt;
  if(v.type=='boat'){if(!inRiver(v.pos.x,v.pos.z)&&Math.hypot(v.pos.x-63,v.pos.z-84)>9){v.pos.x=px;v.pos.z=pz;v.speed*=.4}
   v.pos.y=-.28+Math.sin(performance.now()*.0016+v.id)*.07;v.mesh.rotation.z=Math.sin(performance.now()*.0013)*.025}
  else{const hit=collide(v.pos,v.radius);
   if(hit&&Math.abs(v.speed)>9){addWanted(1,'You crashed into a building!');beep(120,.25,'sawtooth',.12);v.speed*=.25}
   else if(hit)v.speed*=.55;
   for(const o of vehicles){if(o===v)continue;
    if(Math.hypot(o.pos.x-v.pos.x,o.pos.z-v.pos.z)<v.radius+o.radius*.8){
     if(Math.abs(v.speed)>8)addWanted(1,'You hit another vehicle!');
     v.speed*=.35;o.pos.x+=Math.sin(v.heading)*.6;o.pos.z+=Math.cos(v.heading)*.6}}
   const gy=groundY(v.pos.x,v.pos.z);
   const inW=inRiver(v.pos.x,v.pos.z)&&!onBridge(v.pos.x,v.pos.z);
   v.pos.y=lerp(v.pos.y,inW?-.5:gy,Math.min(1,dt*7));
   if(inW)v.speed-=v.speed*1.6*dt}
  v.mesh.rotation.y=v.heading;
  if(Math.abs(v.speed)>17)for(const o of vehicles)if(o.police&&Math.hypot(o.pos.x-v.pos.x,o.pos.z-v.pos.z)<42)
   addWanted(1,'Speeding near police!');
 }else{ /* flying */
  const isHeli=v.type=='heli';
  if(fwd)v.speed+=v.accel*dt;if(back)v.speed-=v.accel*(isHeli?.8:.55)*dt;
  if(brake&&!isHeli)v.speed-=14*dt;
  v.speed-=v.speed*(isHeli?.5:.12)*dt;v.speed=clamp(v.speed,isHeli?-8:0,v.maxSpeed);
  v.heading+=(left-right)*v.turn*dt*(isHeli?1:clamp(v.speed/26,.25,1));
  v.pos.x+=Math.sin(v.heading)*v.speed*dt;v.pos.z+=Math.cos(v.heading)*v.speed*dt;
  v.pos.x=clamp(v.pos.x,-WORLD-40,WORLD+40);v.pos.z=clamp(v.pos.z,-WORLD-40,WORLD+40);
  const gy=Math.max(0,groundY(v.pos.x,v.pos.z));
  if(isHeli){if(keys.Space)v.vy=lerp(v.vy,9,dt*3);else if(keys.KeyC)v.vy=lerp(v.vy,-8,dt*3);
   else v.vy=lerp(v.vy,0,dt*2.4);
   v.pos.y+=v.vy*dt;if(v.pos.y<gy){v.pos.y=gy;v.vy=0}
   v.mesh.rotation.z=lerp(v.mesh.rotation.z,(right-left)*.22,dt*4);
   v.mesh.rotation.x=lerp(v.mesh.rotation.x,fwd?.16:0,dt*3)}
  else{const lift=clamp((v.speed-17)/15,0,1);
   if(keys.Space&&lift>0)v.vy=lerp(v.vy,(v.type=='jet'?17:11)*lift,dt*2);
   else if(keys.KeyC)v.vy=lerp(v.vy,-11,dt*2.4);
   else v.vy=lerp(v.vy,v.pos.y>gy+.3?(lift>0?0:-6*(1-lift)):0,dt*2);
   v.pos.y+=v.vy*dt;
   if(v.pos.y<gy){if(v.vy<-13&&v.speed>30){toast('Hard landing! Slow down and descend gently.',2400);addWanted(1,'Dangerous landing!')}
    v.pos.y=gy;v.vy=0;collide(v.pos,v.radius*.7)}
   v.mesh.rotation.z=lerp(v.mesh.rotation.z,(right-left)*.55,dt*3);
   v.mesh.rotation.x=lerp(v.mesh.rotation.x,clamp(-v.vy*.022,-.4,.4),dt*3)}
  v.pos.y=Math.min(v.pos.y,130);v.mesh.rotation.y=v.heading;
  if(v.rotor)v.rotor.rotation.y+=dt*(6+Math.abs(v.vy)*2+ (v.pos.y>gy+.4?22:0));
 }
 player.pos.copy(v.pos);player.heading=v.heading;player.speed=Math.abs(v.speed);
 /* camera follows behind vehicle */
 let dh=v.heading-camYaw;while(dh>Math.PI)dh-=Math.PI*2;while(dh<-Math.PI)dh+=Math.PI*2;
 if(!dragging&&Math.abs(v.speed)>2)camYaw+=dh*Math.min(1,dt*1.7)}
function updateNPCs(dt){for(const n of npcs){const p=n.group.position;
  if(n.pause>0){n.pause-=dt;if(n.walk)n.walk.paused=true;if(n.idle){n.idle.play()}n.mixer.update(dt);continue}
  const [tx,tz]=n.route[n.wp];const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);
  if(d<1.2){n.wp=(n.wp+1)%n.route.length;n.pause=rnd()*2.5;continue}
  n.heading=Math.atan2(dx,dz);p.x+=Math.sin(n.heading)*n.speed*dt;p.z+=Math.cos(n.heading)*n.speed*dt;
  p.y=groundY(p.x,p.z);n.group.rotation.y=n.heading;
  if(n.walk){n.walk.paused=false;n.walk.timeScale=1}
  n.mixer.update(dt)}}
function updateTraffic(dt){for(const v of vehicles){if(!v.traffic)continue;
  const [tx,tz]=v.route[v.wp];const dx=tx-v.pos.x,dz=tz-v.pos.z,d=Math.hypot(dx,dz);
  if(d<6){v.wp=(v.wp+1)%v.route.length;continue}
  const target=Math.atan2(dx,dz);let dh=target-v.heading;
  while(dh>Math.PI)dh-=Math.PI*2;while(dh<-Math.PI)dh+=Math.PI*2;
  v.heading+=clamp(dh,-v.turn*dt,v.turn*dt);
  const pd=Math.hypot(player.pos.x-v.pos.x,player.pos.z-v.pos.z);
  const ahead=Math.sin(v.heading)*(player.pos.x-v.pos.x)+Math.cos(v.heading)*(player.pos.z-v.pos.z);
  const want=(pd<11&&ahead>0)?0:v.maxSpeed;
  v.speed=lerp(v.speed,want,dt*1.6);
  v.pos.x+=Math.sin(v.heading)*v.speed*dt;v.pos.z+=Math.cos(v.heading)*v.speed*dt;
  v.pos.y=groundY(v.pos.x,v.pos.z);v.mesh.rotation.y=v.heading}}
function updatePolice(dt,t){const policeCars=vehicles.filter(v=>v.police&&v!==player.vehicle);
 for(const pc of policeCars){const chasing=game.wanted>0;
  if(pc.lightBar){const ph=Math.sin(t*(chasing?16:3))>0;
   pc.lightBar.red.emissiveIntensity=ph?3:.15;pc.lightBar.blue.emissiveIntensity=ph?.15:3}
  if(!chasing){pc.speed=lerp(pc.speed,0,dt*2);continue}
  const dx=player.pos.x-pc.pos.x,dz=player.pos.z-pc.pos.z,d=Math.hypot(dx,dz);
  const target=Math.atan2(dx,dz);let dh=target-pc.heading;
  while(dh>Math.PI)dh-=Math.PI*2;while(dh<-Math.PI)dh+=Math.PI*2;
  pc.heading+=clamp(dh,-2.1*dt,2.1*dt);
  const maxS=player.vehicle?Math.min(40,Math.abs(player.vehicle.speed)+7):15;
  pc.speed=lerp(pc.speed,d<7?0:maxS,dt*1.4);
  pc.pos.x+=Math.sin(pc.heading)*pc.speed*dt;pc.pos.z+=Math.cos(pc.heading)*pc.speed*dt;
  collide(pc.pos,pc.radius);pc.pos.y=Math.max(0,groundY(pc.pos.x,pc.pos.z));
  pc.mesh.rotation.y=pc.heading;
  const playerSlow=!player.vehicle||Math.abs(player.vehicle.speed)<3.5;
  if(d<6.5&&playerSlow){const fine=80*game.wanted;addMoney(-fine);
   toast('Police caught you! Fine TK '+fine+'. Drive safe now.',3600);
   game.wanted=0;refreshStars();beep(330,.3,'square',.08);setTimeout(()=>beep(262,.35,'square',.08),180)}}}
function updateMission(){const s=curStage();const m=MISSIONS[missionI%MISSIONS.length];
 const d=Math.hypot(player.pos.x-s.x,player.pos.z-s.z);
 $('missionDist').textContent=Math.round(d)+' m away'+(s.y?'  -  fly to the golden ring':'');
 beacon.material.opacity=.26+Math.sin(performance.now()*.004)*.12;
 ringMesh.rotation.y+=.008;
 const heightOk=!s.y||Math.abs(player.pos.y-s.y)<9;
 if(d<s.r&&heightOk){
  if(s.need&&player.mode!==s.need){$('missionDist').textContent='You must be in the '+s.need+' for this part!';return}
  stageI++;jingle();
  if(stageI>=m.stages.length){addMoney(m.reward);toast('Mission complete: '+m.title+'  +TK '+m.reward,3600);
   missionI++;stageI=0}
  else toast('Good! Next part of the mission.',2400);
  refreshMissionUI()}}

/* ---------------- day / night ---------------- */
const dayTop=new THREE.Color(0x3d8fd1),dayBot=new THREE.Color(0xcfe8f5),
 duskTop=new THREE.Color(0x4a5a9e),duskBot=new THREE.Color(0xf2a65e),
 nightTop=new THREE.Color(0x0a1830),nightBot=new THREE.Color(0x24344d);
function updateSky(dt){game.time=(game.time+dt/26)%24; /* 1 game hour = 26 s */
 const h=game.time,ang=(h-6)/12*Math.PI;      /* sunrise 6, sunset 18 */
 const elev=Math.sin(ang),dayF=clamp(elev*1.7+.25,0,1),duskF=clamp(1-Math.abs(elev)*2.6,0,1);
 const top=nightTop.clone().lerp(dayTop,dayF).lerp(duskTop,duskF*.45);
 const bot=nightBot.clone().lerp(dayBot,dayF).lerp(duskBot,duskF*.75);
 skyMat.uniforms.top.value.copy(top);skyMat.uniforms.bot.value.copy(bot);
 scene.fog.color.copy(bot);
 const focus=player.vehicle?player.vehicle.pos:player.pos;
 sun.position.set(focus.x+Math.cos(ang)*220,Math.max(18,elev*260),focus.z+90);
 sun.target.position.copy(focus);
 sun.intensity=.34+2.1*dayF;sun.color.setHSL(.1,.55,.72+duskF*.1);
 hemi.intensity=.52+.5*dayF;
 renderer.toneMappingExposure=1.08+.38*(1-dayF);
 stars.material.opacity=clamp(1-dayF*1.7,0,1)*.95;
 lampHeadMat.emissiveIntensity=.15+(1-dayF)*2.6;
 waterTex.offset.y-=dt*.018;
 clouds.children.forEach((c,i)=>{c.position.x+=dt*(1.1+(i%5)*.22);if(c.position.x>560)c.position.x=-560;
  c.material.opacity=.28+.6*dayF});
 const hh=Math.floor(h),mm=Math.floor((h-hh)*60);
 $('clock').textContent=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+(dayF<.25?'  Night':duskF>.55?'  Sunset':'  Day');
 for(const b of birds){b.userData.ph+=dt*9;const flap=Math.sin(b.userData.ph)*.75;
  b.userData.w1.rotation.z=flap;b.userData.w2.rotation.z=-flap;
  b.position.x+=Math.sin(b.userData.dir)*b.userData.sp*dt;
  b.position.z+=Math.cos(b.userData.dir)*b.userData.sp*dt;
  b.rotation.y=b.userData.dir;
  if(Math.abs(b.position.x)>330||Math.abs(b.position.z)>330)b.userData.dir+=Math.PI}
 {const phase=Math.floor(performance.now()/2600)%3;
  for(const bulbs of trafficLights)bulbs.forEach((m,i)=>m.emissiveIntensity=i==phase?2.6:.14)}
 if(window.__sock)window.__sock.rotation.y=Math.sin(performance.now()*.0007)*.7;
 if(window.__flag){const p=window.__flag.geometry.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,Math.sin(x*2.4+performance.now()*.005)*.12*(x+1.55)/3.1)}
  p.needsUpdate=true}}

/* ---------------- maps ---------------- */
function drawMap(cv,full){const g=cv.getContext('2d'),S=cv.width;
 const view=full?WORLD*2+30:300,scale=S/view;
 const cx=full?0:clamp(player.pos.x,-WORLD+view/2,WORLD-view/2);
 const cz=full?0:clamp(player.pos.z,-WORLD+view/2,WORLD-view/2);
 const X=x=>S/2+(x-cx)*scale,Z=z=>S/2+(z-cz)*scale;
 g.fillStyle='#4e8a3e';g.fillRect(0,0,S,S);
 g.fillStyle='#7fae3f';g.fillRect(0,0,Math.max(0,X(-118)),S);
 g.fillStyle='#1d6f9e';g.fillRect(X(RIVER.x0),0,(RIVER.x1-RIVER.x0)*scale,S);
 g.strokeStyle='#3c4046';g.lineCap='round';
 for(const r of roads){g.lineWidth=Math.max(2,Math.min(r.w,r.d)*scale);g.beginPath();
  if(r.d>r.w){g.moveTo(X(r.x),Z(r.z-r.d/2));g.lineTo(X(r.x),Z(r.z+r.d/2))}
  else{g.moveTo(X(r.x-r.w/2),Z(r.z));g.lineTo(X(r.x+r.w/2),Z(r.z))}g.stroke()}
 g.fillStyle='#8f9296';g.fillRect(X(219),Z(-243),18*scale,150*scale);
 const s=curStage();
 g.fillStyle='#ffd23e';g.beginPath();g.arc(X(s.x),Z(s.z),full?9:6,0,7);g.fill();
 g.strokeStyle='#7a5a00';g.lineWidth=2;g.stroke();
 for(const v of vehicles)if(v.police){g.fillStyle='#2244ff';g.beginPath();g.arc(X(v.pos.x),Z(v.pos.z),full?5:3.4,0,7);g.fill()}
 g.save();g.translate(X(player.pos.x),Z(player.pos.z));g.rotate(Math.atan2(Math.sin(player.heading),-Math.cos(player.heading))+Math.PI);
 g.fillStyle='#ffffff';g.strokeStyle='#14406b';g.beginPath();
 g.moveTo(0,-(full?11:8));g.lineTo(full?7:5,full?9:7);g.lineTo(-(full?7:5),full?9:7);g.closePath();g.fill();g.stroke();g.restore();
 if(full){g.fillStyle='#fff';g.font='bold 17px Arial';g.textAlign='center';
  g.shadowColor='rgba(0,0,0,.7)';g.shadowBlur=4;
  const label=(t,x,z)=>g.fillText(t,X(x),Z(z));
  label('TOWN',0,-122);label('BANK',21,-52);label('POLICE',-21,-96);label('VILLAGE',-164,18);
  label('MOSQUE',-168,-44);label('SCHOOL',-150,88);label('RIVER',156,60);label('BRIDGE',158,-12);
  label('AIRPORT',238,-158);label('PARK',63,44);g.shadowBlur=0}}
function toggleMap(){game.mapOpen=!game.mapOpen;
 $('bigmap').style.display=game.mapOpen?'flex':'none';
 if(game.mapOpen)drawMap($('bigmapCanvas'),true)}

/* ---------------- camera + main loop ---------------- */
const clockT=new THREE.Clock();let mapTick=0;
function updateCamera(dt){const target=player.vehicle?player.vehicle.pos:player.pos;
 const dist=player.vehicle?(player.vehicle.type=='car'||player.vehicle.type=='boat'?camDist+3:camDist+13):camDist;
 const cx=target.x-Math.sin(camYaw)*Math.cos(camPitch)*dist;
 const cz=target.z-Math.cos(camYaw)*Math.cos(camPitch)*dist;
 const cy=target.y+Math.sin(camPitch)*dist+2.2;
 let px2=cx,pz2=cz,py2=Math.max(cy,groundY(cx,cz)+1.4);
 for(let f=1;f>.18;f-=.12){const tx=target.x+(cx-target.x)*f,tz=target.z+(cz-target.z)*f;
  const inside=solids.some(s2=>Math.abs(tx-s2.x)<s2.hw+.7&&Math.abs(tz-s2.z)<s2.hd+.7&&py2<13);
  if(!inside){px2=tx;pz2=tz;break} if(f<=.3){px2=tx;pz2=tz;py2=Math.max(py2,14)}}
 camera.position.lerp(new THREE.Vector3(px2,py2,pz2),Math.min(1,dt*7));
 camera.lookAt(target.x,target.y+2.1,target.z)}
function animate(){requestAnimationFrame(animate);
 const rawDt=Math.min(clockT.getDelta(),.3),t=clockT.elapsedTime;
 const steps=Math.max(1,Math.ceil(rawDt/.05)),dt=rawDt/steps;
 if(game.started&&!game.paused){
  for(let si=0;si<steps;si++){if(player.vehicle)updateVehicle(dt);else updateFoot(dt)}
  updateNPCs(rawDt);updateTraffic(rawDt);updatePolice(rawDt,t);updateMission();
  game.wantedCool=Math.max(0,game.wantedCool-rawDt);
  const nv=player.vehicle?null:nearestVehicle();
  const prompt=$('prompt');
  if(nv){prompt.textContent='Press E to enter '+nv.name;prompt.style.display='block'}
  else prompt.style.display='none';
  $('speed').textContent=Math.round(player.speed*3.6);
  mapTick+=rawDt;if(mapTick>.16){mapTick=0;drawMap($('minimap'),false);
   if(game.mapOpen)drawMap($('bigmapCanvas'),true)}
 }
 updateSky(game.started&&!game.paused?rawDt:0);
 if(!game.started){const a=t*.055;camera.position.set(Math.sin(a)*105,44,Math.cos(a)*105);camera.lookAt(0,4,-10)}
 else updateCamera(Math.max(rawDt,.016));
 renderer.render(scene,camera)}
refreshMissionUI();refreshStars();addMoney(0);animate();

/* ---------------- start / ready ---------------- */
let readyCount=0;
function checkReady(){readyCount++;
 if(heroReady&&vehicles.length>=14)$('loadMsg').textContent='City ready. Press PLAY!'}
$('playBtn').addEventListener('click',()=>{game.started=true;
 $('menu').style.display='none';$('hud').style.display='block';
 camYaw=player.heading;beep(660,.18,'triangle',.1);
 toast('Welcome to Porag City! Follow the yellow beacon.',3600)});

/* test hooks (used by automated verification; harmless in play) */
window.__porag={game,player,vehicles,npcs,THREE,
 state:()=>({started:game.started,money:game.money,wanted:game.wanted,mode:player.mode,
  x:+player.pos.x.toFixed(1),y:+player.pos.y.toFixed(1),z:+player.pos.z.toFixed(1),
  speed:+player.speed.toFixed(1),mission:missionI,stage:stageI,heroReady,
  vehicles:vehicles.length,npcs:npcs.length,time:+game.time.toFixed(2)}),
 teleport:(x,z,y)=>{if(player.vehicle){player.vehicle.pos.set(x,y??player.vehicle.pos.y,z);player.vehicle.speed=0}
  player.pos.set(x,y??groundY(x,z),z)},
 setTime:h=>{game.time=h},setCam:(yaw,pitch,dist)=>{camYaw=yaw;camPitch=pitch;if(dist)camDist=dist},
 face:h=>{player.heading=h;camYaw=h;if(player.vehicle){player.vehicle.heading=h;player.vehicle.mesh.rotation.y=h}}};
