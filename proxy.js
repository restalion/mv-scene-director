// proxy.js — Proxy local para desarrollo fuera de claude.ai
// Uso: ANTHROPIC_API_KEY=sk-ant-... node proxy.js
//
// ⚠️  NUNCA subas este archivo con una API key real al repositorio.
//     Usa siempre variables de entorno.

const http = require('http')
const https = require('https')

const PORT = 3001
const API_KEY = process.env.ANTHROPIC_API_KEY

if (!API_KEY) {
  console.error('❌  Falta ANTHROPIC_API_KEY. Ejecútalo así:')
  console.error('   ANTHROPIC_API_KEY=sk-ant-... node proxy.js')
  process.exit(1)
}

const server = http.createServer((req, res) => {
  // CORS headers — ajusta el origen si lo despliegas en red
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return }
  if (req.method !== 'POST' || req.url !== '/v1/messages') {
    res.writeHead(404); res.end('Not found'); return
  }

  let body = ''
  req.on('data', chunk => { body += chunk })
  req.on('end', () => {
    const options = {
      hostname: 'api.anthropic.com',
      path: '/v1/messages',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
        'Content-Length': Buffer.byteLength(body)
      }
    }

    const proxyReq = https.request(options, proxyRes => {
      res.writeHead(proxyRes.statusCode, { 'Content-Type': 'application/json' })
      proxyRes.pipe(res)
    })

    proxyReq.on('error', err => {
      console.error('Error conectando con Anthropic:', err.message)
      res.writeHead(502); res.end(JSON.stringify({ error: err.message }))
    })

    proxyReq.write(body)
    proxyReq.end()
  })
})

server.listen(PORT, () => {
  console.log(`✅  Proxy corriendo en http://localhost:${PORT}`)
  console.log(`    Apunta index.html a: http://localhost:${PORT}/v1/messages`)
})
