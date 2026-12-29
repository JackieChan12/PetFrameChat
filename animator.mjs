import {splitRear} from './arm.mjs'
import timing from './timeline.mjs'
import { controls, handTrack } from './motion.mjs'
import sharp from 'sharp'

const { sin, cos, PI, max, min, round, floor, hypot, atan2, pow } = Math
const TAU = PI * 2
const clamp = (v, a = 0, b = 1) => min(b, max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t) }
const easeOutBack = t => { t = clamp(t); const c1 = 1.65, c3 = c1 + 1; return 1 + c3 * pow(t - 1, 3) + c1 * pow(t - 1, 2) }

export function hexToRgb(hex, fallback = [56, 242, 255]) {
  if (typeof hex !== 'string') return fallback
  const m = hex.trim().match(/^#?([0-9a-f]{6})$/i)
  if (!m) return fallback
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/**
 * Clean chroma-key green background via border + interior-hole flood fill,
 * 2-pass green-fringe despill, and tiny dust speck removal (< 12 px).
 */
export function cleanCellAlpha(raw, w, h, preserveGreen = false) {
  const buf = Buffer.from(raw)
  if (!preserveGreen) {
    const isGreen = (r, g, b) => g > 1.15 * max(r, b) + 12 || (g > 145 && r < 105 && b < 105)
    const visited = new Uint8Array(w * h)
    const bg = new Uint8Array(w * h)
    const q = new Int32Array(w * h)
    let qTail = 0
    const push = (x, y) => {
      const idx = y * w + x
      if (visited[idx]) return
      const j = idx * 4
      if (buf[j + 3] < 128 || isGreen(buf[j], buf[j + 1], buf[j + 2])) {
        visited[idx] = 1; bg[idx] = 1; q[qTail++] = idx
      }
    }
    for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1) }
    for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y) }
    for (let i = 0; i < w * h; i++) {
      const j = i * 4
      if (!visited[i] && (buf[j + 3] < 40 || (buf[j + 1] > 180 && buf[j] < 92 && buf[j + 2] < 92))) {
        visited[i] = 1; bg[i] = 1; q[qTail++] = i
      }
    }
    let qHead = 0
    while (qHead < qTail) {
      const idx = q[qHead++]
      const x = idx % w, y = (idx - x) / w
      if (x > 0) push(x - 1, y)
      if (x + 1 < w) push(x + 1, y)
      if (y > 0) push(x, y - 1)
      if (y + 1 < h) push(x, y + 1)
    }
    for (let i = 0; i < w * h; i++) {
      if (bg[i]) buf.fill(0, i * 4, i * 4 + 4)
    }
    for (let pass = 0; pass < 2; pass++) {
      const newlyCleared = []
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x
          if (bg[i]) continue
          if (bg[i - 1] || bg[i + 1] || bg[i - w] || bg[i + w]) {
            const j = i * 4
            const r = buf[j], g = buf[j + 1], b = buf[j + 2]
            if (g > max(r, b) + 10) {
              if (g > 108 && r < 95 && b < 95) {
                buf.fill(0, j, j + 4)
                newlyCleared.push(i)
              } else {
                buf[j + 1] = min(g, max(r, b))
              }
            }
          }
        }
      }
      for (const i of newlyCleared) bg[i] = 1
    }
  }

  for (let i = 0; i < w * h; i++) {
    const j = i * 4
    if (buf[j + 3] < 128) buf.fill(0, j, j + 4)
    else buf[j + 3] = 255
  }
  const seen = new Uint8Array(w * h)
  const comp = new Int32Array(w * h)
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || buf[i * 4 + 3] === 0) continue
    let head = 0, tail = 0
    seen[i] = 1; comp[tail++] = i
    while (head < tail) {
      const cur = comp[head++]
      const cx = cur % w, cy = (cur - cx) / w
      if (cx > 0 && !seen[cur - 1] && buf[(cur - 1) * 4 + 3] > 0) { seen[cur - 1] = 1; comp[tail++] = cur - 1 }
      if (cx + 1 < w && !seen[cur + 1] && buf[(cur + 1) * 4 + 3] > 0) { seen[cur + 1] = 1; comp[tail++] = cur + 1 }
      if (cy > 0 && !seen[cur - w] && buf[(cur - w) * 4 + 3] > 0) { seen[cur - w] = 1; comp[tail++] = cur - w }
      if (cy + 1 < h && !seen[cur + w] && buf[(cur + w) * 4 + 3] > 0) { seen[cur + w] = 1; comp[tail++] = cur + w }
    }
    if (tail < 12) {
      for (let k = 0; k < tail; k++) buf.fill(0, comp[k] * 4, comp[k] * 4 + 4)
    }
  }
  return buf
}

