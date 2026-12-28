import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js';

/* Porag City v4 — Open World. Design + movement polish. Real GLB buildings/vehicles/people, crowded streets,
   many cars, friendly greetings and a toy Water Blaster. No real guns/violence. */

const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(()=>{let s=20261227;return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();
const pick=a=>a[Math.floor(rnd()*a.length)];

/* ---------------- renderer / scene ---------------- */
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
$('game').appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xbcd6e8,150,640);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,1400);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

const hemi=new THREE.HemisphereLight(0xd8ecff,0x6a7a52,1.02);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe9c4,2.65);sun.castShadow=true;
sun.shadow.mapSize.set(768,768);
sun.shadow.camera.left=-72;sun.shadow.camera.right=72;sun.shadow.camera.top=72;sun.shadow.camera.bottom=-72;sun.shadow.radius=3;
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
const grassTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#5d8a48';g.fillRect(0,0,w,h);
 for(let i=0;i<9000;i++){g.fillStyle=`hsl(${92+rnd()*32},${30+rnd()*24}%,${27+rnd()*20}%)`;g.fillRect(rnd()*w,rnd()*h,2,3+rnd()*4)}
 for(let i=0;i<26;i++){g.fillStyle='rgba(120,105,60,.16)';g.beginPath();g.arc(rnd()*w,rnd()*h,8+rnd()*22,0,7);g.fill()}},190,190);
const asphaltTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#43464c';g.fillRect(0,0,w,h);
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
function signTex(text,bg,fg='#ffffff',sub=''){return canvasTex(512,96,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);
 g.strokeStyle=fg;g.lineWidth=4;g.strokeRect(6,6,w-12,h-12);
 g.fillStyle=fg;g.textAlign='center';g.font='bold 46px Arial';g.fillText(text,w/2,sub?49:61);
 if(sub){g.font='bold 22px Arial';g.fillText(sub,w/2,79)}})}
const mat=(c,r=.85,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const texMat=(t,r=.9)=>new THREE.MeshStandardMaterial({map:t,roughness:r});
function box(w,h,d,material,x=0,y=0,z=0,shadow=true){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
 o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;return o}
function cyl(rt,rb,h,material,x=0,y=0,z=0,seg=14){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),material);
 o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o}

/* ---------------- world layout ---------------- */
const WORLD=460, solids=[], roads=[], dashList=[], edgeList=[];
const RIVER={x0:138,x1:174};
const inRiver=(x,z)=>x>RIVER.x0&&x<RIVER.x1;
const onBridge=(x,z)=>(Math.abs(z)<7||Math.abs(z-190)<7)&&x>126&&x<190;
function groundY(x,z){if(onBridge(x,z)){const t=clamp((x-132)/52,0,1);return Math.sin(t*Math.PI)*1.5+.25}
 if(inRiver(x,z))return-1.1;return 0}

const groundMat=texMat(grassTex,1);groundMat.color.set(0xc4d2ae);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(WORLD*2+260,WORLD*2+260),groundMat);
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

/* fields (village west + east farmland) */
const fieldCols=[0x7d9c4c,0xa3a95a,0x63904e,0xbfa95e,0x7fa055];
for(let i=0;i<24;i++){const west=i<22;const x=west?-445+rnd()*150:190+rnd()*250,z=-430+rnd()*860;
 if(!west&&z>-235&&z<-95)continue;
 const fm=texMat(grassTex,1);fm.color.set(pick(fieldCols)).lerp(new THREE.Color(0xffffff),.28);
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
const paveTex=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#c2bba8';g.fillRect(0,0,w,h);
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
const waterMat=new THREE.MeshStandardMaterial({map:waterTex,color:0xbfe0ee,roughness:.16,metalness:.08,transparent:true,opacity:.95});
const river=new THREE.Mesh(new THREE.PlaneGeometry(RIVER.x1-RIVER.x0,940),waterMat);
river.rotation.x=-Math.PI/2;river.position.set((RIVER.x0+RIVER.x1)/2,.03,0);river.receiveShadow=true;scene.add(river);
for(const bx of[RIVER.x0-3,RIVER.x1+3]){const bank=box(7,1.1,940,texMat(dirtTex,1),bx,-.35,0,false);scene.add(bank)}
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
 const front=mat(new THREE.Color(opts.wall||pick(wallCols)).getHex(),.92);
 const side=front;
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
  const awn=box(w*.92,.14,2.3,awnMat,0,3.55,d/2+1.05);awn.rotation.x=.32;awn.userData.keepDetail=true;g.add(awn)}
 if(opts.sign){const s=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w*.82,opts.signW||w*.82),(opts.signW||w)*.14),
   new THREE.MeshStandardMaterial({map:signTex(opts.sign,opts.signBg||'#14406b','#ffffff',opts.signSub||''),roughness:.7}));
  s.position.set(0,Math.min(opts.signY||h-.4,h*.82),d/2+.3);g.add(s);
  const back=box(Math.min(w*.82,opts.signW||w*.82)+.25,(opts.signW||w)*.14+.25,.16,mat(0x2c343a,.8),0,Math.min(opts.signY||h-.4,h*.82),d/2+.05);g.add(back)}
 /* v2 detail: AC units, balcony, downpipe */
 const acN=1+Math.floor(rnd()*3);
 for(let i=0;i<acN;i++){const ac=box(1.05,.75,.42,mat(0xd8dde0,.6,.35),(rnd()-.5)*(w-3),2.6+rnd()*Math.max(1,h-3.6),d/2+.24);
  ac.userData.keepDetail=true;g.add(ac);const fan=cyl(.27,.27,.06,mat(0x5a646a,.7,.3),ac.position.x,ac.position.y,d/2+.48,14);fan.rotation.x=Math.PI/2;fan.userData.keepDetail=true;g.add(fan)}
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
   building(x,z,10.5,9,7+rnd()*3.5,{shop:true,sign:nm,signBg:bg,signY:5.6,floors:2,flat:rnd()<.5,awn:bg,rot:bz>=0?0:Math.PI})}
  else building(x,z,9.5+rnd()*2.5,8.5+rnd()*2,6+rnd()*5.5,{flat:rnd()<.45,porch:rnd()<.5,rot:bz>=0?0:Math.PI})}}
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
for(let i=0;i<430;i++){const x=-450+rnd()*900,z=-450+rnd()*900;
 if(Math.abs(x)<118&&Math.abs(z)<122&&rnd()<.82)continue;
 if(inRiver(x,z)||Math.abs(z)<10&&x>110)continue;
 if(x>208&&x<272&&z>-248&&z<-88)continue;
 if(Math.abs(z+160)<7)continue; /* railway */
 if(Math.abs(x)<24&&z>404)continue; /* bank interior room */
 if(x>292&&x<398&&z>124&&z<212)continue; /* army base */
 if(x>300&&x<420&&z>-150&&z<60&&rnd()<.8)continue; /* new town */
 if(solids.some(s=>Math.abs(x-s.x)<s.hw+2.4&&Math.abs(z-s.z)<s.hd+2.4))continue;
 if(roads.some(r=>Math.abs(x-r.x)<r.w/2+1.6&&Math.abs(z-r.z)<r.d/2+1.6))continue;
 treeSpot(x,z,.8+rnd()*.75)}
for(let i=0;i<44;i++)treeSpot(44+rnd()*40,42+rnd()*42,.9+rnd()*.6);       /* park */
for(let i=0;i<26;i++){const a=rnd()*Math.PI*2;treeSpot(-150+Math.cos(a)*18,52+Math.sin(a)*18,.85+rnd()*.5)}
for(const x of[-90,-48,-6,36,78])for(let z=-112;z<=112;z+=28)if(rnd()<.75)treeSpot(x,z+(rnd()-.5)*5,.75+rnd()*.4);
{const trunkG=new THREE.CylinderGeometry(.17,.3,2.5,7);trunkG.translate(0,1.25,0);
 const canG=new THREE.IcosahedronGeometry(1.85,1);canG.translate(0,4.1,0);
 const can2G=new THREE.IcosahedronGeometry(1.25,0);can2G.translate(.9,3.2,.4);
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
  col.setHSL(.27+rnd()*.05,.36+rnd()*.16,.25+rnd()*.10);cans.setColorAt(i,col);
  col.offsetHSL(.01,0,.045);cans2.setColorAt(i,col)});
 trunks.castShadow=cans.castShadow=cans2.castShadow=false;
 const can3G=new THREE.IcosahedronGeometry(.95,0);can3G.translate(-.95,3.45,-.35);
 const cans3=new THREE.InstancedMesh(can3G,canM,treePos.length);
 treePos.forEach((t,i)=>{e.set(0,i*1.7,0);q.setFromEuler(e);
  m4.compose(new THREE.Vector3(t.x,0,t.z),q,new THREE.Vector3(t.s,t.s,t.s));cans3.setMatrixAt(i,m4);
  col.setHSL(.27+((i*37)%10)*.006,.55,.3+((i*53)%10)*.012);cans3.setColorAt(i,col)});
 cans3.castShadow=false;scene.add(trunks,cans,cans2,cans3)}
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
 rocks.castShadow=false;rocks.receiveShadow=true;scene.add(rocks)}
/* street lamps (emissive at night) */
const lampHeads=[];const lampHeadMat=new THREE.MeshStandardMaterial({color:0xfff2c0,emissive:0xffca55,emissiveIntensity:.15});
for(const x of[-84,-42,0,42,84])for(let z=-105;z<=105;z+=35){const side=(z/35)%2?1:-1;
 const pole=cyl(.08,.11,5.6,mat(0x3a4248,.6,.5),x+side*6,2.8,z,7);scene.add(pole);
 const arm=box(1.7,.1,.1,mat(0x3a4248,.6,.5),x+side*5.2,5.6,z);scene.add(arm);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),lampHeadMat);
 head.position.set(x+side*4.5,5.5,z);scene.add(head);lampHeads.push(head)}
const hillTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#5d7d4c';g.fillRect(0,0,w,h);
 for(let i=0;i<5200;i++){g.fillStyle=`hsla(${95+rnd()*35},42%,${18+rnd()*26}%,.85)`;
  g.beginPath();g.arc(rnd()*w,rnd()*h,2+rnd()*5,0,7);g.fill()}},6,3);
