import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'

// A leading dot allows the domain and all of its subdomains (e.g. *.vercel.run).
const allowedHosts = ['sb-311trafsb24e.vercel.run', '.vercel.run']

const projectRoot = fileURLToPath(new URL('..', import.meta.url))

// Dev only: serves ../api/*.mjs the way Vercel does in production, so the
// local preview exercises the real checkout, license and download handlers.
function vercelApi() {
  return {
    name: 'deardiary-api',
    configureServer(server) {
      for (const [k, v] of Object.entries(loadEnv('development', projectRoot, ''))) {
        process.env[k] ??= v
      }
      server.middlewares.use('/api', async (req, res, next) => {
        const name = req.url.split('?')[0].replace(/^\/|\/$/g, '')
        if (!/^[a-z-]+$/.test(name)) return next()
        try {
          const mod = await server.ssrLoadModule(resolve(projectRoot, 'api', `${name}.mjs`))
          const handler = mod[req.method]
          if (!handler) {
            res.statusCode = 405
            return res.end()
          }
          const host = req.headers['x-forwarded-host'] ?? req.headers.host
          const proto = req.headers['x-forwarded-proto'] ?? 'http'
          const chunks = []
          for await (const chunk of req) chunks.push(chunk)
          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
          const response = await handler(
            new Request(`${proto}://${host}${req.originalUrl}`, {
              method: req.method,
              headers,
              body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks)
            })
          )
          res.statusCode = response.status
          response.headers.forEach((v, k) => res.setHeader(k, v))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (err) {
          if (err?.code === 'ERR_LOAD_URL' || /Failed to load url/.test(err?.message)) return next()
          console.error('[api]', err)
          res.statusCode = 500
          res.end('API error')
        }
      })
    }
  }
}

export default defineConfig({
  plugins: [vercelApi()],
  server: {
    allowedHosts
  },
  preview: {
    allowedHosts
  }
})