export function detectGrid(width, height, explicitGrid) {
  if (explicitGrid != null) {
    if (!Array.isArray(explicitGrid) || explicitGrid.length!==2 || ![3,4].includes(explicitGrid[0]) || ![1,2].includes(explicitGrid[1])) throw Error('grid must be 3x1, 4x1, 3x2 or 4x2')
    return explicitGrid
  }
  const ratio = width / height
  if (ratio >= 3.6) return [4, 1]
  if (ratio >= 2.4) return [3, 1]
  if (ratio >= 1.72) return [4, 2]
  if (ratio >= 1.2) return [3, 2]
  return [3, 1]
}

/**
 * Automatically detect 13 anatomical landmarks from a normalized sprite silhouette:
 *  0: rearFoot      1: rearKnee
 *  2: frontFoot     3: frontKnee
 *  4: pelvis        5: chest
 *  6: head          7: headCrest
 *  8: frontShoulder 9: frontElbow   10: frontHand
 * 11: scarfMid     12: scarfTip
 */
function detectLandmarks(raw, FW, FH, anchorX, groundY, bodyH) {
  let minX = FW, maxX = 0, topY = FH
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      if (raw[(y * FW + x) * 4 + 3] > 0) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < topY) topY = y
      }
    }
  }

  // Detect actual planted rear & front foot X clusters near groundY (bottom 12px)
  let rearFootSum = 0, rearFootN = 0, frontFootSum = 0, frontFootN = 0
  for (let y = groundY - 12; y <= groundY; y++) {
    if (y < 0 || y >= FH) continue
    for (let x = minX; x <= maxX; x++) {
      if (raw[(y * FW + x) * 4 + 3] > 0) {
        if (x < anchorX - 2) { rearFootSum += x; rearFootN++ }
        else if (x > anchorX + 2) { frontFootSum += x; frontFootN++ }
      }
    }
  }
  const rearFootX = rearFootN > 4 ? rearFootSum / rearFootN : max(minX + 6, anchorX - 20)
  const frontFootX = frontFootN > 4 ? frontFootSum / frontFootN : min(maxX - 6, anchorX + 18)

  // Detect front-most hand/arm cluster strictly in chest/torso zone (below jaw/snout!)
  const armY0 = max(0, round(groundY - bodyH * 0.63))
  const armY1 = min(FH - 1, round(groundY - bodyH * 0.36))
  let bestArmX = anchorX + 12, armYAtMax = round(groundY - bodyH * 0.52)
  for (let y = armY0; y <= armY1; y++) {
    for (let x = maxX; x > anchorX + 6; x--) {
      if (raw[(y * FW + x) * 4 + 3] > 0) {
        if (x > bestArmX) { bestArmX = x; armYAtMax = y }
        break
      }
    }
  }
  const isFolded = (bestArmX - anchorX) < 23
  // Average Y around front-most arm tip
  let handYSum = 0, handYN = 0
  for (let y = armY0; y <= armY1; y++) {
    for (let x = max(anchorX + 10, bestArmX - 8); x <= bestArmX; x++) {
      if (raw[(y * FW + x) * 4 + 3] > 0) { handYSum += y; handYN++ }
    }
  }
  const handX = bestArmX - 3
  const handY = handYN > 0 ? handYSum / handYN : armYAtMax

  // Detect rear-most trailing appendage (scarf / tail / cape / wings) in mid-upper zone
  const trY0 = max(0, round(groundY - bodyH * 0.86))
  const trY1 = min(FH - 1, round(groundY - bodyH * 0.36))
  let minTrailX = anchorX - 14, trailY = round(groundY - bodyH * 0.56)
  for (let y = trY0; y <= trY1; y++) {
    for (let x = minX; x < anchorX - 8; x++) {
      if (raw[(y * FW + x) * 4 + 3] > 0) {
        if (x < minTrailX) { minTrailX = x; trailY = y }
        break
      }
    }
  }

  const shoulderX = anchorX + 8
  const shoulderY = groundY - bodyH * 0.59
  const neckBackX = anchorX - 7
  const neckBackY = groundY - bodyH * 0.64

  return [
    { x: rearFootX, y: groundY - 4, r2: 145 },                                   // 0: rearFoot
    { x: lerp(rearFootX, anchorX - 4, 0.45), y: groundY - bodyH * 0.24, r2: 180 }, // 1: rearKnee
    { x: frontFootX, y: groundY - 4, r2: 145 },                                  // 2: frontFoot
    { x: lerp(frontFootX, anchorX + 4, 0.38), y: groundY - bodyH * 0.25, r2: 180 },// 3: frontKnee
    { x: anchorX - 2, y: groundY - bodyH * 0.38, r2: 260 },                      // 4: pelvis
    { x: anchorX + 2, y: groundY - bodyH * 0.58, r2: 280 },                      // 5: chest
    { x: anchorX + 9, y: groundY - bodyH * 0.78, r2: 240 },                      // 6: head
    { x: anchorX + 3, y: topY + 6, r2: 190 },                                    // 7: headCrest
    { x: shoulderX, y: shoulderY, r2: 180 },                                     // 8: frontShoulder
    { x: lerp(shoulderX, handX, 0.52), y: lerp(shoulderY, handY, 0.52), r2: 155 }, // 9: frontElbow
    { x: handX, y: handY, r2: 150 },                                             // 10: frontHand
    { x: lerp(neckBackX, minTrailX, 0.52), y: lerp(neckBackY, trailY, 0.52), r2: 175 }, // 11: scarfMid
    { x: minTrailX + 3, y: trailY, r2: 175 }                                     // 12: scarfTip
  ]
}