/* hills ring */
for(let i=0;i<26;i++){const a=i/26*Math.PI*2,d=650+rnd()*170;
 const hg=new THREE.ConeGeometry(130+rnd()*110,44+rnd()*46,36,5);
 const hp=hg.attributes.position;
 for(let vi=0;vi<hp.count;vi++){const vy=hp.getY(vi);
  if(vy>-20){hp.setX(vi,hp.getX(vi)*(1+(rnd()-.5)*.34));hp.setZ(vi,hp.getZ(vi)*(1+(rnd()-.5)*.34));
   hp.setY(vi,vy+(rnd()-.5)*7)}}
 hg.computeVertexNormals();
 const hill=new THREE.Mesh(hg,
  new THREE.MeshStandardMaterial({map:hillTex,color:new THREE.Color().setHSL(.33,.38,.13+rnd()*.05),roughness:1,flatShading:true}));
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
/* ---------------- v3 BIG MAP: new town, 2nd village, highway, railway, army base ---------------- */
road(300,0,230,12);                 /* highway east to New Town */
road(-300,0,190,9,true);            /* west road to 2nd village */
road(0,-142,10,76);                 /* north road to station */
road(0,190,760,11);                 /* south highway across river */
road(360,-60,12,300);               /* New Town main road */
for(const x of[318,402])road(x,-60,10,190);
for(const z of[-122,-82,-42,-2])road(360,z,190,10);
road(330,96,11,190);                /* road south to army base */
road(-360,40,9,220,true);
for(const z of[-20,100])road(-360,z,150,8,true);
/* south bridge over river */
{const deck=box(64,.7,12,texMat(asphaltTex,.95),158,1.4,190);scene.add(deck);roads.push({x:158,z:190,w:64,d:12});
 for(const s of[-1,1]){scene.add(box(64,.18,.18,mat(0x2e7ab8,.6,.3),158,2.6,190+s*5.7));
  for(let x=128;x<=188;x+=6)scene.add(cyl(.09,.09,1.1,mat(0xe8e2d2,.7),x,2.1,190+s*5.7,6))}
 for(const px of[146,158,170])scene.add(cyl(1.1,1.4,3.4,mat(0x9a968c,1),px,-.2,190,10))}
/* NEW TOWN buildings */
for(const bx of[339,381])for(const bz of[-102,-62,-22,18]){
 const n=2+Math.floor(rnd()*2);
 for(let i=0;i<n;i++){const x=bx+(i-(n-1)/2)*12.5,z=bz+(rnd()-.5)*6;
  if(rnd()<.45){const [nm,bg]=shopNames[shopI++%shopNames.length];
   building(x,z,10.5,9,7+rnd()*3,{shop:true,sign:nm,signBg:bg,signY:5.6,floors:2,flat:rnd()<.5,awn:bg,rot:bz>=-60?0:Math.PI})}
  else building(x,z,9.5+rnd()*2.5,8.5+rnd()*2,6+rnd()*5,{flat:rnd()<.45,porch:rnd()<.5,rot:bz>=-60?0:Math.PI})}}
building(360,38,16,12,9,{wall:'#e8e2d2',trim:'#14406b',floors:2,cols:4,flat:true,
 sign:'NEW TOWN BANK',signBg:'#0d3d24',signY:7.9,signW:15});
building(318,38,14,11,7.5,{wall:'#dfe6ee',trim:'#173a5e',floors:2,cols:4,flat:true,
 sign:'POLICE',signBg:'#122f52',signSub:'NEW TOWN POLICE',signY:6.6,signW:13});
/* 2nd village homes */
for(let i=0;i<20;i++){const x=-408+rnd()*96,z=-52+rnd()*184;
 if(Math.abs(z-40)<8||Math.abs(x+360)<8)continue;
 building(x,z,7+rnd()*2.5,6.5+rnd()*2,4.4+rnd()*1.4,{wall:pick(wallCols),trim:'#6b4a2e',
  floors:1,cols:2,porch:true,roofH:2.1,rot:x<-360?Math.PI/2:-Math.PI/2})}
pond(-392,128,14);
/* downtown BIG buildings (real Kenney skyscraper GLBs) */
const SKY=['skyA','skyB','skyC','skyD','skyE'];
[[-63,-128,34,'PORAG TOWER'],[-21,-130,42,'CITY PLAZA'],[21,-128,30,'HOTEL PORAG'],
 [63,-130,38,'TRADE CENTRE'],[-105,-84,26,null],[105,-84,28,null],
 [-105,42,24,null],[105,42,26,null]].forEach(([x,z,h,sign],i)=>{
 building(x,z,16,15,h,{model:SKY[i%SKY.length],flat:true,floors:9,cols:4,
  sign:sign||undefined,signBg:'#14406b',signY:h-2.2,signW:14,rot:z<0?0:Math.PI})});
[[339,-142,32,'NEW TOWN TOWER'],[381,-142,38,'SKY HOTEL'],[360,58,27,null]].forEach(([x,z,h,sign],i)=>{
 building(x,z,16,15,h,{model:SKY[(i+2)%SKY.length],flat:true,floors:9,cols:4,
  sign:sign||undefined,signBg:'#14406b',signY:h-2.2,signW:14})});
/* new house types in town + villages */
for(let i=0;i<10;i++){const x=-105+rnd()*210,z=pick([-140,126,140]);
 building(x,z,10,9,7+rnd()*3,{model:pick(['bigI','bigK','bigM']),flat:true,floors:2,rot:z<0?0:Math.PI})}
for(let i=0;i<8;i++){const x=-196+rnd()*72,z=pick([-112,112]);
 building(x,z,8.5,8,5.6,{model:pick(['bigI','bigK']),flat:false,floors:1,porch:true})}
/* railway stations (buildings; train itself is a real GLB below) */
building(0,-176,24,11,7,{wall:'#f0e2c4',trim:'#8a3a2e',floors:1,cols:6,flat:true,
 sign:'PORAG RAILWAY STATION',signBg:'#5e2a1d',signY:6.1,signW:22});
building(360,-176,22,11,7,{wall:'#f0e2c4',trim:'#8a3a2e',floors:1,cols:6,flat:true,
 sign:'NEW TOWN STATION',signBg:'#5e2a1d',signY:6.1,signW:20});
for(const sx of[0,360]){scene.add(box(56,.55,5.5,mat(0xcfc8b8,1),sx,.28,-166.5)); /* platform */
 for(let i=-2;i<=2;i++){scene.add(cyl(.09,.09,3.4,mat(0x3a4248,.6,.5),sx+i*12,1.7,-168.5,7))}
 const roof=box(52,.16,6.5,mat(0x8a3a2e,.9),sx,3.6,-168);roof.rotation.x=.1;scene.add(roof)}
/* army base (friendly, no weapons) */
{const bx=345,bz=168;
 scene.add(box(96,.12,76,mat(0xb8b09a,1),bx,.05,bz,false));            /* parade ground */
 building(bx-28,bz-24,20,10,6,{wall:'#d8dcc8',trim:'#3a5a34',floors:1,cols:6,flat:true,
  sign:'ARMY BARRACKS',signBg:'#2e4a2a',signY:5.2,signW:17});
 building(bx+26,bz-24,18,10,6,{wall:'#d8dcc8',trim:'#3a5a34',floors:1,cols:5,flat:true,
  sign:'ARMY OFFICE',signBg:'#2e4a2a',signY:5.2,signW:15});
 building(bx,bz+27,22,10,6.5,{wall:'#e2e4d2',trim:'#3a5a34',floors:1,cols:6,flat:true,
  sign:'PORAG ARMY BASE',signBg:'#23401f',signSub:'FRIENDLY BASE - WELCOME',signY:5.6,signW:20});
 for(let i=0;i<8;i++){const tx=bx-36+(i%4)*13,tz=bz+8+Math.floor(i/4)*13;
  const tent=new THREE.Group();tent.position.set(tx,0,tz);scene.add(tent);
  const roof=prismRoof(6,7,2.6,mat(0x5a6e46,.95));roof.position.y=1.1;tent.add(roof);
  tent.add(box(5.4,1.15,6.4,mat(0x6e8256,.95),0,.57,0));
  solids.push({x:tx,z:tz,hw:3.2,hd:3.6})}
 /* fence + gate */
 const fenceM=mat(0x6e7a62,.8,.3);
 for(let x=bx-48;x<=bx+48;x+=6){if(Math.abs(x-(bx-15))>7)scene.add(box(.16,2.2,.16,fenceM,x,1.1,bz-38));
  scene.add(box(.16,2.2,.16,fenceM,x,1.1,bz+38))}
 for(let z=bz-38;z<=bz+38;z+=6){scene.add(box(.16,2.2,.16,fenceM,bx-48,1.1,z));
  scene.add(box(.16,2.2,.16,fenceM,bx+48,1.1,z))}
 scene.add(box(97,.14,.14,fenceM,bx,2.15,bz-38));scene.add(box(97,.14,.14,fenceM,bx,2.15,bz+38));
 scene.add(box(.14,.14,77,fenceM,bx-48,2.15,bz));scene.add(box(.14,.14,77,fenceM,bx+48,2.15,bz));
 /* flag pole with Bangladesh flag */
 scene.add(cyl(.08,.08,11,mat(0xd8d8d8,.5,.6),bx,5.5,bz-6,8));
 const flagTex2=canvasTex(256,154,(g)=>{g.fillStyle='#006a4e';g.fillRect(0,0,256,154);
  g.fillStyle='#f42a41';g.beginPath();g.arc(118,77,46,0,7);g.fill()});
 const flag2=new THREE.Mesh(new THREE.PlaneGeometry(4.2,2.5),
  new THREE.MeshStandardMaterial({map:flagTex2,side:THREE.DoubleSide,roughness:.9}));
 flag2.position.set(bx+2.15,9.6,bz-6);scene.add(flag2)}
/* police checkpoints: cones + barriers (officers/cars added later) */
const checkpoints=[{x:206,z:0},{x:118,z:0},{x:330,z:60}];
for(const cp of checkpoints){
 for(let i=0;i<7;i++){const cone=new THREE.Mesh(new THREE.ConeGeometry(.34,.85,12),mat(0xf26a1d,.7));
  cone.position.set(cp.x-6+i*2,.43,cp.z+pick([-3.4,3.4]));cone.castShadow=true;scene.add(cone);
  const band=cyl(.24,.28,.16,mat(0xffffff,.7),cone.position.x,.5,cone.position.z,12);scene.add(band)}
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(5.6,1.15),
  new THREE.MeshStandardMaterial({map:signTex('POLICE CHECKPOINT','#122f52'),roughness:.7,side:THREE.DoubleSide}));
 sign.position.set(cp.x,3.1,cp.z-6.4);scene.add(sign);
 scene.add(cyl(.07,.07,3.1,mat(0x3a4248,.6,.5),cp.x-2.6,1.55,cp.z-6.4,7));
 scene.add(cyl(.07,.07,3.1,mat(0x3a4248,.6,.5),cp.x+2.6,1.55,cp.z-6.4,7))}

/* ---------------- v2 real 3D models (generated + CC0) ---------------- */
const V2_MODELS={genHouse:'gen-house',genBank:'gen-bank',genTree:'gen-tree',
 shop1:'shop1',shop2:'shop2',shop3:'shop3',house2:'house2',house3:'house3',
 policeStation:'police',mosque:'mosque',stall:'stall',bench:'bench',lamp:'lamp',crate:'crate',pine:'tree-pine',
 skyA:'building-skyscraper-a',skyB:'building-skyscraper-b',skyC:'building-skyscraper-c',
 skyD:'building-skyscraper-d',skyE:'building-skyscraper-e',
 bigI:'building-i',bigK:'building-k',bigM:'building-m'};
const v2Cache={};
function loadV2(name){if(!v2Cache[name])v2Cache[name]=new Promise((res,rej)=>{
 const f=V2_MODELS[name];
 new GLTFLoader().load((f.startsWith('building-')?'assets/models-v3/':'assets/models-v2/')+f+'.glb',g=>res(g.scene),undefined,rej)});
 return v2Cache[name]}
function placeModel(sceneObj,w,h,d,tint){
 const inner=sceneObj.clone(true);
 inner.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;
  if(tint&&o.material&&o.material.color){o.material=o.material.clone();o.material.color.lerp(new THREE.Color(tint),.30)}}});
 const b=new THREE.Box3().setFromObject(inner),sz=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
 inner.scale.set(w/Math.max(sz.x,.01),h/Math.max(sz.y,.01),d/Math.max(sz.z,.01));
 inner.position.set(-c.x*inner.scale.x,-b.min.y*inner.scale.y,-c.z*inner.scale.z);
 const wrap=new THREE.Group();wrap.add(inner);return wrap}
const TINTS=[0xffffff,0xffe3bc,0xcfe8d2,0xf6cfc4,0xc9dcf2,0xf2e6b8,0xded2ee,0xc4e6de,0xf2d4dc];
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
  [...pl.g.children].forEach(c=>{if(c.userData.codePart&&!c.userData.keepDetail&&!(c.geometry&&c.geometry.type=='PlaneGeometry'))pl.g.remove(c)});
  const tint=pick(TINTS);
  pl.g.add(placeModel(src,pl.w,pl.h,pl.d,tint));
  pl.g.visible=Math.hypot(pl.x-player.pos.x,pl.z-player.pos.z)<122;placed++}
 /* mosque model replaces code mosque */
 if(loaded.mosque&&window.__mosqueGroup){window.__mosqueGroup.clear();
  window.__mosqueGroup.add(placeModel(loaded.mosque,17,11,14,null))}
 /* generated trees: park + town streets + village (clones, shared geometry) */
 if(loaded.genTree){const spots=treePos.filter((t,i)=>i%11==0).slice(0,26);
  for(const t of spots){const m=placeModel(loaded.genTree,4.6*t.s,6.4*t.s,4.6*t.s,pick(TINTS));
   m.position.set(t.x,0,t.z);m.rotation.y=t.x*1.3+t.z;scene.add(m)}}
 if(loaded.pine){const spots=treePos.filter((t,i)=>i%9==2).slice(0,30);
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
 loader.load((name.startsWith('v3:')?'assets/models-v3/'+name.slice(3):'assets/models/'+name)+'.glb',g=>res(g),undefined,rej));return modelCache[name]}
