'use strict';
const CAMPAIGN={
 city:{title:'도쿄의 마지막 대피로',enemy:'mecha',why:'도시를 지키던 메카고질라 한 기가 오염 신호에 해킹됐어요. 도쿄의 에너지 코어를 빼앗으려고 대피로를 공격하고 있어요.',goal:'메카고질라를 멈추고 대피로와 첫 번째 코어를 지켜 주세요. 코어의 신호는 거대한 숲으로 이어져요.',strategy:'방어력을 먼저 올리고 모스라로 체력을 지켜요. 빨간 미사일 표적이 생기면 움직여 피하세요. 중급 안기라스는 적의 공격을 대신 받고, 상급 아군 메카고질라의 관통 레이저는 보스 장갑을 뚫어요.',basic:'기초 추천: 방어력 강화 + 모스라. 이동으로 미사일을 피하고 고질라의 광선을 쏘세요.',rule:'보스 장갑 35% · 빨간 표적은 이동해서 회피',deck:['drone','crab','missile','bulwark','drone','crab','missile','laser'],spawnRate:.85,enemyHP:1,armor:.35},
 forest:{title:'숲의 생명 코어를 구하라',enemy:'ghidorah',why:'도시에서 탈출한 오염 신호가 킹기도라를 불러냈어요. 킹기도라는 숲의 생명 코어를 먹으려고 배트라와 메가로 무리를 몰고 왔어요.',goal:'날아다니는 킹기도라의 공격을 막고 숲의 생명 코어를 되찾으세요. 남은 신호가 계곡의 가이강에게 흘러가고 있어요.',strategy:'공격력만 올리기보다 졸개를 먼저 정리하세요. 초급 배트라의 범위 공격과 모스라의 치유를 함께 써요. 중급 헤도라는 많은 졸개를 한 번에 녹여요. 킹기도라는 공중 보스이므로 대공 공격이나 고질라의 광선으로 마무리하세요. 초록 치유 지대도 이용하세요.',basic:'기초 추천: 배트라 소환 + 모스라 치유. 졸개를 치운 뒤 광선으로 공중 보스를 공격하세요.',rule:'졸개 대군 · 초록 원 안에서 아군 회복 · 보스는 공중',deck:['drone','minibot','minibot','drone','crab','drone','minibot','missile'],spawnRate:1.3,enemyHP:.85,armor:.05},
 valley:{title:'계곡의 코어 운송대를 막아라',enemy:'gigan',why:'가이강이 빼앗은 코어를 바다로 옮기려 계곡을 막아섰어요. 단단한 장갑과 호위병으로 시간을 벌고 있어요.',goal:'코어가 바다의 오염원에 닿기 전에 가이강을 제압하세요. 장갑이 열리는 순간이 공격 기회예요.',strategy:'튼튼한 안기라스로 버티며 공격력을 준비하세요. 가이강의 장갑은 주기적으로 열려요. 그때 고질라의 브레스를 쓰세요. 상급 콩은 졸개보다 보스에게 강한 근접 강타를 날려요. 계곡의 강풍은 비행 부하를 느리게 하니 지상 부하가 유리해요.',basic:'기초 추천: 방어력·모스라로 버티고 장갑이 열릴 때 광선과 브레스 집중. 무리해서 어려운 문제를 고를 필요는 없어요.',rule:'14초 주기 장갑 개방 · 강풍으로 비행 이동 35% 감소',deck:['bulwark','crab','bulwark','laser','crab','missile','bulwark','crab'],spawnRate:.72,enemyHP:1.2,armor:.55},
 ocean:{title:'바다 깊은 곳의 마지막 신호',enemy:'shin',why:'신 고질라는 원래 바다를 지키고 있었어요. 오염 코어의 신호에 고통받아 항구로 밀려왔고 상처를 끝없이 재생하고 있어요.',goal:'신 고질라를 쓰러뜨려 진정시키고 오염 코어를 분리하세요. 코어를 정화하면 도시와 숲, 계곡과 바다가 다시 안전해져요.',strategy:'파도 예고 구역에서 벗어나세요. 공중 부하는 파도 피해를 받지 않아요. 초급 배트라와 치유 전용 모스라를 활용하세요. 상급 시모의 냉기 공격은 보스 재생을 막고, 킹기도라는 공중에서 공격해요. 치유와 공격력 강화도 좋은 선택이에요.',basic:'기초 추천: 배트라 + 모스라, 파도 회피와 고질라 광선. 상급에 도전할 수 있다면 시모로 재생을 막아 보세요.',rule:'주기적 파도 · 보스 초당 25 회복 · 시모의 냉기로 재생 봉인',deck:['drone','laser','minibot','crab','drone','missile','laser','minibot'],spawnRate:1,enemyHP:1,armor:.1}
};
const stagePlan=()=>CAMPAIGN[currentStage().key];
function installSpecialties(){
 const roles={
  lumina:{role:'치유 전용',hint:'다친 아군을 따라가며 회복. 공격하지 않아요.',dmg:0,range:0,heal:0,healArea:145,healAmt:32,healInterval:1.25,spd:75,attackStyle:'heal'},
  jetshark:{role:'보스 돌진',hint:'졸개를 지나 보스로 돌진. 첫 강타가 특히 강해요.',lead:1,bossBonus:2.4,mobBonus:.6,range:24,dash:1,attackStyle:'strike'},
  sparkmite:{role:'졸개·교란',hint:'네 마리가 졸개를 붙잡아요. 보스 공격은 약해요.',dmg:20,mobBonus:1.5,bossBonus:.35,attackStyle:'strike'},
  firebat:{role:'공중 졸개 처리',hint:'공중에서 퍼지는 탄환으로 작은 적 무리를 정리해요.',range:110,dmg:22,rate:1.2,aoe:28,proj:'#d194ff',mobBonus:1.6,bossBonus:.45,attackStyle:'scatter'},
  spring:{role:'고정 치유 기지',hint:'그 자리에 뿌리내려 넓은 범위를 강하게 회복해요.',healArea:190,healAmt:50,healInterval:1.3,attackStyle:'heal'},
  rockarma:{role:'근접 방패·도발',hint:'주변 적의 시선을 끌어 고질라와 치유 부하를 지켜요.',hp:1800,dmg:65,lead:0,taunt:175,attackStyle:'strike'},
  crystal:{role:'장거리 관통',hint:'긴 사거리의 즉발 레이저. 보스 장갑 70% 무시.',range:255,dmg:90,rate:1.65,pierce:.7,bossBonus:1.6,mobBonus:.75,attackStyle:'laser'},
  frostwing:{role:'냉기·재생 봉인',hint:'적을 느리게 하고 6초간 보스 재생을 막아요.',range:190,dmg:42,rate:1.25,seal:6,slow:1,attackStyle:'ice'},
  spider:{role:'장거리 졸개 포격',hint:'넓은 곡사 포격으로 졸개 무리를 공격. 보스에는 약해요.',range:220,rate:2.3,air:1,aoe:85,mobBonus:1.8,bossBonus:.35,arc:85,attackStyle:'mortar'},
  ironturtle:{role:'근접 보스 강타',hint:'졸개보다 보스를 우선. 보스에게 3배 강타.',range:28,dmg:110,rate:2,lead:1,bossBonus:3,mobBonus:.5,attackStyle:'slam'},
  magma:{role:'공중 3연 광선',hint:'세 머리로 최대 세 적을 동시 공격. 파도에 안전해요.',dmg:150,rate:1.6,range:170,bossBonus:1.5,aoe:0,attackStyle:'triple'},
  evolved:{role:'분홍 관통 열선',hint:'일직선의 적을 모두 관통. 보스와 졸개 모두에 강해요.',range:260,rate:1.6,bossBonus:1.8,pierce:.35,attackStyle:'heatline'}
 };
 for(const [t,role] of Object.entries(roles))Object.assign(DEFS[t],role,{tp:role.role});
}
function setupCampaignStage(){
 const p=stagePlan(),e=shuffle(p.deck.slice());G.eHand=e.slice(0,4);G.eQueue=e.slice(4);
 G.enemy.armor=p.armor;G.enemy.airborne=currentStage().key==='forest';G.enemy.regenSeal=0;
 G.stageState={nextHazard:12,clock:0,open:false};G.hazards=[];
}
function stageDamageMultiplier(target){return target.leader?(target.armor||0):0;}
function roleDamage(d,target,value){return value*(target.leader?(d.bossBonus||1):(d.mobBonus||1));}
function selectRoleTarget(u){
 const enemies=G.units.filter(o=>o.side!==u.side && o.hp>0 && canHit(u,o));
 if(u.side<0){const guards=enemies.filter(o=>o.d.taunt && Math.hypot(o.x-u.x,o.y-u.y)<o.d.taunt);if(guards.length)return guards.sort((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y))[0];}
 if(u.d.lead)return canHit(u,foeLeader(u.side))?foeLeader(u.side):null;
 if(u.d.mobBonus>1 && enemies.length)return enemies.sort((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y))[0];
 return undefined;
}
function tickHealer(u,dt){
 const allies=[u.side>0?G.ally:G.enemy,...G.units.filter(o=>o.side===u.side && o!==u && o.hp>0)];
 const injured=allies.filter(o=>o.hp<o.maxHp).sort((a,b)=>(a.hp/a.maxHp)-(b.hp/b.maxHp));
 const follow=injured[0]||allies[0];
 u.walk=false;
 if(!u.d.build){
  const gx=clamp(follow.x+45,70,W-70),gy=clamp(follow.y+(u.side>0?80:-80),70,H-45),[wx,wy]=waypoint(u,gx,gy),dx=wx-u.x,dy=wy-u.y,dist=Math.hypot(dx,dy);
  if(dist>30){u.walk=true;mapMove(u,dx/dist*Math.min(dist,u.d.spd*dt*campaignSpeed(u)*(u.slowT>0?.55:1)),dy/dist*Math.min(dist,u.d.spd*dt*campaignSpeed(u)*(u.slowT>0?.55:1)));u.face=dx>=0?1:-1;}
 }
 u.healT-=dt;
 if(u.healT<=0){u.healT=u.d.healInterval||1;healAround(u,u.d.healArea,u.d.healAmt);G.fx.push({k:'healwave',x:u.x,y:u.y-25,r:u.d.healArea,t:0});}
}
function hitWithRole(u,target,amount){
 damage(target,roleDamage(u.d,target,amount),u.d.proj||'#ffd166',false,u.d.pierce||0);
 if(u.d.seal)target.regenSeal=Math.max(target.regenSeal||0,u.d.seal);
 if(u.d.slow)target.slowT=2.8;
}
function specialRoleAttack(u,tg){
 const d=u.d;
 if(d.attackStyle==='laser'||d.attackStyle==='triple'){
  const enemies=[tg,...G.units.filter(o=>o!==tg && o.side!==u.side && o.hp>0 && canHit(u,o) && Math.hypot(o.x-u.x,o.y-u.y)<d.range+100)];
  const shots=d.attackStyle==='triple'?3:1;
  for(let i=0;i<shots;i++){
   const target=enemies[i%Math.min(enemies.length,3)],[x,y]=center(target),[sx,sy]=center(u);
   hitWithRole(u,target,d.dmg/(shots===3?3:1)*(u.side>0 && G.buff>0?1.45:1));
   G.fx.push({k:'rolebeam',sx:sx+(i-1)*9,sy:sy-20,x,y,t:0,col:shots===3?'#fde047':'#8deaff',width:shots===3?4:7});
  }
  SFX.zap();return true;
 }
 if(d.attackStyle==='heatline'){
  const [sx,sy]=[u.x+u.face*45*d.sc,u.y-95*d.sc],[tx,ty]=center(tg),len=Math.hypot(tx-sx,ty-sy)||1,dx=(tx-sx)/len,dy=(ty-sy)/len,length=d.range+110;
  for(const target of [...G.units.filter(o=>o.side!==u.side && o.hp>0),foeLeader(u.side)]){
   const [x,y]=center(target),p=(x-sx)*dx+(y-sy)*dy;
   if(p>=-20 && p<=length+radiusOf(target) && Math.abs((x-sx)*dy-(y-sy)*dx)<22+radiusOf(target))hitWithRole(u,target,d.dmg*(u.side>0&&G.buff>0?1.45:1));
  }
  G.fx.push({k:'rolebeam',sx,sy,x:sx+dx*length,y:sy+dy*length,t:0,col:'#ff66c9',width:13});SFX.shot();return true;
 }
 if(d.attackStyle==='slam'){
  hitWithRole(u,tg,d.dmg*(u.side>0 && G.buff>0?1.45:1));
  G.fx.push({k:'slamwave',x:tg.x,y:tg.y,t:0,r:80});G.shake=Math.max(G.shake,8);SFX.hit();return true;
 }
 return false;
}
function tickCampaign(dt){
 const p=stagePlan(),key=currentStage().key,s=G.stageState;s.clock+=dt;
 G.enemy.regenSeal=Math.max(0,(G.enemy.regenSeal||0)-dt);
 if(key==='valley'){s.open=s.clock%14<5;G.enemy.armor=s.open?0:.55;}
 if(key==='ocean' && G.enemy.hp>0 && G.enemy.regenSeal<=0)G.enemy.hp=Math.min(G.enemy.maxHp,G.enemy.hp+25*dt);
 if(key==='forest'){
  for(const o of [G.ally,...G.units.filter(u=>u.side>0 && u.hp>0)])if([130,430].some(x=>Math.hypot(o.x-x,o.y-750)<95))o.hp=Math.min(o.maxHp,o.hp+dt*(o.hero?18:30));
 }
 s.nextHazard-=dt;
 if(s.nextHazard<=0){
  s.nextHazard=key==='city'?13:key==='ocean'?14:20;
  if(key==='city')G.hazards.push({kind:'missile',x:G.ally.x,y:G.ally.y,r:72,left:1.6});
  if(key==='ocean')G.hazards.push({kind:'wave',y:MID+110,r:55,left:1.8});
 }
 for(const h of G.hazards){
  h.left-=dt;if(h.left>0)continue;
  if(h.kind==='missile'){areaDamage(-1,h.x,h.y,h.r,90,'#ff8855');boom(h.x,h.y,.65);}
  else{
   for(const o of [G.ally,...G.units.filter(u=>u.side>0 && u.hp>0 && !u.d.fly)])if(Math.abs(o.y-h.y)<h.r){damage(o,90,'#7dd3fc');o.slowT=2;}
   G.fx.push({k:'tidalwave',x:0,y:h.y,t:0,r:h.r});SFX.thunder();
  }
 }
 G.hazards=G.hazards.filter(h=>h.left>0);
 const hint=key==='valley'?(s.open?'⚔️ 장갑 개방! 보스 집중 공격':'🛡️ 장갑 닫힘 · 버티고 다음 기회 준비'):key==='ocean'?(G.enemy.regenSeal>0?`❄️ 재생 봉인 ${Math.ceil(G.enemy.regenSeal)}초`:'💚 보스 재생 중 · 냉기로 봉인 가능'):p.rule;
 $('stageRule').textContent=activeMap().label+' · '+(G.hazards.length?'⚠️ '+(key==='city'?'빨간 표적에서 벗어나세요!':'파도 예고 구역에서 벗어나세요!'):hint);
}
function campaignSpeed(u){return currentStage().key==='valley'?(u.d.fly?.65:Math.abs(u.y-MID)<140?1.2:1):1;}
function renderCampaign(){
 const key=currentStage().key;
 if(key==='forest')for(const x of [130,430]){ctx.strokeStyle='rgba(134,239,172,.5)';ctx.fillStyle='rgba(70,200,120,.09)';ctx.lineWidth=3;ell(ctx,x,750,95,95);ctx.beginPath();ctx.arc(x,750,95,0,Math.PI*2);ctx.stroke();}
 for(const h of G.hazards){
  ctx.save();ctx.globalAlpha=.45+.2*Math.sin(G.t*16);ctx.fillStyle=h.kind==='wave'?'#38bdf844':'#ff553344';ctx.strokeStyle=h.kind==='wave'?'#9ff':'#ff7255';ctx.lineWidth=3;
  if(h.kind==='wave')ctx.fillRect(0,h.y-h.r,W,h.r*2);
  else{ell(ctx,h.x,h.y,h.r,h.r);ctx.beginPath();ctx.arc(h.x,h.y,h.r,0,Math.PI*2);ctx.stroke();}
  ctx.restore();
 }
}
// Bundled Korean speech is the primary path, including webviews without system TTS.
const narrator={serial:0,utterance:null,player:null,mode:null,
 stop(){
  this.serial++;
  if(this.player){this.player.onended=null;this.player.onerror=null;this.player.onloadedmetadata=null;this.player.pause();try{this.player.currentTime=0;}catch(e){}}
  if(window.speechSynthesis)window.speechSynthesis.cancel();this.utterance=null;
 },
 speak(text,done,failed,clips,startAt=0){
  this.stop();const serial=this.serial;
  if(!clips){this.deviceSpeak(text,done,failed,serial);return;}
  const queue=Array.isArray(clips)?clips:[clips];let index=0,fallbackStarted=false;
  const fallback=()=>{
   if(this.serial!==serial || fallbackStarted)return;fallbackStarted=true;
   if(this.player){this.player.onended=null;this.player.onerror=null;this.player.onloadedmetadata=null;this.player.pause();}
   this.deviceSpeak(text,done,failed,serial);
  };
  try{
   const p=this.player||(this.player=new Audio());p.preload='auto';p.loop=false;p.volume=muted?0:1;this.mode='recorded';
   const play=()=>{
    if(this.serial!==serial)return;
    p.onloadedmetadata=()=>{if(this.serial===serial&&index===0&&startAt>0)p.currentTime=Math.min(startAt,p.duration-.01);};
    p.src=`assets/voice/ko/${queue[index]}.mp3?v=continuous2`;p.load();
    const lessonClip=queue[index].startsWith('lesson-table-');p.playbackRate=lessonClip?.88:1;p.preservesPitch=true;if('webkitPreservesPitch' in p)p.webkitPreservesPitch=true;
    const result=p.play();
    if(result&&result.catch)result.catch(error=>{
     if(this.serial!==serial)return;
     if(error.name==='NotAllowedError'){failed?.();return;}
     fallback();
    });
   };
   p.onerror=fallback;
   p.onended=()=>{
    if(this.serial!==serial || p.ended===false)return;
    index++;if(index<queue.length)play();else done?.();
   };
   play();
  }catch(e){fallback();}
 },
 deviceSpeak(text,done,failed,serial){
  this.mode='device';
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){failed?.();return;}
  const u=new SpeechSynthesisUtterance(text);this.utterance=u;u.lang='ko-KR';u.rate=.86;u.pitch=1;u.volume=muted?0:1;
  const voices=speechSynthesis.getVoices(),voice=voices.find(v=>/^ko(?:[-_]|$)/i.test(v.lang));
  if(voices.length&&!voice){failed?.();return;}if(voice)u.voice=voice;
  const timer=setTimeout(()=>{if(this.serial===serial){this.stop();failed?.();}},5000);
  u.onstart=()=>clearTimeout(timer);
  u.onend=()=>{clearTimeout(timer);if(this.serial===serial){this.utterance=null;done?.();}};
  u.onerror=()=>{clearTimeout(timer);if(this.serial===serial){this.utterance=null;failed?.();}};
  try{speechSynthesis.speak(u);}catch(e){clearTimeout(timer);failed?.();}
 }
};
function storyText(){const p=stagePlan();return `${progress.round>4?'오염 신호가 다시 나타났어요. 이번에는 더 강한 적이 기다려요. ':''}${p.title}. ${p.why} ${p.goal} 작전 안내. ${p.strategy} ${p.basic}`;}
function showBriefing(resume=false){
 if(G.lesson)return;
 G.briefing={resume};input.keys.clear();input.x=input.y=0;clearAimInput();
 const p=stagePlan();$('storyScr').classList.remove('hidden');document.querySelector('.storyBody').scrollTop=0;$('storyTitle').textContent=`STAGE ${progress.round} · ${p.title}`;
 $('storyWhy').textContent=p.why;$('storyGoal').textContent=p.goal;$('storyStrategy').textContent=p.strategy;$('storyBasic').textContent=p.basic+' '+activeMap().tip;
 $('storyStart').textContent=resume?'작전으로 돌아가기':'작전 시작!';readStory();
}
function readStory(){
 if(muted){narrator.stop();$('storyVoiceStatus').textContent='음소거 중 · 작전 글을 읽거나 다시 듣기로 음성을 켜 주세요.';return;}
 if(musicBus&&AC)musicBus.gain.setTargetAtTime(.035,AC.currentTime,.1);
 $('storyVoiceStatus').textContent='한국어 내레이션 재생 중';
 narrator.speak(storyText(),()=>{$('storyVoiceStatus').textContent='내레이션 완료 · 작전을 시작해요';},()=>{$('storyVoiceStatus').textContent='음성 파일을 재생하지 못했어요. 다시 듣기를 눌러 재생하거나 작전 글을 읽어 주세요.';},progress.round>4?['chapter-return','story-'+currentStage().key]:'story-'+currentStage().key);
}
function launchBattle(){
 if(!G.briefing)return;const resumed=G.briefing.resume;G.briefing=null;narrator.stop();$('storyScr').classList.add('hidden');
 input.keys.clear();input.x=input.y=0;G.running=true;initAudio();if(musicBus&&AC)musicBus.gain.setTargetAtTime(.11,AC.currentTime,.1);if(!resumed){SFX.roar();G.shake=8;banner(`STAGE ${progress.round} · ${currentStage().name}`);}else banner('작전 계속!');
}
const koreanDigit=['영','일','이','삼','사','오','육','칠','팔','구'];
function koreanNumber(n){if(n<10)return koreanDigit[n];const ten=Math.floor(n/10),one=n%10;return(ten===1?'':koreanDigit[ten])+'십'+(one?koreanDigit[one]:'');}
function multiplicationChant(table,n){return `${koreanNumber(table)}${koreanNumber(n)}${n===1?'은':''} ${koreanNumber(table*n)}`;}
function renderLessonRow(){
 const l=G.lesson;if(!l)return;
 document.querySelectorAll('.timesFact').forEach((e,i)=>e.classList.toggle('reading',i===l.row));
 $('lessonCountdown').textContent=l.mode==='read'?'이 줄을 천천히 읽어 주세요':`${multiplicationChant(l.table,l.row+1)} · 함께 외워요`;
}
function readLessonRow(){
 if(musicBus&&AC)musicBus.gain.setTargetAtTime(.012,AC.currentTime,.15);
 const l=G.lesson;if(!l||l.phase!=='reading')return;
 l.elapsed=0;l.voiceDone=false;l.failed=false;renderLessonRow();
 $('lessonReadMode').classList.add('hidden');$('lessonReplay').disabled=false;
 if(l.mode==='read'){l.voiceDone=true;return;}
 const text=Array.from({length:9-l.row},(_,i)=>multiplicationChant(l.table,l.row+i+1)).join('. ')+'.';
 // One recording per table: row highlighting follows the audio clock.
 narrator.speak(text,()=>{if(G.lesson===l)l.voiceDone=true;},()=>{
  if(G.lesson!==l)return;l.failed=true;$('lessonCountdown').textContent='음성을 재생하지 못했어요. 다시 듣기를 누르거나 천천히 따라읽기로 전환해 주세요.';$('lessonReadMode').classList.remove('hidden');
 },`lesson-table-${l.table}`,LESSON_CUES[l.table].starts[l.row]);
}
function tickLesson(dt){
 const l=G.lesson;if(!l||l.phase!=='reading')return;
 l.elapsed+=dt;
 if(l.mode==='voice'){
  if(l.failed)return;
  if(narrator.mode==='recorded'&&narrator.player){
   const time=narrator.player.currentTime,starts=LESSON_CUES[l.table].starts;
   let row=0;while(row<8&&time>=starts[row+1])row++;
   if(row!==l.row){l.row=row;renderLessonRow();}
  }
  if(l.elapsed>LESSON_CUES[l.table].duration/.88+15&&!l.voiceDone){narrator.stop();l.failed=true;$('lessonCountdown').textContent='음성이 멈췄어요. 다시 듣거나 따라읽기로 전환해 주세요.';$('lessonReadMode').classList.remove('hidden');return;}
  if(!l.voiceDone)return;
 }else{
  if(l.elapsed<3)return;
  if(l.row<8){l.row++;readLessonRow();return;}
 }
 narrator.stop();l.phase='review';l.reviewIndex=0;l.questions=shuffle([2,3,4,5,6,7,8,9]).slice(0,2);showLessonReview();
}
function showLessonReview(){
 const l=G.lesson;if(!l)return;
 document.querySelectorAll('.timesFact').forEach(e=>e.classList.remove('reading'));
 $('lessonReview').classList.remove('hidden');$('lessonReplay').disabled=true;
 const n=l.questions[l.reviewIndex],a=l.table*n;
 l.correct=a;$('lessonReviewQuestion').textContent=`${l.table} × ${n} = ?`;
 $('lessonReviewChoices').replaceChildren();
 for(const value of shuffle([a,a+1,a+2,Math.max(0,a-1)])){
  const b=document.createElement('button');b.className='sm';b.textContent=String(value);b.dataset.answer=String(value);
  b.addEventListener('click',()=>{
   if(G.lesson!==l || l.phase!=='review')return;
   if(value!==l.correct){$('lessonCountdown').textContent=`다시 생각해요. ${l.table}단을 위에서 찾아보세요.`;b.disabled=true;return;}
   l.reviewIndex++;
   if(l.reviewIndex===2){l.phase='complete';$('lessonContinue').disabled=false;$('lessonContinue').textContent='다음 작전으로!';$('lessonContinue').focus();$('lessonCountdown').textContent='한 단을 끝까지 읽고 확인했어요! 다음 작전으로 출발해요.';$('lessonReview').classList.add('hidden');}
   else showLessonReview();
  });$('lessonReviewChoices').appendChild(b);
 }
 $('lessonCountdown').textContent='읽은 내용을 두 문제로 확인해요. 맞히면 다음 스테이지로 갈 수 있어요.';$('lessonReview').scrollIntoView({block:'nearest'});
}
