---
name: clonacion-de-voz
description: Clonar voces gratis y generar locuciones casi reales para anuncios y videos (Afore Pro, Good Barber, Glamour Studio). Opción gratis: Chatterbox en el navegador, sin instalar nada. Opciones de pago con clonación: Cartesia Pro ($5/mes) y ElevenLabs Starter ($6/mes). Úsala cuando el usuario pida clonar una voz, hacer una locución, narrar un texto con una voz específica o buscar voces realistas.
---

# Clonación de voz y locuciones realistas

## Regla de oro

**Solo clonar la voz propia o la de alguien que dio su permiso explícito.** Nunca clonar la voz de un cliente, un asesor o un famoso sin su consentimiento. Para los anuncios, lo normal es clonar la voz del propio Alberto o usar una voz de catálogo.

## Lo gratis y lo de pago (verificado, dic 2026)

- **Gratis y con clonación: solo Chatterbox** (código abierto, licencia MIT). Se usa en el navegador, sin instalar nada y sin computadora.
- **Cartesia plan gratis ($0):** da ~27 minutos de voz al mes, pero **NO incluye clonar voces** y **NO permite uso comercial** (no sirve para anuncios). La clonación instantánea empieza en el plan Pro, $5/mes.
- **ElevenLabs plan gratis ($0):** da ~10 minutos al mes, pero **NO incluye clonar voces** y **NO permite uso comercial**. La clonación instantánea empieza en el plan Starter, $6/mes.

Si el usuario quiere clonar su voz **sin pagar**, la opción es Chatterbox. Si quiere pagar poco, Cartesia Pro ($5/mes) o ElevenLabs Starter ($6/mes) son las de mejor calidad.

## Opción gratis (recomendada): Chatterbox en el navegador

No hay nada que instalar y funciona desde el iPhone. Es código abierto (MIT), así que es gratis de verdad, incluido uso comercial.

### Demos gratuitas en Hugging Face

- **Español de México / Latinoamérica (la mejor para Alberto):** `huggingface.co/spaces/ResembleAI/Chatterbox-Multilingual-TTS-es-mx-latam`
- **Multilingüe (23 idiomas, incluido español):** `huggingface.co/spaces/ResembleAI/Chatterbox`
- **Turbo (solo inglés, la más rápida):** `huggingface.co/spaces/ResembleAI/chatterbox-turbo-demo`

### Pasos desde el iPhone

1. Abrir la demo de español de México en el navegador.
2. Esperar a que cargue (corre en los servidores de Hugging Face, no en el teléfono).
3. En `Reference Audio File`, subir un audio de 5–10 segundos con la voz a clonar.
4. Escribir el texto (máximo ~300 caracteres por generación).
5. Presionar Generate y descargar el audio.

### Límites del plan gratis

- Sin cuenta: unos 5 clips al día. Con cuenta gratis de Hugging Face: unos 7 más.
- Cada generación: máximo ~300 caracteres (frases cortas, no párrafos largos).
- Cada clip lleva una marca de agua inaudible que lo identifica como generado por IA.
- **Ojo:** Resemble AI retiró Chatterbox en agosto de 2026. El código y las demos siguen funcionando, pero sin soporte y una demo podría apagarse sin aviso.

### Si algún día hay computadora: instalarlo local

Repo: https://github.com/resemble-ai/chatterbox

```bash
pip install chatterbox-tts
```

Servidor con interfaz web y API compatible con OpenAI: https://github.com/devnen/chatterbox-tts-server

## Opción de pago: Cartesia Pro ($5/mes)

Las voces más naturales después de ElevenLabs. Su servidor MCP es **remoto (hosted)**: no hay nada que instalar, se conecta directo en Claude.

### Conectar Cartesia a Claude

1. En Claude, ir a **Settings → Connectors → Add custom connector**.
2. Pegar esta URL: `https://mcp.cartesia.ai/mcp`
3. Iniciar sesión con la cuenta de Cartesia.
4. Listo. Claude ya puede usar las herramientas de voz.

Skill oficial: `npx skills add cartesia-ai/skills`

### Precio real (verificado)

- **Gratis ($0):** 20,000 créditos/mes (~27 min). Sin clonación, sin uso comercial.
- **Pro ($5/mes):** 100,000 créditos/mes (~133 min), licencia comercial e **instant voice cloning** desde un clip de 10 segundos.
- Herramientas: `list_voices`, `clone_voice`, `text_to_speech` (velocidad, volumen, emoción, pronunciación).

## Opción de pago: ElevenLabs Starter ($6/mes)

El estándar de la industria en voces casi reales.

### Precio real (verificado)

- **Gratis ($0):** 10,000 créditos/mes (~10 min). Sin clonación instantánea, sin uso comercial, hay que dar crédito a ElevenLabs.
- **Starter ($6/mes, $1 el primer mes):** 30,000 créditos/mes (~30 min), licencia comercial e **Instant Voice Cloning** (subir 1–2 minutos de audio limpio).

