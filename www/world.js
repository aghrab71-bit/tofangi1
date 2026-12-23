// مپ سه‌بعدی به‌جای دوربین
const SC=20,CELL=3,AREA=[4.7,7.1,-13,.5];
let WS,WC,TRI=[],GRID=new Map,me3={x:0,y:0,z:0,yaw:0,pitch:0,anim:'idle'},others={},joy=null,look=null,worldP,lastSend=0,spawned=false,deadT=0;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const buf=u=>new Promise((r,j)=>{const x=new XMLHttpRequest;x.open('GET',u);x.responseType='arraybuffer';x.onload=()=>x.response&&x.response.byteLength?r(x.response):j(Error(u));x.onerror=()=>j(Error(u));x.send()});
const CH={};
function loadWorld(){return worldP||(worldP=(async()=>{
  if(!has3()&&!await loadScript(LIBS.THREE))throw Error('THREE');
  R_=new THREE.Ray;[A_,B_,C_,H_]=[0,1,2,3].map(()=>new THREE.Vector3);
  const CDN='https://cdn.jsdelivr.net/npm/';
  for(const[u,f]of[['fflate','fflate@0.6.9/umd/index.js'],['GLTFLoader','three@0.128.0/examples/js/loaders/GLTFLoader.js'],['FBXLoader','three@0.128.0/examples/js/loaders/FBXLoader.js']])if(!await loadScript(['lib/'+u+'.js',CDN+f]))throw Error(u);
  for(const k of['idle','run','back','fire','die'])CH[k]=await buf('char/'+k+'.fbx');
  const g=await new Promise(async(r,j)=>{try{new THREE.GLTFLoader().parse(await buf('map.glb'),'',r,j)}catch(e){j(e)}});
  WS=new THREE.Scene;WS.background=new THREE.Color(0x9cc4e8);WS.add(new THREE.HemisphereLight(0xffffff,0x998877,1.25));
  WC=new THREE.PerspectiveCamera(70,W/H,.1,900);
  const by=new Map;g.scene.scale.setScalar(SC);g.scene.updateMatrixWorld(true);
  g.scene.traverse(o=>{if(!o.isMesh)return;const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();q.applyMatrix4(o.matrixWorld);if(!q.attributes.normal)q.computeVertexNormals();
    let b=by.get(o.material);if(!b)by.set(o.material,b={p:[],n:[],u:[]});const P=q.attributes.position,N=q.attributes.normal,U=q.attributes.uv,solid=!/backdrop/.test(o.name)&&!o.material.transparent;
    for(let i=0;i<P.count;i++){b.p.push(P.getX(i),P.getY(i),P.getZ(i));b.n.push(N.getX(i),N.getY(i),N.getZ(i));b.u.push(U?U.getX(i):0,U?U.getY(i):0)}
    if(solid)for(let i=0;i<P.count;i+=3){const t=[];for(let v=0;v<3;v++)t.push(P.getX(i+v),P.getY(i+v),P.getZ(i+v));addTri(t)}});
  by.forEach((b,m)=>{const q=new THREE.BufferGeometry;[['position','p',3],['normal','n',3],['uv','u',2]].forEach(a=>q.setAttribute(a[0],new THREE.Float32BufferAttribute(b[a[1]],a[2])));if(m.map)m.map.encoding=THREE.LinearEncoding;WS.add(new THREE.Mesh(q,new THREE.MeshLambertMaterial({map:m.map,color:m.map?0xffffff:m.color,side:THREE.DoubleSide,alphaTest:.4})))});
})().catch(e=>{worldP=null;throw e}))}
function addTri(t){const n=TRI.push(t)-1,x=[t[0],t[3],t[6]],z=[t[2],t[5],t[8]];
  for(let i=Math.floor(Math.min(...x)/CELL);i<=Math.floor(Math.max(...x)/CELL);i++)for(let j=Math.floor(Math.min(...z)/CELL);j<=Math.floor(Math.max(...z)/CELL);j++){const k=i+','+j;let a=GRID.get(k);if(!a)GRID.set(k,a=[]);a.push(n)}}
