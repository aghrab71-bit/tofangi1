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
  for(const k of['idle','run','back','fire','ch15','ch35'])CH[k]=await buf('char/'+k+'.fbx');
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
function drop(id){const o=others[id];if(o){o.c&&WS.remove(o.c.root);delete others[id]}}
function remote(id,d){const o=others[id]||(others[id]={x:d.x,y:d.y,z:d.z,hp:100});o.to=d}
const oh=onHost;onHost=(c,d)=>{if(d.t==='pos'&&c.pid){remote(c.pid,d.p);conns.forEach(x=>x!==c&&x.open&&x.send({t:'pos',id:c.pid,p:d.p}))}else{oh(c,d);if(d.t==='join'&&players[c.pid]){players[c.pid].ready=1;sync()}}};
const og=onGuest;onGuest=d=>{if(d.t==='pos'){if(d.id!==myId)remote(d.id,d.p)}else og(d)};
const rl_=renderLobby;renderLobby=()=>{if(isHost)Object.values(players).forEach(p=>p.ready=1);rl_();const l=$('lobby');l.querySelector('[data-a=enroll]')?.remove();const t=l.querySelector('.lab.ctr');if(t)t.textContent=(isHost?'با حداقل ۲ بازیکن شروع کن':'منتظر شروع بازی توسط میزبان…')+' · '+ps_()+' از '+net.max};
startGame=async kind=>{S.kind=kind;S.t0=performance.now();prevHp=100;resetItems();show('game');msg('در حال بارگذاری مپ…');
  try{await loadWorld();init3();for(const id in others)drop(id);Object.assign(me3,spawnPoint(),{yaw:Math.random()*6.28,pitch:0,st:0,vy:0});joy.dx=joy.dy=0;spawned=true;deadT=0;$('tps').style.display='block';
    if(kind==='practice'){myId='me';players={me:{name:save.name,team:'A',hp:100,k:0,alive:1}};prevHp=100;for(let i=0;i<8;i++){const p=spawnNear(me3,10,55);remote('bot'+i,{...p,yaw:Math.random()*6.28,anim:'idle'});Object.assign(others['bot'+i],{w:randomGun(),home:p,goal:p,see:false,next:0,shot:0})}}
    equip(save.cur);msg('')}catch(e){msg('خطا در بارگذاری مپ: '+(e.message||e))}};
// اگر دست‌ها خراب شوند یا اسلحه بیرون از دید بیفتد، خود اسلحه بدون دست نمایش داده می‌شود
const rb=rebuildGun;rebuildGun=()=>{if(!has3())return;init3();if(gunPivot)S3.remove(gunPivot);gunPivot=null;let ok=false;
  try{rb();if(rigG){rigG.mixer.update(0);gunPivot.position.set(.1,-.15,-.5);gunPivot.updateMatrixWorld(true);const p=new THREE.Box3().setFromObject(gunMesh).getCenter(V(0,0,0));ok=p.z<-.1&&p.z>-1.5&&Math.abs(p.x)<.45&&Math.abs(p.y)<.35}else ok=true}catch(e){console.error(e)}
  if(!ok){if(gunPivot)S3.remove(gunPivot);rigG=handsG=null;gunMesh=buildGun(save.cur);gunPivot=new THREE.Group;gunPivot.add(gunMesh);flashM=new THREE.Mesh(new THREE.SphereGeometry(.03,8,6),new THREE.MeshBasicMaterial({color:0xffc850,transparent:true,opacity:0}));flashM.position.set(0,gunMesh.userData.by,gunMesh.userData.mz);gunMesh.add(flashM);S3.add(gunPivot)}
  if(!rigG&&!handsG){const skin=new THREE.MeshStandardMaterial({color:0xb98363}),cloth=new THREE.MeshStandardMaterial({color:0x4a5236}),two=cur().t!=='pistol';
    for(const[h,el]of[[[0,-.08,.08],[.09,-.24,.36]],[two?[-.02,-.05,-.14]:[-.02,-.1,.08],[-.18,-.25,.22]]]){const a=V(...h),d=V(...el).sub(a),l=d.length(),arm=new THREE.Mesh(new THREE.CylinderGeometry(.032,.045,l,10),cloth);arm.position.copy(a).addScaledVector(d,.5);arm.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());const hd=new THREE.Mesh(new THREE.SphereGeometry(.036,10,8),skin);hd.position.copy(a);gunPivot.add(arm,hd)}}};
const aimDir=(dx=0,dy=0)=>V(dx,dy,-1).normalize().applyEuler(new THREE.Euler(me3.pitch,me3.yaw,0,'YXZ'));
const eye=()=>V(me3.x,me3.y+[1.6,1.1,.45][me3.st||0],me3.z);
const HITP=[['head',1.65,.17],['torso',1.3,.22],['torso',1,.22],['arm',1.35,.11,.3],['arm',1.35,.11,-.3],['arm',1.05,.1,.33],['arm',1.05,.1,-.33],['leg',.65,.23],['leg',.3,.22]];
function camPos(){const e=eye();if(!tps)return e;const off=V(.7,.25,3).applyEuler(new THREE.Euler(me3.pitch,me3.yaw,0,'YXZ')),l=off.length(),dir=off.normalize();return e.addScaledVector(dir,Math.max(.3,Math.min(l,cast(e,dir,l+.3)-.3)))}
function trace(d){const o=camPos();let best=cast(o,d,150),hit=null;const r=new THREE.Ray(o,d);
  for(const id in others){const p=others[id];if(players[id]?!players[id].alive||(net.mode==='team'&&players[id].team===me().team):p.hp<=0)continue;
    for(const[z,h,rad,side=0]of HITP){const st=p.to.st||0,f=st===2?h-.9:0,c=V(p.x-Math.sin(p.to.yaw)*f+Math.cos(p.to.yaw)*side,p.y+(st===2?.25:h*(st?.68:1)),p.z-Math.cos(p.to.yaw)*f-Math.sin(p.to.yaw)*side),q=r.intersectSphere(new THREE.Sphere(c,rad),V(0,0,0));if(q&&q.distanceTo(o)<best){best=q.distanceTo(o);hit={id,z}}}}
  return hit}
shoot=()=>{const now=performance.now(),g=cur(),e=E_();if(!spawned||!canFire()||now-lastShot<e.rate)return;if(ammo<=0){SFX.click();startReload();return}
  lastShot=now;ammo--;flash=1;recoil=1;SFX.shot(g);if(rigG&&!reload)rigPlay('fire');
  const res={},k=2*Math.tan(WC.fov*Math.PI/360)/H;
  for(let i=0;i<(g.pellets||1);i++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*spread*k,h=trace(aimDir(Math.cos(a)*r,Math.sin(a)*r));if(h){const x=res[h.id]||(res[h.id]={d:0,z:h.z});const v=Math.round(DMG[h.z]*(CLS[cur().t]||1.3));if(v>x.d){x.d=v;x.z=h.z}}}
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
        if(floor(nx,me3.y+1.1,nz,40)!=null||floor(nx+d.x*3,me3.y+1.1,nz+d.z*3,40)!=null){me3.x=nx;me3.z=nz}}}}
  const g=floor(me3.x,me3.y+1.1,me3.z,40);me3.vy-=14*dt;me3.y+=me3.vy*dt;
  if(g!=null){if(me3.y<=g||(me3.vy<=0&&me3.y-g<.3)){me3.y=g;me3.vy=0}}else if(me3.vy<0){me3.vy=0;me3.y-=me3.vy*dt}
  if(alive&&now-lastShot<250)an='fire';me3.anim=an;
  if(S.kind==='match'&&now-lastSend>70){lastSend=now;const p={x:me3.x,y:me3.y,z:me3.z,yaw:me3.yaw,anim:an,st:me3.st,w:save.cur};if(isHost)conns.forEach(c=>c.open&&c.send({t:'pos',id:myId,p}));else hostConn&&hostConn.open&&hostConn.send({t:'pos',p})}}
function actors(dt){for(const id in others){const o=others[id],t=o.to;if(S.kind==='match'&&!players[id]){drop(id);continue}
  if(!o.c)o.c=makeChar(skinOf(id));const k=Math.min(1,dt*12);o.x+=(t.x-o.x)*k;o.y+=(t.y-o.y)*k;o.z+=(t.z-o.z)*k;o.c.root.position.set(o.x,o.y,o.z);o.c.root.rotation.y=t.yaw+Math.PI;
  const n=players[id]&&!players[id].alive?'die':t.anim;if(n!==o.c.st&&o.c.act[n]){o.c.act[o.c.st].fadeOut(.15);o.c.act[n].reset().fadeIn(.15).play();o.c.st=n}unpose(o.c);o.c.mix.update(dt);pose(o.c,t.st);hold(o.c,o.w||t.w||'p1');o.c.gun.visible=n!=='die'}}
const dg=drawGun3;drawGun3=now=>{if(!R3)return;R3.autoClear=false;R3.clear();WC.aspect=W/H;WC.fov=70/zoom;WC.updateProjectionMatrix();WC.position.copy(camPos());if(S.kind==='match'&&!me().alive)WC.position.y-=1.2;WC.rotation.set(me3.pitch,me3.yaw,0,'YXZ');roll=0;
  const scope=cur().t==='sniper'&&zoom>(ZOOM.sniper+1)/2;selfDraw(now);R3.render(WS,WC);R3.clearDepth();try{if(!tps&&!scope&&(S.kind!=='match'||me().alive))viewArms(now)}finally{R3.autoClear=true}};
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
function selfDraw(){const now=performance.now();if(!selfC){if(!tps)return;selfC=makeChar(skinOf());selfC.t=now}
  selfC.root.visible=tps;const dt=Math.min(.05,(now-selfC.t)/1000);selfC.t=now;if(!tps)return;
  selfC.root.position.set(me3.x,me3.y,me3.z);selfC.root.rotation.y=me3.yaw+Math.PI;play(selfC,me3.anim);unpose(selfC);selfC.mix.update(dt);pose(selfC,me3.st);hold(selfC,save.cur)}
function play(c,n){if(n!==c.st&&c.act[n]){c.act[c.st].fadeOut(.15);c.act[n].reset().fadeIn(.15).play();c.st=n}}
// اسلحه بین دو دست کاراکتر
function gunModel(id){const g=new THREE.Group,pistol=WEAPONS[id].t==='pistol';try{const m=buildGun(id),b=m.userData.beam;if(b&&b.parent)b.parent.remove(b);const bx=new THREE.Box3().setFromObject(m),ct=bx.getCenter(V(0,0,0)),k=(pistol?.3:.9)/Math.max(.01,bx.max.z-bx.min.z);
    m.scale.multiplyScalar(k);m.position.sub(ct).multiplyScalar(k);m.position.z-=pistol?.06:.15;g.add(m)}catch(e){g.add(new THREE.Mesh(new THREE.BoxGeometry(.06,.1,pistol?.25:.8),new THREE.MeshLambertMaterial({color:0x222226})))}return g}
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
  if(o.see&&dist<30&&now-o.shot>1100){o.shot=now+Math.random()*500;SFX.shot(WEAPONS[o.w]);
    if(Math.random()<.2){const z=Math.random(),dm=(z<.05?DMG.head:z<.65?DMG.torso:DMG.leg)*(CLS[WEAPONS[o.w].t]||1.3),a=Math.min(m.armor||0,dm/2);m.armor-=a;m.hp-=dm-a;hurtFx=1;SFX.hurt();if(m.hp<=0){toast('کشته شدی');Object.assign(me3,spawnPoint());m.hp=100;for(const k in others)others[k].see=false}}}}}
cv.before($('g3'));cv.style.touchAction='none';renderHome();

function cutout(m){if(m.userData.cut!=null)return m.userData.cut;let r=false;try{const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.drawImage(m.map.image,0,0,16,16);const d=x.getImageData(0,0,16,16).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]<100)n++;r=n>75}catch(e){}return m.userData.cut=r}
function unpose(c){if(c.saved){c.saved.forEach(([b,q])=>b.quaternion.copy(q));c.saved=null}}
function straighten(c,st){const m=c.root.children[0];m.rotation.y=0;m.position.x=0;if(st!==2)return;
  const at=n=>{c.root.updateMatrixWorld(true);return c.root.worldToLocal(c.root.getObjectByName('mixamorig'+n).getWorldPosition(V(0,0,0)))};
  c.root.rotation.x=0;const v=at('LeftArm').sub(at('RightArm'));m.rotation.y=-Math.atan2(-v.z,v.x);m.position.x=-at('Hips').x}
function pose(c,st){c.root.rotation.order='YXZ';straighten(c,st);c.root.rotation.x=st===2?Math.PI/2:0;
  if(st===2){c.root.position.y+=.2;c.root.position.x+=Math.sin(c.root.rotation.y)*-.9;c.root.position.z+=Math.cos(c.root.rotation.y)*-.9}
  if(st!==1)return;c.root.position.y-=.4;c.saved=[];
  for(const side of['Left','Right']){const [u,k]=['UpLeg','Leg'].map(n=>c.root.getObjectByName('mixamorig'+side+n));if(!u||!k)return;c.saved.push([u,u.quaternion.clone()],[k,k.quaternion.clone()]);
    let a=-1.2;u.rotateX(a);c.root.updateMatrixWorld(true);
    const kz=c.root.worldToLocal(k.getWorldPosition(V(0,0,0))).z,hz=c.root.worldToLocal(u.getWorldPosition(V(0,0,0))).z;
    if(kz<hz){u.rotateX(2.4);a=1.2}k.rotateX(-a*1.7)}}
