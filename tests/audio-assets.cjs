const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),cp=require('node:child_process'),vm=require('node:vm');
const root=path.join(__dirname,'..'),dir=path.join(root,'assets/voice/ko');
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
const expected=JSON.parse(cp.execFileSync(process.execPath,[path.join(root,'tools/export-voice-texts.cjs')],{encoding:'utf8'}));
const cues=vm.runInNewContext(fs.readFileSync(path.join(root,'lesson-cues.js'),'utf8')+';LESSON_CUES');
assert.equal(Object.keys(manifest).length,13);assert.deepEqual(Object.keys(manifest).sort(),Object.keys(expected).sort());
let total=0,tables=0;
for(const [key,item] of Object.entries(manifest)){
 assert.equal(item.text,expected[key]);const p=path.join(dir,item.file),data=fs.readFileSync(p);
 assert.equal(crypto.createHash('sha256').update(data).digest('hex'),item.sha256);assert.ok(data.length>3000);
 const decoded=JSON.parse(cp.execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,sample_rate:format=duration','-of','json',p],{encoding:'utf8'}));
 assert.equal(decoded.streams[0].codec_name,'mp3');assert.equal(decoded.streams[0].sample_rate,'44100');
 const duration=Number(decoded.format.duration);assert.ok(duration>.6);assert.ok(Math.abs(duration-item.duration)<.2);total+=duration;
 if(key.startsWith('lesson-table-')){
  tables++;const table=key.split('-').at(-1);assert.equal(item.rowStarts.length,9);assert.equal(item.rowStarts[0],0);
  assert.deepEqual(JSON.parse(JSON.stringify(cues[table])),{duration:item.duration,starts:item.rowStarts});
  const pcm=cp.execFileSync('ffmpeg',['-v','error','-i',p,'-f','f32le','-ac','1','-ar','22050','pipe:1'],{maxBuffer:8*1024*1024});
  for(let row=0;row<9;row++){
   const start=item.rowStarts[row],end=item.rowStarts[row+1]||item.duration;assert.ok(end-start>.35);
   let sum=0,count=0;for(let i=Math.ceil(start*22050);i<Math.floor(end*22050);i++){const n=pcm.readFloatLE(i*4);sum+=n*n;count++;}
   assert.ok(Math.sqrt(sum/count)>.02,`${key}: row ${row+1} contains audible speech`);
  }
 }
}
assert.equal(tables,8);assert.match(manifest['lesson-table-2'].text,/^이일은 이, 이이 사, 이삼 육/);
assert.equal(fs.readdirSync(dir).filter(f=>/^table-.*mp3$/.test(f)).length,0,'obsolete fragmented clips removed');
console.log(`PASS 8 continuous tables: 72 spoken facts, synchronized row cues, matching text/checksums, MP3 decode; 13 clips / ${total.toFixed(1)} seconds total`);