export async function extractNormalizedPoses(srcBuffer, config = {}) {
  const meta = await sharp(srcBuffer).metadata()
  const { width, height } = meta
  const [cols, rows] = detectGrid(width, height, config.grid)
  const cellW = floor(width / cols)
  const cellH = floor(height / rows)
  const totalCells = cols * rows

  const rgba=await sharp(srcBuffer).toColourspace('srgb').ensureAlpha().raw().toBuffer()
  const rawCells = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const raw = Buffer.alloc(cellW*cellH*4)
      for(let y=0;y<cellH;y++){
        const off=((r*cellH+y)*width+c*cellW)*4
        rgba.copy(raw,y*cellW*4,off,off+cellW*4)
      }
      const cleaned = cleanCellAlpha(raw, cellW, cellH, !!config.preserveGreen)
      let l = cellW, rt = -1, t = cellH, b = -1
      for (let y = 0; y < cellH; y++) {
        for (let x = 0; x < cellW; x++) {
          if (cleaned[(y * cellW + x) * 4 + 3] > 0) {
            if (x < l) l = x
            if (x > rt) rt = x
            if (y < t) t = y
            if (y > b) b = y
          }
        }
      }
      if (rt <= l || b <= t) throw new Error(`Missing pose at cell (${c}, ${r}) [grid ${cols}x${rows}]`)
      const bw = rt - l + 1, bh = b - t + 1
      const legTop = t + floor(bh * 0.62)
      let sumX = 0, countX = 0
      for (let y = legTop; y <= b; y++) {
        for (let x = l; x <= rt; x++) {
          if (cleaned[(y * cellW + x) * 4 + 3] > 0) { sumX += (x - l); countX++ }
        }
      }
      const stanceRelX = countX > 0 ? sumX / countX : bw * 0.5
      rawCells.push({ cleaned, box: { left: l, top: t, width: bw, height: bh }, stanceRelX })
    }
  }

  const FW = 160, FH = 128, GROUND_Y = 122, ANCHOR_X = 76
  const scale = min(...rawCells.flatMap(c => [108 / c.box.width, 88 / c.box.height]))

  const poses = []
  for (const cell of rawCells) {
    const W = max(1, round(cell.box.width * scale))
    const H = max(1, round(cell.box.height * scale))
    const scaled = await sharp(cell.cleaned, { raw: { width: cellW, height: cellH, channels: 4 } })
      .extract(cell.box)
      .resize(W, H, { fit: 'fill', kernel: 'nearest' })
      .raw()
      .toBuffer()

    const stanceX = round(cell.stanceRelX * scale)
    const placeLeft = clamp(ANCHOR_X - stanceX, 6, FW - W - 6)
    const placeTop = max(2, GROUND_Y - H)

    const canvas = Buffer.alloc(FW * FH * 4)
    for (let y = 0; y < H; y++) {
      const dy = placeTop + y
      if (dy < 0 || dy >= FH) continue
      for (let x = 0; x < W; x++) {
        const dx = placeLeft + x
        if (dx < 0 || dx >= FW) continue
        const si = (y * W + x) * 4
        if (scaled[si + 3] > 128) {
          const di = (dy * FW + dx) * 4
          canvas[di] = scaled[si]; canvas[di + 1] = scaled[si + 1]; canvas[di + 2] = scaled[si + 2]; canvas[di + 3] = 255
        }
      }
    }
    const restJoints = detectLandmarks(canvas, FW, FH, ANCHOR_X, GROUND_Y, H)
    const isFolded = (restJoints[10].x - ANCHOR_X) < 21
    poses.push({ raw: canvas, bodyH: H, anchorX: ANCHOR_X, groundY: GROUND_Y, restJoints, isFolded })
  }

  // Optional cell markers are offsets from the floor pivot on the normalized tile.
  poses.forEach((p,i)=>{
    const grip=config.grips?.[i]
    if(grip!=null){
      if(!Array.isArray(grip)||grip.length!==2||!grip.every(Number.isFinite)) throw Error('Invalid grip in cell '+(i+1))
      p.grip=[ANCHOR_X+grip[0],GROUND_Y+grip[1]]
    }
  })
  // idle A / idle B / wind-up / charge / coil / strike / follow / recover
  const order={3:[0,0,0,1,1,2,2,0],4:[0,0,1,2,2,3,3,1],6:[0,0,1,3,4,5,5,2],8:[0,1,2,3,4,5,6,7]}
  const K=order[totalCells].map(i=>poses[i])
  K.seal=totalCells===6?poses[2]:K[2]
  return { K, cols, rows, totalCells, FW, FH, GROUND_Y, ANCHOR_X }
}