function respawnBot(id){const p=others[id];if(!p)return;const q=spawnNear(me3,20,70);Object.assign(p,q,{hp:100,w:randomGun(),home:q,goal:q,see:false});Object.assign(p.to,q,{anim:'idle'})}
function hurtBot(id,d){const p=others[id];if(!p||p.hp<=0)return;p.hp-=d;if(p.hp<=0){showBanner('هدف از بین رفت');p.to.anim='die';dropGun(p);setTimeout(()=>respawnBot(id),3000)}}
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
cr.addEventListener('pointerup',()=>{if(!hold_)return;clearTimeout(hold_);hold_=null;const n=performance.now();if(n-tap<300){tap=0;me3.st=0;if(!me3.vy)me3.vy=6.8}else{tap=n;before=me3.st;me3.st=me3.st?0:1}});
cr.addEventListener('pointercancel',()=>{clearTimeout(hold_);hold_=null});
const sh2=show;show=n=>{sh2(n);for(const b of[stick,cr])b.style.display=n==='game'?'block':'none';joy.dx=joy.dy=0};

// چیدمان شبیه عکس (مختصات بر اساس عکس ۷۰۰×۳۲۳)
const nb=(id,txt)=>{let b=$(id);if(!b){b=document.createElement('button');b.id=id;b.className='gb';b.style.display='none';b.style.position='fixed';document.body.appendChild(b)}if(txt!=null)b.textContent=txt;return b};
const put=(b,x,y,w,h,font)=>Object.assign(b.style,{left:x/7+'vw',top:y/3.23+'vh',right:'auto',bottom:'auto',transform:'translate(-50%,-50%)',width:w/3.23+'vh',height:(h||w)/3.23+'vh',fontSize:(font||w*.35)/3.23+'vh',background:'rgba(0,0,0,.35)',border:'1px solid #fff9',borderRadius:h?'6px':'50%',padding:'0',color:'#fff',touchAction:'none'});
const tapOn=(b,fn)=>b.addEventListener('pointerdown',e=>{e.preventDefault();au();fn(e)});
const HUDB=[];const add=(id,txt,x,y,w,h,font,fn)=>{const b=nb(id,txt);put(b,x,y,w,h,font);if(fn)tapOn(b,fn);HUDB.push(b);return b};
add('fire','➤',575,238,58);add('fire2','➤',70,165,52);add('zm','⌖',597,180,36);add('rl','⟳',522,265,36);add('crouch','🧎',630,273,34);
add('jump','⤴',640,218,34,0,0,()=>{if(me3.st)me3.st=0;else if(!me3.vy)me3.vy=6.8});
add('prone','🛌',578,298,30,0,0,()=>me3.st=me3.st===2?0:2);
add('run','🏃',532,103,32,0,0,()=>{sprint=!sprint;me3.st=0;$('run').style.background=sprint?'#f5a62399':'rgba(0,0,0,.35)'});
add('it_nade',null,460,150,32,0,11);add('it_flash',null,352,22,28,0,10);add('it_smoke',null,386,22,28,0,10);
add('tps','👤',420,22,28);add('ls',null,456,22,22);add('gear','⚙',527,15,24);
add('like','👍',503,15,24,0,0,()=>say('👍'));
add('chat','💬',566,103,30,0,0,()=>say(['بیاین کمک!','حمله!','مراقب باش','آفرین'][chatN++%4]));
add('s_drone','🛸',232,283,36,24,15,()=>streak('drone'));add('s_med','➕',262,283,36,24,15,()=>streak('med'));add('s_air','✈',292,283,36,24,15,()=>streak('air'));
add('slot1','',348,282,70,26,10);add('slot2','',408,282,44,26,9,()=>swap());
Object.assign($('stick').style,{left:'calc(20.4vw - 17vh)',right:'auto',top:'calc(70.6vh - 17vh)',bottom:'auto',width:'34vh',height:'34vh',borderRadius:'50%'});
HUDB.push($('stick'));
let sprint=false,chatN=0,armor=100,used={drone:0,med:0,air:0};
function say(x){const t=(save.name||'من')+': '+x;toast(t);if(S.kind==='match'){if(isHost)bc({t:'toast',x:t});else hostConn&&hostConn.send({t:'say',x:t})}}
function swap(){const own=Object.keys(WEAPONS).filter(k=>save.own[k]);if(own.length<2)return toast('اسلحه‌ی دوم را از انبار بخر');equip(own[(own.indexOf(save.cur)+1)%own.length])}
function streak(k){const now=performance.now();if(!canFire()||now<used[k])return toast('هنوز آماده نیست');used[k]=now+(k==='med'?30000:45000);
  if(k==='drone')droneUntil=now+9000;
  else if(k==='med'){if(S.kind==='practice'){players.me.hp=100;players.me.armor=50}else if(isHost)heal(myId);else hostConn.send({t:'heal'})}
  else{const c=eye(),d=aimDir(),l=Math.min(60,cast(c,d,60));c.addScaledVector(d,l);toast('حمله‌ی هوایی!');for(let i=0;i<5;i++)setTimeout(()=>{if(S.screen!=='game')return;const x=c.x+Math.random()*8-4,z=c.z+Math.random()*8-4;boom('nade',V(x,floor(x,c.y+20,z,60)??c.y,z),performance.now())},1200+i*220)}}
function heal(id){const p=players[id];if(p&&p.alive){p.hp=100;p.armor=50;sync()}}
// جلیقه: نصف آسیب را می‌گیرد
const hh_=hostHit;hostHit=(by,tg,dmg)=>{const A=players[by],T=players[tg];if(net.phase!=='play'||!A||!T||!T.alive||!A.alive||T.smoke>Date.now()||(net.mode==='team'&&A.team===T.team))return;
  if(T.armor==null)T.armor=0;const a=Math.min(T.armor,Math.round(dmg/2));T.armor-=a;const lethal=T.hp<=dmg-a;if(lethal)T.armor=0;hh_(by,tg,dmg-a)};
const oh2=onHost;onHost=(c,d)=>{if(d.t==='heal')heal(c.pid);else if(d.t==='say'){const x=String(d.x).slice(0,40);toast(x);conns.forEach(o=>o!==c&&o.open&&o.send({t:'toast',x}))}else oh2(c,d)};
// دویدن و کشیدن روی دکمه‌ی شلیک برای نشانه‌گیری
const mv=move;move=(dt,now)=>mv(sprint&&!me3.st&&joy.dy<-.3?dt*1.5:dt,now);
for(const id of['fire','fire2']){const b=$(id);let p=null;
  b.addEventListener('pointerdown',e=>{p=e;b.setPointerCapture(e.pointerId);if(id==='fire2'){e.preventDefault();au();holding=true;shoot()}});
  b.addEventListener('pointermove',e=>{if(!p||e.pointerId!==p.pointerId)return;me3.yaw-=(e.clientX-p.clientX)*.006/zoom;me3.pitch=Math.max(-1.3,Math.min(1.3,me3.pitch-(e.clientY-p.clientY)*.006/zoom));p=e});
  for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,()=>{p=null;holding=false})}
// مینی‌مپ
let mini=null;
function makeMini(){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const t of TRI)for(let i=0;i<9;i+=3){a=Math.min(a,t[i]);c=Math.max(c,t[i]);b=Math.min(b,t[i+2]);d=Math.max(d,t[i+2])}
  const cv_=document.createElement('canvas');cv_.width=Math.ceil(c-a);cv_.height=Math.ceil(d-b);const x=cv_.getContext('2d');x.strokeStyle='#cfd8e6';
  for(const t of TRI)if(Math.max(t[1],t[4],t[7])-Math.min(t[1],t[4],t[7])>2){x.beginPath();x.moveTo(t[0]-a,t[2]-b);x.lineTo(t[3]-a,t[5]-b);x.lineTo(t[6]-a,t[8]-b);x.stroke()}
  mini={c:cv_,x:a,z:b}}
function arrow(x,y,a,col){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(5,5);ctx.lineTo(-5,5);ctx.fill();ctx.restore()}
function txt(t,x,y,s,col,al){ctx.font='700 '+s*H/323+'px system-ui';ctx.textAlign=al||'center';ctx.fillStyle=col||'#fff';ctx.fillText(t,x*W/700,y*H/323)}
function box(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(x*W/700,y*H/323,w*W/700,h*H/323)}
drawHUD=()=>{const m=me(),e=E_(),now=performance.now(),enemy=id=>!(S.kind==='match'&&net.mode==='team'&&players[id]&&players[id].team===m.team);
  armor=m.armor??0;
  ctx.save();ctx.shadowColor='#000';ctx.shadowBlur=3;
  // امتیاز و زمان
  let us=m.k||0,them=0;for(const id in players)if(id!==myId){const p=players[id];if(net.mode==='team'&&p.team===m.team)us+=p.k||0;else them=net.mode==='team'?them+(p.k||0):Math.max(them,p.k||0)}
  const sec=Math.floor((now-(S.t0||now))/1000);
  box(38,12,100,32,'#0007');txt('★',54,35,22,'#cfe8ff');txt(us,92,24,13,'#3fa9ff');txt(them,135,24,13,'#ff5045','right');box(75,28,Math.min(60,us*3),3,'#3fa9ff');box(75,33,Math.min(60,them*3),3,'#ff5045');
  txt(String(sec/60|0).padStart(2,'0')+':'+String(sec%60).padStart(2,'0'),54,47,10);txt((net.mode==='team'?WIN_TEAM:WIN_FFA)+' امتیاز تا برد',108,47,8);
  // خون و جلیقه
  box(235,306,230,6,'#0008');box(235,306,2.3*m.hp,6,m.hp>35?'#f4f4f4':'#ff5045');box(235,299,230,4,'#0008');box(235,299,2.3*armor,4,'#3fa9ff');txt('❤ '+Math.ceil(m.hp),230,313,9,'#fff','right');txt('🛡 '+Math.round(armor),470,305,9,'#9fd2ff','left');
  $('slot1').dir='ltr';$('slot1').textContent=ammo+' / ∞   '+cur().n;$('slot2').textContent='⇄ سلاح';
  for(const k in used)$('s_'+(k==='med'?'med':k)).style.opacity=now<used[k]?.35:1;
  // مینی‌مپ
  if(!mini)makeMini();const mx=545,my=8,mw=145,mhh=62;box(mx,my,mw,mhh,'#0a1530cc');ctx.save();ctx.beginPath();ctx.rect(mx*W/700,my*H/323,mw*W/700,mhh*H/323);ctx.clip();
  const cx=(mx+mw/2)*W/700,cy=(my+mhh/2)*H/323,k=1.6*H/323;ctx.translate(cx,cy);ctx.rotate(me3.yaw);ctx.drawImage(mini.c,(mini.x-me3.x)*k,(mini.z-me3.z)*k,mini.c.width*k,mini.c.height*k);
  for(const id in others){const o=others[id],en=enemy(id);if(en&&now>droneUntil&&!(o.to.anim==='fire'))continue;arrow((o.x-me3.x)*k,(o.z-me3.z)*k,-o.to.yaw,en?'#ff5045':'#3fa9ff')}
  ctx.restore();arrow(cx,cy,0,'#ffd21f');box(mx,72,mw,11,'#0009');txt('میدان نبرد',mx+mw/2,81,8);
  // اسم بالای سر
  for(const id in others){const o=others[id],en=enemy(id),top=V(o.x,o.y+2,o.z),from=eye(),d=top.clone().sub(from),l=d.length();if(l>60||(en&&cast(from,d.normalize(),l)<l-.5))continue;const v=top.project(WC);if(v.z>1||o.to.anim==='die')continue;
    txt(players[id]?players[id].name:'دشمن '+(+id.slice(3)+1),(v.x+1)*350,(1-v.y)*161.5,9,en?'#ff6a5e':'#6cc4ff')}
  // پیام‌ها
  for(const p of pops){ctx.font='800 15px system-ui';ctx.fillStyle=p.head?'#ff5045':'#fff';ctx.fillText(p.txt,p.x,p.y-(1-p.t)*30)}
  if(banner.t>0)txt(banner.txt||banner.text||'',350,95,14,'#ffd21f');
  if(hitMark>0){ctx.strokeStyle='#fff';ctx.lineWidth=2;for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]]){ctx.beginPath();ctx.moveTo(W/2+a*7,H/2+b*7);ctx.lineTo(W/2+a*15,H/2+b*15);ctx.stroke()}}
  if(hurtFx>0){ctx.fillStyle=`rgba(255,0,0,${hurtFx*.25})`;ctx.fillRect(0,0,W,H)}
  txt('نسخه '+VERSION,8,318,8,'#ffd21f','left');ctx.restore()};
const sg=startGame;startGame=async k=>{used={drone:0,med:0,air:0};sprint=false;if(isHost&&k==='match')Object.values(players).forEach(p=>p.armor=0);await sg(k);if(k==='practice'&&players.me)players.me.armor=0};
const sh3=show;show=n=>{sh3(n);for(const b of HUDB)b.style.display=n==='game'?'block':'none';$('it_drone').style.display='none';holding=false};