let R_,A_,B_,C_,H_;
function cast(o,d,max){R_.set(o,d);let best=max;const seen=new Set,hl=Math.hypot(d.x,d.z),steps=Math.ceil(max*hl/(CELL/2))+1;
  for(let s=0;s<=steps;s++){const t=hl?Math.min(max,s*CELL/2/hl):0;if(t-CELL>best)break;const cx=Math.floor((o.x+d.x*t)/CELL),cz=Math.floor((o.z+d.z*t)/CELL);
    for(const k of[cx+','+cz,(cx+1)+','+cz,(cx-1)+','+cz,cx+','+(cz+1),cx+','+(cz-1)])for(const n of GRID.get(k)||[]){if(seen.has(n))continue;seen.add(n);const q=TRI[n];
      if(R_.intersectTriangle(A_.fromArray(q,0),B_.fromArray(q,3),C_.fromArray(q,6),false,H_))best=Math.min(best,H_.distanceTo(o))}}
  return best}
const DOWN=()=>V(0,-1,0);
const floor=(x,y,z,max)=>{const d=cast(V(x,y,z),DOWN(),max);return d<max?y-d:null};
function spawnPoint(){for(let i=0;i<300;i++){const x=(AREA[0]+Math.random()*(AREA[1]-AREA[0]))*SC,z=(AREA[2]+Math.random()*(AREA[3]-AREA[2]))*SC,y=floor(x,60,z,80);
  if(y!=null&&y<2.5&&[[1,0],[-1,0],[0,1],[0,-1]].every(a=>cast(V(x,y+1,z),V(a[0],0,a[1]),1.2)>=1.2))return{x,y,z}}
  return{x:5.8*SC,y:1,z:-6*SC}}
function makeChar(){const L=new THREE.FBXLoader,root=new THREE.Group,m=L.parse(CH.idle,'char/');m.scale.setScalar(.01);root.add(m);
  const mix=new THREE.AnimationMixer(m),act={};
  for(const k in CH){const c=(k==='idle'?m:L.parse(CH[k],'char/')).animations[0];for(const t of c.tracks)if(/Hips\.position/.test(t.name))for(let i=0;i<t.values.length;i+=3){t.values[i]=t.values[0];t.values[i+2]=t.values[2]}
    act[k]=mix.clipAction(c);if(k==='die'){act[k].setLoop(THREE.LoopOnce);act[k].clampWhenFinished=true}}
  m.traverse(o=>o.frustumCulled=false);act.idle.play();WS.add(root);return{root,mix,act,st:'idle'}}
function drop(id){const o=others[id];if(o){o.c&&WS.remove(o.c.root);delete others[id]}}
function remote(id,d){const o=others[id]||(others[id]={x:d.x,y:d.y,z:d.z,hp:100});o.to=d}
const oh=onHost;onHost=(c,d)=>{if(d.t==='pos'&&c.pid){remote(c.pid,d.p);conns.forEach(x=>x!==c&&x.open&&x.send({t:'pos',id:c.pid,p:d.p}))}else{oh(c,d);if(d.t==='join'&&players[c.pid]){players[c.pid].ready=1;sync()}}};
const og=onGuest;onGuest=d=>{if(d.t==='pos'){if(d.id!==myId)remote(d.id,d.p)}else og(d)};
const rl_=renderLobby;renderLobby=()=>{if(isHost)Object.values(players).forEach(p=>p.ready=1);rl_();const l=$('lobby');l.querySelector('[data-a=enroll]')?.remove();const t=l.querySelector('.lab.ctr');if(t)t.textContent=(isHost?'با حداقل ۲ بازیکن شروع کن':'منتظر شروع بازی توسط میزبان…')+' · '+ps_()+' از '+net.max};
startGame=async kind=>{S.kind=kind;S.t0=performance.now();prevHp=100;resetItems();show('game');for(const k in ITEMS)$('it_'+k).style.display='none';msg('در حال بارگذاری مپ…');
  try{await loadWorld();init3();for(const id in others)drop(id);Object.assign(me3,spawnPoint(),{yaw:Math.random()*6.28,pitch:0});spawned=true;deadT=0;$('tps').style.display='block';
    if(kind==='practice'){myId='me';players={me:{name:save.name,team:'A',hp:100,k:0,alive:1}};prevHp=100;for(let i=0;i<8;i++){const p=spawnNear(me3,10,55);remote('bot'+i,{...p,yaw:Math.random()*6.28,anim:'idle'});Object.assign(others['bot'+i],{home:p,goal:p,see:false,next:0,shot:0})}}
    equip(save.cur);msg('')}catch(e){msg('خطا در بارگذاری مپ: '+(e.message||e))}};
