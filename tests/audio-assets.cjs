const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=path.join(__dirname,'..'),dir=path.join(root,'assets/voice/ko');
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
const expected=JSON.parse(cp.execFileSync(process.execPath,[path.join(root,'tools/export-voice-texts.cjs')],{encoding:'utf8'}));
assert.equal(Object.keys(manifest).length,77);assert.deepEqual(Object.keys(manifest).sort(),Object.keys(expected).sort());
let total=0;const chants=[];
for(const [key,item] of Object.entries(manifest)){
 assert.equal(item.text,expected[key]);const p=path.join(dir,item.file),data=fs.readFileSync(p);
 assert.equal(crypto.createHash('sha256').update(data).digest('hex'),item.sha256);assert.ok(data.length>3000);
 const decoded=JSON.parse(cp.execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,sample_rate:format=duration','-of','json',p],{encoding:'utf8'}));
 assert.equal(decoded.streams[0].codec_name,'mp3');assert.ok(['22050','44100','48000'].includes(decoded.streams[0].sample_rate));
 const duration=Number(decoded.format.duration);assert.ok(duration>.6);assert.ok(Math.abs(duration-item.duration)<.2);total+=duration;
 if(key.startsWith('table-')){
  assert.equal(item.bpm,80);assert.equal(item.beats,4);assert.equal(item.answerAt,1.5);assert.equal(item.duration,3);
  const decodedPcm=cp.execFileSync('ffmpeg',['-v','error','-i',p,'-f','f32le','-ac','1','-ar','22050','pipe:1']);
  function rms(start,end){let sum=0,count=0;for(let i=Math.round(start*22050);i<Math.round(end*22050);i++){const n=decodedPcm.readFloatLE(i*4);sum+=n*n;count++;}return Math.sqrt(sum/count);}
  assert.ok(rms(.02,1.4)>.02,`${key}: audible operands`);assert.ok(rms(1.52,2.9)>.02,`${key}: audible answer`);
  chants.push(item.text);
 }
}
assert.equal(chants[0],'이일은 이');assert.equal(chants[1],'이이 사');assert.equal(chants[71],'구구 팔십일');
console.log(`PASS 72 four-beat 80 BPM chants, audible operands/answers; 77 bundled Korean clips: story/lesson text matches, SHA-256 integrity, MP3 decode and ${total.toFixed(1)} seconds of speech`);
