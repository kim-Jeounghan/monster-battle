'use strict';
// Sprite art is generated from the player's uploaded hand-colored kaiju sketches.
// Each tile is isolated inside a 4x4 transparent atlas, shared by cards and actors.
const KAIJU = {
  evolved:{tile:16,name:'이볼브드 고질라'},godzilla:{tile:0,name:'고질라'}, ghidorah:{tile:1,name:'킹기도라'}, mecha:{tile:2,name:'메카고질라'}, mothra:{tile:3,name:'모스라'},
  kong:{tile:4,name:'콩'}, shimo:{tile:5,name:'시모'}, rodan:{tile:6,name:'라돈'}, anguirus:{tile:7,name:'안기라스'},
  minilla:{tile:8,name:'미니라'}, battra:{tile:9,name:'배트라'}, biollante:{tile:10,name:'비오란테'}, hedorah:{tile:11,name:'헤도라'},
  gigan:{tile:12,name:'가이강'}, megalon:{tile:13,name:'메가로'}, shin:{tile:14,name:'신 고질라'}, skar:{tile:15,name:'스카 킹'}
};
const kaijuAtlas=new Image(), evolvedSprite=new Image();
let kaijuArtReady=false;
function loadKaijuImage(image,url){return new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error('괴수 그림을 불러오지 못했어요. 새로고침해 주세요.'));image.src=url;});}
const kaijuReady=Promise.all([loadKaijuImage(kaijuAtlas,'assets/kaiju-atlas.png'),loadKaijuImage(evolvedSprite,'assets/evolved-godzilla.png')]).then(()=>{kaijuArtReady=true;document.dispatchEvent(new Event('kaiju-ready'));});
kaijuReady.catch(()=>{});
function atlasTile(c,tile,x,y,w,h){
  if(!kaijuArtReady)return;
  if(tile===16){c.drawImage(evolvedSprite,x,y,w,h);return;}
  const cw=kaijuAtlas.naturalWidth/4,ch=kaijuAtlas.naturalHeight/4;
  c.drawImage(kaijuAtlas,(tile%4)*cw,Math.floor(tile/4)*ch,cw,ch,x,y,w,h);
}
function drawKaiju(key,c,t,u,size=140){
  c.save();
  if(FLASH)c.filter='brightness(0) invert(1)';
  else if(u.hero && evolution()===3)c.filter='sepia(.65) saturate(2.4) hue-rotate(325deg)';
  const breathing=1+Math.sin(t*2.5)*.012;
  c.scale(breathing,1/breathing);
  atlasTile(c,KAIJU[key].tile,-size/2,-size*.86,size,size);
  c.restore();
}
function drawGodzilla(c,t,u){drawKaiju(u.hero && evolution()>=2?'evolved':u.hero && evolution()===1?'shin':'godzilla',c,t,u,210);}
function drawKaijuBoss(c,t,u){drawKaiju(u.kaiju||'mecha',c,t,u,200);}
function installKaijuCharacters(){
  const bindings={evolved:'evolved',lumina:'mothra',jetshark:'rodan',sparkmite:'minilla',firebat:'battra',spring:'biollante',rockarma:'anguirus',crystal:'mecha',frostwing:'shimo',spider:'hedorah',ironturtle:'kong',magma:'ghidorah',drone:'battra',crab:'gigan',bulwark:'mecha',laser:'shin',minibot:'megalon'};
  for(const [type,key] of Object.entries(bindings)){
    const d=DEFS[type];d.name=KAIJU[key].name;d.kaiju=key;
    d.draw=(c,t,u)=>drawKaiju(key,c,t,u);
  }
  // Shimo is a ground ice titan; Ghidorah is a flying ranged three-headed dragon.
  Object.assign(DEFS.frostwing,{fly:0,tp:'지상·얼음 브레스',air:1,spd:55});
  Object.assign(DEFS.magma,{fly:1,tp:'공중·중력 광선',air:1,range:145,proj:'#facc15',spd:55});
  DEFS.spring.tp='고정·식물 회복';
  Object.assign(DEFS.crystal,{build:0,spd:48,tp:'지상·기동 레이저'});
  delete DEFS.crystal.life;
  DEFS.ironturtle.tp='지상·초중량';
}
const STAGES=[
 {key:'city',name:'도시',subtitle:'도쿄 야간 결전',boss:'mecha',floor:'#263044',water:'#14588f',accent:'#7dd3fc'},
 {key:'forest',name:'숲',subtitle:'거대 수목의 숲',boss:'ghidorah',floor:'#173e2e',water:'#287f76',accent:'#86efac'},
 {key:'valley',name:'계곡',subtitle:'붉은 바위 협곡',boss:'gigan',floor:'#84604a',water:'#218c9e',accent:'#fdba74'},
 {key:'ocean',name:'바다',subtitle:'태평양의 괴수 섬',boss:'shin',floor:'#c4ad77',water:'#0c7192',accent:'#67e8f9'}
];
const currentStage=()=>STAGES[(progress.round-1)%STAGES.length];
function tree(c,x,y,r){
  c.fillStyle='#0005';ell(c,x+9,y+14,r*1.2,r*.65);
  c.fillStyle='#4a3425';rr(c,x-4,y-8,8,25,2);
  for(let i=0;i<4;i++){
    const cx=x+Math.cos(i*2.4)*r*.35,cy=y-12+Math.sin(i*2.4)*r*.3;
    const g=c.createRadialGradient(cx-r*.3,cy-r*.3,1,cx,cy,r);g.addColorStop(0,'#67a56d');g.addColorStop(.4,'#2e734e');g.addColorStop(1,'#0b302b');
    c.fillStyle=g;ell(c,cx,cy,r,r*.78);
  }
}
function cliff(c,x,y,w,h){
  c.fillStyle='#251e26';poly(c,[[x,y],[x+w,y+8],[x+w+8,y+h+15],[x+3,y+h+22]]);
  const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#e2ae82');g.addColorStop(.3,'#b57f5c');g.addColorStop(1,'#674838');c.fillStyle=g;
  poly(c,[[x,y],[x+w*.6,y-12],[x+w,y+8],[x+w*.8,y+h],[x+6,y+h+10]]);
  c.strokeStyle='#f2c29888';c.lineWidth=3;
  for(let i=1;i<4;i++){c.beginPath();c.moveTo(x+4,y+i*h/4);c.lineTo(x+w*.65,y+i*h/4+6);c.lineTo(x+w-5,y+i*h/4-3);c.stroke();}
}
function buildNatureBG(stage){
  const c=bg.getContext('2d');c.setTransform(2,0,0,2,0,0);FIRES.length=0;
  c.fillStyle=stage.key==='ocean'?stage.water:stage.floor;c.fillRect(0,0,W,H);
  if(stage.key==='ocean'){
    for(const top of [true,false]){
      const y0=top?0:MID+RIV+7,y1=top?MID-RIV-7:H;
      c.fillStyle='#8ce1cf';rr(c,28,y0-10,W-56,y1-y0+20,34);
      c.fillStyle='#e7d09c';rr(c,44,y0-6,W-88,y1-y0+12,26);
      c.fillStyle=stage.floor;rr(c,59,y0,W-118,y1-y0,24);
    }
    for(let y=20;y<H;y+=31){c.strokeStyle='#b4f5ed55';c.lineWidth=2;c.beginPath();c.moveTo(3,y);c.quadraticCurveTo(18,y+10,31,y+3);c.moveTo(W-30,y+3);c.quadraticCurveTo(W-15,y-7,W,y);c.stroke();}
  }
  // Ground detail is cached once per stage, leaving moving water to the renderer.
  for(let i=0;i<210;i++){
    const x=(i*137+23)%W,y=(i*193+41)%H;
    c.fillStyle=stage.key==='forest'?'#9ec87f18':stage.key==='valley'?'#f0c69b20':'#fff4d72a';
    ell(c,x,y,2+(i%5),1+(i%3));
  }
  for(const bx of BRIDGES){
    c.fillStyle=stage.key==='forest'?'#6f785337':stage.key==='valley'?'#d4a78144':'#fff2c144';
    rr(c,bx-42,0,84,H,20);
  }
  if(stage.key==='forest'){
    for(let i=0;i<19;i++){const y=20+i*51;if(Math.abs(y-MID)<RIV+45)continue;tree(c,13+(i%2)*13,y,28+i%3*6);tree(c,W-15-(i%2)*12,y+18,29+i%4*3);}
    for(const [x,y] of [[230,220],[410,700],[85,780],[490,260]]){
      c.strokeStyle='#091f21';c.lineWidth=4;c.beginPath();c.moveTo(x-20,y);c.bezierCurveTo(x,y+9,x+10,y-20,x+32,y-10);c.stroke();
      c.fillStyle='#bacbb2';ell(c,x,y-6,11,7);
    }
  }else if(stage.key==='valley'){
    for(let y=5;y<H;y+=98){if(Math.abs(y-MID)<RIV+58)continue;cliff(c,-8,y,58,76);cliff(c,W-49,y+17,60,85);}
    for(let i=0;i<17;i++){const x=70+(i*73)%465,y=30+(i*137)%900;if(Math.abs(y-MID)>RIV+15){c.fillStyle='#674b40';poly(c,[[x,y],[x+8,y-6],[x+17,y+1],[x+9,y+7]]);}}
  }else{
    for(let y=65;y<H;y+=160){if(Math.abs(y-MID)<RIV+65)continue;
      for(const x of [53,W-55]){c.save();c.translate(x,y);c.strokeStyle='#795630';c.lineWidth=6;c.beginPath();c.moveTo(0,15);c.quadraticCurveTo(8,-3,1,-25);c.stroke();
        for(let i=0;i<6;i++){const a=i*Math.PI/3;c.fillStyle=i%2?'#2b916c':'#17594b';poly(c,[[0,-26],[Math.cos(a)*30,-26+Math.sin(a)*22],[Math.cos(a+.4)*17,-26+Math.sin(a+.4)*17]]);}c.restore();}
    }
  }
  const water=c.createLinearGradient(0,MID-RIV,0,MID+RIV);water.addColorStop(0,'#082f49');water.addColorStop(.5,stage.water);water.addColorStop(1,'#082f49');c.fillStyle=water;c.fillRect(0,MID-RIV,W,RIV*2);
  for(const bx of BRIDGES){
    c.fillStyle='#0006';c.fillRect(bx-BW/2+7,MID-RIV-2,BW,RIV*2+20);
    const stone=stage.key==='valley';c.fillStyle=stone?'#9ba5aa':'#97724b';c.fillRect(bx-BW/2,MID-RIV-10,BW,RIV*2+20);
    for(let y=MID-RIV-8;y<MID+RIV+10;y+=9){c.fillStyle=stone?'#c1c9c2':'#c4a570';c.fillRect(bx-BW/2,y,BW,2);}
    for(const side of [-1,1]){c.fillStyle=stone?'#d5d7c9':'#e3c38f';c.fillRect(bx+side*BW/2-2,MID-RIV-12,4,RIV*2+24);}
  }
  const g=c.createRadialGradient(W/2,H/2,180,W/2,H/2,580);g.addColorStop(0,'#020f1800');g.addColorStop(1,'#020f1877');c.fillStyle=g;c.fillRect(0,0,W,H);
}
function renderStageAmbience(){
  const theme=currentStage().key;
  if(theme==='forest'){
    for(let i=0;i<12;i++){const x=(i*131+G.t*7)%W,y=(i*197+Math.sin(G.t+i)*18)%H;ctx.fillStyle=`rgba(206,255,132,${.2+.25*(1+Math.sin(G.t*2+i))})`;ell(ctx,x,y,1.6,1.6);}
  }else if(theme==='ocean'){
    ctx.strokeStyle='#c9fffa66';ctx.lineWidth=2;
    for(let i=0;i<16;i++){const y=i*65+(G.t*9)%65;ctx.beginPath();ctx.moveTo(0,y);ctx.quadraticCurveTo(17,y+Math.sin(G.t+i)*7,29,y+3);ctx.moveTo(W-28,y);ctx.quadraticCurveTo(W-14,y+8,W,y+2);ctx.stroke();}
  }
}

// The reward tier belongs to the answered question, never to a later UI selection.
const SUMMON_TIER_NAMES=['','초급','중급','상급','최상급'];
function selectedQuestionTier(){const n=Number(document.getElementById('quizTier').value);return n>=1&&n<=4?n:questionTier();}
function summonChoices(){
  const choices=[...new Set([...deck,'evolved'])];
  // A custom all-elite deck must still have a beginner summon available.
  if(!choices.some(t=>DEFS[t].summonTier===1))choices.unshift('sparkmite');
  return choices.filter(t=>!DEFS[t].spell);
}
