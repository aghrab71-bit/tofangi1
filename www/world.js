// مپ سه‌بعدی به‌جای دوربین
const SC=20,CELL=3,AREA=[4.7,7.1,-13,.5];
let WS,WC,TRI=[],GRID=new Map,me3={x:0,y:0,z:0,yaw:0,pitch:0,anim:'idle'},others={},joy={dx:0,dy:0},look=null,worldP,lastSend=0,spawned=false,deadT=0;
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
    let b=by.get(o.material);if(!b)by.set(o.material,b={p:[],n:[],u:[]});const P=q.attributes.position,N=q.attributes.normal,U=q.attributes.uv,solid=!/backdrop/.test(o.name)&&!o.material.transparent&&!cutout(o.material);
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
  for(const k in CH){const as=(k==='idle'?m:L.parse(CH[k],'char/')).animations,c=as.find(a=>/mixamo/.test(a.name))||as[as.length-1];for(const t of c.tracks)if(/Hips\.position/.test(t.name))for(let i=0;i<t.values.length;i+=3){t.values[i]=t.values[0];t.values[i+2]=t.values[2]}
    act[k]=mix.clipAction(c);if(k==='die'){act[k].setLoop(THREE.LoopOnce);act[k].clampWhenFinished=true}}
  m.traverse(o=>o.frustumCulled=false);act.idle.play();WS.add(root);return{root,mix,act,st:'idle'}}
function drop(id){const o=others[id];if(o){o.c&&WS.remove(o.c.root);delete others[id]}}
function remote(id,d){const o=others[id]||(others[id]={x:d.x,y:d.y,z:d.z,hp:100});o.to=d}
const oh=onHost;onHost=(c,d)=>{if(d.t==='pos'&&c.pid){remote(c.pid,d.p);conns.forEach(x=>x!==c&&x.open&&x.send({t:'pos',id:c.pid,p:d.p}))}else{oh(c,d);if(d.t==='join'&&players[c.pid]){players[c.pid].ready=1;sync()}}};
const og=onGuest;onGuest=d=>{if(d.t==='pos'){if(d.id!==myId)remote(d.id,d.p)}else og(d)};
const rl_=renderLobby;renderLobby=()=>{if(isHost)Object.values(players).forEach(p=>p.ready=1);rl_();const l=$('lobby');l.querySelector('[data-a=enroll]')?.remove();const t=l.querySelector('.lab.ctr');if(t)t.textContent=(isHost?'با حداقل ۲ بازیکن شروع کن':'منتظر شروع بازی توسط میزبان…')+' · '+ps_()+' از '+net.max};
startGame=async kind=>{S.kind=kind;S.t0=performance.now();prevHp=100;resetItems();show('game');msg('در حال بارگذاری مپ…');
  try{await loadWorld();init3();for(const id in others)drop(id);Object.assign(me3,spawnPoint(),{yaw:Math.random()*6.28,pitch:0,st:0,vy:0});joy.dx=joy.dy=0;spawned=true;deadT=0;$('tps').style.display='block';
    if(kind==='practice'){myId='me';players={me:{name:save.name,team:'A',hp:100,k:0,alive:1}};prevHp=100;for(let i=0;i<8;i++){const p=spawnNear(me3,10,55);remote('bot'+i,{...p,yaw:Math.random()*6.28,anim:'idle'});Object.assign(others['bot'+i],{home:p,goal:p,see:false,next:0,shot:0})}}
    equip(save.cur);msg('')}catch(e){msg('خطا در بارگذاری مپ: '+(e.message||e))}};
