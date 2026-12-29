import {createTiming} from '../../timeline.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import sharp from 'sharp'

import os from 'node:os'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const fromRoot = (...parts) => path.resolve(root, ...parts)

const staging=process.argv.includes('--stage')
const modDirs = staging ? [fromRoot('live-mod')] : [
  fromRoot('..', 'pokemon-antigravity-mod'),
  path.join(os.homedir(), '.gemini', 'pokemon-pixel-mod')
].filter(d => fs.existsSync(path.join(d,'engine','pokemon-overlay.js')))
const targetId = process.argv.slice(2).find(s=>!s.startsWith('--')) || 'ash_greninja'
if(!/^[a-z][a-z0-9_]{0,24}$/.test(targetId)) throw Error('Invalid character ID')

if (!modDirs.length) throw new Error('No mod directory found')

const srcAssetDir = fromRoot('assets', targetId)

// 3. Build lean live-mod overlay bundle (target character + Moo + Classic Trio)
let source = fs.readFileSync(fromRoot('base.js'), 'utf8')
const packs = {}

const charConf = JSON.parse(fs.readFileSync(fromRoot('characters', `${targetId}.json`), 'utf8'))
if (charConf.id!==targetId) throw Error('Character ID does not match filename')
if (charConf.atlasMeta && fs.existsSync(path.join(srcAssetDir, 'atlas.webp'))) {
  // Compact 1-frame fallback pose thumbnails since live canvas renders the 96-frame atlas.webp
  for (const k of ['idle', 'charge', 'cast']) {
    const thumb = await sharp(path.join(srcAssetDir, `${k}.webp`), { page: 0 }).webp({ lossless: true }).toBuffer()
    charConf.poses[k] = { src: 'data:image/webp;base64,' + thumb.toString('base64'), flipBase: charConf.flipBase || 1 }
  }
  charConf.atlas = 'data:image/webp;base64,' + fs.readFileSync(path.join(srcAssetDir, 'atlas.webp')).toString('base64')
  if (charConf.fxMeta && fs.existsSync(path.join(srcAssetDir, 'fx.webp'))) {
    charConf.fx = 'data:image/webp;base64,' + fs.readFileSync(path.join(srcAssetDir, 'fx.webp')).toString('base64')
  }
}
packs[targetId] = charConf

if (targetId !== 'moo' && fs.existsSync('characters/moo.json')) {
  packs.moo = JSON.parse(fs.readFileSync(fromRoot('characters/moo.json'), 'utf8'))
}

function patch(a, b) {
  if (!source.includes(a)) throw new Error('Patch anchor missing: ' + a)
  source = source.replace(a, () => b)
}

patch(
  '    document.head.appendChild(style);',
  `    style.textContent += '.agy-pkmn-buddy.pack-atlas{width:96px;height:90px;bottom:5px;left:16px;filter:none!important}.agy-pkmn-buddy.pack-atlas img{opacity:0;pointer-events:none}';\n    document.head.appendChild(style);`
)

const orderList = [...Object.keys(packs), 'gengar', 'greninja', 'rayquaza']
patch(
  "const ORDER = ['gengar', 'greninja', 'rayquaza'];",
  `const packs=${JSON.stringify(packs)}; Object.assign(THEMES, packs); const ORDER = ${JSON.stringify(orderList)};\n` +
    fs.readFileSync(fromRoot('flight.js'), 'utf8') + '\n' +
    'const timing=('+createTiming.toString()+')();\n'+fs.readFileSync(fromRoot('effects.js'), 'utf8')
)

patch(
  "let activeKey = localStorage.getItem(STORAGE_KEY) || 'gengar';",
  `const INSTALL_VER_KEY = 'agy_pokemon_pixel_ver_v1';\n  if (localStorage.getItem(INSTALL_VER_KEY) !== '__VER__') { localStorage.setItem(INSTALL_VER_KEY, '__VER__'); localStorage.setItem(STORAGE_KEY, '${targetId}'); }\n  let activeKey = localStorage.getItem(STORAGE_KEY) || '${targetId}';`
)
patch(
  "if (!THEMES[activeKey] && activeKey !== 'off') activeKey = 'gengar';",
  `if (!THEMES[activeKey] && activeKey !== 'off') activeKey = '${targetId}';`
)
patch(
  'rayCast = null; lickCast = null; throwUntil = 0; raySpine = null;',
  `if(buddy){buddy.style.translate='';buddy.classList?.remove('pack-atlas');} serpent=null; customCast=null; packActors={}; rayCast = null; lickCast = null; throwUntil = 0; raySpine = null;`
)
patch(
  'rayCast = { startTime: now, power, endX, fired: false };',
  `rayCast = { startTime: now, power, endX, fired: false }; } else if(packs[activeKey]){ customCast={at:now,power,origin:parseFloat(stage?.querySelector(".agy-pkmn-buddy")?.style.translate)||0};`
)
patch(
  "if (rayCast && activeKey === 'rayquaza')",
  `if(packs[activeKey]){desiredPose=animatePack(theme,now,W,buddy); if(customCast && theme.effect!=='ascent' && !theme.atlas)tx=9*Math.sin((now-customCast.at)*Math.PI/800);} else if (rayCast && activeKey === 'rayquaza')`
)
patch(
  'if (rage > 0.005 ||',
  `if (serpent || customCast || (packs[activeKey]?.atlas && packAtlases[activeKey]?.naturalWidth) || rage > 0.005 ||`
)
patch(
  'cast: castSignatureMove,',
  `drawPackMovie, movieFrame:timing.movie, getActiveKey: () => activeKey, getTheme: (k) => THEMES[k], cast: castSignatureMove,`
)
patch(
  'renderDock(); ensureMounted();',
  `renderDock(); ensureMounted(); if (activeKey !== 'off') startLoop();`
)

const ver = `studio-v5-${targetId}-` + createHash('sha256').update(source).digest('hex').slice(0, 10)
source = source.replaceAll('6.0-multi-angle-flight', ver).replaceAll('__VER__', ver)
new Function(source)

for (const modDir of modDirs) {
  const overlayPath = path.join(modDir, 'engine', 'pokemon-overlay.js')
  fs.mkdirSync(path.dirname(overlayPath),{recursive:true})
  const backupPath = path.join(modDir, 'engine', 'pokemon-overlay.pre-v5.js')
  if (!staging && !process.argv.includes('--restore') && fs.existsSync(overlayPath) && !fs.existsSync(backupPath)) {
    fs.copyFileSync(overlayPath, backupPath)
  }
  // The embedded overlay contains every resource it needs. Preserve installed source assets.
  if(staging){
    const dstAssetDir = path.join(modDir, 'assets', targetId)
    fs.mkdirSync(dstAssetDir, { recursive: true })
    for(const f of fs.readdirSync(srcAssetDir))fs.copyFileSync(path.join(srcAssetDir,f),path.join(dstAssetDir,f))
  }
  if(process.argv.includes('--restore')){
    if(staging||!fs.existsSync(backupPath))throw Error('Missing backup in '+modDir)
    source=fs.readFileSync(backupPath,'utf8')
    new Function(source)
  }
  fs.writeFileSync(overlayPath+'.tmp', source)
  fs.renameSync(overlayPath+'.tmp', overlayPath)
  console.log(staging?'Staged':process.argv.includes('--restore')?'Restored':'Installed',overlayPath,Math.round(Buffer.byteLength(source)/1024)+' KB')
}