// اگر دست‌ها خراب شوند یا اسلحه بیرون از دید بیفتد، خود اسلحه بدون دست نمایش داده می‌شود
const rb=rebuildGun;rebuildGun=()=>{if(!has3())return;init3();if(gunPivot)S3.remove(gunPivot);gunPivot=null;let ok=false;
  try{rb();if(rigG){rigG.mixer.update(0);gunPivot.position.set(.1,-.15,-.5);gunPivot.updateMatrixWorld(true);const p=new THREE.Box3().setFromObject(gunMesh).getCenter(V(0,0,0));ok=p.z<-.1&&p.z>-1.5&&Math.abs(p.x)<.45&&Math.abs(p.y)<.35}else ok=true}catch(e){console.error(e)}
  if(!ok){if(gunPivot)S3.remove(gunPivot);rigG=handsG=null;gunMesh=buildGun(save.cur);gunPivot=new THREE.Group;gunPivot.add(gunMesh);flashM=new THREE.Mesh(new THREE.SphereGeometry(.03,8,6),new THREE.MeshBasicMaterial({color:0xffc850,transparent:true,opacity:0}));flashM.position.set(0,gunMesh.userData.by,gunMesh.userData.mz);gunMesh.add(flashM);S3.add(gunPivot)}};
const aimDir=(dx=0,dy=0)=>V(dx,dy,-1).normalize().applyEuler(new THREE.Euler(me3.pitch,me3.yaw,0,'YXZ'));
const eye=()=>V(me3.x,me3.y+1.6,me3.z);
const HITP=[['head',1.65,.17],['torso',1.3,.28],['torso',1,.26],['leg',.65,.23],['leg',.3,.22]];
function camPos(){const e=eye();if(!tps)return e;const off=V(.7,.25,3).applyEuler(new THREE.Euler(me3.pitch,me3.yaw,0,'YXZ')),l=off.length(),dir=off.normalize();return e.addScaledVector(dir,Math.max(.3,Math.min(l,cast(e,dir,l+.3)-.3)))}
function trace(d){const o=camPos();let best=cast(o,d,150),hit=null;const r=new THREE.Ray(o,d);
  for(const id in others){const p=others[id];if(players[id]?!players[id].alive||(net.mode==='team'&&players[id].team===me().team):p.hp<=0)continue;
    for(const[z,h,rad]of HITP){const c=V(p.x,p.y+h,p.z),q=r.intersectSphere(new THREE.Sphere(c,rad),V(0,0,0));if(q&&q.distanceTo(o)<best){best=q.distanceTo(o);hit={id,z}}}}
  return hit}
