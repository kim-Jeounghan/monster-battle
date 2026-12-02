'use strict';
// Shared geometry for backgrounds, player collision, summons and ground AI.
const MAPS={
 city:{tip:'건물 블록 사이의 도로를 따라 돌아 이동하세요.',label:'건물 사이 격자형 도로',rects:[[90,205,145,125],[365,205,145,125],[222,415,156,125],[90,630,145,125],[365,630,145,125]],circles:[]},
 forest:{tip:'연못 양쪽 숲길로 우회하세요. 공중 부하는 연못을 가로질러요.',label:'연못을 돌아가는 숲길',rects:[],circles:[[205,330,83],[395,625,88],[435,215,38],[155,750,42]]},
 valley:{tip:'굽은 통로에서 앞서 나가지 말고 부하와 함께 이동하세요.',label:'굽이치는 좁은 협곡',path:[[300,50],[180,240],[420,450],[190,680],[300,910]],width:160},
 ocean:{tip:'섬을 잇는 여울길을 따라 이동하세요. 공중 부하는 바다를 바로 건너요.',label:'세 섬을 잇는 지그재그 여울',path:[[300,880],[160,690],[430,480],[175,275],[300,95]],width:110,islands:[[300,880,120],[160,690,108],[430,480,105],[175,275,110],[300,95,120]]}
};
let mapFields=new Map();
const activeMap=()=>MAPS[currentStage().key];
function segmentDistance(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],q=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-q*dx,y-a[1]-q*dy);}
function mapFree(x,y,r=14){
 if(!Number.isFinite(x)||!Number.isFinite(y))return false;
 if(x<28+r||x>W-28-r||y<20+r||y>H-20-r)return false;
 const m=activeMap();
 if(m.path){
  let d=Infinity;for(let i=1;i<m.path.length;i++)d=Math.min(d,segmentDistance(x,y,m.path[i-1],m.path[i]));
  if(d<=m.width/2-r)return true;
  return !!m.islands?.some(([cx,cy,rad])=>Math.hypot(x-cx,y-cy)<=rad-r);
 }
 return !m.rects.some(([rx,ry,w,h])=>x>rx-r&&x<rx+w+r&&y>ry-r&&y<ry+h+r)&&!m.circles.some(([cx,cy,rad])=>Math.hypot(x-cx,y-cy)<rad+r);
}
function mapNearest(x,y,r=14){
 if(mapFree(x,y,r))return [x,y];
 for(let radius=8;radius<1000;radius+=8)for(let i=0;i<32;i++){
  const a=i*Math.PI/16,nx=x+Math.cos(a)*radius,ny=y+Math.sin(a)*radius;if(mapFree(nx,ny,r))return [nx,ny];
 }
 return [300,880];
}
function mapMove(o,dx,dy,r=14){
 if(o.d?.fly){o.x+=dx;o.y+=dy;return;}
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/6));dx/=steps;dy/=steps;
 for(let i=0;i<steps;i++){
  if(mapFree(o.x+dx,o.y+dy,r)){o.x+=dx;o.y+=dy;}
  else{if(mapFree(o.x+dx,o.y,r))o.x+=dx;if(mapFree(o.x,o.y+dy,r))o.y+=dy;}
 }
 o.safeX=o.x;o.safeY=o.y;
}
function mapLine(x,y,tx,ty,r=14){const n=Math.ceil(Math.hypot(tx-x,ty-y)/2);for(let i=1;i<=n;i++)if(!mapFree(x+(tx-x)*i/n,y+(ty-y)*i/n,r))return false;return true;}
const MAP_CELL=20,MAP_COLS=30,MAP_ROWS=48;
function gridNearest(x,y){
 let best=-1,d=Infinity;for(let i=0;i<MAP_COLS*MAP_ROWS;i++){
  const cx=(i%MAP_COLS+.5)*MAP_CELL,cy=(Math.floor(i/MAP_COLS)+.5)*MAP_CELL;
  if(mapFree(cx,cy,15)){const ds=(cx-x)**2+(cy-y)**2;if(ds<d){d=ds;best=i;}}
 }return best;
}
function mapWaypoint(u,tx,ty){
 if(u.d.fly||mapLine(u.x,u.y,tx,ty))return [tx,ty];
 const gx=Math.floor(tx/MAP_CELL),gy=Math.floor(ty/MAP_CELL),key=`${currentStage().key}:${gx}:${gy}`;
 let f=mapFields.get(key);
 if(!f){
  const goal=gridNearest(tx,ty),dist=new Int16Array(MAP_COLS*MAP_ROWS).fill(-1),queue=[goal];dist[goal]=0;
  for(let p=0;p<queue.length;p++){
   const i=queue[p],x=i%MAP_COLS,y=Math.floor(i/MAP_COLS);
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=x+dx,ny=y+dy,j=ny*MAP_COLS+nx;if(nx<0||nx>=MAP_COLS||ny<0||ny>=MAP_ROWS||dist[j]>=0||!mapFree((nx+.5)*MAP_CELL,(ny+.5)*MAP_CELL,15)||!mapLine((x+.5)*MAP_CELL,(y+.5)*MAP_CELL,(nx+.5)*MAP_CELL,(ny+.5)*MAP_CELL,15))continue;
    dist[j]=dist[i]+1;queue.push(j);
   }
  }
  f={dist};if(mapFields.size>80)mapFields.clear();mapFields.set(key,f);
 }
 let cell=Math.floor(u.y/MAP_CELL)*MAP_COLS+Math.floor(u.x/MAP_CELL);if(f.dist[cell]<0)cell=gridNearest(u.x,u.y);
 let point=[(cell%MAP_COLS+.5)*MAP_CELL,(Math.floor(cell/MAP_COLS)+.5)*MAP_CELL];
 for(let step=0;step<12;step++){
  const x=cell%MAP_COLS,y=Math.floor(cell/MAP_COLS);let next=cell;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,j=ny*MAP_COLS+nx;if(nx>=0&&nx<MAP_COLS&&ny>=0&&ny<MAP_ROWS&&f.dist[j]>=0&&f.dist[j]<f.dist[next])next=j;}
  if(next===cell)break;
  const candidate=[(next%MAP_COLS+.5)*MAP_CELL,(Math.floor(next/MAP_COLS)+.5)*MAP_CELL];
  if(!mapLine(u.x,u.y,...candidate))break;point=candidate;cell=next;
 }
 return point;
}
function drawMapBG(){
 const c=bg.getContext('2d');c.setTransform(2,0,0,2,0,0);FIRES.length=0;mapFields.clear();
 const stage=currentStage(),m=activeMap();

 // 1) 스테이지별 다단 베이스 그라데이션 & 풍부한 원색/중간톤 레이어
 if(stage.key==='ocean'){
  const sea=c.createLinearGradient(0,0,W,H);
  sea.addColorStop(0,'#042f4b');
  sea.addColorStop(0.28,'#085078');
  sea.addColorStop(0.55,'#0b6e8f');
  sea.addColorStop(0.82,'#074e72');
  sea.addColorStop(1,'#03253d');
  c.fillStyle=sea;c.fillRect(0,0,W,H);
  // 해저 산호초·수심 음영 레이어
  for(let i=0;i<18;i++){
   const rx=(i*173+55)%W,ry=(i*211+40)%H,rad=45+(i%4)*24;
   const reef=c.createRadialGradient(rx,ry,4,rx,ry,rad);
   reef.addColorStop(0,i%2?'rgba(20,184,166,0.24)':'rgba(56,189,248,0.18)');
   reef.addColorStop(0.6,i%3===0?'rgba(244,114,182,0.12)':'rgba(14,116,144,0.10)');
   reef.addColorStop(1,'rgba(4,47,75,0)');
   c.fillStyle=reef;ell(c,rx,ry,rad,rad*0.72);
  }
 }else if(stage.key==='valley'){
  const canyon=c.createLinearGradient(0,0,W,H);
  canyon.addColorStop(0,'#3b1d2a');
  canyon.addColorStop(0.35,'#5b2c2c');
  canyon.addColorStop(0.68,'#7c3a2d');
  canyon.addColorStop(1,'#2f1722');
  c.fillStyle=canyon;c.fillRect(0,0,W,H);
  // 협곡 지층 줄무늬 및 열기 균열
  for(let y=0;y<H;y+=26){
   c.fillStyle=y%52===0?'rgba(251,146,60,0.09)':'rgba(190,24,93,0.06)';
   c.fillRect(0,y,W,11);
  }
 }else if(stage.key==='forest'){
  const floor=c.createRadialGradient(W*0.45,H*0.35,40,W*0.5,H*0.5,H*0.75);
  floor.addColorStop(0,'#2d6a3e');
  floor.addColorStop(0.42,'#1f5233');
  floor.addColorStop(0.78,'#143829');
  floor.addColorStop(1,'#0c241d');
  c.fillStyle=floor;c.fillRect(0,0,W,H);
  // 숲 바닥 햇살 반점 + 이끼 색감
  for(let i=0;i<22;i++){
   const sx=(i*149+30)%W,sy=(i*197+60)%H,sr=36+(i%3)*22;
   const dapple=c.createRadialGradient(sx,sy,2,sx,sy,sr);
   dapple.addColorStop(0,'rgba(190,242,100,0.20)');
   dapple.addColorStop(0.5,'rgba(74,222,128,0.10)');
   dapple.addColorStop(1,'rgba(20,56,41,0)');
   c.fillStyle=dapple;ell(c,sx,sy,sr,sr*0.75);
  }
 }else{
  // 도쿄 야간 결전: 깊이 있는 청남색 + 도시 네온 반사
  const city=c.createLinearGradient(0,0,0,H);
  city.addColorStop(0,'#172038');
  city.addColorStop(0.45,'#1e2942');
  city.addColorStop(0.75,'#252647');
  city.addColorStop(1,'#121a30');
  c.fillStyle=city;c.fillRect(0,0,W,H);
 }

 // 2) 경로형 지형 (바다 여울 / 붉은 협곡) — mapFree 충돌 지오메트리와 100% 동기화
 if(m.path){
  c.lineJoin='round';c.lineCap='round';
  const layers=stage.key==='ocean'
   ?[[m.width+54,'rgba(56,189,248,0.28)'],[m.width+34,'#2dd4bf'],[m.width+18,'#a7f3d0'],[m.width+6,'#f6e0a4'],[m.width-8,'#d9b574']]
   :[[m.width+38,'#26141d'],[m.width+20,'#4c2628'],[m.width+6,'#9a5a3a'],[m.width-10,'#c28356']];
  for(const [width,col] of layers){
   c.strokeStyle=col;c.lineWidth=width;c.beginPath();
   m.path.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
   c.stroke();
   for(const [x,y,r] of m.islands||[]){
    c.fillStyle=col;ell(c,x,y,r+(width-m.width)/2,r+(width-m.width)/2);
   }
  }
  if(stage.key==='ocean'){
   for(const [x,y,r] of m.islands||[]){
    const isle=c.createRadialGradient(x-r*0.2,y-r*0.25,8,x,y,r*0.85);
    isle.addColorStop(0,'#86efac');
    isle.addColorStop(0.45,'#22c55e');
    isle.addColorStop(0.82,'#15803d');
    isle.addColorStop(1,'rgba(217,181,116,0)');
    c.fillStyle=isle;ell(c,x,y,r*0.72,r*0.68);
   }
  }
  if(stage.key==='valley')for(let y=30;y<H;y+=95)for(const x of [14,W-65])cliff(c,x,y,52,65);
 }else if(stage.key==='city'){
  // 도쿄 도로 차선 + 네온 아스팔트 반사광
  for(const x of [60,300,540]){
   const glowLane=c.createLinearGradient(x-18,0,x+18,0);
   glowLane.addColorStop(0,'rgba(56,189,248,0)');
   glowLane.addColorStop(0.5,'rgba(56,189,248,0.14)');
   glowLane.addColorStop(1,'rgba(56,189,248,0)');
   c.fillStyle=glowLane;c.fillRect(x-18,0,36,H);
   c.fillStyle='#fde68a99';for(let y=35;y<H;y+=48)c.fillRect(x-2,y,4,22);
  }
  for(const [x,y,w,h] of m.rects){
   c.fillStyle='rgba(2,6,23,0.65)';rr(c,x+9,y+12,w,h,10);
   building(c,x,y,w,h,'#3b4e70',false);
   c.strokeStyle=(x+y)%2===0?'rgba(56,189,248,0.5)':'rgba(244,114,182,0.5)';
   c.lineWidth=2;rrPath(c,x+3,y+3,w-6,h-6,7);c.stroke();
  }
 }else{
  // 숲 연못(다층 수심 + 햇빛 반사) 및 거대 수목
  for(const [x,y,r] of m.circles){
   c.fillStyle=r>70?'rgba(6,24,42,0.55)':'rgba(9,25,18,0.55)';ell(c,x+5,y+8,r+6,r+4);
   if(r>70){
    const pond=c.createRadialGradient(x-r*0.25,y-r*0.25,r*0.08,x,y,r);
    pond.addColorStop(0,'#67e8f9');
    pond.addColorStop(0.35,'#14b8a6');
    pond.addColorStop(0.75,'#0f5c78');
    pond.addColorStop(1,'#083344');
    c.fillStyle=pond;ell(c,x,y,r,r);
    c.strokeStyle='#a7f3d0';c.lineWidth=3.5;c.beginPath();c.ellipse(x,y,r-1,r-1,0,0,Math.PI*2);c.stroke();
    c.fillStyle='rgba(255,255,255,0.24)';ell(c,x-r*0.28,y-r*0.3,r*0.28,r*0.14,-0.4);
   }else tree(c,x,y+12,r);
  }
 }

 // 3) 지면 미세 질감(꽃잎·조약돌·모래 반짝임·네온 불빛)
 const palettes={
  forest:['#bef26466','#86efac55','#fde04766','#f472b655','#34d39955'],
  ocean:['#fef9c355','#bae6fd66','#99f6e466','#fda4af44','#ffffff55'],
  valley:['#fdba7455','#fca5a544','#fde04744','#c084fc33','#fed7aa55'],
  city:['#7dd3fc44','#f472b644','#fde04744','#a78bfa44','#ffffff33']
 };
 const pal=palettes[stage.key]||palettes.city;
 for(let i=0;i<240;i++){
  const x=(i*137+23)%W,y=(i*193+41)%H;if(!mapFree(x,y,0))continue;
  c.fillStyle=pal[i%pal.length];ell(c,x,y,1.5+(i%3)*0.8,1.1+(i%2)*0.7);
 }
 if(stage.key==='forest')for(let y=20;y<H;y+=70){tree(c,12,y,27);tree(c,W-12,y+20,27);}

 // 4) 시네마틱 상단 광원 + 가장자리 비네트
 const sun=c.createRadialGradient(W*0.2,H*0.12,20,W*0.25,H*0.18,W*0.85);
 sun.addColorStop(0,stage.key==='city'?'rgba(56,189,248,0.14)':'rgba(254,240,138,0.16)');
 sun.addColorStop(1,'rgba(0,0,0,0)');
 c.fillStyle=sun;c.fillRect(0,0,W,H);

 const vig=c.createRadialGradient(W/2,H/2,W*0.35,W/2,H/2,H*0.68);
 vig.addColorStop(0,'rgba(0,0,0,0)');
 vig.addColorStop(1,'rgba(3,7,18,0.42)');
 c.fillStyle=vig;c.fillRect(0,0,W,H);

 c.font='900 15px sans-serif';c.textAlign='center';
 c.lineWidth=3;c.strokeStyle='rgba(4,9,20,0.85)';c.strokeText(m.label,W/2,H-28);
 c.fillStyle='#fef9c3';c.fillText(m.label,W/2,H-28);
}
