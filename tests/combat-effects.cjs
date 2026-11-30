const {installVoices,completeLesson,continueFlow}=require('./helpers.cjs');
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
   const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;});
   await installVoices(page);await page.goto('http://127.0.0.1:3000/');await page.locator('#startBtn').click();await page.locator('#storyStart').click();
   const hit=await page.evaluate(()=>{
    const target=spawnUnit('drone',-1,300,620)[0];target.born=0;
    heroBite(); render();
    const left=G.left;update(.01);
    return {hp:target.hp,max:target.maxHp,impact:target.impact,flash:target.flash,stop:G.hitStop,frozen:G.left===left,star:G.parts.some(p=>p.k==='impact'),artReady:kaijuArtReady,sculpt:SCULPT};
   });
   assert.ok(hit.hp<hit.max && hit.hp>0 && hit.impact>0 && hit.flash>0 && hit.stop>0 && hit.frozen && hit.star);
   assert.ok(hit.artReady && !hit.sculpt);
   const death=await page.evaluate(()=>{
    const target=G.units.find(u=>u.side<0),xp=progress.xp,kills=G.kills;
    damage(target,99999);const once=G.kills;damage(target,99999);render();
    return {kinds:G.parts.map(p=>p.k),once,twice:G.kills,kills,xp:progress.xp>xp,fragments:G.parts.filter(p=>p.k==='debris').map(p=>({z:p.z,vz:p.vz}))};
   });
   for(const kind of ['fireball','shockwave','debris','smoke','spark'])assert.ok(death.kinds.includes(kind));
   assert.equal(death.once,death.kills+1);assert.equal(death.once,death.twice);assert.ok(death.xp);
   assert.ok(death.fragments.every(p=>p.vz>0 && p.z>=0));
   await page.evaluate(()=>{
    G.nextMission=999;G.eEnergy=0;G.aiT=999;G.hitStop=0;
    // Render every friendly/enemy body with lighting active.
    ALL_CARDS.filter(t=>!DEFS[t].spell).forEach((t,i)=>spawnUnit(t,1,100+(i%3)*170,620+Math.floor(i/3)*65));
    ['drone','crab','bulwark','laser','minibot'].forEach((t,i)=>spawnUnit(t,-1,110+(i%3)*170,200+Math.floor(i/3)*100));
    G.units.forEach(u=>u.born=0);render();
   });
   if(viewport.width===390)await page.screenshot({path:'/tmp/monster-battle-explosion.png'});
   const lifecycle=await page.evaluate(()=>{
    const fragment=G.parts.find(p=>p.k==='debris'),z=fragment.z;
    update(.05);const lifted=fragment.z>z;
    for(let i=0;i<70;i++)update(.05);
    return {lifted,finite:G.parts.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)),bounded:G.parts.length<=700,expired:!G.parts.includes(fragment),frameMs:(()=>{const t=performance.now();for(let i=0;i<30;i++)render();return(performance.now()-t)/30;})()};
   });
   assert.ok(lifecycle.lifted && lifecycle.finite && lifecycle.bounded && lifecycle.expired);
   assert.deepEqual(errors,[]);
   console.log(`PASS ${viewport.width}x${viewport.height}: real shot impact, hit stop, kill explosion/XP once, 3D debris gravity/expiry, all models; render ${lifecycle.frameMs.toFixed(1)} ms/frame (headless)`);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