// اگر دست‌ها خراب شوند یا اسلحه بیرون از دید بیفتد، خود اسلحه بدون دست نمایش داده می‌شود
const rb=rebuildGun;rebuildGun=()=>{if(!has3())return;init3();if(gunPivot)S3.remove(gunPivot);gunPivot=null;let ok=false;
  try{rb();if(rigG){rigG.mixer.update(0);gunPivot.position.set(.1,-.15,-.5);gunPivot.updateMatrixWorld(true);const p=new THREE.Box3().setFromObject(gunMesh).getCenter(V(0,0,0));ok=p.z<-.1&&p.z>-1.5&&Math.abs(p.x)<.45&&Math.abs(p.y)<.35}else ok=true}catch(e){console.error(e)}
  if(!ok){if(gunPivot)S3.remove(gunPivot);rigG=handsG=null;gunMesh=buildGun(save.cur);gunPivot=new THREE.Group;gunPivot.add(gunMesh);flashM=new THREE.Mesh(new THREE.SphereGeometry(.03,8,6),new THREE.MeshBasicMaterial({color:0xffc850,transparent:true,opacity:0}));flashM.position.set(0,gunMesh.userData.by,gunMesh.userData.mz);gunMesh.add(flashM);S3.add(gunPivot)}
  if(!rigG&&!handsG){const skin=new THREE.MeshStandardMaterial({color:0xb98363}),cloth=new THREE.MeshStandardMaterial({color:0x4a5236}),two=cur().t!=='pistol';
    for(const[h,el]of[[[0,-.08,.08],[.09,-.24,.36]],[two?[-.02,-.05,-.14]:[-.02,-.1,.08],[-.18,-.25,.22]]]){const a=V(...h),d=V(...el).sub(a),l=d.length(),arm=new THREE.Mesh(new THREE.CylinderGeometry(.032,.045,l,10),cloth);arm.position.copy(a).addScaledVector(d,.5);arm.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());const hd=new THREE.Mesh(new THREE.SphereGeometry(.036,10,8),skin);hd.position.copy(a);gunPivot.add(arm,hd)}}};
const aimDir=(dx=0,dy=0)=>V(dx,dy,-1).normalize().applyEuler(new THREE.Euler(me3.pitch,me3.yaw,0,'YXZ'));
const eye=()=>V(me3.x,me3.y+[1.6,1.1,.45][me3.st||0],me3.z);
const HITP=[['head',1.65,.17],['torso',1.3,.28],['torso',1,.26],['leg',.65,.23],['leg',.3,.22]];
function camPos(){const e=eye();if(!tps)return e;const off=V(.7,.25,3).applyEuler(new THREE.Euler(me3.pitch,me3.yaw,0,'YXZ')),l=off.length(),dir=off.normalize();return e.addScaledVector(dir,Math.max(.3,Math.min(l,cast(e,dir,l+.3)-.3)))}
function trace(d){const o=camPos();let best=cast(o,d,150),hit=null;const r=new THREE.Ray(o,d);
  for(const id in others){const p=others[id];if(players[id]?!players[id].alive||(net.mode==='team'&&players[id].team===me().team):p.hp<=0)continue;
    for(const[z,h,rad]of HITP){const st=p.to.st||0,f=st===2?h-.9:0,c=V(p.x-Math.sin(p.to.yaw)*f,p.y+(st===2?.25:h*(st?.68:1)),p.z-Math.cos(p.to.yaw)*f),q=r.intersectSphere(new THREE.Sphere(c,rad),V(0,0,0));if(q&&q.distanceTo(o)<best){best=q.distanceTo(o);hit={id,z}}}}
  return hit}
shoot=()=>{const now=performance.now(),g=cur(),e=E_();if(!spawned||!canFire()||now-lastShot<e.rate)return;if(ammo<=0){SFX.click();startReload();return}
  lastShot=now;ammo--;flash=1;recoil=1;SFX.shot(g);if(rigG&&!reload)rigPlay('fire');
  const res={},k=2*Math.tan(WC.fov*Math.PI/360)/H;
  for(let i=0;i<(g.pellets||1);i++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*spread*k,h=trace(aimDir(Math.cos(a)*r,Math.sin(a)*r));if(h){const x=res[h.id]||(res[h.id]={d:0,z:h.z});x.d+=Math.round(e.dmg*ZONES[h.z].k)}}
  spread=Math.min(e.max,spread+e.add);
  for(const id in res){const x=res[id];hitMark=1;SFX.hit(x.z==='head');save.coins+=HIT_REWARD;pops.push({x:W/2,y:H/2-30,t:1,txt:'-'+x.d+' '+ZONES[x.z].n,head:x.z==='head'});
    if(S.kind==='practice'){hurtBot(id,x.d)}
    else if(isHost)hostHit(myId,id,x.d);else hostConn.send({t:'hit',by:myId,target:id,dmg:x.d})}
  persist();if(ammo<=0)startReload()};
