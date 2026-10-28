import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Original geometry, shared materials and pooled scenery. Gameplay remains in game.html.
const game=globalThis.OyaGame, root=document.querySelector('.game');
const scene=new T.Scene();scene.background=new T.Color('#8bd9f5');scene.fog=new T.Fog('#a8e1ef',42,110);
const camera=new T.PerspectiveCamera(56,1,.1,180);
const canvas=document.createElement('canvas');canvas.id='marketScene';canvas.setAttribute('aria-hidden','true');root.prepend(canvas);
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});}catch{canvas.remove();game.sceneFailed?.();}
if(renderer){
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
scene.add(new T.HemisphereLight('#d8f5ff','#bd9376',1.8));
const sun=new T.DirectionalLight('#fff0cb',3.2);sun.position.set(-12,22,8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-13,right:13,top:12,bottom:-38,near:1,far:65});sun.shadow.bias=-.001;sun.shadow.normalBias=.035;scene.add(sun);sun.target.position.set(0,0,-16);scene.add(sun.target);
const mats=new Map(),geom={box:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(1,8,6),cylinder:new T.CylinderGeometry(1,1,1,12),cone:new T.ConeGeometry(1,1,10)};
const grain=document.createElement('canvas');grain.width=grain.height=128;const grainCtx=grain.getContext('2d');grainCtx.fillStyle='#f4f3f0';grainCtx.fillRect(0,0,128,128);let grainSeed=71;for(let i=0;i<3000;i++){grainSeed=(Math.imul(grainSeed,1664525)+1013904223)>>>0;const x=grainSeed%128,y=(grainSeed>>>8)%128;grainCtx.fillStyle=i%2?'#dddcd8':'#ffffff';grainCtx.fillRect(x,y,1,1);}const grainTexture=new T.CanvasTexture(grain);grainTexture.wrapS=grainTexture.wrapT=T.RepeatWrapping;grainTexture.colorSpace=T.SRGBColorSpace;
function material(color,metal=0){const key=color+':'+metal;if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color,roughness:metal?.3:.78,metalness:metal}));return mats.get(key);}
function shape(parent,kind,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){const m=new T.Mesh(geom[kind],material(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
const box=(p,c,x,y,z,a,b,d,rx=0,ry=0,rz=0)=>shape(p,'box',c,x,y,z,a,b,d,rx,ry,rz);
const ball=(p,c,x,y,z,a,b,d)=>shape(p,'ball',c,x,y,z,a,b,d);
function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
const worldMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,map:grainTexture});
function bake(group){group.updateMatrixWorld(true);const geometries=[],remove=[];group.traverse(o=>{if(o.isMesh&&!o.userData.keep){const g=o.geometry.clone(),color=o.material.color,colors=new Float32Array(g.attributes.position.count*3);for(let i=0;i<colors.length;i+=3){colors[i]=color.r;colors[i+1]=color.g;colors[i+2]=color.b;}g.setAttribute('color',new T.BufferAttribute(colors,3));const inv=new T.Matrix4().copy(group.matrixWorld).invert();g.applyMatrix4(inv.multiply(o.matrixWorld));geometries.push(g);remove.push(o);}});for(const o of remove)o.removeFromParent();const geometry=mergeGeometries(geometries);if(geometry){const mesh=new T.Mesh(geometry,worldMaterial);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);}geometries.forEach(g=>g.dispose());}
const signCache=new Map();
function sign(parent,text,bg,x,y,z,w,h,ry=0){const key=text+bg;let mat=signCache.get(key);if(!mat){const c=document.createElement('canvas');c.width=512;c.height=128;const a=c.getContext('2d');a.fillStyle=bg;a.fillRect(0,0,512,128);a.strokeStyle='#ffe6a4';a.lineWidth=9;a.strokeRect(7,7,498,114);a.fillStyle='#fff8da';a.textAlign='center';a.textBaseline='middle';a.font='900 47px Arial';a.fillText(text,256,67,470);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;mat=new T.MeshStandardMaterial({map:tx,roughness:.8});signCache.set(key,mat);}const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);mesh.position.set(x,y,z);mesh.rotation.y=ry;mesh.userData.keep=true;parent.add(mesh);return mesh;}
const road=box(scene,'#566572',0,-.13,-65,8.9,.22,170);road.receiveShadow=true;road.castShadow=false;
road.material=road.material.clone();road.material.map=grainTexture;
const palette=['#ed9a64','#d7b4e8','#72bfb4','#f2d178','#7db4da','#e88a91'];
const names=['MAMA T’S PRODUCE','EKO FABRICS','BISI STORES','FRESH PEPPERS','ADE’S BUKA','LAGOS MARKET'];
const segments=[];
for(let n=0;n<6;n++){
 const seg=group(scene);segments.push(seg);
 for(const x of [-1.175,1.175])for(let z=0;z<16;z+=5)box(seg,'#fff4d7',x,.007,-z,.10,.012,2.2);
 for(const side of [-1,1]){
  box(seg,'#c4ad8d',side*5.3,-.02,-7.9,1.8,.30,16);box(seg,'#f4dfb6',side*4.48,.09,-7.9,.18,.18,16);
  for(let j=0;j<3;j++){
   const k=(n*3+j+(side===1?2:0))%6,z=-j*5.35-2.6,height=5.3+(k%3)*.75;
   const building=group(seg,side*8.2,0,z);building.rotation.y=side===1?-Math.PI/2:Math.PI/2;
   box(building,palette[k],0,height/2,0,5.15,height,3.9);box(building,'#f8e1b0',0,3.1,2.03,5.35,.22,.35);box(building,'#fbe5bc',0,height,0,5.45,.25,4.2);
   for(const x of [-1.65,0,1.65]){
    box(building,'#2e5867',x,4.2,2.02,1.0,1.65,.14);box(building,'#fff0ca',x-.58,4.2,2.1,.1,1.85,.13);box(building,'#fff0ca',x+.58,4.2,2.1,.1,1.85,.13);box(building,'#fff0ca',x,4.2,2.13,.06,1.7,.08);
    box(building,'#28464b',x,1.3,2.02,1.35,2.4,.10);
   }
   sign(building,names[k],['#376958','#634889','#b85d35'][k%3],0,2.86,2.23,4.65,.62);
   for(let a=0;a<10;a++){
    const color=a%2?'#fff1d1':['#d9564f','#469a89','#7461aa'][k%3];box(building,color,-2.4+a*.53,2.40,2.65,.53,.08,1.4,-.18);box(building,color,-2.4+a*.53,2.22,3.29,.53,.25,.06);
   }
   box(building,'#8b5839',0,.50,2.8,4.65,.95,.95);box(building,'#b8844c',0,1.0,2.8,4.85,.10,1.1);
   for(let c=0;c<4;c++){box(building,'#765438',-1.8+c*1.18,1.1,2.8,1.06,.22,.95);for(let a=0;a<9;a++)ball(building,['#e84130','#f6ac27','#93bb41','#eeb65c'][(c+k)%4],-2.12+c*1.18+(a%3)*.29,1.23+((a%2)*.05),2.52+Math.floor(a/3)*.26,.16,.14,.15);}
   if(k%2===0){for(const x of [-1.85,1.85]){box(building,'#517271',x,3.65,2.4,.06,.8,.07);box(building,'#517271',x,3.65,2.65,.06,.8,.07);}box(building,'#517271',0,3.97,2.65,4.2,.07,.07);}
  }
  // Umbrellas, sacks, poles and a trader remain entirely outside the lanes.
  const ux=side*5.65,uz=-2-(n%3)*4;shape(seg,'cylinder','#675245',ux,1.2,uz,.035,2.4,.035);shape(seg,'cone',['#e95841','#e7b72f','#42a18f'][n%3],ux,2.6,uz,1.15,.55,1.15);
  ball(seg,'#b19a6c',side*5.8,.38,-12,.30,.42,.35);ball(seg,'#cfb78b',side*5.2,.33,-12.5,.27,.36,.3);
  box(seg,'#786755',side*5.1,3.25,-14,.12,6.5,.12);box(seg,'#4e6970',side*4.8,5.6,-14,.8,.06,.06);ball(seg,'#ffedb2',side*4.4,5.5,-14,.17,.10,.18);
  const trader=group(seg,side*5.15,0,-8.4);trader.rotation.y=side===1?-.7:.7;
  ball(trader,'#80472d',0,1.48,0,.14,.18,.14);box(trader,['#e7626f','#40aaa0','#aa74b5'][n%3],0,.99,0,.40,.65,.26);shape(trader,'cone','#c28554',0,.43,0,.34,.6,.28);ball(trader,'#75442d',-.25,.85,0,.065,.27,.07);ball(trader,'#75442d',.25,.85,0,.065,.27,.07);
 }
 // Sagging cross-street bunting: geometry only, not an image backdrop.
 for(let i=0;i<7;i++){box(seg,'#786d5d',-4+i*1.33,5.6-Math.sin(i/6*Math.PI)*.6,-13,1.35,.018,.018,0,0,-Math.cos(i/6*Math.PI)*.10);box(seg,['#f0c54d','#e47e71','#78b9a3'][i%3],-4+i*1.33,5.35-Math.sin(i/6*Math.PI)*.6,-13,.38,.42,.025);}
 bake(seg);
}
// Palm crowns at the ends of alternating market blocks.
for(let i=0;i<6;i++){const p=group(scene,(i%2?1:-1)*9,0,-18-i*22);shape(p,'cylinder','#a18458',0,3.3,0,.20,6.6,.20);for(let a=0;a<7;a++){const leaf=ball(p,'#42896a',Math.cos(a)*1.1,6.7,Math.sin(a)*1.1,1.7,.16,.42);leaf.rotation.y=-a;leaf.rotation.z=.2;}}
function vehicle(type){const g=new T.Group(),keke=type==='keke',taxi=type==='taxi';const width=keke?1.65:2.0,length=keke?2.4:taxi?3.7:4.1,height=keke?1.8:taxi?1.25:2.2;
 box(g,'#f2b92d',0,height/2+.20,0,width,height,length);box(g,'#253d4b',0,height*.77+.25,length/2+.012,width*.86,height*.30,.04);box(g,'#6cabc0',0,height*.78+.25,length/2+.04,width*.79,height*.25,.012);
 for(const side of [-1,1]){box(g,'#333a36',side*(width/2+.01),.75,0,.025,.12,length*.93);for(let w=0;w<(keke?1:3);w++){box(g,'#213a47',side*(width/2+.02),height*.79+.2,-length*.28+w*length*.27,.03,height*.28,length*.22);}for(const z of [-length*.30,length*.30]){const tire=shape(g,'cylinder','#26323a',side*(width/2+.03),.38,z,.34,.18,.34,0,0,Math.PI/2);shape(g,'cylinder','#c1c6bd',side*(width/2+.14),.38,z,.16,.025,.16,0,0,Math.PI/2);}ball(g,'#fff4c9',side*width*.35,.70,length/2+.04,.18,.12,.04);}
 box(g,'#d8d7c6',0,.31,length/2+.08,width*.94,.13,.16);box(g,'#27444e',0,.65,length/2+.03,.7,.20,.04);box(g,'#fbf5da',0,.36,length/2+.18,.38,.12,.02);
 if(!taxi)sign(g,keke?'KEKE':'DANFO','#354e43',0,height+.04,length/2+.03,width*.74,.22);else box(g,'#ffde60',0,height+.35,0,.45,.22,.3);
 bake(g);return g;
}
function obstacle(type){const g=new T.Group();if(['bus','keke','taxi'].includes(type))return vehicle(type);if(type==='gate'){
 for(const x of [-.84,.84]){box(g,'#647374',x,.43,0,.12,.86,.20);box(g,'#59686a',x,.04,0,.34,.08,.48);}for(let i=0;i<8;i++)box(g,i%2?'#f7f0db':'#d84a44',-.735+i*.21,.77,0,.21,.18,.18);}
 else {for(let stack=0;stack<(type==='stack'?2:1);stack++){box(g,'#9d663a',0,.33+stack*.63,0,1.3,.65,.95);for(let x of [-.52,0,.52])box(g,'#c69355',x,.33+stack*.63,.49,.09,.65,.035);box(g,'#d8aa6c',0,.33+stack*.63,.52,1.32,.10,.04,0,0,.42);}}
 bake(g);return g;
}
const pools={};for(const [type,count] of [['bus',12],['keke',12],['taxi',12],['crate',18],['gate',18]]){const source=obstacle(type);pools[type]=Array.from({length:count},()=>{const g=source.clone(true);g.visible=false;scene.add(g);return g;});}
const coinGeometry=new T.CylinderGeometry(.24,.24,.065,16),coinMat=new T.MeshStandardMaterial({color:'#ffcf36',metalness:.7,roughness:.26});coinGeometry.rotateX(Math.PI/2);
const coinMesh=new T.InstancedMesh(coinGeometry,coinMat,360);coinMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);coinMesh.frustumCulled=false;scene.add(coinMesh);
// Distinct physical pickups, pooled once. Symbols remain readable at distance.
const pickupPools={};
for(const [key,color,label] of [['magnet','#f37068','U'],['double','#4c9ee8','×2'],['sneakers','#9e74dd','↑↑'],['jetpack','#39bfa3','JET'],['focus','#397fa7','◷'],['rain','#e3aa37','×2'],['board','#39aaa4','B'],['star','#ffe05a','★'],['bag','#b78b51','']]){
 const source=new T.Group();
 if(key==='bag'){ball(source,color,0,0,0,.27,.32,.22);shape(source,'cylinder','#73563c',0,.29,0,.12,.08,.10);}
 else if(key==='star'){const star=new T.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.19:.40;if(i)star.lineTo(Math.cos(a)*r,Math.sin(a)*r);else star.moveTo(Math.cos(a)*r,Math.sin(a)*r);}star.closePath();source.add(new T.Mesh(new T.ExtrudeGeometry(star,{depth:.09,bevelEnabled:false}),material(color,.5)));}
 else {shape(source,'cylinder',color,0,0,0,.36,.15,.36,Math.PI/2);sign(source,label,color,0,0,.09,.53,.35);if(key==='jetpack'){for(const x of [-.24,.24])shape(source,'cylinder','#d6e8e6',x,0,-.03,.08,.55,.08);}}
 pickupPools[key]=Array.from({length:10},()=>{const o=source.clone(true);scene.add(o);o.visible=false;return o;});
}
const particleMesh=new T.InstancedMesh(new T.SphereGeometry(1,5,3),material('#ffe7a1'),60);particleMesh.frustumCulled=false;particleMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(particleMesh);
let lastCoins=0,coinFlash=-100;
const dummy=new T.Object3D();
function runner(police=false){const rig=group(scene),body=group(rig,0,.89,0);const skin=police?'#75492e':'#7d462c',shirt=police?'#203849':'#2458dc';
 const torso=ball(body,shirt,0,.35,0,.29,.38,.17);const hips=ball(body,police?'#233640':'#164f49',0,-.03,0,.245,.17,.17);
 const neck=shape(body,'cylinder',skin,0,.70,0,.083,.17,.083);const head=group(body,0,.91,0);ball(head,skin,0,0,0,.145,.20,.147);ball(head,'#231d1c',0,.10,.013,.149,.122,.148);ball(head,skin,-.148,-.01,0,.037,.055,.033);ball(head,skin,.148,-.01,0,.037,.055,.033);ball(head,skin,0,-.025,-.145,.035,.045,.045);
 // Eyes face down the street; visible in the home idle turn.
 for(const x of [-.06,.06]){ball(head,'#eee4d2',x,.025,-.137,.035,.024,.015);ball(head,'#252326',x,.025,-.150,.014,.017,.009);}
 if(police){box(head,'#263d4e',0,.16,-.01,.32,.10,.31);box(head,'#1d2d36',0,.13,-.18,.32,.035,.12);sign(body,'POLICE','#203849',0,.45,.174,.43,.14);}
 const legs=[],arms=[];
 for(const side of [-1,1]){
  const leg=group(body,side*.13,-.10,0);ball(leg,police?'#263d49':'#15534d',0,-.19,0,.12,.25,.12);const knee=group(leg,0,-.39,0);ball(knee,police?'#263d49':'#15534d',0,-.17,0,.095,.22,.10);const foot=ball(knee,police?'#24313b':'#f3f6eb',0,-.37,-.055,.105,.085,.19);box(knee,police?'#16232b':'#cdd6d2',0,-.425,-.055,.20,.025,.32);legs.push({hip:leg,knee,foot});
  const arm=group(body,side*.30,.56,0);ball(arm,shirt,0,-.09,0,.11,.16,.12);ball(arm,skin,0,-.24,0,.073,.14,.075);const elbow=group(arm,0,-.32,0);ball(elbow,skin,0,-.14,0,.064,.17,.066);ball(elbow,skin,0,-.30,0,.069,.083,.055);arms.push({shoulder:arm,elbow});
 }
 const pack=group(body,0,.28,.23);for(const x of [-.16,.16]){shape(pack,'cylinder','#c8dce1',x,0,0,.09,.45,.09);shape(pack,'cone','#ffa33c',x,-.37,0,.065,.28,.065,Math.PI);};pack.visible=false;
 const board=box(rig,'#36b8ae',0,.04,0,.55,.07,1.1);board.visible=false;
 if(police){body.scale.set(1.28,1.02,1.14);}
 return {rig,body,torso,hips,head,legs,arms,pack,board};
}
const hero=runner(),officer=runner(true);
const braids=group(hero.head),gele=group(hero.head),fila=group(hero.head);
for(let i=0;i<7;i++){const b=ball(braids,'#252024',-.12+i*.04,-.10,.16,.033,.28,.04);b.rotation.z=(i-3)*.03;}
ball(gele,'#e48275',0,.12,0,.18,.12,.17);ball(gele,'#f4ac82',.15,.15,.02,.09,.12,.07);shape(fila,'cylinder','#283f77',0,.17,0,.16,.11,.15);box(fila,'#e9bf56',0,.19,.15,.25,.025,.015);
for(let i=0;i<6;i++){const cloud=group(scene,-30+i*13,17+(i%2)*5,-70-(i%3)*18);for(let j=0;j<4;j++){const puff=ball(cloud,'#f6fbff',j*1.8,Math.sin(j)*.6,0,2.4,1.0,1.1);puff.castShadow=puff.receiveShadow=false;}}
const dog=group(scene);ball(dog,'#805638',0,.42,0,.18,.23,.44);ball(dog,'#202b2b',0,.55,.12,.17,.15,.26);ball(dog,'#9b7047',0,.65,-.35,.15,.18,.20);for(const x of [-.11,.11]){shape(dog,'cone','#493b2d',x,.85,-.32,.07,.24,.07);for(const z of [-.25,.24])ball(dog,'#9a7148',x,.19,z,.065,.23,.07);}const tail=ball(dog,'#6b4d32',0,.48,.5,.06,.06,.35);tail.rotation.x=-.5;
function animate(r,s,t,police=false){const phase=t*Math.PI*2*(police?1.03:1),running=s.state==='RUNNING',sliding=!police&&s.slide>0,jumping=!police&&s.jump>.05;
 r.rig.position.set(police?s.x+.9:s.x,police?0:s.jump+s.flight,police?2.8+(1-s.police)*9:0);r.rig.rotation.set(0,0,police?0:-s.lean*.055);r.body.position.y=.90+(running?Math.sin(phase*2)*.035:Math.sin(s.home*2)*.012);r.body.rotation.set(-.10,0,0);r.pack.visible=!police&&s.flight>.08;r.board.visible=!police&&s.board;
 r.legs.forEach((leg,i)=>{const wave=Math.sin(phase+i*Math.PI);leg.hip.rotation.set(running?wave*.66:0,0,0);leg.knee.rotation.x=running?Math.max(0,-wave)*1.15:.05;});
 r.arms.forEach((arm,i)=>{arm.shoulder.rotation.set(running?-Math.sin(phase+i*Math.PI)*.58:0,0,(i?1:-1)*.08);arm.elbow.rotation.x=-.75;});
 if(sliding){const p=s.slide;const entry=T.MathUtils.smoothstep(p,0,.16),exit=1-T.MathUtils.smoothstep(p,.79,1),mix=entry*exit;r.body.position.y=T.MathUtils.lerp(.9,.29,mix);r.body.rotation.x=T.MathUtils.lerp(-.10,-1.45,mix);r.legs.forEach((l,i)=>{l.hip.rotation.x=T.MathUtils.lerp(l.hip.rotation.x,-.12,mix);l.knee.rotation.x=T.MathUtils.lerp(l.knee.rotation.x,.60,mix);});r.arms.forEach((a,i)=>{a.shoulder.rotation.x=T.MathUtils.lerp(a.shoulder.rotation.x,.35,mix);a.shoulder.rotation.z=(i?1:-1)*(.08+mix*.22);a.elbow.rotation.x=T.MathUtils.lerp(-.75,-.3,mix);});}
 else if(jumping){r.body.rotation.x=-.22;r.legs[0].hip.rotation.x=-.85;r.legs[0].knee.rotation.x=1.25;r.legs[1].hip.rotation.x=.15;r.legs[1].knee.rotation.x=.65;r.arms[0].shoulder.rotation.x=-1.1;r.arms[1].shoulder.rotation.x=.6;}
 if(!police&&s.stumble>0){r.body.rotation.x+=Math.sin(s.stumble*Math.PI)*.55;r.arms[0].shoulder.rotation.z=-.65;r.arms[1].shoulder.rotation.z=.65;}
 if(!police&&s.ending){const f=Math.min(1,s.fall*2.5);r.body.position.y=T.MathUtils.lerp(.9,.25,f);r.rig.rotation.x=-f*1.30;r.rig.position.z=f*.35;}
 else r.rig.rotation.x=0;
 if(!police&&s.land>0)r.body.position.y-=Math.sin(s.land*Math.PI)*.09;
}
let width=0,height=0,quality='',lastCharacter='',slow=0,scale=1;
const look=new T.Vector3(),startTime=performance.now();
const sceneStyle=document.createElement('style');sceneStyle.textContent='#marketScene{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}body.market-3d #worldGPU,body.market-3d .sky-backdrop{display:none!important}body.market-3d #world{background:transparent!important}';document.head.append(sceneStyle);document.body.classList.add('market-3d');
globalThis.MarketScene={
 draw(s){const began=performance.now();const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  if(w!==width||h!==height||s.quality!==quality){width=w;height=h;quality=s.quality;renderer.setPixelRatio(Math.min(devicePixelRatio||1,s.quality==='high'?1.5:1)*scale);renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?58:53;camera.updateProjectionMatrix();renderer.shadowMap.enabled=s.quality!=='mobile';}
  const portrait=w<h;camera.position.set(0,portrait?4.6:3.7,portrait?9.7:7.1);look.set(0,portrait?1.3:1.05,-13);camera.lookAt(look);
  const travel=s.state==='READY'?s.home*.9:s.distance,span=segments.length*16;for(let n=0;n<segments.length;n++){let z=((travel-n*16)%span+span)%span;if(z>22)z-=span;segments[n].position.z=z;}
  for(const pool of Object.values(pools))for(const o of pool)o.visible=false;const used={bus:0,keke:0,taxi:0,crate:0,gate:0};let coins=0;const pickupUsed={};for(const pool of Object.values(pickupPools))for(const o of pool)o.visible=false;
  for(const o of s.items){const z=-(o.worldZ-s.distance-s.playerDepth);if(z>5||z<-145)continue;const x=(o.l-1)*s.laneWidth;if(o.type==='coin'){const a=o.attract||0;dummy.position.set(T.MathUtils.lerp(x,s.x,a),T.MathUtils.lerp(o.y,s.jump+s.flight+.7,a),z*(1-a));dummy.rotation.set(0,s.clock*2.8+o.seed,0);dummy.scale.setScalar(1);dummy.updateMatrix();coinMesh.setMatrixAt(coins++,dummy.matrix);}else if(o.type==='power'||o.type==='star'||o.type==='bag'){const key=o.type==='power'?o.power:o.type,pool=pickupPools[key],index=pickupUsed[key]||0;if(pool&&index<pool.length){const mesh=pool[index];pickupUsed[key]=index+1;mesh.visible=true;mesh.position.set(x,o.y,z);mesh.rotation.y=Math.sin(s.clock*1.4)*.35;}}else{const p=pools[o.type];if(p&&used[o.type]<p.length){const mesh=p[used[o.type]++];mesh.visible=true;mesh.position.set(x,0,z-({bus:2.05,taxi:1.85,keke:1.2,crate:.48,gate:0}[o.type]));}}}
  coinMesh.count=coins;coinMesh.instanceMatrix.needsUpdate=true;
  animate(hero,s,s.gait);officer.rig.visible=s.state!=='READY'&&s.police>.02;dog.visible=officer.rig.visible;animate(officer,s,s.gait,true);dog.position.set(s.x+1.65,Math.sin(s.gait*2)*.035,3.1+(1-s.police)*9);
  const ck=s.character+':'+s.outfit;if(ck!==lastCharacter){lastCharacter=ck;const colors={kunle:'#2458dc',teni:'#f2c234',bisi:'#3bab9d',seyi:'#dda236'};hero.torso.material=material(s.outfit==='adire'?'#6545ba':s.outfit==='sunset'?'#269f73':colors[s.character]||colors.kunle);hero.arms.forEach(a=>a.shoulder.children[0].material=hero.torso.material);const female=['teni','bisi'].includes(s.character);hero.body.scale.x=female?.92:1;hero.hips.scale.x=female?.27:.245;const trousers=material(female?'#9975b6':'#15534d');hero.hips.material=trousers;hero.legs.forEach(l=>{l.hip.children[0].material=trousers;l.knee.children[0].material=trousers;});braids.visible=female;gele.visible=s.character==='bisi';fila.visible=s.character==='seyi';}
  if(s.coins>lastCoins)coinFlash=s.clock;lastCoins=s.coins;let particles=0;
  if(!s.reduced&&s.state==='RUNNING'){
   for(let i=0;i<18;i++){const t=(s.distance*.07+i/18)%1;dummy.position.set(s.x+Math.sin(i*6.7)*(.12+t*.45),.04+t*.18,t*2.2);dummy.scale.setScalar((1-t)*.055);dummy.rotation.set(0,0,0);dummy.updateMatrix();particleMesh.setMatrixAt(particles++,dummy.matrix);}
   const flash=s.clock-coinFlash;if(flash>=0&&flash<.45)for(let i=0;i<12;i++){const a=i*Math.PI/6;dummy.position.set(s.x+Math.cos(a)*flash*1.8,s.jump+s.flight+.8+Math.sin(a)*flash*1.8,0);dummy.scale.setScalar((1-flash/.45)*.05);dummy.updateMatrix();particleMesh.setMatrixAt(particles++,dummy.matrix);}
  }particleMesh.count=particles;particleMesh.instanceMatrix.needsUpdate=true;
  renderer.render(scene,camera);const cost=performance.now()-began;if(s.quality==='auto'&&cost>22){if(++slow>90&&scale>.75){scale=.75;width=0;renderer.shadowMap.enabled=false;}}else slow=Math.max(0,slow-1);
 },info:()=>({drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures}),
};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();game.pause();game.sceneFailed?.();});canvas.addEventListener('webglcontextrestored',()=>location.reload());
game.sceneReady?.();
}
