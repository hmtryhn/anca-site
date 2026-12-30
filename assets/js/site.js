const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
const saver = navigator.connection && navigator.connection.saveData;

const bar = $('.bar'), burger = $('.burger');
const closeNav = () => { bar?.classList.remove('open'); burger?.setAttribute('aria-expanded', 'false'); $('.lang')?.removeAttribute('open'); };
burger?.addEventListener('click', () => burger.setAttribute('aria-expanded', bar.classList.toggle('open')));
document.addEventListener('click', e => { const l = $('.lang[open]'); if (l && !l.contains(e.target)) l.open = false; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeNav(); });

const v360First = $('.v360');
if (v360First && gl) {
  let v360Loaded = false;
  const loadV360 = () => { if (v360Loaded) return; v360Loaded = true; import('./viewer.js').then(m => m.init()); };
  if (v360First.getBoundingClientRect().top < innerHeight + 220) loadV360();
  else {
    const vio = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { vio.disconnect(); loadV360(); } }, { rootMargin: '260px' });
    $$('.v360').forEach(el => vio.observe(el));
  }
}

if (!calm) {
  const io = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: on }) => {
    if (on) { if (!v.src && v.dataset.src) v.src = v.dataset.src; v.play().catch(() => {}); }
    else if (v.src) v.pause();
  }), { threshold: .2 });
  $$('video[data-src]').forEach(v => io.observe(v));
}

$$('form.req[data-static-form]').forEach(f => {
  let activeVia = 'wa';
  $$('button[data-send-via]', f).forEach(btn => {
    btn.addEventListener('click', () => { activeVia = btn.dataset.sendVia || 'wa'; });
  });
  f.addEventListener('submit', e => {
    e.preventDefault();
    const st = $('[role="status"]', f);
    const nameEl = $('input[name="name"]', f);
    const contactEl = $('input[name="contact"]', f);
    const noteEl = $('textarea[name="note"]', f);
    const countryEl = $('input[name="country"]', f);

    const name = (nameEl?.value || '').trim();
    const contact = (contactEl?.value || '').trim();
    const note = (noteEl?.value || '').trim();
    const country = (countryEl?.value || '').trim();

    if (name.length < 2 || contact.length < 5 || note.length < 2) {
      if (st) st.textContent = f.dataset.err || '';
      if (name.length < 2) nameEl?.focus();
      else if (contact.length < 5) contactEl?.focus();
      else noteEl?.focus();
      return;
    }

    const via = e.submitter?.dataset?.sendVia || activeVia || 'wa';
    const d = f.dataset;
    const lines = [
      d.hello || '',
      '',
      (d.lblName || 'Name') + ': ' + name,
      (d.lblContact || 'Contact') + ': ' + contact,
    ];
    if (country) lines.push((d.lblCountry || 'Country') + ': ' + country);
    lines.push('', (d.lblNote || 'Message') + ':', note);

    let href = '';
    if (via === 'mail') {
      const body = lines.join('\r\n').replace(/\r?\n/g, '\r\n');
      const subj = (d.subj || 'ANCA') + ' - ' + name;
      href = 'mailto:' + d.mail + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
    } else {
      const text = lines.join('\n').replace(/\r\n/g, '\n');
      href = 'https://wa.me/' + d.wa + '?text=' + encodeURIComponent(text);
    }

    f.dataset.lastHref = href;
    f.dataset.lastVia = via;

    let trigger = null;
    if (st) {
      st.textContent = '';
      st.append(document.createTextNode((via === 'mail' ? d.okMail : d.okWa) || ''));
      const a = document.createElement('a');
      a.href = href;
      a.textContent = (via === 'mail' ? d.openMail : d.openWa) || '';
      if (via !== 'mail') { a.target = '_blank'; a.rel = 'noopener'; }
      st.append(a);
      trigger = a;
    }

    try { trigger?.click(); } catch {}
  });
});

const darkTop = $('[data-dark-top]');
if (bar && darkTop) {
  const tonedSecs = $$('[data-bar-tone]', darkTop);
  const s2 = $('.j-02', darkTop);
  const syncBar = () => {
    const probeY = (bar.offsetHeight || 64) * 0.55;
    let overDark = true;
    if (tonedSecs.length) {
      for (const sec of tonedSecs) {
        const r = sec.getBoundingClientRect();
        if (r.top <= probeY && r.bottom > probeY) {
          overDark = sec.dataset.barTone !== 'light';
          break;
        }
      }
    } else if (s2) {
      overDark = s2.getBoundingClientRect().bottom > (bar.offsetHeight || 64) + 6;
    }
    bar.classList.toggle('is-over-dark', overDark);
    bar.classList.toggle('is-scrolled', scrollY > 24);
  };
  bar.classList.add('is-home-overlay', 'is-over-dark');
  addEventListener('scroll', syncBar, { passive: true });
  addEventListener('resize', syncBar, { passive: true });
  syncBar();
}

const journey = $('[data-journey]');
if (journey) {
  const THEME_THREAD = {
    paper: '#2a2825', draft: '#47433b', studio: '#5c616a', wax: '#4cd2a8',
    plaster: '#7a756c', molten: '#ff9a38', filed: '#3a3b3e', mirror: '#8e8677',
    setting: '#c6d6ee', plating: '#b68a38', final: '#1a1b1d'
  };
  const secs = $$('[data-j-theme]', journey);

  const forgeHeroSec = $('[data-forge-hero]', journey);
  if (forgeHeroSec && gl && !saver) {
    import('./forge-stage.js').then(m => m.mountForgeHero(forgeHeroSec)).catch(err => console.warn('forge hero fallback', err));
  }
  const cushionSec = $('[data-cushion-stage]', journey);
  if (cushionSec && gl && !saver) {
    let cushionStarted = false;
    const startCushion = () => {
      if (cushionStarted) return;
      cushionStarted = true;
      import('./forge-stage.js').then(m => m.mountCushionStage(cushionSec)).catch(err => console.warn('cushion stage fallback', err));
    };
    const cio = new IntersectionObserver(es => {
      if (es[0]?.isIntersecting) { cio.disconnect(); startCushion(); }
    }, { rootMargin: '0px', threshold: 0.02 });
    cio.observe(cushionSec);
  }

  if (journey.classList.contains('j-v3')) {
    const v3ImgIO = new IntersectionObserver(es => es.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      target.parentElement?.querySelectorAll('source[data-v3-srcset]').forEach(s => { s.srcset = s.dataset.v3Srcset; delete s.dataset.v3Srcset; });
      if (target.dataset.v3Srcset) { target.srcset = target.dataset.v3Srcset; delete target.dataset.v3Srcset; }
      if (target.dataset.v3Src) { target.src = target.dataset.v3Src; delete target.dataset.v3Src; }
      v3ImgIO.unobserve(target);
    }), { rootMargin: '220px' });
    $$('img[data-v3-src]', journey).forEach(im => v3ImgIO.observe(im));
    import('./v3-stages.js').then(m => m.initV3Stages(journey)).catch(err => console.warn('v3 stages', err));
  }

  let raf = 0;
  const onScroll = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const maxS = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const prog = Math.max(0, Math.min(1, scrollY / maxS));
      journey.style.setProperty('--j-progress', prog.toFixed(4));
      const mid = innerHeight * 0.45;
      for (const s of secs) {
        const r = s.getBoundingClientRect();
        if (r.top <= mid && r.bottom >= mid) {
          const th = s.dataset.jTheme;
          if (th) journey.dataset.jActive = th;
          if (THEME_THREAD[th]) journey.style.setProperty('--thread-color', THEME_THREAD[th]);
          break;
        }
      }
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}
