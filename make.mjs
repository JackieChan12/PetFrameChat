import fs from 'node:fs'
import { buildCharacterAnimations } from './animator.mjs'
import { buildVfxAtlas } from './vfx.mjs'

const [configPath, inputPath] = process.argv.slice(2)
if (!configPath) throw new Error('Usage: node make.mjs <config.json> [spritesheet.png]')

const p = JSON.parse(fs.readFileSync(configPath, 'utf8'))
if (!/^[a-z][a-z0-9_]{0,24}$/.test(p.id)) throw new Error('Invalid ID: ' + p.id)

if (['off','gengar','greninja','rayquaza','ash','megaray'].includes(p.id)|| !/^[- A-Za-z0-9À-ỹ]{1,32}$/u.test(p.name)) throw Error('Reserved ID or invalid name')
let src
if (inputPath) {
  src = fs.readFileSync(inputPath)
} else {
  const prompt =
    'pixel art sprite sheet, 3x2 grid of 6 equally spaced cells, identical character facing right on solid #00ff00 green background, ' +
    'row 1: standing idle, uncrossing arms, wind-up hand seal; ' +
    'row 2: deep energy charge crouch, step-back coil anticipation, explosive forward throw lunge; ' +
    'bold stepped pixel outline, no projectiles, no text, no borders, ' +
    p.prompt
  const r = await fetch('http://127.0.0.1:7860/sdapi/v1/txt2img', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      width: 1344,
      height: 896,
      steps: 28,
      prompt,
      negative_prompt: 'text, shadows, border, grid lines, divider, watermark, blurry'
    })
  })
  if (!r.ok) throw new Error(r.statusText)
  src = Buffer.from((await r.json()).images[0], 'base64')
}

const [{ idleWebp, chargeWebp, castWebp, atlasWebp, meta }, vfxResult] = await Promise.all([
  buildCharacterAnimations(src, p),
  p.effect !== 'beam' && p.effect !== 'ascent' ? buildVfxAtlas(p) : Promise.resolve(null)
])

const dir = 'assets/' + p.id
fs.mkdirSync(dir, { recursive: true })
if (!inputPath) fs.writeFileSync(dir + '/source.png', src)

const files = { idle: idleWebp, charge: chargeWebp, cast: castWebp }
p.poses = {}
for (const [key, buf] of Object.entries(files)) {
  fs.writeFileSync(`${dir}/${key}.webp`, buf)
  p.poses[key] = {
    src: 'data:image/webp;base64,' + buf.toString('base64'),
    flipBase: p.flipBase || 1
  }
}

fs.writeFileSync(`${dir}/atlas.webp`, atlasWebp)
p.atlasMeta = meta

delete p.fxMeta
if (vfxResult) {
  fs.writeFileSync(`${dir}/fx.webp`, vfxResult.fxWebp)
  p.fxMeta = vfxResult.fxMeta
}

fs.writeFileSync('characters/' + p.id + '.json', JSON.stringify(p))
console.log(
  `Compiled ${p.id} (${meta.cols}x${meta.rows} sheet -> 96f character atlas${vfxResult ? ' + 48f sculptural VFX atlas' : ''})`
)
await import('./build.mjs')