function fitModel(obj,targetLen,axis='z'){const b=new THREE.Box3().setFromObject(obj);
 const s=b.getSize(new THREE.Vector3());const cur=axis=='y'?s.y:Math.max(s.x,s.z);
 obj.scale.setScalar(targetLen/cur);
 const b2=new THREE.Box3().setFromObject(obj);obj.position.y=-b2.min.y;
 const wrap=new THREE.Group();wrap.add(obj);return wrap}
const MODEL_DEF={ /* name: [length, rotOffset] front conventions measured from preview render */
 sedan:[4.5,0],sports:[4.5,0],pickup:[5,0],police:[4.6,0],
 heli:[10.5,0],plane:[9.5,0],jet:[13,0],boat:[6.2,0]};
const CAR_COLOURS=[0xffffff,0xd83a2e,0x2e6fd8,0xf2b81d,0x2ea85e,0xf26a1d,0x8a4ad8,0x18b8c8,0xe85a9a,0x3a4a5a,0xc8ccd2,0x7a2e2e];
const headlightMats=[];
async function vehicleMesh(kind,tint){const g=await loadModel(kind);const [len,off]=MODEL_DEF[kind];
 const inner=g.scene.clone(true);inner.rotation.y=off;
 inner.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;
  if(tint&&o.material){o.material=o.material.clone();
   if(o.material.color)o.material.color.lerp(new THREE.Color(tint),.42)}}});
 return fitModel(inner,len)}
function addCarExtras(v){ /* headlights for traffic/police; doors are built lazily on entry */
 if(v.type!='car'||!(v.traffic||v.police))return;
 const coneMat=new THREE.MeshBasicMaterial({color:0xffe9a8,transparent:true,opacity:0,
  blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
 headlightMats.push(coneMat);
 for(const sx of[-0.62,0.62]){
  const lamp=new THREE.Mesh(new THREE.CircleGeometry(.15,14),
   new THREE.MeshStandardMaterial({color:0xfff6d8,emissive:0xffdf8a,emissiveIntensity:.25}));
  lamp.position.set(sx,.72,2.26);v.mesh.add(lamp);headlightMats.push(lamp.material);
  const cone=new THREE.Mesh(new THREE.ConeGeometry(1.15,7.5,12,1,true),coneMat);
  cone.rotation.x=-Math.PI/2;cone.position.set(sx,.66,2.3+3.75);v.mesh.add(cone)}}
function ensureDoors(v){if(v.doors||v.type!='car'||v.traffic)return;
 v.doors={};
 const doorCol=new THREE.Color(v.tint||0xffffff).lerp(new THREE.Color(0x8a9296),.35);
 for(const side of[-1,1]){
  const hinge=new THREE.Group();hinge.position.set(side*.93,.18,.88);
  const panel=box(.07,1.02,1.52,mat(doorCol.getHex(),.42,.35),0,.52,-.76);
  const win=box(.08,.5,1.34,new THREE.MeshStandardMaterial({color:0x9fd3e8,roughness:.15,metalness:.3}),0,1.18,-.76);
  hinge.add(panel,win);v.mesh.add(hinge);v.doors[side]=hinge}}

const PEOPLE_TINTS=[0xe84a4a,0x2e7fd8,0x2fae5f,0xf2b134,0x9b59d0,0xff7f50,0x18b7a6,0xf5f0e6,0x3a4a6b,0xd84a8a];
async function personMesh(name,height=1.75,tint=null){const g=await loadModel(name);
 const inner=skeletonClone(g.scene);
 inner.traverse(o=>{if(o.isMesh){o.castShadow=false;
  if(tint&&o.material&&/shirt|dress|top|jacket|suit/i.test(o.material.name||'')){
   o.material=o.material.clone();o.material.color.lerp(new THREE.Color(tint),.55)}}});
 const wrap=fitModel(inner,height,'y');
 return {wrap,anims:g.animations}}

/* ---------------- player ---------------- */
const player={pos:new THREE.Vector3(6,0,14),heading:Math.PI,vy:0,onGround:true,speed:0,
 group:new THREE.Group(),mixer:null,walk:null,run:null,idle:null,mode:'foot',vehicle:null};
scene.add(player.group);
let heroReady=false;
(async()=>{try{const g=await new Promise((res,rej)=>loader.load('assets/models-v3/hero-v3.glb',res,undefined,()=>loader.load('assets/models-v2/hero-jacket.glb',res,undefined,rej)));
  const inner=g.scene;inner.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});
  const wrap=fitModel(inner,1.8,'y');player.group.add(wrap);
  player.mixer=new THREE.AnimationMixer(inner);
  const clip=g.animations.find(a=>/walk/i.test(a.name))||g.animations[0];
  if(clip){player.walk=player.mixer.clipAction(clip);player.walk.play();player.walk.paused=true}
  const idleC=g.animations.find(a=>/idle/i.test(a.name));
  if(idleC){player.idle=player.mixer.clipAction(idleC);player.idle.play();player.idle.paused=true}
  inner.traverse(o=>{if(o.isBone&&/UpperArm\.R/.test(o.name))player.armR=o;
   if(o.isBone&&/LowerArm\.R/.test(o.name))player.foreR=o})
  heroReady=true;console.log('hero loaded',g.animations.map(a=>a.name));
 }catch(e){console.warn('hero failed, fallback man',e);
  const {wrap,anims}=await personMesh('Casual_Male',1.8);player.group.add(wrap);
  player.mixer=new THREE.AnimationMixer(wrap);
  const clip=anims.find(a=>a.name=='Walk');if(clip){player.walk=player.mixer.clipAction(clip);player.walk.play();player.walk.paused=true}
  heroReady=true}
 checkReady()})();

/* ---------------- NPC people + police officers (v3 crowds) ---------------- */
const npcs=[];
async function makeNPC(model,x,z,route,radius=1,police=false,opts={}){
 const {wrap,anims}=await personMesh(model,opts.height||1.62+rnd()*.24,police?null:pick(PEOPLE_TINTS));
 wrap.position.set(x,groundY(x,z),z);
 wrap.visible=Math.hypot(x-player.pos.x,z-player.pos.z)<56;scene.add(wrap);
 if(police)wrap.traverse(o=>{if(o.isMesh&&o.material&&o.material.color){o.material=o.material.clone();o.material.color.lerp(new THREE.Color(0x8fb6dd),.38)}});
 const mixer=new THREE.AnimationMixer(wrap);
 const walkC=anims.find(a=>/walk$/i.test(a.name)),idleC=anims.find(a=>/idle$/i.test(a.name));
 const walk=walkC?mixer.clipAction(walkC):null,idle=idleC?mixer.clipAction(idleC):null;
 if(walk){walk.play();walk.time=rnd()*2}
 if(idle){idle.play();idle.time=rnd()*2;idle.paused=true}
 let armR=null,foreR=null;
 wrap.traverse(o=>{if(o.isBone&&/UpperArm\.R/.test(o.name))armR=o;
  if(o.isBone&&/LowerArm\.R/.test(o.name))foreR=o});
 const npc={group:wrap,mixer,walk,idle,route,wp:Math.floor(rnd()*route.length),
  speed:1.0+rnd()*.8,police,heading:opts.heading||0,pause:opts.standing?1e9:rnd()*3,
  standing:!!opts.standing,armR,foreR,waveT:0,wetT:0,jumpY:0,jumpVy:0,animAcc:rnd()*.2,culled:false};
 wrap.rotation.y=npc.heading;
 npcs.push(npc);return npc}
const sidewalkRoute=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const PEOPLE=['Casual_Male','Casual_Female','Worker_Male','v3:Casual2_Male','v3:Casual2_Female',
 'v3:Casual3_Male','v3:Casual3_Female','v3:Casual_Bald','v3:Suit_Male','v3:Suit_Female',
 'v3:Worker_Female','v3:Chef_Male','v3:OldClassy_Male'];
const person=()=>pick(PEOPLE);
(async()=>{
 /* town sidewalk crowds walking the street grid */
 for(let i=0;i<44;i++){
  if(i%2){const x=pick([-84,-42,0,42,84])+pick([-6.1,6.1]),z0=-112+rnd()*60,z1=z0+70+rnd()*90;
   makeNPC(person(),x,z0+rnd()*(z1-z0),[[x,z0],[x,z1]])}
  else{const z=pick([-105,-63,-21,21,63,105])+pick([-6.1,6.1]),x0=-112+rnd()*60,x1=x0+70+rnd()*90;
   makeNPC(person(),x0+rnd()*(x1-x0),z,[[x0,z],[x1,z]])}}
 /* market shoppers + stall keepers + talking groups */
 for(let i=0;i<9;i++)makeNPC(person(),-58+rnd()*48,25+rnd()*11,sidewalkRoute(-60,24,-8,37));
 for(let i=0;i<6;i++)makeNPC(i%2?'v3:Chef_Male':person(),-57+i*7.5,34.6,[[0,0]],1,false,{standing:true,heading:Math.PI});
 for(const [gx,gz] of[[-30,27],[8,16],[48,52],[24,-26]]){
  const n=3+Math.floor(rnd()*2);
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2;
   makeNPC(person(),gx+Math.cos(a)*1.15,gz+Math.sin(a)*1.15,[[0,0]],1,false,
    {standing:true,heading:Math.atan2(-Math.cos(a),-Math.sin(a))})}}
 /* bank queue + bank crowd */
 for(let i=0;i<5;i++)makeNPC(person(),17.5+i*1.25,-33.5,[[0,0]],1,false,{standing:true,heading:Math.PI});
 for(let i=0;i<8;i++)makeNPC(person(),8+rnd()*26,-20+rnd()*12,sidewalkRoute(6,-24,36,-8));
 /* park people */
 for(let i=0;i<8;i++)makeNPC(person(),44+rnd()*38,44+rnd()*38,sidewalkRoute(42,42,84,84));
 /* village people */
 for(let i=0;i<12;i++)makeNPC(person(),-196+rnd()*72,-88+rnd()*176,sidewalkRoute(-198,-92,-122,92));
 for(let i=0;i<6;i++)makeNPC(person(),-172+rnd()*9,-24+rnd()*6,sidewalkRoute(-176,-28,-160,-16));
 /* school crowd */
 for(let i=0;i<8;i++)makeNPC(person(),-162+rnd()*24,102+rnd()*10,sidewalkRoute(-164,100,-136,114),
  1,false,{height:1.35+rnd()*.3});
 /* airport people */
 for(let i=0;i<8;i++)makeNPC(person(),236+rnd()*26,-204+rnd()*22,sidewalkRoute(234,-208,266,-180));
 /* river dock + bridge walkers */
 for(let i=0;i<4;i++)makeNPC(person(),124+rnd()*10,34+rnd()*16,sidewalkRoute(120,30,136,54));
 for(let i=0;i<5;i++)makeNPC(person(),128+rnd()*60,pick([-5.4,5.4]),[[126,pick([-5.4,5.4])],[190,pick([-5.4,5.4])]]);
 /* police officers */
 for(let i=0;i<6;i++)makeNPC('BlueSoldier_Male',-32+i*4.4,-70,sidewalkRoute(-36,-73,-6,-66),1,true);
 makeNPC('BlueSoldier_Male',27,-31,sidewalkRoute(14,-30,30,-30),1,true);   /* bank guard */
 makeNPC('BlueSoldier_Male',14,-31,[[0,0]],1,true,{standing:true,heading:0});
 makeNPC('Worker_Male',246,-188,sidewalkRoute(240,-190,256,-186));
 /* army base: parade rows + patrols + gate guards (no weapons) */
 for(let r=0;r<2;r++)for(let i=0;i<6;i++)
  makeNPC(i%3?'v3:Soldier_Male':'v3:Soldier_Female',330+i*3.4,156+r*3.2,[[0,0]],1,false,
   {standing:true,heading:Math.PI});
 for(let i=0;i<8;i++)makeNPC(i%2?'v3:Soldier_Male':'v3:BlueSoldier_Female',
  306+rnd()*78,138+rnd()*58,sidewalkRoute(304,136,386,200));
 for(const gx of[326,334])makeNPC('v3:Soldier_Male',gx,131.5,[[0,0]],1,false,{standing:true,heading:Math.PI});
 /* police: market, checkpoints, stations */
 for(let i=0;i<4;i++)makeNPC('BlueSoldier_Male',-52+i*13,20,sidewalkRoute(-58,16,-8,24),1,true);
 for(const cp of checkpoints)for(let i=0;i<3;i++)
  makeNPC('BlueSoldier_Male',cp.x-4.5+i*3,cp.z+(i%2?4.6:-4.6),[[0,0]],1,true,
   {standing:true,heading:i%2?Math.PI:0});
 for(let i=0;i<4;i++)makeNPC('BlueSoldier_Male',-14+i*9,-166,sidewalkRoute(-20,-168,20,-164),1,true);
 /* station passengers */
 for(let i=0;i<6;i++)makeNPC(person(),-24+rnd()*48,-166.5,sidewalkRoute(-26,-168,26,-165));
 for(let i=0;i<7;i++)makeNPC(person(),336+rnd()*48,-166.5,sidewalkRoute(334,-168,386,-165));
 /* new town + 2nd village crowds */
 for(let i=0;i<10;i++)makeNPC(person(),312+rnd()*96,-116+rnd()*150,sidewalkRoute(310,-120,410,44));
 for(let i=0;i<9;i++)makeNPC(person(),-404+rnd()*88,-44+rnd()*168,sidewalkRoute(-406,-48,-314,132));
 /* bank interior: staff behind counters, guard, customers */
 for(let i=0;i<4;i++)makeNPC(i%2?'v3:Suit_Female':'v3:Suit_Male',-9+i*6,428-7.4,[[0,0]],1,false,
  {standing:true,heading:0});
 makeNPC('BlueSoldier_Male',11,428+6,[[0,0]],1,true,{standing:true,heading:Math.PI});
 for(let i=0;i<5;i++)makeNPC(person(),-8+i*4.2,428+1.5,[[0,0]],1,false,{standing:true,heading:Math.PI});
})();