cv.addEventListener('pointerdown',e=>{if(S.screen!=='game')return;au();const p={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};look=p;try{cv.setPointerCapture(e.pointerId)}catch(x){}});
cv.addEventListener('pointermove',e=>{if(look&&e.pointerId===look.id){const k=.006/zoom;me3.yaw-=(e.clientX-look.x)*k;me3.pitch=Math.max(-1.3,Math.min(1.3,me3.pitch-(e.clientY-look.y)*k));look.x=e.clientX;look.y=e.clientY}});
['pointerup','pointercancel'].forEach(t=>cv.addEventListener(t,e=>{if(look&&e.pointerId===look.id)look=null}));
function move(dt,now){const alive=S.kind!=='match'||me().alive;
  if(!alive){deadT=1}else if(deadT){deadT=0;Object.assign(me3,spawnPoint(),{st:0,vy:0})}
  let an=alive?'idle':'die';
  if(alive&&Math.hypot(joy.dx,joy.dy)>.15){const s=Math.sin(me3.yaw),c=Math.cos(me3.yaw),v=[4.5,2.2,1][me3.st]*dt,mx=(joy.dx*c+joy.dy*s)*v,mz=(joy.dy*c-joy.dx*s)*v;an=joy.dy>.3?'back':'run';
    for(const[x,z]of[[mx,0],[0,mz]]){const l=Math.abs(x+z);if(!l)continue;const d=V(Math.sign(x),0,Math.sign(z));
      if((me3.st?[1]:[1,1.5]).every(h=>cast(V(me3.x,me3.y+h,me3.z),d,l+.3)>=l+.3)){const nx=me3.x+x,nz=me3.z+z;
        if(floor(nx,me3.y+1.1,nz,8)!=null||floor(nx+d.x*3,me3.y+1.1,nz+d.z*3,8)!=null){me3.x=nx;me3.z=nz}}}}
  const g=floor(me3.x,me3.y+1.1,me3.z,12);me3.vy-=14*dt;me3.y+=me3.vy*dt;
  if(g!=null){if(me3.y<=g||(me3.vy<=0&&me3.y-g<.3)){me3.y=g;me3.vy=0}}else if(me3.vy<0){me3.vy=0;me3.y-=me3.vy*dt}
  if(alive&&now-lastShot<250)an='fire';me3.anim=an;
  if(S.kind==='match'&&now-lastSend>70){lastSend=now;const p={x:me3.x,y:me3.y,z:me3.z,yaw:me3.yaw,anim:an,st:me3.st};if(isHost)conns.forEach(c=>c.open&&c.send({t:'pos',id:myId,p}));else hostConn&&hostConn.open&&hostConn.send({t:'pos',p})}}
function actors(dt){for(const id in others){const o=others[id],t=o.to;if(S.kind==='match'&&!players[id]){drop(id);continue}
  if(!o.c)o.c=makeChar();const k=Math.min(1,dt*12);o.x+=(t.x-o.x)*k;o.y+=(t.y-o.y)*k;o.z+=(t.z-o.z)*k;o.c.root.position.set(o.x,o.y,o.z);o.c.root.rotation.y=t.yaw+Math.PI;
  const n=players[id]&&!players[id].alive?'die':t.anim;if(n!==o.c.st&&o.c.act[n]){o.c.act[o.c.st].fadeOut(.15);o.c.act[n].reset().fadeIn(.15).play();o.c.st=n}unpose(o.c);o.c.mix.update(dt);pose(o.c,t.st);hold(o.c)}}
const dg=drawGun3;drawGun3=now=>{if(!R3)return;R3.autoClear=false;R3.clear();WC.aspect=W/H;WC.fov=70/zoom;WC.updateProjectionMatrix();WC.position.copy(camPos());if(S.kind==='match'&&!me().alive)WC.position.y-=1.2;WC.rotation.set(me3.pitch,me3.yaw,0,'YXZ');roll=0;
  const scope=cur().t==='sniper'&&zoom>(ZOOM.sniper+1)/2;selfDraw(now);R3.render(WS,WC);R3.clearDepth();try{if(!tps&&!scope&&(S.kind!=='match'||me().alive))dg(now)}finally{R3.autoClear=true}};
