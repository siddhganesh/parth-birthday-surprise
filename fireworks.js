(() => {
  'use strict';

  const canvas = document.getElementById('sky-canvas');
  const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });

  // Cached procedural offscreen layers (built once at startup / resize for buttery 60fps)
  const bgCanvas = document.createElement('canvas');
  const bgCtx = bgCanvas.getContext('2d');
  const moonCanvas = document.createElement('canvas');
  const moonCtx = moonCanvas.getContext('2d');
  const trailCanvas = document.createElement('canvas');
  const trailCtx = trailCanvas.getContext('2d');
  const reflCanvas = document.createElement('canvas');
  const reflCtx = reflCanvas.getContext('2d');
  const grainCanvas = document.createElement('canvas');
  const grainCtx = grainCanvas.getContext('2d');
  let grainPattern = null;

  // UI elements
  const modeButtons = Array.from(document.querySelectorAll('[data-mode]'));
  const btnGlyph = document.getElementById('btn-glyph');
  const btnLaunch = document.getElementById('btn-launch');
  const btnPause = document.getElementById('btn-pause');
  const btnSound = document.getElementById('btn-sound');
  const btnCode = document.getElementById('btn-code');
  const codeCard = document.getElementById('code-card');
  const phaseBadge = document.getElementById('phase-badge');
  const codeLines = Array.from(document.querySelectorAll('.code-body .ln'));

  const SPARK_GLYPHS = ['*', '+', '×', '·', '.', ':', "'", '✦', '|'];
  const MAX_PARTICLES = 2100;

  // Authentic real-camera pyrotechnic emission colors (calibrated for dark night exposure, NOT neon!)
  const PALETTE = [
    { name: 'whiteHot',   r: 255, g: 250, b: 238 }, // 0: incandescent titanium-magnesium core
    { name: 'champagne',  r: 255, g: 222, b: 152 }, // 1: Nishiki Kamuro warm gold
    { name: 'brocade',    r: 245, g: 174, b: 84  }, // 2: charcoal-iron weeping willow gold
    { name: 'ember',      r: 196, g: 82,  b: 32  }, // 3: dying carbon ember orange-red
    { name: 'strontium',  r: 238, g: 58,  b: 76  }, // 4: real strontium crimson red
    { name: 'rose',       r: 245, g: 118, b: 168 }, // 5: soft rose-pink peony
    { name: 'barium',     r: 86,  g: 222, b: 132 }, // 6: real barium emerald green
    { name: 'copper',     r: 72,  g: 178, b: 246 }, // 7: real copper azure blue
    { name: 'silver',     r: 218, g: 232, b: 248 }, // 8: silver strobe / willow
    { name: 'sodium',     r: 255, g: 156, b: 68  }, // 9: launch mortar sodium amber
    { name: 'potassium',  r: 176, g: 114, b: 240 }, // 10: real potassium lavender-violet
  ];
  const PALETTE_CSS = PALETTE.map((c) => `rgb(${c.r},${c.g},${c.b})`);

  const state = {
    w: 1280,
    h: 720,
    dpr: 1,
    horizonY: 540,
    waterY: 550,
    visualBottom: 720,
    moonX: 280,
    moonY: 140,
    moonR: 46,
    mode: 'kamuro',        // Locked to pure golden Nishiki Kamuro finale
    renderStyle: 'real',
    paused: false,
    inView: false,
    hasWelcomed: false,
    soundOn: false,
    codeVisible: false,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    time: 0,
    lastFrame: 0,
    frameCount: 0,
    wind: 14,
    autoTimer: 0.4,
    bounceCi: 2,
    bounceX: 640,
    bounceY: 220,
    bounceStrength: 0.22,
    shakeX: 0,
    shakeY: 0,
    shakeMag: 0,
    audioCtx: null,
    subQueue: [],
    waveIdx: 0,
  };

  // Pre-rendered optical sprite caches
  const starSprites = [];
  const bloomSprites = [];
  const smokeSprites = [];
  const glyphSprites = [];

  let twinkleCity = [];
  let towerBeacons = [];
  let boats = [];
  let bargeXs = [];
  let mistGrad = null;
  let twinkleStars = [];

  let rockets = [];
  let flashes = [];
  let particles = [];
  let smokes = [];
  let crackles = [];
  let mortarFlashes = [];
  let textParticles = [];
  let textRevealed = false;
  let titleSparkTimer = 0;
  const fwWishBanner = document.getElementById('fw-wish-banner');

  function spawnTextBlast(originX, originY) {
    const w = state.w;
    const h = state.h;
    const hy = state.horizonY;
    const off = document.createElement('canvas');
    off.width = Math.max(320, Math.round(w));
    off.height = Math.max(240, Math.round(hy));
    const octx = off.getContext('2d');

    const line1Size = Math.round(clamp(w * (w < 640 ? 0.068 : 0.056), 24, 60));
    const line2Size = Math.round(clamp(w * (w < 640 ? 0.118 : 0.098), 42, 108));
    const centerY = clamp(hy * (w < 640 ? 0.42 : 0.34), line1Size * 1.8, hy * 0.48);

    octx.clearRect(0, 0, off.width, off.height);
    octx.fillStyle = '#ffffff';
    octx.strokeStyle = '#ffffff';
    octx.lineJoin = 'round';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.font = `700 ${line1Size}px "Cormorant Garamond", Georgia, serif`;
    octx.lineWidth = w < 640 ? Math.max(1.8, line1Size * 0.055) : Math.max(3.5, line1Size * 0.085);
    octx.strokeText('HAPPY BIRTHDAY', off.width / 2, centerY - line2Size * 0.56);
    octx.fillText('HAPPY BIRTHDAY', off.width / 2, centerY - line2Size * 0.56);

    octx.font = `700 ${line2Size}px "Cormorant Garamond", Georgia, serif`;
    octx.lineWidth = w < 640 ? Math.max(2.2, line2Size * 0.048) : Math.max(3.5, line2Size * 0.06);
    octx.strokeText('PARTH', off.width / 2, centerY + line1Size * 0.64);
    octx.fillText('PARTH', off.width / 2, centerY + line1Size * 0.64);

    const img = octx.getImageData(0, 0, off.width, off.height).data;
    const step = w < 640 ? 4 : 4;
    const targets = [];

    for (let y = 0; y < off.height; y += step) {
      for (let x = 0; x < off.width; x += step) {
        const idx = (y * off.width + x) * 4 + 3;
        if (img[idx] > 110) {
          targets.push({ x, y });
        }
      }
    }

    // Cap particle count smoothly for silky 60fps (especially on mobile phones)
    const maxPts = w < 640 ? 640 : 1480;
    const stride = targets.length > maxPts ? targets.length / maxPts : 1;
    textParticles = [];

    for (let i = 0; i < targets.length; i += stride) {
      const pt = targets[Math.floor(i)];
      const dx = pt.x - originX;
      const dy = pt.y - originY;
      const dist = Math.hypot(dx, dy);
      const flight = clamp(0.55 + dist / (w * 0.68), 0.6, 1.18) + rand(-0.08, 0.14);

      textParticles.push({
        sx: originX + rand(-6, 6),
        sy: originY + rand(-6, 6),
        tx: pt.x + rand(-0.8, 0.8),
        ty: pt.y + rand(-0.8, 0.8),
        x: originX,
        y: originY,
        px: originX,
        py: originY,
        age: 0,
        flight,
        arcLift: rand(12, 46) * (pt.y < originY ? 1 : 0.4),
        phase: rand(0, Math.PI * 2),
        speed: rand(2.8, 6.2),
        ci: Math.random() > 0.3 ? 1 : Math.random() > 0.4 ? 0 : 2,
        size: w < 640 ? rand(5.2, 8.0) : rand(7.5, 11.8),
        sparkleSeed: Math.random(),
      });
    }

    textRevealed = true;
    titleSparkTimer = 0.25;
    if (fwWishBanner) {
      window.setTimeout(() => fwWishBanner.classList.add('is-visible'), 950);
    }
  }

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  function rgba(c, a) {
    return `rgba(${c.r},${c.g},${c.b},${clamp(a, 0, 1).toFixed(3)})`;
  }

  // Deterministic smooth 2D hash + multi-octave fBM noise (real clouds & lunar maria!)
  function hash2(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function vnoise(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbm(x, y, octaves = 4) {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    for (let i = 0; i < octaves; i++) {
      val += vnoise(x * freq, y * freq) * amp;
      freq *= 2.04;
      amp *= 0.5;
    }
    return val;
  }

  // Build photorealistic cratered Moon with basalt maria, Tycho rays, limb darkening & atmospheric corona!
  function buildMoonTexture(radius) {
    const pad = Math.ceil(radius * 2.6);
    const size = Math.ceil((radius + pad) * 2);
    moonCanvas.width = size;
    moonCanvas.height = size;
    const cx = size / 2;
    const cy = size / 2;

    moonCtx.clearRect(0, 0, size, size);

    // 1) Wide delicate moonlight atmospheric corona / Mie halo
    const corona = moonCtx.createRadialGradient(cx, cy, radius * 0.88, cx, cy, size * 0.5);
    corona.addColorStop(0, 'rgba(225, 232, 248, 0.34)');
    corona.addColorStop(0.14, 'rgba(182, 200, 232, 0.16)');
    corona.addColorStop(0.38, 'rgba(116, 142, 188, 0.065)');
    corona.addColorStop(1, 'rgba(60, 82, 128, 0)');
    moonCtx.fillStyle = corona;
    moonCtx.fillRect(0, 0, size, size);

    // 2) Pixel-accurate lunar surface with real maria basins, crater rims & slight gibbous phase shading!
    const d = Math.ceil(radius * 2);
    const img = moonCtx.createImageData(d, d);
    const data = img.data;
    const rInv = 1 / radius;
    // Slight realistic gibbous illumination angle (upper-left lit!)
    const lx = -0.34;
    const ly = -0.22;
    const lz = Math.sqrt(1 - lx * lx - ly * ly);

    for (let py = 0; py < d; py++) {
      for (let px = 0; px < d; px++) {
        const nx = (px - radius) * rInv;
        const ny = (py - radius) * rInv;
        const dist2 = nx * nx + ny * ny;
        if (dist2 > 1.0) continue;

        const nz = Math.sqrt(1.0 - dist2);
        const idx = (py * d + px) * 4;

        // Soft anti-aliased limb edge
        const edge = clamp((1.0 - Math.sqrt(dist2)) * radius * 0.9, 0, 1);

        // Multi-scale lunar terrain (basalt seas / maria + highlands)
        const nBroad = fbm(nx * 2.1 + 3.4, ny * 2.1 + 1.8, 5);
        const nDetail = fbm(nx * 9.5 + 7.1, ny * 9.5 + 2.3, 3);
        const craters = fbm(nx * 18.0 + 1.2, ny * 18.0 + 5.7, 2);

        // Sculpted dark lunar maria patches
        let albedo = 0.68 + (nBroad - 0.5) * 0.62 + (nDetail - 0.5) * 0.22;
        if (nBroad < 0.48) albedo *= 0.66 + (nBroad / 0.48) * 0.34;
        albedo += (craters - 0.5) * 0.14;
        albedo = clamp(albedo, 0.22, 1.0);

        // Spherical Lambertian + subtle limb darkening (so it looks 3D, NOT a flat sticker!)
        const ndotl = Math.max(0.06, nx * lx + ny * ly + nz * lz);
        const limb = Math.pow(nz, 0.34);
        const light = albedo * (0.38 + 0.72 * Math.pow(ndotl, 0.72)) * (0.55 + 0.45 * limb);

        // Realistic crisp luminous silver-ivory moonlight tint
        data[idx]     = Math.min(255, Math.round(light * 255));
        data[idx + 1] = Math.min(255, Math.round(light * 252));
        data[idx + 2] = Math.min(255, Math.round(light * 242));
        data[idx + 3] = Math.round(edge * 255);
      }
    }

    const disc = document.createElement('canvas');
    disc.width = d;
    disc.height = d;
    disc.getContext('2d').putImageData(img, 0, 0);
    moonCtx.drawImage(disc, cx - radius, cy - radius);
  }

  // Subtle monochrome cinematic film grain tile (eliminates CGI banding instantly!)
  function buildFilmGrain() {
    grainCanvas.width = 128;
    grainCanvas.height = 128;
    const img = grainCtx.createImageData(128, 128);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
    grainCtx.putImageData(img, 0, 0);
    grainPattern = ctx.createPattern(grainCanvas, 'repeat');
  }

  // Build film-grade optical star & smoke atlases
  function buildAtlases() {
    for (let ci = 0; ci < PALETTE.length; ci++) {
      const col = PALETTE[ci];
      const css = PALETTE_CSS[ci];

      // 1) Pinpoint optical firework kernel (real incandescent center + subtle dye halo)
      const sc = document.createElement('canvas');
      sc.width = 48;
      sc.height = 48;
      const sctx = sc.getContext('2d');
      const g = sctx.createRadialGradient(24, 24, 0, 24, 24, 23);
      g.addColorStop(0, 'rgba(255,255,250,1)');
      g.addColorStop(0.08, 'rgba(255,250,238,0.95)');
      g.addColorStop(0.18, rgba(col, 0.72));
      g.addColorStop(0.42, rgba(col, 0.14));
      g.addColorStop(1, rgba(col, 0));
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 48, 48);
      starSprites.push(sc);

      // 2) Wide soft Mie scattering halo
      const bc = document.createElement('canvas');
      bc.width = 200;
      bc.height = 200;
      const bctx = bc.getContext('2d');
      const gb = bctx.createRadialGradient(100, 100, 0, 100, 100, 100);
      gb.addColorStop(0, 'rgba(255,252,244,0.72)');
      gb.addColorStop(0.18, rgba(col, 0.36));
      gb.addColorStop(0.52, rgba(col, 0.1));
      gb.addColorStop(1, rgba(col, 0));
      bctx.fillStyle = gb;
      bctx.fillRect(0, 0, 200, 200);
      bloomSprites.push(bc);

      // 3) Organic wispy gunpowder smoke puff
      const mc = document.createElement('canvas');
      mc.width = 160;
      mc.height = 160;
      const mctx = mc.getContext('2d');
      for (let l = 0; l < 8; l++) {
        const ang = (l / 8) * Math.PI * 2 + l * 0.73;
        const dist = l === 0 ? 0 : 16 + (l % 3) * 11;
        const lx = 80 + Math.cos(ang) * dist;
        const ly = 80 + Math.sin(ang) * dist;
        const lr = 42 + (l % 2) * 14;
        const sr = Math.round(col.r * 0.28 + 108);
        const sg = Math.round(col.g * 0.28 + 112);
        const sb = Math.round(col.b * 0.28 + 130);
        const gm = mctx.createRadialGradient(lx, ly, 2, lx, ly, lr);
        gm.addColorStop(0, `rgba(${sr},${sg},${sb},0.16)`);
        gm.addColorStop(0.52, `rgba(${sr},${sg},${sb},0.065)`);
        gm.addColorStop(1, `rgba(${sr},${sg},${sb},0)`);
        mctx.fillStyle = gm;
        mctx.beginPath();
        mctx.arc(lx, ly, lr, 0, Math.PI * 2);
        mctx.fill();
      }
      smokeSprites.push(mc);

      // 4) Optional ASCII pixel glyph sprites
      const gList = [];
      for (let gi = 0; gi < SPARK_GLYPHS.length; gi++) {
        const gc = document.createElement('canvas');
        gc.width = 32;
        gc.height = 32;
        const gctx = gc.getContext('2d');
        const gg = gctx.createRadialGradient(16, 16, 0, 16, 16, 14);
        gg.addColorStop(0, rgba(col, 0.44));
        gg.addColorStop(1, rgba(col, 0));
        gctx.fillStyle = gg;
        gctx.fillRect(0, 0, 32, 32);
        gctx.font = '700 20px ui-monospace, Consolas, monospace';
        gctx.textAlign = 'center';
        gctx.textBaseline = 'middle';
        gctx.fillStyle = css;
        gctx.fillText(SPARK_GLYPHS[gi], 16, 17);
        gList.push(gc);
      }
      glyphSprites.push(gList);
    }
  }

  // Real speed-of-sound delayed Hanabi audio synthesis
  function ensureAudio() {
    if (!state.audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      state.audioCtx = new AC();
    }
    if (state.audioCtx.state === 'suspended') {
      state.audioCtx.resume().catch(() => {});
    }
    return state.audioCtx;
  }

  function playMortarLaunch(pitch = 1, depth = 1) {
    if (!state.soundOn) return;
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;

    const thud = ac.createOscillator();
    const tg = ac.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(124 * pitch, now);
    thud.frequency.exponentialRampToValueAtTime(32, now + 0.24);
    tg.gain.setValueAtTime(0.0001, now);
    tg.gain.linearRampToValueAtTime(0.15 * depth, now + 0.009);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    thud.connect(tg);
    tg.connect(ac.destination);
    thud.start(now);
    thud.stop(now + 0.3);

    const osc = ac.createOscillator();
    const og = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(200 * pitch, now + 0.03);
    osc.frequency.exponentialRampToValueAtTime(610 * pitch, now + 0.48);
    og.gain.setValueAtTime(0.0001, now + 0.03);
    og.gain.linearRampToValueAtTime(0.008 * depth, now + 0.12);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
    osc.connect(og);
    og.connect(ac.destination);
    osc.start(now + 0.03);
    osc.stop(now + 0.58);
  }

  function playBoomSound(scale = 1, hasCrackle = false, delaySec = 0.1) {
    if (!state.soundOn) return;
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime + delaySec;

    const sub = ac.createOscillator();
    const sg = ac.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(92 * clamp(1.12 - scale * 0.14, 0.72, 1.15), now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.92);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.24 * clamp(scale, 0.45, 1.1), now + 0.015);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 1.12);
    sub.connect(sg);
    sg.connect(ac.destination);
    sub.start(now);
    sub.stop(now + 1.15);

    const dur = (hasCrackle ? 1.9 : 1.45) * clamp(scale, 0.65, 1.15);
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const t = i / d.length;
      const env = Math.pow(1 - t, 1.85);
      const echo = t > 0.25 ? Math.pow(1 - (t - 0.25) / 0.75, 2.05) * 0.36 : 0;
      const pop = hasCrackle && t > 0.3 && Math.random() > 0.99 ? 2.8 : 0.44;
      d[i] = (Math.random() * 2 - 1) * (env + echo) * pop;
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1150, now);
    lp.frequency.exponentialRampToValueAtTime(195, now + dur);
    const ng = ac.createGain();
    ng.gain.setValueAtTime(0.14 * clamp(scale, 0.4, 1.0), now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(ac.destination);
    src.start(now);
  }

  function addShake(amount) {
    if (state.reducedMotion) return;
    state.shakeMag = Math.min(3.8, state.shakeMag + amount);
  }

  // Build ultra-realistic fBM clouded night sky, cratered Moon, Tokyo Bay skyline & Sumida River!
  function buildScene() {
    const w = state.w;
    const h = state.h;
    const dpr = state.dpr;

    const codeReserve = state.codeVisible ? Math.min(238, Math.round(h * 0.34)) : 0;
    const visualBottom = h - codeReserve;
    state.horizonY = Math.round(visualBottom * (w < 700 ? 0.73 : 0.76));
    state.waterY = state.horizonY + 8;
    state.visualBottom = visualBottom;

    // Natural wide-angle lunar scale in upper-left rule-of-thirds sky
    state.moonX = w * 0.19;
    state.moonY = Math.max(106, state.horizonY * 0.25);
    state.moonR = clamp(Math.min(w, state.horizonY) * 0.048, 22, 34);
    buildMoonTexture(state.moonR);

    bargeXs = [w * 0.16, w * 0.33, w * 0.5, w * 0.67, w * 0.84];

    bgCanvas.width = Math.ceil(w * dpr);
    bgCanvas.height = Math.ceil(h * dpr);
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    trailCanvas.width = Math.ceil(w * dpr);
    trailCanvas.height = Math.ceil(h * dpr);
    trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    trailCtx.clearRect(0, 0, w, h);

    reflCanvas.width = Math.max(1, Math.floor(w * 0.5));
    reflCanvas.height = Math.max(1, Math.floor(state.waterY * 0.5));

    // 1) Photorealistic twilight-to-zenith night sky gradient (deep indigo -> slate blue -> warm city horizon)
    const skyGrad = bgCtx.createLinearGradient(0, 0, 0, state.waterY);
    skyGrad.addColorStop(0, '#02050d');
    skyGrad.addColorStop(0.32, '#050b1a');
    skyGrad.addColorStop(0.68, '#0c1528');
    skyGrad.addColorStop(0.9, '#171f33');
    skyGrad.addColorStop(1, '#232638');
    bgCtx.fillStyle = skyGrad;
    bgCtx.fillRect(0, 0, w, state.waterY);

    // 2) Procedural real-world fBM cirrus & stratus cloud bank lit by Moon + city glow!
    const cw = Math.max(220, Math.floor(w * 0.32));
    const ch = Math.max(120, Math.floor(state.waterY * 0.32));
    const cloudC = document.createElement('canvas');
    cloudC.width = cw;
    cloudC.height = ch;
    const cctx = cloudC.getContext('2d');
    const cImg = cctx.createImageData(cw, ch);
    const cd = cImg.data;
    const mnx = (state.moonX / w) * cw;
    const mny = (state.moonY / state.waterY) * ch;

    for (let y = 0; y < ch; y++) {
      const fy = y / ch;
      for (let x = 0; x < cw; x++) {
        const fx = x / cw;
        // Stretched horizontal wind-swept cloud strata
        const n = fbm(fx * 5.2 + 1.3, fy * 11.5 + 0.7, 5);
        const density = clamp((n - 0.44) * 2.5, 0, 1) * (0.25 + 0.75 * Math.sin(fy * Math.PI));
        if (density < 0.02) continue;

        // Moonlight scattering illuminates clouds closest to the Moon!
        const md = Math.hypot((x - mnx) / cw, (y - mny) / ch * 0.65);
        const moonLit = Math.exp(-md * md * 22);
        // Warm metropolitan under-lighting along the bottom cloud deck!
        const cityLit = Math.pow(fy, 2.4) * 0.8;

        const r = Math.round(28 + moonLit * 115 + cityLit * 64);
        const g = Math.round(36 + moonLit * 124 + cityLit * 44);
        const b = Math.round(58 + moonLit * 142 + cityLit * 46);
        const a = Math.round(clamp(density * (0.28 + moonLit * 0.45 + cityLit * 0.35), 0, 0.72) * 255);

        const idx = (y * cw + x) * 4;
        cd[idx] = r;
        cd[idx + 1] = g;
        cd[idx + 2] = b;
        cd[idx + 3] = a;
      }
    }
    cctx.putImageData(cImg, 0, 0);
    bgCtx.save();
    bgCtx.imageSmoothingEnabled = true;
    bgCtx.imageSmoothingQuality = 'high';
    bgCtx.drawImage(cloudC, 0, 0, w, state.waterY);
    bgCtx.restore();

    // 3) Natural night stars (real Kelvin temperatures: blue-white, ivory, warm amber — sparser near Moon & horizon!)
    twinkleStars = [];
    const starTotal = Math.min(180, Math.floor((w * state.horizonY) / 4200));
    const starCols = ['#e6f0ff', '#fff9ee', '#ffdfba', '#c8deff', '#f4f6ff'];
    for (let i = 0; i < starTotal; i++) {
      const sx = Math.random() * w;
      const sy = Math.random() * (state.horizonY * 0.66);
      const md = Math.hypot(sx - state.moonX, sy - state.moonY);
      if (md < state.moonR * 1.65) continue; // hide stars right behind Moon glow
      const hFade = 1 - Math.pow(sy / (state.horizonY * 0.74), 1.4);
      const mFade = clamp((md - state.moonR * 1.65) / 140, 0.15, 1);
      const a = rand(0.14, 0.68) * hFade * mFade;
      const sz = Math.random() > 0.9 ? 1.8 : Math.random() > 0.6 ? 1.3 : 0.9;
      const col = pick(starCols);

      if (i < 32) {
        twinkleStars.push({ x: sx, y: sy, sz, col, base: a, phase: Math.random() * 6.28, speed: rand(1.1, 2.8) });
      } else {
        bgCtx.globalAlpha = a;
        bgCtx.fillStyle = col;
        bgCtx.fillRect(sx, sy, sz, sz);
      }
    }
    bgCtx.globalAlpha = 1;

    // 4) Draw photorealistic cratered Moon + atmospheric corona onto sky!
    bgCtx.drawImage(
      moonCanvas,
      state.moonX - moonCanvas.width / 2,
      state.moonY - moonCanvas.height / 2
    );

    const hy = state.waterY;
    twinkleCity = [];
    towerBeacons = [];

    // 5) Layered atmospheric distant mountain/peninsula ridge (aerial perspective!)
    bgCtx.fillStyle = '#0c1220';
    bgCtx.beginPath();
    bgCtx.moveTo(0, hy);
    for (let x = 0; x <= w; x += 20) {
      const ridge = Math.sin(x * 0.0038 + 0.6) * 18 + Math.cos(x * 0.0095) * 9 + 20;
      bgCtx.lineTo(x, hy - ridge);
    }
    bgCtx.lineTo(w, hy);
    bgCtx.closePath();
    bgCtx.fill();

    // Subtle haze hugging the foot of distant hills
    const hillFog = bgCtx.createLinearGradient(0, hy - 36, 0, hy);
    hillFog.addColorStop(0, 'rgba(30, 38, 58, 0)');
    hillFog.addColorStop(1, 'rgba(42, 46, 66, 0.34)');
    bgCtx.fillStyle = hillFog;
    bgCtx.fillRect(0, hy - 36, w, 36);

    // 6) Detailed crisp Tokyo Bay skyscrapers
    const bCount = Math.max(48, Math.floor(w / 15));
    for (let i = 0; i < bCount; i++) {
      const bx = (i / bCount) * w + rand(-5, 5);
      const bw = rand(10, Math.max(17, w * 0.025));
      const distCenter = Math.abs(bx / w - 0.5);
      const profile = distCenter < 0.14 ? 0.6 : distCenter < 0.34 ? 1.56 : 1.04;
      const bh = rand(14, 52) * profile * clamp(h / 760, 0.74, 1.25);

      bgCtx.fillStyle = distCenter < 0.25 ? '#070b15' : '#050811';
      bgCtx.fillRect(bx, hy - bh, bw, bh + 2);

      if (bh > 38 && Math.random() > 0.45) {
        bgCtx.fillRect(bx + bw * 0.28, hy - bh - 5, bw * 0.44, 5);
        if (Math.random() > 0.5) {
          bgCtx.fillStyle = 'rgba(130, 148, 184, 0.32)';
          bgCtx.fillRect(bx + bw * 0.48, hy - bh - 12, 1, 7);
          towerBeacons.push({ x: bx + bw * 0.48, y: hy - bh - 12, phase: Math.random() * 6.28, size: 10 });
        }
      }

      const cols = Math.max(1, Math.floor(bw / 4.2));
      const rows = Math.max(2, Math.floor(bh / 5.0));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (Math.random() > 0.66) {
            const wx = bx + 2 + c * 3.8;
            const wy = hy - bh + 3 + r * 4.8;
            const warm = Math.random();
            bgCtx.fillStyle =
              warm > 0.74
                ? 'rgba(255,236,192,0.7)'
                : warm > 0.38
                  ? 'rgba(244,190,112,0.54)'
                  : warm > 0.14
                    ? 'rgba(162,214,255,0.44)'
                    : 'rgba(255,148,92,0.48)';
            bgCtx.fillRect(wx, wy, 1.6, 1.4);
          }
        }
      }
    }

    // 7) Refined Tokyo Tower silhouette with warm tungsten uplift glow
    const ttX = w * 0.74;
    const ttH = clamp(hy * 0.24, 80, 130);
    const ttY = hy - ttH;
    bgCtx.strokeStyle = 'rgba(255, 132, 74, 0.58)';
    bgCtx.lineWidth = 1.5;
    bgCtx.beginPath();
    bgCtx.moveTo(ttX - 18, hy);
    bgCtx.quadraticCurveTo(ttX - 6, hy - ttH * 0.52, ttX, ttY);
    bgCtx.moveTo(ttX + 18, hy);
    bgCtx.quadraticCurveTo(ttX + 6, hy - ttH * 0.52, ttX, ttY);
    bgCtx.stroke();
    bgCtx.lineWidth = 0.75;
    bgCtx.strokeStyle = 'rgba(255, 156, 98, 0.34)';
    for (let i = 1; i < 8; i++) {
      const f = i / 8;
      const ly = hy - ttH * f;
      const half = 18 * Math.pow(1 - f, 1.38);
      bgCtx.beginPath();
      bgCtx.moveTo(ttX - half, ly);
      bgCtx.lineTo(ttX + half, ly);
      bgCtx.stroke();
    }
    bgCtx.fillStyle = 'rgba(255, 190, 124, 0.72)';
    bgCtx.fillRect(ttX - 8, hy - ttH * 0.42, 16, 2.8);
    bgCtx.fillRect(ttX - 4, hy - ttH * 0.72, 8, 2.2);
    towerBeacons.push({ x: ttX, y: ttY, phase: 0.4, size: 12 });

    // 8) Twin Rainbow Bridge suspension spans
    const towerXs = [w * 0.14, w * 0.86];
    const towerTopY = hy - Math.max(58, Math.min(110, hy * 0.21));
    const span = w * 0.23;

    for (const tx of towerXs) {
      bgCtx.strokeStyle = 'rgba(186, 206, 238, 0.34)';
      bgCtx.lineWidth = 1.8;
      bgCtx.beginPath();
      bgCtx.moveTo(tx - 5.5, hy + 1);
      bgCtx.lineTo(tx - 2.2, towerTopY);
      bgCtx.moveTo(tx + 5.5, hy + 1);
      bgCtx.lineTo(tx + 2.2, towerTopY);
      bgCtx.stroke();

      for (let i = 1; i < 6; i++) {
        const f = i / 6;
        const y = towerTopY + (hy - towerTopY) * f;
        const half = 2.2 + 3.3 * f;
        bgCtx.strokeStyle = 'rgba(208, 224, 248, 0.26)';
        bgCtx.lineWidth = 0.9;
        bgCtx.beginPath();
        bgCtx.moveTo(tx - half, y);
        bgCtx.lineTo(tx + half, y);
        bgCtx.stroke();
      }
      towerBeacons.push({ x: tx, y: towerTopY - 2, phase: Math.random() * 6.28, size: 13 });

      for (const dir of [-1, 1]) {
        const endX = tx + dir * span;
        for (let i = 0; i <= 44; i++) {
          const u = i / 44;
          const cx = tx + (endX - tx) * u;
          const cy = towerTopY + (hy - towerTopY) * (1 - Math.pow(1 - u, 1.85));
          bgCtx.fillStyle = `rgba(228,238,255,${(0.72 - u * 0.28).toFixed(2)})`;
          bgCtx.fillRect(cx - 0.75, cy - 0.75, 1.5, 1.5);
          if (i % 3 === 0 && i > 0 && i < 42) {
            bgCtx.strokeStyle = 'rgba(148,172,212,0.13)';
            bgCtx.lineWidth = 0.75;
            bgCtx.beginPath();
            bgCtx.moveTo(cx, cy);
            bgCtx.lineTo(cx, hy);
            bgCtx.stroke();
          }
        }
      }
    }

    // Waterfront boardwalk lights
    bgCtx.fillStyle = '#060912';
    bgCtx.fillRect(0, hy - 3, w, 4);
    for (let x = 2; x < w; x += 5.5) {
      if (Math.random() > 0.14) {
        const warm = Math.random() > 0.22;
        bgCtx.fillStyle = warm ? 'rgba(255,228,172,0.8)' : 'rgba(182,222,255,0.66)';
        bgCtx.fillRect(x, hy - 2, 1.7, 1.7);
        if (Math.random() > 0.88 && twinkleCity.length < 72) {
          twinkleCity.push({
            x,
            y: hy - 2,
            sz: 1.7,
            color: warm ? '#ffe8b4' : '#b8e0ff',
            phase: Math.random() * 6.28,
            speed: rand(1.4, 3.0),
          });
        }
      }
    }

    // 9) Deep reflective Sumida River / Tokyo Bay water surface
    const waterGrad = bgCtx.createLinearGradient(0, hy, 0, h);
    waterGrad.addColorStop(0, '#0a1224');
    waterGrad.addColorStop(0.28, '#050914');
    waterGrad.addColorStop(1, '#020308');
    bgCtx.fillStyle = waterGrad;
    bgCtx.fillRect(0, hy, w, h - hy);

    // Subtle permanent skyline vertical shimmer
    for (let x = 3; x < w; x += 7) {
      if (Math.random() > 0.42) {
        const colH = rand(10, Math.min(82, (h - hy) * 0.65));
        const g = bgCtx.createLinearGradient(x, hy, x, hy + colH);
        const warm = Math.random() > 0.24;
        g.addColorStop(0, warm ? 'rgba(255,212,138,0.14)' : 'rgba(148,200,255,0.11)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        bgCtx.fillStyle = g;
        bgCtx.fillRect(x, hy + 1, 1.6, colH);
      }
    }

    // Tiny Yakatabune pleasure boats
    boats = [];
    const boatCount = Math.max(4, Math.floor(w / 270));
    for (let i = 0; i < boatCount; i++) {
      boats.push({
        x: rand(w * 0.08, w * 0.92),
        y: hy + rand(12, Math.max(22, (visualBottom - hy) * 0.46)),
        speed: rand(3.5, 8.5) * (i % 2 === 0 ? 1 : -1),
        len: rand(18, 30),
      });
    }

    mistGrad = bgCtx.createLinearGradient(0, hy, 0, h);
    mistGrad.addColorStop(0, 'rgba(14, 20, 36, 0.36)');
    mistGrad.addColorStop(0.14, 'rgba(0, 0, 0, 0)');
    mistGrad.addColorStop(1, 'rgba(2, 4, 9, 0.72)');
  }

  function resize() {
    const stage = canvas.parentElement;
    const rect = stage ? stage.getBoundingClientRect() : null;
    state.w = Math.max(320, Math.round((rect && rect.width) || window.innerWidth));
    state.h = Math.max(360, Math.round((rect && rect.height) || window.innerHeight));
    const isMobile = state.w < 700;
    state.dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 2);
    canvas.width = Math.ceil(state.w * state.dpr);
    canvas.height = Math.ceil(state.h * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    buildScene();
  }

  function pushParticle(p) {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    particles.push(p);
  }

  function addSmoke(cx, cy, ci, radius, alpha) {
    if (smokes.length > 28) smokes.shift();
    smokes.push({
      x: cx,
      y: cy,
      vx: state.wind * rand(0.6, 1.45) + rand(-6, 6),
      vy: rand(-13, -3),
      r: radius,
      age: 0,
      life: rand(4.8, 7.6),
      ci,
      alpha,
    });
  }

  // Real ballistic river-barge launch (curved arc, gravity deceleration, apex hang-time!)
  function launchRocket(tx, ty, shellKind, scale = 1, mainCi = 1, secCi = 2, startXOverride = null, depth = 1) {
    let sx = startXOverride;
    if (sx === null) {
      sx = bargeXs[0];
      let best = Math.abs(sx - tx);
      for (let i = 1; i < bargeXs.length; i++) {
        const d = Math.abs(bargeXs[i] - tx);
        if (d < best) {
          best = d;
          sx = bargeXs[i];
        }
      }
      sx += rand(-16, 16);
    }

    const sy = state.horizonY + 2;
    const dist = Math.hypot(tx - sx, ty - sy);
    const ascendDur = clamp(0.68 + dist / 950, 0.74, 1.28);
    const hangDur = rand(0.1, 0.19);

    mortarFlashes.push({ x: sx, y: sy, age: 0, life: 0.3, size: rand(52, 82) * scale * depth });
    addSmoke(sx, sy - 10, 9, 62 * depth, 0.24);

    for (let i = 0; i < 12; i++) {
      pushParticle({
        x: sx + rand(-3, 3),
        y: sy,
        px: sx,
        py: sy,
        vx: (tx - sx) * 0.09 + rand(-32, 32),
        vy: rand(-158, -50),
        age: 0,
        life: rand(0.28, 0.56),
        drag: 0.91,
        gravity: 245,
        ciStart: 0,
        ciMid: 9,
        ciEnd: 3,
        gi: 3,
        size: rand(4.5, 8),
        trailWidth: 0.9,
        trailAlpha: 0.48,
        flicker: true,
        kind: 'spark',
        depth,
      });
    }

    rockets.push({
      sx,
      sy,
      tx,
      ty,
      x: sx,
      y: sy,
      px: sx,
      py: sy,
      age: 0,
      ascendDur,
      hangDur,
      curveAmp: rand(-20, 20),
      wobbleSeed: rand(0, 6.28),
      shellKind,
      scale: scale * depth,
      depth,
      mainCi,
      secCi,
      emberTimer: 0,
    });

    if (phaseBadge) phaseBadge.textContent = 'launch';
    playMortarLaunch(rand(0.88, 1.14), clamp(depth, 0.62, 1.05));
  }

  // ---- TRUE 3D FIBONACCI-SPHERE PYROTECHNICS (natural perspective, clumpiness, blackbody cooling!) ----
  function spawn3DSphere(cx, cy, count, baseSpeed, mainCi, secCi, scale, depth, opts = {}) {
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const tiltX = rand(-0.6, 0.6);
    const tiltY = rand(-0.6, 0.6);
    const cosX = Math.cos(tiltX);
    const sinX = Math.sin(tiltX);
    const cosY = Math.cos(tiltY);
    const sinY = Math.sin(tiltY);

    for (let i = 0; i < count; i++) {
      // Uniform 3D sphere distribution with organic real-shell imperfections
      const y0 = 1 - (i / Math.max(1, count - 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y0 * y0));
      const theta = goldenAngle * i + rand(-0.18, 0.18);
      const x0 = Math.cos(theta) * rad;
      const z0 = Math.sin(theta) * rad;

      // Subtle random 3D shell tilt
      const y1 = y0 * cosX - z0 * sinX;
      const z1 = y0 * sinX + z0 * cosX;
      const x2 = x0 * cosY + z1 * sinY;
      const z2 = -x0 * sinY + z1 * cosY;

      // Real perspective scaling from z-depth (-1 far .. +1 near)!
      const persp = 0.72 + (z2 + 1) * 0.28;
      const spd = baseSpeed * rand(0.86, 1.12);
      const isSecondary = opts.mixSec && z2 > 0.15;

      pushParticle({
        x: cx,
        y: cy,
        px: cx,
        py: cy,
        vx: x2 * spd * persp,
        vy: y1 * spd * persp,
        age: 0,
        life: rand(opts.lifeMin || 1.9, opts.lifeMax || 2.9),
        drag: opts.drag || 0.93,
        gravity: (opts.gravity || 46) * (0.85 + 0.3 * persp),
        ciStart: 0,
        ciMid: isSecondary ? secCi : mainCi,
        ciEnd: opts.endCi !== undefined ? opts.endCi : (mainCi === 1 ? 3 : mainCi),
        gi: i % 3 === 0 ? 7 : i % 2 === 0 ? 0 : 1,
        size: (opts.size || 10) * persp * clamp(depth, 0.72, 1.14),
        trailWidth: (opts.trailWidth || 1.15) * persp * clamp(depth, 0.72, 1.14),
        trailAlpha: (opts.trailAlpha || 0.82) * (0.58 + 0.42 * persp),
        flicker: opts.flicker ? i % 2 === 0 : i % 4 === 0,
        crackle: opts.crackle && i % 5 === 0,
        shedGlitter: opts.weeping && i % 5 === 0,
        turb: opts.weeping ? rand(6, 16) : rand(1, 5),
        kind: opts.kind || 'star',
        splitCi: secCi,
        scale,
        depth: depth * persp,
      });
    }
  }

  function spawnShellExplosion(cx, cy, shellKind, scale = 1, mainCi = 1, secCi = 2, depth = 1) {
    const baseR = Math.min(state.w, state.horizonY) * 0.34 * scale;
    const soundDelay = clamp((1.15 - depth) * 0.48, 0.04, 0.34);

    // Subtle real-exposure atmospheric bloom (never clips flat white!)
    flashes.push({
      x: cx,
      y: cy,
      age: 0,
      life: 0.52,
      ci: mainCi,
      radius: baseR * 1.45,
      strength: 0.38 * clamp(depth, 0.65, 1.05),
    });

    // Organic drifting gunpowder smoke clouds illuminated by the explosion!
    for (let i = 0; i < 4; i++) {
      addSmoke(cx + rand(-baseR * 0.28, baseR * 0.28), cy + rand(-baseR * 0.22, baseR * 0.22), mainCi, rand(130, 235) * scale, rand(0.24, 0.38));
    }

    state.bounceCi = mainCi;
    state.bounceX = cx;
    state.bounceY = cy;
    state.bounceStrength = Math.min(0.62, state.bounceStrength + 0.22 * depth);
    addShake((shellKind === 'kamuro' ? 2.6 : 1.7) * clamp(depth, 0.5, 1.05));
    if (phaseBadge) phaseBadge.textContent = shellKind;

    if (shellKind === 'crossette') {
      spawn3DSphere(cx, cy, 16, baseR * 1.45, mainCi, secCi, scale, depth, {
        lifeMin: 0.62,
        lifeMax: 0.82,
        drag: 0.945,
        gravity: 54,
        size: 14,
        trailWidth: 2.2,
        trailAlpha: 0.95,
        endCi: 0,
        kind: 'crossette',
      });
      playBoomSound(scale, true, soundDelay);
      return;
    }

    if (shellKind === 'senrin') {
      const cols = [4, 7, 6, 1, 5, 10, 8];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + rand(-0.28, 0.28);
        const d = baseR * Math.sqrt(rand(0.18, 1.15));
        const px = cx + Math.cos(a) * d;
        const py = clamp(cy + Math.sin(a) * d * 0.74, state.h * 0.14, state.horizonY * 0.72);
        const c = cols[i % cols.length];
        state.subQueue.push({
          delay: 0.05 + i * 0.068 + rand(0, 0.045),
          fn: () => {
            spawn3DSphere(px, py, 34, baseR * 0.68, c, 0, scale * 0.55, depth * 0.92, {
              lifeMin: 1.05,
              lifeMax: 1.65,
              drag: 0.926,
              gravity: 34,
              size: 9.5,
              trailWidth: 1.0,
              crackle: true,
              flicker: true,
            });
            addSmoke(px, py, c, 70 * scale, 0.14);
            playBoomSound(0.35, true, soundDelay);
            addShake(0.4);
          },
        });
      }
      playBoomSound(0.46, false, soundDelay);
      return;
    }

    if (shellKind === 'kamuro_title') {
      // Dramatic golden centerpiece blast that writes "HAPPY BIRTHDAY PARTH" out of sparks!
      flashes.push({ x: cx, y: cy, age: 0, life: 0.72, ci: 1, radius: baseR * 1.9, strength: 0.56 });
      spawn3DSphere(cx, cy, 130, baseR * 1.95, 1, 2, scale, depth, {
        lifeMin: 2.6,
        lifeMax: 3.9,
        drag: 0.938,
        gravity: 54,
        size: 10.5,
        trailWidth: 1.25,
        trailAlpha: 0.86,
        endCi: 3,
        crackle: true,
        weeping: true,
        flicker: true,
      });
      spawnTextBlast(cx, cy);
      addShake(3.2);
      playBoomSound(1.25, true, soundDelay);
      return;
    }

    if (shellKind === 'kamuro') {
      // Enhanced luxury 3-layer Nishiki Kamuro golden brocade weeping crown!
      // Outer cascade: rich weeping champagne → brocade gold → ember tips with glitter shedding
      const isMobile = state.w < 700;
      spawn3DSphere(cx, cy, isMobile ? 104 : 158, baseR * 2.08, 1, 2, scale, depth, {
        lifeMin: isMobile ? 2.4 : 2.9,
        lifeMax: isMobile ? 3.5 : 4.3,
        drag: 0.937,
        gravity: 54,
        size: isMobile ? 10.5 : 11,
        trailWidth: 1.35,
        trailAlpha: 0.95,
        endCi: 3,
        crackle: !isMobile,
        weeping: true,
        flicker: true,
      });
      // Middle halo: delicate shimmering pearl-silver & champagne stardust veil
      spawn3DSphere(cx, cy, isMobile ? 40 : 66, baseR * 1.34, 8, 1, scale * 0.82, depth, {
        lifeMin: 1.8,
        lifeMax: 2.6,
        drag: 0.932,
        gravity: 36,
        size: 9.2,
        trailWidth: 0.9,
        trailAlpha: 0.72,
        endCi: 2,
        flicker: true,
      });
      // Inner jewel heart-pistil (warm rose / champagne / pearl delayed bloom)
      state.subQueue.push({
        delay: 0.3,
        fn: () => {
          const pistilCi = pick([0, 5, 1]);
          spawn3DSphere(cx, cy, 46, baseR * 0.86, pistilCi, 0, scale * 0.62, depth, {
            lifeMin: 1.4,
            lifeMax: 2.1,
            drag: 0.934,
            gravity: 30,
            size: 10.5,
            trailWidth: 0.95,
            flicker: true,
          });
          flashes.push({ x: cx, y: cy, age: 0, life: 0.42, ci: 1, radius: baseR * 0.62, strength: 0.36 });
          playBoomSound(0.55 * scale, true, soundDelay);
          addShake(0.95);
        },
      });
      playBoomSound(1.08 * scale, true, soundDelay);
      return;
    }

    // Kiku / Bisque true 3D multi-shell concentric burst!
    spawn3DSphere(cx, cy, 118, baseR * 1.88, mainCi, secCi, scale, depth, {
      lifeMin: 2.0,
      lifeMax: 2.9,
      drag: 0.926,
      gravity: 44,
      size: 10,
      trailWidth: 1.15,
      trailAlpha: 0.88,
      mixSec: true,
      crackle: shellKind !== 'kiku',
      weeping: shellKind === 'bisque',
      flicker: shellKind === 'bisque',
    });
    spawn3DSphere(cx, cy, 54, baseR * 1.1, secCi, 0, scale * 0.82, depth, {
      lifeMin: 1.5,
      lifeMax: 2.25,
      drag: 0.934,
      gravity: 34,
      size: 9.5,
      trailWidth: 0.95,
      trailAlpha: 0.72,
      flicker: true,
    });
    playBoomSound(scale * 0.92, shellKind === 'bisque', soundDelay);
  }

  function fireSweepingSalvo() {
    const w = state.w;
    const hy = state.horizonY;
    // Symmetrical 5-shell golden Kamuro grand fan crescendo
    const fracs = [0.16, 0.33, 0.5, 0.67, 0.84];
    const heights = [0.46, 0.39, 0.32, 0.39, 0.46];
    const scales = [0.84, 0.94, 1.16, 0.94, 0.84];
    const depths = [0.82, 0.92, 1.06, 0.92, 0.82];
    for (let i = 0; i < 5; i++) {
      state.subQueue.push({
        delay: Math.abs(i - 2) * 0.22,
        fn: () => {
          launchRocket(
            w * fracs[i] + rand(-14, 14),
            hy * heights[i],
            'kamuro',
            scales[i],
            1,
            2,
            bargeXs[i],
            depths[i]
          );
        },
      });
    }
  }

  function seedOpeningShow() {
    // Wait silently until user scrolls into the fireworks section so they watch the blast write the name live!
    state.autoTimer = 999;
  }

  function startTitleRevealSequence() {
    const w = state.w;
    const hy = state.horizonY;
    rockets = [];
    particles = [];
    textParticles = [];
    textRevealed = false;
    if (fwWishBanner) fwWishBanner.classList.remove('is-visible');

    // Launch one dramatic golden centerpiece rocket straight up from the river barge!
    launchRocket(w * 0.5, hy * 0.34, 'kamuro_title', 1.12, 1, 2, bargeXs[2], 1.05);
    // Start lush background Kamuro choreography shortly after the name finishes forming
    state.autoTimer = 3.9;
  }

  function update(dt) {
    state.time += dt;
    state.bounceStrength = Math.max(0.05, state.bounceStrength - dt * 0.14);

    if (state.shakeMag > 0.06) {
      state.shakeX = (Math.random() * 2 - 1) * state.shakeMag;
      state.shakeY = (Math.random() * 2 - 1) * state.shakeMag;
      state.shakeMag *= Math.pow(0.82, dt * 60);
    } else {
      state.shakeX = 0;
      state.shakeY = 0;
      state.shakeMag = 0;
    }

    for (let i = state.subQueue.length - 1; i >= 0; i--) {
      state.subQueue[i].delay -= dt;
      if (state.subQueue[i].delay <= 0) {
        const fn = state.subQueue[i].fn;
        state.subQueue.splice(i, 1);
        fn();
      }
    }

    for (const b of boats) {
      b.x += b.speed * dt;
      if (b.x > state.w + 40) b.x = -40;
      if (b.x < -40) b.x = state.w + 40;
    }

    if (!state.paused) {
      state.autoTimer -= dt;
      if (state.autoTimer <= 0) {
        const w = state.w;
        const hy = state.horizonY;
        state.waveIdx++;

        // Pure golden Nishiki Kamuro choreography framing the glowing sky-written title
        const step = state.waveIdx % 4;
        if (step === 0) {
          launchRocket(w * 0.18, hy * 0.48, 'kamuro', 0.9, 1, 2, bargeXs[0], 0.86);
          launchRocket(w * 0.82, hy * 0.48, 'kamuro', 0.9, 1, 2, bargeXs[4], 0.86);
          state.autoTimer = 3.6;
        } else if (step === 1) {
          launchRocket(w * 0.26, hy * 0.56, 'kamuro', 0.86, 1, 2, bargeXs[1], 0.88);
          launchRocket(w * 0.74, hy * 0.56, 'kamuro', 0.86, 1, 2, bargeXs[3], 0.88);
          state.autoTimer = 3.4;
        } else if (step === 2) {
          fireSweepingSalvo();
          state.autoTimer = 4.6;
        } else {
          launchRocket(w * 0.5, hy * 0.54, 'kamuro', 1.06, 1, 2, bargeXs[2], 0.96);
          state.autoTimer = 3.5;
        }
      }
    }

    // Update sky-written "HAPPY BIRTHDAY PARTH" golden firework particles
    if (textParticles.length > 0) {
      titleSparkTimer -= dt;
      const emitEmber = titleSparkTimer <= 0;
      if (emitEmber) titleSparkTimer = 0.08;

      for (let i = 0; i < textParticles.length; i++) {
        const tp = textParticles[i];
        tp.age += dt;
        tp.px = tp.x;
        tp.py = tp.y;

        if (tp.age < tp.flight) {
          const u = clamp(tp.age / tp.flight, 0, 1);
          const ease = 1 - Math.pow(1 - u, 3.2);
          tp.x = tp.sx + (tp.tx - tp.sx) * ease;
          tp.y = tp.sy + (tp.ty - tp.sy) * ease - Math.sin(u * Math.PI) * tp.arcLift;

          // Draw blazing outbound gold streak forming each letter from the blast!
          trailCtx.globalAlpha = clamp(0.88 * (1 - u * 0.35), 0, 1);
          trailCtx.strokeStyle = PALETTE_CSS[tp.ci];
          trailCtx.lineWidth = 1.65 * (1 - u * 0.35);
          trailCtx.beginPath();
          trailCtx.moveTo(tp.px, tp.py);
          trailCtx.lineTo(tp.x, tp.y);
          trailCtx.stroke();
        } else {
          const settledAge = tp.age - tp.flight;
          tp.x = tp.tx + Math.sin(state.time * 1.4 + tp.phase) * 0.55;
          tp.y = tp.ty + Math.cos(state.time * 1.1 + tp.phase) * 0.55;

          // Delicate dying golden stardust gently drifting downward off the letters
          if (emitEmber && settledAge > 0.2 && Math.random() > 0.96) {
            pushParticle({
              x: tp.x,
              y: tp.y,
              px: tp.x,
              py: tp.y,
              vx: rand(-8, 12),
              vy: rand(12, 34),
              age: 0,
              life: rand(0.55, 1.1),
              drag: 0.95,
              gravity: 48,
              ciStart: 0,
              ciMid: 1,
              ciEnd: 3,
              gi: 3,
              size: rand(4.5, 7.2),
              trailWidth: 0,
              trailAlpha: 0,
              flicker: true,
              turb: 0,
              kind: 'spark',
              depth: 1,
            });
          }
        }
      }
    }

    for (let i = mortarFlashes.length - 1; i >= 0; i--) {
      mortarFlashes[i].age += dt;
      if (mortarFlashes[i].age >= mortarFlashes[i].life) mortarFlashes.splice(i, 1);
    }

    // Ballistic rocket trajectories
    trailCtx.globalCompositeOperation = 'lighter';
    trailCtx.lineCap = 'round';
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.age += dt;
      r.px = r.x;
      r.py = r.y;

      const u = clamp(r.age / r.ascendDur, 0, 1);
      const ease = 1 - Math.pow(1 - u, 2.85);
      const curve = Math.sin(u * Math.PI) * r.curveAmp;
      const wobble = Math.sin(u * 13 + r.wobbleSeed) * 2.2 * (1 - u);
      r.x = r.sx + (r.tx - r.sx) * ease + curve + wobble;
      r.y = r.sy + (r.ty - r.sy) * ease;

      const inHang = r.age > r.ascendDur;
      if (!inHang) {
        trailCtx.strokeStyle = 'rgba(255, 222, 150, 0.86)';
        trailCtx.lineWidth = (2.1 - u * 0.9) * clamp(r.depth, 0.72, 1.1);
        trailCtx.beginPath();
        trailCtx.moveTo(r.px, r.py);
        trailCtx.lineTo(r.x, r.y);
        trailCtx.stroke();

        r.emberTimer += dt;
        if (r.emberTimer > 0.038) {
          r.emberTimer = 0;
          pushParticle({
            x: r.x + rand(-1.5, 1.5),
            y: r.y + rand(-1.5, 1.5),
            px: r.x,
            py: r.y,
            vx: rand(-18, 18),
            vy: rand(16, 48),
            age: 0,
            life: rand(0.28, 0.56),
            drag: 0.92,
            gravity: 112,
            ciStart: 0,
            ciMid: 9,
            ciEnd: 3,
            gi: 3,
            size: rand(4.5, 7.5),
            trailWidth: 0,
            trailAlpha: 0,
            flicker: true,
            turb: 0,
            kind: 'spark',
            depth: r.depth,
          });
        }
      }

      if (r.age >= r.ascendDur + r.hangDur) {
        spawnShellExplosion(r.tx, r.ty, r.shellKind, r.scale / r.depth, r.mainCi, r.secCi, r.depth);
        rockets.splice(i, 1);
      }
    }

    for (let i = flashes.length - 1; i >= 0; i--) {
      flashes[i].age += dt;
      if (flashes[i].age >= flashes[i].life) flashes.splice(i, 1);
    }

    for (let i = smokes.length - 1; i >= 0; i--) {
      const s = smokes[i];
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.r += dt * 16;
      if (s.age >= s.life) smokes.splice(i, 1);
    }

    for (let i = crackles.length - 1; i >= 0; i--) {
      crackles[i].age += dt;
      if (crackles[i].age >= crackles[i].life) crackles.splice(i, 1);
    }

    // 3D particles with micro-turbulence filament jitter + willow glitter + crossette splits
    const dragPow = dt * 60;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age < 0) continue;

      if (p.age >= p.life) {
        if (p.kind === 'crossette') {
          spawn3DSphere(p.x, p.y, 6, 155 * (p.scale || 1), p.splitCi, 0, 0.5, p.depth || 1, {
            lifeMin: 0.65,
            lifeMax: 1.05,
            drag: 0.935,
            gravity: 48,
            size: 9.5,
            trailWidth: 1.25,
            crackle: true,
            flicker: true,
          });
          crackles.push({ x: p.x, y: p.y, age: 0, life: 0.22, size: 18 });
        } else if (p.crackle && Math.random() > 0.35) {
          crackles.push({ x: p.x, y: p.y, age: 0, life: 0.18, size: rand(9, 15) });
        }
        particles.splice(i, 1);
        continue;
      }

      p.px = p.x;
      p.py = p.y;
      const d = Math.pow(p.drag, dragPow);
      p.vx *= d;
      p.vy *= d;
      p.vy += p.gravity * dt;
      p.vx += state.wind * 0.2 * dt;
      if (p.turb > 0) {
        p.vx += (Math.random() - 0.5) * p.turb * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.shedGlitter && p.age > 0.48 && Math.random() > 0.94) {
        crackles.push({ x: p.x, y: p.y, age: 0, life: 0.16, size: rand(6, 11) });
      }

      if (p.y < state.waterY && p.trailAlpha > 0.04) {
        const u = p.age / p.life;
        const ci = u < 0.06 ? p.ciStart : u < 0.62 ? p.ciMid : p.ciEnd;
        const fade = Math.pow(1 - u, 1.38);
        trailCtx.globalAlpha = clamp(fade * p.trailAlpha, 0, 1);
        trailCtx.strokeStyle = PALETTE_CSS[ci];
        trailCtx.lineWidth = p.trailWidth * (0.4 + 0.6 * (1 - u));
        trailCtx.beginPath();
        trailCtx.moveTo(p.px, p.py);
        trailCtx.lineTo(p.x, p.y);
        trailCtx.stroke();
      }
    }
    trailCtx.globalCompositeOperation = 'source-over';
    trailCtx.globalAlpha = 1;
  }

  function render() {
    const w = state.w;
    const h = state.h;
    const wy = state.waterY;
    const t = state.time;

    if (!state.paused) {
      state.frameCount++;
      trailCtx.save();
      trailCtx.setTransform(1, 0, 0, 1, 0, 0);
      trailCtx.globalCompositeOperation = 'destination-out';
      trailCtx.fillStyle = state.frameCount % 6 === 0 ? 'rgba(0,0,0,0.26)' : 'rgba(0,0,0,0.09)';
      trailCtx.fillRect(0, 0, trailCanvas.width, trailCanvas.height);
      trailCtx.restore();
    }

    ctx.save();
    ctx.translate(state.shakeX, state.shakeY);

    // 1) Photorealistic fBM clouded sky + cratered Moon + Tokyo Bay skyline & Sumida River
    ctx.drawImage(bgCanvas, 0, 0, w, h);

    // Gentle real atmospheric scintillation on brighter stars
    for (let i = 0; i < twinkleStars.length; i++) {
      const s = twinkleStars[i];
      ctx.globalAlpha = s.base * (0.55 + 0.45 * Math.sin(t * s.speed + s.phase));
      ctx.fillStyle = s.col;
      ctx.fillRect(s.x, s.y, s.sz, s.sz);
    }

    // Twinkling waterfront dots
    for (let i = 0; i < twinkleCity.length; i++) {
      const l = twinkleCity[i];
      ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * l.speed + l.phase));
      ctx.fillStyle = l.color;
      ctx.fillRect(l.x, l.y, l.sz, l.sz);
    }
    ctx.globalAlpha = 1;

    // 2) Live sky bounce light illuminating clouds & haze around active bursts
    if (state.bounceStrength > 0.03) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-10, -10, w + 20, wy + 10);
      ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(state.bounceStrength * 0.28, 0, 0.22);
      const bsz = Math.max(w, h) * 0.95;
      ctx.drawImage(bloomSprites[state.bounceCi], state.bounceX - bsz / 2, state.bounceY - bsz / 2, bsz, bsz);
      ctx.restore();
    }

    // 3) Sky fireworks & illuminated gunpowder smoke clipped cleanly above river
    ctx.save();
    ctx.beginPath();
    ctx.rect(-10, -10, w + 20, wy + 10);
    ctx.clip();

    for (let i = 0; i < smokes.length; i++) {
      const s = smokes[i];
      const u = s.age / s.life;
      const a = s.alpha * Math.sin(Math.min(1, u * 4) * 1.57) * (1 - u);
      if (a <= 0.008) continue;
      ctx.globalAlpha = a;
      ctx.drawImage(smokeSprites[s.ci], s.x - s.r / 2, s.y - s.r / 2, s.r, s.r);
    }

    ctx.globalCompositeOperation = 'lighter';

    ctx.globalAlpha = 1;
    ctx.drawImage(trailCanvas, 0, 0, w, h);

    for (let i = 0; i < mortarFlashes.length; i++) {
      const m = mortarFlashes[i];
      const u = m.age / m.life;
      ctx.globalAlpha = (1 - u) * 0.86;
      const sz = m.size * (0.62 + u * 0.65);
      ctx.drawImage(bloomSprites[9], m.x - sz / 2, m.y - sz / 2, sz, sz);
    }

    for (let i = 0; i < flashes.length; i++) {
      const f = flashes[i];
      const u = f.age / f.life;
      const a = Math.pow(1 - u, 2.2) * f.strength;
      const r = f.radius * (0.35 + 0.65 * Math.pow(u, 0.5));
      ctx.globalAlpha = a;
      ctx.drawImage(bloomSprites[f.ci], f.x - r, f.y - r, r * 2, r * 2);
    }

    // Smooth glowing round rocket noses (zero '+' symbols!)
    for (let i = 0; i < rockets.length; i++) {
      const r = rockets[i];
      const inHang = r.age > r.ascendDur;
      ctx.globalAlpha = inHang ? 0.54 : 0.96;
      const sz = (inHang ? 10 : 18) * clamp(r.depth, 0.72, 1.1);
      ctx.drawImage(starSprites[inHang ? 9 : 0], r.x - sz / 2, r.y - sz / 2, sz, sz);
      ctx.globalAlpha = inHang ? 0.16 : 0.34;
      const hsz = sz * 2.2;
      ctx.drawImage(bloomSprites[9], r.x - hsz / 2, r.y - hsz / 2, hsz, hsz);
    }

    // Incandescent 3D pinpoint stars (Real) OR ASCII glyphs
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.age < 0 || p.y >= wy) continue;
      const u = p.age / p.life;
      const ci = u < 0.06 ? p.ciStart : u < 0.62 ? p.ciMid : p.ciEnd;
      let a = Math.pow(1 - u, 1.15) * (u < 0.08 ? 0.6 + u * 4.5 : 0.94);
      if (p.flicker) a *= 0.5 + 0.5 * Math.sin(t * 25 + p.vx * 0.25);
      if (a <= 0.03) continue;

      ctx.globalAlpha = a > 1 ? 1 : a;
      if (state.renderStyle === 'ascii') {
        const sz = p.size * 1.7 * (0.78 + (1 - u) * 0.35);
        ctx.drawImage(glyphSprites[ci][p.gi], p.x - sz / 2, p.y - sz / 2, sz, sz);
      } else {
        const sz = p.size * (0.52 + (1 - u) * 0.52);
        ctx.drawImage(starSprites[ci], p.x - sz / 2, p.y - sz / 2, sz, sz);
      }
    }

    // Glowing sky-written firework particles ("HAPPY BIRTHDAY PARTH")
    if (textParticles.length > 0) {
      for (let i = 0; i < textParticles.length; i++) {
        const tp = textParticles[i];
        const settled = tp.age >= tp.flight;
        const twinkle = settled
          ? 0.68 + 0.32 * Math.sin(t * tp.speed + tp.phase)
          : 0.96;
        const waveGlow = settled
          ? 0.82 + 0.18 * Math.sin(t * 2.2 - tp.tx * 0.012)
          : 1;
        const sz = tp.size * (settled ? 0.88 + 0.28 * twinkle : 1.15);
        ctx.globalAlpha = clamp(twinkle * waveGlow, 0.35, 1);
        ctx.drawImage(starSprites[settled ? (twinkle > 0.86 ? 0 : tp.ci) : 0], tp.x - sz / 2, tp.y - sz / 2, sz, sz);
      }
      // Subtle warm golden aura behind the freshly formed sky letters
      if (textRevealed) {
        const hy = state.horizonY;
        const auraR = Math.min(w, hy) * 0.7;
        ctx.globalAlpha = 0.12 + 0.04 * Math.sin(t * 1.8);
        ctx.drawImage(bloomSprites[1], w * 0.5 - auraR, hy * 0.34 - auraR * 0.45, auraR * 2, auraR * 0.9);
      }
    }

    for (let i = 0; i < crackles.length; i++) {
      const c = crackles[i];
      const u = c.age / c.life;
      ctx.globalAlpha = (1 - u) * 0.92;
      ctx.drawImage(starSprites[0], c.x - c.size / 2, c.y - c.size / 2, c.size, c.size);
    }

    for (let i = 0; i < towerBeacons.length; i++) {
      const b = towerBeacons[i];
      ctx.globalAlpha = 0.32 + 0.54 * (0.5 + 0.5 * Math.sin(t * 2.0 + b.phase));
      ctx.drawImage(starSprites[4], b.x - b.size / 2, b.y - b.size / 2, b.size, b.size);
    }
    ctx.restore();

    // 4) AUTHENTIC FINE-RIPPLED RIVER REFLECTION (Sky + Moon + Fireworks mirrored naturally — NO fat horizontal pills!)
    const waterH = h - wy;
    if (waterH > 8) {
      const rw = reflCanvas.width;
      const rh = reflCanvas.height;
      reflCtx.clearRect(0, 0, rw, rh);
      reflCtx.drawImage(canvas, 0, 0, w * state.dpr, wy * state.dpr, 0, 0, rw, rh);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, wy, w, waterH);
      ctx.clip();
      ctx.globalCompositeOperation = 'lighter';

      // Fine high-frequency water ripple bands (fewer slices on phones for silky 60fps!)
      const strips = w < 700 ? 22 : 42;
      const srcSliceH = rh / strips;
      const reflH = Math.min(waterH, wy * 0.72);
      const dstSliceH = reflH / strips;
      for (let s = 0; s < strips; s++) {
        const waveX = Math.sin(t * 1.9 + s * 0.45) * (1.2 + s * 0.22) + Math.cos(t * 3.1 - s * 0.9) * 1.1;
        const srcY = Math.max(0, rh - (s + 1) * srcSliceH);
        const dstY = wy + s * dstSliceH;
        const alpha = 0.44 * Math.pow(1 - s / strips, 1.45);
        if (alpha <= 0.012) break;
        ctx.globalAlpha = alpha;
        ctx.drawImage(reflCanvas, 0, srcY, rw, srcSliceH + 0.6, waveX, Math.floor(dstY), w, Math.ceil(dstSliceH) + 1.5);
      }

      // Delicate broken silver moonlight shimmer path dancing down the river beneath the Moon!
      for (let r = 0; r < 24; r++) {
        const fy = r / 24;
        const ry = wy + 4 + fy * waterH * 0.85;
        const spread = 8 + fy * 42;
        const rx = state.moonX + Math.sin(t * 2.2 + r * 1.7) * spread * 0.45;
        const len = (6 + fy * 22) * (0.65 + 0.35 * Math.sin(t * 4.5 + r * 2.3));
        ctx.globalAlpha = (1 - fy) * 0.24 * (0.6 + 0.4 * Math.sin(t * 3.8 + r * 1.9));
        ctx.fillStyle = '#e8eefc';
        ctx.fillRect(rx - len / 2, ry, len, 1.2);
      }
      ctx.restore();

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      if (mistGrad) {
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, wy, w, waterH);
      }
    }

    // 5) Yakatabune festival boats
    for (let i = 0; i < boats.length; i++) {
      const b = boats[i];
      ctx.fillStyle = '#05080f';
      ctx.fillRect(b.x, b.y, b.len, 3.2);
      ctx.fillStyle = 'rgba(255, 214, 132, 0.9)';
      for (let lx = 3; lx < b.len - 3; lx += 4.2) {
        ctx.fillRect(b.x + lx, b.y - 1.8, 2.2, 1.8);
      }
      ctx.fillStyle = 'rgba(255, 198, 108, 0.22)';
      ctx.fillRect(b.x + 2, b.y + 3.5, b.len - 4, 5);
    }

    ctx.restore();

    // 6) Subtle organic 35mm cinema film grain (eliminates digital banding!)
    if (grainPattern) {
      ctx.save();
      ctx.globalAlpha = 0.028;
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = grainPattern;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (!state.lastFrame) state.lastFrame = now;
    const dt = Math.min((now - state.lastFrame) / 1000, 0.045);
    state.lastFrame = now;

    if (state.inView) {
      if (!state.paused) update(dt);
      else state.time += dt * 0.2;
      render();
    }
    requestAnimationFrame(loop);
  }

  // Controls (optional — safely skipped when HUD is removed for pure Kamuro sky)
  for (const btn of modeButtons) {
    btn.addEventListener('click', () => {
      const m = btn.dataset.mode;
      state.mode = m;
      for (const b of modeButtons) {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      }
      fireSweepingSalvo();
      if (phaseBadge) phaseBadge.textContent = m;
    });
  }

  if (btnGlyph) {
    btnGlyph.addEventListener('click', () => {
      state.renderStyle = state.renderStyle === 'real' ? 'ascii' : 'real';
      const isReal = state.renderStyle === 'real';
      btnGlyph.textContent = isReal ? 'Real 4K' : 'ASCII';
      btnGlyph.setAttribute('aria-pressed', String(isReal));
    });
  }

  if (btnLaunch) btnLaunch.addEventListener('click', () => fireSweepingSalvo());

  if (btnPause) {
    btnPause.addEventListener('click', () => {
      state.paused = !state.paused;
      btnPause.textContent = state.paused ? 'Play' : 'Pause';
      btnPause.classList.toggle('is-active', state.paused);
    });
  }

  if (btnSound) {
    btnSound.addEventListener('click', () => {
      state.soundOn = !state.soundOn;
      btnSound.classList.toggle('is-active', state.soundOn);
      btnSound.setAttribute('aria-pressed', String(state.soundOn));
      if (state.soundOn) ensureAudio();
    });
  }

  if (btnCode && codeCard) {
    btnCode.addEventListener('click', () => {
      state.codeVisible = !state.codeVisible;
      codeCard.classList.toggle('is-hidden', !state.codeVisible);
      btnCode.classList.toggle('is-active', state.codeVisible);
      btnCode.setAttribute('aria-pressed', String(state.codeVisible));
      buildScene();
      for (const el of codeLines) {
        el.classList.toggle('is-active', Number(el.dataset.line) === 18 || Number(el.dataset.line) === 19);
      }
    });
  }

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = clamp(e.clientY - rect.top, state.h * 0.2, state.horizonY * 0.62);
    launchRocket(x, y, 'kamuro', rand(0.95, 1.18), 1, 2, null, rand(0.88, 1.06));
  });

  window.addEventListener('keydown', (e) => {
    if (!state.inView) return;
    if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (document.querySelector('dialog[open]')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      fireSweepingSalvo();
    } else if ((e.key === 'c' || e.key === 'C') && btnCode) {
      btnCode.click();
    } else if ((e.key === 'p' || e.key === 'P') && btnPause) {
      btnPause.click();
    }
  });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 90);
  });

  buildFilmGrain();
  buildAtlases();
  resize();
  if (state.reducedMotion) {
    state.paused = true;
    if (btnPause) {
      btnPause.textContent = 'Play';
      btnPause.classList.add('is-active');
    }
  }
  seedOpeningShow();
  render();

  const fireworksHost = canvas.parentElement || canvas;
  if ('IntersectionObserver' in window) {
    const fwObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          state.inView = entry.isIntersecting;
          if (entry.isIntersecting) {
            state.lastFrame = 0;
            if (!state.hasWelcomed) {
              state.hasWelcomed = true;
              resize();
              if (!state.paused) {
                startTitleRevealSequence();
              } else {
                spawnTextBlast(state.w * 0.5, state.horizonY * 0.34);
                textParticles.forEach((tp) => {
                  tp.age = tp.flight + 1;
                  tp.x = tp.tx;
                  tp.y = tp.ty;
                });
              }
            }
          }
        }
      },
      { threshold: 0.12 }
    );
    fwObserver.observe(fireworksHost);
  } else {
    state.inView = true;
  }

  requestAnimationFrame(loop);
})();
