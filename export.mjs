import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const dir='../outputs/'
fs.mkdirSync(dir,{recursive:true})
const src=fs.readFileSync('engine/pokemon-overlay.js','utf8')
const html=fs.readFileSync('preview.html','utf8')
 .replace('<script src="./engine/pokemon-overlay.js"></script>',()=>'<script>'+src+'</script>')
 .replace('assets/ash/lake.png','data:image/png;base64,'+fs.readFileSync('assets/ash/lake.png').toString('base64'))
const code=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
assert.equal(code.length,2)
for(const c of code)new Function(c[1])
fs.writeFileSync(dir+'Ash-Studio-v2.html',html)
for(const pose of ['idle','charge','cast'])fs.copyFileSync('assets/ash/'+pose+'.webp',dir+'Ash-'+pose+'-v2.webp')
for(const f of ['Ash-Greninja-v2.gif','Ash-Action-v2.webp']){
 const m=await sharp(dir+f).metadata()
 assert.equal(m.pages,192)
 assert.equal(m.delay.reduce((a,b)=>a+b,0),6400)
 assert.equal(m.loop,0)
 if(f.endsWith('webp'))assert(m.hasAlpha)
}
console.log('PASS standalone HTML, GIF and WebP')
