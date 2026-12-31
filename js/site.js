/* JisuLife sample — motion engine. No libraries.
   One loop reads the scroll, turns its speed into "wind", and everything hangs off that. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.toggle('still', still);

  /* ---------- toast ---------- */
  let toastT;
  function toast(msg) {
    let t = $('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('on'), 2800);
  }

  /* ---------- cart (sample only, nothing is ordered) ---------- */
  const cartN = $('.cart-n');
  let cart = +(sessionStorage.getItem('jl-cart') || 0);
  function paintCart(bump) {
    if (!cartN) return;
    cartN.textContent = cart;
    cartN.classList.toggle('has', cart > 0);
    if (bump) { cartN.classList.remove('bump'); void cartN.offsetWidth; cartN.classList.add('bump'); }
  }
  paintCart(false);
  function addToCart(fromEl, qty, label) {
    const land = () => {
      cart += qty; sessionStorage.setItem('jl-cart', cart); paintCart(true);
      toast(label + ' added. This is a sample page, so nothing is ordered.');
    };
    const target = $('.icon-btn.cart');
    if (still || !target || !fromEl.animate) return land();
    const a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect();
    const dot = document.createElement('i'); dot.className = 'fly'; document.body.append(dot);
    const x0 = a.left + a.width / 2 - 8, y0 = a.top + a.height / 2 - 8;
    const x1 = b.left + b.width / 2 - 8, y1 = b.top + b.height / 2 - 8;
    dot.animate([
      { transform: `translate(${x0}px, ${y0}px) scale(1.6)` },
      { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 90}px) scale(1.2)`, offset: .5 },
      { transform: `translate(${x1}px, ${y1}px) scale(.5)` }
    ], { duration: 620, easing: 'cubic-bezier(.3,.6,.3,1)' }).onfinish = () => { dot.remove(); land(); };
  }
  $('.icon-btn.cart')?.addEventListener('click', () => toast(cart ? `${cart} in the cart. Checkout is not part of this sample.` : 'The cart is empty.'));

  /* ---------- split headline letters so the wind can lean them ---------- */
  $$('.lean').forEach((h) => {
    const words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.textContent = '';
    let i = 0;
    words.forEach((w, wi) => {
      const ws = document.createElement('span'); ws.className = 'w'; ws.setAttribute('aria-hidden', 'true');
      [...w].forEach((ch) => { const l = document.createElement('span'); l.className = 'l'; l.style.setProperty('--i', i++ % 7); l.textContent = ch; ws.append(l); });
      h.append(ws);
      if (wi < words.length - 1) h.append(' ');
    });
  });

  /* ---------- pendulums: anything that hangs ---------- */
  const pends = [];
  function hang(el, o = {}) {
    const p = { el, th: 0, om: 0, k: o.k || 34, c: o.c || 1.9, gain: o.gain || 1, ph: Math.random() * 6.28, live: true };
    pends.push(p);
    return p;
  }
  const kick = (p, v) => { if (p) p.om += v; };

  /* ---------- the rail ---------- */
  const track = $('.rail-track');
  let railVel = 0, lastLeft = 0;
  const hangers = $$('.hanger');
  const hangPend = new Map();
  hangers.forEach((h) => hangPend.set(h, hang($('.swing', h), { gain: .8 + Math.random() * .5 })));

  function markMid() {
    if (!track) return;
    const c = track.getBoundingClientRect(); const mid = c.left + c.width / 2;
    let best, bd = 1e9;
    hangers.forEach((h) => { const r = h.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = h; } });
    hangers.forEach((h) => h.classList.toggle('mid', h === best));
  }
  if (track) {
    track.addEventListener('scroll', () => {
      const d = track.scrollLeft - lastLeft; lastLeft = track.scrollLeft;
      railVel += d; markMid();
    }, { passive: true });
    track.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const h = e.target.closest('.hanger'); if (h) kick(hangPend.get(h), e.movementX * 1.4);
    });
    addEventListener('resize', markMid);
    markMid();
    // a first gust, so the page arrives already moving
    if (!still) setTimeout(() => hangers.forEach((h, i) => kick(hangPend.get(h), -150 - i * 22)), 350);
  }

  /* ---------- off the rail: the detail sheet ---------- */
  const sheet = $('.offrail');
  let sheetPends = [];
  function openSheet(h) {
    const d = h.dataset, srcImg = $('img', h);
    const img = $('.offrail-hang img', sheet);
    img.src = srcImg.currentSrc || srcImg.src; img.alt = srcImg.alt;
    $('h2', sheet).textContent = d.name;
    $('.blurb', sheet).textContent = d.blurb;
    $('.price', sheet).innerHTML = d.price + (d.was ? ` <s>${d.was}</s>` : '');
    const cols = (d.colours || '').split(',').filter(Boolean).map((c) => c.split(':'));
    $('.cols', sheet).textContent = cols.length ? cols.map((c) => c[0]).join(', ') : '';
    const tags = $('.tags', sheet); tags.textContent = '';
    cols.slice(0, 4).forEach((c, i) => {
      const t = document.createElement('span'); t.className = 'tag'; t.style.setProperty('--c', c[1]); t.style.setProperty('--len', 16 + ((i * 2) % 3) * 16 + 'px');
      t.innerHTML = '<i></i><b></b>'; tags.append(t);
    });
    const cta = $('.btn', sheet);
    cta.textContent = 'See the ' + d.short;
    cta.onclick = (e) => {
      if (d.href) { srcImg.style.viewTransitionName = 'none'; img.style.viewTransitionName = 'life9s'; location.href = d.href; return; }
      e.preventDefault(); toast('In this sample only the Life9S page is built.');
    };
    const first = srcImg.getBoundingClientRect();
    sheet.showModal();
    if (still || !img.animate) return;
    const last = img.getBoundingClientRect();
    const sx = first.width / last.width;
    img.animate([
      { transform: `translate(${first.left + first.width / 2 - (last.left + last.width / 2)}px, ${first.top - last.top}px) scale(${sx})`, transformOrigin: '50% 0' },
      { transform: 'none', transformOrigin: '50% 0' }
    ], { duration: 560, easing: 'cubic-bezier(.2,.9,.25,1)' });
    sheetPends = [hang($('.offrail-hang', sheet), { gain: .6 })];
    kick(sheetPends[0], 190);
    $$('.tag', sheet).forEach((t, i) => {
      t.animate([{ transform: 'translateY(-140%)' }, { transform: 'none' }], { duration: 480, delay: 120 + i * 70, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'backwards' });
      const p = hang(t, { k: 60, c: 2.4, gain: 1.6 }); sheetPends.push(p);
      setTimeout(() => kick(p, 260 - i * 40), 420 + i * 70);
    });
  }
  function closeSheet() {
    sheetPends.forEach((p) => { p.live = false; const i = pends.indexOf(p); if (i > -1) pends.splice(i, 1); p.el.style.transform = ''; });
    sheetPends = [];
    sheet.close();
  }
  if (sheet) {
    hangers.forEach((h) => $('.hanger-btn', h).addEventListener('click', () => {
      if (!h.classList.contains('mid') && innerWidth < 900) { h.scrollIntoView({ behavior: still ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); return; }
      openSheet(h);
    }));
    $('.offrail-close', sheet).addEventListener('click', closeSheet);
    sheet.addEventListener('cancel', (e) => { e.preventDefault(); closeSheet(); });
  }

  /* ---------- product page: colours ---------- */
  const V = window.JL_VARIANTS;
  if (V) {
    const photo = $('.photo'), tagBtns = $$('.ctag'), now = $('.priceline .now'), was = $('.priceline s'), save = $('.priceline .save');
    const cname = $('.buy .cname'), cnote = $('.buy .cnote'), addBtn = $('#add'), qtyOut = $('.qty output');
    const bar = $('.buybar'), barBtn = $('#bar-add');
    let cur = V.find((v) => v.def) || V[0], qty = 1;
    tagBtns.forEach((b) => hang(b, { k: 55, c: 2.2, gain: 1.5 }));
    function choose(v, btn, user) {
      cur = v;
      tagBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn));
      if (user) {
        const img = new Image(); img.src = 'img/' + v.img + '.webp'; img.alt = 'Life9S in ' + v.name + ' with its box and strap'; img.width = 900; img.height = 900;
        const r = btn.getBoundingClientRect(), pr = photo.getBoundingClientRect();
        img.style.setProperty('--gx', clamp((r.left + r.width / 2 - pr.left) / pr.width) * 100 + '%');
        img.className = 'in';
        const old = $$('img', photo);
        photo.append(img);
        setTimeout(() => old.forEach((o) => o.remove()), 750);
        const p = pends.find((q) => q.el === btn); kick(p, 240);
        now.classList.remove('tick'); void now.offsetWidth; now.classList.add('tick');
      }
      $('.soldout', photo)?.remove();
      if (!v.stock) { const s = document.createElement('span'); s.className = 'soldout'; s.textContent = 'Sold out'; photo.append(s); }
      now.textContent = 'RM ' + v.price; was.textContent = 'RM ' + v.was; save.textContent = 'Save RM ' + (v.was - v.price);
      cname.textContent = v.name; cnote.textContent = v.stock ? 'In stock, ships from Selangor' : 'Sold out in this colour';
      [addBtn, barBtn].forEach((b) => { b.disabled = !v.stock; });
      addBtn.textContent = v.stock ? 'Add to cart' : 'Sold out';
      barBtn.textContent = v.stock ? 'Add' : 'Sold out';
      $('.dot', bar).style.setProperty('--c', v.hex);
      $('.bb-t b', bar).textContent = 'Life9S, ' + v.name;
      $('.bb-t span', bar).textContent = 'RM ' + v.price;
    }
    tagBtns.forEach((b, i) => b.addEventListener('click', () => choose(V[i], b, true)));
    choose(cur, tagBtns[V.indexOf(cur)], false);
    $$('.qty button').forEach((b) => b.addEventListener('click', () => { qty = clamp(qty + +b.dataset.d, 1, 9); qtyOut.textContent = qty; }));
    const add = (e) => addToCart(e.currentTarget, qty, `${qty} × Life9S in ${cur.name}`);
    addBtn.addEventListener('click', add); barBtn.addEventListener('click', add);
    new IntersectionObserver(([en]) => bar.classList.toggle('on', !en.isIntersecting && en.boundingClientRect.top < 0), { threshold: 0 }).observe($('.buy-row'));
    const hero = $('.p-rail .swing'); if (hero) { const p = hang(hero, { gain: .7 }); if (!still) setTimeout(() => kick(p, -170), 300); }
  }

  /* ---------- wind tunnel ---------- */
  const tunnel = $('.tunnel');
  let streaks = [], ctx, cw = 0, ch = 0;
  if (tunnel && !still) {
    const cv = $('canvas', tunnel); ctx = cv.getContext('2d');
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); cw = cv.clientWidth; ch = cv.clientHeight; cv.width = cw * d; cv.height = ch * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    size(); addEventListener('resize', size);
    streaks = Array.from({ length: 64 }, () => ({ x: Math.random(), y: Math.random(), l: 30 + Math.random() * 120, s: .3 + Math.random() * .9, a: .12 + Math.random() * .5 }));
  }
  const chaps = tunnel ? $$('.chap', tunnel) : [];
  const figs = chaps.map((c) => { const f = $('.fig', c); return { el: f, to: +f.dataset.to, dec: +(f.dataset.dec || 0) }; });
  function runTunnel(dt, vel) {
    const r = tunnel.getBoundingClientRect(), vh = innerHeight;
    if (r.bottom < 0 || r.top > vh) return;
    const pin = clamp(-r.top / (r.height - vh));
    const stick = tunnel.firstElementChild;
    const k = clamp((pin - .1) / .16);
    stick.style.setProperty('--k', k.toFixed(3));
    stick.style.setProperty('--pin', pin.toFixed(4));
    const n = chaps.length;
    chaps.forEach((c, i) => {
      const loc = pin * n - i;
      const o = i === 0 ? clamp((1 - loc) / .18) * 1 : (i === n - 1 ? clamp(loc / .18) : clamp(loc / .18) * clamp((1 - loc) / .18));
      c.style.opacity = o.toFixed(3);
      c.style.transform = `translateY(${((.5 - clamp(loc)) * 36).toFixed(1)}px)`;
      if (o > 0) { const f = figs[i]; f.el.textContent = (f.to * ease(clamp((i === 0 ? loc + .35 : loc) / .5))).toFixed(f.dec); }
    });
    const speed = .25 + pin * 3.2 + Math.min(Math.abs(vel) * .06, 2.5);
    const fan = $('.tunnel-fan', tunnel);
    fan.style.setProperty('--jx', (Math.sin(performance.now() / 31) * speed * .7).toFixed(2) + 'px');
    fan.style.setProperty('--jy', (Math.cos(performance.now() / 23) * speed * .5).toFixed(2) + 'px');
    fan.style.setProperty('--tilt', (-2 - pin * 5).toFixed(2) + 'deg');
    if (!ctx) return;
    ctx.clearRect(0, 0, cw, ch);
    ctx.lineCap = 'round'; ctx.lineWidth = 2;
    const col = k > .5 ? '255,255,255' : '0,84,255';
    for (const s of streaks) {
      s.x += s.s * speed * dt * .55; if (s.x > 1.2) { s.x = -.3; s.y = Math.random(); }
      const x = s.x * cw, y = s.y * ch, len = s.l * (.5 + speed * .55);
      ctx.strokeStyle = `rgba(${col},${(s.a * (.35 + k * .2)).toFixed(3)})`;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - len, y); ctx.stroke();
    }
  }

  /* ---------- scroll scenes ---------- */
  const scenes = $$('[data-scene]');
  const cards = $$('.card');
  cards.forEach((c, i) => c.style.setProperty('--n', i));
  const ring = $('.ring'), ringN = ring && $('b', ring);
  const leanEls = $$('.lean, .p-ghost');
  const ticker = $('.ticker-run');
  const top = $('.top');
  let sy = scrollY, vel = 0, wind = 0, tPrev = performance.now(), tick = 0, lastDir = 0;

  function frame(t) {
    const dt = Math.min((t - tPrev) / 1000, .05); tPrev = t;
    const y = scrollY, d = y - sy; sy = y;
    vel += (d - vel) * .3;
    wind += (clamp(vel / 38, -1, 1) - wind) * .14;
    const vh = innerHeight;

    if (top && Math.abs(d) > 2) { const dir = d > 0 && y > 120 ? 1 : -1; if (dir !== lastDir) { top.classList.toggle('away', dir === 1); lastDir = dir; } }

    if (!still) {
      leanEls.forEach((el) => el.style.setProperty('--wind', wind.toFixed(3)));
      if (ticker) { tick += dt * 46 + Math.abs(d) * .7; const half = ticker.scrollWidth / 2; ticker.style.transform = `translateX(${-(tick % half).toFixed(1)}px)`; }

      railVel *= .8;
      const drive = -vel * 13 - railVel * 9;
      for (const p of pends) {
        if (!p.live) continue;
        const breeze = Math.sin(t / 1000 * .9 + p.ph) * 55 + Math.sin(t / 1000 * 2.3 + p.ph * 2) * 18;
        p.om += (-p.k * p.th - p.c * p.om + drive * p.gain + breeze) * dt;
        p.th = clamp(p.th + p.om * dt, -30, 30);
        p.el.style.transform = `rotate(${p.th.toFixed(2)}deg)`;
      }

      for (const el of scenes) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -80 || r.top > vh + 80) continue;
        el.style.setProperty('--p', clamp((vh - r.top) / (vh + r.height)).toFixed(4));
      }
      cards.forEach((c, i) => {
        const nx = cards[i + 1]; if (!nx) return;
        const a = c.getBoundingClientRect(), b = nx.getBoundingClientRect();
        if (a.bottom < 0 || a.top > vh) return;
        c.style.setProperty('--cover', clamp(1 - (b.top - a.top) / a.height).toFixed(3));
      });
      if (ring) {
        const r = ring.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh) { const f = ease(clamp((vh - r.top) / (vh * .75) - .15)); ring.style.setProperty('--fill', f.toFixed(3)); ringN.textContent = Math.round(22 * f); }
      }
      if (tunnel) runTunnel(dt, vel);
    }
    requestAnimationFrame(frame);
  }
  if (still) { if (ring) { ring.style.setProperty('--fill', 1); ringN.textContent = 22; } figs.forEach((f) => { f.el.textContent = f.to.toFixed(f.dec); }); }
  requestAnimationFrame(frame);
})();