function rotatePt(px, py, ox, oy, ang, scaleLen = 1) {
  const dx = (px - ox) * scaleLen, dy = (py - oy) * scaleLen
  const c = cos(ang), s = sin(ang)
  return [ox + c * dx - s * dy, oy + s * dx + c * dy]
}

/**
 * Compute posed 13-joint skeleton from high-level combat animation channels:
 * - hipDx, hipDy: pelvis weight shift & crouch drop
 * - torsoRot: spine lean angle (radians, + = lean forward right, - = coil back left)
 * - headRot: independent head pitch/stabilization relative to chest
 * - armRot: front arm swing angle around shoulder (radians)
 * - elbowBend: extra forearm bend around elbow (radians)
 * - armScale: foreshortening / reach extension along arm (e.g. 0.85..1.18)
 * - frontStepX, frontLiftY: stepping front foot kinematics!
 * - rearSlideX, rearLiftY: rear foot pivot/push-off
 * - scarfWavePhase, scarfAmp, scarfPitch: 2-link dynamic ribbon kinematics!
 */
function solveSkeleton(rest, ctrl) {
  const {
    hipDx = 0,
    hipDy = 0,
    torsoRot = 0,
    headRot = 0,
    armRot = 0,
    elbowBend = 0,
    armScale = 1,
    frontStepX = 0,
    frontLiftY = 0,
    rearSlideX = 0,
    rearLiftY = 0,
    scarfPhase = 0,
    scarfAmp = 4,
    scarfPitch = 0
  } = ctrl

  const R = rest
  const P = R.map(j => ({ x: j.x, y: j.y, rot: 0, r2: j.r2 }))

  // 1. Pelvis & Torso spine chain
  P[4].x = R[4].x + hipDx
  P[4].y = R[4].y + hipDy
  P[4].rot = torsoRot * 0.45

  const [cx, cy] = rotatePt(R[5].x + hipDx, R[5].y + hipDy, P[4].x, P[4].y, torsoRot)
  P[5].x = cx; P[5].y = cy; P[5].rot = torsoRot

  // 2. Head & Head Crest (pivoting on chest with head stabilization!)
  const totalHeadRot = torsoRot + headRot
  const [hx, hy] = rotatePt(R[6].x + hipDx, R[6].y + hipDy, P[4].x, P[4].y, torsoRot)
  const [hx2, hy2] = rotatePt(hx, hy, cx, cy, headRot)
  P[6].x = hx2; P[6].y = hy2; P[6].rot = totalHeadRot

  const [crx, cry] = rotatePt(R[7].x + hipDx, R[7].y + hipDy, P[4].x, P[4].y, torsoRot)
  const [crx2, cry2] = rotatePt(crx, cry, cx, cy, headRot + 0.06 * sin(scarfPhase - 0.7))
  P[7].x = crx2; P[7].y = cry2; P[7].rot = totalHeadRot

  // 3. Planted Rear Leg (0: rearFoot, 1: rearKnee) + 2-bone knee bend
  P[0].x = R[0].x + rearSlideX
  P[0].y = R[0].y + rearLiftY
  P[0].rot = 0
  // Knee bends naturally outward/forward when hip drops or shifts
  P[1].x = lerp(P[0].x, P[4].x, 0.48) - hipDy * 0.22
  P[1].y = lerp(P[0].y, P[4].y, 0.48) + hipDy * 0.15
  P[1].rot = atan2(P[0].y - P[1].y, P[0].x - P[1].x) - atan2(R[0].y - R[1].y, R[0].x - R[1].x)

  // 4. Stepping Front Leg (2: frontFoot, 3: frontKnee)
  P[2].x = R[2].x + frontStepX
  P[2].y = R[2].y + frontLiftY
  P[2].rot = frontLiftY < -2 ? -0.18 : 0
  // Front knee lifts higher when stepping and bends forward over front foot on lunge!
  P[3].x = lerp(P[4].x, P[2].x, 0.56) + max(0, hipDy) * 0.32 + max(0, frontStepX) * 0.18
  P[3].y = lerp(P[4].y, P[2].y, 0.48) + frontLiftY * 0.65 - max(0, -frontLiftY) * 0.25
  P[3].rot = atan2(P[2].y - P[3].y, P[2].x - P[3].x) - atan2(R[2].y - R[3].y, R[2].x - R[3].x)

  // 5. Articulated Front Action Arm (8: shoulder, 9: elbow, 10: hand)
  const [shx, shy] = rotatePt(R[8].x + hipDx, R[8].y + hipDy, P[4].x, P[4].y, torsoRot)
  P[8].x = shx; P[8].y = shy; P[8].rot = torsoRot + armRot * 0.35

  const upperDx = R[9].x - R[8].x, upperDy = R[9].y - R[8].y
  const foreDx = R[10].x - R[9].x, foreDy = R[10].y - R[9].y
  const a1 = torsoRot + armRot
  const [elx, ely] = rotatePt(shx + upperDx, shy + upperDy, shx, shy, a1, armScale)
  P[9].x = elx; P[9].y = ely; P[9].rot = a1 + elbowBend * 0.5

  const a2 = a1 + elbowBend
  const [hdx, hdy] = rotatePt(elx + foreDx, ely + foreDy, elx, ely, a2, armScale)
  P[10].x = hdx; P[10].y = hdy; P[10].rot = a2

  // 6. 2-Link Dynamic Trailing Scarf / Ribbon / Back Fins (11: scarfMid, 12: scarfTip)
  const [nbx, nby] = rotatePt(R[5].x - 9 + hipDx, R[5].y - 3 + hipDy, P[4].x, P[4].y, torsoRot)
  const restMidDx = R[11].x - (R[5].x - 9), restMidDy = R[11].y - (R[5].y - 3)
  const restTipDx = R[12].x - R[11].x, restTipDy = R[12].y - R[11].y

  const w1 = scarfPitch + (scarfAmp / 22) * sin(scarfPhase)
  const w2 = scarfPitch * 1.25 + (scarfAmp / 15) * sin(scarfPhase - 1.35)
  const [smx, smy] = rotatePt(nbx + restMidDx, nby + restMidDy, nbx, nby, w1)
  P[11].x = smx; P[11].y = smy; P[11].rot = w1

  const [stx, sty] = rotatePt(smx + restTipDx, smy + restTipDy, smx, smy, w2)
  P[12].x = stx; P[12].y = sty; P[12].rot = w2

  return P
}

