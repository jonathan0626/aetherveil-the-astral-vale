import { build } from 'esbuild'
import { buildSpirits } from './build-spirits.mjs'
import { mkdir, readFile, writeFile, copyFile, rm, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const root = fileURLToPath(new URL('../', import.meta.url))
const dist = path.join(root, 'dist')
process.chdir(root)
await rm(dist, { recursive: true, force: true })
await mkdir(dist + '/licenses', { recursive: true })
const result = await build({
  entryPoints: [
    'src/realm/realm.js',
    'src/realm/realm.css',
    'src/realm/starwhale.js',
    'src/realm/starwhale.css',
  ],
  entryNames: '[name]-[hash]',
  outdir: dist,
  format: 'esm',
  bundle: true,
  metafile: true,
  minify: true,
  target: 'es2022',
  legalComments: 'eof',
  loader: { '.woff2': 'file', '.webp': 'file', '.svg': 'dataurl' },
  assetNames: '[name]-[hash]',
  logLevel: 'info',
})
for (const name of ['realm', 'starwhale']) {
  let html = await readFile('src/realm/' + name + '.html', 'utf8')
  for (const [file, info] of Object.entries(result.metafile.outputs)) {
    if (info.entryPoint)
      html = html.replace('./' + path.basename(info.entryPoint), './' + path.basename(file))
  }
  await writeFile(path.join(dist, name === 'realm' ? 'index.html' : 'starwhale.html'), html)
}
await copyFile('src/icon.svg', dist + '/icon.svg')
await copyFile('docs/social.jpg', dist + '/social.jpg')
await copyFile('docs/starwhale.jpg', dist + '/starwhale.jpg')
await copyFile('LICENSE', dist + '/LICENSE.txt')
await copyFile('THIRD_PARTY.md', dist + '/THIRD_PARTY.txt')
// Keep the optional illustration plates out of the boot bundle.
await mkdir(dist + '/portraits')
for (const file of await readdir('src/realm/portraits')) {
  if (file.endsWith('.webp'))
    await copyFile('src/realm/portraits/' + file, dist + '/portraits/' + file)
}
for (const dep of ['three', '@fontsource-variable/fraunces', '@fontsource-variable/nunito']) {
  await copyFile(
    'node_modules/' + dep + '/LICENSE',
    dist + '/licenses/' + path.basename(dep) + '.txt',
  )
}
// The trailer is a separate page. Playing the game never requests the movie.
for (const file of ['trailer.html', 'film.jpg', 'aetherveil.mp4']) {
  await copyFile('docs/film/' + file, dist + '/' + file)
}
await writeFile(dist + '/.nojekyll', '')
await buildSpirits(dist)
