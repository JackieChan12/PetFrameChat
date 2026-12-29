let customCast = null;
let packActors = {};
const packAtlases = {};
const packFxAtlases = {};

function getPackAtlas(key, theme) {
  if (!theme?.atlas) return null;
  if (!packAtlases[key]) {
    const im = new Image();
    im.onload = () => { if (!sig.aborted && activeKey === key && currentAnchor?.isConnected) startLoop(); };
    im.src = theme.atlas;
    packAtlases[key] = im;
  }
  return packAtlases[key];
}

function getPackFxAtlas(key, theme) {
  if (!theme?.fx) return null;
  if (!packFxAtlases[key]) {
    const im = new Image();
    im.src = theme.fx;
    packFxAtlases[key] = im;
  }
  return packFxAtlases[key];
}

function drawFxTile(c, fxImg, fxMeta, tileIdx, cx, cy, drawW, drawH, anchorRx = 0.5, anchorRy = 0.5, alpha = 1) {
  const cols = fxMeta.cols || 8;
  const tw = fxMeta.tileW || 220;
  const th = fxMeta.tileH || 176;
  const idx = Math.max(0, Math.min((fxMeta.total || 48) - 1, Math.floor(tileIdx)));
  const sx = (idx % cols) * tw;
  const sy = Math.floor(idx / cols) * th;
  c.save();
  c.globalAlpha *= Math.max(0, Math.min(1, alpha));
  c.imageSmoothingEnabled = true;
  c.drawImage(fxImg, sx, sy, tw, th, cx - drawW * anchorRx, cy - drawH * anchorRy, drawW, drawH);
  c.restore();
}

function drawAtlasFrame(c, atlasImg, meta, frameIdx, originX, groundY, scale) {
  const cols = meta.atlasCols || 12;
  const fw = meta.frameW || 160;
  const fh = meta.frameH || 128;
  const gx = meta.anchorX || 76;
  const gy = meta.groundY || 122;
  const cel = frameIdx>=60 && frameIdx<timing.release
    ? Math.min(timing.release-1,Math.round(frameIdx)) : Math.floor(frameIdx);
  const idx = ((cel % 96) + 96) % 96;
  const sx = (idx % cols) * fw;
  const sy = Math.floor(idx / cols) * fh;

  c.save();
  c.imageSmoothingEnabled = false;
  c.drawImage(
    atlasImg,
    sx,
    sy,
    fw,
    fh,
    Math.round(originX - gx * scale),
    Math.round(groundY - gy * scale),
    Math.round(fw * scale),
    Math.round(fh * scale)
  );
  c.restore();
}

function drawFallbackShuriken(c, x, y, radius, angle, theme) {
  if (radius < 1.5) return;
  c.save();
  c.translate(x, y);
  const g = c.createRadialGradient?.(0, 0, radius * 0.15, 0, 0, radius * 1.4);
  if (g) {
    g.addColorStop(0, theme.core || '#e6ffff');
    g.addColorStop(0.5, theme.secondary || '#38f2ff');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
  } else {
    c.fillStyle = theme.secondary || '#38f2ff';
  }
  c.beginPath(); c.arc(0, 0, radius * 1.4, 0, Math.PI * 2); c.fill();
  c.scale(1, 0.84);
  c.rotate(angle);
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    c.fillStyle = i % 2 === 0 ? (theme.primary || '#1e90ff') : (theme.secondary || '#38f2ff');
    c.beginPath();
    c.moveTo(-radius * 0.18, -radius * 0.15);
    c.lineTo(0, -radius * 1.08);
    c.lineTo(radius * 0.18, -radius * 0.15);
    c.closePath();
    c.fill();
  }
  c.fillStyle = '#ffffff';
  c.beginPath(); c.arc(0, 0, radius * 0.24, 0, Math.PI * 2); c.fill();
  c.restore();
}

function gripPosition(track, f, release, old) {
  let a,b,t;
  if (track?.length===96) {
    const i=Math.floor(f);
    a=track[i]; b=track[i+1]; t=f-i;
  } else {
    const knots=[[28,old?.mudra||[18,-37]],[36,old?.charge||[1,-33]],
      [59,old?.charge||[1,-33]],[63,old?.coilStart||[-21,-54]],
      [65,old?.coilEnd||[-28,-55]],[68,[12,-87]],[timing.release,release]];
    const i=knots.findIndex(k=>k[0]>f);
    const [l,p]=knots[i-1], [r,q]=knots[i];
    a=p;b=q;t=(f-l)/(r-l);
    t=t*t*(3-2*t);
  }
  return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
}