shoot=()=>{const now=performance.now(),g=cur(),e=E_();if(!spawned||!canFire()||now-lastShot<e.rate)return;if(ammo<=0){SFX.click();startReload();return}
  lastShot=now;ammo--;flash=1;recoil=1;SFX.shot(g);if(rigG&&!reload)rigPlay('fire');
  const res={},k=2*Math.tan(WC.fov*Math.PI/360)/H;
  for(let i=0;i<(g.pellets||1);i++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*spread*k,h=trace(aimDir(Math.cos(a)*r,Math.sin(a)*r));if(h){const x=res[h.id]||(res[h.id]={d:0,z:h.z});x.d+=Math.round(e.dmg*ZONES[h.z].k)}}
  spread=Math.min(e.max,spread+e.add);
  for(const id in res){const x=res[id];hitMark=1;SFX.hit(x.z==='head');save.coins+=HIT_REWARD;pops.push({x:W/2,y:H/2-30,t:1,txt:'-'+x.d+' '+ZONES[x.z].n,head:x.z==='head'});
    if(S.kind==='practice'){const p=others[id];p.hp-=x.d;if(p.hp<=0){showBanner('هدف از بین رفت');p.to.anim='die';setTimeout(()=>{p.hp=100;p.to.anim='idle'},3000)}}
    else if(isHost)hostHit(myId,id,x.d);else hostConn.send({t:'hit',by:myId,target:id,dmg:x.d})}
  persist();if(ammo<=0)startReload()};
cv.addEventListener('pointerdown',e=>{if(S.screen!=='game')return;au();const p={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};if(e.clientX<W*.45)joy=p;else look=p;try{cv.setPointerCapture(e.pointerId)}catch(x){}});
cv.addEventListener('pointermove',e=>{if(joy&&e.pointerId===joy.id){joy.dx=Math.max(-1,Math.min(1,(e.clientX-joy.x)/55));joy.dy=Math.max(-1,Math.min(1,(e.clientY-joy.y)/55))}
  else if(look&&e.pointerId===look.id){const s=.006/zoom;me3.yaw-=(e.clientX-look.x)*s;me3.pitch=Math.max(-1.3,Math.min(1.3,me3.pitch-(e.clientY-look.y)*s));look.x=e.clientX;look.y=e.clientY}});
['pointerup','pointercancel'].forEach(t=>cv.addEventListener(t,e=>{if(joy&&e.pointerId===joy.id)joy=null;if(look&&e.pointerId===look.id)look=null}));
function move(dt,now){const alive=S.kind!=='match'||me().alive;
  if(!alive){deadT=1;joy=null}else if(deadT){deadT=0;Object.assign(me3,spawnPoint())}
  let an=alive?'idle':'die';
  if(alive&&joy&&Math.hypot(joy.dx,joy.dy)>.15){const s=Math.sin(me3.yaw),c=Math.cos(me3.yaw),v=4.5*dt,mx=(joy.dx*c+joy.dy*s)*v,mz=(joy.dy*c-joy.dx*s)*v;an=joy.dy>.3?'back':'run';
    for(const[x,z]of[[mx,0],[0,mz]]){const l=Math.abs(x+z);if(!l)continue;const d=V(Math.sign(x),0,Math.sign(z));
      if([1,1.5].every(h=>cast(V(me3.x,me3.y+h,me3.z),d,l+.35)>=l+.35)){const y=floor(me3.x+x,me3.y+1.1,me3.z+z,8);if(y!=null){me3.x+=x;me3.z+=z;me3.y=y>me3.y?y:Math.max(y,me3.y-9*dt)}}}}
  else{const y=floor(me3.x,me3.y+.7,me3.z,8);if(y!=null)me3.y=Math.max(y,me3.y-9*dt)}
  if(alive&&now-lastShot<250)an='fire';me3.anim=an;
  if(S.kind==='match'&&now-lastSend>70){lastSend=now;const p={x:me3.x,y:me3.y,z:me3.z,yaw:me3.yaw,anim:an};if(isHost)conns.forEach(c=>c.open&&c.send({t:'pos',id:myId,p}));else hostConn&&hostConn.open&&hostConn.send({t:'pos',p})}}
function actors(dt){for(const id in others){const o=others[id],t=o.to;if(S.kind==='match'&&!players[id]){drop(id);continue}
  if(!o.c)o.c=makeChar();const k=Math.min(1,dt*12);o.x+=(t.x-o.x)*k;o.y+=(t.y-o.y)*k;o.z+=(t.z-o.z)*k;o.c.root.position.set(o.x,o.y,o.z);o.c.root.rotation.y=t.yaw+Math.PI;
  const n=players[id]&&!players[id].alive?'die':t.anim;if(n!==o.c.st&&o.c.act[n]){o.c.act[o.c.st].fadeOut(.15);o.c.act[n].reset().fadeIn(.15).play();o.c.st=n}o.c.mix.update(dt);hold(o.c)}}