const DMG={head:50,torso:20,arm:10,leg:10},CLS={pistol:1,smg:.85,rifle:1.25,shotgun:2,sniper:2.5};
const randomGun=()=>{const k=Object.keys(WEAPONS);return k[Math.random()*k.length|0]};
let drops=[],near=null,owned=save.cur;
function dropGun(p){const m=gunModel(p.w),x=p.x+.5,z=p.z+.3;m.position.set(x,(floor(x,p.y+1.5,z,6)??p.y)+.08,z);m.rotation.z=Math.PI/2;WS.add(m);drops.push({id:p.w,m});if(drops.length>12)WS.remove(drops.shift().m)}
const pick=add('pick','',460,205,110,28,11,()=>{if(!near)return;const d=near,old=save.cur;if(save.own[old])owned=old;WS.remove(d.m);drops=drops.filter(q=>q!==d);equip(d.id);
  const m=gunModel(old);m.position.copy(d.m.position);m.rotation.z=Math.PI/2;WS.add(m);drops.push({id:old,m})});
const hud_=drawHUD;drawHUD=()=>{hud_();near=drops.find(d=>Math.hypot(d.m.position.x-me3.x,d.m.position.z-me3.z)<2&&Math.abs(d.m.position.y-me3.y)<2)||null;
  pick.style.display=near&&S.screen==='game'?'block':'none';if(near)pick.textContent='برداشتن '+WEAPONS[near.id].n};
// اسلحه‌ی برداشته‌شده فقط تا پایان همان بازی می‌ماند
const sg2=startGame;startGame=async k=>{drops.forEach(d=>WS&&WS.remove(d.m));drops=[];await sg2(k)};
const sh4=show;show=n=>{if(n!=='game'&&n!=='pause'&&!save.own[save.cur]){save.cur=save.own[owned]?owned:'p1';persist()}sh4(n);if(n!=='game')pick.style.display='none'};