/* ---------------- vehicles ---------------- */
const vehicles=[];let vehSeq=0;
let vehSpawnQueue=0;
async function makeVehicle(kind,type,x,z,heading,opts={}){
 await new Promise(r=>setTimeout(r,(vehSpawnQueue++%40)*45));
 const tint=opts.tint||(type=='car'&&!opts.police?pick(CAR_COLOURS):null);
 const mesh=await vehicleMesh(kind,tint);mesh.position.set(x,opts.y||0,z);scene.add(mesh);
 const v={id:vehSeq++,kind,type,mesh,pos:mesh.position,heading,speed:0,vy:0,name:opts.name||kind,
  maxSpeed:opts.maxSpeed||30,accel:opts.accel||13,turn:opts.turn||1.7,radius:opts.radius||2.1,
  police:!!opts.police,traffic:!!opts.traffic,route:opts.route||null,wp:0,parked:!opts.traffic,
  lightBar:null,rotor:null,tint,doors:null};
 if(type=='heli'){const rotor=new THREE.Group();
  for(let i=0;i<2;i++){const blade=box(10.6,.07,.42,mat(0x22262b,.5,.4),0,0,0);blade.rotation.y=i*Math.PI/2;rotor.add(blade)}
  rotor.position.y=4.35;mesh.add(rotor);v.rotor=rotor}
 if(v.police){const bar=new THREE.Group();
  const red=box(.62,.24,.4,new THREE.MeshStandardMaterial({color:0xff2a2a,emissive:0xff2222,emissiveIntensity:.4}),-.36,0,0);
  const blue=box(.62,.24,.4,new THREE.MeshStandardMaterial({color:0x2244ff,emissive:0x2244ff,emissiveIntensity:.4}),.36,0,0);
  bar.add(red,blue);bar.position.y=1.62;mesh.add(bar);v.lightBar={red:red.material,blue:blue.material}}
 mesh.rotation.y=heading;mesh.visible=Math.hypot(x-player.pos.x,z-player.pos.z)<112;
 addCarExtras(v);vehicles.push(v);checkReady();return v}
const carSpots=[[8,8,'sedan','City Sedan'],[-8,-30,'sports','Sports Car'],[48,14,'pickup','Pickup Truck'],
 [-48,48,'sedan','City Sedan'],[90,-14,'sports','Sports Car'],[-90,-70,'pickup','Pickup Truck'],
 [14,70,'sedan','Taxi Sedan'],[-140,7,'pickup','Village Pickup'],[196,7,'sedan','City Sedan'],[48,-70,'sports','Sports Car']];
/* v3: many more parked drivable cars (street parking, bank, market, village, airport) */
for(const gx of[-84,-42,0,42,84])for(const gz of[-92,-50,-8,34,76,96]){
 if(rnd()<.68)continue;const side=rnd()<.5?-3.7:3.7;
 carSpots.push([gx+side,gz+(rnd()-.5)*6,pick(['sedan','sedan','pickup','sports']),
  pick(['City Sedan','Family Car','Pickup Truck','Sports Car','Taxi Sedan']),side<0?Math.PI:0])}
for(const gz of[-63,-21,21,63])for(const gx of[-70,-28,28,70]){
 if(rnd()<.5)continue;const side=rnd()<.5?-3.7:3.7;
 carSpots.push([gx+(rnd()-.5)*6,gz+side,pick(['sedan','pickup','sports']),'City Car',side<0?-Math.PI/2:Math.PI/2])}
for(let i=0;i<5;i++)carSpots.push([10+i*6.2,-27.5,'sedan','Bank Car']);
for(let i=0;i<4;i++)carSpots.push([-54+i*11,16.5,pick(['pickup','sedan']),'Market Car']);
for(let i=0;i<6;i++)carSpots.push([-188+rnd()*56,pick([-6.5,6.5]),pick(['pickup','sedan']),'Village Car']);
for(let i=0;i<5;i++)carSpots.push([238+i*6,-182,pick(['sedan','sports','pickup']),'Airport Car']);
carSpots.push([-156,112,'sedan','School Car'],[-144,112,'pickup','School Pickup'],
 [120,10,'sedan','River Car'],[196,-10,'sports','Bridge Sports Car']);
carSpots.forEach(([x,z,k,n,hd],i)=>makeVehicle(k,'car',x,z,hd??(i%4)*Math.PI/2,{name:n,maxSpeed:k=='sports'?40:31,accel:k=='sports'?19:13}));
makeVehicle('police','car',-27,-70,Math.PI/2,{name:'Police Car',police:true,maxSpeed:38,accel:17});
makeVehicle('police','car',-14,-70,Math.PI/2,{name:'Police Car',police:true,maxSpeed:38,accel:17});
/* v3 police: checkpoint cars + highway patrols (flashing lights, chase on wanted) */
for(const cp of checkpoints){
 makeVehicle('police','car',cp.x-8,cp.z-4.2,Math.PI/2,{name:'Police Car',police:true,maxSpeed:40,accel:18});
 makeVehicle('police','car',cp.x+8,cp.z+4.2,-Math.PI/2,{name:'Police Car',police:true,maxSpeed:40,accel:18})}
[[sidewalkRoute(-84,-105,84,105)],[sidewalkRoute(112,-6,330,6)],[sidewalkRoute(318,-122,402,18)],
 [sidewalkRoute(-42,-63,42,63)]].forEach(([r],i)=>{
 makeVehicle('police','car',r[0][0]+2.6,r[0][1],0,
  {name:'Police Patrol',police:true,route:r,maxSpeed:34,accel:16,turn:1.8})
  .then(v=>{v.wp=1;v.speed=8})});
/* army trucks (olive pickups, drivable) */
for(let i=0;i<4;i++)makeVehicle('pickup','car',308+i*7,146,0,
 {name:'Army Truck',maxSpeed:30,accel:12,tint:0x5a6e46});
makeVehicle('pickup','car',330,124,Math.PI,{name:'Army Truck',maxSpeed:30,accel:12,tint:0x5a6e46});
/* new town + village2 parked cars */
for(let i=0;i<8;i++)makeVehicle(pick(['sedan','pickup','sports']),'car',
 360+pick([-3.7,3.7]),-110+rnd()*140,pick([0,Math.PI]),{name:'New Town Car',maxSpeed:31,accel:13});
for(let i=0;i<6;i++)makeVehicle(pick(['pickup','sedan']),'car',
 -360+pick([-3.4,3.4]),-30+rnd()*130,pick([0,Math.PI]),{name:'Village Car',maxSpeed:29,accel:12});
makeVehicle('boat','boat',150,42,0,{name:'Speed Boat',y:-.28,maxSpeed:24,accel:9,turn:1.1,radius:2.6});
makeVehicle('boat','boat',162,-58,Math.PI,{name:'Speed Boat',y:-.28,maxSpeed:24,accel:9,turn:1.1,radius:2.6});
makeVehicle('heli','heli',252,-112,Math.PI,{name:'Helicopter',maxSpeed:34,accel:14,turn:1.5,radius:3.4});
makeVehicle('heli','heli',84,126,0,{name:'Helicopter',maxSpeed:34,accel:14,turn:1.5,radius:3.4});
makeVehicle('plane','plane',228,-128,Math.PI,{name:'Propeller Plane',maxSpeed:52,accel:15,turn:.85,radius:3.6});
makeVehicle('jet','jet',246,-154,Math.PI,{name:'Fighter Jet',maxSpeed:86,accel:20,turn:.7,radius:4.2});
/* traffic */
const trafficRoutes=[sidewalkRoute(-42,-63,42,63),sidewalkRoute(-84,-105,84,105),sidewalkRoute(0,-21,84,63),
 sidewalkRoute(-84,-21,0,105),sidewalkRoute(42,-105,84,21),sidewalkRoute(-42,21,42,105),
 sidewalkRoute(-84,-105,-42,63),sidewalkRoute(0,-105,42,-21)];
for(let i=0;i<14;i++){const k=pick(['sedan','sedan','pickup','sports','sedan']);
 const r=trafficRoutes[i%trafficRoutes.length];
 const seg=i%4,[ax,az]=r[seg],[bx,bz]=r[(seg+1)%4],t=rnd();
 const hd=Math.atan2(bx-ax,bz-az);
 makeVehicle(k,'car',ax+(bx-ax)*t+Math.cos(hd)*2.6,az+(bz-az)*t-Math.sin(hd)*2.6,hd,
  {name:'Traffic',traffic:true,route:r,maxSpeed:9+rnd()*4,accel:6,turn:1.6})
  .then(v=>{v.wp=(seg+1)%4;v.speed=5+rnd()*4})}