const tk=tick;tick=now=>{if(S.screen!=='game'&&S.screen!=='pause')return tk(now);const dt=Math.min(.1,(now-prev)/1000);prev=now;if(!spawned||!WS)return;
  flash=Math.max(0,flash-dt*9);flashFx=Math.max(0,flashFx-dt);stepNades(dt,now);recoil=Math.max(0,recoil-dt*8);hitMark=Math.max(0,hitMark-dt*4);hurtFx=Math.max(0,hurtFx-dt*2.5);banner.t-=dt;zoom+=(zoomT-zoom)*Math.min(1,dt*9);
  const e=E_();spread=Math.max(e.base,spread-e.rec*dt);pops.forEach(p=>p.t-=dt);pops=pops.filter(p=>p.t>0);impacts=[];if(reload&&now-reload.t0>=reload.dur){ammo=e.mag;reload=null}
  move(dt,now);if(S.kind==='practice'&&S.screen==='game')bots(dt,now);actors(dt);if(holding&&cur().auto)shoot();
  $('ls').style.display=S.screen==='game'&&cur().laser?'block':'none';ctx.clearRect(0,0,W,H);if(S.screen==='game'){drawGun3(now);$('g3').style.visibility='visible';if(cur().t==='sniper'&&zoom>(ZOOM.sniper+1)/2)drawScope();drawFx();drawCrosshair(!!trace(aimDir()));drawHUD();drone()}};
const sh=show;show=n=>{sh(n);$('tps').style.display=n==='game'?'block':'none';const b=$('ls');if(b&&n!=='game')b.style.display='none'};
// سوم شخص
let tps=false,selfC=null;
const tb=document.createElement('button');tb.id='tps';tb.className='gb';tb.textContent='👤';tb.style.cssText='display:none;position:fixed;left:50%;top:10px;width:52px;height:52px;font-size:24px;border-radius:50%';document.body.appendChild(tb);
tb.onclick=()=>{tps=!tps};
function selfDraw(){const now=performance.now();if(!selfC){if(!tps)return;selfC=makeChar();selfC.t=now}
  selfC.root.visible=tps;const dt=Math.min(.05,(now-selfC.t)/1000);selfC.t=now;if(!tps)return;
  selfC.root.position.set(me3.x,me3.y,me3.z);selfC.root.rotation.y=me3.yaw+Math.PI;play(selfC,me3.anim);unpose(selfC);selfC.mix.update(dt);pose(selfC,me3.st);hold(selfC)}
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
  if(now>o.next){o.next=now+300+Math.random()*200;const from=V(t.x,t.y+1.5,t.z),dir=eye().sub(from),l=dir.length();o.see=l<40&&!(o.stun>now)&&!smoked(from,dir.normalize(),l)&&cast(from,dir,l)>=l;
    if(!o.see&&(Math.random()<.08||Math.hypot(o.goal.x-t.x,o.goal.z-t.z)<1))o.goal=spawnNear(o.home,2,14)}
  const gx=o.see?me3.x:o.goal.x,gz=o.see?me3.z:o.goal.z,gd=Math.hypot(gx-t.x,gz-t.z);let an='idle';
  if(gd>(o.see?9:1)){const v=(o.see?3:1.5)*dt/gd,mx=(gx-t.x)*v,mz=(gz-t.z)*v,l=Math.hypot(mx,mz),d=V(mx,0,mz).normalize(),y=floor(t.x+mx,t.y+1.1,t.z+mz,4);
    if(y!=null&&cast(V(t.x,t.y+1,t.z),d,l+.4)>=l+.4){t.x+=mx;t.z+=mz;t.y=y;an='run'}else o.goal=spawnNear(o.home,2,14)}
  if(gd>.1)t.yaw=Math.atan2(-(gx-t.x),-(gz-t.z));
  if(o.see&&an==='idle')an='fire';t.anim=an;
  if(o.see&&dist<30&&now-o.shot>1100){o.shot=now+Math.random()*500;SFX.shot(WEAPONS.p1);
    if(Math.random()<.35){m.hp-=7;hurtFx=1;SFX.hurt();if(m.hp<=0){toast('کشته شدی');Object.assign(me3,spawnPoint());m.hp=100;for(const k in others)others[k].see=false}}}}}
