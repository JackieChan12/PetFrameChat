import fs from 'node:fs'
const engine=fs.readFileSync('engine/pokemon-overlay.js','utf8')
const bg=fs.readFileSync('assets/ash/lake.png').toString('base64')
const html=fs.readFileSync('preview.html','utf8')
  .replace('assets/ash/lake.png','data:image/png;base64,'+bg)
  .replace('<script src="./engine/pokemon-overlay.js"></script>',()=>'<script>'+engine.replaceAll('</script','<\\/script')+'</script>')
fs.writeFileSync(process.argv[2]||'PixelStudio-V5.html',html)
