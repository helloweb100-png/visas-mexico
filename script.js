/* ==========================================================================
   VISAS MÉXICO · script.js
   JS puro. Lenis (opcional) se carga desde jsDelivr: si falla, scroll nativo.
   ========================================================================== */

/* Único lugar donde vive el número de WhatsApp (10 dígitos, sin prefijo 52). */
const WHATSAPP_NUMERO = "7351095505";

(function () {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const html = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const safe = (fn) => { try { fn(); } catch (e) { /* un módulo no debe romper a los demás */ } };
  const D2R = Math.PI / 180;

  /* ------------------------------------------------------------------
     0 · Cargador + respaldo de seguridad (nunca bloquear la página)
     ------------------------------------------------------------------ */
  html.classList.add('is-loading');
  let lenis = null;
  let readyDone = false;
  const loader = $('#loader');

  function finishLoading() {
    if (readyDone) return;
    readyDone = true;
    html.classList.remove('is-loading');
    html.classList.add('is-ready');
    if (lenis) safe(() => lenis.start());
    if (loader) {
      loader.classList.add('out');
      setTimeout(() => loader.classList.add('gone'), 1000);
    }
  }
  setTimeout(finishLoading, 2300);

  safe(function () {
    const num = $('#ldNum'), msg = $('#ldMsg'), plane = $('#ldPlane'), path = $('#ldPath');
    if (!loader || !path) { finishLoading(); return; }
    const len = path.getTotalLength();
    const T = reduce ? 700 : 1900;
    let t0 = null;
    const msgs = ['Verificando documentos…', 'Agendando tu cita…', 'Listo para despegar'];
    function step(now) {
      if (t0 === null) t0 = now;
      const k = clamp((now - t0) / T);
      const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const p = path.getPointAtLength(e * len);
      const p2 = path.getPointAtLength(Math.min(len, e * len + 2));
      const ang = Math.atan2(p2.y - p.y, p2.x - p.x) / D2R + 90;
      if (plane) plane.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ') rotate(' + ang + ')');
      if (num) num.textContent = Math.round(k * 100);
      if (msg) msg.textContent = msgs[Math.min(2, Math.floor((now - t0) / 600))];
      if (k < 1) requestAnimationFrame(step); else setTimeout(finishLoading, 150);
    }
    requestAnimationFrame(step);
  });

  /* ------------------------------------------------------------------
     1 · Lenis opcional
     ------------------------------------------------------------------ */
  safe(function () {
    if (window.Lenis && !reduce) {
      lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
      if (!readyDone) lenis.stop();
    }
  });

  /* ------------------------------------------------------------------
     2 · WhatsApp (todos los CTA con data-wa) + formulario
     ------------------------------------------------------------------ */
  const waNumber = String(WHATSAPP_NUMERO || '').replace(/\D/g, '');
  const waUrl = (msg) => 'https://wa.me/52' + waNumber + '?text=' + encodeURIComponent(msg);
  const toastEl = $('#toast');
  let toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  if (!waNumber) {
    html.classList.add('no-wa');
  } else {
    $$('[data-wa]').forEach((a) => {
      a.setAttribute('href', waUrl(a.dataset.wa));
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    });
  }

  safe(function () {
    const form = $('#form');
    if (!form) return;
    const fieldOf = (name) => form.elements[name] && form.elements[name].closest('.field');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!waNumber) return;
      let ok = true;
      const nombre = form.elements.nombre.value.trim();
      const tramite = form.elements.tramite.value;
      const setErr = (name, txt) => {
        const f = fieldOf(name); const s = $('[data-err="' + name + '"]', form);
        if (f) f.classList.toggle('invalid', !!txt);
        if (s) s.textContent = txt || '';
      };
      if (nombre.length < 2) { setErr('nombre', 'Escribe tu nombre para continuar.'); ok = false; } else setErr('nombre', '');
      if (!tramite) { setErr('tramite', 'Elige el trámite que te interesa.'); ok = false; } else setErr('tramite', '');
      if (!ok) { const bad = $('.invalid input, .invalid select', form); if (bad) bad.focus(); return; }
      const tipo = (form.querySelector('input[name="tipo"]:checked') || {}).value || 'No sé';
      const caso = form.elements.caso.value.trim();
      const msg = 'Hola, soy ' + nombre + '. Quiero información sobre: ' + tramite + ' (' + tipo + '). ' + (caso ? caso + ' ' : '') + '— Vi su página web.';
      form.classList.add('tear');
      toast('Abriendo WhatsApp…');
      window.open(waUrl(msg), '_blank', 'noopener');
      setTimeout(() => form.classList.remove('tear'), 3200);
    });
    $$('input, select', form).forEach((el) => el.addEventListener('input', () => {
      const f = el.closest('.field'); if (f) f.classList.remove('invalid');
    }));
  });

  /* Burbuja del botón flotante */
  safe(function () {
    const pop = $('#waPop'), x = $('#waPopX');
    if (!pop || !waNumber) return;
    let closed = false;
    try { closed = sessionStorage.getItem('vmxPop') === '1'; } catch (e) { /* sin storage */ }
    if (x) x.addEventListener('click', () => { pop.classList.remove('show'); closed = true; try { sessionStorage.setItem('vmxPop', '1'); } catch (e) { /* nada */ } });
    setTimeout(() => { if (!closed) pop.classList.add('show'); }, 5000);
  });

  /* ------------------------------------------------------------------
     3 · Menú móvil + anclas
     ------------------------------------------------------------------ */
  const menu = $('#menu'), burger = $('#burger');
  function setMenu(open) {
    if (!menu || !burger) return;
    menu.classList.toggle('open', open);
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    html.style.overflow = open ? 'hidden' : '';
    if (lenis) safe(() => (open ? lenis.stop() : lenis.start()));
  }
  if (burger) burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });

  function goTo(target) {
    if (lenis) lenis.scrollTo(target, { offset: -64, duration: 1.4 });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  document.addEventListener('click', function (e) {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const t = $(id);
    if (!t) return;
    e.preventDefault();
    if (menu && menu.classList.contains('open')) setMenu(false);
    setTimeout(() => goTo(t), 20);
  });
  const toTop = $('#toTop');
  if (toTop) toTop.addEventListener('click', () => { if (lenis) lenis.scrollTo(0, { duration: 1.6 }); else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

  /* ------------------------------------------------------------------
     4 · Estado «Abierto ahora» (America/Mexico_City)
     ------------------------------------------------------------------ */
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  function mxNow() {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
    const g = (t) => (parts.find((p) => p.type === t) || {}).value;
    const map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { day: map[g('weekday')], mins: (parseInt(g('hour'), 10) % 24) * 60 + parseInt(g('minute'), 10) };
  }
  function updateStatus() {
    const n = mxNow();
    const open = n.day >= 1 && n.day <= 6 && n.mins >= 660 && n.mins < 1080;
    let txt = 'Abierto ahora · cierra 18:00';
    if (!open) {
      let when;
      if (n.day >= 1 && n.day <= 6 && n.mins < 660) when = 'hoy';
      else {
        let nd = (n.day + 1) % 7; if (nd === 0) nd = 1;
        when = nd === (n.day + 1) % 7 ? 'mañana' : DIAS[nd];
      }
      txt = 'Cerrado · abrimos ' + when + ' 11:00';
    }
    $$('[data-status-txt]').forEach((el) => { el.textContent = txt; });
    $$('[data-dot]').forEach((el) => el.classList.toggle('closed', !open));
    $$('#hours li').forEach((li) => li.classList.toggle('today', li.dataset.day.split(',').indexOf(String(n.day)) > -1));
    const wk = $$('#week span');
    if (wk.length) { wk.forEach((s) => s.classList.remove('today')); const i = n.day === 0 ? 6 : n.day - 1; if (wk[i] && n.day !== 0) wk[i].classList.add('today'); }
  }
  safe(updateStatus);
  setInterval(() => safe(updateStatus), 30000);

  /* ------------------------------------------------------------------
     5 · Revelado al hacer scroll (IO + respaldo por geometría)
     ------------------------------------------------------------------ */
  const revealEls = $$('[data-reveal]');
  function reveal(el) {
    if (el.classList.contains('is-in')) return;
    const d = el.getAttribute('data-delay');
    if (d) el.style.transitionDelay = d + 'ms';
    el.classList.add('is-in');
  }
  function revealByGeometry() {
    const vh = window.innerHeight;
    revealEls.forEach((el) => {
      if (el.classList.contains('is-in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) reveal(el);
    });
  }
  safe(function () {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { reveal(en.target); io.unobserve(en.target); } }), { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
      revealEls.forEach((el) => io.observe(el));
    }
  });
  let revRaf = 0;
  const queueReveal = () => { if (revRaf) return; revRaf = requestAnimationFrame(() => { revRaf = 0; safe(revealByGeometry); }); };
  window.addEventListener('scroll', queueReveal, { passive: true });
  window.addEventListener('resize', queueReveal);
  window.addEventListener('load', () => { setTimeout(() => safe(revealByGeometry), 2000); });
  setTimeout(() => safe(revealByGeometry), 2200);
  setTimeout(() => { html.classList.add('reveal-all'); }, 4000);

  /* ------------------------------------------------------------------
     6 · Rotador del hero
     ------------------------------------------------------------------ */
  safe(function () {
    const list = $('#rotList');
    if (!list || reduce) return;
    const n = list.children.length;
    list.appendChild(list.children[0].cloneNode(true));
    let i = 0;
    setInterval(() => {
      i++;
      list.style.transition = 'transform .7s cubic-bezier(.2,.7,.1,1)';
      list.style.transform = 'translateY(-' + (i * 1.5) + 'em)';
      if (i === n) {
        setTimeout(() => { list.style.transition = 'none'; list.style.transform = 'translateY(0)'; i = 0; }, 760);
      }
    }, 2400);
  });

  /* ------------------------------------------------------------------
     7 · Manifiesto: dividir en palabras
     ------------------------------------------------------------------ */
  const words = [];
  const boldGroups = [];
  safe(function () {
    const h = $('[data-split]');
    if (!h) return;
    const wrapWords = (node, container, group) => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((tok) => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
        const sp = document.createElement('span');
        sp.className = 'w'; sp.textContent = tok;
        frag.appendChild(sp); words.push(sp);
        if (group) group.push(sp);
      });
      container.replaceChild(frag, node);
    };
    Array.from(h.childNodes).forEach((n) => {
      if (n.nodeType === 3) wrapWords(n, h, null);
      else if (n.nodeName === 'B') {
        const g = [];
        Array.from(n.childNodes).forEach((c) => { if (c.nodeType === 3) wrapWords(c, n, g); });
        boldGroups.push({ el: n, words: g });
      }
    });
    h.classList.add('is-split');
  });

  /* ------------------------------------------------------------------
     8 · Servicios: modo horizontal anclado (≥900 px)
     ------------------------------------------------------------------ */
  const srv = $('#servicios'), srvTrack = $('#srvTrack');
  const cards = $$('[data-card]');
  let srvH = false, srvDist = 0;
  function setupServicios() {
    if (!srv || !srvTrack) return;
    const want = window.innerWidth >= 900 && !reduce;
    if (want) {
      srv.classList.add('srv-h');
      srvTrack.style.transform = '';
      srvDist = Math.max(0, srvTrack.scrollWidth - window.innerWidth);
      srv.style.height = (window.innerHeight + srvDist) + 'px';
      srvH = true;
    } else {
      srv.classList.remove('srv-h');
      srv.style.height = '';
      srvTrack.style.transform = '';
      srvH = false;
    }
  }
  /* Tilt 3D de tarjetas del pasaporte */
  if (fine) {
    cards.forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--try', ((x - .5) * 10).toFixed(2) + 'deg');
        c.style.setProperty('--trx', (-(y - .5) * 10).toFixed(2) + 'deg');
        c.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        c.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
        c.classList.add('tilting');
      });
      c.addEventListener('pointerleave', () => c.classList.remove('tilting'));
    });
  }

  /* ------------------------------------------------------------------
     9 · Contadores
     ------------------------------------------------------------------ */
  const counters = $$('.cnt');
  function runCount(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    el.classList.add('counted');
    const target = parseFloat(el.dataset.count);
    const pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    const out = $('.num', el);
    if (!out || reduce) return;
    const t0 = performance.now(), D = 1600;
    (function f(now) {
      const k = clamp((now - t0) / D);
      const e = k >= 1 ? 1 : 1 - Math.pow(2, -10 * k);
      out.textContent = pre + Math.round(target * e) + suf;
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  }

  /* ------------------------------------------------------------------
     10 · Efectos pequeños: bento, tilt, halo, imanes, máquina de escribir
     ------------------------------------------------------------------ */
  safe(function () {
    $$('[data-spot]').forEach((el) => el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
  });

  safe(function () {
    const el = $('#typer'); if (!el) return;
    const phrases = ['Esto sí se puede.', 'Esto no conviene.', 'Esto es lo que sigue.'];
    if (reduce) { el.textContent = phrases[0]; return; }
    let pi = 0, ci = 0, del = false;
    (function loop() {
      const full = phrases[pi];
      if (!del) { ci++; el.textContent = full.slice(0, ci); if (ci === full.length) { del = true; return setTimeout(loop, 1500); } return setTimeout(loop, 55); }
      ci--; el.textContent = full.slice(0, ci);
      if (ci === 0) { del = false; pi = (pi + 1) % phrases.length; return setTimeout(loop, 350); }
      setTimeout(loop, 26);
    })();
  });

  function tiltOn(el) {
    if (!el || !fine || reduce) return;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg');
      el.style.setProperty('--rx', (-y * 12).toFixed(2) + 'deg');
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
  }
  tiltOn($('#poster')); tiltOn($('#card3d'));

  safe(function () {
    if (!fine) return;
    const halo = $('#halo'); if (!halo) return;
    [$('#inicio'), $('#contacto')].forEach((s) => {
      if (!s) return;
      s.addEventListener('pointermove', (e) => { halo.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'; halo.classList.add('on'); });
      s.addEventListener('pointerleave', () => halo.classList.remove('on'));
    });
    $$('.btn-gold, .btn-navy').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        b.style.transform = 'translate(' + (x * 16).toFixed(1) + 'px,' + (y * 12).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  });

  /* ------------------------------------------------------------------
     11 · Lightbox
     ------------------------------------------------------------------ */
  safe(function () {
    const lb = $('#lb'); if (!lb || typeof lb.showModal !== 'function') return;
    const img = $('#lbImg'), cap = $('#lbCap');
    const tiles = $$('.tile').sort((a, b) => a.dataset.i - b.dataset.i);
    let cur = 0;
    function setImg(i) {
      cur = (i + tiles.length) % tiles.length;
      const t = tiles[cur], src = $('img', t);
      img.src = src.currentSrc || src.src;
      img.alt = src.alt;
      cap.textContent = t.dataset.label || '';
    }
    function open(i, from) {
      setImg(i);
      if (!lb.open) lb.showModal();
      if (!reduce && from && img.animate) {
        const run = () => {
          const a = from.getBoundingClientRect(), b = img.getBoundingClientRect();
          if (!b.width) return;
          const dx = (a.left + a.width / 2) - (b.left + b.width / 2), dy = (a.top + a.height / 2) - (b.top + b.height / 2);
          img.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + (a.width / b.width) + ',' + (a.height / b.height) + ')', opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.7,.1,1)' });
        };
        if (img.complete) run(); else img.addEventListener('load', run, { once: true });
      }
    }
    tiles.forEach((t) => {
      t.addEventListener('click', () => open(tiles.indexOf(t), t));
      t.addEventListener('touchstart', () => t.classList.add('touch'), { passive: true });
    });
    $('#lbClose').addEventListener('click', () => lb.close());
    $('#lbPrev').addEventListener('click', () => setImg(cur - 1));
    $('#lbNext').addEventListener('click', () => setImg(cur + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') setImg(cur - 1); if (e.key === 'ArrowRight') setImg(cur + 1); });
    let sx = 0;
    lb.addEventListener('touchstart', (e) => { sx = e.changedTouches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) setImg(cur + (dx < 0 ? 1 : -1)); }, { passive: true });
  });

  /* ------------------------------------------------------------------
     12 · Mouse / giroscopio compartido
     ------------------------------------------------------------------ */
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / window.innerWidth - .5) * 2;
    mouse.y = (e.clientY / window.innerHeight - .5) * 2;
  }, { passive: true });
  if (!fine && 'DeviceOrientationEvent' in window) {
    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma == null) return;
      mouse.x = clamp(e.gamma / 30, -1, 1);
      mouse.y = clamp(((e.beta || 45) - 45) / 30, -1, 1);
    }, { passive: true });
  }

  /* ------------------------------------------------------------------
     13 · Globo terráqueo con rutas de vuelo (canvas 2D)
     ------------------------------------------------------------------ */
  const POLY_NA = [[-168,65],[-156,71],[-140,69.5],[-125,70],[-108,68],[-95,68],[-90,64],[-82,66],[-80,62],[-93,58],[-85,55],[-80,52],[-79,57],[-77,62],[-70,60],[-65,60],[-62,57],[-56,52],[-60,47],[-66,45],[-70,43],[-70,41.5],[-74,40],[-76,37],[-76,35],[-81,31],[-80,26],[-82,26],[-84,30],[-90,29.5],[-94,29.5],[-97,27],[-97.5,22],[-96,19],[-94,18.2],[-91,18.5],[-90.5,21],[-87,21.5],[-87.5,18],[-88,16],[-84,15.7],[-83.5,11],[-79.5,9.5],[-77.5,8.5],[-78,7.2],[-80,7.3],[-83,8.5],[-86,11],[-87.5,13],[-92,14.5],[-96,15.8],[-101,17.3],[-105,19.5],[-105,23],[-106,24.5],[-109,26.5],[-112.5,29.5],[-114.8,31.8],[-113,29],[-111,26],[-109.5,23],[-110,22.8],[-112,24.5],[-114.5,27.5],[-116,30],[-117.2,32.5],[-120.5,34.5],[-122.5,37.5],[-124,40],[-124.5,46],[-124.5,48.5],[-128,51],[-133,55],[-138,59],[-146,61],[-152,59],[-158,57],[-164,55],[-162,59],[-166,62]];
  const POLY_SA = [[-80,9],[-72,12],[-62,10.5],[-52,5],[-50,0],[-35,-5],[-39,-14],[-41,-22],[-48,-26],[-53,-34],[-58,-38],[-65,-41],[-66,-47],[-69,-52],[-72,-54],[-75,-48],[-73,-38],[-71,-30],[-70,-18],[-76,-14],[-81,-5],[-80,0],[-77,4]];
  const POLY_GL = [[-73,78],[-60,82],[-30,83],[-20,75],[-22,70],[-43,60],[-50,64],[-55,70]];
  function inPoly(lon, lat, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  /* Retícula de puntos calculada una sola vez */
  const GRID = (function () {
    const la = [], lo = [], sl = [], cl = [], land = [];
    for (let lat = -84; lat <= 84; lat += 2.4) {
      const c = Math.cos(lat * D2R);
      const step = Math.min(30, 2.4 / Math.max(c, .08));
      for (let lon = -180; lon < 180; lon += step) {
        la.push(lat * D2R); lo.push(lon * D2R); sl.push(Math.sin(lat * D2R)); cl.push(c);
        land.push(inPoly(lon, lat, POLY_NA) || inPoly(lon, lat, POLY_SA) || inPoly(lon, lat, POLY_GL) ? 1 : 0);
      }
    }
    return { n: la.length, la, lo, sl, cl, land };
  })();

  const ORIGIN = { lat: 18.4987, lon: -98.7486 };
  const DESTS = [
    { c: 'LAX', lat: 34.05, lon: -118.24 }, { c: 'IAH', lat: 29.76, lon: -95.37 }, { c: 'ORD', lat: 41.88, lon: -87.63 },
    { c: 'JFK', lat: 40.71, lon: -74.0 }, { c: 'MIA', lat: 25.76, lon: -80.19 }, { c: 'YYZ', lat: 43.65, lon: -79.38 }, { c: 'YVR', lat: 49.28, lon: -123.12 }
  ];
  const vec = (lat, lon) => [Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R)];
  const A = vec(ORIGIN.lat, ORIGIN.lon);
  const FLIGHTS = DESTS.map((d, i) => {
    const B = vec(d.lat, d.lon);
    const dot = clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1);
    const dur = 4 + (i * 3 % 4) * 1;                      // 4–7 s
    return { d, B, om: Math.acos(dot), dur, cyc: dur + 3.5, off: i * 1.15 };
  });
  function arcPoint(f, s) {
    const so = Math.sin(f.om) || 1;
    const k1 = Math.sin((1 - s) * f.om) / so, k2 = Math.sin(s * f.om) / so;
    const x = A[0] * k1 + f.B[0] * k2, y = A[1] * k1 + f.B[1] * k2, z = A[2] * k1 + f.B[2] * k2;
    return { lat: Math.asin(clamp(z, -1, 1)), lon: Math.atan2(y, x), r: 1 + .25 * Math.sin(Math.PI * s) };
  }

  const drawables = [];   // { visible, draw(t) }
  function makeGlobe(canvas, opt) {
    const ctx = canvas && canvas.getContext && canvas.getContext('2d');
    if (!ctx) return null;
    let W = 0, H = 0, R = 0, cx = 0, cy = 0, dpr = 1;
    const obj = { visible: false, draw, resize };
    function resize() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      W = canvas.width = Math.max(2, Math.round(r.width * dpr));
      H = canvas.height = Math.max(2, Math.round(r.height * dpr));
      R = Math.min(W, H) * .40; cx = W / 2; cy = H / 2;
    }
    function draw(t) {
      if (!W) resize();
      const lon0 = (opt.watermark ? -98 + t * 3 : -98 + 38 * Math.sin(t * .12)) * D2R;
      const lat0 = (opt.watermark ? 15 : 22) * D2R;
      const s0 = Math.sin(lat0), c0 = Math.cos(lat0);
      const P = (lat, lon, r) => {
        const dl = lon - lon0, cd = Math.cos(dl), cla = Math.cos(lat), sla = Math.sin(lat);
        return { x: cx + R * r * cla * Math.sin(dl), y: cy - R * r * (c0 * sla - s0 * cla * cd), v: s0 * sla + c0 * cla * cd };
      };
      ctx.clearRect(0, 0, W, H);

      /* esfera + atmósfera */
      let g = ctx.createRadialGradient(cx - R * .3, cy - R * .35, R * .1, cx, cy, R);
      g.addColorStop(0, 'rgba(38,70,140,.88)'); g.addColorStop(1, 'rgba(7,18,43,.96)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.fill();
      g = ctx.createRadialGradient(cx, cy, R * .96, cx, cy, R * 1.2);
      g.addColorStop(0, 'rgba(232,211,161,.28)'); g.addColorStop(.4, 'rgba(42,74,143,.16)'); g.addColorStop(1, 'rgba(42,74,143,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.2, 0, 6.2832); ctx.fill();

      /* retícula cada 15° */
      ctx.lineWidth = Math.max(1, dpr * .6); ctx.strokeStyle = 'rgba(232,211,161,.08)';
      ctx.beginPath();
      for (let la = -75; la <= 75; la += 15) {
        let pen = false;
        for (let lo = -180; lo <= 180; lo += 6) {
          const p = P(la * D2R, lo * D2R, 1);
          if (p.v > 0) { if (pen) ctx.lineTo(p.x, p.y); else { ctx.moveTo(p.x, p.y); pen = true; } } else pen = false;
        }
      }
      for (let lo = -180; lo < 180; lo += 15) {
        let pen = false;
        for (let la = -85; la <= 85; la += 5) {
          const p = P(la * D2R, lo * D2R, 1);
          if (p.v > 0) { if (pen) ctx.lineTo(p.x, p.y); else { ctx.moveTo(p.x, p.y); pen = true; } } else pen = false;
        }
      }
      ctx.stroke();

      /* puntos: océano y tierra */
      const n = GRID.n, la = GRID.la, lo = GRID.lo, sl = GRID.sl, cl = GRID.cl, land = GRID.land;
      const wo = Math.max(1, dpr * 1), wl = Math.max(1.6, dpr * 1.7);
      ctx.fillStyle = 'rgba(110,148,232,.24)';
      for (let i = 0; i < n; i++) {
        if (land[i]) continue;
        const dl = lo[i] - lon0, cd = Math.cos(dl);
        if (s0 * sl[i] + c0 * cl[i] * cd <= 0) continue;
        ctx.fillRect(cx + R * cl[i] * Math.sin(dl) - wo / 2, cy - R * (c0 * sl[i] - s0 * cl[i] * cd) - wo / 2, wo, wo);
      }
      ctx.fillStyle = 'rgba(240,222,176,.92)';
      for (let i = 0; i < n; i++) {
        if (!land[i]) continue;
        const dl = lo[i] - lon0, cd = Math.cos(dl);
        if (s0 * sl[i] + c0 * cl[i] * cd <= 0) continue;
        ctx.fillRect(cx + R * cl[i] * Math.sin(dl) - wl / 2, cy - R * (c0 * sl[i] - s0 * cl[i] * cd) - wl / 2, wl, wl);
      }

      /* origen: Axochiapan */
      const o = P(ORIGIN.lat * D2R, ORIGIN.lon * D2R, 1);
      if (o.v > 0) {
        const ph = (t % 2) / 2;
        ctx.strokeStyle = 'rgba(200,32,47,' + (1 - ph) * .9 + ')'; ctx.lineWidth = dpr * 1.6;
        ctx.beginPath(); ctx.arc(o.x, o.y, dpr * (4 + ph * 22), 0, 6.2832); ctx.stroke();
        ctx.fillStyle = '#C8202F'; ctx.beginPath(); ctx.arc(o.x, o.y, dpr * 4.2, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = dpr; ctx.stroke();
        if (!opt.watermark) {
          ctx.font = '500 ' + Math.round(10 * dpr) + 'px "IBM Plex Mono", monospace';
          ctx.fillStyle = '#fff'; ctx.textAlign = 'left';
          ctx.fillText('AXOCHIAPAN', o.x + dpr * 9, o.y + dpr * 4);
        }
      }

      /* vuelos */
      FLIGHTS.forEach((f) => {
        /* ruta tenue completa */
        ctx.strokeStyle = 'rgba(232,211,161,.1)'; ctx.lineWidth = dpr; ctx.beginPath();
        let pen = false;
        for (let k = 0; k <= 36; k++) {
          const a = arcPoint(f, k / 36), p = P(a.lat, a.lon, a.r);
          if (p.v > .02) { if (pen) ctx.lineTo(p.x, p.y); else { ctx.moveTo(p.x, p.y); pen = true; } } else pen = false;
        }
        ctx.stroke();
        const ph = (((t - f.off) % f.cyc) + f.cyc) % f.cyc;
        if (ph < f.dur) {
          const s = ph / f.dur, s0b = Math.max(0, s - .32), N = 26;
          let prev = null;
          for (let k = 0; k <= N; k++) {
            const a = arcPoint(f, s0b + (s - s0b) * k / N), p = P(a.lat, a.lon, a.r);
            if (prev && prev.v > .02 && p.v > .02) {
              ctx.strokeStyle = 'rgba(232,211,161,' + ((k / N) * .95).toFixed(3) + ')'; ctx.lineWidth = dpr * (.8 + 1.4 * k / N);
              ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y); ctx.stroke();
            }
            prev = p;
          }
          const ha = arcPoint(f, s), hp = P(ha.lat, ha.lon, ha.r);
          if (hp.v > .02) {
            const gg = ctx.createRadialGradient(hp.x, hp.y, 0, hp.x, hp.y, dpr * 12);
            gg.addColorStop(0, 'rgba(255,244,214,.95)'); gg.addColorStop(.35, 'rgba(232,211,161,.55)'); gg.addColorStop(1, 'rgba(232,211,161,0)');
            ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(hp.x, hp.y, dpr * 12, 0, 6.2832); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hp.x, hp.y, dpr * 2.2, 0, 6.2832); ctx.fill();
          }
        } else if (ph < f.dur + 1.2) {
          const u = (ph - f.dur) / 1.2, dp = P(f.d.lat * D2R, f.d.lon * D2R, 1);
          if (dp.v > .02) {
            ctx.strokeStyle = 'rgba(232,211,161,' + (1 - u) * .9 + ')'; ctx.lineWidth = dpr * 1.6;
            ctx.beginPath(); ctx.arc(dp.x, dp.y, dpr * (3 + u * 24), 0, 6.2832); ctx.stroke();
            ctx.fillStyle = '#E8D3A1'; ctx.beginPath(); ctx.arc(dp.x, dp.y, dpr * 3, 0, 6.2832); ctx.fill();
            if (!opt.watermark) {
              ctx.font = '500 ' + Math.round(11 * dpr) + 'px "IBM Plex Mono", monospace';
              ctx.fillStyle = 'rgba(255,255,255,' + (u < .8 ? 1 : (1 - u) * 5) + ')'; ctx.textAlign = 'left';
              ctx.fillText(f.d.c, dp.x + dpr * 8, dp.y - dpr * 6);
            }
          }
        }
      });

      /* anillo orbital con satélite */
      if (!opt.watermark) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(-.35);
        ctx.strokeStyle = 'rgba(197,160,89,.2)'; ctx.lineWidth = dpr; ctx.beginPath(); ctx.ellipse(0, 0, R * 1.2, R * .34, 0, 0, 6.2832); ctx.stroke();
        const a = t * .6;
        ctx.fillStyle = '#E8D3A1'; ctx.beginPath(); ctx.arc(Math.cos(a) * R * 1.2, Math.sin(a) * R * .34, dpr * 3, 0, 6.2832); ctx.fill();
        ctx.restore();
      }
    }
    resize();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => { obj.visible = en[0].isIntersecting; }, { rootMargin: '100px' }).observe(canvas);
    } else obj.visible = true;
    window.addEventListener('resize', () => { safe(resize); });
    drawables.push(obj);
    return obj;
  }

  /* ------------------------------------------------------------------
     14 · Estrellas del hero
     ------------------------------------------------------------------ */
  function makeStars(canvas) {
    const ctx = canvas && canvas.getContext && canvas.getContext('2d');
    if (!ctx) return null;
    let W = 0, H = 0, dpr = 1;
    const stars = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .9, v: .004 + Math.random() * .016, ph: Math.random() * 6.28 }));
    const obj = { visible: false, draw, resize };
    function resize() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      W = canvas.width = Math.max(2, Math.round(r.width * dpr)); H = canvas.height = Math.max(2, Math.round(r.height * dpr));
    }
    let last = 0;
    function draw(t) {
      if (!W) resize();
      const dt = Math.min(.05, t - last); last = t;
      ctx.clearRect(0, 0, W, H);
      stars.forEach((s) => {
        s.y -= s.v * dt * (reduce ? 0 : 1); if (s.y < -.02) { s.y = 1.02; s.x = Math.random(); }
        const px = (s.x + mouse.sx * .02 * s.z) * W, py = (s.y + mouse.sy * .02 * s.z) * H;
        const tw = .55 + .45 * Math.sin(t * 1.5 + s.ph);
        ctx.fillStyle = 'rgba(232,225,205,' + (.25 + .6 * tw * s.z).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(px, py, dpr * (.5 + s.z * .9), 0, 6.2832); ctx.fill();
      });
    }
    resize();
    if ('IntersectionObserver' in window) new IntersectionObserver((en) => { obj.visible = en[0].isIntersecting; }, { rootMargin: '50px' }).observe(canvas); else obj.visible = true;
    window.addEventListener('resize', () => safe(resize));
    drawables.push(obj);
    return obj;
  }

  safe(() => makeStars($('#stars')));
  const heroGlobe = (function () { let g = null; safe(() => { g = makeGlobe($('#globe'), { watermark: false }); }); return g; })();
  safe(() => makeGlobe($('#globeWm'), { watermark: true }));

  /* Un cuadro estático con movimiento reducido (espera a las fuentes para el rótulo) */
  if (reduce) {
    const once = () => drawables.forEach((d) => safe(() => d.draw(3)));
    once(); setTimeout(once, 600);
    window.addEventListener('resize', once);
  }

  /* ------------------------------------------------------------------
     15 · Motor de scroll: un solo requestAnimationFrame
     ------------------------------------------------------------------ */
  const anchors = $$('[data-anchor]').map((el) => ({ el, mode: el.dataset.anchor, p: 0 }));
  const headerSecs = $$('[data-header]');
  const navLinks = $$('[data-nav]');
  const hdr = $('#hdr');
  const progressBar = $('#progressBar');
  const floats = $$('.fl');
  const mqRows = $$('.mq-row').map((row) => ({ row, track: row.firstElementChild, dir: parseFloat(row.dataset.dir) || -1, x: 0, gw: 0, skew: 0 }));
  const histA = $('#histA'), histOver = $('#histOver');
  const mosaic = $('#mosaic'), mosCols = $$('.mos-col');
  const stackCards = $$('[data-stack]');
  const prList = $('#prList'), prSteps = $$('.pr-step'), prPlane = $('#prPlane');
  const rail = $('#rail'), railArc = $('#railArc'), railPlane = $('#railPlane'), pinGold = $('#pinGold');
  const srvBar = $('#srvBar'), srvNow = $('#srvNow');
  const manifCta = $('#manifCta');
  const adelAnchor = anchors.find((a) => a.el.id === 'adelanto');
  const mosAnchor = anchors.find((a) => a.el.id === 'mosaic');
  const manifAnchor = anchors.find((a) => a.el.id === 'manifiesto');
  const srvAnchor = anchors.find((a) => a.el.id === 'servicios');
  const histAnchor = anchors.find((a) => a.el.id === 'histA');

  if (mqRows.length && !reduce) html.classList.add('mq-js');
  function measureMarquee() { mqRows.forEach((m) => { m.gw = m.track ? m.track.scrollWidth / 2 : 0; if (m.dir > 0 && m.x === 0) m.x = -m.gw; }); }

  /* Puntos laterales de sección */
  const dotsEl = $('#dots');
  const dotDefs = [['inicio', 'Inicio'], ['manifiesto', 'Promesa'], ['servicios', 'Servicios'], ['adelanto', 'Adelanto de citas'], ['proceso', 'Proceso'], ['historias', 'Historias'], ['casos', 'Casos'], ['confianza', 'Confianza'], ['por-que', 'Por qué nosotros'], ['preguntas', 'Preguntas'], ['contacto', 'Contacto'], ['cierre', 'Cierre']];
  const dotLinks = [];
  if (dotsEl) dotDefs.forEach(([id, label]) => {
    const a = document.createElement('a'); a.href = '#' + id; a.dataset.label = label; a.setAttribute('aria-label', label); dotsEl.appendChild(a); dotLinks.push({ id, a });
  });

  const lastSet = new Map();
  function setVar(el, name, val) {
    const key = el.id + name + (el.className || '');
    if (lastSet.get(el) && lastSet.get(el)[name] === val) return;
    const o = lastSet.get(el) || {}; o[name] = val; lastSet.set(el, o);
    el.style.setProperty(name, val);
  }

  let lastY = window.scrollY, vel = 0;
  let activeId = '', activeTheme = '';

  function tick(now) {
    if (lenis) safe(() => lenis.raf(now));
    const t = now / 1000;
    const vh = window.innerHeight, vw = window.innerWidth, y = window.scrollY;
    const dv = y - lastY; lastY = y; vel += (dv - vel) * .2;
    mouse.sx += (mouse.x - mouse.sx) * .06; mouse.sy += (mouse.y - mouse.sy) * .06;

    /* anclas: --p */
    anchors.forEach((a) => {
      const r = a.el.getBoundingClientRect();
      a.top = r.top; a.h = r.height;
      a.p = a.mode === 'sticky' ? clamp(-r.top / Math.max(1, r.height - vh)) : clamp((vh - r.top) / (vh + r.height));
      setVar(a.el, '--p', a.p.toFixed(4));
    });

    /* barra de progreso */
    safe(() => {
      const max = Math.max(1, document.documentElement.scrollHeight - vh);
      if (progressBar) progressBar.style.transform = 'scaleX(' + clamp(y / max).toFixed(4) + ')';
    });

    /* encabezado: tema y sección activa (la que cruza el punto y = 40) */
    safe(() => {
      let theme = 'dark';
      headerSecs.forEach((s) => { const r = s.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) theme = s.dataset.header; });
      if (theme !== activeTheme && hdr) { hdr.dataset.theme = theme; activeTheme = theme; }
      let id = '';
      dotDefs.forEach(([sid]) => { const s = document.getElementById(sid); if (!s) return; const r = s.getBoundingClientRect(); if (r.top <= vh * .45 && r.bottom > vh * .45) id = sid; });
      if (id !== activeId) {
        activeId = id;
        navLinks.forEach((l) => l.classList.toggle('active', l.dataset.nav === id));
        dotLinks.forEach((d) => d.a.classList.toggle('active', d.id === id));
      }
    });

    /* parallax del hero */
    safe(() => {
      if (reduce) return;
      floats.forEach((f) => { const d = parseFloat(f.dataset.depth) || 10; f.style.transform = 'translate3d(' + (mouse.sx * d).toFixed(1) + 'px,' + (mouse.sy * d * .7).toFixed(1) + 'px,0)'; });
    });

    /* canvases visibles */
    drawables.forEach((d) => { if (d.visible && !document.hidden && !reduce) safe(() => d.draw(t)); });

    /* marquee */
    safe(() => {
      if (reduce) return;
      mqRows.forEach((m) => {
        if (!m.gw) return;
        const sp = .6 + Math.abs(vel) * .15;
        if (m.dir < 0) { m.x -= sp; if (m.x <= -m.gw) m.x += m.gw; } else { m.x += sp; if (m.x >= 0) m.x -= m.gw; }
        const target = clamp(vel * .12 * (m.dir < 0 ? 1 : -1), -6, 6);
        m.skew += (target - m.skew) * .1;
        m.track.style.transform = 'translate3d(' + m.x.toFixed(1) + 'px,0,0)';
        m.row.style.transform = 'skewX(' + m.skew.toFixed(2) + 'deg)';
      });
    });

    /* manifiesto */
    safe(() => {
      if (!words.length || !manifAnchor) return;
      const p = manifAnchor.p, N = words.length;
      const tt = clamp((p - .06) / .78) * (N + 1);
      words.forEach((w, i) => {
        const l = (Math.round(clamp(tt - i) * 20) / 20);
        if (w._l !== l) { w._l = l; w.style.setProperty('--l', l); }
      });
      boldGroups.forEach((b) => {
        const last = b.words[b.words.length - 1];
        if (last && b.el._u !== last._l) { b.el._u = last._l; b.el.style.setProperty('--u', last._l); }
      });
      if (manifCta) manifCta.classList.toggle('show', p > .92);
    });

    /* servicios */
    safe(() => {
      if (!srv || !srvTrack) return;
      if (srvH && srvAnchor) {
        srvTrack.style.transform = 'translate3d(' + (-srvAnchor.p * srvDist).toFixed(1) + 'px,0,0)';
        if (srvBar) srvBar.style.transform = 'scaleX(' + srvAnchor.p.toFixed(4) + ')';
      }
      let best = 0, bd = 1e9;
      cards.forEach((c, i) => {
        const r = c.getBoundingClientRect();
        const cxm = r.left + r.width / 2;
        if (Math.abs(cxm - vw / 2) < bd) { bd = Math.abs(cxm - vw / 2); best = i; }
        if (!c.classList.contains('stamped') && r.left < vw * .6 && r.right > 0 && r.top < vh && r.bottom > 0) c.classList.add('stamped');
      });
      if (srvNow) { const v = String(best + 1).padStart(2, '0'); if (srvNow.textContent !== v) srvNow.textContent = v; }
    });

    /* adelanto: riel de calendario */
    safe(() => {
      if (!adelAnchor || !railArc || !pinGold) return;
      const k0 = clamp((adelAnchor.p - .22) / .45);
      const k = reduce ? 1 : (k0 < .5 ? 2 * k0 * k0 : 1 - Math.pow(-2 * k0 + 2, 2) / 2);
      const xg = 528 - 444 * k;
      pinGold.style.left = (xg / 6).toFixed(2) + '%';
      railArc.setAttribute('d', 'M528 150 Q' + ((528 + xg) / 2).toFixed(1) + ' ' + (150 - 190 * (.18 + .82 * k)).toFixed(1) + ' ' + xg.toFixed(1) + ' 150');
      if (railPlane) {
        const len = railArc.getTotalLength();
        if (len > 10) {
          const f = reduce ? .5 : ((t / 4) % 1);
          const p1 = railArc.getPointAtLength(f * len), p2 = railArc.getPointAtLength(Math.min(len, f * len + 2));
          const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x) / D2R + 90;
          railPlane.setAttribute('transform', 'translate(' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
          railPlane.style.opacity = '1';
        } else railPlane.style.opacity = '0';
      }
    });

    /* proceso: ruta de vuelo */
    safe(() => {
      if (!prList) return;
      const r = prList.getBoundingClientRect();
      const pf = clamp((vh * .6 - r.top) / Math.max(1, r.height));
      prList.style.setProperty('--pf', pf.toFixed(4));
      if (prPlane) prPlane.style.setProperty('--rot', (Math.sin(t * 1.4) * 10).toFixed(1) + 'deg');
      prSteps.forEach((s) => { const sr = s.getBoundingClientRect(); s.classList.toggle('on', sr.top + 40 < vh * .6); });
    });

    /* historias: imagen que se abre + mosaico parallax */
    safe(() => {
      if (histAnchor && histA && !reduce) {
        const p = histAnchor.p;
        histA.style.setProperty('--q', clamp((p - .05) / .65).toFixed(4));
        const o = clamp((p - .7) / .2);
        histA.style.setProperty('--o', o.toFixed(3));
        if (histOver) histOver.style.pointerEvents = o > .5 ? 'auto' : 'none';
      }
      if (mosAnchor && !reduce) {
        mosCols.forEach((c) => {
          const sp = parseFloat(c.dataset.speed) || 0;
          c.style.transform = 'translate3d(0,' + ((mosAnchor.p - .5) * sp * vh * 3).toFixed(1) + 'px,0)';
        });
      }
    });

    /* casos: tarjetas apiladas */
    safe(() => {
      if (reduce) return;
      stackCards.forEach((c, i) => {
        const nx = stackCards[i + 1];
        let depth = 0;
        if (nx) {
          const nt = nx.getBoundingClientRect().top;
          const myTop = 88 + i * 22;
          depth = clamp((vh - nt) / Math.max(1, vh - myTop - 20));
        }
        setVar(c, '--depth', depth.toFixed(3));
      });
    });

    /* contadores */
    safe(() => counters.forEach((c) => {
      if (c.dataset.done) return;
      const r = c.getBoundingClientRect();
      if (r.top < vh * .88 && r.bottom > 0) runCount(c);
    }));

    requestAnimationFrame(tick);
  }

  /* Observador extra para contadores (el respaldo por geometría ya está en tick) */
  safe(function () {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) { runCount(e.target); io.unobserve(e.target); } }), { threshold: .3 });
    counters.forEach((c) => io.observe(c));
  });

  function onResize() {
    safe(setupServicios);
    safe(measureMarquee);
    if (heroGlobe) safe(() => heroGlobe.resize());
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('load', () => { onResize(); setTimeout(onResize, 600); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => safe(onResize));
  onResize();
  requestAnimationFrame(tick);
})();
