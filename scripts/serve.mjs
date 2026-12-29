// Serve the production bundle under the same path as GitHub Pages.
import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { extname } from 'node:path'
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
// A player may seek before the browser has buffered the entire film.
// Stream only the requested bytes and stop reading when the player seeks again.
async function sendFilm(req, res, source) {
  const { size } = await stat(source)
  const headers = { 'Content-Type': 'video/mp4', 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes' }
  const range = req.method === 'GET' && !req.headers['if-range']
    ? /^bytes=(\d*)-(\d*)$/i.exec(req.headers.range)
    : null
  let start = 0
  let end = size - 1
  if (range) {
    start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]))
    if (range[1] && range[2]) end = Math.min(end, Number(range[2]))
    if (start > end) {
      res.writeHead(416, { ...headers, 'Content-Range': `bytes */${size}`, 'Content-Length': 0 }).end()
      return
    }
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`
  }
  res.writeHead(range ? 206 : 200, { ...headers, 'Content-Length': end - start + 1 })
  if (req.method === 'HEAD' || !size) return res.end()
  await pipeline(createReadStream(source, { start, end }), res)
}

export function serve(port = 0, root = new URL('../dist/', import.meta.url)) {
  const server = createServer(async (req, res) => {
    const loc = new URL(req.url, 'http://localhost')
    if (loc.pathname === '/' || loc.pathname === '/aetherveil-the-astral-vale')
      return res.writeHead(302, { location: '/aetherveil-the-astral-vale/' }).end()
    const file = loc.pathname.replace(/^\/aetherveil-the-astral-vale\//, '') || 'index.html'
    if (!/^(?:(?:licenses|portraits)\/)?[\w.-]+$/.test(file) || !types[extname(file)])
      return res.writeHead(404).end()
    try {
      const source = fileURLToPath(new URL(file, root))
      if (extname(file) === '.mp4') {
        await sendFilm(req, res, source)
        return
      }
      const body = await readFile(source)
      res
        .writeHead(200, { 'Content-Type': types[extname(file)], 'Cache-Control': 'no-cache' })
        .end(body)
    } catch {
      if (res.headersSent || res.destroyed) return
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
