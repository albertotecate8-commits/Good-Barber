"""Clona una voz con Chatterbox (modelo español de México/LatAm, licencia MIT) en CPU, sin pagar nada.
Uso:  python clonar.py MODELO_DIR CODIGO_DIR referencia.wav trabajos.json carpeta_salida
  MODELO_DIR: carpeta con ve.pt, conds.pt, grapheme_mtl_merged_expanded_v1.json, s3gen_v3.pt, t3_es_mx_latam.safetensors
  CODIGO_DIR: carpeta chatterbox/src del Space «ResembleAI/Chatterbox-Multilingual-TTS-es-mx-latam»
  trabajos.json: [{"id": "l1", "texto": "...", "semilla": 11, "cfg": 0.3, "exag": 0.6, "temp": 0.8}, ...]
Ajustes que mejor funcionaron (dic 2026): cfg 0.3, exag 0.6, varias semillas por frase y quedarse con la más parecida."""
import json, os, sys, time
modelo, codigo, ref, trabajos, salida = sys.argv[1:6]
sys.path.insert(0, codigo)
import torch, torchaudio
from chatterbox.tts import ChatterboxTTS
os.makedirs(salida, exist_ok=True)
torch.set_num_threads(os.cpu_count())
m = ChatterboxTTS.from_local(modelo, "cpu")
for t in json.load(open(trabajos)):
    t0 = time.time(); torch.manual_seed(t.get("semilla", 1))
    wav = m.generate(t["texto"], audio_prompt_path=ref, language_id="es",
                     exaggeration=t.get("exag", 0.6), cfg_weight=t.get("cfg", 0.3), temperature=t.get("temp", 0.8))
    torchaudio.save(f"{salida}/{t['id']}.wav", wav, m.sr)
    print(f"{t['id']}: {wav.shape[-1] / m.sr:.2f} s en {time.time() - t0:.0f} s", flush=True)
