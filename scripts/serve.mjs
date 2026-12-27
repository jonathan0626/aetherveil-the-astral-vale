// Serve the production bundle under the same path as GitHub Pages.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { extname } from 'node:path'
const root = new URL('../dist/', import.meta.url)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4',
}
export function serve(port = 0) {
  const server = createServer(async (req, res) => {
    const loc = new URL(req.url, 'http://localhost')
    if (loc.pathname === '/' || loc.pathname === '/aetherveil-the-astral-vale')
      return res.writeHead(302, { location: '/aetherveil-the-astral-vale/' }).end()
    const file = loc.pathname.replace(/^\/aetherveil-the-astral-vale\//, '') || 'index.html'
    if (!/^(?:(?:licenses|portraits)\/)?[\w.-]+$/.test(file) || !types[extname(file)])
      return res.writeHead(404).end()
    try {
      const body = await readFile(fileURLToPath(new URL(file, root)))
      res
        .writeHead(200, { 'Content-Type': types[extname(file)], 'Cache-Control': 'no-cache' })
        .end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  return new Promise((resolve, reject) => {
    server.once('error', reject).listen(port, '127.0.0.1', () =>
      resolve({
        server,
        url: 'http://127.0.0.1:' + server.address().port + '/aetherveil-the-astral-vale/',
      }),
    )
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await serve(Number(process.env.PORT) || 4173)
  console.log('AETHERVEIL · The Astral Vale · ' + url)
}