const dg=drawGun3;drawGun3=now=>{if(!R3)return;R3.autoClear=false;R3.clear();WC.aspect=W/H;WC.fov=70/zoom;WC.updateProjectionMatrix();WC.position.copy(camPos());if(S.kind==='match'&&!me().alive)WC.position.y-=1.2;WC.rotation.set(me3.pitch,me3.yaw,0,'YXZ');roll=0;
  const scope=cur().t==='sniper'&&zoom>(ZOOM.sniper+1)/2;selfDraw(now);R3.render(WS,WC);R3.clearDepth();try{if(!tps&&!scope&&(S.kind!=='match'||me().alive))dg(now)}finally{R3.autoClear=true}};
const tk=tick;tick=now=>{if(S.screen!=='game'&&S.screen!=='pause')return tk(now);const dt=Math.min(.1,(now-prev)/1000);prev=now;if(!spawned||!WS)return;
  flash=Math.max(0,flash-dt*9);recoil=Math.max(0,recoil-dt*8);hitMark=Math.max(0,hitMark-dt*4);hurtFx=Math.max(0,hurtFx-dt*2.5);banner.t-=dt;zoom+=(zoomT-zoom)*Math.min(1,dt*9);
  const e=E_();spread=Math.max(e.base,spread-e.rec*dt);pops.forEach(p=>p.t-=dt);pops=pops.filter(p=>p.t>0);impacts=[];if(reload&&now-reload.t0>=reload.dur){ammo=e.mag;reload=null}
  move(dt,now);if(S.kind==='practice'&&S.screen==='game')bots(dt,now);actors(dt);if(holding&&cur().auto)shoot();
  $('ls').style.display=S.screen==='game'&&cur().laser?'block':'none';ctx.clearRect(0,0,W,H);if(S.screen==='game'){drawGun3(now);$('g3').style.visibility='visible';if(cur().t==='sniper'&&zoom>(ZOOM.sniper+1)/2)drawScope();drawFx();drawCrosshair(!!trace(aimDir()));drawHUD();
    if(joy){ctx.strokeStyle='#fff8';ctx.lineWidth=3;ctx.beginPath();ctx.arc(joy.x,joy.y,55,0,7);ctx.stroke();ctx.beginPath();ctx.arc(joy.x+joy.dx*40,joy.y+joy.dy*40,20,0,7);ctx.stroke()}}};
const sh=show;show=n=>{sh(n);$('tps').style.display=n==='game'?'block':'none';const b=$('ls');if(b&&n!=='game')b.style.display='none'};
// سوم شخص
let tps=false,selfC=null;
const tb=document.createElement('button');tb.id='tps';tb.className='gb';tb.textContent='👤';tb.style.cssText='display:none;position:fixed;left:50%;top:10px;width:52px;height:52px;font-size:24px;border-radius:50%';document.body.appendChild(tb);
tb.onclick=()=>{tps=!tps};
function selfDraw(){const now=performance.now();if(!selfC){if(!tps)return;selfC=makeChar();selfC.t=now}
  selfC.root.visible=tps;const dt=Math.min(.05,(now-selfC.t)/1000);selfC.t=now;if(!tps)return;
  selfC.root.position.set(me3.x,me3.y,me3.z);selfC.root.rotation.y=me3.yaw+Math.PI;play(selfC,me3.anim);selfC.mix.update(dt);hold(selfC)}