const CITY={"roads":[[8,[[-117.3,142.1],[-128.6,135.1],[-144.3,99.7],[-155.0,76.3],[-203.3,-55.4],[-263.3,-243.0],[-422.1,-737.5],[-505.5,-868.5],[-637.2,-1131.3],[-689.6,-1225.4],[-829.5,-1343.3],[-918.7,-1379.3],[-1155.9,-1464.4],[-1317.1,-1535.7],[-1458.7,-1613.4],[-1743.2,-1790.6],[-1962.6,-1901.6],[-2184.4,-1983.4],[-2352.1,-2045.6],[-2587.7,-2126.7],[-2713.7,-2169.2],[-2895.9,-2189.2],[-2936.3,-2176.6],[-2967.8,-2159.8],[-3271.0,-1776.5],[-3407.7,-1591.4],[-3410.9,-1496.6],[-3420.5,-1446.9],[-3446.3,-1377.1],[-3464.9,-1315.0],[-3458.8,-1248.3],[-3456.2,-1214.5],[-3462.2,-1132.3],[-3450.0,-1088.6],[-3434.8,-1041.1],[-3434.0,-1025.2],[-3451.7,-978.3],[-3452.7,-914.7]],0],[5,[[142.0,231.1],[140.2,266.8],[138.3,304.0]],0],[18,[[157.8,-80.4],[155.1,-28.1],[152.9,15.1],[150.7,58.7],[148.5,101.2],[146.4,143.0],[142.2,225.9],[142.0,231.1]],1],[5,[[-131.0,43.0],[-125.5,-0.5],[-119.7,-46.5],[-114.4,-88.7],[-110.0,-124.2],[-106.0,-155.7],[-101.9,-188.3],[-97.9,-220.6],[-93.9,-252.0]],0],[14,[[385.7,197.5],[345.2,148.2],[323.9,122.2],[309.3,104.4],[274.2,61.6],[267.2,53.1],[257.8,41.6],[244.6,24.9],[238.1,17.6],[192.9,-37.5],[169.1,-66.6],[157.8,-80.4],[151.2,-88.4],[138.6,-104.8],[134.1,-109.1],[118.2,-128.7],[106.5,-142.4],[76.2,-177.2],[50.6,-211.3],[23.6,-244.0],[-18.0,-294.9]],0],[8,[[19.1,84.8],[-127.6,77.5]],0],[8,[[116.1,-73.1],[11.0,-81.0],[-114.4,-88.7]],0],[8,[[-81.3,337.8],[48.8,351.4]],0],[8,[[50.6,-211.3],[19.2,-213.2],[-97.9,-220.6]],0],[8,[[-16.2,147.8],[-117.3,142.1]],0],[8,[[63.9,177.2],[-29.0,170.8]],0],[8,[[106.5,-142.4],[15.2,-148.1],[-106.0,-155.7]],0],[8,[[1.7,115.9],[-123.0,109.2]],0],[8,[[134.1,-109.1],[13.2,-116.6],[-110.0,-124.2]],0],[8,[[148.5,101.2],[14.9,92.4]],0],[8,[[-77.8,294.3],[52.0,303.7],[124.9,311.1]],0],[8,[[150.7,58.7],[35.3,51.9]],0],[8,[[118.2,-128.7],[132.3,-140.9],[192.0,-192.4],[244.8,-238.0],[305.8,-290.6],[366.0,-342.5],[425.5,-393.9],[486.3,-446.3]],0],[8,[[155.1,-28.1],[89.1,-31.4]],0],[5,[[154.0,228.6],[196.4,231.1],[323.5,240.9]],0],[8,[[61.1,219.5],[63.9,177.2],[66.6,137.2]],0],[8,[[-6.9,131.4],[66.6,137.2],[146.4,143.0]],0],[18,[[227.6,318.3],[218.4,310.3],[167.2,245.5],[154.0,228.6]],1],[8,[[140.2,266.8],[54.8,260.6],[-74.2,251.5]],0],[8,[[152.9,15.1],[61.3,11.7]],0],[8,[[142.2,225.9],[61.1,219.5],[-51.3,210.6]],0],[5,[[339.9,225.5],[313.4,193.5],[223.5,188.0],[156.3,183.9]],0],[8,[[48.8,351.4],[52.0,303.7],[54.8,260.6],[61.1,219.5]],0],[5,[[180.2,281.7],[138.3,304.0],[124.9,311.1],[48.8,351.4],[-40.4,398.7]],0],[18,[[154.0,228.6],[156.3,183.9],[158.6,138.4],[160.7,97.7],[162.9,55.3],[165.0,13.3],[169.1,-66.6]],1],[5,[[-34.5,180.5],[-39.4,179.6],[-65.0,179.4],[-89.2,176.6],[-103.7,167.4],[-117.3,142.1]],0],[3,[[177.6,386.1],[156.5,342.9]],0],[5,[[150.9,387.0],[202.0,448.8],[343.7,626.0]],0],[5,[[-155.0,76.3],[-168.2,88.0],[-186.3,80.2],[-228.1,59.3],[-272.9,25.4],[-334.6,-19.9],[-371.4,-44.3],[-434.6,-82.6]],0],[14,[[-12.4,443.3],[-40.4,398.7],[-81.3,337.8],[-77.8,294.3],[-74.2,251.5],[-51.3,210.6],[-34.5,180.5],[-29.0,170.8],[-16.2,147.8],[-6.9,131.4],[1.7,115.9],[14.9,92.4],[19.1,84.8],[35.3,51.9],[61.3,11.7],[89.1,-31.4],[116.1,-73.1],[138.6,-104.8]],0],[5,[[-93.9,-252.0],[-87.8,-274.5],[-71.4,-287.5],[-18.0,-294.9]],0],[18,[[142.0,231.1],[156.9,250.9],[180.2,281.7],[215.4,326.9]],1],[8,[[-93.9,-252.0],[23.6,-244.0]],0],[8,[[11.0,-81.0],[13.2,-116.6],[15.2,-148.1],[17.2,-180.9],[19.2,-213.2]],0],[6,[[-370.2,634.1],[-314.2,562.4],[-274.7,503.5],[-250.1,458.6],[-245.2,449.7],[-201.6,309.0],[-165.5,206.0],[-150.9,151.2],[-155.0,76.3]],0],[6,[[-155.0,76.3],[-158.6,-87.3],[-160.3,-188.9],[-145.9,-401.0],[-135.0,-826.2],[-125.0,-1224.5],[-109.1,-1670.5],[-81.2,-1836.2],[-71.0,-1885.8],[-29.0,-2087.4],[8.5,-2259.3],[45.5,-2428.0],[151.3,-2796.9],[311.2,-3294.1],[335.6,-3333.9],[423.2,-3476.5],[573.2,-3640.9],[643.5,-3726.6]],0],[6,[[-337.2,608.2],[-324.3,592.3],[-267.3,511.7],[-225.5,425.0],[-158.7,223.5],[-143.5,171.1],[-144.2,111.0],[-144.3,99.7],[-145.1,-114.6],[-132.2,-522.0],[-116.1,-1061.7],[-89.2,-1655.1],[-68.8,-1818.2],[-44.1,-1924.9],[52.6,-2401.1],[126.4,-2650.1],[196.3,-2886.0],[284.9,-3180.5],[317.6,-3285.1],[334.5,-3316.4],[428.1,-3461.5],[479.2,-3524.8],[654.6,-3717.1]],0],[8,[[17.2,-180.9],[-101.9,-188.3]],0],[8,[[35.3,51.9],[-131.0,43.0]],0],[8,[[61.3,11.7],[-125.5,-0.5]],0],[8,[[89.1,-31.4],[-119.7,-46.5]],0],[16,[[-948.2,1303.6],[-885.7,1205.2],[-802.5,1076.1],[-749.7,995.4],[-707.2,930.5],[-640.8,836.6],[-588.0,776.9],[-533.4,737.3],[-448.6,687.9],[-332.2,624.3],[-281.2,599.2],[-237.7,580.1],[-202.4,566.2],[-148.9,541.8],[-18.9,476.4],[0.5,465.8],[90.1,417.7],[150.9,387.0],[178.8,372.6],[190.9,366.4],[228.5,356.5]],0],[8,[[239.0,-85.7],[151.2,-88.4]],0],[8,[[241.2,-136.7],[228.9,-137.1],[132.3,-140.9]],0],[3,[[162.7,339.3],[156.5,342.9]],0],[5,[[-117.3,142.1],[-123.0,109.2],[-127.6,77.5],[-131.0,43.0]],0]],"houses":[[-121.2,146.5,-0.85,-0.527,-0.527,0.85,1,1],[137.2,241.9,-0.05,0.999,-0.999,-0.05,1,2],[135.7,271.6,-0.051,0.999,-0.999,-0.051,2,0],[135.1,283.0,-0.051,0.999,-0.999,-0.051,2,3],[144.4,268.0,-0.051,0.999,0.999,0.051,2,3],[143.9,279.4,-0.051,0.999,0.999,0.051,1,1],[147.0,-80.0,-0.052,0.999,-0.999,-0.052,2,0],[146.4,-68.6,-0.052,0.999,-0.999,-0.052,1,0],[145.8,-57.2,-0.052,0.999,-0.999,-0.052,1,0],[145.2,-45.8,-0.052,0.999,-0.999,-0.052,1,3],[144.1,-23.7,-0.051,0.999,-0.999,-0.051,1,2],[143.5,-12.3,-0.051,0.999,-0.999,-0.051,2,0],[142.9,-0.9,-0.051,0.999,-0.999,-0.051,1,1],[141.8,21.5,-0.05,0.999,-0.999,-0.05,2,2],[141.2,32.9,-0.05,0.999,-0.999,-0.05,1,2],[139.7,63.1,-0.052,0.999,-0.999,-0.052,2,1],[139.1,74.5,-0.052,0.999,-0.999,-0.052,1,0],[138.5,85.9,-0.052,0.999,-0.999,-0.052,2,2],[137.5,105.7,-0.05,0.999,-0.999,-0.05,1,1],[136.9,117.0,-0.05,0.999,-0.999,-0.05,1,0],[135.4,147.4,-0.051,0.999,-0.999,-0.051,1,2],[134.8,158.8,-0.051,0.999,-0.999,-0.051,1,2],[134.2,170.2,-0.051,0.999,-0.999,-0.051,1,1],[133.6,181.6,-0.051,0.999,-0.999,-0.051,1,1],[133.1,193.0,-0.051,0.999,-0.999,-0.051,2,2],[132.5,204.4,-0.051,0.999,-0.999,-0.051,2,2],[-125.9,36.6,0.125,-0.992,0.992,0.125,1,2],[-124.4,25.3,0.125,-0.992,0.992,0.125,1,0],[-123.0,14.0,0.125,-0.992,0.992,0.125,1,2],[-120.4,-6.9,0.125,-0.992,0.992,0.125,1,3],[-118.9,-18.2,0.125,-0.992,0.992,0.125,1,1],[-117.5,-29.5,0.125,-0.992,0.992,0.125,1,1],[-129.6,-2.0,0.125,-0.992,-0.992,-0.125,2,1],[-128.2,-13.3,0.125,-0.992,-0.992,-0.125,1,3],[-126.8,-24.7,0.125,-0.992,-0.992,-0.125,2,2],[-125.4,-36.0,0.125,-0.992,-0.992,-0.125,2,0],[-114.6,-52.9,0.125,-0.992,0.992,0.125,3,2],[-113.1,-64.2,0.125,-0.992,0.992,0.125,2,0],[-123.8,-48.0,0.125,-0.992,-0.992,-0.125,1,2],[-122.4,-59.3,0.125,-0.992,-0.992,-0.125,1,2],[-121.0,-70.7,0.125,-0.992,-0.992,-0.125,1,1],[-109.3,-95.1,0.123,-0.992,0.992,0.123,1,3],[-107.9,-106.4,0.123,-0.992,0.992,0.123,1,3],[-118.5,-90.2,0.123,-0.992,-0.992,-0.123,1,2],[-117.1,-101.5,0.123,-0.992,-0.992,-0.123,1,3],[-115.7,-112.8,0.123,-0.992,-0.992,-0.123,2,3],[-104.9,-130.6,0.126,-0.992,0.992,0.126,2,1],[-114.1,-125.7,0.126,-0.992,-0.992,-0.126,1,1],[-112.7,-137.0,0.126,-0.992,-0.992,-0.126,1,2],[-100.9,-162.1,0.125,-0.992,0.992,0.125,1,2],[-99.4,-173.4,0.125,-0.992,0.992,0.125,2,0],[-110.1,-157.2,0.125,-0.992,-0.992,-0.125,2,0],[-108.7,-168.5,0.125,-0.992,-0.992,-0.125,2,0],[-107.3,-179.9,0.125,-0.992,-0.992,-0.125,2,3],[-96.8,-194.7,0.123,-0.992,0.992,0.123,2,2],[-95.4,-206.0,0.123,-0.992,0.992,0.123,2,3],[-106.0,-189.8,0.123,-0.992,-0.992,-0.123,3,2],[-104.6,-201.1,0.123,-0.992,-0.992,-0.123,2,1],[-92.7,-227.0,0.126,-0.992,0.992,0.126,1,1],[-102.0,-222.1,0.126,-0.992,-0.992,-0.126,1,0],[-100.6,-233.4,0.126,-0.992,-0.992,-0.126,1,3],[157.6,-94.6,-0.609,-0.793,0.793,-0.609,1,1],[140.3,-115.4,-0.63,-0.777,0.777,-0.63,2,3],[120.3,-139.7,-0.649,-0.76,0.76,-0.649,1,2],[110.9,-123.7,-0.649,-0.76,-0.76,0.649,2,1],[112.5,-148.9,-0.657,-0.754,0.754,-0.657,1,2],[105.0,-157.5,-0.657,-0.754,0.754,-0.657,2,3],[97.5,-166.1,-0.657,-0.754,0.754,-0.657,1,2],[90.0,-174.7,-0.657,-0.754,0.754,-0.657,2,1],[82.1,-157.0,-0.657,-0.754,-0.754,0.657,2,2],[82.6,-183.3,-0.6,-0.8,0.8,-0.6,2,0],[75.8,-192.4,-0.6,-0.8,0.8,-0.6,1,0],[68.9,-201.5,-0.6,-0.8,0.8,-0.6,1,1],[68.6,-172.7,-0.6,-0.8,-0.8,0.6,1,2],[61.7,-181.8,-0.6,-0.8,-0.8,0.6,2,1],[54.9,-190.9,-0.6,-0.8,-0.8,0.6,1,0],[56.7,-217.7,-0.637,-0.771,0.771,-0.637,1,2],[49.5,-226.5,-0.637,-0.771,0.771,-0.637,1,1],[42.2,-235.3,-0.637,-0.771,0.771,-0.637,1,2],[27.9,-225.0,-0.637,-0.771,-0.771,0.637,1,3],[29.8,-250.3,-0.633,-0.774,0.774,-0.633,1,0],[22.6,-259.2,-0.633,-0.774,0.774,-0.633,2,0],[15.4,-268.0,-0.633,-0.774,0.774,-0.633,2,2],[8.1,-276.8,-0.633,-0.774,0.774,-0.633,2,0],[0.9,-285.7,-0.633,-0.774,0.774,-0.633,1,2],[1.0,-257.8,-0.633,-0.774,-0.774,0.633,2,2],[-6.2,-266.6,-0.633,-0.774,-0.774,0.633,2,0],[-13.5,-275.4,-0.633,-0.774,-0.774,0.633,1,2],[12.4,78.7,-0.999,-0.05,0.05,-0.999,1,2],[1.0,78.1,-0.999,-0.05,0.05,-0.999,2,2],[-10.4,77.5,-0.999,-0.05,0.05,-0.999,2,1],[-21.8,77.0,-0.999,-0.05,0.05,-0.999,2,3],[-33.1,76.4,-0.999,-0.05,0.05,-0.999,2,0],[-44.5,75.8,-0.999,-0.05,0.05,-0.999,1,2],[-55.9,75.3,-0.999,-0.05,0.05,-0.999,2,1],[-67.3,74.7,-0.999,-0.05,0.05,-0.999,1,3],[-78.7,74.1,-0.999,-0.05,0.05,-0.999,2,2],[-90.1,73.6,-0.999,-0.05,0.05,-0.999,1,1],[-101.5,73.0,-0.999,-0.05,0.05,-0.999,2,2],[-112.8,72.4,-0.999,-0.05,0.05,-0.999,1,3],[1.8,89.7,-0.999,-0.05,-0.05,0.999,1,1],[-9.6,89.2,-0.999,-0.05,-0.05,0.999,2,2],[-20.9,88.6,-0.999,-0.05,-0.05,0.999,2,0],[-32.3,88.0,-0.999,-0.05,-0.05,0.999,1,2],[-43.7,87.5,-0.999,-0.05,-0.05,0.999,1,0],[-55.1,86.9,-0.999,-0.05,-0.05,0.999,2,3],[-66.5,86.3,-0.999,-0.05,-0.05,0.999,3,1],[-77.9,85.8,-0.999,-0.05,-0.05,0.999,1,2],[-89.3,85.2,-0.999,-0.05,-0.05,0.999,1,2],[-100.6,84.6,-0.999,-0.05,-0.05,0.999,1,2],[109.6,-79.4,-0.997,-0.075,0.075,-0.997,1,0],[98.2,-80.3,-0.997,-0.075,0.075,-0.997,2,3],[86.8,-81.1,-0.997,-0.075,0.075,-0.997,1,1],[75.5,-82.0,-0.997,-0.075,0.075,-0.997,1,3],[64.1,-82.8,-0.997,-0.075,0.075,-0.997,2,1],[52.7,-83.7,-0.997,-0.075,0.075,-0.997,2,0],[41.3,-84.5,-0.997,-0.075,0.075,-0.997,1,0],[30.0,-85.4,-0.997,-0.075,0.075,-0.997,1,0],[96.7,-68.7,-0.997,-0.075,-0.075,0.997,1,0],[85.4,-69.6,-0.997,-0.075,-0.075,0.997,1,1],[74.0,-70.4,-0.997,-0.075,-0.075,0.997,1,1],[62.6,-71.3,-0.997,-0.075,-0.075,0.997,2,0],[51.2,-72.2,-0.997,-0.075,-0.075,0.997,1,3],[39.9,-73.0,-0.997,-0.075,-0.075,0.997,2,1],[28.5,-73.9,-0.997,-0.075,-0.075,0.997,2,2],[6.4,-87.1,-0.998,-0.061,0.061,-0.998,2,0],[-5.0,-87.8,-0.998,-0.061,0.061,-0.998,1,0],[-16.4,-88.5,-0.998,-0.061,0.061,-0.998,2,2],[-27.8,-89.2,-0.998,-0.061,0.061,-0.998,2,3],[-39.1,-89.9,-0.998,-0.061,0.061,-0.998,2,1],[-50.5,-90.6,-0.998,-0.061,0.061,-0.998,2,3],[-61.9,-91.3,-0.998,-0.061,0.061,-0.998,1,1],[-73.3,-92.0,-0.998,-0.061,0.061,-0.998,1,1],[-84.7,-92.7,-0.998,-0.061,0.061,-0.998,2,3],[9.6,-75.3,-0.998,-0.061,-0.061,0.998,1,3],[-1.7,-76.0,-0.998,-0.061,-0.061,0.998,2,3],[-13.1,-76.7,-0.998,-0.061,-0.061,0.998,2,0],[-24.5,-77.4,-0.998,-0.061,-0.061,0.998,1,1],[-35.9,-78.1,-0.998,-0.061,-0.061,0.998,1,3],[-47.2,-78.8,-0.998,-0.061,-0.061,0.998,1,3],[-58.6,-79.5,-0.998,-0.061,-0.061,0.998,1,1],[-70.0,-80.2,-0.998,-0.061,-0.061,0.998,1,3],[-81.4,-80.9,-0.998,-0.061,-0.061,0.998,1,1],[-57.0,346.2,0.995,0.104,-0.104,0.995,1,3],[-45.7,347.4,0.995,0.104,-0.104,0.995,2,1],[-34.4,348.5,0.995,0.104,-0.104,0.995,1,0],[-23.0,349.7,0.995,0.104,-0.104,0.995,1,0],[-11.7,350.9,0.995,0.104,-0.104,0.995,1,2],[-0.3,352.1,0.995,0.104,-0.104,0.995,1,2],[-71.7,333.0,0.995,0.104,0.104,-0.995,2,1],[-60.4,334.2,0.995,0.104,0.104,-0.995,3,1],[-49.1,335.3,0.995,0.104,0.104,-0.995,1,1],[-37.7,336.5,0.995,0.104,0.104,-0.995,2,3],[-26.4,337.7,0.995,0.104,0.104,-0.995,2,2],[-15.1,338.9,0.995,0.104,0.104,-0.995,2,1],[-3.7,340.1,0.995,0.104,0.104,-0.995,1,2],[7.6,341.3,0.995,0.104,0.104,-0.995,2,0],[19.0,342.4,0.995,0.104,0.104,-0.995,2,2],[30.3,343.6,0.995,0.104,0.104,-0.995,1,0],[43.3,-205.9,-0.998,-0.06,-0.06,0.998,1,3],[10.6,-219.6,-0.998,-0.063,0.063,-0.998,2,0],[-0.8,-220.3,-0.998,-0.063,0.063,-0.998,2,3],[-12.2,-221.0,-0.998,-0.063,0.063,-0.998,1,3],[-23.5,-221.7,-0.998,-0.063,0.063,-0.998,1,0],[-34.9,-222.4,-0.998,-0.063,0.063,-0.998,2,3],[-46.3,-223.2,-0.998,-0.063,0.063,-0.998,3,1],[-57.7,-223.9,-0.998,-0.063,0.063,-0.998,2,1],[-69.1,-224.6,-0.998,-0.063,0.063,-0.998,1,2],[13.8,-207.7,-0.998,-0.063,-0.063,0.998,1,2],[2.5,-208.4,-0.998,-0.063,-0.063,0.998,2,3],[-8.9,-209.2,-0.998,-0.063,-0.063,0.998,1,2],[-20.3,-209.9,-0.998,-0.063,-0.063,0.998,2,3],[-31.7,-210.6,-0.998,-0.063,-0.063,0.998,1,1],[-43.0,-211.3,-0.998,-0.063,-0.063,0.998,2,2],[-54.4,-212.0,-0.998,-0.063,-0.063,0.998,1,2],[-65.8,-212.8,-0.998,-0.063,-0.063,0.998,3,3],[-22.9,141.6,-0.998,-0.056,0.056,-0.998,3,3],[-34.2,141.0,-0.998,-0.056,0.056,-0.998,3,0],[-45.6,140.3,-0.998,-0.056,0.056,-0.998,1,2],[-57.0,139.7,-0.998,-0.056,0.056,-0.998,1,1],[-68.4,139.0,-0.998,-0.056,0.056,-0.998,1,0],[-79.8,138.4,-0.998,-0.056,0.056,-0.998,1,3],[-91.2,137.8,-0.998,-0.056,0.056,-0.998,1,1],[-102.5,137.1,-0.998,-0.056,0.056,-0.998,1,2],[-33.5,152.6,-0.998,-0.056,-0.056,0.998,3,0],[-44.9,152.0,-0.998,-0.056,-0.056,0.998,1,1],[-56.3,151.4,-0.998,-0.056,-0.056,0.998,2,3],[-67.6,150.7,-0.998,-0.056,-0.056,0.998,2,3],[-79.0,150.1,-0.998,-0.056,-0.056,0.998,1,3],[-90.4,149.4,-0.998,-0.056,-0.056,0.998,1,3],[59.3,171.1,-0.998,-0.069,0.069,-0.998,2,1],[47.9,170.3,-0.998,-0.069,0.069,-0.998,1,0],[36.6,169.5,-0.998,-0.069,0.069,-0.998,1,1],[25.2,168.7,-0.998,-0.069,0.069,-0.998,1,1],[13.8,167.9,-0.998,-0.069,0.069,-0.998,1,0],[2.4,167.2,-0.998,-0.069,0.069,-0.998,1,2],[56.5,182.5,-0.998,-0.069,-0.069,0.998,1,0],[45.1,181.7,-0.998,-0.069,-0.069,0.998,2,3],[33.8,180.9,-0.998,-0.069,-0.069,0.998,1,3],[22.4,180.2,-0.998,-0.069,-0.069,0.998,1,1],[11.0,179.4,-0.998,-0.069,-0.069,0.998,2,0],[-0.3,178.6,-0.998,-0.069,-0.069,0.998,2,1],[-11.7,177.8,-0.998,-0.069,-0.069,0.998,2,1],[65.9,-150.7,-0.998,-0.062,0.062,-0.998,1,2],[54.6,-151.5,-0.998,-0.062,0.062,-0.998,1,3],[43.2,-152.2,-0.998,-0.062,0.062,-0.998,1,3],[31.8,-152.9,-0.998,-0.062,0.062,-0.998,3,0],[99.2,-137.0,-0.998,-0.062,-0.062,0.998,1,0],[87.8,-137.8,-0.998,-0.062,-0.062,0.998,1,0],[76.4,-138.5,-0.998,-0.062,-0.062,0.998,3,0],[65.0,-139.2,-0.998,-0.062,-0.062,0.998,1,3],[53.6,-139.9,-0.998,-0.062,-0.062,0.998,2,2],[42.3,-140.6,-0.998,-0.062,-0.062,0.998,2,1],[30.9,-141.3,-0.998,-0.062,-0.062,0.998,2,0],[10.6,-154.2,-0.998,-0.063,0.063,-0.998,2,2],[-0.8,-154.9,-0.998,-0.063,0.063,-0.998,1,0],[-12.2,-155.6,-0.998,-0.063,0.063,-0.998,3,0],[-23.6,-156.3,-0.998,-0.063,0.063,-0.998,3,2],[-34.9,-157.1,-0.998,-0.063,0.063,-0.998,2,2],[-46.3,-157.8,-0.998,-0.063,0.063,-0.998,2,0],[-57.7,-158.5,-0.998,-0.063,0.063,-0.998,1,0],[-69.1,-159.2,-0.998,-0.063,0.063,-0.998,3,3],[9.8,-142.6,-0.998,-0.063,-0.063,0.998,2,3],[-1.5,-143.3,-0.998,-0.063,-0.063,0.998,1,1],[-12.9,-144.1,-0.998,-0.063,-0.063,0.998,2,2],[-24.3,-144.8,-0.998,-0.063,-0.063,0.998,1,3],[-35.7,-145.5,-0.998,-0.063,-0.063,0.998,1,1],[-47.0,-146.2,-0.998,-0.063,-0.063,0.998,2,3],[-58.4,-146.9,-0.998,-0.063,-0.063,0.998,2,3],[-69.8,-147.6,-0.998,-0.063,-0.063,0.998,2,0],[-81.2,-148.3,-0.998,-0.063,-0.063,0.998,1,0],[120.8,-104.1,-0.998,-0.062,-0.062,0.998,2,0],[109.4,-104.8,-0.998,-0.062,-0.062,0.998,1,2],[98.0,-105.5,-0.998,-0.062,-0.062,0.998,2,3],[86.6,-106.2,-0.998,-0.062,-0.062,0.998,2,3],[75.3,-106.9,-0.998,-0.062,-0.062,0.998,2,3],[63.9,-107.6,-0.998,-0.062,-0.062,0.998,1,0],[52.5,-108.4,-0.998,-0.062,-0.062,0.998,2,1],[41.1,-109.1,-0.998,-0.062,-0.062,0.998,2,2],[29.7,-109.8,-0.998,-0.062,-0.062,0.998,2,3],[7.9,-111.1,-0.998,-0.062,-0.062,0.998,2,3],[-3.5,-111.8,-0.998,-0.062,-0.062,0.998,1,0],[-14.9,-112.5,-0.998,-0.062,-0.062,0.998,2,1],[-26.3,-113.2,-0.998,-0.062,-0.062,0.998,1,2],[-37.7,-113.9,-0.998,-0.062,-0.062,0.998,1,1],[-49.0,-114.6,-0.998,-0.062,-0.062,0.998,2,1],[-60.4,-115.3,-0.998,-0.062,-0.062,0.998,1,1],[-71.8,-116.0,-0.998,-0.062,-0.062,0.998,1,2],[-83.2,-116.7,-0.998,-0.062,-0.062,0.998,2,3],[123.9,93.8,-0.998,-0.066,0.066,-0.998,1,2],[112.6,93.0,-0.998,-0.066,0.066,-0.998,2,2],[101.2,92.3,-0.998,-0.066,0.066,-0.998,1,0],[89.8,91.5,-0.998,-0.066,0.066,-0.998,1,1],[78.4,90.8,-0.998,-0.066,0.066,-0.998,1,0],[67.1,90.0,-0.998,-0.066,0.066,-0.998,1,2],[55.7,89.3,-0.998,-0.066,0.066,-0.998,1,0],[44.3,88.5,-0.998,-0.066,0.066,-0.998,1,0],[125.2,105.5,-0.998,-0.066,-0.066,0.998,1,3],[113.8,104.7,-0.998,-0.066,-0.066,0.998,2,3],[102.4,104.0,-0.998,-0.066,-0.066,0.998,2,0],[91.0,103.2,-0.998,-0.066,-0.066,0.998,2,1],[79.7,102.5,-0.998,-0.066,-0.066,0.998,1,3],[68.3,101.7,-0.998,-0.066,-0.066,0.998,2,2],[56.9,101.0,-0.998,-0.066,-0.066,0.998,3,2],[45.5,100.2,-0.998,-0.066,-0.066,0.998,2,1],[34.2,99.5,-0.998,-0.066,-0.066,0.998,2,1],[-69.2,300.7,0.997,0.072,-0.072,0.997,1,0],[-57.9,301.6,0.997,0.072,-0.072,0.997,2,0],[-46.5,302.4,0.997,0.072,-0.072,0.997,1,2],[-35.1,303.2,0.997,0.072,-0.072,0.997,1,3],[-23.8,304.0,0.997,0.072,-0.072,0.997,1,2],[-12.4,304.9,0.997,0.072,-0.072,0.997,1,3],[-1.0,305.7,0.997,0.072,-0.072,0.997,2,3],[10.3,306.5,0.997,0.072,-0.072,0.997,1,3],[21.7,307.3,0.997,0.072,-0.072,0.997,2,1],[33.1,308.1,0.997,0.072,-0.072,0.997,1,2],[-68.4,289.2,0.997,0.072,0.072,-0.997,2,2],[-57.0,290.0,0.997,0.072,0.072,-0.997,1,2],[-45.7,290.8,0.997,0.072,0.072,-0.997,1,1],[-34.3,291.6,0.997,0.072,0.072,-0.997,2,3],[-22.9,292.5,0.997,0.072,0.072,-0.997,2,0],[-11.6,293.3,0.997,0.072,0.072,-0.997,2,1],[-0.2,294.1,0.997,0.072,0.072,-0.997,1,1],[11.2,294.9,0.997,0.072,0.072,-0.997,1,2],[22.6,295.8,0.997,0.072,0.072,-0.997,2,2],[33.9,296.6,0.997,0.072,0.072,-0.997,2,1],[58.4,310.2,0.995,0.101,-0.101,0.995,1,2],[69.7,311.3,0.995,0.101,-0.101,0.995,2,0],[81.1,312.5,0.995,0.101,-0.101,0.995,1,0],[57.6,298.4,0.995,0.101,0.101,-0.995,2,3],[68.9,299.6,0.995,0.101,0.101,-0.995,2,1],[80.2,300.7,0.995,0.101,0.101,-0.995,2,2],[91.6,301.9,0.995,0.101,0.101,-0.995,1,2],[102.9,303.0,0.995,0.101,0.101,-0.995,2,2],[114.3,304.2,0.995,0.101,0.101,-0.995,1,1],[128.1,51.6,-0.998,-0.059,0.059,-0.998,1,2],[116.7,50.9,-0.998,-0.059,0.059,-0.998,2,0],[105.3,50.2,-0.998,-0.059,0.059,-0.998,2,0],[93.9,49.5,-0.998,-0.059,0.059,-0.998,1,0],[82.6,48.9,-0.998,-0.059,0.059,-0.998,1,2],[71.2,48.2,-0.998,-0.059,0.059,-0.998,1,0],[127.4,63.1,-0.998,-0.059,-0.059,0.998,2,1],[116.0,62.5,-0.998,-0.059,-0.059,0.998,1,1],[104.6,61.8,-0.998,-0.059,-0.059,0.998,1,3],[93.3,61.1,-0.998,-0.059,-0.059,0.998,1,0],[81.9,60.5,-0.998,-0.059,-0.059,0.998,2,0],[70.5,59.8,-0.998,-0.059,-0.059,0.998,2,1],[59.1,59.1,-0.998,-0.059,-0.059,0.998,2,3],[156.5,-154.1,0.757,-0.653,0.653,0.757,2,1],[130.8,-147.3,0.757,-0.653,-0.653,-0.757,2,2],[139.4,-154.7,0.757,-0.653,-0.653,-0.757,2,3],[148.0,-162.1,0.757,-0.653,-0.653,-0.757,2,1],[156.7,-169.6,0.757,-0.653,-0.653,-0.757,2,3],[165.3,-177.0,0.757,-0.653,-0.653,-0.757,1,1],[132.4,-35.0,-0.999,-0.05,0.05,-0.999,2,2],[121.0,-35.6,-0.999,-0.05,0.05,-0.999,2,2],[129.8,-23.6,-0.999,-0.05,-0.05,0.999,1,1],[118.5,-24.1,-0.999,-0.05,-0.05,0.999,2,2],[107.1,-24.7,-0.999,-0.05,-0.05,0.999,2,3],[67.2,214.9,0.066,-0.998,0.998,0.066,2,3],[68.0,203.5,0.066,-0.998,0.998,0.066,1,3],[68.7,192.1,0.066,-0.998,0.998,0.066,1,2],[55.8,212.1,0.066,-0.998,-0.998,-0.066,2,2],[69.8,176.6,0.067,-0.998,0.998,0.067,2,3],[70.5,165.2,0.067,-0.998,0.998,0.067,3,3],[71.3,153.8,0.067,-0.998,0.998,0.067,3,0],[59.4,157.9,0.067,-0.998,-0.998,-0.067,1,2],[-2.4,137.6,0.997,0.079,-0.079,0.997,2,1],[9.0,138.5,0.997,0.079,-0.079,0.997,1,3],[20.4,139.4,0.997,0.079,-0.079,0.997,1,2],[31.7,140.3,0.997,0.079,-0.079,0.997,1,3],[10.5,127.0,0.997,0.079,0.079,-0.997,2,3],[21.9,127.9,0.997,0.079,0.079,-0.997,1,0],[33.2,128.7,0.997,0.079,0.079,-0.997,2,1],[44.6,129.6,0.997,0.079,0.079,-0.997,2,0],[56.0,130.5,0.997,0.079,0.079,-0.997,2,3],[85.1,144.4,0.997,0.072,-0.072,0.997,2,2],[96.5,145.2,0.997,0.072,-0.072,0.997,1,2],[107.9,146.0,0.997,0.072,-0.072,0.997,2,0],[68.0,131.5,0.997,0.072,0.072,-0.997,1,2],[79.4,132.3,0.997,0.072,0.072,-0.997,2,3],[90.8,133.1,0.997,0.072,0.072,-0.997,2,1],[102.1,134.0,0.997,0.072,0.072,-0.997,2,3],[113.5,134.8,0.997,0.072,0.072,-0.997,2,0],[123.7,259.8,-0.997,-0.072,0.072,-0.997,1,1],[112.3,259.0,-0.997,-0.072,0.072,-0.997,1,1],[100.9,258.1,-0.997,-0.072,0.072,-0.997,2,0],[89.6,257.3,-0.997,-0.072,0.072,-0.997,2,2],[78.2,256.5,-0.997,-0.072,0.072,-0.997,1,1],[122.8,271.4,-0.997,-0.072,-0.072,0.997,2,0],[111.5,270.5,-0.997,-0.072,-0.072,0.997,2,1],[100.1,269.7,-0.997,-0.072,-0.072,0.997,1,3],[88.7,268.9,-0.997,-0.072,-0.072,0.997,2,2],[77.3,268.1,-0.997,-0.072,-0.072,0.997,2,0],[50.2,254.5,-0.998,-0.07,0.07,-0.998,2,1],[38.8,253.7,-0.998,-0.07,0.07,-0.998,2,1],[27.5,252.9,-0.998,-0.07,0.07,-0.998,1,0],[16.1,252.1,-0.998,-0.07,0.07,-0.998,2,1],[4.7,251.3,-0.998,-0.07,0.07,-0.998,2,0],[-6.6,250.5,-0.998,-0.07,0.07,-0.998,1,2],[-18.0,249.6,-0.998,-0.07,0.07,-0.998,1,0],[-29.4,248.8,-0.998,-0.07,0.07,-0.998,1,0],[-40.8,248.0,-0.998,-0.07,0.07,-0.998,2,2],[49.4,266.0,-0.998,-0.07,-0.07,0.998,2,0],[38.0,265.2,-0.998,-0.07,-0.07,0.998,1,2],[26.7,264.4,-0.998,-0.07,-0.07,0.998,1,1],[15.3,263.6,-0.998,-0.07,-0.07,0.998,1,1],[3.9,262.8,-0.998,-0.07,-0.07,0.998,1,3],[-7.5,262.0,-0.998,-0.07,-0.07,0.998,2,1],[-18.8,261.2,-0.998,-0.07,-0.07,0.998,1,0],[-30.2,260.4,-0.998,-0.07,-0.07,0.998,2,2],[-41.6,259.6,-0.998,-0.07,-0.07,0.998,2,0],[-52.9,258.8,-0.998,-0.07,-0.07,0.998,2,1],[130.1,8.5,-0.999,-0.037,0.037,-0.999,1,3],[118.7,8.0,-0.999,-0.037,0.037,-0.999,2,1],[107.3,7.6,-0.999,-0.037,0.037,-0.999,1,1],[96.0,7.2,-0.999,-0.037,0.037,-0.999,1,2],[127.7,20.0,-0.999,-0.037,-0.037,0.999,1,3],[116.3,19.5,-0.999,-0.037,-0.037,0.999,2,0],[104.9,19.1,-0.999,-0.037,-0.037,0.999,1,3],[93.5,18.7,-0.999,-0.037,-0.037,0.999,1,1],[82.1,18.3,-0.999,-0.037,-0.037,0.999,1,1],[117.7,218.2,-0.997,-0.079,0.079,-0.997,2,2],[106.4,217.3,-0.997,-0.079,0.079,-0.997,1,3],[95.0,216.4,-0.997,-0.079,0.079,-0.997,1,2],[124.8,230.3,-0.997,-0.079,-0.079,0.997,1,3],[113.4,229.4,-0.997,-0.079,-0.079,0.997,1,2],[102.1,228.6,-0.997,-0.079,-0.079,0.997,1,1],[90.7,227.7,-0.997,-0.079,-0.079,0.997,1,3],[79.3,226.8,-0.997,-0.079,-0.079,0.997,1,0],[42.6,212.2,-0.997,-0.079,0.079,-0.997,1,3],[31.3,211.3,-0.997,-0.079,0.079,-0.997,1,0],[19.9,210.4,-0.997,-0.079,0.079,-0.997,2,2],[8.5,209.5,-0.997,-0.079,0.079,-0.997,2,0],[-2.8,208.6,-0.997,-0.079,0.079,-0.997,2,2],[-14.2,207.7,-0.997,-0.079,0.079,-0.997,2,1],[53.7,224.7,-0.997,-0.079,-0.079,0.997,2,0],[42.3,223.8,-0.997,-0.079,-0.079,0.997,1,1],[30.9,222.9,-0.997,-0.079,-0.079,0.997,2,0],[19.6,222.0,-0.997,-0.079,-0.079,0.997,1,0],[8.2,221.1,-0.997,-0.079,-0.079,0.997,2,1],[-3.2,220.2,-0.997,-0.079,-0.079,0.997,3,1],[-14.5,219.3,-0.997,-0.079,-0.079,0.997,2,0],[-25.9,218.4,-0.997,-0.079,-0.079,0.997,1,3],[-37.3,217.5,-0.997,-0.079,-0.079,0.997,1,1],[55.7,334.8,0.067,-0.998,0.998,0.067,2,3],[44.3,332.1,0.067,-0.998,-0.998,-0.067,1,3],[161.9,296.3,-0.883,0.47,0.47,0.883,2,2],[151.9,301.7,-0.883,0.47,0.47,0.883,1,1],[139.4,308.3,-0.884,0.468,0.468,0.884,1,1],[126.0,315.4,-0.884,0.468,0.468,0.884,1,0],[116.0,320.7,-0.884,0.468,0.468,0.884,3,3],[105.9,326.0,-0.884,0.468,0.468,0.884,1,2],[95.8,331.4,-0.884,0.468,0.468,0.884,2,2],[85.7,336.7,-0.884,0.468,0.468,0.884,2,3],[75.7,342.0,-0.884,0.468,0.468,0.884,2,0],[65.6,347.4,-0.884,0.468,0.468,0.884,1,1],[-3.6,374.3,-0.883,0.468,-0.468,-0.883,3,2],[-13.6,379.6,-0.883,0.468,-0.468,-0.883,1,2],[-23.7,385.0,-0.883,0.468,-0.468,-0.883,1,3],[49.9,355.7,-0.883,0.468,0.468,0.883,2,2],[39.9,361.0,-0.883,0.468,0.468,0.883,2,0],[29.8,366.3,-0.883,0.468,0.468,0.883,2,1],[19.7,371.7,-0.883,0.468,0.468,0.883,1,2],[9.6,377.0,-0.883,0.468,0.468,0.883,1,0],[-0.4,382.4,-0.883,0.468,0.468,0.883,1,0],[-10.5,387.7,-0.883,0.468,0.468,0.883,1,2],[-20.6,393.1,-0.883,0.468,0.468,0.883,1,3],[-42.4,175.3,-1.0,-0.008,0.008,-1.0,2,2],[-51.8,175.2,-1.0,-0.008,0.008,-1.0,2,0],[-52.4,183.8,-1.0,-0.008,-0.008,1.0,2,1],[-65.5,175.0,-0.993,-0.115,0.115,-0.993,2,0],[-76.8,173.7,-0.993,-0.115,0.115,-0.993,2,3],[-66.5,183.6,-0.993,-0.115,-0.115,0.993,1,1],[-77.8,182.2,-0.993,-0.115,-0.115,0.993,2,0],[-92.3,179.7,-0.844,-0.536,-0.536,0.844,2,1],[-108.0,168.6,-0.473,-0.881,-0.881,0.473,1,0],[165.4,368.7,-0.439,-0.899,-0.899,0.439,3,2],[160.4,358.4,-0.439,-0.899,-0.899,0.439,2,1],[153.3,396.7,0.637,0.771,-0.771,0.637,2,2],[-161.6,76.4,-0.748,0.663,-0.663,-0.748,2,0],[-42.6,379.7,-0.558,-0.83,0.83,-0.558,2,0],[-49.4,401.1,-0.558,-0.83,-0.83,0.558,1,0],[-55.7,391.7,-0.558,-0.83,-0.83,0.558,1,1],[-62.1,382.2,-0.558,-0.83,-0.83,0.558,1,2],[-68.4,372.7,-0.558,-0.83,-0.83,0.558,1,0],[-74.8,363.3,-0.558,-0.83,-0.83,0.558,2,0],[-81.2,353.8,-0.558,-0.83,-0.83,0.558,1,0],[-90.0,336.1,0.08,-0.997,-0.997,-0.08,1,3],[-89.1,324.7,0.08,-0.997,-0.997,-0.08,1,1],[-88.2,313.4,0.08,-0.997,-0.997,-0.08,1,1],[-86.5,292.6,0.084,-0.996,-0.996,-0.084,1,2],[-85.5,281.2,0.084,-0.996,-0.996,-0.084,2,1],[-84.6,269.8,0.084,-0.996,-0.996,-0.084,1,2],[-81.4,246.3,0.489,-0.873,-0.873,-0.489,1,2],[-75.8,236.4,0.489,-0.873,-0.873,-0.489,2,3],[-70.3,226.4,0.489,-0.873,-0.873,-0.489,1,3],[-64.7,216.5,0.489,-0.873,-0.873,-0.489,1,0],[28.5,46.3,0.543,-0.84,-0.84,-0.543,2,1],[34.6,36.7,0.543,-0.84,-0.84,-0.543,2,3],[54.4,6.1,0.542,-0.84,-0.84,-0.542,1,3],[60.6,-3.5,0.542,-0.84,-0.84,-0.542,1,0],[66.8,-13.1,0.542,-0.84,-0.84,-0.542,1,2],[114.4,-54.3,0.544,-0.839,0.839,0.544,2,2],[82.3,-37.0,0.544,-0.839,-0.839,-0.544,2,1],[-87.4,-259.6,0.262,-0.965,0.965,0.262,2,3],[-97.8,-254.1,0.262,-0.965,-0.965,-0.262,2,2],[-94.8,-265.1,0.262,-0.965,-0.965,-0.262,1,1],[-79.6,-275.5,0.784,-0.621,0.621,0.784,1,1],[-89.7,-278.5,0.784,-0.621,-0.621,-0.784,2,0],[-65.9,-283.9,0.991,-0.137,0.137,0.991,2,3],[-54.6,-285.5,0.991,-0.137,0.137,0.991,1,3],[-43.3,-287.1,0.991,-0.137,0.137,0.991,2,2],[-71.0,-291.9,0.991,-0.137,-0.137,-0.991,2,2],[-59.7,-293.5,0.991,-0.137,-0.137,-0.991,1,3],[-48.4,-295.0,0.991,-0.137,-0.137,-0.991,2,3],[-37.1,-296.6,0.991,-0.137,-0.137,-0.991,1,2],[-70.6,-256.2,0.998,0.068,0.068,-0.998,1,1],[-59.2,-255.4,0.998,0.068,0.068,-0.998,1,2],[-47.8,-254.7,0.998,0.068,0.068,-0.998,2,2]]};
// ===== شهر ساخته‌شده از فایل OSM =====
let BUF={},cars=[],car=null;
const tex=(base,draw)=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,64,64);if(draw)draw(x);for(let i=0;i<300;i++){x.fillStyle=i%2?'#0001':'#fff1';x.fillRect(Math.random()*64,Math.random()*64,2,2)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
const brick=col=>tex(col,x=>{x.fillStyle='#d9cdb8';for(let y=0;y<64;y+=8){x.fillRect(0,y,64,1);for(let i=(y/8%2)*8;i<64;i+=16)x.fillRect(i,y,1,8)}});
function quad(mat,p,solid=true){const k=mat+'|'+Math.floor(p[0][0]/90)+'|'+Math.floor(p[0][2]/90),b=BUF[k]||(BUF[k]={mat,p:[],u:[]});
  const top=Math.abs(p[0][1]-p[2][1])<.01,len=Math.hypot(p[1][0]-p[0][0],p[1][2]-p[0][2]);
  const uv=mat.startsWith('d_')?[[0,0],[1,0],[1,1],[0,1]]:top?p.map(q=>[q[0]/4,q[2]/4]):[[0,p[0][1]/2],[len/2,p[1][1]/2],[len/2,p[2][1]/2],[0,p[3][1]/2]];
  for(const t of[[0,1,2],[0,2,3]]){for(const i of t){b.p.push(...p[i]);b.u.push(...uv[i])}if(solid)addTri([...p[t[0]],...p[t[1]],...p[t[2]]])}}
// جعبه در مختصات محلی: u در امتداد خیابان، v به سمت عمق
function block(F,mat,u0,u1,y0,y1,v0,v1,solid=true){const P=(u,y,v)=>[F[0]+F[2]*u+F[4]*v,y,F[1]+F[3]*u+F[5]*v];
  for(const[a,b,c,d]of[[u0,v0,u1,v0],[u1,v0,u1,v1],[u1,v1,u0,v1],[u0,v1,u0,v0]])quad(mat,[P(a,y0,b),P(c,y0,d),P(c,y1,d),P(a,y1,b)],solid);
  quad(mat,[P(u0,y1,v0),P(u1,y1,v0),P(u1,y1,v1),P(u0,y1,v1)],solid)}
function house(F){const n=F[6],m='w'+F[7],W=9,D=11,H=3;
  block(F,'floor',0,W,0,.06,0,D);
  for(let k=0;k<n;k++){const y=k*H,top=y+H,door=k===0;
    // نمای جلو با در و پنجره‌ی باز
    const holes=door?(F[7]===2?[[1.7,3.1,0,2.3]]:[[1.7,3.1,0,2.3],[5,7.4,1,2.3]]):[[1.4,3.6,1,2.3],[5.4,7.6,1,2.3]];let u=0;
    for(const[a,b,lo,hi]of holes){block(F,m,u,a,y,top,0,.2);if(lo)block(F,m,a,b,y,y+lo,0,.2);block(F,m,a,b,y+hi,top,0,.2);block(F,'frame',a-.08,b+.08,y+hi,y+hi+.12,-.08,0,false);if(lo)block(F,'frame',a-.08,b+.08,y+lo-.1,y+lo,-.12,0,false);u=b}
    block(F,m,u,W,y,top,0,.2);
    if(door){block(F,'d_door',3.12,3.17,0,2.3,-1,0,false);if(F[7]===2)block(F,'d_gate',4.3,8.4,0,2.5,-.05,0,false)}
    if(F[7]===1){block(F,'steel',0,W,top-.22,top,-.04,0,false);for(const a of[0,W-.14])block(F,'steel',a,a+.14,y,top,-.05,0,false)}
    for(const[a,b,lo,hi]of holes)if(lo){block(F,'white',(a+b)/2-.04,(a+b)/2+.04,y+lo,y+hi,.05,.1,false);block(F,'white',a,b,y+hi-.45,y+hi-.39,.05,.1,false)}block(F,m,0,W,y,top,D-.2,D);block(F,m,0,.2,y,top,.2,D-.2);block(F,m,W-.2,W,y,top,.2,D-.2);
    for(const a of[1.5,5.5])block(F,'d_win',a,a+1.8,y+1,y+2.3,D,D+.04,false);
    // پله و سقف دارای بازشو
    const left=k%2===0,s0=left?.2:W-1.6,s1=s0+1.4;
    for(let i=0;i<12;i++)block(F,'frame',s0,s1,y+i*.25,y+(i+1)*.25,3+i*.35,3.35+i*.35);
    block(F,'floor',0,W,top-.15,top,0,3);block(F,'floor',0,W,top-.15,top,7.2,D);block(F,'floor',left?s1:0,left?W:s0,top-.15,top,3,7.2)}
  const R=n*H;if(F[7]===3)block(F,'eave',-.2,W+.2,R-.05,R+.35,-.45,0,false);for(const[a,b,c,d]of[[0,W,0,.2],[0,W,D-.2,D],[0,.2,.2,D-.2],[W-.2,W,.2,D-.2]])block(F,m,a,b,R,R+1.15,c,d);
  block(F,'metal',5.5,7,R,R+.8,8.5,10,false)}
function segD(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}
const onRoad=(q,m,ri)=>CITY.roads.some(([w,p],j)=>j!==ri&&p.some((a,i)=>i&&segD(q[0],q[2],p[i-1],a)<w/2+m));
function buildCity(){const free=[];
  quad('ground',[[-200,-.02,-440],[200,-.02,-440],[200,-.02,440],[-200,-.02,440]]);
  CITY.roads.forEach(([w,p,blv],ri)=>{let run=0;for(let s=0;s<p.length-1;s++){const[a,b]=[p[s],p[s+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.5)continue;
    const F=[a[0],a[1],(b[0]-a[0])/l,(b[1]-a[1])/l,-(b[1]-a[1])/l,(b[0]-a[0])/l],y=.01+(ri%9)*.003,P=(u,v,h=y)=>[F[0]+F[2]*u+F[4]*v,h,F[1]+F[3]*u+F[5]*v];
    quad('asphalt',[P(-1,-w/2),P(l+1,-w/2),P(l+1,w/2),P(-1,w/2)],false);
    for(let u=1;u<l-2;u+=6)if(!blv)quad('frame',[P(u,-.1,y+.01),P(u+2.5,-.1,y+.01),P(u+2.5,.1,y+.01),P(u,.1,y+.01)],false);
    if(blv)for(let u=4;u<l-8;u+=10){if(onRoad(P(u+3.5,0),5,ri))continue;block(F,'frame',u,u+7,0,.3,-1,1);block(F,'leaf',u+.2,u+6.8,.3,.45,-.8,.8,false);tree(P(u+3.5,0,0))}
    for(let u=3;u<l;u+=7){const d=P(u,blv?(u%2?4.5:-4.5):0,0);if(Math.abs(d[0])<160&&Math.abs(d[2])<400){free.push([d[0],d[2],Math.atan2(-F[2],-F[3])]);run++;
      if(w>=8&&run%5===0&&!onRoad(P(u,w/2+.8),.5,ri))pole(F,u,w/2+.8);if(w>=8&&run%7===3&&!onRoad(P(u,-w/2-.9),1,ri))tree(P(u,-w/2-.9,0))}}}});
  CITY.houses.forEach(house);return free}
function tree(p){const F=[p[0],p[2],1,0,0,1];block(F,'wood',-.15,.15,0,2.6,-.15,.15);block(F,'leaf',-.85,.85,2.5,3.9,-.65,.65,false);block(F,'leaf',-.6,.6,3.9,4.7,-.85,.85,false)}
function pole(F,u,v){block(F,'wood',u-.12,u+.12,0,8,v-.12,v+.12);block(F,'wood',u-.08,u+.08,7.5,7.65,v-1,v+1,false);block(F,'metal',u-.05,u+.05,6.4,6.5,v-1.6,v,false)}
function makeCar(x,z,yaw,col){const g=new THREE.Group,m=c=>new THREE.MeshLambertMaterial({color:c}),add_=(w,h,d,y,z_,c,x_=0)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m(c));b.position.set(x_,y,z_);g.add(b)};
  add_(1.8,.55,4.2,.65,0,col);add_(1.65,.55,2.1,1.2,.25,0x8fb4cc);add_(1.7,.1,1.7,1.52,.3,col);
  for(const a of[-.9,.9]){for(const b of[-1.35,1.35])add_(.25,.66,.66,.33,b,0x151515,a);add_(.35,.18,.08,.72,-2.12,0xfff3b0,a*.65);add_(.35,.18,.08,.72,2.12,0xb01818,a*.65)}
  g.position.set(x,0,z);g.rotation.y=yaw;WS.add(g);return{g,x,z,y:0,yaw,v:0,hit:{}}}
