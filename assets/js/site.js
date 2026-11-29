/* «Ліхтар» — концепт Velira. Рух: ніч → надріз → ранок → вечір. */
(function () {
  'use strict';
  var d = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var motion = d.classList.contains('motion-ok') && window.gsap && window.ScrollTrigger;
  if (!motion) d.classList.remove('motion-ok');
  var isWide = window.matchMedia('(min-width: 900px)').matches;

  /* ---------- Полиця: години й залишки ---------- */
  var items = $$('.item');
  var hourEl = $('.shelf__hour');
  function setHour(h, animate) {
    hourEl.textContent = h + ':00';
    items.forEach(function (it) {
      var left = JSON.parse(it.getAttribute('data-left'))[h];
      var n = $('.item__n', it), btn = $('.item__btn', it);
      var from = parseInt(n.textContent, 10) || 0;
      if (animate && motion && from !== left) {
        var o = { v: from };
        gsap.to(o, { v: left, duration: 0.45, ease: 'power2.out', onUpdate: function () { n.textContent = Math.round(o.v); } });
      } else { n.textContent = left; }
      it.classList.toggle('is-out', left === 0);
      btn.textContent = left === 0 ? 'На завтра' : 'Відкласти';
    });
  }
  $$('.hour').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.hour').forEach(function (x) { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
      b.classList.add('is-on'); b.setAttribute('aria-pressed', 'true');
      setHour(b.getAttribute('data-hour'), true);
    });
  });
  // полиця відкривається на тій самій годині, що й перший екран (удень — 12:00, увечері — 17:00, уночі й зранку — 7:00)
  var h0 = d.getAttribute('data-shelf'), b0 = h0 && $('.hour[data-hour="' + h0 + '"]');
  if (b0 && h0 !== '7') {
    $$('.hour').forEach(function (x) { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
    b0.classList.add('is-on'); b0.setAttribute('aria-pressed', 'true');
    setHour(h0, false);
  }

  /* ---------- Відкласти: вибір з полиці ---------- */
  $$('[data-pick]').forEach(function (a) {
    a.addEventListener('click', function () {
      var r = $('input[name="loaf"][value="' + a.getAttribute('data-pick') + '"]');
      if (r) r.checked = true;
    });
  });

  /* ---------- Форма (концепт: нічого не надсилає) ---------- */
  var form = $('.form'), out = $('.form__out');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.elements.name, phone = form.elements.phone;
    var okName = name.value.trim().length > 0;
    var okPhone = phone.value.replace(/\D/g, '').length >= 10;
    name.setAttribute('aria-invalid', okName ? 'false' : 'true');
    phone.setAttribute('aria-invalid', okPhone ? 'false' : 'true');
    out.textContent = '';
    if (!okName || !okPhone) {
      out.textContent = !okName ? 'Напишіть ім\'я — його покладуть на хлібину.' : 'Перевірте телефон: потрібно щонайменше 10 цифр.';
      (!okName ? name : phone).focus();
      return;
    }
    var loaf = form.querySelector('input[name="loaf"]:checked');
    var loafName = loaf ? loaf.parentNode.querySelector('span').textContent : '';
    var b = document.createElement('b'); b.textContent = loafName + ', ' + form.elements.time.value + ', ' + name.value.trim();
    out.appendChild(document.createTextNode('Відкладено (у концепті): '));
    out.appendChild(b);
    out.appendChild(document.createTextNode('. Це демо Velira — заявка нікуди не пішла. У справжньому сайті пекар отримає її в Telegram.'));
  });

  /* ---------- Постійна кнопка «Відкласти» ---------- */
  var dock = $('.dock'), heroEl = $('.hero'), sigEl = $('.sig'), resEl = $('.reserve'), shelfBox = $('.shelf');
  function dockCheck() {
    var h = window.innerHeight, hb = heroEl.getBoundingClientRect().bottom, rt = resEl.getBoundingClientRect().top;
    var sr = sigEl.getBoundingClientRect(), st = sigEl.offsetHeight - h, sp = st > 0 ? -sr.top / st : 0;
    var flood = motion && sp > 0.74 && sp < 1.02;            // у кадрах заливки ранком кнопки немає
    var phone = !window.matchMedia('(min-width: 900px)').matches;
    var pinned = sr.top <= 0 && sr.bottom >= h;               // телефон: капсула не закриває підписи надрізу
    var low = phone && sr.bottom < h;                           // телефон: надріз скінчився — далі кнопка внизу, під великим пальцем
    dock.classList.toggle('dock--low', low);
    var on = hb < 0 && rt > h * 0.9 && !flood && !(phone && pinned);
    dock.classList.toggle('is-on', on);
    d.classList.toggle('dock-bar', on && low);                // унизу — суцільна панель кольору полиці (сутінки йдуть і по ній)
    if (on && low) d.style.setProperty('--bar-bg', getComputedStyle(shelfBox).getPropertyValue('--s-bg').trim() || '#f7f6f3');
  }
  window.addEventListener('scroll', dockCheck, { passive: true }); window.addEventListener('resize', dockCheck); dockCheck();

  /* ---------- Відео: тихо, лише коли видно ---------- */
  var heroVideo = $('.hero__video'), loafVideo = $('.reserve__video');
  if (motion && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) { if (v === loafVideo || !v.ended) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
        else { v.pause(); }
      });
    }, { threshold: 0.15 });
    io.observe(loafVideo);
  }

  if (!motion) return;
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- 1b. Фільм гортається прокруткою (вперед і назад) ---------- */
  (function () {
    var sec = $('.film'), v = $('.film__video'), fill = $('.film__bar-fill');
    if (!sec || !v) return;
    var small = !window.matchMedia('(min-width: 900px)').matches;
    var src = v.getAttribute(small ? 'data-src-mobile' : 'data-src');
    var dur = 0, target = 0, cur = 0, ready = false, running = false, raf = 0, loading = false;
    function progress() {
      var r = sec.getBoundingClientRect(), total = sec.offsetHeight - window.innerHeight;
      return total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
    }
    function tick() {
      var p = progress();
      fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      if (ready) {
        // кожен із шести розділів має свій відрізок фільму; склейки MAGI-2 (15,0 · 19,0 · 22,8 с) припадають на межі розділів
        var T = [0, 3.0, 9.0, 15.0, 18.95, 22.75, dur - 0.05], k = Math.min(5, Math.floor(p * 6)), u = p * 6 - k;
        target = T[k] + (T[k + 1] - T[k]) * u;
        cur += (target - cur) * 0.2;
        if (Math.abs(target - cur) < 0.004) cur = target;
        if (!v.seeking && Math.abs(v.currentTime - cur) > 0.012) v.currentTime = cur;
      }
      raf = running ? requestAnimationFrame(tick) : 0;
    }
    function load() {
      if (loading) return; loading = true; v.preload = 'auto';
      // увесь файл у пам'ять (Blob) — перемотка вперед і назад без запитів до мережі; ключовий кадр кожні 8 (ПК) / 4 (телефон)
      fetch(src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
        .then(function (b) { v.src = URL.createObjectURL(b); })
        .catch(function () { v.src = src; });
      v.addEventListener('loadedmetadata', function () {
        dur = v.duration || 30;
        var pp = v.play(); // iOS: один раз «розбудити» декодер, далі лише перемотка
        if (pp && pp.then) pp.then(function () { v.pause(); ready = true; }).catch(function () { ready = true; });
        else { v.pause(); ready = true; }
      }, { once: true });
    }
    // вантажимо, коли людина гортає й розділ за ≤ 2 екрани (не на старті сторінки)
    function check() {
      var r = sec.getBoundingClientRect(), h = window.innerHeight;
      var close = r.top < h * 2.2 && r.bottom > -h;
      if (close) { load(); if (!running) { running = true; raf = requestAnimationFrame(tick); } }
      else { running = false; }
    }
    window.addEventListener('scroll', check, { passive: true });
  })();


  /* ---------- 1. Вітрина: вхід ---------- */
  var intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
  intro.to(heroVideo, { filter: 'blur(0px)', scale: 1, opacity: 1, duration: 0.6 }, 0)
       .to('.hero__line .w', { y: 0, opacity: 1, duration: 0.65, stagger: 0.04 }, 0.08)
       .to('.hero__clock', { keyframes: [{ opacity: 0.85, duration: 0.08 }, { opacity: 0.3, duration: 0.07 }, { opacity: 1, duration: 0.5, ease: 'sine.out' }] }, 0.3);
  var hp = heroVideo.play(); if (hp && hp.catch) hp.catch(function () {});

  /* вітрина → надріз: камера йде крізь скло */
  // вітрина закріплена 75 svh: камера їде крізь скло, вікно росте до центру екрана й темніє в ніч фільму
  var heroTl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
  // ПК: масштаб рахується так, щоб збільшене вікно накрило весь екран (без жодного прямого краю), лампа — у центр
  var win = $('.hero__window');
  function heroGeo() {
    var w = win.offsetWidth, hh = win.offsetHeight, l = win.offsetLeft, t = win.offsetTop;
    var vw = window.innerWidth, vh = window.innerHeight, ox = l + w * 0.62, oy = t + hh * 0.22, tx = vw / 2 - ox;
    var s = Math.max((vw / 2) / (w * 0.62), (vw / 2) / (w * 0.38), oy / (hh * 0.22), (vh - oy) / (hh * 0.78), 1) * 1.1;
    return { s: s, tx: tx };
  }
  heroTl.fromTo('.hero__frame', { scale: 1, x: 0, filter: 'brightness(1)' }, {
      scale: function () { return isWide ? heroGeo().s : 1.6; }, ease: 'power2.inOut', duration: 1, transformOrigin: '62% 22%',
      x: function () { return isWide ? heroGeo().tx : 0; },
      filter: 'brightness(0.28)' }, 0)
    .to('.hero__copy', { y: -80, opacity: 0, ease: 'none', duration: 0.4 }, 0);
  var filmSec = $('.film');
  gsap.to('.film__bar', { opacity: 0, ease: 'none',
    scrollTrigger: { trigger: filmSec, start: function () { return 'bottom bottom+=' + Math.round(0.08 * Math.max(0, filmSec.offsetHeight - window.innerHeight)); },
      end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
  gsap.fromTo('.film__media', { scale: 1.15 }, {
    scale: 1, ease: 'none',
    scrollTrigger: { trigger: '.film', start: 'top bottom', end: 'top top', scrub: true }
  });

  /* ---------- 2. Підпис пекаря ---------- */
  var cut = $('.sig__line--cut'), shadow = $('.sig__line--shadow'), blade = $('.sig__blade');
  var L = cut.getTotalLength();
  [cut, shadow].forEach(function (p) { p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
  var proxy = { t: 0 };
  function placeBlade() {
    var t = Math.min(Math.max(proxy.t, 0), 1);
    var a = cut.getPointAtLength(t * L), b = cut.getPointAtLength(Math.min(L, t * L + 2));
    var ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    if (t >= 0.999) { var c = cut.getPointAtLength(L - 2); ang = Math.atan2(a.y - c.y, a.x - c.x) * 180 / Math.PI; }
    blade.setAttribute('transform', 'translate(' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
  }
  placeBlade();
  var steps = $$('.sig__step');
  gsap.set(steps, { y: 10 });
  var CX = 593, CY = 572; // центр вушка в координатах фото 1254
  var stage = $('.sig__stage');
  function floodMax() { // коло з вушка має накрити найдальший кут екрана
    var sw = stage.getBoundingClientRect().width || 600, unit = sw / 1254;
    return Math.hypot(window.innerWidth, window.innerHeight) / unit / 60 * 1.08;
  }
  var sig = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '.sig', start: 'top top', end: 'bottom bottom', scrub: 0.4, invalidateOnRefresh: true }
  });
  sig.to(steps[0], { opacity: 1, y: 0, duration: 0.04 }, 0.02)
     .to(blade, { opacity: 1, duration: 0.03 }, 0.04)
     .to(proxy, { t: 1, duration: 0.28, onUpdate: placeBlade }, 0.06)
     .to([cut, shadow], { strokeDashoffset: 0, duration: 0.28 }, 0.06)
     .to(blade, { opacity: 0, duration: 0.04 }, 0.34)
     .to(steps[0], { opacity: 0, duration: 0.04 }, 0.38)
     // піч
     .to('.sig__heat', { opacity: 1, duration: 0.1 }, 0.38)
     .fromTo(stage, { filter: 'brightness(1)' }, { filter: 'brightness(1.8)', duration: 0.07 }, 0.41)
     .to([cut, shadow], { opacity: 0, duration: 0.05 }, 0.44)
     .to('.sig__dough', { opacity: 0, duration: 0.06 }, 0.45)
     .to('.sig__loaf', { opacity: 1, duration: 0.06 }, 0.45)
     .to(stage, { filter: 'brightness(1)', duration: 0.09 }, 0.48)
     .to('.sig__heat', { opacity: 0.45, duration: 0.1 }, 0.5)
     .to(steps[1], { opacity: 1, y: 0, duration: 0.04 }, 0.47)
     // світло тримається у вушку
     .fromTo('.sig__ear', { opacity: 0, scaleY: 1, svgOrigin: CX + ' ' + CY }, { opacity: 0.85, duration: 0.06 }, 0.58)
     .to('.sig__ear', { scaleY: 1.8, duration: 0.2 }, 0.58)
     .to(steps[1], { opacity: 0, duration: 0.04 }, 0.66)
     // ранок розходиться колом з вушка
     .to('.sig__title', { opacity: 0, duration: 0.04 }, 0.79)
     .fromTo('.sig__flood', { opacity: 0, scale: 3, svgOrigin: '600 560' }, { opacity: 1, duration: 0.06, ease: 'power1.in' }, 0.785)
     .to('.sig__flood', { scale: function () { return floodMax() * 1.45; }, duration: 0.165, ease: 'power2.in' }, 0.785)
     .fromTo('.sig__halo', { opacity: 0, scale: 3.2, svgOrigin: '600 560' }, { opacity: 0.85, duration: 0.04 }, 0.775)
     .to('.sig__halo', { scale: function () { return floodMax() * 0.98; }, duration: 0.17, ease: 'power2.in' }, 0.78)
     .to('.sig__ear', { opacity: 0, duration: 0.08 }, 0.8)
     .to('.sig__heat', { opacity: 0, duration: 0.06 }, 0.8)
     .to('.sig__day', { opacity: 1, duration: 0.04 }, 0.93)
     .fromTo('.sig__morning', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.05 }, 0.9)
     .to({}, { duration: 0.03 }, 0.97);

  /* ---------- 3. Полиця: один вхід, стагер за важливістю ---------- */
  gsap.fromTo(items, { y: 28, scale: 0.975 }, {
    y: 0, scale: 1, duration: 0.7, ease: 'expo.out', transformOrigin: '50% 100%',
    stagger: function (i) { return [0, 0.09, 0.15, 0.19][i] || 0; },
    scrollTrigger: { trigger: '.shelf__grid', start: 'top 80%', once: true }
  });

  /* ---------- 3b. Полиця вечоріє: тло паперу → ніч, текст перефарбовується разом із тлом ---------- */
  // змішування в OKLCH (не sRGB): папір → глибокі теплі сутінки #2a1d14 → ніч, без каламутного коричневого посередині;
  // відрізок коротший на чверть. Текст перефарбовується, коли світлість тла ≈ 0,56 (обидва кольори тексту ≈ 4,3:1)
  var shelfEl = $('.shelf'), oklch = window.CSS && CSS.supports && CSS.supports('color', 'color-mix(in oklch, #000 50%, #fff)');
  var PAPER = '#f7f6f3', DUSK = '#2a1d14', NIGHT = '#0e0d0c', MID = isWide ? 0.4 : 0.55, FLIP = 0.31;   // ПК: сутінки доходять до #2a1d14 швидше, без сірого плато
  function dusk(p) {
    var c = p <= MID ? 'color-mix(in oklch, ' + DUSK + ' ' + (p / MID * 100).toFixed(2) + '%, ' + PAPER + ')'
                     : 'color-mix(in oklch, ' + NIGHT + ' ' + ((p - MID) / (1 - MID) * 100).toFixed(2) + '%, ' + DUSK + ')';
    shelfEl.style.setProperty('--s-bg', c); resEl.style.setProperty('--r-bg', c);
    var light = p >= FLIP;
    shelfEl.style.setProperty('--s-fg', light ? '#f7f6f3' : '#0e0d0c'); shelfEl.style.setProperty('--s-fg2', light ? '#e3ddd3' : '#55504a');
  }
  var duskRange = { trigger: '.shelf', start: isWide ? 'bottom 80%' : 'bottom 135%', end: isWide ? 'bottom 42%' : 'bottom 75%' };
  if (oklch) {
    var duskST = ScrollTrigger.create({ trigger: duskRange.trigger, start: duskRange.start, end: duskRange.end, onUpdate: function (st) { dusk(st.progress); }, onRefresh: function (st) { dusk(st.progress); } });
    dusk(duskST.progress);
  } else {
    gsap.timeline({ scrollTrigger: { trigger: duskRange.trigger, start: duskRange.start, end: duskRange.end, scrub: true } })
      .fromTo(['.shelf', '.reserve'], { '--s-bg': PAPER, '--r-bg': PAPER }, { '--s-bg': DUSK, '--r-bg': DUSK, duration: MID, ease: 'none' }, 0)
      .to(['.shelf', '.reserve'], { '--s-bg': NIGHT, '--r-bg': NIGHT, duration: 1 - MID, ease: 'none' }, MID)
      .fromTo('.shelf', { '--s-fg': '#0e0d0c', '--s-fg2': '#55504a' }, { '--s-fg': '#f7f6f3', '--s-fg2': '#e3ddd3', duration: 0.02, ease: 'none' }, FLIP);
  }

  /* ---------- 1c. Розділи фільму: число, що виходить, гасне вгорі — на екрані завжди одне ---------- */
  document.querySelectorAll('.ch').forEach(function (ch) {
    var head = ch.querySelector('.ch__num, .ch__title');
    gsap.fromTo(ch.children, { opacity: 1 }, { opacity: 0, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: head, start: 'top 22%', end: 'top 6%', scrub: true } });
  });

  /* ---------- 4. Вечір насувається вікном ---------- */
  gsap.fromTo('.reserve__field', { clipPath: isWide ? 'inset(0% 8% 0% 8% round 40px)' : 'inset(0% 4% 0% 4% round 28px)' }, {
    clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
    scrollTrigger: { trigger: '.reserve', start: 'top 92%', end: 'top 20%', scrub: true }
  });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
