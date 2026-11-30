"""Build Korean speech and four-beat multiplication chants with Mimic3.
Requires onnxruntime, onnx, espeak-phonemizer, phonemes2ids, soundfile, numpy, ffmpeg.
Use the checksum-verified official vits-mimic3-ko_KO-kss_low archive.
"""
import argparse,hashlib,inspect,json,re,subprocess,time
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
# Original Mimic3 '#' word blanks preserve Korean pronunciation.
phoneme_args={k:v for k,v in config['phonemes'].items() if k in inspect.signature(phonemes2ids).parameters and k!='phoneme_to_id'}
options=ort.SessionOptions();options.intra_op_num_threads=2;options.inter_op_num_threads=1
graph=onnx.load(m/'ko_KO-kss_low.onnx')
# Expose the VITS duration predictor only in this offline build. It lets us cut
# contextual speech at exact word boundaries without losing a short answer.
ceil=[n for n in graph.graph.node if n.op_type=='Ceil'];assert len(ceil)==1
alignment_name=ceil[0].output[0]
graph.graph.output.append(onnx.helper.make_tensor_value_info(alignment_name,onnx.TensorProto.FLOAT,[None,None,None]))
model=ort.InferenceSession(graph.SerializeToString(),sess_options=options,providers=['CPUExecutionProvider'])
phonemizer=Phonemizer();out=root/'assets/voice/ko';out.mkdir(parents=True,exist_ok=True)
manifest=json.loads((out/'manifest.json').read_text()) if args.tables_only else {}
def speak(text,speed):
    phon=phonemizer.phonemize(text,voice='ko',keep_clause_breakers=True,phoneme_separator='',word_separator='#',punctuation_separator='')
    ids=phonemes2ids([list(w) for w in phon.split('#')],tokens,**phoneme_args)
    x=np.array([ids],dtype=np.int64)
    wave=model.run(None,{'input':x,'input_lengths':np.array([x.shape[1]],dtype=np.int64),'scales':np.array([.667,1/speed,.8],dtype=np.float32)})[0].squeeze()
    assert len(wave)>0 and np.isfinite(wave).all()
    return wave

def chant(text):
    # 80 BPM: first factor on beat 1, second factor on beat 2, answer on beat 3.
    # Pitch-preserving tempo adjustment fits the factors and answer into their slots.
    samples=np.zeros(sr*3,dtype=np.float32)
    operand,answer=text.split(' ')
    # The model articulates isolated single vowels poorly. Give it a lead-in,
    # then remove the lead-in using its own phoneme-duration alignment.
    words=[]
    for phrase in ['시작합니다.',operand[0],operand[1:],answer+'.']:
        phon=phonemizer.phonemize(phrase,voice='ko',keep_clause_breakers=True,phoneme_separator='',word_separator='#',punctuation_separator='')
        assert '#' not in phon
        words.append(list(phon))
    ids=phonemes2ids(words,tokens,**phoneme_args);x=np.array([ids],dtype=np.int64)
    wave,durations=model.run(None,{'input':x,'input_lengths':np.array([len(ids)],dtype=np.int64),'scales':np.array([.667,1.05,.8],dtype=np.float32)})
    wave=wave.squeeze();durations=durations.reshape(-1)
    boundaries=[i for i,v in enumerate(ids) if v==tokens['#']];assert len(boundaries)==4
    cuts=[round(float(np.sum(durations[:i+1]))*256) for i in boundaries]
    segments=[wave[cuts[i]:cuts[i+1]] for i in range(3)]
    for wave,offset,slot in zip(segments,[0,.75,1.5],[.58,.58,1.18]):
        active=np.flatnonzero(np.abs(wave)>max(.003,float(np.max(np.abs(wave)))*.015))
        assert len(active)>0
        wave=wave[max(0,active[0]-int(sr*.035)):min(len(wave),active[-1]+int(sr*.07))]
        source=out/'phrase-source.wav';paced=out/'phrase-paced.wav';sf.write(source,wave,sr)
        ratio=max(.85,(len(wave)/sr)/slot)
        subprocess.run(['ffmpeg','-y','-v','error','-i',str(source),'-af',f'atempo={ratio:.6f}','-ar',str(sr),str(paced)],check=True)
        fitted,_=sf.read(paced,dtype='float32');source.unlink();paced.unlink()
        assert len(fitted)<int(sr*(slot+.15)),'chant phrase must fit without clipping'
        fitted*=.78/max(.001,float(np.max(np.abs(fitted))))
        start=round(offset*sr);samples[start:start+len(fitted)]+=fitted
    # Gentle C–E–G–E bell/woodblock backing; the voice remains in front.
    t=np.arange(round(sr*.18))/sr
    for beat,freq in enumerate([523.25,659.25,783.99,659.25]):
        note=(np.sin(2*np.pi*freq*t)+.25*np.sin(4*np.pi*freq*t))*np.exp(-t*28)*.035
        start=round(beat*.75*sr);samples[start:start+len(note)]+=note.astype(np.float32)
    return samples

for key,text in texts.items():
    if args.tables_only and not key.startswith('table-'):continue
    start=time.monotonic()
    if key.startswith('table-'):samples=chant(text)
    else:
        parts=[]
        for sentence in re.findall(r'[^.!?]+[.!?]?',text):
            if sentence.strip():parts.extend([speak(sentence.strip(),.95),np.zeros(round(sr*.14),dtype=np.float32)])
        samples=np.concatenate(parts)
    duration=len(samples)/sr
    assert float(np.sqrt(np.mean(samples*samples)))>.0001
    wav=out/(key+'.wav');mp3=out/(key+'.mp3');sf.write(wav,samples,sr,subtype='PCM_16')
    subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-i',str(wav),'-af','loudnorm=I=-18:TP=-2:LRA=9','-ar','44100','-codec:a','libmp3lame','-b:a','48k',str(mp3)],check=True)
    wav.unlink();manifest[key]={'text':text,'file':mp3.name,'duration':round(duration,3),'sha256':hashlib.sha256(mp3.read_bytes()).hexdigest()}
    if key.startswith('table-'):manifest[key].update(bpm=80,beats=4,answerAt=1.5)
    print(key,duration,'seconds;',round(time.monotonic()-start,2),'seconds to generate',flush=True)
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print('Generated',len(manifest),'Korean MP3 clips',flush=True)