let roadPts=[];
spawnPoint=()=>{const p=roadPts[Math.random()*roadPts.length|0]||[0,0];return{x:p[0]+Math.random()*2-1,y:.1,z:p[1]+Math.random()*2-1}};
loadWorld=()=>worldP||(worldP=(async()=>{
  if(!has3()&&!await loadScript(LIBS.THREE))throw Error('THREE');R_=new THREE.Ray;[A_,B_,C_,H_]=[0,1,2,3].map(()=>new THREE.Vector3);
  for(const[u,f]of[['fflate','fflate@0.6.9/umd/index.js'],['FBXLoader','three@0.128.0/examples/js/loaders/FBXLoader.js']])if(!await loadScript(['lib/'+u+'.js','https://cdn.jsdelivr.net/npm/'+f]))throw Error(u);
  for(const k of['idle','run','back','fire','ch15','ch35'])CH[k]=await buf('char/'+k+'.fbx');
  TRI=[];GRID=new Map;BUF={};WS=new THREE.Scene;WS.background=new THREE.Color(0xaacdec);WS.fog=new THREE.Fog(0xaacdec,90,260);
  WS.add(new THREE.HemisphereLight(0xffffff,0x8a7a62,1.05));const sun=new THREE.DirectionalLight(0xfff0d0,.45);sun.position.set(1,2,.6);WS.add(sun);WC=new THREE.PerspectiveCamera(70,W/H,.1,280);
  roadPts=buildCity();
  const photo=n=>{const t=new THREE.TextureLoader().load('tex/'+n+'.jpg');t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
  const mats={w0:photo('brick'),w1:photo('block'),w2:photo('stone'),w3:photo('granite'),d_win:photo('win'),d_gate:photo('gate'),d_door:photo('door'),white:tex('#eef0f2'),steel:tex('#6e332a'),eave:tex('#c0392f'),floor:tex('#a59f95',x=>{x.strokeStyle='#8a847a';x.strokeRect(0,0,32,32);x.strokeRect(32,32,32,32)}),frame:tex('#e8e4da'),asphalt:tex('#45464a'),ground:tex('#c2a878'),leaf:tex('#4c7a34'),wood:tex('#6e5136'),metal:tex('#7c848c'),glass:tex('#33566e')};
  for(const b of Object.values(BUF)){const q=new THREE.BufferGeometry;q.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));q.computeVertexNormals();WS.add(new THREE.Mesh(q,new THREE.MeshLambertMaterial({map:mats[b.mat],side:THREE.DoubleSide})))}
  cars=[];const cols=[0xeeeeee,0x2255aa,0xaa2222,0x888888,0x222222];for(let i=0;i<14;i++){const p=roadPts[(i*37+5)%roadPts.length];cars.push(makeCar(p[0],p[1],p[2],cols[i%5]))}
})().catch(e=>{worldP=null;throw e}));
// ماشین‌ها
const ride=add('ride','سوار شو 🚗',460,235,90,28,11,()=>{if(car){const s=[1,-1].find(s=>cast(V(car.x,car.y+1,car.z),V(Math.cos(car.yaw)*s,0,-Math.sin(car.yaw)*s),2.2)>=2.2)||1;me3.x=car.x+Math.cos(car.yaw)*1.7*s;me3.z=car.z-Math.sin(car.yaw)*1.7*s;car.v=0;car=null}
  else{car=cars.find(c=>Math.hypot(c.x-me3.x,c.z-me3.z)<3.2&&Math.abs(c.y-me3.y)<1.5)||null;if(car){me3.yaw=car.yaw;me3.st=0}}});
