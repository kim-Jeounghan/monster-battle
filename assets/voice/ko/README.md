# Bundled Korean narration

These 77 MP3 clips are served with the game. They do not require a Korean system TTS voice or an API key. The browser's HTML audio playback is the primary path.

- `story-*.mp3`: four stage stories and strategies.
- `chapter-return.mp3`: recurring chapter introduction.
- `table-A-B.mp3`: multiplication chants, tables 2–9 and factors 1–9. School-style Korean (e.g. `이일은 이`, `이이 사`) is paced at 80 BPM: four beats / three seconds per fact, factors on beats 1 and 2 and the answer on beat 3, with gentle C–E–G–E backing.
- `manifest.json`: exact Korean text, duration and SHA-256 for every clip.

Generated locally from the CC0 Korean KSS voice distributed by Mycroft Mimic3:
https://github.com/MycroftAI/mimic3-voices/tree/master/voices/ko_KO/kss_low
The source voice license is preserved in `LICENSE-source.txt`.

The ONNX conversion is distributed by sherpa-onnx:
https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-mimic3-ko_KO-kss_low.tar.bz2
Archive SHA-256, verified against the publisher's `checksum.txt`:
`f015d1d15a52ed00d6fe22757c5ef4a74283c53daf829c838fa5c22616ed789c`

Regeneration uses `tools/export-voice-texts.cjs` and `tools/build-korean-audio.py`.
Use the original Mimic3 phoneme protocol, including the `#` word blank, as described in Mycroft's `mimic3_tts/voice.py` and the model JSON. This preserves Korean word boundaries. The model weights are not modified or shipped in the website.

Build dependencies: Python, onnxruntime 1.23.2, onnx 1.19.1, ml_dtypes 0.5.4, espeak-phonemizer 1.3.1, phonemes2ids 1.2.2, espeakng-loader 0.2.4, soundfile 0.13.1, numpy, Node.js, ffmpeg. Configure the eSpeak shared-library and data paths when it is not installed system-wide, then run:

```sh
python tools/build-korean-audio.py --model-dir /path/to/vits-mimic3-ko_KO-kss_low
```

Text or strategy changes require regenerating the corresponding clips. `tests/audio-assets.cjs` detects transcript drift and validates the generated MP3s.

The offline generator exposes VITS phoneme durations in memory to cut contextual speech at word boundaries; model weights remain unchanged. This avoids losing isolated one-syllable answers. Tempo adjustment preserves pitch and never clips a phrase. Use `--tables-only` to regenerate just the chants.
