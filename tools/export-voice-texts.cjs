// Export the exact Korean text read by the client. No browser or secrets required.
const fs=require('node:fs'),vm=require('node:vm');
const context=vm.createContext({});
vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../campaign.js'),'utf8'),context);
const texts=vm.runInContext(`(()=>{
 const out={};
 for(const [key,p] of Object.entries(CAMPAIGN))out['story-'+key]=p.title+'. '+p.why+' '+p.goal+' 작전 안내. '+p.strategy+' '+p.basic;
 out['chapter-return']='오염 신호가 다시 나타났어요. 이번에는 더 강한 적이 기다려요.';
 for(let table=2;table<=9;table++)out['lesson-table-'+table]=Array.from({length:9},(_,i)=>multiplicationChant(table,i+1)).join(', ')+'.';
 return out;
})()`,context);
process.stdout.write(JSON.stringify(texts,null,2)+'\n');