/**
 * Inverse Linear Blend Skinning (Inverse LBS) with exact-palette nearest-opaque lookup:
 * Rotates arms, steps legs, tilts head, and waves scarf with ZERO holes and ZERO color blur!
 */
function renderSkinnedPose(pose, ctrl, FW, FH) {
  const { raw, restJoints } = pose
  const posed = solveSkeleton(restJoints, ctrl)
  const NB = restJoints.length
  const out = Buffer.alloc(FW * FH * 4)

  const rx = new Float32Array(NB), ry = new Float32Array(NB)
  const px = new Float32Array(NB), py = new Float32Array(NB)
  const cosN = new Float32Array(NB), sinN = new Float32Array(NB), r2 = new Float32Array(NB)
  const invScale = new Float32Array(NB)

  const armScale = ctrl.armScale || 1
  for (let j = 0; j < NB; j++) {
    rx[j] = restJoints[j].x; ry[j] = restJoints[j].y
    px[j] = posed[j].x; py[j] = posed[j].y
    cosN[j] = cos(-posed[j].rot); sinN[j] = sin(-posed[j].rot)
    r2[j] = posed[j].r2
    invScale[j] = (j === 9 || j === 10) ? (1 / armScale) : 1
  }

  // Bounding box of posed skeleton (+42px margin) to skip empty sky pixels fast
  let bx0 = FW, bx1 = 0, by0 = FH, by1 = 0
  for (let j = 0; j < NB; j++) {
    if (px[j] < bx0) bx0 = px[j]
    if (px[j] > bx1) bx1 = px[j]
    if (py[j] < by0) by0 = py[j]
    if (py[j] > by1) by1 = py[j]
  }
  const xStart = max(0, floor(bx0 - 44)), xEnd = min(FW - 1, round(bx1 + 44))
  const yStart = max(0, floor(by0 - 44)), yEnd = min(FH - 1, round(by1 + 20))

  const [gx,gy]=pose.grip || [rx[10],ry[10]]
  let distance=Infinity,grip=[px[10],py[10]]
  const wArr = new Float32Array(NB)
  for (let y = yStart; y <= yEnd; y++) {
    for (let x = xStart; x <= xEnd; x++) {
      let wSum = 0
      for (let j = 0; j < NB; j++) {
        const dx = x - px[j], dy = y - py[j]
        const d2 = dx * dx + dy * dy + r2[j]
        const w = 1 / (d2 * d2)
        wArr[j] = w
        wSum += w
      }
      let srcX = 0, srcY = 0
      const invW = 1 / wSum
      for (let j = 0; j < NB; j++) {
        const w = wArr[j] * invW
        const dx = (x - px[j]) * invScale[j]
        const dy = (y - py[j]) * invScale[j]
        srcX += w * (rx[j] + cosN[j] * dx - sinN[j] * dy)
        srcY += w * (ry[j] + sinN[j] * dx + cosN[j] * dy)
      }

      const d=(srcX-gx)**2+(srcY-gy)**2
      if(d<distance){distance=d;grip=[x,y]}
      const ix = round(srcX), iy = round(srcY)
      if (ix < 0 || ix >= FW || iy < 0 || iy >= FH) continue
      let si = (iy * FW + ix) * 4
      // Sub-pixel seam guard: if rounded texel is transparent on a steep rotated edge, check closest fractional neighbor
      if (raw[si + 3] <= 128) {
        const altX = srcX > ix ? min(FW - 1, ix + 1) : max(0, ix - 1)
        const altSi = (iy * FW + altX) * 4
        if (raw[altSi + 3] > 128 && Math.abs(srcX - altX) < 0.62) si = altSi
        else continue
      }

      const di = (y * FW + x) * 4
      out[di] = raw[si]
      out[di + 1] = raw[si + 1]
      out[di + 2] = raw[si + 2]
      out[di + 3] = 255
    }
  }

  return { buf: out, posed, grip }
}

