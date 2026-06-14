# MV Scene Director

Herramienta para generar automáticamente un storyboard de escenas animadas a partir de un vídeo musical existente, su pista de audio y los lyrics — lista para alimentar un pipeline de **ComfyUI + AnimateDiff**.

## ¿Qué hace?

1. **Analiza** el vídeo montado (`.mp4`), el audio (`.wav` / `.mp3`) y los lyrics
2. **Analiza visualmente** una imagen de referencia del personaje principal (opcional) mediante Claude Vision
3. **Genera** un JSON estructurado de escenas con prompts completos, parámetros de AnimateDiff, movimiento de cámara, transiciones y color grade — listo para importar en ComfyUI

## Cómo usarlo

### Opción A — Abrir directamente en Claude.ai

Esta herramienta está construida como un **Artifact de Claude** y usa el proxy de API integrado en claude.ai. No requiere ninguna configuración adicional ni API key.

1. Sube el archivo `index.html` como adjunto en una conversación de Claude.ai  
   *(o pide a Claude que lo abra como artifact)*
2. Rellena los campos y pulsa **Analizar y generar escenas**

### Opción B — Servidor local

```bash
# Cualquier servidor HTTP estático sirve
npx serve .
# o
python3 -m http.server 8080
```

> ⚠️ En esta modalidad la llamada a la API de Anthropic fallará por CORS a menos que uses un proxy propio (ver sección de desarrollo más abajo).

## Inputs

| Campo | Formato | Obligatorio |
|---|---|---|
| Vídeo actual | `.mp4` | ✅ |
| Pista de audio | `.wav`, `.mp3`, `.aac` | ✅ |
| Lyrics / Script | Texto plano o con timestamps `[0:42]` | ✅ |
| Imagen del personaje | `.png`, `.jpg`, `.webp` | Opcional |

## Output — `scenes.json`

```json
{
  "metadata": {
    "total_scenes": 24,
    "style": "anime cinematic",
    "fps": 24,
    "aspect_ratio": "16:9",
    "character_reference": "descripción detallada extraída de la imagen..."
  },
  "scenes": [
    {
      "scene_id": 1,
      "timestamp_start": "0:00",
      "timestamp_end": "0:05",
      "duration_seconds": 5,
      "lyric_line": "primera línea del verso",
      "emotion": "melancholic",
      "setting": "descripción del entorno",
      "prompt": "prompt completo para AnimateDiff...",
      "negative_prompt": "deformed, blurry, low quality...",
      "motion_preset": "slow_zoom_in",
      "camera_angle": "medium_shot",
      "transition_in": "fade",
      "transition_out": "dissolve",
      "color_grade": "desaturado, azul frío",
      "lighting": "luz lateral suave, hora azul",
      "animatediff_settings": {
        "steps": 25,
        "cfg_scale": 7.5,
        "motion_module": "mm_sd_v15_v2",
        "frames": 24,
        "seed": 42891
      }
    }
  ]
}
```

## Pipeline recomendado tras obtener el JSON

```
scenes.json
    │
    ▼
ComfyUI (por escena)
    ├── IP-Adapter FaceID  →  coherencia de personaje
    ├── AnimateDiff v3     →  movimiento
    └── clip .mp4 por escena
    │
    ▼
FFmpeg
    └── ffmpeg -i concat.txt -i audio.wav -c:v copy -c:a aac output.mp4
```

## Desarrollo — proxy local para API

Si quieres ejecutarlo fuera de claude.ai necesitas un proxy que añada la `x-api-key`:

```js
// proxy.js (Node + Express)
const express = require('express')
const app = express()
app.use(express.json({ limit: '50mb' }))

app.post('/v1/messages', async (req, res) => {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,   // ← variable de entorno, nunca hardcodeada
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify(req.body)
  })
  const data = await response.json()
  res.json(data)
})

app.listen(3001, () => console.log('Proxy en http://localhost:3001'))
```

```bash
ANTHROPIC_API_KEY=sk-ant-... node proxy.js
```

Luego cambia la URL en `index.html`:
```js
// Busca esta línea y apunta al proxy local:
const r = await fetch('http://localhost:3001/v1/messages', { ... })
```

> ⚠️ **Nunca** pongas la API key directamente en el código fuente ni la subas al repositorio.

## Stack

- **Frontend**: HTML + CSS + Vanilla JS (zero dependencies, sin build step)
- **IA**: Claude Sonnet 4.6 via Anthropic API (Vision + generación de JSON)
- **Redimensionado de imagen**: Canvas API nativa del navegador
- **Extracción de duración**: HTMLVideoElement nativo

## Estructura del repositorio

```
mv-scene-director/
├── index.html       # App completa (self-contained)
├── proxy.js         # Proxy local opcional para desarrollo fuera de claude.ai
├── .gitignore
└── README.md
```