cv.before($('g3'));cv.style.touchAction='none';renderHome();

function cutout(m){if(m.userData.cut!=null)return m.userData.cut;let r=false;try{const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.drawImage(m.map.image,0,0,16,16);const d=x.getImageData(0,0,16,16).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]<100)n++;r=n>75}catch(e){}return m.userData.cut=r}
function unpose(c){if(c.saved){c.saved.forEach(([b,q])=>b.quaternion.copy(q));c.saved=null}}
function pose(c,st){c.root.rotation.order='YXZ';c.root.rotation.x=st===2?Math.PI/2:0;
  if(st===2){c.root.position.y+=.2;c.root.position.x+=Math.sin(c.root.rotation.y)*-.9;c.root.position.z+=Math.cos(c.root.rotation.y)*-.9}
  if(st!==1)return;c.root.position.y-=.4;c.saved=[];
  for(const side of['Left','Right']){const [u,k]=['UpLeg','Leg'].map(n=>c.root.getObjectByName('mixamorig'+side+n));if(!u||!k)return;c.saved.push([u,u.quaternion.clone()],[k,k.quaternion.clone()]);
    let a=-1.2;u.rotateX(a);c.root.updateMatrixWorld(true);
    const kz=c.root.worldToLocal(k.getWorldPosition(V(0,0,0))).z,hz=c.root.worldToLocal(u.getWorldPosition(V(0,0,0))).z;
    if(kz<hz){u.rotateX(2.4);a=1.2}k.rotateX(-a*1.7)}}
function respawnBot(id){const p=others[id];if(!p)return;const q=spawnNear(me3,20,70);Object.assign(p,q,{hp:100,home:q,goal:q,see:false});Object.assign(p.to,q,{anim:'idle'})}
function hurtBot(id,d){const p=others[id];if(!p||p.hp<=0)return;p.hp-=d;if(p.hp<=0){showBanner('هدف از بین رفت');p.to.anim='die';setTimeout(()=>respawnBot(id),3000)}}
// نارنجک، فلش، دود، پهپاد
let nades=[],smokes=[];
useItem=k=>{if(!spawned||!canFire()||!inv[k])return;inv[k]--;drawItems();const now=performance.now();
  if(k==='drone'){droneUntil=now+8000;return}
  const m=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),new THREE.MeshBasicMaterial({color:{nade:0x33502a,flash:0xdddddd,smoke:0x777777}[k]}));m.position.copy(eye());WS.add(m);
  nades.push({k,m,v:aimDir().multiplyScalar(15).add(V(0,4,0)),t:now+1800})};
function stepNades(dt,now){for(const n of nades){const p=n.m.position;n.v.y-=14*dt;const s=n.v.clone().multiplyScalar(dt),l=s.length();if(l>.001&&cast(p,s.clone().normalize(),l+.1)<l+.1)n.v.set(0,0,0);else p.add(s);if(now>n.t){WS.remove(n.m);boom(n.k,p,now)}}
  nades=nades.filter(n=>now<=n.t);smokes=smokes.filter(s=>{if(now<s.t)return true;WS.remove(s.m);return false})}
function boom(k,p,now){
  if(k==='smoke'){const g=new THREE.Group,mt=new THREE.MeshLambertMaterial({color:0xcccccc,transparent:true,opacity:.75,depthWrite:false});for(let i=0;i<12;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(1.3,8,6),mt);b.position.set(Math.random()*4-2,Math.random()*2,Math.random()*4-2);g.add(b)}g.position.copy(p);WS.add(g);smokes.push({m:g,t:now+7000});
    if(S.kind==='match'&&p.distanceTo(eye())<4){if(isHost)players[myId].smoke=Date.now()+6000;else hostConn.send({t:'smoke'})}return}
  const v=p.clone().project(WC);if(v.z<1)booms.push({x:(v.x+1)/2*W,y:(1-v.y)/2*H,t0:now,k});SFX.shot(WEAPONS.p1);
  const hit=[];for(const id in others){const o=others[id],c=V(o.x,o.y+1,o.z),d=c.distanceTo(p);if(d>(k==='nade'?7:15))continue;if(S.kind==='match'&&net.mode==='team'&&players[id]&&players[id].team===me().team)continue;
    if(cast(p.clone().add(V(0,.3,0)),c.clone().sub(p).normalize(),d)<d-.6)continue;hit.push(id);
    if(k==='flash'){o.stun=now+3500;o.see=false}else{const dm=Math.round(130*(1-d/8));if(S.kind==='practice')hurtBot(id,dm);else if(isHost)hostHit(myId,id,dm);else hostConn.send({t:'hit',by:myId,target:id,dmg:dm})}}
  if(k==='flash'&&p.distanceTo(eye())<12)flashFx=2;
  if(k==='flash'&&S.kind==='match'&&hit.length){if(isHost)hit.forEach(sendFlash);else hostConn.send({t:'flash',ids:hit})}}
