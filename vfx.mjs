import sharp from 'sharp'

const { sin, cos, PI, atan2, pow, min, max, round, floor } = Math
const T = PI * 2
const sat = v => min(1, max(0, v))
const sm = v => { v = sat(v); return v * v * (3 - 2 * v) }
const f = v => Number(v.toFixed(2))
const pt = v => v.map(f).join(' ')

const svgBuf = (w, h, W, H, body, x = 0, y = 0) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${W} ${H}" preserveAspectRatio="none">${body}</svg>`
  )

const path = (d, c, w = 0, alpha = 1) =>
  `<path d="${d}" opacity="${f(alpha)}" fill="${w ? 'none' : c}" stroke="${w ? c : 'none'}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round"/>`

const wrap = (s, a) => `<g opacity="${f(sat(a))}">${s}</g>`
const at = (x, y, rRad, sx, sy, v) =>
  `<g transform="translate(${f(x)} ${f(y)}) rotate(${f((rRad * 180) / PI)}) scale(${f(sx)} ${f(sy)})">${v}</g>`
const ellipse = (x, y, rx, ry, color, alpha = 1) =>
  `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${color}" opacity="${f(alpha)}"/>`

function makeDefs(config) {
  const pri = config.primary || '#1e90ff'
  const sec = config.secondary || '#38f2ff'
  const cor = config.core || '#e6ffff'
  return `<defs>
<linearGradient id="stream" x1="0" y1="0" x2=".15" y2="1">
  <stop offset="0" stop-color="${cor}"/>
  <stop offset=".20" stop-color="${sec}"/>
  <stop offset=".52" stop-color="${pri}"/>
  <stop offset=".82" stop-color="${sec}"/>
  <stop offset="1" stop-color="${cor}"/>
</linearGradient>
<linearGradient id="bladeGrad" x1="0" y1="1" x2="0" y2="0">
  <stop offset="0" stop-color="${pri}"/>
  <stop offset=".45" stop-color="${sec}"/>
  <stop offset=".88" stop-color="${cor}"/>
  <stop offset="1" stop-color="#ffffff"/>
</linearGradient>
<radialGradient id="glow">
  <stop offset="0" stop-color="${sec}" stop-opacity=".62"/>
  <stop offset=".55" stop-color="${pri}" stop-opacity=".26"/>
  <stop offset="1" stop-color="${pri}" stop-opacity="0"/>
</radialGradient>
<radialGradient id="drop" cx=".38" cy=".68" r=".78">
  <stop offset="0" stop-color="#ffffff"/>
  <stop offset=".42" stop-color="${sec}"/>
  <stop offset=".78" stop-color="${pri}"/>
  <stop offset="1" stop-color="${cor}"/>
</radialGradient>
<radialGradient id="hub">
  <stop offset="0" stop-color="#ffffff"/>
  <stop offset=".36" stop-color="${cor}"/>
  <stop offset=".74" stop-color="${sec}"/>
  <stop offset=".94" stop-color="${pri}"/>
  <stop offset="1" stop-color="${cor}"/>
</radialGradient>
</defs>`
}

function droplet(x, y, r, a = 0, stretch = 1.35, cor = '#e6ffff') {
  if (r < 0.7) return ''
  if (r < 2.6) return ellipse(x, y, r, r * 0.92, cor)
  return at(
    x,
    y,
    a,
    r,
    r,
    `<path fill="url(#drop)" d="M-${f(stretch * 1.42)} 0 Q0 -1.85 .82 -.62 A1 1 0 0 1 .82 .62 Q0 1.78 -${f(stretch * 1.42)} 0Z"/><ellipse cx=".2" cy="-.46" rx=".45" ry=".2" fill="#fff"/>`
  )
}

function jet(fn, width, count, phase, opacity = 1, sec = '#38f2ff', cor = '#f0ffff') {
  const P = [], U = [], D = [], H = [], C = []
  for (let j = 0; j <= count; j++) P.push(fn(j / count))
  for (let j = 0; j <= count; j++) {
    const u = j / count
    const p = P[j], p1 = P[max(0, j - 1)], p2 = P[min(count, j + 1)]
    const a = atan2(p2[1] - p1[1], p2[0] - p1[0])
    const w = width * (0.06 + pow(sin(u * PI), 0.62)) * (0.88 + 0.18 * sin(u * 18 + phase) + 0.09 * sin(u * 35 - phase))
    const o = k => pt([p[0] + sin(a) * w * k, p[1] - cos(a) * w * k])
    U.push(o(1)); D.push(o(-1))
    H.push(o(0.42 + 0.24 * sin(phase + u * 24)))
    C.push(o(-0.68))
  }
  const build = arr => 'M' + arr.join('L')
  return wrap(
    path(build(U) + 'L' + D.reverse().join('L') + 'Z', 'url(#stream)') +
      path(build(U), cor, 1.7) +
      path(build(C), sec, 1.4) +
      path(build(H.slice(2, -2)), '#ffffff', width * 0.24, 0.92),
    opacity
  )
}