### Desde el iPhone (web, sin instalar nada)

1. Entrar a **elevenlabs.io** en el navegador.
2. Crear cuenta → **Voices → Add Voice → Instant Voice Cloning** (requiere plan Starter).
3. Subir el audio, escribir el texto en español y generar. Se descarga el MP3.

### Con Claude (cuando haya computadora o Claude Code)

Servidor MCP oficial: https://github.com/elevenlabs/elevenlabs-mcp-server

```bash
pip install elevenlabs-mcp
python -m elevenlabs_mcp --api-key=TU_API_KEY
```

## Opción local gratis (cuando haya computadora): Qwen3-TTS

El mejor modelo open-source de clonación **todavía mantenido** en 2026. Licencia Apache 2.0 (uso comercial permitido).

- Repo: https://github.com/QwenLM/Qwen3-TTS
- Clona con solo **3 segundos** de audio de referencia.
- 10 idiomas, incluido español. Corre con 4 GB de VRAM (GPU de consumidor).
- Tres modos: clonación, diseño de voz desde texto y voces predefinidas con control de emoción.

```bash
git clone https://github.com/QwenLM/Qwen3-TTS.git
cd Qwen3-TTS
pip install -r requirements.txt
huggingface-cli download Qwen/Qwen3-TTS-12Hz-1.7B
python qwen-tts-demo.py --model Qwen/Qwen3-TTS-12Hz-1.7B --port 8000
```

## Cómo grabar el audio de referencia (para que el clon suene real)

- 5–30 segundos hablando normal, como si le hablaras a un cliente.
- Sin música, sin eco, sin ruido de fondo. Un cuarto callado.
- Que tenga varias frases con entonación distinta (una pregunta, una afirmación, una exclamación).
- Formato WAV o MP3, el micrófono del iPhone sirve si el cuarto está callado.
- Para anuncios de Afore Pro: grabar el texto del anuncio tal cual, con el tono que se quiere (urgente, amable, serio).

## Consejos para que no suene a IA

- No generar párrafos larguísimos de una sola vez: dividir el texto en frases cortas (en Chatterbox, máximo 300 caracteres por vez).
- Pedir velocidad ligeramente más lenta de lo normal (0.95) y pausas entre frases.
- En español, verificar que pronuncie bien los números y el WhatsApp (decir "seis dieciocho, tres seis siete, setenta cuarenta y siete" en vez de dígitos sueltos si suena raro).
- Si una palabra suena mal, cambiarla por un sinónimo o escribirla como se pronuncia.
- Siempre escuchar el resultado antes de publicarlo; si suena robótico, regenerar con otro ajuste de emoción o velocidad.

## Para qué sirve en los negocios de Alberto

- Locución de anuncios de Afore Pro (retiro por desempleo, matrimonio, funeral) con su propia voz, sin grabar cada vez.
- Videos de Good Barber y Glamour Studio con voz en off.
- Mensajes de WhatsApp en audio para clientes.
- No usar voces clonadas para hacerse pasar por otra persona ni para llamadas engañosas.

## Notas de lo que ya se probó en este proyecto (dic 2026)

- **Chatterbox local ya funciona en Claude Code en la nube** (gratis, en CPU): se permitieron `huggingface.co` y `us.aws.cdn.hf.co` en el entorno «Glamour Studio Web App». Guía, programas y ajustes que mejor funcionaron: `shorts/voz-clonada/README.md`. Las demos web (Spaces) siguen sin abrirse desde aquí; desde el iPhone sí.
- **El repositorio Good-Barber es PÚBLICO**: nunca subir la grabación de la voz ni audios clonados al repo. La referencia y las pruebas están en el Drive del dueño, carpeta «MI VOZ (privado)».
- Antes de clonar, confirmar de quién es la voz (regla de oro), aunque el usuario ya lo haya dicho, si el contenido del audio hace dudar.
- **Voces gratis de Microsoft (Edge TTS)**: Jorge y Dalia (México) y Brian/Andrew/Ava (multilingües). Al cliente le sonaron "muy IA", y las multilingües leen «Afore» como palabra en inglés.
- **Piper (local, gratis)** sí pronuncia «a-FÓ-re PRO» (se verificó con sus fonemas), pero suena robótico.
- **ElevenLabs (cuenta conectada del cliente)**: voz «Diego – Cálido, Natural, Claro» (`iKVy5pslTv9psldEFn41`) para Afore Pro; voz femenina mexicana para Glamour Studio. Los audios se descargan de `elevenlabsusercontent.com` (ya agregado a los sitios permitidos del entorno). Cada línea genera 2 versiones por defecto y cuesta ~1 crédito por carácter por versión (~1 centavo de dólar por crédito).
