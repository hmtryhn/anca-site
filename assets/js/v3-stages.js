const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FRAME_MS = 1000 / 60 - 0.6;

function initSketchSplit(sec) {
  const stage = sec.querySelector('[data-split-stage]');
  const knob = sec.querySelector('[data-split-knob]');
  if (!stage || !knob) return;

  const minPct = () => (innerWidth > 960 ? 38 : 10);
  const maxPct = () => 92;
  let cur = innerWidth > 960 ? 64 : 50, dragging = false, revealed = false;
  const apply = pct => {
    cur = Math.max(minPct(), Math.min(maxPct(), pct));
    sec.style.setProperty('--split', `${cur.toFixed(2)}%`);
    knob.setAttribute('aria-valuemin', String(minPct()));
    knob.setAttribute('aria-valuenow', String(Math.round(cur)));
  };
  apply(cur);

  const setFromClientX = cx => {
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    apply(((cx - r.left) / r.width) * 100);
  };

  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('a')) return;
    dragging = true;
    stage.setPointerCapture?.(e.pointerId);
    setFromClientX(e.clientX);
  });
  stage.addEventListener('pointermove', e => {
    if (dragging) setFromClientX(e.clientX);
    else if (e.pointerType === 'mouse' && !calm) {
      const r = stage.getBoundingClientRect();
      if (r.width) {
        const raw = ((e.clientX - r.left) / r.width) * 100;
        if (raw >= minPct() - 4) {
          const p = Math.max(minPct(), Math.min(88, raw));
          apply(cur + (p - cur) * 0.22);
        }
      }
    }
  }, { passive: true });
  stage.addEventListener('pointerup', () => { dragging = false; });
  stage.addEventListener('pointercancel', () => { dragging = false; });

  knob.addEventListener('keydown', e => {
    const step = e.shiftKey ? 10 : 4;
    if (e.key === 'ArrowLeft') { e.preventDefault(); apply(cur - step); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); apply(cur + step); }
    else if (e.key === 'Home') { e.preventDefault(); apply(minPct()); }
    else if (e.key === 'End') { e.preventDefault(); apply(maxPct()); }
  });

  if (!calm) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || revealed) return;
      revealed = true;
      io.disconnect();
      sec.classList.add('is-drawn');
      const start = 84, end = innerWidth > 960 ? 64 : 50;
      const t0 = performance.now();
      const sweep = now => {
        if (dragging) return;
        const k = Math.min(1, (now - t0) / 1400);
        const ease = 1 - Math.pow(1 - k, 3);
        apply(start - ease * (start - end));
        if (k < 1) requestAnimationFrame(sweep);
      };
      requestAnimationFrame(sweep);
    }, { threshold: 0.28 });
    io.observe(sec);
  } else {
    sec.classList.add('is-drawn');
  }

  sec._v3Split = { set: apply, get: () => cur };
}