/**
 * Draw crisp pixel-art curved arm-swing slash arc + afterimage + sparks
 */
function decorateActionFrame(frameBuf, prevBuf, posed, opts, FW, FH) {
  const {
    smearDx = 0,
    swingArc = null, // { startAng, endAng, radius, thickness } around shoulder posed[8]
    tint = [56, 242, 255],
    accent = [255, 59, 107],
    core = [224, 251, 255],
    sparks = [],
    speedLines = 0,
    rimGlow = 0,
    frameIdx = 0
  } = opts

  const out = Buffer.from(frameBuf)

  // 1. Checkerboard retro pixel afterimage on fast lunges
  if (prevBuf && Math.abs(smearDx) >= 3) {
    const shift = round(-smearDx * 0.65)
    for (let y = 0; y < FH; y++) {
      for (let x = 0; x < FW; x++) {
        const di = (y * FW + x) * 4
        if (out[di + 3] > 0) continue
        const sx = x - shift
        if (sx < 0 || sx >= FW) continue
        const si = (y * FW + sx) * 4
        if (prevBuf[si + 3] > 0 && ((x + y + frameIdx) & 1) === 0) {
          out[di] = round(lerp(prevBuf[si], tint[0], 0.72))
          out[di + 1] = round(lerp(prevBuf[si + 1], tint[1], 0.72))
          out[di + 2] = round(lerp(prevBuf[si + 2], tint[2], 0.72))
          out[di + 3] = 110
        }
      }
    }
  }

  // 2. Curved crescent pixel swing-arc tracing the throwing hand's whip path!
  if (swingArc && posed?.[8]) {
    const ox = posed[8].x, oy = posed[8].y
    const { a0, a1, r, thick = 4 } = swingArc
    const steps = 42
    for (let s = 0; s <= steps; s++) {
      const u = s / steps
      const a = lerp(a0, a1, u)
      const w = thick * sin(PI * pow(u, 0.75))
      for (let dr = -floor(w); dr <= floor(w); dr++) {
        const px = round(ox + (r + dr) * cos(a))
        const py = round(oy + (r + dr) * sin(a))
        if (px < 0 || px >= FW || py < 0 || py >= FH) continue
        const di = (py * FW + px) * 4
        const col = Math.abs(dr) <= 1 && u > 0.45 ? core : tint
        // Draw wind-whip crescent cleanly BEHIND the hand/arm so fingers remain 100% crisp!
        if (out[di + 3] === 0) {
          out[di] = col[0]; out[di + 1] = col[1]; out[di + 2] = col[2]; out[di + 3] = 240
        }
      }
    }
  }

  // 3. Speed lines on lunge
  if (speedLines > 0) {
    const rows = [46, 60, 74, 88, 102]
    for (let k = 0; k < speedLines; k++) {
      const ry = rows[(k + frameIdx) % rows.length]
      const len = 14 + ((k * 11 + frameIdx * 5) % 16)
      const xStart = 12 + ((k * 17 + frameIdx * 9) % 34)
      const col = k % 2 === 0 ? core : tint
      for (let x = xStart; x < min(FW - 4, xStart + len); x++) {
        const di = (ry * FW + x) * 4
        if (out[di + 3] === 0) {
          out[di] = col[0]; out[di + 1] = col[1]; out[di + 2] = col[2]; out[di + 3] = 235
        }
      }
    }
  }

  // 4. Rim energy sparks
  if (rimGlow > 0) {
    for (let y = 2; y < FH - 6; y++) {
      for (let x = 2; x < FW - 2; x++) {
        const di = (y * FW + x) * 4
        if (out[di + 3] > 0) continue
        const adj =
          frameBuf[(y * FW + x - 1) * 4 + 3] > 0 ||
          frameBuf[(y * FW + x + 1) * 4 + 3] > 0 ||
          frameBuf[((y - 1) * FW + x) * 4 + 3] > 0
        if (adj && ((x * 3 + y * 5 + frameIdx * 2) % 8) < rimGlow) {
          const col = ((x + y) & 1) ? tint : core
          out[di] = col[0]; out[di + 1] = col[1]; out[di + 2] = col[2]; out[di + 3] = 235
        }
      }
    }
  }

  // 5. Standalone WebP pixel sparks
  for (const sp of sparks) {
    const px = round(sp.x), py = round(sp.y)
    const col = sp.color || tint
    const pts = sp.size > 1 ? [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]] : [[0, 0], [1, 0], [0, 1]]
    for (const [ox, oy] of pts) {
      const xx = px + ox, yy = py + oy
      if (xx < 0 || xx >= FW || yy < 0 || yy >= FH) continue
      const di = (yy * FW + xx) * 4
      const c = (ox === 0 && oy === 0) ? core : col
      out[di] = c[0]; out[di + 1] = c[1]; out[di + 2] = c[2]; out[di + 3] = 255
    }
  }

  return out
}