const mv2=move;move=(dt,now)=>{if(car&&S.kind==='match'&&!me().alive)car=null;if(!car)return mv2(dt,now);
  const c=car,th=-joy.dy;c.v+=th*(th*c.v<0?20:8)*dt;c.v*=1-(Math.abs(th)<.1?1.5:.25)*dt;c.v=Math.max(-5,Math.min(16,c.v));
  const turn=joy.dx*Math.max(-1,Math.min(1,c.v/6))*1.7*dt;c.yaw-=turn;me3.yaw-=turn;
  const s=Math.sign(c.v)||1,d=V(-Math.sin(c.yaw)*s,0,-Math.cos(c.yaw)*s),l=Math.abs(c.v)*dt;
  if([-.7,0,.7].some(o=>cast(V(c.x+Math.cos(c.yaw)*o,c.y+.6,c.z-Math.sin(c.yaw)*o),d,2.2+l)<2.2+l))c.v=0;else{c.x+=d.x*l;c.z+=d.z*l}
  c.g.position.set(c.x,c.y,c.z);c.g.rotation.y=c.yaw;
  if(Math.abs(c.v)>3)for(const id in others){const o=others[id];if(o.hp<=0||(players[id]&&!players[id].alive)||now<(c.hit[id]||0)||Math.hypot(o.x-c.x,o.z-c.z)>2.3||Math.abs(o.y-c.y)>1.5)continue;c.hit[id]=now+1000;SFX.hit(false);
    if(S.kind==='practice')hurtBot(id,25);else if(isHost)hostHit(myId,id,25);else hostConn.send({t:'hit',by:myId,target:id,dmg:25})}
  Object.assign(me3,{x:c.x,y:c.y,z:c.z,anim:'idle'});
  if(S.kind==='match'&&now-lastSend>70){lastSend=now;const p={x:c.x,y:c.y,z:c.z,yaw:c.yaw,anim:'idle',c:cars.indexOf(c),w:save.cur};if(isHost)conns.forEach(k=>k.open&&k.send({t:'pos',id:myId,p}));else hostConn&&hostConn.open&&hostConn.send({t:'pos',p})}};