function initScrollFilm(sec) {
  const video = sec.querySelector('video');
  const bar = sec.querySelector('[data-film-progress]');
  if (!video) return;

  let loaded = false, loadingPromise = null, visible = false, raf = 0, lastTick = 0;
  let targetProg = 0, curProg = 0, blobUrl = null;

  const ensureLoaded = () => {
    if (loadingPromise || calm) return loadingPromise || Promise.resolve();
    loaded = true;
    const src = (innerWidth <= 960 && sec.dataset.srcM) ? sec.dataset.srcM : sec.dataset.srcD;
    if (!src) return Promise.resolve();
    loadingPromise = fetch(src)
      .then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(blob => new Promise(resolve => {
        blobUrl = URL.createObjectURL(blob);
        video.src = blobUrl;
        video.preload = 'auto';
        video.load();
        const done = () => {
          sec.classList.add('is-video-ready');
          try { video.currentTime = Math.max(0.05, targetProg * Math.max(0.1, (video.duration || 8) - 0.08)); } catch {}
          resolve();
        };
        if (video.readyState >= 2) done();
        else video.addEventListener('loadeddata', done, { once: true });
      }))
      .catch(() => { video.src = src; video.load(); });
    return loadingPromise;
  };

  const updateFromScroll = () => {
    const r = sec.getBoundingClientRect();
    const span = Math.max(1, r.height - innerHeight);
    targetProg = Math.max(0, Math.min(1, -r.top / span));
    if (bar) bar.style.transform = `scaleX(${targetProg.toFixed(4)})`;
  };

  const tick = now => {
    raf = 0;
    if (!visible || document.hidden || calm) return;
    if (now - lastTick >= FRAME_MS) {
      lastTick = now;
      curProg += (targetProg - curProg) * 0.18;
      if (video.readyState >= 2 && video.duration && Number.isFinite(video.duration)) {
        const want = Math.min(video.duration - 0.05, Math.max(0, curProg * (video.duration - 0.06)));
        if (Math.abs((video.currentTime || 0) - want) > 0.015 && !video.seeking) {
          try { video.currentTime = want; } catch {}
        }
      }
    }
    if (visible) raf = requestAnimationFrame(tick);
  };

  const loadIO = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { ensureLoaded(); loadIO.disconnect(); }
  }, { rootMargin: '360px' });
  loadIO.observe(sec);

  const visIO = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !calm) {
      ensureLoaded();
      updateFromScroll();
      if (!raf) raf = requestAnimationFrame(tick);
    } else if (raf) {
      cancelAnimationFrame(raf); raf = 0;
    }
  }, { threshold: 0.01 });
  visIO.observe(sec);

  addEventListener('scroll', () => { if (visible) updateFromScroll(); }, { passive: true });

  let dragX = null, dragStartP = 0;
  sec.addEventListener('pointerdown', e => {
    if (e.target.closest('a,button')) return;
    dragX = e.clientX; dragStartP = targetProg;
  });
  sec.addEventListener('pointermove', e => {
    if (dragX === null) return;
    targetProg = Math.max(0, Math.min(1, dragStartP + (e.clientX - dragX) / Math.max(240, innerWidth * 0.5)));
    if (bar) bar.style.transform = `scaleX(${targetProg.toFixed(4)})`;
  }, { passive: true });
  addEventListener('pointerup', () => { dragX = null; });

  sec._v3Film = {
    ensureLoaded,
    scrub: async p => {
      await ensureLoaded();
      targetProg = curProg = Math.max(0, Math.min(1, p));
      if (bar) bar.style.transform = `scaleX(${targetProg.toFixed(4)})`;
      if (video.readyState >= 2 && video.duration) {
        const want = Math.min(video.duration - 0.05, Math.max(0, targetProg * (video.duration - 0.06)));
        await new Promise(res => {
          const fin = () => res();
          video.addEventListener('seeked', fin, { once: true });
          setTimeout(fin, 260);
          try { video.currentTime = want; } catch { fin(); }
        });
      }
      return { currentTime: +(video.currentTime || 0).toFixed(2), duration: +(video.duration || 0).toFixed(2), seekableEnd: video.seekable?.length ? +video.seekable.end(0).toFixed(2) : 0 };
    }
  };
}

