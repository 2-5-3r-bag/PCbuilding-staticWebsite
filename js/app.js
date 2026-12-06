/* All JS goes HERE (vanilla, no libs). Loaded with defer on every guide page. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const TOTAL = 9;
  const NS = 'http://www.w3.org/2000/svg';
  const mm = location.pathname.match(/guide-(\d+)\.html/i);
  const N = Math.min(TOTAL, Math.max(1, mm ? +mm[1] : 1));
  const root = document.documentElement;
  const card = $('#stepCard');
  if (!card) return;

  /* ---------- helpers ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('pcb.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('pcb.' + k, JSON.stringify(v)); } catch {} }
  };
  const ss = {
    get(k) { try { return sessionStorage.getItem('pcb.' + k); } catch { return null; } },
    set(k, v) { try { sessionStorage.setItem('pcb.' + k, v); } catch {} },
    del(k) { try { sessionStorage.removeItem('pcb.' + k); } catch {} }
  };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const fmtMoney = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + ' ₮';
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';

  const tokens = new WeakMap();
  function countTo(node, to, fmt, from, dur = 900) {
    if (!node) return;
    const start = from != null ? from : (parseFloat(node.dataset.v) || 0);
    node.dataset.v = to;
    if (reduce || start === to) { node.textContent = fmt(to); return; }
    const id = {}; tokens.set(node, id);
    const t0 = performance.now();
    (function step(t) {
      if (tokens.get(node) !== id) return;
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      node.textContent = fmt(start + (to - start) * e);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- toast ---------- */
  let toastEl, toastTimer;
  function toast(msg, ms = 2800) {
    if (!toastEl) {
      toastEl = el('div', 'fx-toast');
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
  }

  /* ---------- done-state (persisted) ---------- */
  const pills = $$('.step-pill');
  let doneArr = store.get('done', null);
  if (!Array.isArray(doneArr)) {
    doneArr = pills.map((p, i) => (p.dataset.done === 'true' ? i + 1 : 0)).filter(Boolean);
    store.set('done', doneArr);
  }
  const done = new Set(doneArr.filter(n => n >= 1 && n <= TOTAL));
  const persist = () => store.set('done', [...done]);

  /* ---------- page transitions ---------- */
  let leaving = false;
  const cols = $$('.panel-col');
  function navigate(url, dir) {
    if (leaving) return;
    leaving = true;
    ss.set('dir', String(dir));
    if (reduce) { location.href = url; return; }
    card.classList.add(dir > 0 ? 'fx-leave-next' : 'fx-leave-prev');
    cols.slice(1).forEach(c => c.classList.add('fx-leave'));
    setTimeout(() => { location.href = url; }, 240);
  }
  const stepUrl = n => (pills[n - 1] ? pills[n - 1].href : `guide-${n}.html`);
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    leaving = false;
    $$('.fx-leave-next,.fx-leave-prev,.fx-leave').forEach(n => n.classList.remove('fx-leave-next', 'fx-leave-prev', 'fx-leave'));
  });

  const dir = ss.get('dir'); ss.del('dir');
  const enterCls = el => el.addEventListener('animationend', () => el.classList.remove('fx-enter-next', 'fx-enter-prev', 'fx-enter-soft'), { once: true });
  if (!reduce) {
    card.classList.add(dir === '1' ? 'fx-enter-next' : dir === '-1' ? 'fx-enter-prev' : 'fx-enter-soft');
    enterCls(card);
    cols.slice(1).forEach(c => { c.classList.add('fx-enter-soft'); enterCls(c); });
  }

  /* ---------- progress bar + count-up ---------- */
  const fill = $('.progress-fill'), meta = $$('.progress-meta span');
  if (fill) {
    const target = parseFloat(fill.style.width) || Math.round((N / TOTAL) * 100);
    let last = +store.get('lastPct', 0) || 0;
    if (last === target) last = 0;
    if (!reduce && target > 0) {
      fill.animate([{ transform: `scaleX(${last / target})` }, { transform: 'scaleX(1)' }],
        { duration: 1000, delay: 150, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    }
    setTimeout(() => countTo(meta[1], target, v => Math.round(v) + '%', last, 1000), 150);
    store.set('lastPct', target);
  }

  /* ---------- figure: install animation, ring ---------- */
  const fig = $('.step-figure');
  const svg = fig && $('svg', fig);
  const parts = $$('.new-part');
  const MOVES = { 1: [0, -90], 2: [120, 0], 3: [0, -100], 4: [0, -80], 5: [70, -70], 6: [0, -110], 7: [0, 100], 8: [-110, 40], 9: [110, 0] };
  let anims = [], installBtn = null;

  function ring(part) {
    try {
      const b = part.getBBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2;
      for (let i = 0; i < 2; i++) {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('class', 'fx-ring');
        c.setAttribute('cx', cx); c.setAttribute('cy', cy);
        c.setAttribute('r', Math.max(b.width, b.height) / 2);
        c.style.animationDelay = i * 0.18 + 's';
        c.addEventListener('animationend', () => c.remove());
        part.parentNode.appendChild(c);
      }
    } catch {}
  }

  function install() {
    if (!parts.length || reduce) return;
    anims.forEach(a => a.cancel());
    $$('.fx-ring', svg).forEach(r => r.remove());
    const [dx, dy] = MOVES[N] || [0, -80];
    if (installBtn) installBtn.setAttribute('aria-busy', 'true');
    anims = parts.map((part, i) => {
      part.style.transformBox = 'fill-box';
      part.style.transformOrigin = 'center';
      const a = part.animate([
        { transform: `translate(${dx}px,${dy}px) scale(1.15)`, opacity: 0, offset: 0 },
        { opacity: 1, offset: 0.3 },
        { transform: `translate(${dx * 0.06}px,${dy * 0.06}px) scale(1.1)`, opacity: 1, offset: 0.78 },
        { transform: 'translate(0,0) scale(.97)', offset: 0.9 },
        { transform: 'translate(0,0) scale(1)', opacity: 1, offset: 1 }
      ], { duration: 1500, delay: i * 250, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
      a.onfinish = () => { ring(part); if (i === parts.length - 1 && installBtn) installBtn.removeAttribute('aria-busy'); };
      return a;
    });
  }

  /* ---------- figure controls ---------- */
  let fanSpeed = reduce ? 0 : +store.get('fan', 45);
  let rgbOn = store.get('rgb', true) !== false;
  const hasSpin = fig && $$('.spin', fig).length > 0;

  function setFan(s, save = true) {
    fanSpeed = s;
    if (fig) {
      fig.classList.add('fx-fans');
      fig.classList.toggle('fan-off', s <= 0);
      fig.style.setProperty('--fan-dur', (3 - 2.75 * (s / 100)).toFixed(2) + 's');
    }
    if (save) store.set('fan', s);
  }
  function setRgb(on) {
    rgbOn = on;
    root.dataset.rgb = on ? 'on' : 'off';
    store.set('rgb', on);
    const b = $('.fx-rgb'); if (b) b.setAttribute('aria-pressed', String(on));
  }

  if (fig) {
    const bar = el('div', 'fx-bar', `
      ${parts.length ? '<button type="button" class="ghost-btn fx-replay">↻ Суулгалтыг дахин үзэх</button>' : ''}
      ${hasSpin ? `<label class="fx-slide"><span>Сэнсний хурд</span><input type="range" min="0" max="100" step="1" value="${fanSpeed}" aria-label="Сэнсний хурд"${reduce ? ' disabled' : ''}><output>${fanSpeed}%</output></label>` : ''}
      <button type="button" class="ghost-btn fx-rgb" aria-pressed="true">RGB гэрэл</button>
      <p class="fx-hint">← → алхам солих · R дахин тоглуулах · D дууссан гэж тэмдэглэх</p>`);
    fig.insertAdjacentElement('afterend', bar);

    installBtn = $('.fx-replay', bar);
    if (installBtn) installBtn.addEventListener('click', install);
    parts.forEach(p => { p.setAttribute('title', 'Дарж дахин үзэх'); p.addEventListener('click', install); });

    const range = $('input[type=range]', bar), out = $('output', bar);
    if (range) range.addEventListener('input', () => { setFan(+range.value); out.textContent = range.value + '%'; });
    $('.fx-rgb', bar).addEventListener('click', () => setRgb(!rgbOn));
    setFan(fanSpeed, false);
    setRgb(rgbOn);

    // subtle 3D tilt following the pointer
    if (!reduce && matchMedia('(pointer: fine)').matches) {
      fig.addEventListener('pointermove', e => {
        const r = fig.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        fig.style.transform = `perspective(900px) rotateY(${(x * 7).toFixed(2)}deg) rotateX(${(-y * 7).toFixed(2)}deg)`;
      });
      fig.addEventListener('pointerleave', () => { fig.style.transform = ''; });
    }
  }

  /* ---------- tips: scroll reveal ---------- */
  const tips = $$('.tip');
  tips.forEach((t, i) => { t.style.setProperty('--d', i); });

  /* ---------- checklist + running total ---------- */
  const NAMES = { 'Кейс': 1, 'Эх хавтан': 2, 'Процессор': 3, 'Санах ой': 4, 'M.2 SSD': 5, 'Хөргөгч': 6, 'PSU': 7, 'График карт': 8, 'Кейс сэнс': 9 };
  const list = $('.checklist-mini');
  const items = list ? $$('li', list).map((li, i) => {
    const name = ($('b', li) ? $('b', li).textContent : '').trim();
    const pm = li.textContent.match(/([\d\s\u00a0]+)\s*₮\s*$/);
    const o = { li, i, step: NAMES[name] || 0, price: pm ? parseInt(pm[1].replace(/\D/g, ''), 10) : 0 };
    li.style.setProperty('--i', i);
    if (o.step) {
      li.dataset.step = o.step;
      li.setAttribute('role', 'link'); li.tabIndex = 0;
      li.title = o.step === N ? 'Суулгалтыг дахин үзэх' : `Алхам ${o.step} руу очих`;
    }
    return o;
  }) : [];
  const allPrice = items.reduce((s, o) => s + o.price, 0);
  let totalBox = null;
  if (list) {
    totalBox = el('div', 'fx-total', `
      <div class="fx-total-row"><span>Суулгасан</span><b data-k="paid">0 ₮</b></div>
      <div class="fx-total-bar" aria-hidden="true"><i></i></div>
      <div class="fx-total-row fx-muted"><span>Нийт төсөв</span><span>${fmtMoney(allPrice)}</span></div>
      <button type="button" class="ghost-btn fx-reset">Явцыг цэвэрлэх</button>`);
    list.insertAdjacentElement('afterend', totalBox);
  }

  function paidSum() { return items.reduce((s, o) => s + (o.step && done.has(o.step) ? o.price : 0), 0); }
  function updateTotal(from, dur) {
    if (!totalBox) return;
    countTo($('[data-k=paid]', totalBox), paidSum(), fmtMoney, from, dur);
    $('.fx-total-bar i', totalBox).style.setProperty('--p', allPrice ? paidSum() / allPrice : 0);
  }

  /* ---------- done button ---------- */
  const doneRow = el('div', 'fx-done-row', `
    <button type="button" class="ghost-btn fx-done" aria-pressed="false">${CHECK}<span></span></button>
    <span class="fx-count" aria-live="polite"></span>`);
  const guideNav = $('.guide-nav', card);
  if (guideNav) guideNav.insertAdjacentElement('beforebegin', doneRow); else card.appendChild(doneRow);
  const doneBtn = $('.fx-done', doneRow), doneLbl = $('span', doneBtn), countEl = $('.fx-count', doneRow);

  function renderBasics() {
    pills.forEach((p, i) => { p.dataset.done = String(done.has(i + 1)); });
    const d = done.has(N);
    doneBtn.setAttribute('aria-pressed', String(d));
    if (N === TOTAL) {
      doneBtn.dataset.final = 'true';
      doneLbl.textContent = 'Угсралтыг дуусгах 🎉';
    } else {
      doneLbl.textContent = d ? 'Дууссан ✓' : 'Алхмыг дууссан гэж тэмдэглэх';
    }
    countEl.textContent = `Дууссан: ${done.size} / ${TOTAL}`;
  }
  function renderItems(stagger) {
    items.forEach((o, k) => {
      const apply = () => { o.li.dataset.done = String(!!(o.step && done.has(o.step))); };
      o.li.dataset.current = String(o.step === N);
      if (stagger && !reduce) { o.li.dataset.done = 'false'; setTimeout(apply, 500 + k * 70); } else apply();
    });
  }

  function setDone(n, val, silent) {
    const had = done.has(n);
    if (val) done.add(n); else done.delete(n);
    persist();
    renderBasics(); renderItems(false);
    const o = items.find(x => x.step === n);
    if (o && had !== val) { o.li.classList.add('fx-pop'); setTimeout(() => o.li.classList.remove('fx-pop'), 650); }
    updateTotal(null, 700);
    if (val && !silent && done.size === TOTAL) celebrate();
  }

  doneBtn.addEventListener('click', () => {
    if (N === TOTAL) {
      setDone(N, true, true);
      if (done.size === TOTAL) celebrate();
      else {
        const miss = [];
        for (let n = 1; n <= TOTAL; n++) if (!done.has(n)) miss.push(n);
        toast('Дутуу алхам: ' + miss.join(', ') + ' — эхлээд тэдгээрийг дуусгаарай');
        miss.forEach(n => { const p = pills[n - 1]; if (p) { p.classList.add('fx-nudge'); setTimeout(() => p.classList.remove('fx-nudge'), 1100); } });
      }
    } else {
      setDone(N, !done.has(N));
    }
  });

  // reset with two-click confirm
  if (totalBox) {
    const rb = $('.fx-reset', totalBox); let armed = false, t;
    rb.addEventListener('click', () => {
      if (!armed) { armed = true; rb.textContent = 'Баталгаажуулах уу?'; t = setTimeout(() => { armed = false; rb.textContent = 'Явцыг цэвэрлэх'; }, 3000); return; }
      clearTimeout(t); armed = false; rb.textContent = 'Явцыг цэвэрлэх';
      done.clear(); persist(); renderBasics(); renderItems(false); updateTotal(null, 600);
      toast('Явц цэвэрлэгдлээ');
    });
  }

  /* ---------- confetti + celebration ---------- */
  function confetti() {
    const cv = el('canvas', 'fx-confetti'); cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    const ctx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    const colors = ['#ff3d7f', '#ffb020', '#2fd18f', '#25c8ff', '#8b5cf6', '#a78bfa'];
    const ps = Array.from({ length: 170 }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 160, y: innerHeight * 0.6,
      vx: (Math.random() - 0.5) * 18, vy: -(9 + Math.random() * 13),
      w: 6 + Math.random() * 6, h: 4 + Math.random() * 6,
      r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4,
      c: colors[(Math.random() * colors.length) | 0]
    }));
    const t0 = performance.now(); let prev = t0;
    (function frame(t) {
      const dt = Math.min((t - prev) / 16.7, 2); prev = t;
      const life = (t - t0) / 3400;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.globalAlpha = Math.max(0, Math.min(1, (1 - life) * 3));
      ps.forEach(p => {
        p.vy += 0.34 * dt; p.vx *= 0.992; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      });
      if (life < 1) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }
  function celebrate() {
    toast('🎉 Баяр хүргэе! Таны компьютер бүрэн угсарлаа!', 5000);
    if (reduce) return;
    confetti();
    const tb = $('.topbar');
    if (tb) { tb.classList.add('fx-burst'); setTimeout(() => tb.classList.remove('fx-burst'), 3300); }
    const prev = fanSpeed; setFan(100, false);
    setTimeout(() => setFan(prev, false), 4000);
  }

  /* ---------- click + keyboard navigation ---------- */
  addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const li = e.target.closest && e.target.closest('.checklist-mini li[data-step]');
    if (li) { const n = +li.dataset.step; if (n === N) install(); else navigate(stepUrl(n), n > N ? 1 : -1); return; }
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const m = a.getAttribute('href').match(/guide-(\d+)\.html(?:[?#].*)?$/);
    if (!m) return;
    const n = +m[1];
    if (n < 1 || n > TOTAL || n === N) return;
    if (a.matches('.nav-btn.primary')) setDone(N, true, true);
    e.preventDefault();
    navigate(a.href, n > N ? 1 : -1);
  });
  if (list) list.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('li[data-step]')) { e.preventDefault(); e.target.click(); }
  });

  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === 'ArrowRight') {
      if (N < TOTAL) { setDone(N, true, true); navigate(stepUrl(N + 1), 1); }
      else toast('Энэ бол сүүлчийн алхам — «Угсралтыг дуусгах» товчийг дарна уу');
    } else if (e.key === 'ArrowLeft') {
      if (N > 1) navigate(stepUrl(N - 1), -1);
    } else if (e.key === 'r' || e.key === 'R') install();
    else if (e.key === 'd' || e.key === 'D') doneBtn.click();
  });

  /* ---------- boot ---------- */
  root.classList.add('fx-boot');
  renderBasics();
  items.forEach(o => { o.li.dataset.done = 'false'; o.li.dataset.current = String(o.step === N); o.li.classList.add('fx-li'); });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    root.classList.remove('fx-boot');
    renderItems(true);
    updateTotal(0, 500 + items.length * 70);
    if (!reduce && tips.length) {
      tips.forEach(t => t.classList.add('fx-tip'));
      const reveal = t => {
        t.classList.add('in');
        t.addEventListener('transitionend', function f(ev) {
          if (ev.propertyName !== 'opacity') return;
          t.classList.remove('fx-tip', 'in'); t.style.removeProperty('--d'); t.removeEventListener('transitionend', f);
        });
      };
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { io.unobserve(en.target); reveal(en.target); } }), { threshold: 0.2 });
        tips.forEach(t => io.observe(t));
      } else tips.forEach(reveal);
    }
    setTimeout(install, dir ? 500 : 350);
  }));
})();
