"""Transcribe audios con Whisper (faster-whisper, modelo small, gratis) para revisar que la voz diga bien cada palabra.
Uso:  HF_HUB_DISABLE_XET=1 python transcribir.py audio1.wav audio2.wav ..."""
import subprocess, sys
import numpy as np
from faster_whisper import WhisperModel
m = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=2)
for p in sys.argv[1:]:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"], capture_output=True).stdout
    segs, _ = m.transcribe(np.frombuffer(raw, np.int16).astype(np.float32) / 32768, language="es", beam_size=5)
    print(f"== {p}\n" + "\n".join(f"{s.start:6.2f}-{s.end:6.2f} {s.text}" for s in segs), flush=True)
