const {installVoices,completeLesson,continueFlow}=require('./helpers.cjs');
const {chromium}=require('playwright-core');const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
   const page=await browser.newPage({viewport}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;});await installVoices(page);await page.goto('http://127.0.0.1:3000/');await page.locator('#startBtn').click();await page.locator('#storyStart').click();
   await page.evaluate(()=>{G.nextMission=999;G.aiT=999;G.enemy.cd=999;render();syncUI();});
   const image=await page.evaluate(()=>({loaded:evolvedSprite.naturalWidth>0,tier:DEFS.evolved.summonTier,hp:DEFS.evolved.hp,dmg:DEFS.evolved.dmg}));
   assert.deepEqual({tier:image.tier,hp:image.hp,dmg:image.dmg},{tier:4,hp:5400,dmg:300});assert.ok(image.loaded);
   async function solve(tier){
    await page.selectOption('#quizTier',String(tier));await page.locator('#quizBtn').click();
    assert.equal(await page.evaluate(()=>G.mission.tier),tier);
    const i=await page.evaluate(()=>G.mission.q.choices.indexOf(G.mission.q.answer));await page.locator('#mAns .ans').nth(i).click();
    await page.getByRole('button',{name:'🦖 부하 소환',exact:false}).click();
   }
   await solve(1);
   const elite=page.locator('#rewardChoices').getByRole('button',{name:'이볼브드 고질라',exact:false});
   const king=page.locator('#rewardChoices').getByRole('button',{name:'킹기도라',exact:false});
   assert.equal(await elite.isDisabled(),true);assert.equal(await king.isDisabled(),true);
   // Changing the selector after an easy answer cannot upgrade its reward.
   await page.selectOption('#quizTier','4');
   await page.evaluate(()=>{showRewards('summon');claimReward('summon','evolved');claimReward('summon','magma');});
   assert.ok(await page.evaluate(()=>G.reward.tier===1 && G.deployed===0));
   await page.locator('#rewardChoices').getByRole('button',{name:'미니라',exact:false}).click();
   assert.equal(await page.evaluate(()=>G.deployed),1);
   await solve(2);assert.equal(await king.isDisabled(),true);
   assert.equal(await page.locator('#rewardChoices').getByRole('button',{name:'라돈',exact:false}).isDisabled(),false);
   await page.locator('#rewardChoices').getByRole('button',{name:'라돈',exact:false}).click();
   await solve(3);assert.equal(await king.isDisabled(),false);assert.equal(await elite.isDisabled(),true);
   await king.click();
   // No deck edit is needed to access the new special summon.
   assert.ok(await page.evaluate(()=>!deck.includes('evolved') && summonChoices().includes('evolved')));
   await solve(4);assert.equal(await elite.isDisabled(),false);
   if(viewport.width===390)await page.screenshot({path:'/tmp/evolved-reward-menu.png'});
   await elite.click();
   const before=await page.evaluate(()=>{
    G.nextMission=999;G.units=G.units.filter(u=>u.type==='evolved');const u=G.units[0];u.x=150;u.y=650;u.born=0;return {hp:u.hp,y:u.y,deployed:G.deployed};
   });
   const action=await page.evaluate(()=>{
    const u=G.units[0],hp=G.enemy.hp;
    for(let i=0;i<300;i++)update(.05);render();syncUI();
    return {moving:u.y<650,hurtBoss:G.enemy.hp<hp,alive:G.units.includes(u),hp:u.hp,cap:G.parts.length<=700};
   });
   assert.ok(action.moving && action.hurtBoss && action.alive && action.cap);assert.equal(action.hp,before.hp);
   if(viewport.width===390){await page.waitForTimeout(50);await page.evaluate(()=>render());await page.screenshot({path:'/tmp/evolved-in-battle.png'});}
   // All challenge 4 questions are genuinely multi-step and have correct unique choices.
   const qs=await page.evaluate(()=>Array.from({length:200},()=>genQ(4)));
   for(const q of qs){
    let m=q.text.match(/^(\d+) × (\d+) ([+−]) (\d+) = \?$/),answer;
    if(m)answer=+m[1]*(+m[2])+(m[3]==='+'?1:-1)*(+m[4]);
    else {m=q.text.match(/^\((\d+) \+ (\d+)\) × (\d+) = \?$/);assert.ok(m);answer=(+m[1]+(+m[2]))*(+m[3]);}
    assert.equal(Number(q.answer),answer);assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);
   }
   // A deck without beginners still offers Minilla, so no easy question is a dead end.
   const fallback=await page.evaluate(()=>{deck=SUMMON_CARDS.filter(t=>DEFS[t].summonTier>1).slice(0,8);return summonChoices().some(t=>DEFS[t].summonTier===1);});assert.ok(fallback);
   assert.deepEqual(errors,[]);
   console.log(`PASS ${viewport.width}x${viewport.height}: tier 1/2/3/4 gates, immutable answer reward, special Evolved access, movement/combat, 200 multi-step answers, fallback summon`);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