const cp2=camPos;camPos=()=>{if(!car)return cp2();const e=V(car.x,car.y+2.2,car.z),off=V(0,.8,6.5).applyEuler(new THREE.Euler(me3.pitch,me3.yaw,0,'YXZ')),l=off.length(),d=off.normalize();return e.addScaledVector(d,Math.max(1,Math.min(l,cast(e,d,l)-.3)))};
const sd=selfDraw;selfDraw=()=>{if(car){if(selfC)selfC.root.visible=false}else sd()};
const ac=actors;actors=dt=>{ac(dt);for(const id in others){const o=others[id],i=o.to.c;if(!o.c)continue;o.c.root.visible=i==null;if(i!=null&&cars[i]){const c=cars[i];Object.assign(c,{x:o.x,y:o.y,z:o.z,yaw:o.to.yaw});c.g.position.set(o.x,o.y,o.z);c.g.rotation.y=c.yaw}}};
const sh5=shoot;shoot=()=>{if(!car)sh5()};
const dg3=drawGun3;drawGun3=now=>{const t=tps;if(car)tps=true;try{dg3(now)}finally{tps=t}};
const hud2=drawHUD;drawHUD=()=>{hud2();const n=car||cars.some(c=>Math.hypot(c.x-me3.x,c.z-me3.z)<3.2&&Math.abs(c.y-me3.y)<1.5);ride.style.display=n&&S.screen==='game'?'block':'none';ride.textContent=car?'پیاده شو':'سوار شو 🚗'};
const sg3=startGame;startGame=async k=>{car=null;await sg3(k)};
const sh6=show;show=n=>{sh6(n);if(n!=='game')ride.style.display='none'};

// ===== دست‌ها روی اسلحه =====
rebuildGun=()=>{if(!has3())return;init3();if(gunPivot)S3.remove(gunPivot);rigG=handsG=null;gunMesh=buildGun(save.cur);gunPivot=new THREE.Group;gunPivot.add(gunMesh);S3.add(gunPivot);
  const beam=gunMesh.userData.beam,bp=beam&&beam.parent;if(bp)bp.remove(beam);gunPivot.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(gunMesh),len=box.max.z-box.min.z,pistol=cur().t==='pistol',ray=new THREE.Raycaster;
  const under=z=>{ray.set(V(0,-2,z),V(0,1,0));const h=ray.intersectObject(gunMesh,true)[0];return h?h.point.y:box.min.y};
  const skin=new THREE.MeshStandardMaterial({color:0xb98363}),glove=new THREE.MeshStandardMaterial({color:0x222222}),cloth=new THREE.MeshStandardMaterial({color:0x4a5236});
  const bar=(a,b,r,m)=>{const d=b.clone().sub(a),q=new THREE.Mesh(new THREE.CylinderGeometry(r,r*1.15,d.length(),10),m);q.position.copy(a).addScaledVector(d,.5);q.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());gunPivot.add(q)};
  const hand=(p,side,el)=>{bar(p.clone().add(V(side*.028,-.012,.01)),p.clone().add(V(side*.004,-.03,.01)),.022,glove);
    for(let i=0;i<4;i++){const z=p.z-.028+i*.017;bar(V(p.x+side*.032,p.y-.02,z),V(p.x+side*.022,p.y+.022,z),.008,skin);bar(V(p.x+side*.03,p.y-.022,z),V(p.x-side*.018,p.y-.028,z),.008,skin)}
    const w=p.clone().add(V(side*.035,-.045,.045));bar(p.clone().add(V(side*.025,-.02,.015)),w,.026,glove);bar(w,el,.036,cloth)};
  const zr=box.max.z-len*(pistol?.2:.38),yr=Math.min(under(zr)+.035,gunMesh.userData.by||0);
  hand(V(0,yr,zr),1,V(.16,-.34,zr+.28));
  if(pistol)hand(V(-.006,yr-.022,zr-.012),-1,V(-.2,-.34,zr+.25));else{const zl=box.min.z+len*.34;hand(V(0,under(zl)+.008,zl),-1,V(-.28,-.3,zl+.3))}
  if(bp)bp.add(beam);flashM=new THREE.Mesh(new THREE.SphereGeometry(.03,8,6),new THREE.MeshBasicMaterial({color:0xffc850,transparent:true,opacity:0}));flashM.position.set(0,gunMesh.userData.by,gunMesh.userData.mz);gunMesh.add(flashM)};
