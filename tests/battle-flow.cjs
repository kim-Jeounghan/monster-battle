const {installVoices,completeLesson,continueFlow}=require('./helpers.cjs');
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
   const page=await browser.newPage({viewport,hasTouch:viewport.width<900}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;});
   await installVoices(page);await page.goto('http://127.0.0.1:3000/');await page.locator('#startBtn').click();await page.locator('#storyStart').click();
   await page.evaluate(()=>{G.nextMission=999;G.aiT=999;G.enemy.cd=999;syncUI();render();});
   assert.equal(await page.locator('#rosterPreview').isVisible(),true);
   assert.equal(await page.locator('#hand .card').count(),8);
   assert.equal(await page.locator('#hand button').count(),0);
   await page.locator('#hand .card').first().click();assert.equal(await page.evaluate(()=>G.mission),null);
   await page.evaluate(()=>{for(let i=0;i<90;i++)update(.05);syncUI();});
   assert.equal(await page.locator('#rosterPreview').isVisible(),false);
   assert.equal(await page.locator('#hand .card').count(),0);
   // The actual summoned Mechagodzilla walks over a bridge and fires at the boss.
   const mech=await page.evaluate(()=>{
    const u=spawnUnit('crystal',1,150,700)[0],initial={x:u.x,y:u.y,hp:u.hp},bossHP=G.enemy.hp;
    for(let i=0;i<270;i++)update(.05);
    return {initial,x:u.x,y:u.y,hp:u.hp,alive:G.units.includes(u),build:!!u.d.build,life:u.d.life,bossDamaged:G.enemy.hp<bossHP};
   });
   assert.equal(mech.build,false);assert.equal(mech.life,undefined);
   assert.ok(mech.y<480 && mech.y<mech.initial.y && mech.alive && mech.bossDamaged);
   assert.equal(mech.hp,mech.initial.hp);
   const shield=await page.evaluate(()=>{
    const hp=G.ally.hp,hit=SFX.hit;let sounds=0;G.ally.sh=300;
    try{SFX.hit=(...a)=>{if(a[0]==='shield')sounds++;hit(...a);};damage(G.ally,100);return {intact:G.ally.hp===hp,sounds};}
    finally{SFX.hit=hit;G.ally.sh=0;}
   });
   assert.ok(shield.intact && shield.sounds===1);
   // Incoming damage now has the same physical feedback, plus a red edge flash.
   const hurt=await page.evaluate(()=>{
    G.impactCooldown=0;G.parts=[];damage(G.ally,100);render();
    return {flash:G.hurtFlash,stop:G.hitStop,recoil:G.ally.impact,sparks:G.parts.filter(p=>p.k==='spark').length,impact:G.parts.some(p=>p.k==='impact')};
   });
   assert.ok(hurt.flash>0 && hurt.stop>=.06 && hurt.recoil>.24 && hurt.sparks>=10 && hurt.impact);
   // Listen to the synthesized output through an analyser, then verify mute still works.
   if(viewport.width===390){
    await page.evaluate(()=>{musicBus.gain.value=0;window.testAnalyser=AC.createAnalyser();audioOutput.connect(testAnalyser);lastHit=-1;SFX.hit('hit',1);});
    await page.waitForTimeout(45);
    const rms=await page.evaluate(()=>{const v=new Float32Array(testAnalyser.fftSize);testAnalyser.getFloatTimeDomainData(v);return Math.sqrt(v.reduce((s,n)=>s+n*n,0)/v.length);});
    assert.ok(rms>0.0001,'impact sound produces a nonzero waveform');
    await page.evaluate(()=>setMute(true));await page.waitForTimeout(180);
    await page.evaluate(()=>{lastHurt=-1;SFX.hit('hurt',1);});await page.waitForTimeout(50);
    const quiet=await page.evaluate(()=>{const v=new Float32Array(testAnalyser.fftSize);testAnalyser.getFloatTimeDomainData(v);return Math.sqrt(v.reduce((s,n)=>s+n*n,0)/v.length);});
    assert.ok(quiet<rms*.1,'mute suppresses the stronger impact sound');
    await page.evaluate(()=>setMute(false));
   }
   async function win(){
    await page.evaluate(()=>{G.hitStop=0;damage(G.enemy,999999,'#fff',true);for(let i=0;i<60;i++)update(.05);});
    await page.locator('#againBtn').click();
    await page.locator('#lessonScr').waitFor({state:'visible'});
   }
   await win();
   assert.equal(await page.evaluate(()=>progress.round),1);
   assert.equal(await page.locator('.timesFact').count(),9);
   assert.equal(await page.locator('.timesFact').last().innerText(),'2 × 9 = 18');
   const frozen=await page.evaluate(()=>({left:G.left,hp:G.ally.hp}));
   await page.evaluate(()=>{finishLesson();update(1);});
   assert.deepEqual(await page.evaluate(()=>({left:G.left,hp:G.ally.hp})),frozen);
   assert.equal(await page.evaluate(()=>progress.round),1);
   assert.equal(await page.locator('#lessonContinue').isDisabled(),true);
   if(viewport.width===390)await page.screenshot({path:'/tmp/monster-times-table.png'});
   await completeLesson(page);await continueFlow(page);
   assert.equal(await page.evaluate(()=>progress.round),2);
   assert.equal(await page.evaluate(()=>G.running && !G.lesson),true);
   await page.evaluate(()=>{G.nextMission=999;G.aiT=999;syncUI();});
   assert.equal(await page.locator('#rosterPreview').isVisible(),true);
   await win();
   assert.equal(await page.locator('.timesFact').last().innerText(),'3 × 9 = 27');
   await completeLesson(page);await continueFlow(page);
   await page.evaluate(()=>finishLesson()); // A stale double click cannot skip another stage.
   assert.equal(await page.evaluate(()=>progress.round),3);
   await page.evaluate(()=>{G.nextMission=999;damage(G.ally,999999,'#fff',true);for(let i=0;i<60;i++)update(.05);});
   await page.locator('#againBtn').click();await continueFlow(page);
   assert.equal(await page.evaluate(()=>progress.round),3);
   assert.equal(await page.locator('#lessonScr').isVisible(),false);
   assert.deepEqual(errors,[]);
   console.log(`PASS ${viewport.width}x${viewport.height}: temporary readonly roster, walking/firing Mechagodzilla, incoming hit response, multiplication transition/auto/manual/retry${viewport.width===390?', impact waveform and mute':''}`);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
