"""Qué tanto se parece cada audio a la voz real (ECAPA de SpeechBrain, verificación de hablante).
1.0 = misma grabación; la voz real contra sí misma da ~0.9; otra persona da < 0.45.
Uso:  python parecido.py ECAPA_DIR voz_real.wav audio1.wav audio2.wav ...
  ECAPA_DIR: hyperparams.yaml y embedding_model.ckpt de speechbrain/spkrec-ecapa-voxceleb (Apache 2.0)"""
import subprocess, sys
import numpy as np, torch
from hyperpyyaml import load_hyperpyyaml
D = sys.argv[1]
hp = load_hyperpyyaml(open(f"{D}/hyperparams.yaml"), overrides={"pretrained_path": D})
net = hp["embedding_model"]; net.load_state_dict(torch.load(f"{D}/embedding_model.ckpt", map_location="cpu")); net.eval()
def emb(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"], capture_output=True).stdout
    x = torch.from_numpy(np.frombuffer(raw, np.int16).astype(np.float32) / 32768)[None]
    with torch.no_grad():
        f = hp["compute_features"](x); f = hp["mean_var_norm"](f, torch.ones(1)); e = net(f)[0, 0]
    return e / e.norm()
r = emb(sys.argv[2])
for p in sys.argv[3:]:
    print(f"{float(r @ emb(p)):.3f}  {p}", flush=True)