function drawPackEffectsAtFrame(c, key, theme, frameIdx, clockSec, originX, groundY, scale, endX, castProgress, power = 1) {
  const isBeam = theme.effect === 'beam';
  const f = frameIdx;
  const fxImg = getPackFxAtlas(key, theme);
  const hasFxAtlas = !isBeam && !!(theme.fx && theme.fxMeta && fxImg && fxImg.naturalWidth);

  // 1. Subtle ground hydro-rings beneath planted feet during wind-up, charge, coil, and strike
  if (f >= 26 && f < 86) {
    c.save();
    const intensity = f < 36 ? (f - 26) / 10 : f >= 78 ? (86 - f) / 8 : 1;
    for (let k = 0; k < 2; k++) {
      const p = (clockSec * 1.5 + k * 0.5) % 1;
      c.globalAlpha = 0.46 * (1 - p) * intensity;
      c.strokeStyle = k === 0 ? theme.secondary : theme.primary;
      c.lineWidth = Math.max(1, 1.6 * scale * (1 - p * 0.4));
      c.beginPath();
      c.ellipse(originX, groundY + 1 * scale, (22 + 46 * p) * scale, (3 + 7 * p) * scale, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  }

  // A projectile has one owner. Never render a held tile after release.
  const track = theme.atlasMeta?.handTrack;
  const release = track?.[timing.release] || theme.atlasMeta?.handAnchors?.release || [62, -37];
  if (f >= 28 && f < timing.release && castProgress == null) {
    const [hx,hy] = gripPosition(track, f, release, theme.atlasMeta?.handAnchors);
    const handX = originX + hx * scale;
    const handY = groundY + hy * scale;

    if (hasFxAtlas) {
      if (f < 36) {
        // Tiles 0..5: Converging hydro spirals birthing compact shuriken right at hands
        const gatherIdx = Math.min(5, Math.floor(((f - 28) / 8) * 6));
        drawFxTile(c, fxImg, theme.fxMeta, gatherIdx, handX, handY, 68 * scale, 54 * scale, 0.5, 0.5, 0.95);
      } else {
        // Tiles 6..17: Compact razor-sharp spinning shuriken sized to fit cupped hands without covering face!
        const loopIdx = 6 + (Math.floor(clockSec * 28) % 12);
        const w = (64 - 8*Math.min(1,Math.max(0,(f-59)/3))) * scale;
        const h = w*.8;
        drawFxTile(c, fxImg, theme.fxMeta, loopIdx, handX, handY, w, h, 0.5, 0.5, 0.98);
      }
    } else if (isBeam) {
      const grow = Math.min(1, Math.max(0, (f - 30) / 8));
      if (grow > 0.02) {
        c.save();
        const r = 10 * grow * scale;
        c.shadowBlur = 14; c.shadowColor = theme.primary;
        c.fillStyle = theme.secondary;
        c.beginPath(); c.arc(handX, handY, r, 0, Math.PI * 2); c.fill();
        c.fillStyle = theme.core;
        c.beginPath(); c.arc(handX, handY, r * 0.58, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    } else {
      const grow = Math.min(1, Math.max(0, (f - 31) / 8));
      drawFallbackShuriken(c, handX, handY, 15 * grow * scale, clockSec * 14, theme);
    }
  }

  // 3. Released Giant Water Shuriken Flight launching straight from outstretched palm!
  if (castProgress !== null && castProgress >= 0) {
    const rel = release;
    const startX = originX + rel[0] * scale;
    const startY = groundY + rel[1] * scale;
    const targetX = Math.max(startX + 44 * scale, endX);

    if (isBeam) {
      const beamT = Math.min(1, castProgress / 0.35);
      const fade = Math.max(0, 1 - Math.max(0, castProgress - 0.35) / 0.65);
      if (fade > 0.02) {
        const headX = startX + (targetX - startX) * beamT;
        const bw = (7 + power * 7) * scale * fade;
        c.save();
        c.shadowBlur = 18; c.shadowColor = theme.primary; c.lineCap = 'round';
        c.strokeStyle = theme.primary; c.lineWidth = bw * 1.7;
        c.beginPath(); c.moveTo(startX, startY); c.lineTo(headX, startY); c.stroke();
        c.strokeStyle = theme.secondary; c.lineWidth = bw * 0.95;
        c.beginPath(); c.moveTo(startX, startY); c.lineTo(headX, startY); c.stroke();
        c.strokeStyle = theme.core; c.lineWidth = bw * 0.42;
        c.beginPath(); c.moveTo(startX, startY); c.lineTo(headX, startY); c.stroke();
        if (typeof drawLightning === 'function') {
          drawLightning(c, startX, startY, headX, startY, 18 * scale * fade, theme.core, 1.8 * scale, 12);
        }
        c.restore();
      }
    } else if (hasFxAtlas) {
      const flyDur = 0.48;
      if (castProgress < flyDur) {
        // Tiles 18..31: High-speed flying shuriken + 8-stream turbulent hydro wake & teardrop spray!
        const u = castProgress / flyDur;
        // Fast ninja-throw acceleration curve (snappy launch, slight ballistic arc)
        const easeU = 1 - Math.pow(1 - u, 1.35);
        const sx = startX + (targetX - startX) * easeU;
        const sy = startY - 11 * scale * Math.sin(Math.PI * u);
        const tileIdx = 18 + Math.min(13, Math.floor(u * 14));
        // Swells smoothly from compact hand-size into full Giant Water Shuriken right after leaving palm!
        const growOut = 0.38 + 0.62 * Math.min(1, u / 0.25);
        const sizeBoost = (0.92 + 0.16 * power) * growOut;
        drawFxTile(
          c,
          fxImg,
          theme.fxMeta,
          tileIdx,
          sx,
          sy,
          172 * sizeBoost * scale,
          138 * sizeBoost * scale,
          565 / 880,
          0.5,
          1
        );
      } else {
        // Tiles 32..47: Sculptural 30-jet hydro explosion & gravity droplet crown at impact!
        const expU = Math.min(0.999, (castProgress - flyDur) / (1 - flyDur));
        const tileIdx = 32 + Math.min(15, Math.floor(expU * 16));
        drawFxTile(
          c,
          fxImg,
          theme.fxMeta,
          tileIdx,
          targetX,
          startY,
          184 * scale,
          147 * scale,
          0.5,
          0.5,
          1
        );
      }
    } else {
      const flyDur = 0.52;
      if (castProgress < flyDur) {
        const u = castProgress / flyDur;
        const sx = startX + (targetX - startX) * u;
        const sy = startY - 10 * scale * Math.sin(Math.PI * u);
        drawFallbackShuriken(c, sx, sy, (21 + power * 5) * scale, clockSec * 24, theme);
      }
    }
  }
}

function drawPackMovie(context, key, n192, originX, groundY, scale, endX) {
  const theme = packs[key] || THEMES[key];
  if (!theme?.atlas || !theme.atlasMeta) return false;
  const atlasImg = getPackAtlas(key, theme);
  if (!atlasImg || !atlasImg.naturalWidth) return false;
  const fxImg=getPackFxAtlas(key,theme);
  if(fxImg && !fxImg.complete && !fxImg.naturalWidth)return false;

  const n = ((Math.floor(n192) % 192) + 192) % 192;
  const {frame:frameIdx,progress:castProgress} = timing.movie(n);
  const clockSec = n / 30;
  drawAtlasFrame(context, atlasImg, theme.atlasMeta, frameIdx, originX, groundY, scale);
  drawPackEffectsAtFrame(context, key, theme, frameIdx, clockSec, originX, groundY, scale, endX, castProgress, 1);
  return true;
}

function animatePack(theme, now, W, buddy) {
  const atlasImg = getPackAtlas(activeKey, theme);
  getPackFxAtlas(activeKey, theme);
  const hasAtlas = !!(theme.atlas && theme.atlasMeta && atlasImg && atlasImg.naturalWidth);
  const fx = customCast;
  if(fx && hasAtlas && fx.lead === undefined) {
    const actor=packActors[activeKey];
    fx.start=actor && actor.frame>=24 && actor.frame<36 ? actor.frame : 24;
    fx.lead=actor?.mode==='charge' ? 0 : timing.lead*(36-fx.start)/12;
  }
  if (fx && now-fx.at >= timing.duration+(fx.lead||0)) customCast=null;
  if (theme.effect === 'ascent') return flyMega(now, W, buddy, customCast);

  if (hasAtlas) {
    const s = (packActors[activeKey] ??= { frame: 0, mode: 'idle', last: now });
    const dt = Math.min(0.07, Math.max(0, (now - s.last) / 1000));
    s.last = now;

    let castProgress=null;
    if (customCast) {
      s.mode='cast';
      const elapsed=now-customCast.at-customCast.lead;
      if(elapsed<0){
        s.frame=36+(36-customCast.start)*elapsed/customCast.lead;
      }else{
        const sampled=timing.sample(elapsed);
        s.frame=sampled.frame;
        castProgress=sampled.progress;
      }
    } else if (rage > 0.05) {
      if (s.mode === 'idle' || s.mode === 'cast') {
        s.mode = 'windup';
        if (s.frame < 24 || s.frame >= 60) s.frame = 24;
      } else if (s.mode === 'winddown') {
        s.mode = 'windup';
      }
      if (s.mode === 'windup') {
        s.frame += dt * 20;
        if (s.frame >= 36) {
          s.mode = 'charge';
          s.frame = 36 + ((s.frame - 36) % 24);
        }
      } else {
        s.frame = 36 + ((s.frame - 36 + dt * 26) % 24);
      }
    } else {
      if (s.mode === 'charge' || s.mode === 'windup') {
        s.mode = 'winddown';
        if (s.frame >= 36) s.frame = 35.9;
      }
      if (s.mode === 'winddown') {
        s.frame -= dt * 22;
        if (s.frame <= 24) {
          s.mode = 'idle';
          s.frame = 0;
        }
      } else {
        s.mode = 'idle';
        s.frame = s.frame>=60 ? 0 : (s.frame + dt * 24) % 24;
      }
    }

    buddy?.classList?.add('pack-atlas');
    const originX = 82;
    const groundY = 175;
    const endX = Math.max(originX + 90, W - 52);
    if (customCast && castProgress!==null && !customCast.hit &&
        castProgress >= (theme.effect==='beam' ? .35 : theme.fx ? .48 : .52)) {
      customCast.hit=true;
      if(!theme.fx){
        const y=groundY+(theme.atlasMeta?.handTrack?.[timing.release]?.[1]??-37);
        spawnBurst(endX,y,[theme.primary,theme.secondary,theme.core],24,1.1,'orb');
        rings.push({x:endX,y,r:8,maxR:46,life:1,color:theme.secondary,lw:3});
      }
    }

    drawAtlasFrame(ctx, atlasImg, theme.atlasMeta, s.frame, originX, groundY, 1);
    drawPackEffectsAtFrame(ctx, activeKey, theme, s.frame, now / 1000, originX, groundY, 1, endX, castProgress, customCast?.power || 1);
    return customCast ? 'cast' : rage > 0.05 ? 'charge' : 'idle';
  }

  // Fallback path for legacy 3-pose packs (e.g. Moo) or headless tests without loaded Image.naturalWidth
  buddy?.classList?.remove('pack-atlas');
  const legacyDur = timing.duration;
  const lt = fx ? (now - fx.at) / legacyDur : 0;
  if (fx && lt >= 1) {
    customCast = null;
    if (rage <= 0.05) return 'idle';
  }
  if (!customCast && rage <= 0.05) {
    if (buddy) buddy.style.translate = '';
    return 'idle';
  }
  const x = 44 + (buddy?.offsetWidth || 68) * 0.53, y = 144;
  if (!customCast) {
    ctx.save();
    for (let i = 0; i < 12; i++) {
      const angle = now * 0.005 + (i * Math.PI) / 6;
      ctx.fillStyle = i % 2 ? theme.secondary : theme.core;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * 43, y + Math.sin(angle) * 33, 1 + rage * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    const end = Math.max(x + 20, W - 56);
    const u = Math.min(1, Math.max(0, lt));
    drawPackEffectsAtFrame(ctx, activeKey, theme, 72, now / 1000, x, 175, 0.9, end, u, fx.power || 1);
    if (u >= (theme.effect === 'beam' ? 0.35 : 0.52) && !fx.hit) {
      fx.hit = true;
      spawnBurst(end, y, [theme.primary, theme.secondary, theme.core], 28, 1, 'orb');
    }
  }
  return customCast ? 'cast' : 'charge';
}
