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
 const stage=currentStage(),m=activeMap();c.fillStyle=m.path?(stage.key==='ocean'?'#075470':'#4a302b'):stage.floor;c.fillRect(0,0,W,H);
 if(m.path){
  c.lineJoin='round';c.lineCap='round';
  for(const [width,col] of [[m.width+30,stage.key==='ocean'?'#65bcae':'#2f2628'],[m.width,stage.floor]]){
   c.strokeStyle=col;c.lineWidth=width;c.beginPath();m.path.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
   for(const [x,y,r] of m.islands||[]){c.fillStyle=col;ell(c,x,y,r+(width-m.width)/2,r+(width-m.width)/2);}
  }
  if(stage.key==='valley')for(let y=30;y<H;y+=95)for(const x of [14,W-65])cliff(c,x,y,52,65);
 }else if(stage.key==='city'){
  c.fillStyle='#b4bdcc40';for(const x of [60,300,540])for(let y=35;y<H;y+=48)c.fillRect(x-2,y,4,22);
  for(const [x,y,w,h] of m.rects){c.fillStyle='#0007';rr(c,x+8,y+10,w,h,8);building(c,x,y,w,h,'#475569',false);}
 }else{
  for(const [x,y,r] of m.circles){c.fillStyle=r>70?'#0c2538':'#172a24';ell(c,x+4,y+7,r+5,r+3);if(r>70){c.fillStyle='#207c8c';ell(c,x,y,r,r);c.strokeStyle='#80d4cd';c.lineWidth=4;c.beginPath();c.ellipse(x,y,r,r,0,0,Math.PI*2);c.stroke();}else tree(c,x,y+12,r);}
 }
 for(let i=0;i<190;i++){const x=(i*137+23)%W,y=(i*193+41)%H;if(!mapFree(x,y,0))continue;c.fillStyle=stage.key==='forest'?'#ccfa9933':'#fff3';ell(c,x,y,2,1);}
 if(stage.key==='forest')for(let y=20;y<H;y+=70){tree(c,12,y,25);tree(c,W-12,y+20,25);}
 c.font='bold 15px sans-serif';c.textAlign='center';c.fillStyle='#ffffffa0';c.fillText(m.label,W/2,H-30);
}
