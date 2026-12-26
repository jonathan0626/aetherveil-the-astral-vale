import { build } from 'esbuild'
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))

// Keep the illustrated story and its portraits off the game's startup path.
export async function buildSpirits(outDir) {
  const { metafile } = await build({
    absWorkingDir: root,
    entryPoints: ['src/spirits/index.js', 'src/spirits/spirits.css'],
    outdir: outDir,
    entryNames: 'voyage-[hash]',
    assetNames: '[name]-[hash]',
    loader: { '.woff2': 'file', '.webp': 'file', '.svg': 'file' },
    target: 'es2022',
    format: 'esm',
    bundle: true,
    minify: true,
    metafile: true,
    legalComments: 'eof',
  })
  let html = await readFile(path.join(root, 'src/spirits/spirits.html'), 'utf8')
  for (const [file, info] of Object.entries(metafile.outputs)) {
    if (info.entryPoint)
      html = html.replace('./' + path.basename(info.entryPoint), './' + path.basename(file))
  }
  await writeFile(path.join(outDir, 'spirits.html'), html)
  await copyFile(path.join(root, 'docs/spirits.jpg'), path.join(outDir, 'spirits.jpg'))
}
