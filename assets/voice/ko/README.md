# Bundled Korean narration

The game serves 13 MP3 files: four stage stories, one returning-chapter introduction and eight continuous multiplication tables (2–9). No system Korean TTS or API key is required.

`lesson-table-A.mp3` contains all nine facts in one continuous synthesis. Words and syllables are never cut, independently paced, or time-stretched. The recording preserves connected number phrases with gentle backing. The shorter phoneme-duration setting and reduced synthesis variance avoid drawn-out syllables and small word-boundary gaps. Encoding uses 96 kbps MP3 with a click-removal filter. The browser loads one recording per table; `lesson-cues.js` and `manifest.json` provide row cue times so highlighting follows playback without restarting audio. Replay seeks to the current row and continues to the end.

Generated locally from the CC0 Korean KSS voice distributed by Mycroft Mimic3:
https://github.com/MycroftAI/mimic3-voices/tree/master/voices/ko_KO/kss_low
The source license is preserved in `LICENSE-source.txt`.

Official ONNX conversion:
https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-mimic3-ko_KO-kss_low.tar.bz2
Archive SHA-256, verified against the publisher checksum:
`f015d1d15a52ed00d6fe22757c5ef4a74283c53daf829c838fa5c22616ed789c`

Regenerate with `tools/export-voice-texts.cjs` and `tools/build-korean-audio.py`. The original Mimic3 `#` word blanks preserve Korean pronunciation. The build exposes VITS word timing in memory to remove only the introductory lead-in and export highlight cues; model weights remain unchanged and are not shipped.

Dependencies: Python, onnxruntime 1.23.2, onnx 1.19.1, ml_dtypes 0.5.4, espeak-phonemizer 1.3.1, phonemes2ids 1.2.2, espeakng-loader 0.2.4, soundfile 0.13.1, numpy, Node.js, ffmpeg. Configure eSpeak shared-library/data paths if it is not installed system-wide.

```sh
python tools/build-korean-audio.py --model-dir /path/to/vits-mimic3-ko_KO-kss_low --tables-only
```

`tests/audio-assets.cjs` verifies text, checksums, decoding, all 72 spoken rows and the cue data used by the page.