/* ---------------- v3 railway: real GLB train, stations, level crossings ---------------- */
const RAIL_Z=-160;
const train={group:new THREE.Group(),x:-260,dir:1,speed:0,state:'run',stopT:0,riding:false,ready:false};
scene.add(train.group);
const crossingBarriers=[];
{ /* ballast + rails + sleepers (track infrastructure) */
 const ballast=box(940,.22,4.6,mat(0x8a8578,1),0,.11,RAIL_Z,false);scene.add(ballast);
 for(const s of[-0.75,0.75])scene.add(box(940,.14,.14,mat(0xb8bcc0,.35,.8),0,.34,RAIL_Z+s,false));
 const slp=new THREE.InstancedMesh(new THREE.BoxGeometry(.5,.12,2.5),mat(0x5a4632,1),470);
 const m4=new THREE.Matrix4();
 for(let i=0;i<470;i++){m4.makeTranslation(-468+i*2,.24,RAIL_Z);slp.setMatrixAt(i,m4)}
 slp.receiveShadow=true;scene.add(slp);
 /* rail bridge over river */
 scene.add(box(52,.5,4.8,mat(0x6e7a84,.6,.4),156,.1,RAIL_Z));
 for(const px of[144,156,168])scene.add(cyl(1,1.3,3,mat(0x9a968c,1),px,-.6,RAIL_Z,10));
 /* level crossings at x=0 and x=360 */
 for(const cx of[0,360])for(const s of[-1,1]){
  const post=cyl(.09,.09,3.2,mat(0xf2f2f2,.6),cx+s*6.4,1.6,RAIL_Z+5.6,8);scene.add(post);
  const lightM=new THREE.MeshStandardMaterial({color:0xff2a2a,emissive:0xff2222,emissiveIntensity:.2});
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.24,12,10),lightM);
  lamp.position.set(cx+s*6.4,3.35,RAIL_Z+5.6);scene.add(lamp);
  const hinge=new THREE.Group();hinge.position.set(cx+s*6.4,1.05,RAIL_Z+5.6);scene.add(hinge);
  for(let i=0;i<6;i++)hinge.add(box(1.05,.16,.08,mat(i%2?0xffffff:0xd83a2e,.6),-s*(0.6+i*1.08),0,0));
  hinge.rotation.z=s*1.25;
  crossingBarriers.push({hinge,lightM,side:s})}
}
(async()=>{ /* Kenney Train Kit CC0 GLB models */
 const parts=[['train-diesel-a',14],['train-electric-city-a',13],['train-electric-city-b',13],
  ['train-electric-city-a',13],['train-carriage-box',12]];
 let offset=0;
 for(const [name,len] of parts){
  try{const g=await loadModel('v3:'+name);
   const inner=g.scene.clone(true);
   inner.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
   const wrap=fitModel(inner,len);
   wrap.rotation.y=Math.PI; /* model front faces -x; flip to +x */
   wrap.position.x=-offset;train.group.add(wrap);
  }catch(e){console.warn('train part failed',name,e)}
  offset+=len+1.1}
 train.group.position.set(train.x,.42,RAIL_Z);train.group.visible=false;
 train.ready=true;console.log('train ready')})();
function updateTrain(dt){
 const stations=[0,360];
 if(train.state=='run'){
  train.speed=lerp(train.speed,26,dt*.34);
  train.x+=train.dir*train.speed*dt;
  for(const sx of stations){
   const ahead=(sx-train.x)*train.dir;
   if(ahead>0&&ahead<70)train.speed=Math.min(train.speed,Math.max(3.2,ahead*.32));
   if(Math.abs(train.x-sx)<1.6&&train.speed<4.2){
    train.state='stop';train.stopT=7;train.speed=0;train.x=sx;
    beep(392,.5,'sine',.09);setTimeout(()=>beep(392,.5,'sine',.09),420);
    if(Math.hypot(player.pos.x-sx,player.pos.z-RAIL_Z)<60)
     toast('Train at '+(sx==0?'Porag Station':'New Town Station')+'! Press E near the train to ride.',3600)}}
  if(train.x>452){train.dir=-1} if(train.x<-452){train.dir=1}
 }else{train.stopT-=dt;
  if(train.stopT<=0){train.state='run';
   if(train.x>=360)train.dir=-1;else if(train.x<=0&&train.dir<0)train.dir=1;
   if(train.riding)toast('Train leaving! Enjoy the ride. Press E at a station to get out.',3000)}}
 train.group.position.x=train.x;train.group.rotation.z=Math.sin(performance.now()*.0022)*.006*clamp(train.speed/20,0,1);
 train.group.rotation.y=train.dir>0?0:Math.PI;
 train.group.visible=Math.abs(train.x-player.pos.x)<330;
 /* crossing barriers + lights */
 const nearCrossing=Math.abs(train.x)<95||Math.abs(train.x-360)<95;
 for(const b of crossingBarriers){
  const target=nearCrossing?0:b.side*1.25;
  b.hinge.rotation.z=lerp(b.hinge.rotation.z,target,Math.min(1,dt*2.2));
  b.lightM.emissiveIntensity=nearCrossing?(Math.sin(performance.now()*.012)>0?3:.2):.2}
 if(train.riding){
  player.pos.set(train.x-8,1.2,RAIL_Z);player.heading=train.dir>0?Math.PI/2:-Math.PI/2;
  player.speed=train.speed;
  let dh=player.heading-camYaw;while(dh>Math.PI)dh-=Math.PI*2;while(dh<-Math.PI)dh+=Math.PI*2;
  if(!dragging)camYaw+=dh*Math.min(1,dt*1.4)}
}
function nearTrain(){return train.ready&&train.state=='stop'&&
 Math.hypot(player.pos.x-(train.x-8),player.pos.z-RAIL_Z)<13}

/* police chasers (spawned from station cars) */
const chasers=[];

/* ---------------- game state / missions ---------------- */
const game={started:false,paused:false,money:500,wanted:0,wantedCool:0,hitCool:0,time:10.2,mapOpen:false};
const MISSIONS=[
 {title:'Delivery Run',text:'Take the parcel to the Tea Stall market.',stages:[{x:-42,z:31,r:5}],reward:150},
 {title:'Balloon Splash',text:'Spray 5 balloons with the toy Water Blaster. Hold F near a balloon!',stages:[{x:63,z:63,r:999}],reward:250,balloons:5},
 {title:'Taxi Ride',text:'Pick up the passenger at the park gazebo.',stages:[{x:63,z:63,r:6},{x:21,z:-31,r:6,note:'Drop the passenger at Porag Bank.'}],reward:250},
 {title:'Bank Deposit',text:'Go INSIDE Porag Bank (E at the door) and deposit at a counter.',stages:[{x:0,z:423,r:4.5}],reward:300},
 {title:'Village Visit',text:'Cross the bridge road west and visit the village mosque.',stages:[{x:-168,z:-26,r:7}],reward:300},
 {title:'Checkpoint Race',text:'Hit every checkpoint. Fast!',stages:[{x:84,z:-105,r:7},{x:84,z:105,r:7},{x:-84,z:105,r:7},{x:-84,z:-105,r:7},{x:0,z:0,r:7}],reward:500},
 {title:'Boat Delivery',text:'Get in a boat and sail to the south dock marker.',stages:[{x:156,z:120,r:9,need:'boat'}],reward:400},
 {title:'Airport Run',text:'Drive over the bridge to Porag Airport.',stages:[{x:240,z:-186,r:9}],reward:350},
 {title:'Helicopter Ring',text:'Fly a helicopter through the golden ring over the river.',stages:[{x:156,z:0,y:26,r:10,need:'heli'}],reward:600},
 {title:'School Delivery',text:'Take the books to Porag Govt. High School.',stages:[{x:-150,z:104,r:7}],reward:300},
 {title:'Army Delivery',text:'Drive the highway east, then south to Porag Army Base gate.',stages:[{x:330,z:126,r:9}],reward:500},
 {title:'New Town Trip',text:'Take the highway east to New Town Bank.',stages:[{x:360,z:28,r:8}],reward:450},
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
 if(m.balloons&&game2.missionBalloonStart===null)game2.missionBalloonStart=game2.balloonsPopped;
 if(!m.balloons)game2.missionBalloonStart=null;
 $('missionTitle').textContent='Mission: '+m.title+(m.stages.length>1?` (${stageI+1}/${m.stages.length})`:'');
 $('missionText').textContent=s.note||m.text;
 beacon.position.set(s.x,(s.y||0)+21,s.z);
 ringMesh.visible=!!s.y;if(s.y)ringMesh.position.set(s.x,s.y,s.z)}
function toast(msg,ms=2600){const t=$('toast');t.textContent=msg;t.style.display='block';
 clearTimeout(t._h);t._h=setTimeout(()=>t.style.display='none',ms)}
function addMoney(n){game.money=Math.max(0,game.money+n);$('money').textContent='TK '+game.money}
function refreshStars(){$('stars').innerHTML='<span class="starOn">'+'★'.repeat(game.wanted)+
 '</span><span class="starOff">'+'☆'.repeat(5-game.wanted)+'</span>';
 $('stars').classList.toggle('wantedPulse',game.wanted>0)}
function addWanted(n,why){if(game.wantedCool>0)return;game.wanted=clamp(game.wanted+n,0,5);game.wantedCool=4;refreshStars();
 if(n>0)toast('Wanted! '+why+'  Police are coming!',2200)}

/* ---------------- v3: toy Water Blaster + balloons + greetings ----------------
   Bright toy only: sprays water, pops balloons, makes people jump and laugh.
   No real guns, no shooting people, no violence. */
const blaster=new THREE.Group();
{const bodyM=mat(0x18a8e8,.35,.1),tankM=new THREE.MeshStandardMaterial({color:0x7fe0ff,roughness:.15,transparent:true,opacity:.75}),
  orangeM=mat(0xf26a1d,.4,.05),yellowM=mat(0xffd23e,.4,.05);
 const tank=cyl(.13,.13,.62,tankM,0,.1,-.05,14);tank.rotation.x=Math.PI/2;blaster.add(tank);
 const body=cyl(.09,.11,.55,bodyM,0,-.02,.08,12);body.rotation.x=Math.PI/2;blaster.add(body);
 const nozzle=cyl(.035,.07,.3,orangeM,0,.02,.48,10);nozzle.rotation.x=Math.PI/2;blaster.add(nozzle);
 const tip=new THREE.Mesh(new THREE.SphereGeometry(.06,10,8),yellowM);tip.position.set(0,.02,.64);blaster.add(tip);
 const grip=box(.09,.3,.13,orangeM,0,-.24,-.08);grip.rotation.x=.35;blaster.add(grip);
 const pump=box(.16,.07,.3,yellowM,0,-.13,.3);blaster.add(pump);
 const fin=box(.05,.2,.34,orangeM,0,.28,-.18);blaster.add(fin);
 blaster.position.set(.34,1.18,.42);blaster.rotation.x=-.06;
 player.group.add(blaster)}
const balloons=[];
{const spots=[[58,52],[68,58],[52,70],[72,74],[60,80],[-38,24],[-24,24],[-48,38],[16,8],[30,-18],[-156,108],[240,-176]];
 const cols=[0xe83a5e,0xf2b81d,0x2ea85e,0x2e6fd8,0x8a4ad8,0xf26a1d];
 spots.forEach(([x,z],i)=>{
  const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
  g.add(cyl(.045,.045,2.5,mat(0xf2f2f2,.6),0,1.25,0,7));
  const b=new THREE.Mesh(new THREE.SphereGeometry(.55,18,14),
   new THREE.MeshStandardMaterial({color:cols[i%cols.length],roughness:.25}));
  b.scale.y=1.18;b.position.y=2.95;b.castShadow=true;g.add(b);
  const knot=new THREE.Mesh(new THREE.ConeGeometry(.12,.22,8),mat(cols[i%cols.length],.5));
  knot.position.y=2.32;knot.rotation.x=Math.PI;g.add(knot);
  balloons.push({group:g,ball:b,x,z,y:2.95,alive:true,respawn:0,ph:rnd()*7})})}
const game2={balloonsPopped:0,spraying:false,water:100,greetT:0,missionBalloonStart:null};
/* droplet particles */
const DROPS=700,dropPos=new Float32Array(DROPS*3),dropVel=new Float32Array(DROPS*3),dropLife=new Float32Array(DROPS);
let dropHead=0;
const dropGeo=new THREE.BufferGeometry();
dropGeo.setAttribute('position',new THREE.BufferAttribute(dropPos,3));
const drops=new THREE.Points(dropGeo,new THREE.PointsMaterial({color:0x54c8ff,size:.17,transparent:true,opacity:.9,depthWrite:false}));
drops.frustumCulled=false;scene.add(drops);
for(let i=0;i<DROPS;i++)dropPos[i*3+1]=-50;
function spawnDrop(x,y,z,vx,vy,vz,life=.85){const i=dropHead;dropHead=(dropHead+1)%DROPS;
 dropPos[i*3]=x;dropPos[i*3+1]=y;dropPos[i*3+2]=z;
 dropVel[i*3]=vx;dropVel[i*3+1]=vy;dropVel[i*3+2]=vz;dropLife[i]=life}
