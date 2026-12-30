// Optional single-user Node server. A configured API key never leaves the server.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { promptFor } from './src/ai.ts'
import { validate } from './src/translate.ts'
import { platforms, categories } from './src/types.ts'

export function makeServer({
  key = process.env.AI_API_KEY,
  model = process.env.AI_MODEL || 'gpt-4.1-mini',
  endpoint = process.env.AI_ENDPOINT || 'https://api.openai.com/v1/chat/completions',
  request = fetch,
} = {}) {
  return createServer(async (req, res) => {
    const send = (code, obj) => {
      res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(obj))
    }
    try {
      if (['/', '/index.html'].includes(req.url) && req.method === 'GET') {
        const html = await readFile(new URL('dist/index.html', import.meta.url))
        res.writeHead(200, { 'Content-Type': 'text/html; charset=UTF-8', 'X-Frame-Options': 'DENY' })
        return res.end(html)
      }
      if (req.url === '/api/config' && req.method === 'GET') return send(200, { enabled: !!key })
      if (!key || req.url !== '/api/translate' || req.method !== 'POST') return send(404, {})
      if (
        !req.headers['content-type']?.startsWith('application/json') ||
        req.headers['sec-fetch-site'] === 'cross-site'
      )
        return send(403, {})
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 50000) return send(413, {})
      }
      let options, glossary
      try {
        ;({ options, glossary } = JSON.parse(body))
        validate(options)
        if (
          !['title', 'description', 'keywords'].includes(options.mode) ||
          !platforms.includes(options.platform) ||
          !categories.includes(options.category) ||
          ![40, 60, 80, 100, 120, 150].includes(options.limit) ||
          !Array.isArray(glossary) ||
          glossary.length > 200 ||
          !glossary.every(
            (t) =>
              typeof t.zh === 'string' && typeof t.th === 'string' && t.zh.length <= 40 && t.th.length <= 80,
          )
        )
          return send(400, {})
      } catch {
        return send(400, {})
      }
      const reply = await request(endpoint, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: promptFor(options, glossary),
          response_format: { type: 'json_object' },
        }),
        signal: AbortSignal.timeout(55000),
        redirect: 'error',
      })
      if (!reply.ok) return send(reply.status, {})
      const output = await reply.json()
      send(200, { choices: [{ message: { content: output.choices?.[0]?.message?.content } }] })
    } catch {
      send(502, {})
    }
  })
}
if (import.meta.main) {
  const port = Number(process.env.PORT || 3000)
  const host = process.env.HOST || '127.0.0.1'
  makeServer().listen(port, host, () => console.log('泰小译 http://' + host + ':' + port))
}
