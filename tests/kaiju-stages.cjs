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
   const art=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');
    const tiles=Object.values(KAIJU).map(k=>{ctx.clearRect(0,0,64,64);atlasTile(ctx,k.tile,0,0,64,64);return ctx.getImageData(0,0,64,64).data.filter((n,i)=>i%4===3 && n>0).length;});
    return {ready:kaijuArtReady,width:kaijuAtlas.naturalWidth,tiles,names:Object.values(DEFS).filter(d=>!d.spell).map(d=>d.name),mapped:Object.values(DEFS).filter(d=>!d.spell).every(d=>KAIJU[d.kaiju])};
   });
   assert.ok(art.ready && art.width>1000 && art.mapped);
   assert.ok(art.tiles.every(count=>count>300 && count<4096));
   for(const n of ['모스라','킹기도라','메카고질라','콩','시모'])assert.ok(art.names.includes(n));
   await page.evaluate(()=>{G.nextMission=999;G.aiT=999;render();syncUI();});
   // Breath is ready on entry, costs no answer, and cannot be fired again immediately.
   assert.equal(await page.locator('#spBtn').isDisabled(),false);
   await page.locator('#spBtn').click();
   assert.ok(await page.evaluate(()=>!!G.beam && G.special===0 && G.mOk===0));
   await page.evaluate(()=>{for(let i=0;i<600;i++)update(.05);syncUI();});
   const halfway=await page.evaluate(()=>G.special);assert.ok(halfway>.48 && halfway<.52);
   assert.equal(await page.locator('#spBtn').isDisabled(),true);
   await page.evaluate(()=>{for(let i=0;i<610;i++)update(.05);syncUI();});
   assert.ok(await page.evaluate(()=>G.special===1 && G.mOk===0));
   await page.locator('#spBtn').click();assert.ok(await page.evaluate(()=>!!G.beam && G.special===0));
   // Math pause freezes the battlefield, and answering does not refill the breath meter.
   await page.evaluate(()=>{G.beam=null;G.special=.25;openMission();update(.5);});
   assert.equal(await page.evaluate(()=>G.special),.25);
   await page.evaluate(()=>answer(G.mission.q.choices.indexOf(G.mission.q.answer)));
   await page.getByRole('button',{name:'⚔️ 공격력 +1',exact:false}).click();
   assert.equal(await page.evaluate(()=>G.special),.25);
   const stages=[];
   for(let round=1;round<=5;round++){
    const stage=await page.evaluate(round=>{
     if(round===1){progress.round=1;newGame();G.running=true;}
     G.nextMission=999;G.aiT=999;render();syncUI();
     const px=Array.from(bg.getContext('2d').getImageData(600,650,1,1).data);
     return {key:currentStage().key,name:currentStage().name,boss:G.enemy.kaiju,round:progress.round,px};
    },round);
    stages.push(stage);assert.equal(stage.round,round);
    if(viewport.width===390 && round<=4){
     await page.evaluate(()=>{G.units=[];spawnUnit('magma',1,180,740);spawnUnit('lumina',1,420,750);G.units.forEach(u=>u.born=0);render();});
     await page.screenshot({path:`/tmp/monster-${stage.key}.png`});
    }
    if(round<5){
     await page.evaluate(()=>{damage(G.enemy,999999,'#fff',true);for(let i=0;i<55;i++)update(.05);});
     await page.locator('#againBtn').click();await continueFlow(page);
    }
   }
   assert.deepEqual(stages.map(s=>s.key),['city','forest','valley','ocean','city']);
   assert.equal(new Set(stages.slice(0,4).map(s=>s.px.join(','))).size,4);
   assert.deepEqual(stages.slice(0,4).map(s=>s.boss),['mecha','ghidorah','gigan','shin']);
   // Reload preserves stage selection; losing never advances it.
   await page.reload();await page.locator('#startBtn').click();await page.locator('#storyStart').click();
   assert.equal(await page.evaluate(()=>progress.round),5);
   await page.evaluate(()=>{G.nextMission=999;G.aiT=999;damage(G.ally,999999,'#fff',true);for(let i=0;i<55;i++)update(.05);});
   await page.locator('#againBtn').click();await continueFlow(page);assert.equal(await page.evaluate(()=>progress.round),5);
   const fits=await page.evaluate(()=>{const c=cv.getBoundingClientRect(),s=$('stage').getBoundingClientRect();return c.top>=s.top-1 && c.bottom<=s.bottom+1 && c.left>=s.left-1 && c.right<=s.right+1;});
   assert.ok(fits,'canvas and health bars fit the resized stage');
   assert.deepEqual(errors,[]);
   console.log(`PASS ${viewport.width}x${viewport.height}: all 17 character images, character mapping, independent 60s breath, quiz pause, stage win/loss/persistence, 4 distinct backgrounds/bosses`);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