/**
 * Faceted, high-contrast Ash-Greninja Giant Water Shuriken blade with animated internal caustics
 */
function shurikenBlade(phase, pri, sec, cor) {
  let v =
    // Outer deep hydro contrast rim so blade silhouette reads razor-sharp on any background
    path('M-37 -29 Q-28 -96 -14 -162 Q-5 -216 0 -224 Q6 -216 18 -148 Q31 -86 35 -29Z', '#092b5a', 0, 0.72) +
    // Main crystalline blade body
    path('M-33 -31 Q-24 -94 -12 -156 Q-5 -208 0 -216 Q8 -210 17 -138 Q28 -80 31 -30Z', 'url(#bladeGrad)') +
    // Bright leading facet
    path('M-32 -31 Q-22 -106 -6 -184 L1 -204 Q-1 -116 9 -37Z', cor, 0, 0.88) +
    // Deep ocean trailing facet for 3D diamond bevel!
    path('M1 -38 Q15 -114 0 -206 Q20 -136 29 -32Z', pri, 0, 0.75) +
    // Crisp glowing blade edge
    path('M-33 -31 Q-24 -94 -12 -156 Q-5 -208 0 -216 Q8 -210 17 -138 Q28 -80 31 -30', '#ffffff', 3.2, 0.94)

  // Advected liquid caustic bands travelling up the blade
  for (let j = 0; j < 6; j++) {
    const u = (j / 6 + phase / T + 2) % 1
    const y = -44 - 150 * u
    const w = (212 + y) * 0.155
    const h = 4 + 10 * pow(sin(j * 6.2 + phase), 2)
    v += path(
      `M${f(-w)} ${f(y)} q${f(w)} ${f(-h)} ${f(w * 1.8)} ${f(-h * 0.76)} l-3 -5 Q0 ${f(y - h - 8)} ${f(-w)} ${f(y)}`,
      '#ffffff',
      0,
      0.25 + 0.36 * sin(PI * u)
    )
  }
  // Sharp inner specular spine
  v += path('M-21 -76 Q-12 -154 -2 -196 L-8 -118Z', '#ffffff', 0, 0.92)
  return v
}

function renderStar(spinAngle, phase, x, y, size, cfg, tiltY = 0.84) {
  if (size < 0.01) return ''
  const pri = cfg.primary || '#1e90ff'
  const sec = cfg.secondary || '#38f2ff'
  const cor = cfg.core || '#e6ffff'

  let v = ellipse(0, 0, 258, 226, 'url(#glow)')
  let fan = ''

  // 4 razor diamond hydro blades
  for (let j = 0; j < 4; j++) {
    fan += at(0, 0, (j * PI) / 2, 1, 1, shurikenBlade(phase + (j % 2) * PI, pri, sec, cor))
  }

  // Glowing central vortex hub + spinning inner crescents (NO ugly red button!)
  fan +=
    ellipse(0, 0, 56, 56, 'url(#hub)') +
    path('M-54 -9 Q-51 -46 -12 -53 M31 39 Q54 24 54 4', '#ffffff', 4.2, 0.95)
  for (let j = 0; j < 3; j++) {
    const ang = phase * 1.3 + (j * T) / 3
    fan += at(0, 0, ang, 1, 1, path('M-6 -2 Q-42 -4 -31 -35 Q-34 -11 -6 -2Z', '#ffffff', 0, 0.9))
  }

  // 4 peripheral curved water-jet streamers peeling off blade tips + orbiting teardrop droplets
  for (let j = 0; j < 4; j++) {
    const ang = (j * PI) / 2
    const arc = p => {
      const r = 194 + 9 * sin(phase + 7 * p + j * PI) + 4 * cos(13 * p - phase) + 6 * p
      const b = ang - 0.06 - p * 1.08
      return [r * sin(b), -r * cos(b)]
    }
    fan +=
      jet(arc, 7.2, 22, phase + j * PI, 0.9, sec, cor) +
      jet(
        p => {
          const [ax, ay] = arc(p * 0.78)
          return [ax * (0.96 + 0.12 * p), ay * (0.96 + 0.12 * p)]
        },
        2.6,
        20,
        phase,
        0.84,
        sec,
        cor
      )
    for (let k = 0; k < 16; k++) {
      const p = (k * 0.618 + phase / T + 8) % 1
      const b = ang - p * 1.34
      const r = 186 + 48 * p + 12 * cos(k * 3.31 + phase)
      fan += droplet(r * sin(b), -r * cos(b), (2.2 + (k % 5)) * sin(p * PI), b + PI, 1.45, cor)
    }
  }

  v += at(0, 0, 0, 1, tiltY, at(0, 0, spinAngle, 1, 1, fan))
  return at(x, y, 0, size, size, v)
}