export async function buildCharacterAnimations(srcBuffer, config) {
  const { K, cols, rows, totalCells, FW, FH, GROUND_Y, ANCHOR_X } = await extractNormalizedPoses(srcBuffer, config)
  const secondary = hexToRgb(config.secondary, [56, 242, 255])
  const accent = hexToRgb(config.accent, [255, 59, 107])
  const core = hexToRgb(config.core, [224, 251, 255])

  const atlasFrames = []
  const standaloneFrames = []
  const rear=config.rearArm&&K[4]!==K[3]?splitRear(K[4],config.rearArm,FW,FH):null
  const samples=[]
  let prevRaw = null
  for (let f = 0; f < 96; f++) {
    const {pose,ctrl}=controls(f,K,totalCells)
    const {buf:skinned,posed,grip}=renderSkinnedPose(pose,ctrl,FW,FH)
    const current=rear&&pose===K[4]?rear(f,skinned,posed):grip
    samples.push([current[0]-ANCHOR_X,current[1]-GROUND_Y])
    const fast=f>=68&&f<=71
    const smearDx=fast&&f>=69?5:0, speedLines=fast?2:0
    const swingArc=fast?{a0:-1.35,a1:ctrl.armRot+.06,r:max(20,hypot(posed[10].x-posed[8].x,posed[10].y-posed[8].y)),thick:2.1}:null
    const rimGlow=fast?2:0
    const sparks=[]
    if(f>=36&&f<60)for(let k=0;k<3;k++){
      const a=TAU*((f-36)/24+k/3)
      sparks.push({x:grip[0]+20*cos(a),y:grip[1]+13*sin(a),color:k?secondary:core,size:1})
    }
    if(f>=71&&f<=75)for(let k=0;k<3;k++){
      sparks.push({x:grip[0]+(f-71)*4,y:grip[1]+(k-1)*(f-70)*2,color:k?secondary:core,size:1})
    }
    const atlasTile = decorateActionFrame(
      skinned,
      prevRaw,
      posed,
      { smearDx, swingArc, tint: secondary, accent, core, sparks: [], speedLines, rimGlow: rimGlow > 1 ? 1 : 0, frameIdx: f },
      FW,
      FH
    )
    const standaloneTile = decorateActionFrame(
      skinned,
      prevRaw,
      posed,
      { smearDx, swingArc, tint: secondary, accent, core, sparks, speedLines, rimGlow, frameIdx: f },
      FW,
      FH
    )
    prevRaw = skinned
    atlasFrames.push(atlasTile)
    standaloneFrames.push(standaloneTile)
  }

  const encodeAnim = async (slice, delayMs) =>
    sharp(Buffer.concat(slice), { raw: { width: FW, height: FH * slice.length, pageHeight: FH, channels: 4 } })
      .webp({ lossless: true, loop: Array.isArray(delayMs)?1:0, delay: Array.isArray(delayMs)?delayMs:Array(slice.length).fill(delayMs) })
      .toBuffer()

  const idleWebp = await encodeAnim(standaloneFrames.slice(0, 24), 42)
  const chargeWebp = await encodeAnim(standaloneFrames.slice(36, 60), 38)
  const castWebp = await encodeAnim(standaloneFrames.slice(60, 96), timing.delays)

  const ACOLS = 12, AROWS = 8
  const atlasRaw = Buffer.alloc(FW * ACOLS * FH * AROWS * 4)
  for (let i = 0; i < 96; i++) {
    const col = i % ACOLS, row = floor(i / ACOLS)
    const tile = atlasFrames[i]
    for (let y = 0; y < FH; y++) {
      const srcOff = y * FW * 4
      const dstOff = ((row * FH + y) * FW * ACOLS + col * FW) * 4
      tile.copy(atlasRaw, dstOff, srcOff, srcOff + FW * 4)
    }
  }
  const atlasWebp = await sharp(atlasRaw, { raw: { width: FW * ACOLS, height: FH * AROWS, channels: 4 } })
    .webp({ lossless: true, effort: 4 })
    .toBuffer()

  return {
    idleWebp,
    chargeWebp,
    castWebp,
    atlasWebp,
    meta: {
      cols,
      rows,
      totalCells,
      frameW: FW,
      frameH: FH,
      groundY: GROUND_Y,
      anchorX: ANCHOR_X,
      atlasCols: ACOLS,
      totalFrames: 96,
      counts: { idle: 24, charge: 24, cast: 36 },
      handTrack: handTrack(samples,!!rear),
      releaseFrame: timing.release, castMs: timing.duration, schema: 5
    }
  }
}
