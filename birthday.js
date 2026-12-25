(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let motionPaused = reducedMotion;

  // ===================================================================
  // 1) ORNATE FLUTTERING SVG BUTTERFLIES (Scene 1 & Scene 5B)
  // ===================================================================
  const BUTTERFLY_PALETTES = [
    { top: '#e57c4b', bot: '#f5b87b', edge: '#2a1c14', spot: '#fff5e6' }, // warm monarch
    { top: '#de8ca5', bot: '#f6cad7', edge: '#322026', spot: '#fff0f5' }, // blush rose
    { top: '#689ad4', bot: '#a6ccf0', edge: '#1b2838', spot: '#eef7ff' }, // sky cerulean
    { top: '#9c7cc4', bot: '#d4bcec', edge: '#281d34', spot: '#f7f0ff' }, // soft lavender
    { top: '#5a6c82', bot: '#a4b7c9', edge: '#171d24', spot: '#f2f6fa' }, // slate morpho
    { top: '#c9a66b', bot: '#edd7a6', edge: '#2e2416', spot: '#fff9eb' }, // champagne gold
  ];

  function createButterflyEl(cfg, pal) {
    const el = document.createElement('span');
    el.className = 'bfly';
    el.style.setProperty('--x', `${cfg.x}%`);
    el.style.setProperty('--y', `${cfg.y}%`);
    el.style.setProperty('--sz', `${cfg.sz}px`);
    el.style.setProperty('--rot', `${cfg.rot}deg`);
    el.style.setProperty('--dx', `${cfg.dx}px`);
    el.style.setProperty('--dy', `${cfg.dy}px`);
    el.style.setProperty('--drift-dur', `${cfg.driftDur}s`);
    el.style.setProperty('--flap-dur', `${cfg.flapDur}s`);
    el.style.setProperty('--delay', `${cfg.delay}s`);

    el.innerHTML = `
      <span class="bfly-inner">
        <svg viewBox="0 0 64 56" aria-hidden="true">
          <g class="wing-l">
            <path d="M32 28 C22 8, 5 6, 4 19 C3 29, 17 31, 32 30 Z" fill="${pal.top}" stroke="${pal.edge}" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M32 30 C18 32, 8 40, 14 48 C19 54, 29 44, 32 32 Z" fill="${pal.bot}" stroke="${pal.edge}" stroke-width="1.6" stroke-linejoin="round"/>
            <circle cx="14" cy="18" r="2.2" fill="${pal.spot}" opacity="0.88"/>
            <circle cx="19" cy="41" r="1.7" fill="${pal.spot}" opacity="0.8"/>
          </g>
          <g class="wing-r">
            <path d="M32 28 C42 8, 59 6, 60 19 C61 29, 47 31, 32 30 Z" fill="${pal.top}" stroke="${pal.edge}" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M32 30 C46 32, 56 40, 50 48 C45 54, 35 44, 32 32 Z" fill="${pal.bot}" stroke="${pal.edge}" stroke-width="1.6" stroke-linejoin="round"/>
            <circle cx="50" cy="18" r="2.2" fill="${pal.spot}" opacity="0.88"/>
            <circle cx="45" cy="41" r="1.7" fill="${pal.spot}" opacity="0.8"/>
          </g>
          <ellipse cx="32" cy="30" rx="1.7" ry="9" fill="${pal.edge}"/>
          <path d="M31 22 C28 14, 24 10, 22 9 M33 22 C36 14, 40 10, 42 9" fill="none" stroke="${pal.edge}" stroke-width="1.1" stroke-linecap="round"/>
        </svg>
      </span>
    `;
    return el;
  }

  function populateButterflies() {
    const openingLayer = document.getElementById('butterflies-opening');
    if (openingLayer) {
      const specs = [
        { x: 20, y: 28, sz: 42, rot: -18, dx: 12, dy: -10, driftDur: 6.4, flapDur: 0.42, delay: -0.4, p: 0 },
        { x: 35, y: 41, sz: 28, rot: 14, dx: -10, dy: 9, driftDur: 5.8, flapDur: 0.34, delay: -1.6, p: 4 },
        { x: 52, y: 22, sz: 44, rot: 8, dx: 15, dy: -8, driftDur: 7.2, flapDur: 0.45, delay: -2.2, p: 1 },
        { x: 69, y: 31, sz: 34, rot: -22, dx: -14, dy: -11, driftDur: 6.1, flapDur: 0.38, delay: -0.9, p: 2 },
        { x: 80, y: 44, sz: 36, rot: 12, dx: -9, dy: 12, driftDur: 6.8, flapDur: 0.4, delay: -3.1, p: 4 },
        { x: 34, y: 66, sz: 32, rot: -8, dx: 11, dy: -9, driftDur: 5.6, flapDur: 0.36, delay: -1.2, p: 5 },
        { x: 46, y: 60, sz: 30, rot: 22, dx: -8, dy: -10, driftDur: 7.4, flapDur: 0.44, delay: -2.8, p: 2 },
        { x: 61, y: 68, sz: 38, rot: -12, dx: 13, dy: 8, driftDur: 6.3, flapDur: 0.39, delay: -0.6, p: 0 },
      ];
      specs.forEach((s) => openingLayer.appendChild(createButterflyEl(s, BUTTERFLY_PALETTES[s.p])));
    }

    const darkLayer = document.getElementById('butterflies-dark');
    if (darkLayer) {
      const specs = [
        { x: 14, y: 32, sz: 38, rot: -16, dx: 14, dy: -10, driftDur: 6.6, flapDur: 0.42, delay: -0.8, p: 1 },
        { x: 24, y: 54, sz: 28, rot: 18, dx: -10, dy: -12, driftDur: 5.8, flapDur: 0.35, delay: -2.1, p: 3 },
        { x: 41, y: 26, sz: 32, rot: -8, dx: 12, dy: 9, driftDur: 7.0, flapDur: 0.44, delay: -1.3, p: 5 },
        { x: 52, y: 40, sz: 40, rot: 12, dx: -12, dy: -10, driftDur: 6.2, flapDur: 0.4, delay: -2.7, p: 1 },
        { x: 63, y: 22, sz: 30, rot: -20, dx: 10, dy: 11, driftDur: 6.5, flapDur: 0.37, delay: -0.5, p: 3 },
        { x: 76, y: 44, sz: 34, rot: 14, dx: -14, dy: -8, driftDur: 7.1, flapDur: 0.43, delay: -1.9, p: 2 },
        { x: 86, y: 28, sz: 36, rot: -14, dx: -10, dy: 12, driftDur: 6.0, flapDur: 0.39, delay: -3.2, p: 1 },
      ];
      specs.forEach((s) => darkLayer.appendChild(createButterflyEl(s, BUTTERFLY_PALETTES[s.p])));
    }

    const meadowBfly = document.querySelector('.floating-blue-bfly');
    if (meadowBfly) {
      meadowBfly.appendChild(
        createButterflyEl(
          { x: 64, y: 42, sz: 28, rot: -14, dx: 12, dy: -10, driftDur: 6.2, flapDur: 0.38, delay: -1.1 },
          BUTTERFLY_PALETTES[2]
        )
      );
    }

    const fireflies = document.getElementById('babe-fireflies');
    if (fireflies) {
      for (let i = 0; i < 24; i++) {
        const dot = document.createElement('span');
        dot.className = 'firefly';
        dot.style.setProperty('--x', `${(Math.random() * 96 + 2).toFixed(1)}%`);
        dot.style.setProperty('--y', `${(Math.random() * 78 + 6).toFixed(1)}%`);
        dot.style.setProperty('--sz', `${(Math.random() * 3.2 + 2).toFixed(1)}px`);
        dot.style.setProperty('--dur', `${(Math.random() * 5 + 4).toFixed(1)}s`);
        dot.style.setProperty('--delay', `${(-Math.random() * 6).toFixed(1)}s`);
        fireflies.appendChild(dot);
      }
    }
  }

  // ===================================================================
  // 2) INTERACTIVE 3D UNFOLDING GREETING CARD (Scene 1)
  // ===================================================================
  const greetingBook = document.getElementById('greeting-book');
  const btnOpenCard = document.getElementById('btn-open-card');

  if (greetingBook && btnOpenCard) {
    const toggleCard = () => {
      const next = greetingBook.dataset.open !== 'true';
      greetingBook.dataset.open = String(next);
      btnOpenCard.setAttribute('aria-expanded', String(next));
      btnOpenCard.setAttribute('aria-label', next ? 'Close birthday greeting card' : 'Open birthday greeting card');
    };
    btnOpenCard.addEventListener('click', toggleCard);
  }

  // ===================================================================
  // 2B) SCENE 2: CRUMPLED-IN-HAND PARCHMENT LETTER UNFOLD ANIMATION
  // ===================================================================
  const parchmentLetter = document.getElementById('parchment-letter');
  const parchmentStage = document.getElementById('parchment-stage');
  const btnCrumple = document.getElementById('btn-crumple');
  const crumpleLabel = document.getElementById('crumple-label');
  const meadowSection = document.getElementById('scene-meadow');
  let paperAutoOpened = false;

  function playPaperRustle() {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') return;
      const len = Math.floor(audioCtx.sampleRate * 0.28);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.sin((i / len) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.22;
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const hp = audioCtx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 1850;
      hp.Q.value = 0.9;
      const gain = audioCtx.createGain();
      gain.gain.value = 0.14;
      src.connect(hp).connect(gain).connect(audioCtx.destination);
      src.start();
    } catch (_) {
      // Ignore Web Audio errors when blocked before gesture
    }
  }

  function setPaperCrumpled(crumpled, withSound = false) {
    if (!parchmentLetter) return;
    parchmentLetter.dataset.crumpled = String(crumpled);
    if (parchmentStage) parchmentStage.setAttribute('aria-expanded', String(!crumpled));
    if (crumpleLabel) {
      crumpleLabel.textContent = crumpled ? 'Paper ughad 💌' : 'Fold kar parat ↺';
    }
    if (!crumpled) {
      parchmentLetter.classList.remove('is-unfolding');
      void parchmentLetter.offsetWidth;
      parchmentLetter.classList.add('is-unfolding');
    } else {
      parchmentLetter.classList.remove('is-unfolding');
    }
    if (withSound) playPaperRustle();
  }

  if (parchmentLetter) {
    if (reducedMotion) {
      setPaperCrumpled(false, false);
    } else {
      setPaperCrumpled(true, false);
      if ('IntersectionObserver' in window && meadowSection) {
        const paperObs = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting && !paperAutoOpened) {
                paperAutoOpened = true;
                window.setTimeout(() => setPaperCrumpled(false, false), 420);
              }
            }
          },
          { threshold: 0.4 }
        );
        paperObs.observe(meadowSection);
      }
    }

    const togglePaper = () => {
      const currentlyCrumpled = parchmentLetter.dataset.crumpled === 'true';
      setPaperCrumpled(!currentlyCrumpled, true);
    };

    if (parchmentStage) {
      parchmentStage.addEventListener('click', togglePaper);
      parchmentStage.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          togglePaper();
        }
      });
    }
    if (btnCrumple) btnCrumple.addEventListener('click', togglePaper);
  }

  // ===================================================================
  // 3) SPINNING VINYL MUSIC BOX ("Happy Birthday" soft Web Audio synth)
  // ===================================================================
  const vinylPlayer = document.getElementById('vinyl-player');
  const btnVinyl = document.getElementById('btn-vinyl');
  const vinylCaption = document.getElementById('vinyl-caption');

  let audioCtx = null;
  let musicTimer = null;
  let isPlayingMusic = false;
  let noteStep = 0;

  // Gentle music-box arrangement of Happy Birthday (F major, warm & dreamy)
  const MELODY = [
    [261.63, 0.36], [261.63, 0.18], [293.66, 0.56], [261.63, 0.56], [349.23, 0.56], [329.63, 1.05],
    [261.63, 0.36], [261.63, 0.18], [293.66, 0.56], [261.63, 0.56], [392.00, 0.56], [349.23, 1.05],
    [261.63, 0.36], [261.63, 0.18], [523.25, 0.56], [440.00, 0.56], [349.23, 0.56], [329.63, 0.56], [293.66, 0.96],
    [466.16, 0.36], [466.16, 0.18], [440.00, 0.56], [349.23, 0.56], [392.00, 0.56], [349.23, 1.35],
  ];

  function playMusicBoxNote(freq, dur) {
    if (!audioCtx || !isPlayingMusic) return;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const harm = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2, now);

    const harmGain = audioCtx.createGain();
    harmGain.gain.setValueAtTime(0.08, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.45, dur * 1.6));

    osc.connect(filter);
    harm.connect(harmGain).connect(filter);
    filter.connect(gain).connect(audioCtx.destination);

    osc.start(now);
    harm.start(now);
    osc.stop(now + Math.max(0.5, dur * 1.7));
    harm.stop(now + Math.max(0.5, dur * 1.7));
  }

  function scheduleNextNote() {
    if (!isPlayingMusic) return;
    const [freq, dur] = MELODY[noteStep % MELODY.length];
    playMusicBoxNote(freq, dur);
    noteStep++;
    musicTimer = window.setTimeout(scheduleNextNote, dur * 920);
  }

  if (btnVinyl && vinylPlayer) {
    btnVinyl.addEventListener('click', () => {
      isPlayingMusic = !isPlayingMusic;
      vinylPlayer.classList.toggle('is-playing', isPlayingMusic);
      btnVinyl.setAttribute('aria-pressed', String(isPlayingMusic));
      if (vinylCaption) {
        vinylCaption.textContent = isPlayingMusic ? 'Mast music suru aahe ♪' : 'Tap record — mast music ♪';
      }

      if (isPlayingMusic) {
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) audioCtx = new AC();
        }
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
        noteStep = 0;
        scheduleNextNote();
      } else {
        clearTimeout(musicTimer);
      }
    });
  }

  // ===================================================================
  // 4) SCENE 3: LIVE WATERCOLOR BLOOMING FLOWERS CANVAS
  // ===================================================================
  const bloomCanvas = document.getElementById('bloom-canvas');
  const bloomSection = document.getElementById('scene-bloom');
  const btnReplayBloom = document.getElementById('btn-replay-bloom');

  let bCtx = null;
  let bW = 1280;
  let bH = 720;
  let stems = [];
  let bloomProgress = 0;
  let bloomTime = 0;
  let bloomStarted = false;
  let bloomInView = false;
  let bloomLast = 0;

  const FLOWER_COLORS = [
    ['#ff3b9a', '#ff7cc0', '#d41a75'], // vibrant magenta poppy
    ['#ff6a5b', '#ffa08a', '#d83838'], // coral blossom
    ['#f8b42c', '#ffe06e', '#d98816'], // sunny golden dandelion
    ['#e556c2', '#f79ee0', '#a92c8f'], // orchid pink
    ['#ff884d', '#ffc08f', '#d94f26'], // warm peach-tangerine
    ['#cf4262', '#f08ea3', '#8c1e39'], // crimson rose cosmos
  ];

  function buildStems() {
    stems = [];
    const count = bW < 700 ? 12 : 24;
    const xMin = bW < 700 ? 0.08 : 0.36;
    const xMax = 0.96;

    for (let i = 0; i < count; i++) {
      const baseX = bW * (xMin + (i / (count - 1)) * (xMax - xMin) + (Math.random() - 0.5) * 0.045);
      const height = bH * (0.28 + Math.random() * 0.68);
      const curve = (Math.random() - 0.5) * (bW < 700 ? 70 : 120);
      const palette = FLOWER_COLORS[i % FLOWER_COLORS.length];
      const maxR = (bW < 700 ? 16 : 22) + Math.random() * (bW < 700 ? 22 : 38);
      const petals = 5 + Math.floor(Math.random() * 6);
      const type = Math.random() > 0.3 ? 'poppy' : 'dandelion';
      const delay = Math.random() * 0.42;
      const swaySeed = Math.random() * Math.PI * 2;
      const swayAmp = 5 + Math.random() * 12;

      stems.push({
        baseX,
        height,
        curve,
        palette,
        maxR,
        petals,
        type,
        delay,
        swaySeed,
        swayAmp,
        lineW: 1.4 + Math.random() * 1.4,
        hasLeaf: Math.random() > 0.35,
      });
    }
    stems.sort((a, b) => a.height - b.height);
  }

  function resizeBloom() {
    if (!bloomCanvas || !bloomSection) return;
    const isMobile = window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 2);
    const rect = bloomSection.getBoundingClientRect();
    bW = Math.max(320, Math.round(rect.width));
    bH = Math.max(420, Math.round(rect.height));
    bloomCanvas.width = Math.ceil(bW * dpr);
    bloomCanvas.height = Math.ceil(bH * dpr);
    bCtx = bloomCanvas.getContext('2d');
    bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildStems();
    drawBloom();
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function drawWatercolorBlossom(ctx, x, y, r, s) {
    if (r <= 1.2) return;
    ctx.save();
    ctx.translate(x, y);

    if (s.type === 'dandelion') {
      // Soft fuzzy golden/pink watercolor wash puff
      const g = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
      g.addColorStop(0, s.palette[2]);
      g.addColorStop(0.45, s.palette[0]);
      g.addColorStop(0.78, s.palette[1]);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Delicate radiating pigment wisps
      ctx.globalAlpha = 0.38;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + s.swaySeed;
        ctx.fillStyle = i % 2 === 0 ? s.palette[0] : s.palette[1];
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.38, r * 0.14, a, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Layered translucent watercolor petals
      ctx.globalAlpha = 0.56;
      for (let p = 0; p < s.petals; p++) {
        const ang = (p / s.petals) * Math.PI * 2 + s.swaySeed * 0.4;
        const px = Math.cos(ang) * r * 0.48;
        const py = Math.sin(ang) * r * 0.48;
        const pg = ctx.createRadialGradient(px, py, r * 0.05, px, py, r * 0.72);
        pg.addColorStop(0, s.palette[1]);
        pg.addColorStop(0.55, s.palette[0]);
        pg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.ellipse(px, py, r * 0.62, r * 0.46, ang, 0, Math.PI * 2);
        ctx.fill();
      }
      // Soft wet-edge watercolor halo
      ctx.globalAlpha = 0.24;
      const halo = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.18);
      halo.addColorStop(0, s.palette[0]);
      halo.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
      ctx.fill();

      // Warm dark botanical center
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = s.palette[2];
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawBloom() {
    if (!bCtx) return;
    bCtx.clearRect(0, 0, bW, bH);

    for (let i = 0; i < stems.length; i++) {
      const s = stems[i];
      const localP = Math.max(0, Math.min(1, (bloomProgress - s.delay) / (1 - s.delay)));
      if (localP <= 0.005) continue;

      const stemP = easeOutCubic(Math.min(1, localP / 0.66));
      const flowerP = localP > 0.52 ? easeOutCubic(Math.min(1, (localP - 0.52) / 0.48)) : 0;

      const sway = motionPaused ? 0 : Math.sin(bloomTime * 1.1 + s.swaySeed) * s.swayAmp * stemP;
      const sx = s.baseX;
      const sy = bH + 10;
      const tipX = sx + s.curve * stemP + sway;
      const tipY = sy - s.height * stemP;
      const ctrlX = sx + s.curve * 0.35 + sway * 0.45;
      const ctrlY = sy - s.height * stemP * 0.55;

      // Hand-drawn slender sage-emerald stem
      bCtx.save();
      bCtx.strokeStyle = 'rgba(72, 114, 66, 0.72)';
      bCtx.lineWidth = s.lineW;
      bCtx.lineCap = 'round';
      bCtx.beginPath();
      bCtx.moveTo(sx, sy);
      bCtx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      bCtx.stroke();

      // Tiny delicate side leaf
      if (s.hasLeaf && stemP > 0.55) {
        const lx = sx + (tipX - sx) * 0.46;
        const ly = sy + (tipY - sy) * 0.46;
        bCtx.fillStyle = 'rgba(92, 134, 78, 0.45)';
        bCtx.beginPath();
        bCtx.ellipse(lx + (i % 2 === 0 ? 11 : -11), ly, 12 * stemP, 3.6 * stemP, i % 2 === 0 ? -0.45 : 0.45, 0, Math.PI * 2);
        bCtx.fill();
      }
      bCtx.restore();

      if (flowerP > 0.01) {
        drawWatercolorBlossom(bCtx, tipX, tipY, s.maxR * flowerP, s);
      }
    }
  }

  function tickBloom(now) {
    if (!bloomLast) bloomLast = now;
    const dt = Math.min((now - bloomLast) / 1000, 0.05);
    bloomLast = now;

    if (bloomInView) {
      if (!motionPaused) {
        bloomTime += dt;
        if (bloomStarted && bloomProgress < 1) {
          bloomProgress = Math.min(1, bloomProgress + dt * 0.38);
        }
      }
      drawBloom();
    }
    requestAnimationFrame(tickBloom);
  }

  if (bloomCanvas && bloomSection) {
    resizeBloom();
    if (reducedMotion) {
      bloomStarted = true;
      bloomProgress = 1;
      drawBloom();
    }

    if ('IntersectionObserver' in window) {
      const bObs = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            bloomInView = e.isIntersecting;
            if (e.isIntersecting) {
              bloomLast = 0;
              if (!bloomStarted) {
                bloomStarted = true;
                bloomProgress = motionPaused ? 1 : 0.01;
              }
            }
          }
        },
        { threshold: 0.16 }
      );
      bObs.observe(bloomSection);
    } else {
      bloomInView = true;
      bloomStarted = true;
    }

    if (btnReplayBloom) {
      btnReplayBloom.addEventListener('click', () => {
        buildStems();
        bloomStarted = true;
        bloomProgress = 0.01;
        bloomTime = 0;
        drawBloom();
      });
    }

    let bloomResizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(bloomResizeTimer);
      bloomResizeTimer = setTimeout(resizeBloom, 140);
    });

    requestAnimationFrame(tickBloom);
  }

  // ===================================================================
  // 5) SCENE 4: INTERACTIVE 3D PAGE-FLIP MEMORY BOOK
  // ===================================================================
  const leaves = Array.from(document.querySelectorAll('.book-leaf'));
  const btnPrev = document.getElementById('btn-book-prev');
  const btnNext = document.getElementById('btn-book-next');
  const bookDots = Array.from(document.querySelectorAll('.book-dot'));
  let currentSpread = 0; // 0, 1, 2

  function updateBook() {
    const total = leaves.length;
    leaves.forEach((leaf, idx) => {
      const flipped = idx < currentSpread;
      leaf.classList.toggle('is-flipped', flipped);
      leaf.style.zIndex = flipped ? String(idx + 1) : String(total - idx + 2);
    });
    if (btnPrev) btnPrev.disabled = currentSpread === 0;
    if (btnNext) btnNext.disabled = currentSpread === total;
    bookDots.forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === currentSpread);
    });
  }

  if (leaves.length) {
    leaves.forEach((leaf, idx) => {
      leaf.addEventListener('click', () => {
        if (idx === currentSpread) {
          currentSpread = Math.min(leaves.length, currentSpread + 1);
        } else if (idx === currentSpread - 1) {
          currentSpread = Math.max(0, currentSpread - 1);
        }
        updateBook();
      });
    });

    if (btnPrev) {
      btnPrev.addEventListener('click', () => {
        currentSpread = Math.max(0, currentSpread - 1);
        updateBook();
      });
    }

    if (btnNext) {
      btnNext.addEventListener('click', () => {
        currentSpread = Math.min(leaves.length, currentSpread + 1);
        updateBook();
      });
    }

    bookDots.forEach((dot, idx) => {
      dot.addEventListener('click', () => {
        currentSpread = idx;
        updateBook();
      });
    });

    updateBook();
  }

  // ===================================================================
  // 5B) SCENE 4B: PARTH'S 4 SWAG FLIP CARDS
  // ===================================================================
  document.querySelectorAll('.swag-card').forEach((card) => {
    card.addEventListener('click', () => {
      const flipped = card.classList.toggle('is-flipped');
      card.setAttribute('aria-pressed', String(flipped));
    });
  });

  // ===================================================================
  // 5C) SCENE 4C: INTERACTIVE BIRTHDAY CAKE & CONFETTI BURST
  // ===================================================================
  const cakeWrap = document.getElementById('cake-wrap');
  const btnBlowCake = document.getElementById('btn-blow-cake');
  const btnCakeAction = document.getElementById('btn-cake-action');
  const cakeConfetti = document.getElementById('cake-confetti');

  function playWishChime() {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        const t = audioCtx.currentTime + idx * 0.08;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.08, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
        osc.connect(g).connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.6);
      });
    } catch (_) {
      // Ignore Web Audio blocks
    }
  }

  function spawnConfetti() {
    if (!cakeConfetti || motionPaused) return;
    const colors = ['#ff7a8a', '#ffd166', '#7cd992', '#7cc6f8', '#c397f5', '#ff9fb2', '#f7b267'];
    for (let i = 0; i < 42; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      const angle = (Math.random() * Math.PI * 2);
      const dist = 120 + Math.random() * 290;
      piece.style.setProperty('--c', colors[i % colors.length]);
      piece.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
      piece.style.setProperty('--ty', `${Math.sin(angle) * dist - 80}px`);
      piece.style.setProperty('--rot', `${(Math.random() - 0.5) * 720}deg`);
      piece.style.animationDelay = `${Math.random() * 0.14}s`;
      cakeConfetti.appendChild(piece);
      window.setTimeout(() => piece.remove(), 1900);
    }
  }

  if (cakeWrap) {
    const toggleCake = () => {
      const blown = cakeWrap.dataset.blown === 'true';
      const next = !blown;
      cakeWrap.dataset.blown = String(next);
      if (btnCakeAction) {
        btnCakeAction.textContent = next ? 'Parat jalav 🕯️' : 'Phuk maar bhava 💨';
      }
      if (next) {
        spawnConfetti();
        playWishChime();
      }
    };
    if (btnBlowCake) btnBlowCake.addEventListener('click', toggleCake);
    if (btnCakeAction) btnCakeAction.addEventListener('click', toggleCake);
  }

  // ===================================================================
  // 6) SCROLL-DRIVEN FALLBACK & CHAPTER DOT SYNC
  // ===================================================================
  const chapters = Array.from(document.querySelectorAll('section[id]'));
  const chDots = Array.from(document.querySelectorAll('.ch-dot'));

  if ('IntersectionObserver' in window) {
    const chObs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const id = e.target.id;
            chDots.forEach((d) => d.classList.toggle('is-current', d.dataset.chapter === id));
          }
        }
      },
      { threshold: 0.4 }
    );
    chapters.forEach((ch) => chObs.observe(ch));
  }

  if (!CSS.supports('(animation-timeline: view()) and (animation-range: entry)') && !reducedMotion) {
    const els = Array.from(document.querySelectorAll('.reveal-on-scroll'));
    els.forEach((el) => el.classList.add('reveal-fallback'));
    const rObs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            rObs.unobserve(e.target);
          }
        }
      },
      { threshold: 0.14 }
    );
    els.forEach((el) => rObs.observe(el));
  }

  // ===================================================================
  // 7) AMBIENT MOTION PAUSE/RESUME TOGGLE (WCAG 2.2.2)
  // ===================================================================
  const btnMotion = document.getElementById('btn-motion-toggle');
  const motionLabel = btnMotion ? btnMotion.querySelector('.util-label') : null;

  function applyMotionState() {
    document.body.classList.toggle('motion-paused', motionPaused);
    if (motionLabel) motionLabel.textContent = motionPaused ? 'Resume motion' : 'Pause motion';
    if (motionPaused && bloomStarted) {
      bloomProgress = 1;
      drawBloom();
    }
  }

  if (btnMotion) {
    btnMotion.addEventListener('click', () => {
      motionPaused = !motionPaused;
      applyMotionState();
    });
  }
  applyMotionState();

  // ===================================================================
  // 8) CUSTOMIZE / SWAP PHOTOS DIALOG (<dialog>)
  // ===================================================================
  const btnCustomize = document.getElementById('btn-customize');
  const dialog = document.getElementById('customize-dialog');
  const btnCloseDialog = document.getElementById('btn-close-dialog');
  const btnDoneCustom = document.getElementById('btn-done-custom');
  const btnResetCustom = document.getElementById('btn-reset-custom');

  const defaultTexts = {};
  document.querySelectorAll('[data-text]').forEach((el) => {
    defaultTexts[el.dataset.text] = el.textContent;
  });

  const defaultPhotos = {};
  document.querySelectorAll('[data-photo-slot]').forEach((img) => {
    defaultPhotos[img.dataset.photoSlot] = img.getAttribute('src');
  });

  if (btnCustomize && dialog) {
    btnCustomize.addEventListener('click', () => dialog.showModal());
    const closeDlg = () => dialog.close();
    if (btnCloseDialog) btnCloseDialog.addEventListener('click', closeDlg);
    if (btnDoneCustom) btnDoneCustom.addEventListener('click', closeDlg);
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) closeDlg();
    });

    document.querySelectorAll('[data-input]').forEach((input) => {
      input.addEventListener('input', () => {
        const key = input.dataset.input;
        document.querySelectorAll(`[data-text="${key}"]`).forEach((el) => {
          el.textContent = input.value;
        });
        if (key === 'babeTitle') {
          document.querySelectorAll(`[data-text="${key}"]`).forEach((el) => {
            el.textContent = input.value;
          });
        }
      });
    });

    document.querySelectorAll('[data-upload]').forEach((fileInput) => {
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        fileInput.dataset.upload.split(',').forEach((slot) => {
          document.querySelectorAll(`[data-photo-slot="${slot.trim()}"]`).forEach((img) => {
            img.src = url;
          });
        });
      });
    });

    if (btnResetCustom) {
      btnResetCustom.addEventListener('click', () => {
        Object.entries(defaultTexts).forEach(([k, v]) => {
          document.querySelectorAll(`[data-text="${k}"]`).forEach((el) => {
            el.textContent = v;
          });
          const inp = document.querySelector(`[data-input="${k}"]`);
          if (inp) inp.value = v;
        });
        Object.entries(defaultPhotos).forEach(([slot, src]) => {
          document.querySelectorAll(`[data-photo-slot="${slot}"]`).forEach((img) => {
            img.setAttribute('src', src);
          });
        });
      });
    }
  }

  populateButterflies();
})();