function splash(x,y,z,n=16,col){for(let i=0;i<n;i++){const a=rnd()*Math.PI*2,sp=.8+rnd()*2.2;
 spawnDrop(x,y,z,Math.cos(a)*sp,1.6+rnd()*2.4,Math.sin(a)*sp,.5+rnd()*.4)}}
let spraySoundT=0;
function updateBlaster(dt){
 const wantSpray=game.started&&!game.paused&&!player.vehicle&&!doorAnim&&(keys.KeyF||keys.MouseSpray);
 game2.spraying=!!(wantSpray&&game2.water>0);
 blaster.visible=!player.vehicle;
 if(game2.spraying){
  game2.water=Math.max(0,game2.water-dt*26);
  const fx=Math.sin(player.heading),fz=Math.cos(player.heading);
  const ox=player.pos.x+fx*.95,oy=player.pos.y+1.28,oz=player.pos.z+fz*.95;
  for(let i=0;i<7;i++)spawnDrop(ox,oy,oz,
   fx*(11+rnd()*3)+(rnd()-.5)*1.7,1.5+rnd()*.9,fz*(11+rnd()*3)+(rnd()-.5)*1.7,.8+rnd()*.25);
  spraySoundT-=dt;if(spraySoundT<=0){spraySoundT=.14;beep(900+rnd()*500,.06,'sine',.025)}
  /* wet people in front: they jump and laugh */
  for(const n of npcs){const dx=n.group.position.x-player.pos.x,dz=n.group.position.z-player.pos.z;
   const d=Math.hypot(dx,dz);
   if(d<9.5&&d>.5&&(dx*fx+dz*fz)/d>.82){
    if(n.wetT<=0){n.jumpVy=3.4;n.waveT=Math.max(n.waveT,1.1);
     splash(n.group.position.x,1.3,n.group.position.z,20);
     toast(pick(['Splash! He is laughing!','Splash! She jumps and laughs!','Wet and laughing!']),1500);
     beep(1180,.12,'triangle',.06);
     if(npcs.some(o=>o.police&&Math.hypot(o.group.position.x-player.pos.x,o.group.position.z-player.pos.z)<18))
      addWanted(1,'Spraying people near police!')}
    n.wetT=2.2}}
  /* balloons */
  for(const b of balloons){if(!b.alive)continue;
   const dx=b.x-player.pos.x,dz=b.z-player.pos.z,d=Math.hypot(dx,dz);
   if(d<11&&d>.5&&(dx*fx+dz*fz)/d>.86&&Math.abs((player.pos.y+2.2)-b.y)<2.6){
    b.alive=false;b.respawn=25;b.ball.visible=false;b.group.children[2].visible=false;
    game2.balloonsPopped++;addMoney(10);splash(b.x,b.y,b.z,34);
    toast('Balloon popped! +TK 10  ('+game2.balloonsPopped+' popped)',2000);jingle()}}
 }else game2.water=Math.min(100,game2.water+dt*34);
 /* droplets physics */
 for(let i=0;i<DROPS;i++){if(dropLife[i]<=0)continue;dropLife[i]-=dt;
  dropVel[i*3+1]-=13*dt;
  dropPos[i*3]+=dropVel[i*3]*dt;dropPos[i*3+1]+=dropVel[i*3+1]*dt;dropPos[i*3+2]+=dropVel[i*3+2]*dt;
  if(dropPos[i*3+1]<.06){dropPos[i*3+1]=.06;dropLife[i]=Math.min(dropLife[i],.12)}
  if(dropLife[i]<=0)dropPos[i*3+1]=-50}
 dropGeo.attributes.position.needsUpdate=true;
 for(const b of balloons){
  if(!b.alive){b.respawn-=dt;
   if(b.respawn<=0){b.alive=true;b.ball.visible=true;b.group.children[2].visible=true}}
  else{b.ball.position.y=b.y+Math.sin(performance.now()*.002+b.ph)*.14;
   b.ball.rotation.y+=dt*.8}}
 const bl=$('blasterHud');
 if(bl)bl.textContent='Water Blaster  F spray  |  Water '+Math.round(game2.water)+'%  |  Balloons '+game2.balloonsPopped;
 /* greeting wave timer */
 game2.greetT=Math.max(0,game2.greetT-dt);
}
function greet(){if(!game.started||game.paused||player.vehicle||doorAnim)return;
 let best=null,bd=4.5;
 for(const n of npcs){const d=Math.hypot(n.group.position.x-player.pos.x,n.group.position.z-player.pos.z);
  if(d<bd){bd=d;best=n}}
 if(!best){toast('Walk near a person, then press G to say hello.',1800);return}
 game2.greetT=1.7;best.waveT=1.7;best.jumpVy=2.6;
 best.heading=Math.atan2(player.pos.x-best.group.position.x,player.pos.z-best.group.position.z);
 toast(pick(['Hello, friend!','Assalamu alaikum!','High five!','Nice day in Porag City!']),2000);
 beep(880,.14,'triangle',.08);setTimeout(()=>beep(1174,.16,'triangle',.08),130)}
function wavePose(armR,foreR,t){if(!armR)return;
 armR.rotation.z=-2.45+Math.sin(t*13)*.5;
 if(foreR)foreR.rotation.z=-.5+Math.sin(t*13+1)*.45}


/* ---------------- v3 bank interior (enterable) ---------------- */
const BANK_IN={x:0,z:428,inside:false};
{const g=new THREE.Group();g.position.set(BANK_IN.x,0,BANK_IN.z);scene.add(g);
 const floor=box(30,.2,22,texMat(paveTex,1),0,.1,0,false);g.add(floor);
 const wallM=mat(0xe8e2d2,.95),trimM=mat(0x0d3d24,.8);
 g.add(box(30,7,.5,wallM,0,3.5,-11));g.add(box(.5,7,22,wallM,-15,3.5,0));g.add(box(.5,7,22,wallM,15,3.5,0));
 g.add(box(11,7,.5,wallM,-9.5,3.5,11));g.add(box(11,7,.5,wallM,9.5,3.5,11));
 g.add(box(8,2.2,.5,wallM,0,5.9,11));
 g.add(box(30,.4,22,mat(0xf5f0e0,.95),0,7.1,0,false));
 for(let i=0;i<6;i++){const lamp=new THREE.Mesh(new THREE.SphereGeometry(.32,12,10),
   new THREE.MeshStandardMaterial({color:0xfff6d8,emissive:0xffdf8a,emissiveIntensity:1.6}));
  lamp.position.set(-10+i*4,6.5,0);g.add(lamp)}
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(13,2.4),
  new THREE.MeshStandardMaterial({map:signTex('PORAG BANK','#0d3d24','#ffffff','SAFE - FAST - TRUSTED'),roughness:.7}));
 sign.position.set(0,5.2,-10.7);g.add(sign);
 /* counters with glass + desks + chairs */
 for(let i=0;i<4;i++){const cx=-9+i*6;
  g.add(box(4.6,1.15,1.1,mat(0x5a3d24,.8),cx,.72,-5));
  const glass=box(4.6,1.1,.08,new THREE.MeshStandardMaterial({color:0x9fd3e8,transparent:true,opacity:.45,roughness:.15}),cx,1.85,-5);
  g.add(glass);g.add(box(4.8,.14,1.3,mat(0xcfc8b8,1),cx,1.36,-5));
  const num=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.8),
   new THREE.MeshStandardMaterial({map:signTex(String(i+1),'#14406b'),roughness:.7}));
  num.position.set(cx,3.1,-5);g.add(num);
  g.add(box(1.7,.1,.8,mat(0x7a5636,.9),cx,1.05,-7.6));       /* desk */
  g.add(box(.9,.62,.08,mat(0x22262b,.5),cx,1.45,-7.7));        /* monitor */
  const chair=box(.62,.12,.62,mat(0x2e4a6b,.9),cx,.62,-8.6);g.add(chair);
  g.add(box(.62,.8,.1,mat(0x2e4a6b,.9),cx,1.05,-8.92))}
 for(let i=0;i<5;i++){const cx=-10+i*5;                          /* waiting chairs */
  g.add(box(.7,.12,.7,mat(0x8a3a2e,.9),cx,.62,6.5));
  g.add(box(.7,.85,.1,mat(0x8a3a2e,.9),cx,1.05,6.85))}
 /* big round vault door */
 const vault=cyl(2.5,2.5,.55,new THREE.MeshStandardMaterial({color:0x8a9296,roughness:.35,metalness:.8}),11.5,2.7,-10.6,28);
 vault.rotation.x=Math.PI/2;g.add(vault);
 const wheel=new THREE.Mesh(new THREE.TorusGeometry(.85,.11,10,24),mat(0xc9a24a,.35,.8));
 wheel.position.set(11.5,2.7,-10.25);g.add(wheel);
 for(let i=0;i<5;i++)g.add(box(1.15,.55,.7,mat(0xc9a24a,.4,.7),-12.5,.48+i*.58,-9.6)); /* gold bars stack */
 for(const px of[-13,13]){g.add(cyl(.5,.62,.9,mat(0xa85a35,.95),px,.45,8.5,10));
  const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(.95,1),mat(0x2e7a3e,.95));
  bush.position.set(px,1.65,8.5);bush.castShadow=true;g.add(bush)}
 const exitSign=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.95),
  new THREE.MeshStandardMaterial({map:signTex('EXIT','#1d7a4a'),roughness:.7}));
 exitSign.position.set(0,4.2,10.7);exitSign.rotation.y=Math.PI;g.add(exitSign);
 BANK_IN.group=g}
function bankDoorNear(){return !BANK_IN.inside&&Math.hypot(player.pos.x-21,player.pos.z-(-34.5))<4.2}
function bankExitNear(){return BANK_IN.inside&&Math.hypot(player.pos.x-BANK_IN.x,player.pos.z-(BANK_IN.z+10))<3.6}
function toggleBank(){if(bankDoorNear()){BANK_IN.inside=true;
  player.pos.set(BANK_IN.x,0,BANK_IN.z+8.5);player.heading=Math.PI;camYaw=Math.PI;
  toast('Welcome inside Porag Bank! Walk to a counter.',3200);beep(740,.18,'triangle',.09)}
 else if(bankExitNear()){BANK_IN.inside=false;
  player.pos.set(21,0,-32.5);player.heading=0;camYaw=0;
  toast('You left the bank.',1800);beep(520,.14,'triangle',.08)}}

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
 if(e.code=='KeyE'){if(bankDoorNear()||bankExitNear())toggleBank();else toggleVehicle()}
 if(e.code=='KeyG')greet();
 if(e.code=='KeyH'&&player.vehicle)horn();
 if(e.code=='KeyM'||e.code=='Tab')toggleMap();
 if(e.code=='KeyP'||e.code=='Escape'){game.paused=!game.paused;$('pause').style.display=game.paused?'flex':'none'}});
addEventListener('keyup',e=>keys[e.code]=false);
let camYaw=Math.PI,camPitch=.27,camDist=8.6,dragging=false,lastMX=0,lastMY=0;
renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastMX=e.clientX;lastMY=e.clientY});
addEventListener('pointerup',()=>dragging=false);
addEventListener('pointermove',e=>{if(!dragging)return;
 camYaw-=(e.clientX-lastMX)*.005;camPitch=clamp(camPitch+(e.clientY-lastMY)*.004,.05,1.15);
 lastMX=e.clientX;lastMY=e.clientY});
addEventListener('wheel',e=>{camDist=clamp(camDist+e.deltaY*.02,6,30)},{passive:true});
if('ontouchstart'in window)$('touch').style.display='flex';
document.querySelectorAll('.tbtn').forEach(b=>{const k=b.dataset.k;
 b.addEventListener('touchstart',e=>{e.preventDefault();keys[k]=true;if(k=='KeyE')toggleVehicle();if(k=='KeyG')greet()},{passive:false});
 b.addEventListener('touchend',()=>keys[k]=false)});

function nearestVehicle(){let best=null,bd=1e9;
 for(const v of vehicles){if(v.traffic)continue;const d=Math.hypot(v.pos.x-player.pos.x,v.pos.z-player.pos.z);
  if(d<Math.max(5.2,v.radius+3.4)&&d<bd){bd=d;best=v}}return best}
