const {installVoices,completeLesson,continueFlow}=require('./helpers.cjs');
// Run against the Python static server on port 3000. Requires playwright-core and Chromium.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try {
  for(const viewport of [{width:1280,height:900},{width:390,height:844},{width:844,height:390}]){
   const context=await browser.newContext({viewport,hasTouch:viewport.width<900});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await installVoices(page);await page.goto('http://127.0.0.1:3000/');
   await page.locator('#deckBtn').click();
   assert.equal(await page.locator('.dcard').count(),12);
   await page.locator('#deckOk').click();
   await page.locator('#startBtn').click();await page.locator('#storyStart').click();
   const initial=await page.evaluate(()=>{
    const questions=Array.from({length:200},genQ);
    return {tier:questionTier(),questions,hp:DEFS.lumina.hp,dmg:DEFS.lumina.dmg};
   });
   assert.equal(initial.tier,1);assert.equal(initial.hp,414);assert.equal(initial.dmg,0);
   for(const q of initial.questions){
    if(q.clock||q.minuteStep)continue;
    assert.match(q.text,/^[1-9] [+−×] [1-9] = \?$/);
    assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);
    const [a,op,b]=q.text.split(' ');assert.equal(Number(q.answer),op==='+'?+a+(+b):op==='×'?+a*(+b):+a-(+b));
   }
   // The quiz button requests a question; the brief roster cannot summon.
   await page.locator('#quizBtn').click();
   assert.equal(await page.evaluate(()=>G.deployed),0);
   assert.equal(await page.evaluate(()=>G.mission.max),await page.evaluate(()=>G.mission.q.clock||G.mission.q.minuteStep?60:50));
   const frozen=await page.evaluate(()=>({left:G.left,x:G.ally.x,hp:G.enemy.hp}));
   await page.keyboard.press('Space');await page.waitForTimeout(150);
   assert.deepEqual(await page.evaluate(()=>({left:G.left,x:G.ally.x,hp:G.enemy.hp})),frozen);
   async function solve(){
    await page.evaluate(()=>{if(!G.mission)openMission();});
    const i=await page.evaluate(()=>G.mission.q.choices.indexOf(G.mission.q.answer));
    await page.locator('#mAns .ans').nth(i).click();
    await page.locator('#rewardScr').waitFor({state:'visible'});
   }
   await solve();
   const paused=await page.evaluate(()=>G.left);await page.waitForTimeout(150);
   assert.equal(await page.evaluate(()=>G.left),paused);
   await page.getByRole('button',{name:'⚔️ 공격력 +1',exact:false}).click();
   assert.equal(await page.evaluate(()=>progress.attack),1);
   await page.evaluate(()=>claimReward('attack'));
   assert.equal(await page.evaluate(()=>progress.attack),1); // Reward cannot be claimed twice.
   await solve();await page.getByRole('button',{name:'🛡️ 방어력 +1',exact:false}).click();
   assert.equal(await page.evaluate(()=>progress.defense),1);
   const balance=await page.evaluate(()=>{
    const enemy=spawnUnit('drone',-1,150,200)[0], ally=spawnUnit('lumina',1,150,700)[0];
    const eh=enemy.hp,ah=ally.hp;damage(enemy,100);damage(ally,100);
    return {out:eh-enemy.hp,incoming:ah-ally.hp};
   });
   assert.ok(balance.out>100 && balance.incoming<100);
   await page.selectOption('#quizTier','3');
   await solve();await page.getByRole('button',{name:'🦖 부하 소환',exact:false}).click();
   await page.locator('#rewardChoices').getByRole('button',{name:'킹기도라',exact:false}).click();
   assert.equal(await page.evaluate(()=>G.deployed),1);
   assert.ok(await page.evaluate(()=>G.units.some(u=>u.side===1 && u.type==='magma' && u.hp===2430)));
   await page.selectOption('#quizTier','0');
   await solve();await page.getByRole('button',{name:'⚡ 특수기술 발동',exact:false}).click();
   await page.getByRole('button',{name:'🛡️ 보호막',exact:false}).click();
   assert.ok(await page.evaluate(()=>G.ally.sh>0));
   await page.selectOption('#quizTier','0');
   await solve();await page.getByRole('button',{name:'⚡ 특수기술 발동',exact:false}).click();
   await page.getByRole('button',{name:'💚 재생 파동',exact:false}).click();
   await page.locator('#spBtn').click();
   assert.ok(await page.evaluate(()=>!!G.beam));
   await page.waitForFunction(()=>!G.beam);
   const leveling=await page.evaluate(()=>{
    const old=progress.level, oldKills=G.kills;
    for(let i=0;i<8;i++){const u=spawnUnit('laser',-1,150,200)[0];damage(u,999999);damage(u,999999);}
    return {level:progress.level,old,kills:G.kills-oldKills,evolution:evolution(),scale:G.ally.sc};
   });
   assert.ok(leveling.level>=3 && leveling.level>leveling.old && leveling.evolution>=1 && leveling.scale>.48);
   assert.equal(leveling.kills,8); // repeat damage never grants duplicate XP.
   await page.evaluate(()=>{damage(G.enemy,999999,'#fff',true); for(let i=0;i<50;i++)update(.05);});
   await page.locator('#againBtn').click();await continueFlow(page);
   assert.equal(await page.evaluate(()=>progress.round),2);
   assert.ok(await page.evaluate(()=>G.enemy.maxHp>LEADER.hp));
   assert.equal(await page.evaluate(()=>progress.attack),1);
   // Loss retries the same round.
   await page.evaluate(()=>{damage(G.ally,999999,'#fff',true); for(let i=0;i<50;i++)update(.05);});
   await page.locator('#againBtn').click();await continueFlow(page);
   assert.equal(await page.evaluate(()=>progress.round),2);
   // A late beginner round gives harder questions and +2 rewards.
   await page.selectOption('#quizTier','3');await page.evaluate(()=>{progress.round=5;openMission();});
   await solve();
   assert.equal(await page.evaluate(()=>G.reward.power),2);
   await page.getByRole('button',{name:'⚔️ 공격력 +2',exact:false}).click();
   assert.equal(await page.evaluate(()=>progress.attack),3);
   await page.reload();
   assert.equal(await page.evaluate(()=>progress.attack),3);
   assert.ok(await page.evaluate(()=>progress.level>=3));
   await page.locator('#startBtn').click();await page.locator('#storyStart').click();
   // Wrong answers and timeout grant no reward, and resume combat.
   await page.evaluate(()=>{openMission();answer(G.mission.q.choices.findIndex(x=>x!==G.mission.q.answer));});
   assert.equal(await page.evaluate(()=>G.reward),null);
   await page.waitForFunction(()=>!G.mission);
   await page.evaluate(()=>{openMission();G.mission.t=.01;update(.02);});
   assert.equal(await page.evaluate(()=>G.reward),null);
   await page.waitForFunction(()=>!G.mission);
   const resumed=await page.evaluate(()=>G.left);await page.waitForTimeout(120);
   assert.ok(await page.evaluate(t=>G.left<t,resumed));
   // Landscape and touch-size controls must stay inside the viewport.
   await solve();
   const box=await page.locator('#rewardChoices').boundingBox();assert.ok(box.x>=0 && box.y>=0 && box.x+box.width<=viewport.width+1 && box.y+box.height<=viewport.height+1);
   if(viewport.width===390)await page.screenshot({path:'/tmp/monster-battle-rewards.png'});
   assert.deepEqual(errors,[]);
   console.log(`PASS ${viewport.width}x${viewport.height}: questions, doubled timer, reward gating/pause, summon, skills, buffs, XP/evolution, win/loss rounds, persistence, wrong/timeout`);
   await context.close();
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
