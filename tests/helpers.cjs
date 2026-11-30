async function installVoices(page,mode='auto'){
 await page.addInitScript(({mode})=>{
  window.__spoken=[];window.__pendingSpeech=[];
  window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
   getVoices:()=>mode==='error'?[]:[{lang:'ko-KR',name:'Korean test voice'}],
   cancel(){window.__pendingSpeech=[];},
   speak(u){window.__spoken.push({text:u.text,lang:u.lang});if(mode==='manual')window.__pendingSpeech.push(u);else queueMicrotask(()=>mode==='error'?u.onerror?.({error:'language-unavailable'}):u.onend?.());}
  }});
 },{mode});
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
