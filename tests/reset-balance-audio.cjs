const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {installVoices}=require('./helpers.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
   const page=await browser.newPage({viewport,hasTouch:viewport.width<900}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await installVoices(page);await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;});await page.goto('http://127.0.0.1:3000/');
   await page.evaluate(()=>{localStorage.setItem('mb_growth',JSON.stringify({round:4,level:8,xp:11,attack:4,defense:6}));localStorage.setItem('mb_deck',JSON.stringify(['lumina','jetshark','sparkmite','firebat','rockarma','crystal','frostwing','evolved']));});
   await page.reload();await page.locator('#startBtn').click();await page.locator('#storyStart').click();
   const balance=await page.evaluate(()=>{
    const hp=G.ally.hp,oldMax=LEADER.hp+(progress.level-1)*250;
    const oldHit=100/(1+progress.defense*.08+(progress.level-1)*.03)*.5;
    damage(G.ally,100);const hit=hp-G.ally.hp;
    const summon=spawnUnit('evolved',1,150,750)[0];
    gainXP(xpNeeded()-progress.xp);
    return {maxBefore:hp,expected:Math.round(Math.round(oldMax*.35)*1.2),hit,oldHit,summonMax:summon.maxHp,level:progress.level,newMax:G.ally.maxHp};
   });
   assert.equal(balance.maxBefore,2836);assert.equal(balance.maxBefore,balance.expected);
   assert.ok(Math.abs(balance.hit-balance.oldHit*1.2)<1e-8);
   assert.equal(balance.summonMax,5400);assert.equal(balance.newMax,2940);assert.equal(balance.level,9);
   const pacing=await page.evaluate(()=>{
    const rows=[];
    for(const level of [1,3,8]){
     progress={round:1,level,xp:0,attack:0,defense:0};newGame();
     const previousRequirement=40+(level-1)*20,needed=xpNeeded();
     gainXP(previousRequirement);const halfLevel=progress.level,halfXp=progress.xp;
     gainXP(previousRequirement);
     rows.push({level,needed,previousRequirement,halfLevel,halfXp,fullLevel:progress.level,xp:progress.xp});
    }
    return rows;
   });
   for(const p of pacing){assert.equal(p.needed,p.previousRequirement*2);assert.equal(p.halfLevel,p.level);assert.equal(p.halfXp,p.previousRequirement);assert.equal(p.fullLevel,p.level+1);assert.equal(p.xp,0);}
   await page.evaluate(()=>{G.running=true;});
   const deck=await page.evaluate(()=>localStorage.getItem('mb_deck'));
   await page.locator('#tacticsBtn').click();
   if(viewport.width<900)await page.locator('#resetFromStory').tap();else await page.locator('#resetFromStory').click();
   assert.equal(await page.locator('#startScr').isVisible(),true);
   assert.match(await page.locator('#resetNotice').innerText(),/초기화 완료/);
   assert.match(await page.locator('#savedGrowthSummary').innerText(),/Lv\.1/);
   assert.deepEqual(await page.evaluate(()=>progress),{round:1,level:1,xp:0,attack:0,defense:0});
   assert.equal(await page.evaluate(()=>localStorage.getItem('mb_deck')),deck);
   await page.reload();assert.equal(await page.evaluate(()=>progress.level),1);assert.equal(await page.evaluate(()=>G.ally.maxHp),2100);
   // The start-screen button itself must be tappable, even on a short landscape display.
   await page.evaluate(()=>{progress={round:8,level:10,xp:5,attack:7,defense:7};saveProgress();newGame();});
   if(viewport.width<900)await page.locator('#resetProgress').tap();else await page.locator('#resetProgress').click();
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mb_growth')).level),1);
   assert.match(await page.locator('#savedGrowthSummary').innerText(),/STAGE 1/);
   if(viewport.width===390)await page.screenshot({path:'/tmp/reset-growth-fixed.png'});
   assert.deepEqual(errors,[]);
   console.log(`PASS ${viewport.width}x${viewport.height}: visible/tappable reset, persistence, deck retained, Burning HP +20%, received damage +20%, level-up health curve and doubled XP thresholds`);
   await page.close();
  }
  // Use actual HTML audio and actual bundled MP3s with the speech API entirely absent.
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{Object.defineProperty(window,'speechSynthesis',{value:undefined,configurable:true});window.SpeechSynthesisUtterance=undefined;});
  await page.goto('http://127.0.0.1:3000/');await page.locator('#startBtn').click();
  await page.waitForFunction(()=>narrator.player && narrator.player.currentTime>.4 && !narrator.player.paused,{},{timeout:15000});
  const primary=await page.evaluate(()=>({mode:narrator.mode,native:typeof speechSynthesis,src:narrator.player.currentSrc,duration:narrator.player.duration}));
  assert.equal(primary.mode,'recorded');assert.equal(primary.native,'undefined');assert.match(primary.src,/story-city\.mp3\?/);assert.ok(primary.duration>10);
  await page.evaluate(()=>{window.voiceAnalyser=AC.createAnalyser();window.voiceSource=AC.createMediaElementSource(narrator.player);voiceSource.connect(voiceAnalyser);voiceAnalyser.connect(AC.destination);});
  let maxRms=0;
  for(let i=0;i<5;i++){await page.waitForTimeout(100);maxRms=Math.max(maxRms,await page.evaluate(()=>{const v=new Float32Array(voiceAnalyser.fftSize);voiceAnalyser.getFloatTimeDomainData(v);return Math.sqrt(v.reduce((s,n)=>s+n*n,0)/v.length);}));}
  assert.ok(maxRms>.0001,'bundled Korean voice produces real audio, not just speech callbacks');
  await page.locator('#storyStart').click();assert.ok(await page.evaluate(()=>narrator.player.paused));
  await page.evaluate(()=>{G.running=false;G.over=true;G.result='win';endGame();});await page.locator('#againBtn').click();
  assert.equal(await page.locator('#lessonContinue').isDisabled(),true);
  await page.waitForFunction(()=>G.lesson.row>=1 && new URL(narrator.player.currentSrc).pathname.endsWith('lesson-table-2.mp3') && narrator.player.currentTime>.1,{},{timeout:15000});
  assert.equal(await page.evaluate(()=>narrator.mode),'recorded');
  assert.match(await page.evaluate(()=>narrator.player.currentSrc),/lesson-table-2\.mp3\?/);
  assert.equal(await page.locator('#lessonContinue').isDisabled(),true);
  assert.deepEqual(errors,[]);
  console.log(`PASS real MP3 playback without speechSynthesis: story waveform RMS ${maxRms.toFixed(4)}, sequential multiplication audio and study gate`);
  await page.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
