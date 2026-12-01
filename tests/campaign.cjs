const {chromium}=require('playwright-core');const assert=require('node:assert/strict');
const {installVoices,completeLesson,continueFlow}=require('./helpers.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
   const page=await browser.newPage({viewport}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await installVoices(page);await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;});
   await page.goto('http://127.0.0.1:3000/');await page.locator('#startBtn').click();
   assert.equal(await page.locator('#storyScr').isVisible(),true);
   const intro=await page.evaluate(()=>{const left=G.left;update(10);return {stopped:G.left===left&&!G.running,voice:__spoken.at(-1),why:$('storyWhy').textContent};});
   assert.ok(intro.stopped);assert.match(intro.why,/해킹/);assert.equal(intro.voice.lang,'ko-KR');assert.match(intro.voice.text,/방어력/);
   if(viewport.width===390)await page.screenshot({path:'/tmp/monster-story.png'});
   await page.locator('#storyStart').click();
   const basic=await page.evaluate(()=>{
    DIFF=.95;let mult=0;
    const early=Array.from({length:600},()=>genQ(1));
    for(const q of early){if(q.text.includes('×'))mult++;}
    const later=[];for(const round of [5,12,30]){progress.round=round;later.push(...Array.from({length:100},()=>genQ()));}
    progress.round=1;
    return {early,later,mult,tier:questionTier()};
   });
   assert.ok(basic.mult>100 && basic.mult<400);assert.equal(basic.tier,1);
   for(const q of basic.early){if(q.clock||q.minuteStep)continue;assert.match(q.text,/^\d+ [+−×] \d+ = \?$/);if(q.text.includes('×')){const [a,,b]=q.text.split(' ').map(x=>Number(x));assert.ok(a===2||b===2);assert.ok(a<=6&&b<=6);}}
   for(const q of basic.later.filter(q=>!q.clock&&!q.minuteStep))assert.match(q.text,/^\d+ [+−×] \d+ = \?$/);
   const armor=await page.evaluate(()=>{
    const hp=G.enemy.hp;damage(G.enemy,100,'#fff',false,0);const normal=hp-G.enemy.hp;
    const hp2=G.enemy.hp;damage(G.enemy,100,'#fff',false,.7);return {normal,piercing:hp2-G.enemy.hp};
   });assert.ok(armor.piercing>armor.normal);
   const missile=await page.evaluate(()=>{
    G.stageState.nextHazard=0;tickCampaign(.01);const h=G.hazards[0],before=h.left;
    G.hitStop=0;openMission();update(.5);const paused=h.left===before;G.mission=null;$('mission').classList.remove('on');
    G.ally.x+=170;const hp=G.ally.hp;tickCampaign(2);const dodged=hp===G.ally.hp;
    G.stageState.nextHazard=0;tickCampaign(.01);tickCampaign(2);return {paused,dodged,hit:G.ally.hp<hp};
   });assert.ok(missile.paused && missile.dodged && missile.hit);
   const forest=await page.evaluate(()=>{
    progress.round=2;newGame();G.running=true;G.nextMission=999;G.aiT=999;G.enemy.cd=999;G.stageState.nextHazard=999;
    const before=G.enemy.hp;G.ally.x=130;G.ally.y=750;G.ally.hp-=200;const hp=G.ally.hp;tickCampaign(1);
    const kong=spawnUnit('ironturtle',1,300,400)[0],mecha=spawnUnit('crystal',1,320,400)[0];
    return {airborne:G.enemy.airborne,healed:G.ally.hp>hp,kongCannot:!canHit(kong,G.enemy),mechaCan:!!canHit(mecha,G.enemy),deck:stagePlan().deck};
   });assert.ok(forest.airborne&&forest.healed&&forest.kongCannot&&forest.mechaCan);assert.ok(forest.deck.filter(t=>t==='minibot').length>=3);
   const healer=await page.evaluate(()=>{
    G.units=[];G.ally.x=300;G.ally.y=820;G.ally.hp=G.ally.maxHp*.5;const initialHp=G.ally.hp;
    const moth=spawnUnit('lumina',1,300,760)[0],foe=spawnUnit('crab',-1,300,650)[0];moth.born=foe.born=0;foe.cd=999;foe.d={...foe.d,spd:0};
    const hp=foe.hp;for(let i=0;i<110;i++)update(.05);
    return {healed:G.ally.hp>initialHp,noAttack:foe.hp===hp && !G.projs.some(p=>p.side===1),dmg:moth.d.dmg,role:moth.d.role};
   });assert.ok(healer.healed&&healer.noAttack);assert.equal(healer.dmg,0);
   const mortar=await page.evaluate(()=>{
    G.units=[];G.projs=[];G.hitStop=0;const gun=spawnUnit('spider',1,300,700)[0];gun.born=0;
    const targets=[spawnUnit('crab',-1,300,500)[0],spawnUnit('crab',-1,320,510)[0],spawnUnit('crab',-1,345,510)[0]];
    targets.forEach(u=>{u.born=0;u.cd=999;u.d={...u.d,spd:0};});const health=targets.map(u=>u.hp);
    unitAttack(gun,targets[0]);gun.cd=999;update(.05);const arc=G.projs.some(p=>p.visualZ>0);
    for(let i=0;i<35;i++)update(.05);return {arc,allHit:targets.every((u,i)=>u.hp<health[i])};
   });assert.ok(mortar.arc&&mortar.allHit);
   const tank=await page.evaluate(()=>{
    G.units=[];const guard=spawnUnit('rockarma',1,400,600)[0],foe=spawnUnit('crab',-1,300,600)[0];G.ally.x=300;G.ally.y=620;
    const k=spawnUnit('ironturtle',1,300,500)[0];
    return {taunted:pickTarget(foe)===guard,bossPriority:pickTarget(k)===null,bossRatio:roleDamage(k.d,G.enemy,100)/roleDamage(k.d,foe,100),longRange:DEFS.crystal.range>240};
   });assert.ok(tank.taunted&&tank.bossPriority&&tank.bossRatio>=5&&tank.longRange);
   const triple=await page.evaluate(()=>{
    G.units=[];G.fx=[];const g=spawnUnit('magma',1,300,350)[0];
    const a=spawnUnit('crab',-1,280,260)[0],b=spawnUnit('crab',-1,320,270)[0];G.enemy.x=300;G.enemy.y=200;
    const health=[G.enemy.hp,a.hp,b.hp];unitAttack(g,G.enemy);
    return {beams:G.fx.filter(f=>f.k==='rolebeam').length,hits:[G.enemy,a,b].every((u,i)=>u.hp<health[i])};
   });assert.equal(triple.beams,3);assert.ok(triple.hits);
   const valley=await page.evaluate(()=>{
    progress.round=3;newGame();G.stageState.clock=6;tickCampaign(.1);const closed=G.enemy.armor;
    G.stageState.clock=14;tickCampaign(.1);
    G.ally.x=300;G.ally.y=500;const healer=spawnUnit('lumina',1,300,800)[0];tickHealer(healer,.5);const windMove=Math.hypot(healer.x-300,healer.y-800);
    progress.round=1;healer.x=300;healer.y=800;tickHealer(healer,.5);const normalMove=Math.hypot(healer.x-300,healer.y-800);progress.round=3;
    return {closed,open:G.enemy.armor,windMove,normalMove,flying:campaignSpeed({d:{fly:1},y:500}),ground:campaignSpeed({d:{fly:0},y:500})};
   });assert.ok(valley.closed>valley.open && valley.flying<1 && valley.ground>1 && valley.windMove<valley.normalMove*.8);
   const ocean=await page.evaluate(()=>{
    progress.round=4;newGame();G.running=true;G.nextMission=999;G.aiT=999;G.enemy.cd=999;G.stageState.nextHazard=999;G.enemy.hp-=500;
    const s=spawnUnit('frostwing',1,300,250)[0];s.born=0;unitAttack(s,G.enemy);s.cd=999;
    for(let i=0;i<30;i++)update(.05);
    const sealed=G.enemy.regenSeal>0,hp=G.enemy.hp;tickCampaign(1);const noRegen=G.enemy.hp===hp;G.enemy.regenSeal=0;tickCampaign(1);const regen=G.enemy.hp>hp;
    G.units=[];const air=spawnUnit('firebat',1,130,MID+110)[0],ground=spawnUnit('sparkmite',1,430,MID+110)[0];
    G.ally.y=880;G.stageState.nextHazard=0;tickCampaign(.01);const ah=air.hp,gh=ground.hp;tickCampaign(2);
    return {sealed,noRegen,regen,airSafe:air.hp===ah,groundHit:ground.hp<gh};
   });assert.ok(ocean.sealed&&ocean.noRegen&&ocean.regen&&ocean.airSafe&&ocean.groundHit);
   // No click, Enter, or a single long timer tick can bypass the reading.
   await page.evaluate(()=>{progress.round=1;newGame();G.running=false;G.over=true;G.result='win';showLesson();});
   await page.evaluate(()=>{G.lesson.voiceDone=false;});
   assert.equal(await page.locator('#lessonContinue').isDisabled(),true);
   await page.keyboard.press('Enter');await page.evaluate(()=>{finishLesson();update(2.3);});assert.equal(await page.evaluate(()=>progress.round),1);
   const earlyPhase=await page.evaluate(()=>G.lesson.phase);assert.equal(earlyPhase,'reading');
   await page.evaluate(()=>{narrator.player.ended=true;narrator.player.onended?.();});
   for(let i=0;i<9;i++){if(await page.evaluate(()=>G.lesson.phase==='review'))break;await page.evaluate(()=>update(3));}
   const correct=await page.evaluate(()=>G.lesson.correct);
   await page.locator(`#lessonReviewChoices button:not([data-answer="${correct}"])`).first().click();
   assert.equal(await page.evaluate(()=>G.lesson.reviewIndex),0);assert.equal(await page.locator('#lessonContinue').isDisabled(),true);
   await completeLesson(page);
   const spoken=await page.evaluate(()=>__spoken.filter(s=>/^(이일은|이[이삼사오육칠팔구]) /.test(s.text)));
   assert.equal(spoken.length,1);assert.match(spoken[0].text,/^이일은 이, 이이 사/);assert.match(spoken[0].text,/이구 십팔\.$/);
   assert.match(await page.locator('#lessonReviewQuestion').innerText(),/^2 × [2-9] = \?$/);
   assert.equal(await page.locator('#storyScr').isVisible(),true);assert.equal(await page.evaluate(()=>progress.round),2);
   await page.locator('#storyStart').click();await page.locator('#tacticsBtn').click();
   const time=await page.evaluate(()=>G.left);await page.evaluate(()=>update(10));assert.equal(await page.evaluate(()=>G.left),time);
   if(viewport.width===390)await page.screenshot({path:'/tmp/monster-campaign-story.png'});
   await page.locator('#storyStart').click();assert.ok(await page.evaluate(()=>G.running&&!G.briefing));
   assert.deepEqual(errors,[]);
   console.log(`PASS ${viewport.width}x${viewport.height}: story/TTS request, beginner easy multiplication, 4 live stage mechanics, healer/tank/mortar/sniper/boss/triple/freeze roles, unskippable spoken lesson+review`);
   await page.close();
  }
  // Realistic language-unavailable path: it must not silently count as narration done.
  const p=await browser.newPage();await installVoices(p,'error');await p.addInitScript(()=>{window.requestAnimationFrame=()=>0;});await p.goto('http://127.0.0.1:3000/');await p.locator('#startBtn').click();await p.locator('#storyStart').click();
  await p.evaluate(()=>{G.running=false;G.over=true;G.result='win';showLesson();});
  await p.waitForFunction(()=>G.lesson.failed);
  await p.evaluate(()=>{update(100);finishLesson();});assert.equal(await p.evaluate(()=>progress.round),1);
  await p.locator('#lessonReadMode').click();await completeLesson(p);assert.equal(await p.evaluate(()=>progress.round),2);
  console.log('PASS unavailable Korean voice: explicit fallback, timed reading and review still required');
  await p.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