function smoked(o,d,l){return smokes.some(s=>{const t=Math.max(0,Math.min(l,s.m.position.clone().sub(o).dot(d)));return o.clone().addScaledVector(d,t).distanceTo(s.m.position)<3})}
function drone(){if(performance.now()>droneUntil)return;ctx.fillStyle='#ff3b30';for(const id in others){const o=others[id],v=V(o.x,o.y+2.2,o.z).project(WC);if(v.z>1)continue;const x=(v.x+1)/2*W,y=(1-v.y)/2*H;ctx.beginPath();ctx.moveTo(x-9,y-14);ctx.lineTo(x+9,y-14);ctx.lineTo(x,y);ctx.fill()}}
// دکمه‌ها: شلیک بالا-چپ، جوی‌استیک راست، نشستن/خوابیدن/پرش
Object.assign($('fire').style,{left:'calc(120px + env(safe-area-inset-left))',right:'auto',top:'70px',bottom:'auto'});
Object.assign($('rl').style,{right:'190px',bottom:'30px'});
const mk=(id,text,css)=>{const b=document.createElement('button');b.id=id;b.className='gb';b.textContent=text;b.style.cssText='display:none;position:fixed;touch-action:none;'+css;document.body.appendChild(b);return b};
const stick=mk('stick','','width:130px;height:130px;right:40px;bottom:20px;border-color:#fff;background:rgba(255,255,255,.08)'),knob=document.createElement('div');
knob.style.cssText='position:absolute;left:calc(50% - 25px);top:calc(50% - 25px);width:50px;height:50px;border-radius:50%;background:#fff9;pointer-events:none';stick.appendChild(knob);
let sid=null;const steer=e=>{if(e.pointerId!==sid)return;const r=stick.getBoundingClientRect(),f=v=>Math.max(-1,Math.min(1,v/45));joy.dx=f(e.clientX-r.left-r.width/2);joy.dy=f(e.clientY-r.top-r.height/2);knob.style.transform=`translate(${joy.dx*38}px,${joy.dy*38}px)`};
stick.addEventListener('pointerdown',e=>{e.preventDefault();au();sid=e.pointerId;stick.setPointerCapture(sid);steer(e)});stick.addEventListener('pointermove',steer);
['pointerup','pointercancel','lostpointercapture'].forEach(t=>stick.addEventListener(t,()=>{sid=null;joy.dx=joy.dy=0;knob.style.transform=''}));
const cr=mk('crouch','🧎','width:60px;height:60px;font-size:26px;right:190px;bottom:95px');let hold_=null,tap=0,before=0;
cr.addEventListener('pointerdown',e=>{e.preventDefault();au();hold_=setTimeout(()=>{hold_=null;me3.st=me3.st===2?0:2},450)});
cr.addEventListener('pointerup',()=>{if(!hold_)return;clearTimeout(hold_);hold_=null;const n=performance.now();if(n-tap<300){tap=0;me3.st=0;if(!me3.vy)me3.vy=6}else{tap=n;before=me3.st;me3.st=me3.st?0:1}});
cr.addEventListener('pointercancel',()=>{clearTimeout(hold_);hold_=null});
const sh2=show;show=n=>{sh2(n);for(const b of[stick,cr])b.style.display=n==='game'?'block':'none';joy.dx=joy.dy=0};