function initCastingHeat(sec) {
  const cv = sec.querySelector('[data-casting-canvas]');
  if (!cv || calm) return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;

  let w = 0, h = 0, visible = false, raf = 0, lastT = 0, simT = 0;
  let ptrX = 0.66, ptrY = 0.52;

  const resize = () => {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = Math.max(1, Math.round(r.width * dpr));
    h = Math.max(1, Math.round(r.height * dpr));
    cv.width = w; cv.height = h;
  };
  resize();
  new ResizeObserver(resize).observe(cv);

  const N = innerWidth <= 760 ? 28 : 54;
  const sparks = Array.from({ length: N }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, sz: 2 }));
  const spawn = s => {

    s.x = (0.48 + Math.random() * 0.34) * w;
    s.y = (0.44 + Math.random() * 0.42) * h;
    s.vx = (Math.random() - 0.52) * 0.045 * w;
    s.vy = -(0.07 + Math.random() * 0.14) * h;
    s.max = 1.2 + Math.random() * 1.9;
    s.life = Math.random() * s.max;
    s.sz = (1.2 + Math.random() * 2.4) * (w / 1200 + 0.5);
  };
  sparks.forEach(spawn);

  sec.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    ptrX = (e.clientX - r.left) / r.width;
    ptrY = (e.clientY - r.top) / r.height;
  }, { passive: true });

  const draw = now => {
    raf = 0;
    if (!visible || document.hidden) return;
    const ms = now - lastT;
    if (ms >= FRAME_MS) {
      const dt = Math.min(0.08, Math.max(0.008, ms * 0.001));
      lastT = now;
      simT += dt;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < 4; i++) {
        const phase = simT * (0.9 + i * 0.22) + i * 1.7;
        const cx = (0.56 + i * 0.06 + Math.sin(phase) * 0.018) * w;
        const cy = (0.64 - ((simT * 0.14 + i * 0.25) % 0.48)) * h;
        const rx = w * (0.045 + i * 0.012);
        const ry = h * 0.16;
        const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, ry);
        g.addColorStop(0, 'rgba(255, 138, 36, 0.09)');
        g.addColorStop(0.5, 'rgba(220, 74, 12, 0.04)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(rx / ry, 1);
        ctx.beginPath();
        ctx.arc(0, 0, ry, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const s of sparks) {
        s.life -= dt;
        if (s.life <= 0) { spawn(s); s.life = s.max; }
        const dx = s.x - ptrX * w, dy = s.y - ptrY * h;
        const d2 = dx * dx + dy * dy + 1;
        if (d2 < (w * 0.16) ** 2) {
          const push = (1 - Math.sqrt(d2) / (w * 0.16)) * 0.18 * w * dt;
          s.x += (dx / Math.sqrt(d2)) * push;
        }
        s.x += (s.vx + Math.sin(simT * 3.1 + s.y * 0.02) * 0.016 * w) * dt;
        s.y += s.vy * dt;
        const k = Math.sin((s.life / s.max) * Math.PI);
        const g = ctx.createRadialGradient(s.x, s.y, 0.2, s.x, s.y, s.sz * 2.8);
        g.addColorStop(0, `rgba(255, 224, 136, ${(0.92 * k).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(255, 118, 22, ${(0.55 * k).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 48, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.sz * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    if (visible) raf = requestAnimationFrame(draw);
  };

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { lastT = performance.now(); raf = requestAnimationFrame(draw); }
    else if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
  }, { threshold: 0.02 }).observe(sec);
}

function initGemMacro(sec) {
  const img = sec.querySelector('[data-gems-img]');
  const cv = sec.querySelector('[data-gems-canvas]');
  if (!img || !cv) return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;

  let maskCanvas = null;
  let stones = [];

  const buildStoneMask = () => {
    if (maskCanvas || !img.naturalWidth) return;
    const S = 320;
    const off = document.createElement('canvas');
    off.width = S; off.height = S;
    const ox = off.getContext('2d', { willReadFrequently: true });
    ox.drawImage(img, 0, 0, S, S);
    const idata = ox.getImageData(0, 0, S, S);
    const d = idata.data;

    for (let i = 0; i < d.length; i += 4) {
      const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255;
      const hi = Math.max(0, Math.min(1, (lum - 0.34) / 0.52));
      const p = Math.pow(hi, 1.55);
      d[i] = Math.min(255, Math.round(d[i] * 1.15 + 42 * p));
      d[i + 1] = Math.min(255, Math.round(d[i + 1] * 1.12 + 38 * p));
      d[i + 2] = Math.min(255, Math.round(d[i + 2] * 1.08 + 52 * p));
      d[i + 3] = Math.round(p * 255);
    }
    ox.putImageData(idata, 0, 0);
    maskCanvas = off;

    stones = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 - Math.PI / 2;
      stones.push({ x: 0.5 + Math.cos(a) * 0.335, y: 0.5 + Math.sin(a) * 0.335, ang: a, r: 0.088, warm: true });
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      stones.push({ x: 0.5 + Math.cos(a) * 0.13, y: 0.5 + Math.sin(a) * 0.13, ang: a, r: 0.058, warm: false });
    }
    stones.push({ x: 0.5, y: 0.5, ang: 0.4, r: 0.072, warm: false });
  };

  if (img.complete && img.naturalWidth) buildStoneMask();
  else img.addEventListener('load', buildStoneMask, { once: true });

  let w = 0, h = 0, visible = false, raf = 0, lastT = 0, simT = 0, lastMove = -10;
  let ptrX = 0.5, ptrY = 0.32, smX = 0.5, smY = 0.32;
  const work = document.createElement('canvas');
  const wctx = work.getContext('2d');

  const resize = () => {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = Math.max(1, Math.round(r.width * dpr));
    h = Math.max(1, Math.round(r.height * dpr));
    cv.width = w; cv.height = h;
    work.width = w; work.height = h;
  };
  resize();
  new ResizeObserver(resize).observe(cv);

  const onPtr = (cx, cy) => {
    const r = img.getBoundingClientRect();
    if (!r.width || !r.height) return;
    ptrX = Math.max(0, Math.min(1, (cx - r.left) / r.width));
    ptrY = Math.max(0, Math.min(1, (cy - r.top) / r.height));
    lastMove = simT;
  };
  sec.addEventListener('pointermove', e => onPtr(e.clientX, e.clientY), { passive: true });
  sec.addEventListener('pointerdown', e => onPtr(e.clientX, e.clientY), { passive: true });

  const renderFacets = (lx, ly) => {
    ctx.clearRect(0, 0, w, h);
    if (!maskCanvas || !stones.length) return;
    const ir = img.getBoundingClientRect();
    const cr = cv.getBoundingClientRect();
    if (!ir.width || !cr.width) return;
    const sx = w / cr.width, sy = h / cr.height;
    const ox = (ir.left - cr.left) * sx, oy = (ir.top - cr.top) * sy;
    const iw = ir.width * sx, ih = ir.height * sy;

    wctx.globalCompositeOperation = 'source-over';
    wctx.clearRect(0, 0, w, h);

    wctx.drawImage(maskCanvas, ox, oy, iw, ih);

    wctx.globalCompositeOperation = 'source-in';
    const px = ox + lx * iw, py = oy + ly * ih;
    const beam = wctx.createRadialGradient(px, py, 4, px, py, iw * 0.34);
    beam.addColorStop(0, 'rgba(255, 253, 240, 0.96)');
    beam.addColorStop(0.38, 'rgba(255, 232, 168, 0.56)');
    beam.addColorStop(0.72, 'rgba(180, 218, 255, 0.14)');
    beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
    wctx.fillStyle = beam;
    wctx.fillRect(ox, oy, iw, ih);

    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(work, 0, 0);

    for (const st of stones) {
      const dist = Math.hypot(lx - st.x, ly - st.y);
      if (dist > 0.30) continue;
      const power = Math.pow(1 - dist / 0.30, 1.9);
      const cx = ox + st.x * iw, cy = oy + st.y * ih;
      const rad = st.r * iw;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(st.ang);
      ctx.scale(1.35, 0.52);
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, rad);
      if (st.warm) {
        g.addColorStop(0, `rgba(255, 252, 224, ${(power * 0.58).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(255, 218, 108, ${(power * 0.28).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 180, 40, 0)');
      } else {
        g.addColorStop(0, `rgba(255, 248, 255, ${(power * 0.56).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(176, 220, 255, ${(power * 0.26).toFixed(3)})`);
        g.addColorStop(1, 'rgba(120, 180, 255, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (power > 0.36) {
        const angL = Math.atan2(ly - st.y, lx - st.x);
        const shift = rad * 0.22;
        const sg = ctx.createRadialGradient(cx + Math.cos(angL) * shift, cy + Math.sin(angL) * shift, 1, cx + Math.cos(angL) * shift, cy + Math.sin(angL) * shift, rad * 0.55);
        sg.addColorStop(0, `rgba(140, 216, 255, ${(power * 0.24).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(140, 216, 255, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(angL) * shift, cy + Math.sin(angL) * shift, rad * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  const loop = now => {
    raf = 0;
    if (!visible || document.hidden || calm) return;
    const ms = now - lastT;
    if (ms >= FRAME_MS) {
      const dt = Math.min(0.08, Math.max(0.008, ms * 0.001));
      lastT = now;
      simT += dt;
      if (simT - lastMove > 2.4) {
        const ang = simT * 0.92;
        ptrX = 0.5 + Math.cos(ang) * 0.31;
        ptrY = 0.5 + Math.sin(ang) * 0.31;
      }
      smX += (ptrX - smX) * Math.min(1, dt * 8);
      smY += (ptrY - smY) * Math.min(1, dt * 8);
      renderFacets(smX, smY);
    }
    if (visible) raf = requestAnimationFrame(loop);
  };

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) {
      buildStoneMask();
      if (calm) renderFacets(0.42, 0.32);
      else if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); }
    } else if (raf) {
      cancelAnimationFrame(raf); raf = 0;
    }
  }, { threshold: 0.02 }).observe(sec);

  sec._v3Gems = { sweep: (lx, ly) => { buildStoneMask(); smX = ptrX = lx; smY = ptrY = ly; lastMove = simT + 5; renderFacets(lx, ly); } };
}

function initMetalWave(sec) {
  const layers = [...sec.querySelectorAll('[data-metal-layer]')];
  const btns = [...sec.querySelectorAll('[data-metal-set]')];
  const marks = [...sec.querySelectorAll('.v3-marks li')];
  if (!layers.length) return;

  const hydrate = im => {
    if (im?.dataset.src) {
      if (im.dataset.srcset) im.srcset = im.dataset.srcset;
      im.src = im.dataset.src;
      delete im.dataset.src;
      delete im.dataset.srcset;
    }
  };
  let active = 'yellow';

  const syncMarks = () => {
    marks.forEach(li => li.classList.toggle('is-active-mark', li.dataset.markGold === '1'));
  };

  const switchTo = (metal, originX = '50%', originY = '50%') => {
    if (!metal || metal === active) return;
    const nextLayer = layers.find(l => l.dataset.metalLayer === metal);
    const prevLayer = layers.find(l => l.dataset.metalLayer === active);
    if (!nextLayer) return;
    hydrate(nextLayer);

    active = metal;
    sec.dataset.plating = metal;
    btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.metalSet === metal)));
    syncMarks();

    if (calm) {
      layers.forEach(l => { l.classList.toggle('is-base', l === nextLayer); l.classList.remove('is-waving', 'is-wave-go'); });
      return;
    }
    layers.forEach(l => {
      if (l !== nextLayer && l !== prevLayer) l.classList.remove('is-base', 'is-waving', 'is-wave-go');
    });
    if (prevLayer) { prevLayer.classList.add('is-base'); prevLayer.classList.remove('is-waving', 'is-wave-go'); }
    nextLayer.style.setProperty('--wx', originX);
    nextLayer.style.setProperty('--wy', originY);
    nextLayer.classList.remove('is-base', 'is-wave-go');
    nextLayer.classList.add('is-waving');
    void nextLayer.offsetWidth;
    nextLayer.classList.add('is-wave-go');
    setTimeout(() => {
      if (active === metal) {
        layers.forEach(l => l.classList.remove('is-base', 'is-waving', 'is-wave-go'));
        nextLayer.classList.add('is-base');
      }
    }, 820);
  };

  btns.forEach((b, idx) => {
    b.addEventListener('pointerenter', () => hydrate(layers.find(l => l.dataset.metalLayer === b.dataset.metalSet)), { once: true });
    b.addEventListener('click', () => switchTo(b.dataset.metalSet, `${28 + idx * 22}%`, '62%'));
  });
  syncMarks();

  sec._v3Metals = { set: switchTo };
}

function initAtelierSpotlight(sec) {
  if (calm) return;
  sec.addEventListener('pointermove', e => {
    const r = sec.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = Math.max(15, Math.min(85, ((e.clientX - r.left) / r.width) * 100));
    const y = Math.max(15, Math.min(85, ((e.clientY - r.top) / r.height) * 100));
    sec.style.setProperty('--ax', `${x.toFixed(1)}%`);
    sec.style.setProperty('--ay', `${y.toFixed(1)}%`);
  }, { passive: true });
}

function initFinaleEmbers(sec) {
  const cv = sec.querySelector('[data-finale-canvas]');
  if (!cv || calm) return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;

  let w = 0, h = 0, visible = false, raf = 0, lastT = 0;
  const resize = () => {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = Math.max(1, Math.round(r.width * dpr));
    h = Math.max(1, Math.round(r.height * dpr));
    cv.width = w; cv.height = h;
  };
  resize();
  new ResizeObserver(resize).observe(cv);

  const N = innerWidth <= 760 ? 14 : 26;
  const pts = Array.from({ length: N }, () => ({ x: 0, y: 0, vy: 0, drift: 0, life: 0, max: 1, sz: 2 }));
  const spawn = p => {
    p.x = Math.random() * w;
    p.y = h * (0.68 + Math.random() * 0.34);
    p.vy = -(0.018 + Math.random() * 0.032) * h;
    p.drift = Math.random() * Math.PI * 2;
    p.max = 3.2 + Math.random() * 3.8;
    p.life = Math.random() * p.max;
    p.sz = (1.1 + Math.random() * 1.8) * (w / 1400 + 0.5);
  };
  pts.forEach(spawn);

  const tick = now => {
    raf = 0;
    if (!visible || document.hidden) return;
    const ms = now - lastT;
    if (ms >= FRAME_MS) {
      const dt = Math.min(0.08, Math.max(0.008, ms * 0.001));
      lastT = now;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of pts) {
        p.life -= dt;
        if (p.life <= 0) { spawn(p); p.life = p.max; }
        p.y += p.vy * dt;
        p.x += Math.sin(p.drift + p.y * 0.01) * 10 * dt;
        const k = Math.sin((p.life / p.max) * Math.PI) * 0.45;
        const g = ctx.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, p.sz * 3.2);
        g.addColorStop(0, `rgba(255, 178, 86, ${k.toFixed(3)})`);
        g.addColorStop(0.5, `rgba(210, 74, 14, ${(k * 0.48).toFixed(3)})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.sz * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    if (visible) raf = requestAnimationFrame(tick);
  };

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { lastT = performance.now(); raf = requestAnimationFrame(tick); }
    else if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
  }, { threshold: 0.02 }).observe(sec);
}

export function initV3Stages(root = document) {
  const s3 = root.querySelector('[data-v3-split]'); if (s3) initSketchSplit(s3);
  const s4 = root.querySelector('[data-v3-film]'); if (s4) initScrollFilm(s4);
  const s5 = root.querySelector('[data-v3-casting]'); if (s5) initCastingHeat(s5);
  const s6 = root.querySelector('[data-v3-gems]'); if (s6) initGemMacro(s6);
  const s7 = root.querySelector('[data-v3-metals]'); if (s7) initMetalWave(s7);
  const s8 = root.querySelector('[data-v3-atelier]'); if (s8) initAtelierSpotlight(s8);
  const s9 = root.querySelector('[data-v3-finale]'); if (s9) initFinaleEmbers(s9);
}
