const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {installVoices}=require('./helpers.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
   const p=await browser.newPage({viewport,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await installVoices(p);await p.addInitScript(()=>requestAnimationFrame=()=>0);
   await p.goto('http://127.0.0.1:3000/');await p.locator('#startBtn').click();await p.locator('#storyStart').click();
   const routes=await p.evaluate(()=>{
    const results=[];
    for(let round=1;round<=4;round++){
     progress.round=round;newGame();const m=activeMap(),u={x:300,y:880,d:{fly:0}};let steps=0;
     for(;steps<2400&&Math.hypot(u.x-300,u.y-96)>20;steps++){const [x,y]=waypoint(u,300,96),d=Math.hypot(x-u.x,y-u.y);if(d<.001)break;mapMove(u,(x-u.x)/d*Math.min(2.5,d),(y-u.y)/d*Math.min(2.5,d));}
     let blocked=0;const signature=[];for(let y=60;y<930;y+=30)for(let x=60;x<550;x+=30){const free=mapFree(x,y);signature.push(+free);if(!free)blocked++;}
     const v={x:300,y:880,d:{fly:1}},direct=waypoint(v,300,96);results.push({key:currentStage().key,steps,end:[u.x,u.y],distance:Math.hypot(u.x-300,u.y-96),blocked,signature:signature.join(''),direct});
    }
    progress.round=1;newGame();G.running=true;return results;
   });
   assert.equal(new Set(routes.map(r=>r.signature)).size,4);
   for(const r of routes){assert.ok(r.distance<=20,`${r.key}: ground route reaches enemy, ended ${r.end}`);assert.ok(r.blocked>20);assert.deepEqual(r.direct,[300,96]);}
   assert.ok(new Set(routes.map(r=>r.steps)).size>=3,'different layouts produce different ground routes');
   const collision=await p.evaluate(()=>{G.ally.x=300;G.ally.y=575;input.y=-1;heroMove(1);const result={y:G.ally.y,free:mapFree(G.ally.x,G.ally.y,20)};input.y=0;newGame();G.running=true;return result;});
   assert.ok(collision.free&&collision.y>=560,'player cannot tunnel into a city block');
   // Keyboard diagonal steering and independent IJKL aim while moving.
   await p.keyboard.down('w');await p.keyboard.down('d');await p.evaluate(()=>heroMove(.1));
   assert.ok(Math.abs(await p.evaluate(()=>G.ally.tang)+Math.PI/4)<1e-8);
   await p.keyboard.down('j');await p.evaluate(()=>heroMove(.15));assert.ok(Math.abs(Math.abs(await p.evaluate(()=>G.ally.ang))-Math.PI)<.2);
   await p.keyboard.up('j');await p.keyboard.up('w');await p.keyboard.up('d');
   const cv=await p.locator('#cv').boundingBox();
   await p.mouse.move(cv.x+cv.width*.8,cv.y+cv.height*.35);await p.mouse.down();
   const aim=await p.evaluate(()=>{
    const a=G.ally,expected=Math.atan2(input.aimPoint[1]-(a.y-10),input.aimPoint[0]-a.x);a.bite=0;heroBite();const f=G.fx.findLast(f=>f.k==='shot'),angle=Math.atan2(f.ey-f.my,f.ex-f.mx),mouthAngle=Math.atan2(f.my-(a.y-10),f.mx-a.x);return {expected,angle,mouthAngle,body:a.ang};
   });
   assert.ok(Math.abs(aim.angle-aim.expected)<1e-8);assert.ok(Math.abs(aim.mouthAngle-aim.angle)<1e-8);assert.ok(Math.abs(aim.body-aim.angle)<1e-8);
   await p.mouse.up();
   const breath=await p.evaluate(()=>{G.special=1;useSpecial();setHeroFacing(1,0);G.beam.t=.8;G.hitStop=0;G.nextMission=999;update(.05);const b=G.beam,out={beam:Math.atan2(b.dir[1],b.dir[0]),body:G.ally.ang,line:Math.atan2(b.ey-b.my,b.ex-b.mx)};G.beam=null;clearAimInput();return out;});
   assert.ok(Math.abs(breath.beam-breath.body)<1e-8);assert.ok(Math.abs(breath.line-breath.body)<1e-8);
   // Regression: old world-space taps and stale desired angles cannot steer an idle hero.
   const idle=await p.evaluate(()=>{
    clearAimInput();input.keys.clear();const a=G.ally,original=[a.x,a.y];
    setHeroFacing(1,0);a.tang=Math.PI;input.aimMode='point';input.aimPoint=[a.x+40,a.y-10];input.aimVector=[0,1];
    steerHero(.1);const initial=a.ang;a.x+=100;for(let i=0;i<120;i++)steerHero(1/60);
    const afterMove=a.ang;clearAimInput();a.tang=-Math.PI/2;for(let i=0;i<120;i++)steerHero(1/60);
    const afterRelease=a.ang;a.x=original[0];a.y=original[1];return {initial,afterMove,afterRelease};
   });
   assert.deepEqual(idle,{initial:0,afterMove:0,afterRelease:0});
   // Attacking, taking damage, and mouse hover must not overwrite the facing.
   const lock=await p.evaluate(()=>{
    input.keys.clear();clearAimInput();setHeroFacing(1,0);
    const a=G.ally;input.aimVector=[0,1];input.aimMode='point';a.tang=Math.PI;
    a.bite=0;heroBite();damage(a,5);G.hitStop=0;heroMove(.1);
    return {angle:a.ang,shot:G.fx.findLast(f=>f.k==='shot'),dir:a.dir};
   });
   assert.equal(lock.angle,0);assert.deepEqual(lock.dir,[1,0]);assert.equal(lock.shot.my,lock.shot.ey);
   await p.mouse.move(cv.x+cv.width*.2,cv.y+cv.height*.2);
   assert.equal(await p.evaluate(()=>G.ally.ang),0);
   const roster=await p.evaluate(()=>{
    const old=deck;deck=SUMMON_CARDS.filter(t=>DEFS[t].summonTier>1).slice(0,8);
    const choices=summonChoices(),ranks=[1,2,3,4].map(n=>choices.filter(t=>DEFS[t].summonTier===n).length);
    const oldRound=progress.round,rates=[1,2,3,4,5].map(n=>{progress.round=n;return enemySummonRate()});progress.round=oldRound;deck=old;
    return {ranks,rates,unique:new Set(choices.map(t=>DEFS[t].kaiju)).size};
   });
   assert.deepEqual(roster.ranks,[4,5,5,2]);assert.equal(roster.unique,16);assert.deepEqual(roster.rates,[1,.7,.7,.7,.7]);
   // Touch: drag the fire pad while independently moving with the left pad.
   const ab=await p.locator('#atkBtn').boundingBox(),cdp=await p.context().newCDPSession(p);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:ab.x+ab.width/2,y:ab.y+ab.height/2,id:71}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:ab.x+ab.width/2+35,y:ab.y+ab.height/2-35,id:71}]});
   await p.evaluate(()=>{input.x=-1;input.y=0;heroMove(.2);});assert.ok(Math.abs(await p.evaluate(()=>G.ally.tang)+Math.PI/4)<1e-8);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await p.waitForFunction(()=>!input.fireHeld,null,{polling:25,timeout:2000});
   const questions=await p.evaluate(()=>{DIFF=.95;progress.round=1;return Array.from({length:1000},()=>genQ(1));});
   const clocks=questions.filter(q=>q.clock),minutes=questions.filter(q=>q.minuteStep);assert.ok(clocks.length>50&&minutes.length>50);
   for(const q of clocks){assert.ok([0,30].includes(q.clock.minute));assert.equal(q.choices.length,4);assert.ok(q.choices.includes(q.answer));const {hour,minute}=q.clock;assert.equal(q.answer,minute===0?`${hour}시 정각`:`${hour}시 ${minute}분`);}
   for(const q of minutes){assert.ok([1,2].includes(q.minuteStep.add));assert.equal(q.answer,`${q.minuteStep.minute+q.minuteStep.add}분`);assert.equal(new Set(q.choices).size,4);}
   await p.evaluate(()=>{G.mission=null;G.reward=null;G.beam=null;G.running=true;const real=genQ;try{genQ=()=>({tag:'시계',text:'바늘시계는 몇 시 몇 분일까요?',clock:{hour:3,minute:30},choices:['3시 30분','4시 정각','3시 정각','4시 30분'],answer:'3시 30분'});openMission();}finally{genQ=real;}});
   assert.equal(await p.locator('#mClock').isVisible(),true);assert.equal(await p.evaluate(()=>G.mission.max),60);
   assert.deepEqual(errors,[]);
   if(viewport.width===390){await p.waitForTimeout(100);await p.evaluate(()=>render());await p.screenshot({path:'/tmp/easy-clock.png'});for(let round=1;round<=4;round++){await p.evaluate(round=>{progress.round=round;newGame();G.running=true;G.ally.ang=-.65;G.ally.dir=[Math.cos(-.65),Math.sin(-.65)];render();syncUI();},round);await p.waitForTimeout(100);await p.evaluate(()=>render());await p.screenshot({path:`/tmp/map-${round}.png`});}}
   console.log(`PASS ${viewport.width}x${viewport.height}: 4 distinct connected maps, ground/flying routes, diagonal/independent keyboard+mouse+touch aim, shot/body alignment, easy clocks and minute arithmetic`);await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
