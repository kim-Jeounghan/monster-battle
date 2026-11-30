async function installVoices(page,mode='auto'){
 const manifest=require('../assets/voice/ko/manifest.json');
 const voiceTexts=Object.fromEntries(Object.entries(manifest).map(([key,v])=>[key,v.text]));
 await page.addInitScript(({mode,voiceTexts})=>{
  window.__spoken=[];window.__pendingSpeech=[];window.__recorded=[];
  window.Audio=class {
   constructor(){this.src='';this.paused=true;this.ended=false;this.duration=1;this.currentTime=0;this.id=0;}
   load(){this.ended=false;}
   pause(){this.paused=true;this.id++;}
   play(){
    if(mode==='error')return Promise.reject(Object.assign(new Error('media unavailable'),{name:'NotSupportedError'}));
    this.paused=false;this.ended=false;const id=++this.id,key=this.src.split('?')[0].split('/').at(-1).replace('.mp3','');
    window.__recorded.push({key,src:this.src});window.__spoken.push({text:voiceTexts[key]||key,lang:'ko-KR'});
    if(mode!=='manual')queueMicrotask(()=>{if(this.id!==id||this.paused)return;this.ended=true;this.currentTime=this.duration;this.onended?.();});
    return Promise.resolve();
   }
  };
  window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
   getVoices:()=>mode==='error'?[]:[{lang:'ko-KR',name:'Korean test voice'}],
   cancel(){window.__pendingSpeech=[];},
   speak(u){window.__spoken.push({text:u.text,lang:u.lang});if(mode==='manual')window.__pendingSpeech.push(u);else queueMicrotask(()=>mode==='error'?u.onerror?.({error:'language-unavailable'}):u.onend?.());}
  }});
 },{mode,voiceTexts});
}
async function completeLesson(page){
 for(let i=0;i<10;i++){
  if(!await page.evaluate(()=>G.lesson?.phase==='reading'))break;
  await page.evaluate(()=>update(3.1));
 }
 for(let i=0;i<2;i++){
  const answer=await page.evaluate(()=>G.lesson.correct);
  await page.locator(`#lessonReviewChoices button[data-answer="${answer}"]`).click();
 }
 await page.locator('#lessonContinue').click();
}
async function continueFlow(page){
 if(await page.locator('#lessonScr').isVisible())await completeLesson(page);
 if(await page.locator('#storyScr').isVisible())await page.locator('#storyStart').click();
}
module.exports={installVoices,completeLesson,continueFlow};
