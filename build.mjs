import {createTiming} from './timeline.mjs'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
let source=fs.readFileSync('base.js','utf8')
const packs={}
for(const file of fs.readdirSync('characters').filter(x=>x.endsWith('.json'))){
 const p=JSON.parse(fs.readFileSync('characters/'+file))
 if(!/^[a-z][a-z0-9_]{0,24}$/.test(p.id)||packs[p.id]||['off','gengar','greninja','rayquaza'].includes(p.id)||!/^[- A-Za-z0-9À-ỹ]{1,32}$/u.test(p.name))throw Error(file)
 for(const k of ['idle','charge','cast'])if(!/^data:image\/webp;base64,[a-z0-9+/=]+$/i.test(p.poses[k].src)||![1,-1].includes(p.poses[k].flipBase))throw Error(k)
 if(p.id==='megaray')p.poses.fly={src:'data:image/webp;base64,'+fs.readFileSync('assets/megaray/fly.webp').toString('base64'),flipBase:1}
 if(p.id==='ash'){
 p.rest='data:image/webp;base64,'+fs.readFileSync('assets/ash/rest.webp').toString('base64')
 p.animation='data:image/webp;base64,'+fs.readFileSync('assets/ash/sequence.webp').toString('base64')
 p.splash='data:image/webp;base64,'+fs.readFileSync('assets/ash/water.webp').toString('base64')
 }
 if(p.atlasMeta && fs.existsSync('assets/'+p.id+'/atlas.webp')){
 p.atlas='data:image/webp;base64,'+fs.readFileSync('assets/'+p.id+'/atlas.webp').toString('base64')
 }
 if(p.fxMeta && fs.existsSync('assets/'+p.id+'/fx.webp')){
 p.fx='data:image/webp;base64,'+fs.readFileSync('assets/'+p.id+'/fx.webp').toString('base64')
 }
 packs[p.id]=p
}
patch('    document.head.appendChild(style);',`
 style.textContent += '.agy-pkmn-buddy.pack-atlas{width:96px;height:90px;bottom:5px;left:16px;filter:none!important}.agy-pkmn-buddy.pack-atlas img{opacity:0;pointer-events:none}'
 style.textContent += '.agy-pkmn-stage[data-pkmn-key="ash"] .agy-pkmn-buddy{width:172px;height:min(166px,43.3vw);bottom:4px;left:16px}.agy-pkmn-stage[data-pkmn-key="ash"] .agy-pkmn-buddy img{image-rendering:auto;pointer-events:none}.agy-pkmn-stage[data-pkmn-key="ash"] .agy-pkmn-tag {display:none}.agy-pkmn-stage[data-pkmn-key="ash"] .agy-pkmn-buddy{visibility:visible!important;filter:none!important}.agy-pkmn-stage[data-pkmn-key="ash"] .agy-pkmn-buddy.ash-action img{opacity:0}'\n style.textContent += '.agy-pkmn-stage[data-pkmn-key="megaray"] .agy-pkmn-buddy {height:100px;width:100px;} .agy-pkmn-stage[data-pkmn-key="megaray"] .agy-pkmn-buddy img {image-rendering:auto;} .agy-pkmn-stage[data-pkmn-key="megaray"] .agy-pkmn-buddy.flying {width:176px;height:88px;left:-22px;bottom:11px;} .agy-pkmn-stage[data-pkmn-key="megaray"] .agy-pkmn-tag {right:10px;left:auto;top:-82px;bottom:auto;}'
 document.head.appendChild(style);`)
patch('const sx = flipBase', "buddy.classList?.toggle('flying',activeKey==='megaray' && desiredPose==='fly'); const sx = flipBase")
patch('const glowPx = Math.round(', "const glowPx = activeKey==='megaray'?3:Math.round(")
patch('const bright = (1 + rage', "const bright = activeKey==='megaray'?1:(1 + rage")

function patch(a,b){if(!source.includes(a))throw Error(a);source=source.replace(a,()=>b)}
patch("const ORDER = ['gengar', 'greninja', 'rayquaza'];", 'const packs='+JSON.stringify(packs)+'; Object.assign(THEMES,packs); const ORDER=Object.keys(THEMES);\n'+fs.readFileSync('ash-runtime.js','utf8')+'\n'+fs.readFileSync('flight.js','utf8')+'\n'+'const timing=('+createTiming.toString()+')();\n'+fs.readFileSync('effects.js','utf8'))
patch("rayCast = null; lickCast = null; throwUntil = 0; raySpine = null;", "if(buddy){buddy.style.translate='';buddy.classList?.remove('ash-action','pack-atlas');} ninja=null; serpent=null; customCast=null; packActors={}; rayCast = null; lickCast = null; throwUntil = 0; raySpine = null;")
patch('rayCast = { startTime: now, power, endX, fired: false };','rayCast = { startTime: now, power, endX, fired: false }; } else if(packs[activeKey]){ customCast={at:now,power,origin:parseFloat(stage?.querySelector(".agy-pkmn-buddy")?.style.translate)||0};')
patch("if (rayCast && activeKey === 'rayquaza')", "if(activeKey==='ash'){desiredPose=playNinja(now,W,buddy)}else if(packs[activeKey]){desiredPose=animatePack(theme,now,W,buddy); if(customCast && theme.effect!=='ascent' && !theme.atlas)tx=9*Math.sin((now-customCast.at)*Math.PI/800);} else if (rayCast && activeKey === 'rayquaza')")
patch('if (rage > 0.005 ||','if (ninja || serpent || customCast || (packs[activeKey]?.atlas && packAtlases[activeKey]?.naturalWidth) || rage > 0.005 ||')
patch("if (now - lastCastAt < 340) return;", "if (activeKey === 'ash' ? customCast : now - lastCastAt < 340) return;")
patch("cast: castSignatureMove,", "drawNinja, drawPackMovie, movieFrame:timing.movie, getActiveKey: () => activeKey, getTheme: (k) => THEMES[k], cast: castSignatureMove,")
patch("renderDock(); ensureMounted();", "renderDock(); ensureMounted(); if (activeKey !== 'off') startLoop();")

source=source.replaceAll('6.0-multi-angle-flight','studio-v5-'+createHash('sha256').update(source).digest('hex').slice(0,12))
new Function(source)
fs.writeFileSync('engine/pokemon-overlay.js',source)
console.log('Built',Object.keys(packs))
