import { build } from 'esbuild'
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { spirits } from '../src/realm/bond.js'
import { encounterPage, encounters } from '../src/spirits/story.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const base = 'https://jonathan0626.github.io/aetherveil-the-astral-vale/'
const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')

// Link previews read the initial HTML. Keep names, clues and the next
// encounter navigable even with scripts disabled.
function page(template, index, zh) {
  const { id, en, zh: chinese, final, tint } = spirits[index]
  const next = spirits[(index + 1) % spirits.length]
  const { story, hint } = encounters[id]
  const name = zh ? chinese : en
  const form = final[+zh]
  const data = {
    name, form,
    title: name + ' · ' + form + ' | AETHERVEIL',
    lang: zh ? 'zh' : 'en',
    locale: zh ? 'zh-Hant' : 'en',
    otherLocale: zh ? 'en' : 'zh-Hant',
    language: zh ? 'English' : '繁體中文',
    tint: '#' + tint.toString(16).padStart(6, '0'),
    number: String(index + 1).padStart(2, '0'),
    total: String(spirits.length).padStart(2, '0'),
    other: encounterPage(id, !zh),
    canonical: base + encounterPage(id, zh),
    english: base + encounterPage(id, false),
    chinese: base + encounterPage(id, true),
    cover: base + 'spirit-' + id + '.jpg',
    portrait: 'spirit-' + id + '.webp',
    story: story[+zh],
    hint: hint[+zh],
    description: zh ? '在《星穹秘境》遇見' + name + '。' + hint[1] : 'Find ' + name + ' in AETHERVEIL. ' + hint[0],
    where: zh ? '在遊戲中遇見' + name : 'Where to meet ' + name,
    play: zh ? '進入星穹秘境' : 'Play AETHERVEIL',
    sail: zh ? '放一艘紙船，找你的星伴' : 'Find your own spirit',
    feedback: zh ? '投稿星伴靈感' : 'Suggest a spirit',
    next: encounterPage(next.id, zh),
    nextLabel: zh ? '下一隻 · ' + next.zh : 'Next · ' + next.en,
  }
  return template.replace(/{{(\w+)}}/g, (_, key) => escape(data[key]))
}

// Keep the illustrated story and its portraits off the game's startup path.
export async function buildSpirits(outDir) {
  const { metafile } = await build({
    absWorkingDir: root,
    entryPoints: ['src/spirits/index.js', 'src/spirits/share.js', 'src/spirits/spirits.css'],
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
  let result = await readFile(path.join(root, 'src/spirits/encounter.html'), 'utf8')
  for (const [file, info] of Object.entries(metafile.outputs)) {
    if (!info.entryPoint) continue
    const entry = './' + path.basename(info.entryPoint)
    const hashed = './' + path.basename(file)
    html = html.replace(entry, hashed)
    result = result.replace(entry, hashed)
  }
  await writeFile(path.join(outDir, 'spirits.html'), html)
  await copyFile(path.join(root, 'docs/spirits.jpg'), path.join(outDir, 'spirits.jpg'))
  const urls = ['', 'spirits.html', 'starwhale.html', 'trailer.html']
  for (const [index, { id }] of spirits.entries()) {
    for (const ext of ['webp', 'jpg']) {
      const file = id + '.' + ext
      await copyFile(path.join(root, 'docs/spirits', file), path.join(outDir, 'spirit-' + file))
    }
    for (const zh of [false, true]) {
      const file = encounterPage(id, zh)
      await writeFile(path.join(outDir, file), page(result, index, zh))
      urls.push(file)
    }
  }
  const entries = urls.map((file) => '  <url><loc>' + base + file + '</loc></url>')
  await writeFile(path.join(outDir, 'sitemap.xml'), [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n'))
}
