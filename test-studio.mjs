import assert from 'node:assert/strict'
import sharp from 'sharp'
import {buildCharacterAnimations,detectGrid,extractNormalizedPoses} from './animator.mjs'
import timing from './timeline.mjs'
import {controls} from './motion.mjs'

assert.throws(()=>detectGrid(400,200,[0,1]))
assert.equal(timing.delays.reduce((a,b)=>a+b),timing.duration)
assert.equal(timing.sample(timing.releaseMs).frame,71)
assert.equal(timing.sample(timing.releaseMs).progress,0)
for(let n=0;n<192;n++){
  const {frame,progress}=timing.movie(n)
  assert(frame>=0&&frame<96)
  assert.equal(progress===null,frame<71)
}
for(const [cols,rows] of [[3,1],[4,1],[3,2],[4,2]]){
  const count=cols*rows
  const cells=Array.from({length:count},(_,i)=>{
    const col=(32+16*i).toString(16)
    return '<rect x="'+(i%cols*100+33)+'" y="'+(Math.floor(i/cols)*100+8)+'" width="34" height="84" fill="#F0'+col+col+'"/>'
  })
  const src=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+cols*100+'" height="'+rows*100+'">'+cells.join('')+'</svg>')
  const {K,totalCells}=await extractNormalizedPoses(src)
  assert.equal(totalCells,count)
  const starts=[0,9,24,36,63,71,80,87]
  const expected={3:[1,1,1,2,2,3,3,1],4:[1,1,2,3,3,4,4,2],6:[1,1,2,4,5,6,6,3],8:[1,2,3,4,5,6,7,8]}
  const actual=starts.map(f=>{
    const raw=controls(f,K,count).pose.raw
    const offset=raw.findIndex((x,i)=>i%4===3&&x===255)
    return raw[offset-2]/16-1
  })
  assert.deepEqual(actual,expected[count])
  if(count===8){
    const {atlasWebp,castWebp,meta}=await buildCharacterAnimations(src,{})
    const buf=await sharp(atlasWebp).ensureAlpha().raw().toBuffer()
    assert.equal(meta.handTrack.length,96)
    for(const [i,n] of starts.entries()){
      let pixels=0
      for(let y=0;y<128;y++)for(let x=0;x<160;x++){
        const j=4*((Math.floor(n/12)*128+y)*1920+n%12*160+x)
        if(buf[j+3]&&buf[j]===240&&buf[j+1]===(i+2)*16)pixels++
      }
      assert(pixels>100,'wrong tile at '+n)
    }
    assert.equal((await sharp(castWebp).metadata()).pages,36)
  }
  console.log('PASS',cols+'x'+rows,'pose order')
}
