"""Generate continuous Korean table narration. Never cut or retime syllables.
Requires onnxruntime, onnx, espeak-phonemizer, phonemes2ids, soundfile, numpy, ffmpeg.
Use the checksum-verified official vits-mimic3-ko_KO-kss_low archive.
"""
import argparse,hashlib,inspect,json,subprocess,time
from pathlib import Path
import numpy as np,onnxruntime as ort,soundfile as sf,onnx
from espeak_phonemizer import Phonemizer
from phonemes2ids import phonemes2ids
root=Path(__file__).resolve().parents[1]
a=argparse.ArgumentParser();a.add_argument('--model-dir',type=Path,required=True);a.add_argument('--tables-only',action='store_true');args=a.parse_args();m=args.model_dir
texts=json.loads(subprocess.check_output(['node',str(root/'tools/export-voice-texts.cjs')],text=True))
config=json.loads((m/'ko_KO-kss_low.onnx.json').read_text());sr=22050
tokens={}
for line in (m/'tokens.txt').read_text().splitlines():
    token,idx=line.rsplit(' ',1)
    if token.strip():tokens[token]=int(idx)
phoneme_args={k:v for k,v in config['phonemes'].items() if k in inspect.signature(phonemes2ids).parameters and k!='phoneme_to_id'}
options=ort.SessionOptions();options.intra_op_num_threads=2;options.inter_op_num_threads=1
graph=onnx.load(m/'ko_KO-kss_low.onnx');ceil=[n for n in graph.graph.node if n.op_type=='Ceil'];assert len(ceil)==1
graph.graph.output.append(onnx.helper.make_tensor_value_info(ceil[0].output[0],onnx.TensorProto.FLOAT,[None,None,None]))
model=ort.InferenceSession(graph.SerializeToString(),sess_options=options,providers=['CPUExecutionProvider'])
phonemizer=Phonemizer();out=root/'assets/voice/ko';out.mkdir(parents=True,exist_ok=True)
manifest=json.loads((out/'manifest.json').read_text()) if args.tables_only else {}
manifest={key:item for key,item in manifest.items() if key in texts};cues={}
def phon(text):
    return phonemizer.phonemize(text,voice='ko',keep_clause_breakers=True,phoneme_separator='',word_separator='#',punctuation_separator='')
def infer(words,length_scale=1.05):
    ids=phonemes2ids(words,tokens,**phoneme_args);x=np.array([ids],dtype=np.int64)
    wave,durations=model.run(None,{'input':x,'input_lengths':np.array([len(ids)],dtype=np.int64),'scales':np.array([.45,length_scale,.35],dtype=np.float32)})
    return wave.squeeze(),durations.reshape(-1),ids
for key,text in texts.items():
    is_table=key.startswith('lesson-table-')
    if args.tables_only and not is_table:continue
    start=time.monotonic();starts=None
    if is_table:
        # One inference for the entire table preserves coarticulation and breath.
        # A lead-in is removed once; phonemes inside all nine facts stay intact.
        rows=text.rstrip('.').split(', ');words=[list(phon('시작합니다.'))]
        for n,row in enumerate(rows):
            operand,answer=row.split(' ')
            for part in [operand,answer+(',' if n<8 else '.')]:
                p=phon(part);assert '#' not in p;words.append(list(p))
        samples,durations,ids=infer(words,1.5)
        boundaries=[i for i,v in enumerate(ids) if v==tokens['#']];assert len(boundaries)==19
        cuts=[round(float(np.sum(durations[:boundaries[i]+1]))*256) for i in range(0,19,2)]
        assert cuts[-1]<=len(samples)
        samples=samples[cuts[0]:cuts[-1]]
        starts=[(v-cuts[0])/sr for v in cuts[:-1]]
        # Keep the model's natural connected speech intact: no time stretching,
        # per-syllable trimming, or silence inserted between the nine facts.
        fade=min(round(sr*.008),len(samples)//2)
        samples[:fade]*=np.linspace(0,1,fade);samples[-fade:]*=np.linspace(1,0,fade)
        starts=[round(v,4) for v in starts]
        # Soft backing follows phrase cues rather than forcing syllables to a grid.
        for row,at in enumerate(starts):
            end=starts[row+1] if row<8 else len(samples)/sr
            for beat,freq in enumerate([523.25,659.25,783.99,659.25]):
                t=np.arange(round(sr*.14))/sr;note=np.sin(2*np.pi*freq*t)*np.exp(-t*30)*.012
                i=round((at+(end-at)*beat/4)*sr);count=min(len(note),len(samples)-i)
                samples[i:i+count]+=note[:count].astype(np.float32)
    else:
        samples,_,_=infer([list(w) for w in phon(text).split('#')])
    assert np.isfinite(samples).all() and np.sqrt(np.mean(samples*samples))>.0001
    duration=len(samples)/sr;wav=out/(key+'.wav');mp3=out/(key+'.mp3');sf.write(wav,samples,sr,subtype='PCM_16')
    subprocess.run(['ffmpeg','-y','-v','error','-i',str(wav),'-af','adeclick=w=20:o=75, loudnorm=I=-18:TP=-2:LRA=9','-ar','44100','-codec:a','libmp3lame','-b:a','96k',str(mp3)],check=True);wav.unlink()
    item={'text':text,'file':mp3.name,'duration':round(duration,4),'sha256':hashlib.sha256(mp3.read_bytes()).hexdigest()}
    if is_table:
        item['rowStarts']=starts;cues[key.rsplit('-',1)[1]]={'duration':item['duration'],'starts':starts}
    manifest[key]=item;print(key,round(duration,2),'seconds;',round(time.monotonic()-start,2),'seconds to generate',flush=True)
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
(root/'lesson-cues.js').write_text('// Generated timing cues for continuous Korean table audio.\nconst LESSON_CUES='+json.dumps(cues,ensure_ascii=False,separators=(',',':'))+';\n')
for old in out.glob('table-*.mp3'):old.unlink()
print('Generated',len(manifest),'Korean MP3 clips',flush=True)
