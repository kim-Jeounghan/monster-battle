"""Build bundled speech with the original Mimic3 word/blank protocol.
Requires onnxruntime 1.23.2, espeak-phonemizer 1.3.1, phonemes2ids 1.2.2,
espeakng-loader 0.2.4, soundfile 0.13.1, numpy and ffmpeg.
Use the checksum-verified official vits-mimic3-ko_KO-kss_low archive.
Provide eSpeak's shared-library/data paths if it is not installed system-wide.
"""
import argparse,hashlib,inspect,json,re,subprocess,time
from pathlib import Path
import numpy as np,onnxruntime as ort,soundfile as sf
from espeak_phonemizer import Phonemizer
from phonemes2ids import phonemes2ids
root=Path(__file__).resolve().parents[1]
a=argparse.ArgumentParser();a.add_argument('--model-dir',type=Path,required=True);args=a.parse_args();m=args.model_dir
texts=json.loads(subprocess.check_output(['node',str(root/'tools/export-voice-texts.cjs')],text=True))
config=json.loads((m/'ko_KO-kss_low.onnx.json').read_text())
tokens={}
for line in (m/'tokens.txt').read_text().splitlines():
    token,idx=line.rsplit(' ',1)
    if token.strip():tokens[token]=int(idx)
# Mimic3 uses '#' for word blanks; treating it as a Piper space loses clarity.
phoneme_args={k:v for k,v in config['phonemes'].items() if k in inspect.signature(phonemes2ids).parameters and k!='phoneme_to_id'}
options=ort.SessionOptions();options.intra_op_num_threads=2;options.inter_op_num_threads=1
model=ort.InferenceSession(str(m/'ko_KO-kss_low.onnx'),sess_options=options,providers=['CPUExecutionProvider'])
phonemizer=Phonemizer();out=root/'assets/voice/ko';out.mkdir(parents=True,exist_ok=True);manifest={}
for key,text in texts.items():
    start=time.monotonic();parts=[];speed=.82 if key.startswith('table-') else .95
    for sentence in re.findall(r'[^.!?]+[.!?]?',text):
        sentence=sentence.strip()
        if not sentence:continue
        phon=phonemizer.phonemize(sentence,voice='ko',keep_clause_breakers=True,phoneme_separator='',word_separator='#',punctuation_separator='')
        ids=phonemes2ids([list(w) for w in phon.split('#')],tokens,**phoneme_args)
        x=np.array([ids],dtype=np.int64)
        wave=model.run(None,{'input':x,'input_lengths':np.array([x.shape[1]],dtype=np.int64),'scales':np.array([.667,1/speed,.8],dtype=np.float32)})[0].squeeze()
        assert len(wave)>0 and np.isfinite(wave).all()
        parts.extend([wave,np.zeros(round(22050*.14),dtype=np.float32)])
    samples=np.concatenate(parts);duration=len(samples)/22050
    assert float(np.sqrt(np.mean(samples*samples)))>.0001
    if key.startswith('table-'):assert duration<12
    wav=out/(key+'.wav');mp3=out/(key+'.mp3');sf.write(wav,samples,22050,subtype='PCM_16')
    subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-i',str(wav),'-af','loudnorm=I=-18:TP=-2:LRA=9','-ar','44100','-codec:a','libmp3lame','-b:a','48k',str(mp3)],check=True)
    wav.unlink();manifest[key]={'text':text,'file':mp3.name,'duration':round(duration,3),'sha256':hashlib.sha256(mp3.read_bytes()).hexdigest()}
    print(key,manifest[key]['duration'],'seconds;',round(time.monotonic()-start,2),'seconds to generate',flush=True)
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print('Generated',len(manifest),'Korean MP3 clips',flush=True)