function play(c,n){if(n!==c.st&&c.act[n]){c.act[c.st].fadeOut(.15);c.act[n].reset().fadeIn(.15).play();c.st=n}}
// اسلحه بین دو دست کاراکتر
function hold(c){if(!c.gun){const g=c.gun=new THREE.Group,m=new THREE.MeshLambertMaterial({color:0x2a2a2e}),wood=new THREE.MeshLambertMaterial({color:0x6b4a2b});
    for(const[x,y,z,py,pz,mt]of[[.06,.1,.36,0,0,m],[.03,.03,.34,.02,-.34,m],[.055,.07,.18,0,-.22,wood],[.05,.11,.26,-.02,.3,wood],[.04,.18,.07,-.12,-.05,m],[.045,.12,.06,-.09,.13,m]]){const b=new THREE.Mesh(new THREE.BoxGeometry(x,y,z),mt);b.position.set(0,py,pz);g.add(b)}
    c.root.add(g);c.r=c.root.getObjectByName('mixamorigRightHand');c.l=c.root.getObjectByName('mixamorigLeftHand')}
  if(!c.r||!c.l)return;c.root.updateMatrixWorld(true);const r=c.r.getWorldPosition(V(0,0,0)),d=c.l.getWorldPosition(V(0,0,0)).sub(r);
  if(d.length()<.12)d.set(Math.sin(c.root.rotation.y),0,Math.cos(c.root.rotation.y));d.normalize();
  const p=r.clone().addScaledVector(d,.12);p.y+=.07;c.gun.position.copy(c.root.worldToLocal(p.clone()));c.gun.lookAt(p.sub(d))}
// دشمن‌های تمرین: گشت‌زنی، تعقیب و شلیک
function spawnNear(o,a,b){for(let i=0;i<150;i++){const t=Math.random()*6.283,r=a+Math.random()*(b-a),x=o.x+Math.cos(t)*r,z=o.z+Math.sin(t)*r,y=floor(x,o.y+3,z,8);
  if(y!=null&&[[1,0],[-1,0],[0,1],[0,-1]].every(q=>cast(V(x,y+1.2,z),V(q[0],0,q[1]),1)>=1))return{x,y,z}}return spawnPoint()}
function bots(dt,now){const m=players.me;for(const id in others){const o=others[id];if(!o.home||o.hp<=0)continue;const t=o.to,dx=me3.x-t.x,dz=me3.z-t.z,dist=Math.hypot(dx,dz);
  if(now>o.next){o.next=now+300+Math.random()*200;const from=V(t.x,t.y+1.5,t.z),dir=eye().sub(from),l=dir.length();o.see=l<40&&cast(from,dir.normalize(),l)>=l;
    if(!o.see&&(Math.random()<.08||Math.hypot(o.goal.x-t.x,o.goal.z-t.z)<1))o.goal=spawnNear(o.home,2,14)}
  const gx=o.see?me3.x:o.goal.x,gz=o.see?me3.z:o.goal.z,gd=Math.hypot(gx-t.x,gz-t.z);let an='idle';
  if(gd>(o.see?9:1)){const v=(o.see?3:1.5)*dt/gd,mx=(gx-t.x)*v,mz=(gz-t.z)*v,l=Math.hypot(mx,mz),d=V(mx,0,mz).normalize(),y=floor(t.x+mx,t.y+1.1,t.z+mz,4);
    if(y!=null&&cast(V(t.x,t.y+1,t.z),d,l+.4)>=l+.4){t.x+=mx;t.z+=mz;t.y=y;an='run'}else o.goal=spawnNear(o.home,2,14)}
  if(gd>.1)t.yaw=Math.atan2(-(gx-t.x),-(gz-t.z));
  if(o.see&&an==='idle')an='fire';t.anim=an;
  if(o.see&&dist<30&&now-o.shot>1100){o.shot=now+Math.random()*500;SFX.shot(WEAPONS.p1);
    if(Math.random()<.35){m.hp-=7;hurtFx=1;SFX.hurt();if(m.hp<=0){toast('کشته شدی');Object.assign(me3,spawnPoint());m.hp=100;for(const k in others)others[k].see=false}}}}}
cv.before($('g3'));cv.style.touchAction='none';renderHome();
