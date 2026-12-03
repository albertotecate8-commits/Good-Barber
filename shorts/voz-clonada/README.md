# Voz clonada (gratis, con Chatterbox)

Herramientas para hacer locuciones con la voz propia del dueño del proyecto, sin servicios de pago.

**Este repositorio es público.** La grabación de la voz y los audios generados **no se suben aquí**
(el `.gitignore` los bloquea). La grabación de referencia está en el Google Drive del dueño,
carpeta «MI VOZ (privado)».

## Qué se usa

| Pieza | Para qué | Licencia | Costo |
|---|---|---|---|
| Chatterbox, modelo `ResembleAI/Chatterbox-Multilingual-es-mx-latam` | Clonar la voz (español de México) | MIT | Gratis |
| Whisper `small` (faster-whisper) | Revisar que diga bien cada palabra | MIT | Gratis |
| ECAPA `speechbrain/spkrec-ecapa-voxceleb` | Medir qué tanto se parece a la voz real | Apache 2.0 | Gratis |

Cada audio de Chatterbox lleva una marca de agua inaudible (Perth) que lo identifica como generado por IA.

## Preparar una sesión nueva (en la nube de Claude Code)

1. El entorno necesita estos sitios permitidos: `huggingface.co`, `us.aws.cdn.hf.co`
   (y `cas-bridge.xethub.hf.co`, `cdn-lfs.hf.co`, `cdn-lfs-us-1.hf.co`). Ya están en el entorno
   «Glamour Studio Web App».
2. Entorno de Python aparte (Python 3.13):
   ```bash
   python3 -m venv vclon
   vclon/bin/pip install torch==2.6.0 torchaudio==2.6.0 chatterbox-tts==0.1.7 "setuptools<81"
   vclon/bin/pip install --no-deps speechbrain==1.0.3   # solo para parecido.py
   ```
   - `setuptools<81` hace falta porque la marca de agua (perth) usa `pkg_resources`.
   - **No** instalar speechbrain 1.1 o más nuevo: sube torch a otra versión y rompe Chatterbox.
3. Código del Space (carpeta `chatterbox/src`): bajar los `.py` de
   `huggingface.co/spaces/ResembleAI/Chatterbox-Multilingual-TTS-es-mx-latam`.
4. Modelo (~3 GB): de `ResembleAI/chatterbox` bajar `ve.pt`, `conds.pt`,
   `grapheme_mtl_merged_expanded_v1.json`; de `ResembleAI/Chatterbox-Multilingual-es-mx-latam` bajar
   `s3gen_v3.pt` y `t3_es_mx_latam.safetensors`
   (SHA256 `c66c4517f11c2b35a56e28615c0689deb864cbc411e329552223bbd0a6a063f8`).
5. Whisper en otro entorno: `python3 -m venv vwhisper && vwhisper/bin/pip install faster-whisper`
   y correr con `HF_HUB_DISABLE_XET=1`.

## Cómo se preparó la referencia

De la grabación original (27 s, nota de voz del iPhone) se tomó el tramo de 1.9 s a 13.5 s:
```bash
ffmpeg -ss 1.9 -t 11.6 -i original.wav -af "highpass=f=70,afftdn=nf=-50:nr=8,loudnorm=I=-20:TP=-2:LRA=11" -ar 24000 -ac 1 ref_a.wav
```
Chatterbox usa los primeros 6 s para el estilo y los primeros 10 s para el timbre.

## Ajustes que mejor funcionaron (dic 2026)

- `cfg 0.3`, `exag 0.6`, `temp 0.8`.
- 3 semillas por frase; quedarse con la toma más parecida (`parecido.py`) que Whisper transcriba bien.
- Frases cortas (menos de 300 caracteres); escribir los números con letra
  («treinta y cinco mil ciento noventa y tres»).
- Pronuncia bien «Afore Pro», «Good Barber» y «WhatsApp».
- Velocidad en CPU: ~5 a 6 s de cálculo por cada segundo de audio.

## Parecido medido (ECAPA, 1 = misma voz)

| Audio | Parecido |
|---|---|
| Voz real, otro tramo de la misma grabación | 0.88 – 0.93 |
| Voz clonada (mejores tomas, cfg 0.3 / exag 0.6) | 0.57 – 0.73 |
| Voz clonada (primeras pruebas, ajustes por defecto) | 0.48 – 0.63 |
| Otra voz de mujer (Ingrid, ElevenLabs) | 0.43 |
| Voz de hombre (Diego, ElevenLabs) | 0.05 |

## Regla de oro

Solo clonar la voz propia o la de alguien que dio su permiso explícito.
