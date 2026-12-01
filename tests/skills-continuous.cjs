const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {installVoices}=require('./helpers.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}});await installVoices(p);await p.addInitScript(()=>{requestAnimationFrame=()=>0;});
  await p.goto('http://127.0.0.1:3000/');await p.locator('#startBtn').click();await p.locator('#storyStart').click();
  const skills=await p.evaluate(()=>{
   progress=freshProgress();newGame();G.running=true;
   const reward=type=>{G.reward={power:1,tier:1};claimReward('skill',type);};
   const target=spawnUnit('crab',-1,300,700)[0];target.hp=target.maxHp=10000;target.born=0;
   reward('thunder');const thunder=G.fx.find(f=>f.k==='thunder').d.dmg;G.running=false;update(.3);const thunderHit=10000-target.hp;
   G.units=[];const ally=spawnUnit('crab',1,G.ally.x,G.ally.y-25)[0];G.running=true;reward('shield');const shield=[G.ally.sh,ally.sh];
   castSpell('shield',-1,G.enemy.x,G.enemy.y);const enemyShield=G.enemy.sh;
   G.ally.hp=100;reward('heal');const healed=G.ally.hp-100,maxHp=G.ally.maxHp;
   reward('charge');const duration=G.buff;
   G.units=[];G.ally.x=300;G.ally.y=880;input.x=1;input.y=0;G.buff=0;heroMove(.1);const normal=G.ally.x-300;
   G.ally.x=300;G.buff=duration;heroMove(.1);const fast=G.ally.x-300;input.x=0;
   const ratios=[];
   for(const type of ['crystal','evolved']){
    G.units=[];const u=spawnUnit(type,1,300,700)[0],t=spawnUnit('crab',-1,300,500)[0];t.hp=t.maxHp=10000;
    G.buff=0;unitAttack(u,t);const base=10000-t.hp;t.hp=10000;G.buff=duration;unitAttack(u,t);ratios.push((10000-t.hp)/base);
   }
   return {thunder,thunderHit,shield,enemyShield,healed,maxHp,duration,moveRatio:fast/normal,ratios};
  });
  assert.equal(skills.thunder,810);assert.equal(skills.thunderHit,810);assert.deepEqual(skills.shield,[390,390]);assert.equal(skills.enemyShield,260);
  assert.equal(skills.healed,skills.maxHp*.375);assert.equal(skills.duration,7);assert.ok(Math.abs(skills.moveRatio-1.375)<1e-8);
  for(const ratio of skills.ratios)assert.ok(Math.abs(ratio-1.45)<1e-8);
  console.log('PASS real reward effects: thunder damage x2, shields/heal +50%, charge attack/movement bonuses +50%, enemy shield unchanged');await p.close();
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.lessonLoads=0;window.lessonPlays=0;const load=HTMLMediaElement.prototype.load,play=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.load=function(){if(this.src.includes('lesson-table-'))lessonLoads++;return load.apply(this,arguments);};
   HTMLMediaElement.prototype.play=function(){if(this.src.includes('lesson-table-'))lessonPlays++;return play.apply(this,arguments);};
   Object.defineProperty(window,'speechSynthesis',{value:undefined,configurable:true});window.SpeechSynthesisUtterance=undefined;
  });
  await page.goto('http://127.0.0.1:3000/');await page.locator('#startBtn').click();await page.locator('#storyStart').click();
  await page.evaluate(()=>{G.running=false;G.over=true;G.result='win';endGame();});await page.locator('#againBtn').click();
  await page.waitForFunction(()=>G.lesson.row>=2&&!narrator.player.paused,{},{timeout:15000});
  const continuous=await page.evaluate(()=>({loads:lessonLoads,plays:lessonPlays,cue:LESSON_CUES[G.lesson.table].starts[2],time:narrator.player.currentTime,row:G.lesson.row,phase:G.lesson.phase}));
  assert.equal(continuous.loads,1);assert.equal(continuous.plays,1);assert.equal(continuous.phase,'reading');assert.ok(continuous.time>=continuous.cue);
  assert.equal(await page.locator('#lessonContinue').isDisabled(),true);assert.doesNotMatch(await page.locator('#lessonCountdown').innerText(),/\d\s*\/\s*\d/);
  // Replay seeks to the current row, then keeps playing the same complete table.
  const cue=await page.evaluate(()=>LESSON_CUES[G.lesson.table].starts[G.lesson.row]);await page.locator('#lessonReplay').click();
  await page.waitForFunction(cue=>Math.abs(narrator.player.currentTime-cue)<.5&&!narrator.player.paused,cue,{timeout:5000});
  await page.evaluate(()=>{narrator.player.currentTime=narrator.player.duration-.3;});
  await page.waitForFunction(()=>G.lesson.phase==='review',{},{timeout:5000});
  assert.match(await page.locator('#lessonReviewQuestion').innerText(),/^2 × [2-9] = \?$/);
  assert.equal(await page.locator('#lessonContinue').isDisabled(),true);
  for(let i=0;i<2;i++){
   assert.doesNotMatch(await page.locator('#lessonReviewQuestion').innerText(),/\//);
   const a=await page.evaluate(()=>G.lesson.correct);await page.locator(`#lessonReviewChoices button[data-answer="${a}"]`).click();
  }
  assert.equal(await page.locator('#lessonContinue').isDisabled(),false);assert.deepEqual(errors,[]);
  console.log('PASS real uninterrupted table playback through 3 rows with one load/play; replay seeks correctly; actual audio end gates review; both questions omit fraction counters');
  await page.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
