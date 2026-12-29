// Optional. The distributed plugin already contains all runtime files.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
const root=process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL('../../',import.meta.url))
const {default:clock}=await import(pathToFileURL(join(root,'timeline.mjs')).href)
const sprite=(id,key)=>'data:image/webp;base64,'+readFileSync(join(root,'assets',id,key+'.webp')).toString('base64')
const id='ash_greninja'
const meta=JSON.parse(readFileSync(join(root,'characters',id+'.json'),'utf8')).atlasMeta
if(meta.schema!==5 || meta.frameW!==160 || meta.frameH!==128 || meta.handTrack.length!==96)throw Error('Expected V5 sprites')
const data={lead:clock.lead,duration:clock.duration,release:clock.releaseMs,
  frames:Array.from({length:clock.duration},(_,i)=>+clock.sample(i).frame.toFixed(3)),
  hands:meta.handTrack,atlas:sprite(id,'atlas'),fx:sprite(id,'fx'),
  moo:['idle','charge','cast'].map(k=>sprite('moo',k))}
writeFileSync(new URL('./client/sprites.ts',import.meta.url),'export default '+JSON.stringify(data)+';\n')