/**
 * Build 48-frame pre-rendered high-detail VFX Atlas (`assets/<id>/fx.webp`):
 * - Tiles 0..5   (6f) : Converging 3-stream Hydro Spiral Gather + igniting star (Wind-up -> Charge)
 * - Tiles 6..17  (12f): Full Charge Seamless Spinning Water Shuriken Loop
 * - Tiles 18..31 (14f): High-Speed Flying Shuriken + 8-Stream Turbulent Hydro Wake & Teardrop Spray!
 * - Tiles 32..47 (16f): Sculptural 30-Jet Hydro Detonation & Gravity Droplet Splash!
 *
 * Tile size: 220 x 176 (8 cols x 6 rows = 1760 x 1056 WebP, ~260 KB!)
 */
export async function buildVfxAtlas(config) {
  const TW = 220, TH = 176, COLS = 8, ROWS = 6
  const defs = makeDefs(config)
  const sec = config.secondary || '#38f2ff'
  const cor = config.core || '#e6ffff'

  // ViewBox: 880 x 704, center of shuriken/impact at (140, 0) for flight tiles so 560px wake trails to the left!
  const tasks = Array.from({ length: 48 }, (_, idx) => async () => {
    let body = ''

    if (idx < 6) {
      // === 0..5: CONVERGING SPIRAL GATHER & BIRTH OF SHURIKEN ===
      const u = (idx + 0.5) / 6
      const phase = u * T * 1.2
      for (let j = 0; j < 3; j++) {
        const spiral = s => {
          const r = (1 - s) * 210 + 18 + 18 * cos(s * 7 + phase)
          const q = T * (j / 3 + u * 0.9 - s * 1.05)
          return [r * cos(q), r * sin(q) * 0.68 - (1 - s) * 22]
        }
        body += jet(spiral, 8.5 + j * 1.2, 34, phase + j, 0.9 * sin(PI * pow(u, 0.65)), sec, cor)
        for (let i = 0; i < 12; i++) {
          const p = (i * 0.618 + u * 1.2) % 1
          const [dx, dy] = spiral(p)
          body += droplet(dx + sin(i * 37) * 22, dy + cos(i * 13) * 18, 4.8 * sin(p * PI), qAngle(dx, dy), 1.6, cor)
        }
      }
      const grow = sm((u - 0.18) / 0.82) * 0.88
      body += renderStar(PI / 4 + u * PI * 1.4, phase * 1.6, 0, 0, grow, config, 0.84)
      return sharp(svgBuf(TW, TH, 720, 576, defs + body, -360, -288)).ensureAlpha().raw().toBuffer()
    }

    if (idx < 18) {
      // === 6..17: 12-FRAME SEAMLESS SPINNING CHARGE SHURIKEN LOOP ===
      const k = idx - 6
      const u = k / 12
      // 4-fold symmetric star: rotating by PI/2 * 2 = PI over 12 frames with phase T*u loops 100% seamlessly!
      const spin = PI / 4 + u * PI
      const phase = u * T
      body += renderStar(spin, phase, 0, 0, 0.94, config, 0.84)
      return sharp(svgBuf(TW, TH, 720, 576, defs + body, -360, -288)).ensureAlpha().raw().toBuffer()
    }

    if (idx < 32) {
      // === 18..31: 14-FRAME HIGH-SPEED FLYING SHURIKEN + 8-STREAM TURBULENT HYDRO WAKE ===
      const k = idx - 18
      const u = k / 14
      const wakeGrow = sm(min(1, (u + 0.18) * 2.4))
      const wakeLen = 390 * wakeGrow
      const phase = u * T * 2.0

      // 8 intertwined turbulent water jets + 180+ teardrop spray droplets trailing left (-X)
      for (let i = 0; i < 8; i++) {
        const p = i * 1.86 + k * 0.52
        const flow = s => [
          -36 - s * wakeLen * (0.86 + 0.12 * cos(i * 21)),
          (i - 3.5) * 20 + (11 + 15 * s) * sin(s * 7 + p) + 7 * cos(13 * s - p) + 5 * sin(21 * s + p)
        ]
        body += jet(flow, 5 + 5.5 * (i % 3), 36, p, 0.84 * wakeGrow, sec, cor)
        for (let j = 0; j < 22; j++) {
          const fp = (i * 0.43 + j * 0.618 + u * 2.2) % 1
          const [dx, dy] = flow(fp)
          body += droplet(
            dx + 12 * sin(j),
            dy + fp * 46 * sin(i * 6 + j * 23),
            wakeGrow * (2.2 + (j % 5)) * sin(fp * PI),
            PI + 0.18 * cos(p),
            2.1,
            cor
          )
        }
      }

      // Leading sonic water-bow crescent & spinning tilted Giant Water Shuriken at x = +135
      const spin = PI / 5 + u * T * 1.5
      body += renderStar(spin, phase * 1.4, 0, 0, 1.02, config, 0.76)
      body += path('M168 -118 Q232 0 168 118 Q210 0 168 -118Z', '#ffffff', 0, 0.75)
      return sharp(svgBuf(TW, TH, 880, 704, defs + body, -565, -352)).ensureAlpha().raw().toBuffer()
    }

    // === 32..47: 16-FRAME SCULPTURAL 30-JET HYDRO EXPLOSION & GRAVITY DROPLET CROWN ===
    const k = idx - 32
    const b = (k + 0.35) / 16
    const h = 1 - pow(1 - b, 2.5)

    body += wrap(ellipse(0, 0, 290, 265, 'url(#glow)'), 1 - b)

    // Dual expanding hydro shockwave rings
    body += wrap(
      `<ellipse cx="0" cy="0" rx="${f(70 + 220 * h)}" ry="${f(58 + 185 * h)}" fill="none" stroke="${sec}" stroke-width="${f(9 * (1 - b))}"/>` +
        `<ellipse cx="0" cy="0" rx="${f(45 + 165 * h)}" ry="${f(38 + 140 * h)}" fill="none" stroke="#ffffff" stroke-width="${f(5 * (1 - b))}"/>`,
      (1 - b) * 0.85
    )

    // 30 radial arched liquid jets + 240 scattering teardrop droplets with gravity
    for (let j = 0; j < 30; j++) {
      const ang = j * 2.39996
      const vx = cos(ang) * (215 + 72 * sin(331.3 * j))
      const vy = sin(ang) * (210 + 60 * cos(65.2 * j)) - 26
      const arc = p => {
        const kk = h * (0.1 + 0.9 * p)
        return [
          kk * vx + 15 * sin(j + kk * 6) * kk,
          kk * vy + 124 * pow(p * b, 2) + 34 * kk * sin(j + 4 * kk)
        ]
      }
      if (b < 0.68) {
        body += jet(arc, 5.5 + 16 * pow(1 - b, 2), 20, ang, sm((0.68 - b) / 0.44), sec, cor)
      }
      for (let i = 0; i < 8; i++) {
        const u = (i * 0.618 + j * 0.72) % 1
        const [dx, dy] = arc(0.52 + 0.48 * u)
        const d = i * 2.4 + j
        body += droplet(
          dx + h * 36 * cos(d),
          dy + h * 28 * sin(d),
          (1.0 + 7.8 * u) * (1 - b * b),
          atan2(vy + 220 * b, vx),
          1.85 - b * 0.8,
          cor
        )
      }
    }

    // Dissolving shuriken core flash on first 4 impact frames
    if (b < 0.28) {
      body += renderStar(PI / 3 + b * 4, b * 14, 0, 0, 1 - sm(b / 0.28), config, 0.8)
    }
    body += wrap(ellipse(0, 0, 128 * (1 - b), 102 * (1 - b), '#eaffff'), sm((0.32 - b) / 0.32))

    return sharp(svgBuf(TW, TH, 760, 608, defs + body, -380, -304)).ensureAlpha().raw().toBuffer()
  })

  // Execute in parallel batches of 8 for fast ~1.5s compilation
  const tiles = new Array(48)
  for (let i = 0; i < 48; i += 8) {
    const chunk = await Promise.all(tasks.slice(i, i + 8).map(fn => fn()))
    for (let j = 0; j < chunk.length; j++) tiles[i + j] = chunk[j]
  }

  const atlasRaw = Buffer.alloc(TW * COLS * TH * ROWS * 4)
  for (let i = 0; i < 48; i++) {
    const col = i % COLS, row = floor(i / COLS)
    const tile = tiles[i]
    for (let y = 0; y < TH; y++) {
      tile.copy(atlasRaw, ((row * TH + y) * TW * COLS + col * TW) * 4, y * TW * 4, (y + 1) * TW * 4)
    }
  }

  const fxWebp = await sharp(atlasRaw, { raw: { width: TW * COLS, height: TH * ROWS, channels: 4 } })
    .webp({ quality: 92, alphaQuality: 96, effort: 4 })
    .toBuffer()

  return {
    fxWebp,
    fxMeta: { tileW: TW, tileH: TH, cols: COLS, rows: ROWS, total: 48 }
  }
}

function qAngle(dx, dy) {
  return atan2(-dy, -dx)
}