// ===== زوم بیشتر دوربین =====
let zStep=0;
const zx=add('zx','2×',597,135,32,0,0,()=>{zStep=(zStep+1)%3;zoomT=ZOOM[cur().t]*[1,2,3.5][zStep]});
const hud3=drawHUD;drawHUD=()=>{hud3();const z=zoomT>1&&S.screen==='game';zx.style.display=z?'block':'none';if(z)zx.textContent=[1,2,3.5][zStep]+'×';else zStep=0};
// ===== نقشه‌ی بزرگ =====
const mapBtn=add('mapbtn','',617,45,146,76,8,()=>openMap());
const ov=document.createElement('div');ov.style.cssText='display:none;position:fixed;inset:0;z-index:50;background:#c2a878;touch-action:none';document.body.appendChild(ov);
const mc=document.createElement('canvas');mc.style.cssText='width:100%;height:100%';ov.appendChild(mc);
let view={x:0,z:0,k:1},pts=new Map;
function zoomMap(f){view.k=Math.max(.5,Math.min(12,view.k*f));drawMap()}
for(const[t,r,f]of[['✕',12,()=>{ov.style.display='none'}],['＋',72,()=>zoomMap(1.4)],['－',132,()=>zoomMap(1/1.4)]]){const b=document.createElement('button');b.textContent=t;b.style.cssText=`position:absolute;right:16px;top:${r}px;width:52px;height:52px;border-radius:50%;font-size:24px;background:#000a;color:#fff;border:1px solid #fff`;b.onclick=f;ov.appendChild(b)}
function drawMap(){if(ov.style.display==='none')return;mc.width=innerWidth;mc.height=innerHeight;const c=mc.getContext('2d'),k=view.k;c.translate(mc.width/2,mc.height/2);c.scale(k,k);c.translate(-view.x,-view.z);
  c.strokeStyle='#55565a';c.lineCap='round';for(const[w,p]of CITY.roads){c.lineWidth=w;c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()}
  for(const h of CITY.houses){c.save();c.transform(h[2],h[3],h[4],h[5],h[0],h[1]);c.fillStyle=h[6]===3?'#5f86a8':h[6]===2?'#a4583c':'#d8c29a';c.fillRect(.2,.2,8.6,10.6);c.restore()}
  const dot=(x,z,col,r)=>{c.fillStyle=col;c.beginPath();c.arc(x,z,r/k,0,7);c.fill()};
  for(const q of cars)dot(q.x,q.z,'#fff',5);for(const id in others){const o=others[id],friend=S.kind==='match'&&net.mode==='team'&&players[id]&&players[id].team===me().team;if(friend||performance.now()<droneUntil)dot(o.x,o.z,friend?'#3fa9ff':'#ff3b30',6)}
  c.translate(me3.x,me3.z);c.rotate(-me3.yaw);c.scale(1/k,1/k);c.fillStyle='#ffd21f';c.strokeStyle='#000';c.lineWidth=2;c.beginPath();c.moveTo(0,-13);c.lineTo(9,10);c.lineTo(-9,10);c.closePath();c.fill();c.stroke()}
function openMap(){ov.style.display='block';view={x:me3.x,z:me3.z,k:2};pts.clear();joy.dx=joy.dy=0;holding=false;drawMap()}
mc.addEventListener('pointerdown',e=>{mc.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY])});
mc.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const gap=()=>{const[a,b]=[...pts.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
  const d0=pts.size===2?gap():0;view.x-=(e.clientX-p[0])/view.k/pts.size;view.z-=(e.clientY-p[1])/view.k/pts.size;pts.set(e.pointerId,[e.clientX,e.clientY]);if(d0)zoomMap(gap()/d0);else drawMap()});
for(const t of['pointerup','pointercancel'])mc.addEventListener(t,e=>pts.delete(e.pointerId));
// ===== تنظیم جای دکمه‌ها =====
const base=new Map(HUDB.map(b=>[b,['left','top','right','bottom','transform'].map(k=>[k,b.style[k]])]));
let lay={};try{lay=JSON.parse(localStorage.getItem('layout'))||{}}catch(e){}
const place=b=>{const p=lay[b.id];if(p)Object.assign(b.style,{left:p[0]+'vw',top:p[1]+'vh',right:'auto',bottom:'auto',transform:'translate(-50%,-50%)'});else for(const[k,v]of base.get(b))b.style[k]=v};
HUDB.forEach(place);
const ed=document.createElement('div');ed.style.cssText='display:none;position:fixed;inset:0;z-index:60;touch-action:none;background:#0004';document.body.appendChild(ed);
const bar_=document.createElement('div');bar_.style.cssText='position:absolute;left:50%;top:40%;transform:translateX(-50%);text-align:center;color:#fff;white-space:nowrap';bar_.textContent='دکمه‌ها را بکش و جابه‌جا کن';ed.appendChild(bar_);bar_.appendChild(document.createElement('br'));
for(const[t,f]of[['ذخیره',()=>{try{localStorage.setItem('layout',JSON.stringify(lay))}catch(e){}ed.style.display='none';show('game')}],['پیش‌فرض',()=>{lay={};HUDB.forEach(place)}]]){const b=document.createElement('button');b.textContent=t;b.style.cssText='margin:6px;padding:8px 18px;font-size:16px;border-radius:8px';b.onclick=f;bar_.appendChild(b)}
let drag=null;
ed.addEventListener('pointerdown',e=>{if(e.target!==ed)return;let best=1e9;drag=null;for(const b of HUDB){const r=b.getBoundingClientRect(),d=Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2);if(r.width&&d<best&&d<Math.max(r.width,40)/2+8){best=d;drag=b}}if(drag)ed.setPointerCapture(e.pointerId)});
ed.addEventListener('pointermove',e=>{if(!drag)return;lay[drag.id]=[+(e.clientX/innerWidth*100).toFixed(2),+(e.clientY/innerHeight*100).toFixed(2)];place(drag)});
for(const t of['pointerup','pointercancel'])ed.addEventListener(t,()=>drag=null);
add('layout','🛠',386,62,28,0,0,()=>{show('game');S.screen='pause';for(const b of HUDB)if(b.id!=='mapbtn'&&b.id!=='it_drone')b.style.display='block';ed.style.display='block'});
base.set($('layout'),['left','top','right','bottom','transform'].map(k=>[k,$('layout').style[k]]));place($('layout'));
const sh7=show;show=n=>{sh7(n);if(n!=='game'){ov.style.display='none';if(n!=='pause')ed.style.display='none';zx.style.display='none'}else{mapBtn.style.background='transparent';mapBtn.style.border='0'}};

// ===== کاراکترهای پوسته‌دار، دست‌ها، نشانه =====
let CLIPS={},arms=null,armsKind='';
const skinOf=id=>{const team=S.kind==='match'&&net.mode==='team';if(!id)return team&&me().team==='B'?'ch35':'ch15';return team&&players[id]&&players[id].team==='A'?'ch15':'ch35'};
const boneY=(m,n)=>{const b=m.getObjectByName('mixamorig'+n);return b?b.getWorldPosition(V(0,0,0)).y:1};
function makeChar(kind){const L=new THREE.FBXLoader,m=L.parse(CH[kind],'char/'),root=new THREE.Group;m.updateMatrixWorld(true);
  const hips=m.getObjectByName('mixamorigHips'),hy=hips.position.y;m.scale.multiplyScalar(1.62/(boneY(m,'Head')-boneY(m,'LeftToeBase')||1.62));root.add(m);
  m.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;for(const t of[].concat(o.material)){t.transparent=false;t.alphaTest=.3;t.opacity=1;if(t.emissive)t.emissive.set(0);t.emissiveMap=null;t.specularMap=null;t.normalMap=null;if(t.shininess!=null)t.shininess=4}});
  if(!CLIPS.idle)for(const k of['idle','run','back','fire']){const x=L.parse(CH[k],'char/'),as=x.animations;CLIPS[k]={c:as.find(a=>/mixamo/.test(a.name))||as[as.length-1],hy:x.getObjectByName('mixamorigHips').position.y}}
  const mix=new THREE.AnimationMixer(m),act={},own=m.animations.find(a=>/mixamo/.test(a.name))||m.animations[m.animations.length-1];
  for(const k of['idle','run','back','fire','die']){let c;
    if(k==='die')c=own.clone();else{const s=CLIPS[k],r=hy/s.hy;c=s.c.clone();c.tracks=c.tracks.filter(t=>/\.quaternion$/.test(t.name)||t.name==='mixamorigHips.position');for(const t of c.tracks)if(/Hips\.position/.test(t.name))for(let i=0;i<t.values.length;i++)t.values[i]*=r}
    for(const t of c.tracks)if(/Hips\.position/.test(t.name))for(let i=0;i<t.values.length;i+=3){t.values[i]=t.values[0];t.values[i+2]=t.values[2]}
    act[k]=mix.clipAction(c);if(k==='die'){act[k].setLoop(THREE.LoopOnce);act[k].clampWhenFinished=true}}
  act.idle.play();WS.add(root);return{root,mix,act,st:'idle',kind}}
// محل دستگیره و زیر لوله روی خود اسلحه
function grips(g,pistol){g.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(g),len=box.max.z-box.min.z,ray=new THREE.Raycaster;
  const under=z=>{ray.set(V(0,-2,z),V(0,1,0));const h=ray.intersectObject(g,true)[0];return h?h.point.y:box.min.y};
  const zr=box.max.z-len*(pistol?.2:.38),zl=pistol?zr:box.min.z+len*.34;return{r:V(0,under(zr)+.035,zr),l:V(0,under(zl),zl),front:box.min.z,top:(box.max.y+box.min.y)/2}}
function palm(c,side){const a=c.root.getObjectByName('mixamorig'+side+'Hand'),b=c.root.getObjectByName('mixamorig'+side+'HandMiddle1');const p=a.getWorldPosition(V(0,0,0));return b?p.lerp(b.getWorldPosition(V(0,0,0)),.6):p}
function hold(c,id){if(c.gid!==id){if(c.gun)c.root.remove(c.gun);c.gid=id;c.gun=gunModel(id);c.grip=grips(c.gun,WEAPONS[id].t==='pistol');c.root.add(c.gun)}
  c.root.updateMatrixWorld(true);const r=palm(c,'Right'),d=palm(c,'Left').sub(r),rq=c.root.getWorldQuaternion(new THREE.Quaternion);
  if(WEAPONS[id].t==='pistol'||d.length()<.15)d.set(0,0,1).applyQuaternion(rq);d.normalize();
  const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(V(0,0,0),d,V(0,1,0)));
  c.gun.position.copy(c.root.worldToLocal(r.sub(c.grip.r.clone().applyQuaternion(q))));c.gun.quaternion.copy(rq.invert().multiply(q))}
// اول‌شخص: فقط ساعد و دستِ خود مدل
function onlyArms(c){c.root.traverse(o=>{if(!o.isSkinnedMesh)return;const g=o.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,ok=o.skeleton.bones.map(b=>/ForeArm|Hand/.test(b.name));
  const keep=i=>{let s=0;for(let k=0;k<4;k++)if(ok[si.array[i*4+k]])s+=sw.array[i*4+k];return s>.5},idx=[],groups=[];
  for(const gr of(g.groups.length?g.groups:[{start:0,count:si.count,materialIndex:0}])){const from=idx.length;for(let i=gr.start;i<gr.start+gr.count;i+=3)if(keep(i)&&keep(i+1)&&keep(i+2))idx.push(i,i+1,i+2);groups.push([from,idx.length-from,gr.materialIndex])}
  g.setIndex(idx);g.clearGroups();for(const a of groups)g.addGroup(...a)})}
let armT=0;
function viewArms(now){const kind=skinOf();if(!arms||armsKind!==kind){if(arms)S3.remove(arms.root);arms=makeChar(kind);armsKind=kind;WS.remove(arms.root);onlyArms(arms);S3.add(arms.root);
    arms.flash=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),new THREE.MeshBasicMaterial({color:0xffc850,transparent:true,opacity:0}));armT=now}
  if(gunPivot)gunPivot.visible=false;const a=arms,dt=Math.min(.05,(now-armT)/1000);armT=now;
  play(a,now-lastShot<200?'fire':'idle');a.mix.update(dt);a.root.position.set(0,0,0);a.root.rotation.set(0,0,0);a.root.updateMatrixWorld(true);
  const r=palm(a,'Right'),d=palm(a,'Left').sub(r),pistol=cur().t==='pistol';
  a.root.rotation.y=pistol||d.length()<.15?Math.PI:Math.atan2(d.x,-d.z);
  const z=ZOOM[cur().t]||2,p=Math.max(0,Math.min(1,(zoom-1)/(z-1||1))),t=V(.15*(1-p),-.17+.05*p-(reload?.08:0),-.36+recoil*.045);
  a.root.position.copy(t.sub(r.applyAxisAngle(V(0,1,0),a.root.rotation.y)));hold(a,save.cur);
  if(a.flash.parent!==a.gun)a.gun.add(a.flash);a.flash.position.set(0,a.grip.r.y+.07,a.grip.front);a.flash.material.opacity=flash;
  R3.render(S3,C3)}
drawCrosshair=hot=>{if(cur().t==='sniper'&&zoom>(ZOOM.sniper+1)/2)return;const g=5+spread*.9+recoil*14,x=W/2,y=H/2;ctx.save();ctx.lineCap='round';
  for(const[w,col]of[[4,'#0008'],[2,'#fff']]){ctx.lineWidth=w;ctx.strokeStyle=col;ctx.beginPath();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){ctx.moveTo(x+a*g,y+b*g);ctx.lineTo(x+a*(g+10),y+b*(g+10))}ctx.stroke()}
  if(hot){ctx.fillStyle='#ff3b30';ctx.fillRect(x-2,y-2,4,4)}ctx.restore()};
const sg4=startGame;startGame=async k=>{if(arms)S3.remove(arms.root);arms=null;if(selfC&&WS)WS.remove(selfC.root);selfC=null;await sg4(k)};
$('slot1').style.whiteSpace='nowrap';$('slot1').style.overflow='hidden';