let doorAnim=null;
function doorSideFor(v){const dx=player.pos.x-v.pos.x,dz=player.pos.z-v.pos.z;
 const rightX=Math.cos(v.heading),rightZ=-Math.sin(v.heading);
 return (dx*rightX+dz*rightZ)>=0?1:-1}
function setDoor(v,side,open){if(v.doors&&v.doors[side])v.doors[side].rotation.y=-side*open*1.15}
function toggleVehicle(){if(!game.started||game.paused||doorAnim)return;
 if(train.riding){if(train.state!='stop'){toast('Wait for the next station to get out.');return}
  train.riding=false;player.mode='foot';player.group.visible=true;
  player.pos.set(train.x-8,0,RAIL_Z+7);player.group.position.copy(player.pos);
  $('vehName').textContent='On foot';toast('You got out at the station.',2200);return}
 if(player.vehicle){const v=player.vehicle;
  if((v.type=='heli'||v.type=='plane'||v.type=='jet')&&v.pos.y>3){toast('Land first, then press E to get out.');return}
  ensureDoors(v);if(v.type=='car'&&v.doors){doorAnim={t:0,entering:false,v,side:-1};beep(520,.12,'triangle',.08);return}
  exitVehicleNow(v)}
 else{if(nearTrain()){train.riding=true;player.mode='train';player.group.visible=false;
   $('vehName').textContent='Train';toast('You are riding the train! Press E at a station to get out.',3400);
   beep(660,.2,'triangle',.09);return}
  const v=nearestVehicle();if(!v)return;
  ensureDoors(v);if(v.type=='car'&&v.doors){doorAnim={t:0,entering:true,v,side:doorSideFor(v),
   fromX:player.pos.x,fromZ:player.pos.z};beep(620,.12,'triangle',.08);return}
  enterVehicleNow(v)}}
function enterVehicleNow(v){player.vehicle=v;player.mode=v.type;player.group.visible=false;
 $('vehName').textContent=v.name;beep(740,.14,'triangle',.09);
 const tips={car:'W drive, S brake/reverse, A/D steer, Space brake, H horn',
  boat:'W sail, A/D steer. Stay on the river!',
  heli:'Space up, C down, W forward, A/D turn',
  plane:'Hold W to speed up on the runway, then Space to climb, C to descend',
  jet:'Hold W for full speed, Space climb, C descend. Very fast!'};
 toast(v.name+' — '+tips[v.type],3400)}
function exitVehicleNow(v){
 player.pos.set(v.pos.x+Math.cos(v.heading)*3.2,groundY(v.pos.x,v.pos.z),v.pos.z-Math.sin(v.heading)*3.2);
 player.heading=v.heading;v.speed=0;player.vehicle=null;player.mode='foot';
 player.group.visible=true;player.group.position.copy(player.pos);
 $('vehName').textContent='On foot';beep(520,.12,'triangle',.08)}
function updateDoorAnim(dt){if(!doorAnim)return;const a=doorAnim,v=a.v;a.t+=dt;
 const T=1.25,t=a.t/T;
 const rightX=Math.cos(v.heading),rightZ=-Math.sin(v.heading);
 const doorX=v.pos.x+rightX*a.side*1.55,doorZ=v.pos.z+rightZ*a.side*1.55;
 const seatX=v.pos.x+rightX*a.side*.35,seatZ=v.pos.z+rightZ*a.side*.35;
 const ease=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
 if(a.entering){
  const open=t<.28?ease(t/.28):t>.78?1-ease((t-.78)/.22):1;
  setDoor(v,a.side,open);
  player.group.visible=t<.8;
  if(t<.55){const k=ease(clamp(t/.55,0,1));
   player.pos.x=lerp(a.fromX,doorX,k);player.pos.z=lerp(a.fromZ,doorZ,k)}
  else{const k=ease(clamp((t-.55)/.25,0,1));
   player.pos.x=lerp(doorX,seatX,k);player.pos.z=lerp(doorZ,seatZ,k)}
  player.heading=v.heading+(a.side>0?-Math.PI/2:Math.PI/2)*(t<.55?1:1-t);
  player.group.position.copy(player.pos);player.group.rotation.y=player.heading;
  if(player.walk){player.walk.paused=false;player.walk.timeScale=1.2}
  if(player.mixer)player.mixer.update(dt);
  if(t>=1){setDoor(v,a.side,0);doorAnim=null;enterVehicleNow(v)}
 }else{
  const open=t<.28?ease(t/.28):t>.72?1-ease((t-.72)/.28):1;
  setDoor(v,a.side,open);
  if(t<.3){player.group.visible=false;player.pos.set(seatX,v.pos.y,seatZ)}
  else{player.group.visible=true;
   const k=ease(clamp((t-.3)/.42,0,1));
   player.pos.x=lerp(seatX,doorX+rightX*a.side*.7,k);
   player.pos.z=lerp(seatZ,doorZ+rightZ*a.side*.7,k);
   player.pos.y=groundY(player.pos.x,player.pos.z);
   player.heading=v.heading+(a.side>0?Math.PI/2:-Math.PI/2);
   player.group.position.copy(player.pos);player.group.rotation.y=player.heading;
   if(player.walk){player.walk.paused=false;player.walk.timeScale=1.1}
   if(player.mixer)player.mixer.update(dt)}
  if(t>=1){setDoor(v,a.side,0);const vv=v;doorAnim=null;
   player.vehicle=null;player.mode='foot';vv.speed=0;
   $('vehName').textContent='On foot';toast('Door closed. On foot.',1400)}}
}

/* ---------------- collision ---------------- */
function collide(pos,radius){let hit=false;
 if(BANK_IN.inside){pos.x=clamp(pos.x,BANK_IN.x-13.8,BANK_IN.x+13.8);
  pos.z=clamp(pos.z,BANK_IN.z-9.8,BANK_IN.z+10.2);
  if(pos.z<BANK_IN.z-3.4&&pos.z>BANK_IN.z-6.6)pos.z=BANK_IN.z-3.4;
  return hit}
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
 const moving=!!(mx||mz);
 const inWater=inRiver(player.pos.x,player.pos.z)&&!onBridge(player.pos.x,player.pos.z);
 const targetSpd=(run?8.0:3.8)*(inWater?.42:1);
 player._spd=lerp(player._spd||0,moving?targetSpd:0,Math.min(1,dt*(moving?5.5:7)));
 if(moving){const moveAng=camYaw+Math.atan2(mx,mz);
  let dh=moveAng-player.heading;while(dh>Math.PI)dh-=Math.PI*2;while(dh<-Math.PI)dh+=Math.PI*2;
  const turnRate=dt*(player._spd>6?7.5:10.5);
  player.heading+=clamp(dh,-turnRate,turnRate);
  player._lean=lerp(player._lean||0,clamp(-dh,-.6,.6)*.16,Math.min(1,dt*6));
  let dh2=player.heading-camYaw;while(dh2>Math.PI)dh2-=Math.PI*2;while(dh2<-Math.PI)dh2+=Math.PI*2;
  if(!dragging&&mz>0)camYaw+=dh2*Math.min(1,dt*1.15)}
 else player._lean=lerp(player._lean||0,0,Math.min(1,dt*6));
 if(player._spd>.05){player.pos.x+=Math.sin(player.heading)*player._spd*dt;
  player.pos.z+=Math.cos(player.heading)*player._spd*dt}
 player.speed=player._spd;
 collide(player.pos,.55);
 const gy=groundY(player.pos.x,player.pos.z);
 if(keys.Space&&player.onGround&&!inWater){player.vy=7.1;player.onGround=false;beep(440,.1,'sine',.05)}
 const wasAir=!player.onGround;
 player.vy-=20*dt;player.pos.y+=player.vy*dt;
 const floor=inWater?-.55:gy;
 if(player.pos.y<=floor){if(wasAir&&player.vy<-4)player._land=.14;
  player.pos.y=floor;player.vy=0;player.onGround=true}
 player._land=Math.max(0,(player._land||0)-dt);
 const squash=player._land>0?1-Math.sin(player._land/.14*Math.PI)*.09:1;
 player.group.scale.set(1,squash,1);
 player.group.position.copy(player.pos);
 player.group.rotation.set(player.onGround?clamp(player._spd*.008,0,.07):clamp(-player.vy*.018,-.22,.22),
  player.heading,player._lean||0);
 const wWalk=clamp(player._spd/3.8,0,1);
 if(player.walk){player.walk.paused=false;player.walk.setEffectiveWeight(Math.max(wWalk,.001));
  player.walk.timeScale=.72+player._spd*.13}
 if(player.idle){player.idle.paused=false;player.idle.setEffectiveWeight(1-wWalk);player.idle.timeScale=1}
 if(player.mixer)player.mixer.update(dt);
 if(game2.greetT>0)wavePose(player.armR,player.foreR,performance.now()*.001);
 for(const n of npcs){const d=Math.hypot(n.group.position.x-player.pos.x,n.group.position.z-player.pos.z);
  if(d<1&&player.speed>6)addWanted(1,'You knocked someone over!')}}
function updateVehicle(dt){const v=player.vehicle;const fwd=(keys.KeyW||keys.ArrowUp)?1:0,back=(keys.KeyS||keys.ArrowDown)?1:0;
 const left=(keys.KeyA||keys.ArrowLeft)?1:0,right=(keys.KeyD||keys.ArrowRight)?1:0;
 const brake=keys.Space;
 if(v.type=='car'||v.type=='boat'){
  if(fwd)v.speed+=v.accel*(1-clamp(v.speed/v.maxSpeed,0,1)*.55)*dt;
  if(back)v.speed-=(v.speed>1?v.accel*1.85:v.accel*.65)*dt;
  if(brake)v.speed-=Math.sign(v.speed)*Math.min(Math.abs(v.speed),(v.type=='car'?30:20)*dt);
  v.speed-=v.speed*(v.type=='boat'?.35:.5)*dt;
  v.speed=clamp(v.speed,-11,v.maxSpeed);
  v._steer=lerp(v._steer||0,(left-right),Math.min(1,dt*7));
  const grip=brake&&v.type=='car'&&Math.abs(v.speed)>8?1.55:1;
  const steer=v._steer*v.turn*clamp(Math.abs(v.speed)/8,0,1)*grip*(v.speed<0?-1:1);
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
  if(v.type=='car'){v.mesh.rotation.z=lerp(v.mesh.rotation.z,clamp(-steer*v.speed*.006,-.09,.09),Math.min(1,dt*5));
   v.mesh.rotation.x=lerp(v.mesh.rotation.x,fwd?-.018:back?.02:0,Math.min(1,dt*4))}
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
  const distP=Math.hypot(p.x-player.pos.x,p.z-player.pos.z);
  if(distP>56){n.group.visible=false;n.culled=true;
   if(!n.standing&&n.pause<=0){const [tx,tz]=n.route[n.wp];
    const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);
    if(d<1.2){n.wp=(n.wp+1)%n.route.length;n.pause=rnd()*2}
    else{p.x+=dx/d*n.speed*dt;p.z+=dz/d*n.speed*dt;n.heading=Math.atan2(dx,dz)}}
   continue}
  n.group.visible=true;
  const far=distP>72;
  n.wetT=Math.max(0,n.wetT-dt);n.waveT=Math.max(0,n.waveT-dt);
  if(n.jumpVy||n.jumpY>0){n.jumpVy-=15*dt;n.jumpY=Math.max(0,n.jumpY+n.jumpVy*dt);
   if(n.jumpY==0)n.jumpVy=0}
  const animate=()=>{
   if(far){n.animAcc+=dt;if(n.animAcc<.14)return;
    const step=n.animAcc;n.animAcc=0;n.mixer.update(step)}
   else n.mixer.update(dt);
   if(n.waveT>0)wavePose(n.armR,n.foreR,performance.now()*.001)};
  if(n.pause>0){n.pause-=dt;
   if(n.walk)n.walk.paused=true;
   if(n.idle){n.idle.paused=false}
   p.y=groundY(p.x,p.z)+n.jumpY;n.group.rotation.y=n.heading;
   animate();continue}
  const [tx,tz]=n.route[n.wp];const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);
  if(d<1.2){n.wp=(n.wp+1)%n.route.length;n.pause=rnd()*2.5;continue}
  const wantH=Math.atan2(dx,dz);let ndh=wantH-n.heading;
  while(ndh>Math.PI)ndh-=Math.PI*2;while(ndh<-Math.PI)ndh+=Math.PI*2;
  n.heading+=clamp(ndh,-dt*4.5,dt*4.5);
  p.x+=Math.sin(n.heading)*n.speed*dt;p.z+=Math.cos(n.heading)*n.speed*dt;
  p.y=groundY(p.x,p.z)+n.jumpY;n.group.rotation.y=n.heading;
  if(n.walk)n.walk.paused=false;
  if(n.idle)n.idle.paused=true;
  animate()}}

