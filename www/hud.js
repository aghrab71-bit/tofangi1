// چیدمان شبیه عکس (مختصات بر اساس عکس ۷۰۰×۳۲۳)
const nb=(id,txt)=>{let b=$(id);if(!b){b=document.createElement('button');b.id=id;b.className='gb';b.style.display='none';b.style.position='fixed';document.body.appendChild(b)}if(txt!=null)b.textContent=txt;return b};
const put=(b,x,y,w,h,font)=>Object.assign(b.style,{left:x/7+'vw',top:y/3.23+'vh',right:'auto',bottom:'auto',transform:'translate(-50%,-50%)',width:w/3.23+'vh',height:(h||w)/3.23+'vh',fontSize:(font||w*.35)/3.23+'vh',background:'rgba(0,0,0,.35)',border:'1px solid #fff9',borderRadius:h?'6px':'50%',padding:'0',color:'#fff',touchAction:'none'});
const tapOn=(b,fn)=>b.addEventListener('pointerdown',e=>{e.preventDefault();au();fn(e)});
const HUDB=[];const add=(id,txt,x,y,w,h,font,fn)=>{const b=nb(id,txt);put(b,x,y,w,h,font);if(fn)tapOn(b,fn);HUDB.push(b);return b};
add('fire','➤',575,238,58);add('fire2','➤',70,165,52);add('zm','⌖',597,180,36);add('rl','⟳',522,265,36);add('crouch','🧎',630,273,34);
add('jump','⤴',640,218,34,0,0,()=>{if(me3.st)me3.st=0;else if(!me3.vy)me3.vy=6});
add('prone','🛌',578,298,30,0,0,()=>me3.st=me3.st===2?0:2);
add('run','🏃',532,103,32,0,0,()=>{sprint=!sprint;me3.st=0;$('run').style.background=sprint?'#f5a62399':'rgba(0,0,0,.35)'});
add('it_nade',null,460,150,32,0,11);add('it_flash',null,352,22,28,0,10);add('it_smoke',null,386,22,28,0,10);
add('tps','👤',420,22,28);add('ls',null,456,22,22);add('gear','⚙',527,15,24);
add('like','👍',503,15,24,0,0,()=>say('👍'));
add('chat','💬',566,103,30,0,0,()=>say(['بیاین کمک!','حمله!','مراقب باش','آفرین'][chatN++%4]));
add('s_drone','🛸',232,283,36,24,15,()=>streak('drone'));add('s_med','➕',262,283,36,24,15,()=>streak('med'));add('s_air','✈',292,283,36,24,15,()=>streak('air'));
add('slot1','',348,282,70,26,10);add('slot2','',408,282,44,26,9,()=>swap());
Object.assign($('stick').style,{left:'calc(143px - 143px + 20.4vw - 22vh)',right:'auto',top:'calc(70.6vh - 22vh)',bottom:'auto',width:'44vh',height:'44vh',borderRadius:'50%'});
HUDB.push($('stick'));
let sprint=false,chatN=0,armor=100,used={drone:0,med:0,air:0};
function say(x){const t=(save.name||'من')+': '+x;toast(t);if(S.kind==='match'){if(isHost)bc({t:'toast',x:t});else hostConn&&hostConn.send({t:'say',x:t})}}
function swap(){const own=Object.keys(WEAPONS).filter(k=>save.own[k]);if(own.length<2)return toast('اسلحه‌ی دوم را از انبار بخر');equip(own[(own.indexOf(save.cur)+1)%own.length])}
function streak(k){const now=performance.now();if(!canFire()||now<used[k])return toast('هنوز آماده نیست');used[k]=now+(k==='med'?30000:45000);
  if(k==='drone')droneUntil=now+9000;
  else if(k==='med'){armor=100;if(S.kind==='practice'){players.me.hp=100;players.me.armor=100}else if(isHost)heal(myId);else hostConn.send({t:'heal'})}
  else{const c=eye(),d=aimDir(),l=Math.min(60,cast(c,d,60));c.addScaledVector(d,l);toast('حمله‌ی هوایی!');for(let i=0;i<5;i++)setTimeout(()=>{if(S.screen!=='game')return;const x=c.x+Math.random()*8-4,z=c.z+Math.random()*8-4;boom('nade',V(x,floor(x,c.y+20,z,60)??c.y,z),performance.now())},1200+i*220)}}
function heal(id){const p=players[id];if(p&&p.alive){p.hp=100;p.armor=100;sync()}}
// جلیقه: نصف آسیب را می‌گیرد
const hh_=hostHit;hostHit=(by,tg,dmg)=>{const A=players[by],T=players[tg];if(net.phase!=='play'||!A||!T||!T.alive||!A.alive||T.smoke>Date.now()||(net.mode==='team'&&A.team===T.team))return;
  T.armor??=100;const a=Math.min(T.armor,Math.round(dmg/2));T.armor-=a;const lethal=T.hp<=dmg-a;if(lethal)T.armor=100;hh_(by,tg,dmg-a)};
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
  armor=m.armor??100;
  ctx.save();ctx.shadowColor='#000';ctx.shadowBlur=3;
  // امتیاز و زمان
  let us=m.k||0,them=0;for(const id in players)if(id!==myId){const p=players[id];if(net.mode==='team'&&p.team===m.team)us+=p.k||0;else them=net.mode==='team'?them+(p.k||0):Math.max(them,p.k||0)}
  const sec=Math.floor((now-(S.t0||now))/1000);
  box(38,12,100,32,'#0007');txt('★',54,35,22,'#cfe8ff');txt(us,92,24,13,'#3fa9ff');txt(them,135,24,13,'#ff5045','right');box(75,28,Math.min(60,us*3),3,'#3fa9ff');box(75,33,Math.min(60,them*3),3,'#ff5045');
  txt(String(sec/60|0).padStart(2,'0')+':'+String(sec%60).padStart(2,'0'),54,47,10);txt((net.mode==='team'?WIN_TEAM:WIN_FFA)+' امتیاز تا برد',108,47,8);
  // خون و جلیقه
  box(235,306,230,6,'#0008');box(235,306,2.3*m.hp,6,m.hp>35?'#f4f4f4':'#ff5045');box(235,299,230,4,'#0008');box(235,299,2.3*armor,4,'#3fa9ff');txt('❤ '+m.hp,230,313,9,'#fff','right');txt('🛡 '+Math.round(armor),470,305,9,'#9fd2ff','left');
  $('slot1').textContent=cur().n+'  '+ammo+'/∞';$('slot2').textContent='⇄ سلاح';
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
  ctx.restore()};
const sg=startGame;startGame=async k=>{used={drone:0,med:0,air:0};sprint=false;if(isHost&&k==='match')Object.values(players).forEach(p=>p.armor=100);await sg(k);if(k==='practice'&&players.me)players.me.armor=100};
const sh3=show;show=n=>{sh3(n);for(const b of HUDB)b.style.display=n==='game'?'block':'none';$('it_drone').style.display='none';holding=false};