function updateTraffic(dt){for(const v of vehicles){if(!v.traffic)continue;
  const [rx,rz]=v.route[v.wp],[px2,pz2]=v.route[(v.wp+3)%4];
  const segH=Math.atan2(rx-px2,rz-pz2);
  const tx=rx+Math.cos(segH)*2.6,tz=rz-Math.sin(segH)*2.6;
  const dx=tx-v.pos.x,dz=tz-v.pos.z,d=Math.hypot(dx,dz);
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
function updatePolice(dt,t){if(BANK_IN.inside)return;const policeCars=vehicles.filter(v=>v.police&&v!==player.vehicle);
 const chaserCount=game.wanted==0?0:Math.min(policeCars.length,game.wanted+1);
 const sorted=[...policeCars].sort((a,b)=>
  Math.hypot(a.pos.x-player.pos.x,a.pos.z-player.pos.z)-Math.hypot(b.pos.x-player.pos.x,b.pos.z-player.pos.z));
 const chasers=new Set(sorted.slice(0,chaserCount));
 for(const pc of policeCars){const chasing=game.wanted>0&&chasers.has(pc);
  if(pc.lightBar){const ph=Math.sin(t*(chasing?16:3))>0;
   pc.lightBar.red.emissiveIntensity=ph?3:.15;pc.lightBar.blue.emissiveIntensity=ph?.15:3}
  if(!chasing){
   if(pc.route){const [tx,tz]=pc.route[pc.wp];
    const dx2=tx-pc.pos.x,dz2=tz-pc.pos.z;
    if(Math.hypot(dx2,dz2)<7)pc.wp=(pc.wp+1)%pc.route.length;
    const tgt=Math.atan2(dx2,dz2);let dh2=tgt-pc.heading;
    while(dh2>Math.PI)dh2-=Math.PI*2;while(dh2<-Math.PI)dh2+=Math.PI*2;
    pc.heading+=clamp(dh2,-1.8*dt,1.8*dt);
    pc.speed=lerp(pc.speed,10,dt*1.4);
    pc.pos.x+=Math.sin(pc.heading)*pc.speed*dt;pc.pos.z+=Math.cos(pc.heading)*pc.speed*dt;
    pc.pos.y=Math.max(0,groundY(pc.pos.x,pc.pos.z));pc.mesh.rotation.y=pc.heading}
   else pc.speed=lerp(pc.speed,0,dt*2);
   continue}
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
 if(m.balloons){const done=game2.balloonsPopped-(game2.missionBalloonStart||0);
  $('missionDist').textContent='Balloons popped: '+Math.min(done,m.balloons)+' / '+m.balloons+'  -  hold F to spray';
  beacon.material.opacity=.26+Math.sin(performance.now()*.004)*.12;
  if(done>=m.balloons){addMoney(m.reward);toast('Mission complete: '+m.title+'  +TK '+m.reward,3600);
   missionI++;stageI=0;jingle();refreshMissionUI()}
  return}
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
const dayTop=new THREE.Color(0x2f7fc4),dayBot=new THREE.Color(0xd8ecf6),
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
 renderer.toneMappingExposure=1.16+.34*(1-dayF);
 stars.material.opacity=clamp(1-dayF*1.7,0,1)*.95;
 lampHeadMat.emissiveIntensity=.15+(1-dayF)*2.6;
 for(const m of headlightMats){if(m.transparent)m.opacity=(1-dayF)*.16;
  else m.emissiveIntensity=.25+(1-dayF)*2.4}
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
 const view=full?WORLD*2+30:340,scale=S/view;
 const cx=full?0:clamp(player.pos.x,-WORLD+view/2,WORLD-view/2);
 const cz=full?0:clamp(player.pos.z,-WORLD+view/2,WORLD-view/2);
 const X=x=>S/2+(x-cx)*scale,Z=z=>S/2+(z-cz)*scale;
 g.fillStyle='#63904e';g.fillRect(0,0,S,S);
 g.fillStyle='#7d9c4c';g.fillRect(0,0,Math.max(0,X(-118)),S);
 g.fillStyle='#1d6f9e';g.fillRect(X(RIVER.x0),0,(RIVER.x1-RIVER.x0)*scale,S);
 g.strokeStyle='#4a4d52';g.lineCap='round';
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
  label('AIRPORT',238,-158);label('PARK',63,44);label('NEW TOWN',360,-96);
  label('STATION',0,-196);label('RAILWAY',-210,-146);label('ARMY BASE',345,150);
  label('VILLAGE 2',-360,58);label('HIGHWAY',250,18);g.shadowBlur=0}}
function toggleMap(){game.mapOpen=!game.mapOpen;
 $('bigmap').style.display=game.mapOpen?'flex':'none';
 if(game.mapOpen)drawMap($('bigmapCanvas'),true)}

/* ---------------- camera + main loop ---------------- */
const clockT=new THREE.Clock();let mapTick=0;
function updateCamera(dt){const target=player.vehicle?player.vehicle.pos:player.pos;
 const dist=player.vehicle?(player.vehicle.type=='car'||player.vehicle.type=='boat'?camDist+2.6:camDist+12):camDist;
 const effPitch=player.vehicle?Math.min(camPitch,.23):camPitch;
 const cx=target.x-Math.sin(camYaw)*Math.cos(effPitch)*dist;
 const cz=target.z-Math.cos(camYaw)*Math.cos(effPitch)*dist;
 const cy=target.y+Math.sin(effPitch)*dist+2.2;
 let px2=cx,pz2=cz,py2=Math.max(cy,groundY(cx,cz)+1.4);
 for(let f=1;f>.18;f-=.12){const tx=target.x+(cx-target.x)*f,tz=target.z+(cz-target.z)*f;
  const inside=solids.some(s2=>Math.abs(tx-s2.x)<s2.hw+.7&&Math.abs(tz-s2.z)<s2.hd+.7&&py2<13);
  if(!inside){px2=tx;pz2=tz;break} if(f<=.3){px2=tx;pz2=tz;py2=Math.max(py2,14)}}
 camera.position.lerp(new THREE.Vector3(px2,py2,pz2),Math.min(1,dt*(player.vehicle?3.6:5.2)));
 const wantFov=62+clamp(player.speed-14,0,40)*.22;if(Math.abs(camera.fov-wantFov)>.05){camera.fov=lerp(camera.fov,wantFov,Math.min(1,dt*3));camera.updateProjectionMatrix()}
 camera.lookAt(target.x,target.y+1.78,target.z)}
let shadowTick=0;
function animate(){requestAnimationFrame(animate);
 if((shadowTick++%3)==0)renderer.shadowMap.needsUpdate=true;
 const rawDt=Math.min(clockT.getDelta(),.3),t=clockT.elapsedTime;
 const steps=Math.max(1,Math.ceil(rawDt/.05)),dt=rawDt/steps;
 if(game.started&&!game.paused){
  if(doorAnim)updateDoorAnim(rawDt);
  else if(train.riding){/* player rides train */}
  else for(let si=0;si<steps;si++){if(player.vehicle)updateVehicle(dt);else updateFoot(dt)}
  updateTrain(rawDt);
  updateNPCs(rawDt);updateTraffic(rawDt);updatePolice(rawDt,t);updateMission();updateBlaster(rawDt);
  game.wantedCool=Math.max(0,game.wantedCool-rawDt);
  if(game.wanted>0){game.calmT=(game.calmT||0)+rawDt;
   const policeNear=vehicles.some(v=>v.police&&Math.hypot(v.pos.x-player.pos.x,v.pos.z-player.pos.z)<58);
   if(!policeNear&&game.calmT>11){game.calmT=0;game.wanted--;refreshStars();
    toast(game.wanted?'Police lost you a bit. Stars: '+game.wanted:'Police lost you! No stars now.',2600)}
   if(policeNear)game.calmT=0}
  for(const cp of checkpoints){
   if(Math.abs(player.pos.x-cp.x)<7&&Math.abs(player.pos.z-cp.z)<7&&player.speed>14)
    addWanted(1,'You rushed through a police checkpoint!')}
  const nv=player.vehicle||train.riding?null:nearestVehicle();
  const prompt=$('prompt');
  if(!player.vehicle&&bankDoorNear()){prompt.textContent='Press E to go inside Porag Bank';prompt.style.display='block'}
  else if(bankExitNear()){prompt.textContent='Press E to leave the bank';prompt.style.display='block'}
  else if(!player.vehicle&&nearTrain()){prompt.textContent='Press E to ride the train';prompt.style.display='block'}
  else if(nv){prompt.textContent='Press E to enter '+nv.name;prompt.style.display='block'}
  else prompt.style.display='none';
  $('speed').textContent=Math.round(player.speed*3.6);
  mapTick+=rawDt;if(mapTick>.5){mapTick=0;
   for(const pl of modelPlacements)pl.g.visible=Math.hypot(pl.x-player.pos.x,pl.z-player.pos.z)<122;
   for(const v of vehicles)if(v!==player.vehicle)
    v.mesh.visible=Math.hypot(v.pos.x-player.pos.x,v.pos.z-player.pos.z)<112;
   drawMap($('minimap'),false);
   if(game.mapOpen)drawMap($('bigmapCanvas'),true)}
 }
 if(!game.started){mapTick+=rawDt;
  if(mapTick>.6){mapTick=0;
   for(const pl of modelPlacements)pl.g.visible=Math.hypot(pl.x-player.pos.x,pl.z-player.pos.z)<122;
   for(const v of vehicles)v.mesh.visible=Math.hypot(v.pos.x-player.pos.x,v.pos.z-player.pos.z)<112;
   for(const n of npcs)n.group.visible=Math.hypot(n.group.position.x-player.pos.x,n.group.position.z-player.pos.z)<56}}
 updateSky(game.started&&!game.paused?rawDt:0);
 if(!game.started){const a=t*.055;camera.position.set(Math.sin(a)*40,23,Math.cos(a)*40);camera.lookAt(0,2.5,-6)}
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
window.__porag={game,player,vehicles,npcs,balloons,game2,train,THREE,renderer,scene,camera,
 state:()=>({started:game.started,money:game.money,wanted:game.wanted,mode:player.mode,
  x:+player.pos.x.toFixed(1),y:+player.pos.y.toFixed(1),z:+player.pos.z.toFixed(1),
  speed:+player.speed.toFixed(1),mission:missionI,stage:stageI,heroReady,
  vehicles:vehicles.length,npcs:npcs.length,time:+game.time.toFixed(2),
  cars:vehicles.filter(v=>v.type=='car'&&!v.traffic).length,
  traffic:vehicles.filter(v=>v.traffic).length,
  balloons:game2.balloonsPopped,spraying:game2.spraying,water:Math.round(game2.water),
  door:doorAnim?+doorAnim.t.toFixed(2):null,world:WORLD,trainX:Math.round(train.x),trainState:train.state,riding:train.riding}),
 teleport:(x,z,y)=>{if(player.vehicle){player.vehicle.pos.set(x,y??player.vehicle.pos.y,z);player.vehicle.speed=0}
  player.pos.set(x,y??groundY(x,z),z)},
 setTime:h=>{game.time=h},setCam:(yaw,pitch,dist)=>{camYaw=yaw;camPitch=pitch;if(dist)camDist=dist},
 face:h=>{player.heading=h;camYaw=h;if(player.vehicle){player.vehicle.heading=h;player.vehicle.mesh.rotation.y=h}}};
