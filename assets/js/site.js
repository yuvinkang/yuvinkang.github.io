// Site behaviour: scroll fades, active tab, progress line + climber, Ferris wheel, project-page widgets.
(function () {
  var reveals = document.querySelectorAll('.reveal');
  var tabs = document.querySelectorAll('.tab[data-target]');
  var sections = document.querySelectorAll('.section[id], .bp-sheet[id]');
  var nav = document.querySelector('.sidenav');
  var hero = document.querySelector('.hero-inner');
  var IO = 'IntersectionObserver' in window;

  // 1. Fade each section in as it enters the screen
  if (IO) {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); revealObs.unobserve(e.target); }
      });
    }, { threshold: 0.08 });
    reveals.forEach(function (el) { revealObs.observe(el); });

    // 2. Highlight the tab for the section in the middle of the screen
    if (sections.length) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          tabs.forEach(function (t) { t.classList.toggle('active', t.dataset.target === e.target.id); });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      sections.forEach(function (s) { spy.observe(s); });
    }
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  // 2b. Only animate stick-figure scenes while they're on screen
  var scenes = document.querySelectorAll('.scene');
  if (IO) {
    var sceneObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('in-view', e.isIntersecting); });
    }, { rootMargin: '80px 0px' });
    scenes.forEach(function (s) { sceneObs.observe(s); });
  } else {
    scenes.forEach(function (s) { s.classList.add('in-view'); });
  }

  // 2c. The closing film quote replays: its lines fade in and float up when it
  //     comes into view, and fade back out when it leaves, either direction.
  var film = document.querySelector('.bio-film');
  if (film) {
    if (IO) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { e.target.classList.toggle('in-view', e.isIntersecting); });
      }, { threshold: 0.4 }).observe(film);
    } else {
      film.classList.add('in-view');
    }
  }

  // 2d. Horizontal carousel: [data-mech] slides one card at a time, with
  //     arrows, dots, drag and the arrow keys.
  document.querySelectorAll('[data-mech]').forEach(function (box) {
    var track = box.querySelector('.mech-track');
    var cards = box.querySelectorAll('[data-mech-card]');
    var dots = box.querySelectorAll('[data-mech-go]');
    var i = 0, startX = null;
    function go(n) {
      i = Math.max(0, Math.min(cards.length - 1, n));
      track.style.transform = 'translateX(' + (-i * 100) + '%)';
      cards.forEach(function (c, k) { c.classList.toggle('on', k === i); });
      dots.forEach(function (d, k) {
        d.classList.toggle('on', k === i);
        d.setAttribute('aria-current', k === i);
      });
    }
    var prev = box.querySelector('[data-mech-prev]');
    var next = box.querySelector('[data-mech-next]');
    if (prev) prev.addEventListener('click', function () { go(i - 1); });
    if (next) next.addEventListener('click', function () { go(i + 1); });
    dots.forEach(function (d) {
      d.addEventListener('click', function () { go(+d.dataset.mechGo); });
    });
    box.addEventListener('pointerdown', function (e) { startX = e.clientX; });
    box.addEventListener('pointermove', function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 70) { go(i + (dx < 0 ? 1 : -1)); startX = e.clientX; }
    });
    box.addEventListener('pointerup', function () { startX = null; });
    box.addEventListener('pointercancel', function () { startX = null; });
    box.setAttribute('tabindex', '0');
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { go(i + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { go(i - 1); e.preventDefault(); }
    });
    go(0);
  });

  // 2e. Biolistics condition explorer: pick a pressure and a distance, see
  //     what that run actually returned, and light up its box on the plot.
  document.querySelectorAll('[data-bio]').forEach(function (box) {
    var pBtns = box.querySelectorAll('[data-bio-p]');
    var dBtns = box.querySelectorAll('[data-bio-d]');
    var cells = box.querySelectorAll('[data-bio-cell]');
    var groups = document.querySelectorAll('.boxplot .bp-group');
    var P = pBtns[0] && pBtns[0].dataset.bioP;
    var D = dBtns[0] && dBtns[0].dataset.bioD;
    function show() {
      pBtns.forEach(function (b) { b.classList.toggle('on', b.dataset.bioP === P); });
      dBtns.forEach(function (b) { b.classList.toggle('on', b.dataset.bioD === D); });
      var key = P + '-' + D, lit = -1;
      cells.forEach(function (c) {
        var on = c.dataset.bioCell === key;
        c.classList.toggle('on', on);
        if (on) lit = +c.dataset.bioGroup;
      });
      groups.forEach(function (g, k) { g.classList.toggle('lit', k === lit); });
      document.querySelector('.boxplot').classList.toggle('has-lit', lit >= 0);
    }
    pBtns.forEach(function (b) {
      b.addEventListener('click', function () { P = b.dataset.bioP; show(); });
    });
    dBtns.forEach(function (b) {
      b.addEventListener('click', function () { D = b.dataset.bioD; show(); });
    });
    show();
  });

  // 3. Progress line, climbing stickman, gentle hero fade
  var climbTimer;
  function onScroll() {
    var y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(y / max, 1) : 0;
    if (nav) {
      nav.style.setProperty('--progress', p);
      nav.classList.add('is-climbing');
      clearTimeout(climbTimer);
      climbTimer = setTimeout(function () { nav.classList.remove('is-climbing'); }, 220);
    }
    if (hero) {
      var f = Math.min(y / (window.innerHeight * 0.8), 1);
      hero.style.opacity = 1 - f * 0.9;
      hero.style.transform = 'translateY(' + (f * -24) + 'px)';
    }
    if (sections.length && y < window.innerHeight * 0.4) tabs.forEach(function (t) { t.classList.remove('active'); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 4. Ferris wheel — photos ride in cabins; stickmen speak on hover
  document.querySelectorAll('[data-wheel]').forEach(function (w) {
    var rotor = w.querySelector('.rotor');
    var gondolas = Array.prototype.slice.call(w.querySelectorAll('.gondola'));
    var n = gondolas.length; if (!n || !rotor) return;
    var CX = 250, CY = 232, R = 158, VW = 500, VH = 540;
    var theta = -90, omega = 0, AUTO = 9, relax = 2.4;
    var active = null, dragging = false, moved = 0, visible = true, last = 0;
    var sway = gondolas.map(function () { return { s: 0, v: 0, lastW: 0 }; });

    function setActive(g) {
      if (active === g) return;
      if (active) active.classList.remove('is-active');
      active = g;
      if (g) g.classList.add('is-active');
      w.classList.toggle('is-paused', !!g);
    }

    function frame(t) {
      if (!visible) { last = 0; requestAnimationFrame(frame); return; }
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016; last = t;
      if (!dragging) {
        var target = active ? 0 : AUTO;
        // ease toward the target speed, then let leftover momentum bleed off
        omega += (target - omega) * (1 - Math.exp(-relax * dt));
        if (Math.abs(omega) > Math.abs(target) + 1) omega *= Math.exp(-0.9 * dt);
        theta += omega * dt;
      }
      rotor.setAttribute('transform', 'rotate(' + theta.toFixed(2) + ' ' + CX + ' ' + CY + ')');
      for (var i = 0; i < n; i++) {
        var a = (theta + i * 360 / n) * Math.PI / 180;
        var x = CX + R * Math.cos(a), y = CY + R * Math.sin(a);
        var g = gondolas[i];
        g.style.left = (x / VW * 100) + '%';
        g.style.top = (y / VH * 100) + '%';
        // cabins swing like pendulums when the wheel speeds up or slows down
        // pendulum: driven by the cabin's tangential acceleration, lightly damped
        var st = sway[i];
        var goal = Math.max(-26, Math.min(26, -omega * 0.52 - (omega - st.lastW) / Math.max(dt, .001) * 0.012));
        st.lastW = omega;
        var k = 34, c = 2 * Math.sqrt(k) * 0.26;          // near-critical damping
        st.v += ((goal - st.s) * k - st.v * c) * dt;
        st.s += st.v * dt;
        g.style.setProperty('--sway', st.s.toFixed(2) + 'deg');
        g.style.setProperty('--lean', (st.s * -0.45).toFixed(2) + 'deg');
        g.style.zIndex = active === g ? 30 : Math.round(10 + y / 30);
      }
      w.classList.toggle('is-fast', Math.abs(omega) > AUTO * 1.8);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    if (IO) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(w);

    gondolas.forEach(function (g) {
      g.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !dragging) setActive(g); });
      g.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && active === g) setActive(null); });
      g.addEventListener('focus', function () { setActive(g); });
      g.addEventListener('blur', function () { if (active === g) setActive(null); });
      g.addEventListener('click', function () {
        if (moved > 6) return;
        if (active !== g) { setActive(g); return; }   // first tap on touch screens shows the blurb
        openLightbox(g);
      });
    });

    // drag anywhere on the wheel to spin it (with inertia)
    var lastAng = 0, lastTime = 0;
    function pointerAngle(e) {
      var r = w.getBoundingClientRect();
      var hx = r.left + r.width * CX / VW, hy = r.top + r.height * CY / VH;
      return Math.atan2(e.clientY - hy, e.clientX - hx) * 180 / Math.PI;
    }
    w.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true; moved = 0; lastAng = pointerAngle(e); lastTime = performance.now();
      w.classList.add('dragging');
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var ang = pointerAngle(e), d = ang - lastAng;
      if (d > 180) d -= 360; if (d < -180) d += 360;
      var now = performance.now(), dt = Math.max(0.008, (now - lastTime) / 1000);
      theta += d; moved += Math.abs(d) * 3;
      omega = omega * 0.6 + (d / dt) * 0.4;
      lastAng = ang; lastTime = now;
      if (moved > 6) setActive(null);
    });
    window.addEventListener('pointerup', function () {
      if (!dragging) return;
      dragging = false; w.classList.remove('dragging');
      omega = Math.max(-240, Math.min(240, omega));
      setTimeout(function () { moved = 0; }, 0);
    });
    document.addEventListener('pointerdown', function (e) { if (active && !w.contains(e.target)) setActive(null); });
  });

  // 4b. Poke a stick figure and it reacts
  document.querySelectorAll('.scene').forEach(function (sc) {
    sc.addEventListener('click', function () {
      if (sc.classList.contains('is-poked')) return;
      sc.classList.add('is-poked');
      setTimeout(function () { sc.classList.remove('is-poked'); }, 1400);
    });
  });

  // 4c. The hero figures notice the cursor: each head shifts a little toward
  //     the pointer. Small on purpose — a glance, not a stare.
  var heroScene = document.querySelector('.scene-hero');
  if (heroScene && window.matchMedia('(pointer: fine)').matches) {
    var figs = heroScene.querySelectorAll('.fig');
    var raf = null, px = 0, py = 0;
    function look() {
      raf = null;
      figs.forEach(function (f) {
        var r = f.getBoundingClientRect();
        if (!r.width) return;
        var dx = px - (r.left + r.width / 2);
        var dy = py - (r.top + r.height * 0.22);
        var d = Math.sqrt(dx * dx + dy * dy) || 1;
        var reach = Math.min(1, d / 520);
        f.style.setProperty('--look-x', (dx / d * 2.1 * reach).toFixed(2) + 'px');
        f.style.setProperty('--look-y', (dy / d * 1.5 * reach).toFixed(2) + 'px');
      });
    }
    window.addEventListener('pointermove', function (e) {
      px = e.clientX; py = e.clientY;
      if (!raf) raf = requestAnimationFrame(look);
    }, { passive: true });
  }

  // 4d. Click a bassist and hear one. Plucked note synthesised on the spot,
  //     so there is no audio file and nothing plays unprompted.
  var actx = null, step = 0;
  var SCALE = [49.0, 55.0, 61.7, 65.4, 73.4, 82.4, 92.5, 98.0];   // E1 up to G2
  function pluck() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') actx.resume();
      var f = SCALE[step % SCALE.length];
      step++;
      var t = actx.currentTime;
      var gain = actx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.22, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      var filter = actx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, t);
      filter.frequency.exponentialRampToValueAtTime(320, t + 1.6);
      [1, 2, 3, 4.01].forEach(function (h, k) {
        var o = actx.createOscillator();
        o.type = k === 0 ? 'sawtooth' : 'sine';
        o.frequency.setValueAtTime(f * h, t);
        var g = actx.createGain();
        g.gain.value = [0.5, 0.22, 0.12, 0.06][k];
        o.connect(g); g.connect(filter);
        o.start(t); o.stop(t + 2.3);
      });
      filter.connect(gain); gain.connect(actx.destination);
    } catch (err) { /* no audio, no problem */ }
  }
  document.querySelectorAll('.scene-bass, .scene-hero').forEach(function (sc) {
    sc.classList.add('is-playable');
    sc.addEventListener('click', pluck);
  });

  // 4e. Walk the route as the page scrolls past it. Same quadratic curve as
  //     the SVG in journey.html: P0 (60,230), P1 (500,20), P2 (940,230).
  var trip = document.querySelector('[data-trip]');
  if (trip) {
    var walker = trip.querySelector('[data-trip-walker]');
    var arcDone = trip.querySelector('.trip-arc-done');
    var LEN = arcDone ? arcDone.getTotalLength() : 0;
    if (arcDone) { arcDone.style.strokeDasharray = LEN; arcDone.style.strokeDashoffset = LEN; }
    function bez(t, a, b, c) {
      var u = 1 - t;
      return u * u * a + 2 * u * t * b + t * t * c;
    }
    function walk() {
      var r = trip.getBoundingClientRect();
      var vh = window.innerHeight;
      // 0 when the strip first clears the bottom, 1 once it has passed the top third
      var p = (vh - r.top) / (vh * 0.55 + r.height);
      p = Math.max(0, Math.min(1, p));
      var x = bez(p, 60, 500, 940) / 1000 * 100;
      var y = bez(p, 230, 20, 230) / 300 * 100;
      walker.style.left = x + '%';
      walker.style.top = y + '%';
      trip.style.setProperty('--trip', p.toFixed(3));
      if (arcDone) arcDone.style.strokeDashoffset = LEN * (1 - p);
    }
    walk();
    window.addEventListener('scroll', walk, { passive: true });
    window.addEventListener('resize', walk);
  }

  // 4f. Number keys jump between sections; "g" goes back to the top.
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (e.key === 'g' || e.key === 'G') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    var n = parseInt(e.key, 10);
    if (!n || n < 1 || n > sections.length) return;
    var target = sections[n - 1];
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // 4g. Penalty shootout. Drag from the ball to aim, release to shoot; the
  //     keeper picks a side and sometimes picks right.
  var pk = document.querySelector('[data-pk]');
  if (pk) {
    var svg = pk.querySelector('.pk-pitch');
    var ball = pk.querySelector('[data-pk-ball]');
    var keeper = pk.querySelector('[data-pk-keeper]');
    var aim = pk.querySelector('[data-pk-aim]');
    var hint = pk.querySelector('[data-pk-hint]');
    var goalsEl = pk.querySelector('[data-pk-goals]');
    var shotsEl = pk.querySelector('[data-pk-shots]');
    var fx = pk.querySelector('[data-pk-fx]');
    var score = pk.querySelector('.pk-score');
    var SPOT = { x: 260, y: 244 };
    var goals = 0, shots = 0, busy = false, dragging = false;

    function place(x, y) { ball.setAttribute('transform', 'translate(' + x + ' ' + y + ')'); }
    place(SPOT.x, SPOT.y);

    function toSvg(e) {
      var r = svg.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) / r.width * 520,
        y: (e.clientY - r.top) / r.height * 260
      };
    }

    function reset() {
      busy = false;
      ball.style.transition = 'none';
      keeper.style.transition = 'none';
      place(SPOT.x, SPOT.y);
      keeper.setAttribute('transform', 'translate(0 0)');
      keeper.classList.remove('dive');
      requestAnimationFrame(function () {
        ball.style.transition = '';
        keeper.style.transition = '';
      });
    }

    function shoot(target) {
      if (busy) return;
      busy = true;
      shots++;
      // keeper commits to a third, with a little randomness about how far
      var third = Math.floor(Math.random() * 3) - 1;            // -1, 0, 1
      var dive = third * (78 + Math.random() * 26);
      keeper.style.transition = 'transform .42s cubic-bezier(.2,.8,.3,1)';
      keeper.setAttribute('transform', 'translate(' + dive.toFixed(0) + ' ' + (third ? 22 : 0) + ')');
      if (third) keeper.classList.add('dive');

      var tx = Math.max(118, Math.min(402, target.x));
      var ty = Math.max(48, Math.min(236, target.y));
      ball.style.transition = 'transform .46s cubic-bezier(.3,.6,.4,1)';
      place(tx, ty);

      var inGoal = tx > 136 && tx < 384 && ty > 66 && ty < 222;
      var saved = Math.abs(tx - (260 + dive)) < 34 && Math.abs(ty - (150 + (third ? 22 : 0))) < 52;
      setTimeout(function () {
        var outcome = (inGoal && !saved) ? 'goal' : saved ? 'save' : 'wide';
        // burst at the point of impact
        fx.setAttribute('transform', 'translate(' + tx.toFixed(0) + ' ' + ty.toFixed(0) + ')');
        fx.classList.remove('goal', 'save', 'wide');
        void fx.getBoundingClientRect();          // restart the animations
        fx.classList.add(outcome);
        pk.classList.add('is-' + outcome);

        if (outcome === 'goal') {
          goals++;
          hint.textContent = 'Goal.';
          score.classList.add('pop');
        } else if (outcome === 'save') {
          hint.textContent = 'Saved.';
          // the keeper pushes it away
          setTimeout(function () {
            ball.style.transition = 'transform .5s cubic-bezier(.2,.7,.3,1)';
            place(tx + (tx < 260 ? -74 : 74), ty + 52);
          }, 90);
        } else {
          hint.textContent = 'Wide.';
        }
        goalsEl.textContent = goals;
        shotsEl.textContent = shots;
        setTimeout(function () {
          pk.classList.remove('is-goal', 'is-save', 'is-wide');
          fx.classList.remove('goal', 'save', 'wide');
          score.classList.remove('pop');
          hint.textContent = 'Drag the ball to aim, let go to shoot.';
          reset();
        }, 1400);
      }, 460);
    }

    svg.addEventListener('pointerdown', function (e) {
      if (busy) return;
      dragging = true;
      svg.setPointerCapture && svg.setPointerCapture(e.pointerId);
      aim.classList.add('on');
      e.preventDefault();
    });
    svg.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var p = toSvg(e);
      aim.setAttribute('x2', p.x.toFixed(1));
      aim.setAttribute('y2', p.y.toFixed(1));
    });
    svg.addEventListener('pointerup', function (e) {
      if (!dragging) return;
      dragging = false;
      aim.classList.remove('on');
      aim.setAttribute('x2', SPOT.x); aim.setAttribute('y2', SPOT.y);
      shoot(toSvg(e));
    });
    svg.addEventListener('pointercancel', function () {
      dragging = false;
      aim.classList.remove('on');
    });
  }

  // Live demo embeds: lay the app out at 1024x700 and scale it to the column; phones get the app's own mobile layout.
  document.querySelectorAll('[data-demo]').forEach(function (box) {
    var frame = box.querySelector('iframe');
    var W = 1024, H = 700;
    function fit() {
      var w = box.clientWidth;
      if (w < 700) {
        frame.style.width = '100%'; frame.style.height = '100%'; frame.style.transform = ''; box.style.height = '';
        return;
      }
      var s = Math.min(1, w / W);
      frame.style.width = W + 'px'; frame.style.height = H + 'px';
      frame.style.transform = 'scale(' + s + ')';
      box.style.height = Math.round(H * s) + 'px';
    }
    fit();
    window.addEventListener('resize', fit);
  });

  // 4h. Exploded-view scrubber. Double-buffered: two <img> layers take turns,
  //     and a frame is only swapped in once it has decoded, so a frame never
  //     paints half-drawn and the two layers never cross-fade through the
  //     background. The markup ships all the frames as plain <img> tags (so
  //     they work with no JS); here they become the preload list.
  document.querySelectorAll('[data-explode]').forEach(function (box) {
    var srcs = [].map.call(box.querySelectorAll('img'), function (im) {
      return im.currentSrc || im.src;
    });
    if (!srcs.length) return;
    var alts = [].map.call(box.querySelectorAll('img'), function (im) { return im.alt; });
    var range = box.parentNode.querySelector('input[type=range]');
    var readout = box.parentNode.querySelector('[data-explode-read]');
    var last = srcs.length - 1;

    box.innerHTML = '';
    var buf = [new Image(), new Image()];
    buf.forEach(function (b, k) {
      b.className = 'xp-buf';
      b.draggable = false;
      b.decoding = 'sync';
      b.alt = k === 0 ? (alts[0] || '') : '';
      box.appendChild(b);
    });
    var front = 0;
    buf[0].src = srcs[0];
    buf[0].classList.add('on');

    // hold every frame in memory, so a swap is only a src change on a
    // cached image and never a network round trip mid-drag
    var cache = srcs.map(function (src) {
      var im = new Image();
      im.src = src;
      return im;
    });
    var ready = 0;
    cache.forEach(function (im) {
      function done() {
        if (++ready === cache.length) box.classList.add('xp-ready');
      }
      if (im.complete) done(); else { im.onload = done; im.onerror = done; }
    });

    var i = 0, startX = null, startI = 0, pending = null;
    function paint(n) {
      var back = buf[1 - front];
      function flip() {
        back.classList.add('on');
        buf[front].classList.remove('on');
        front = 1 - front;
        if (pending !== null) { var p = pending; pending = null; paint(p); }
      }
      if (back.src === cache[n].src && back.complete) { flip(); return; }
      back.src = srcs[n];
      if (back.decode) {
        back.decode().then(flip, flip);
      } else if (back.complete) {
        flip();
      } else {
        back.onload = flip;
      }
    }
    function set(n) {
      var k = Math.max(0, Math.min(last, Math.round(n)));
      if (range) range.value = k;
      if (readout) readout.textContent = k === 0 ? 'assembled'
        : k === last ? 'fully exploded'
        : Math.round(k / last * 100) + '%';
      if (k === i) return;
      i = k;
      paint(k);
    }
    box.addEventListener('pointerdown', function (e) {
      startX = e.clientX; startI = i;
      box.setPointerCapture && box.setPointerCapture(e.pointerId);
      box.classList.add('grabbing');
      e.preventDefault();
    });
    box.addEventListener('pointermove', function (e) {
      if (startX === null) return;
      var w = box.getBoundingClientRect().width || 1;
      set(startI + (e.clientX - startX) / (w * 0.72) * last);
    });
    function stop() { startX = null; box.classList.remove('grabbing'); }
    box.addEventListener('pointerup', stop);
    box.addEventListener('pointercancel', stop);
    if (range) { range.max = last; range.addEventListener('input', function () { set(+range.value); }); }
    set(0);
  });

  // 4i. Recruiter mode. The condensed view lives in the page already; the
  //     button swaps which half of the page is shown and puts #recruiter on
  //     the URL, so the short version can be linked straight to.
  var rec = document.getElementById('recruiter');
  if (rec) {
    function setRec(on, push) {
      document.body.classList.toggle('rec-on', on);
      if (push) {
        var url = location.pathname + location.search + (on ? '#recruiter' : '');
        history.replaceState(null, '', url);
      }
      window.scrollTo({ top: 0, behavior: push ? 'smooth' : 'auto' });
      if (on) { var h = rec.querySelector('.rec-name'); if (h) h.setAttribute('tabindex', '-1'), h.focus({ preventScroll: true }); }
    }
    document.querySelectorAll('[data-rec-on]').forEach(function (b) {
      b.addEventListener('click', function () { setRec(true, true); });
    });
    document.querySelectorAll('[data-rec-off]').forEach(function (b) {
      b.addEventListener('click', function () { setRec(false, true); });
    });
    if (location.hash === '#recruiter') setRec(true, false);
    window.addEventListener('hashchange', function () {
      setRec(location.hash === '#recruiter', false);
    });

    // expand one piece of evidence at a time
    rec.querySelectorAll('[data-rec-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = btn.closest('.rec-item');
        var open = item.classList.contains('open');
        rec.querySelectorAll('.rec-item.open').forEach(function (o) {
          o.classList.remove('open');
          o.querySelector('[data-rec-open]').setAttribute('aria-expanded', 'false');
        });
        if (!open) {
          item.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });

    // filter by area
    var tabs = rec.querySelectorAll('[data-rec-tab]');
    var items = rec.querySelectorAll('.rec-item');
    var countEl = rec.querySelector('[data-rec-count]');
    var emptyEl = rec.querySelector('[data-rec-empty]');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        var key = t.dataset.recTab, n = 0;
        tabs.forEach(function (o) { o.classList.toggle('on', o === t); });
        items.forEach(function (it) {
          var show = key === 'all' || it.dataset.recArea === key;
          it.hidden = !show;
          if (show) n++; else {
            it.classList.remove('open');
            it.querySelector('[data-rec-open]').setAttribute('aria-expanded', 'false');
          }
        });
        if (countEl) countEl.textContent = n;
        if (emptyEl) emptyEl.hidden = n > 0;
      });
    });
  }

  // 5. Lightbox for wheel photos
  var box = document.querySelector('.lightbox');
  function openLightbox(g) {
    if (!box || !box.showModal) return;
    box.querySelector('img').src = g.dataset.src;
    box.querySelector('img').alt = g.dataset.caption || '';
    box.querySelector('.lightbox-cap strong').textContent = g.dataset.caption || '';
    box.querySelector('.lightbox-cap span').textContent = g.dataset.blurb || '';
    box.showModal();
  }
  if (box) {
    box.querySelector('.lightbox-close').addEventListener('click', function () { box.close(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  }

  // 6. Project-page widgets (used by the Prari page; harmless elsewhere)
  // 6a. count-up numbers
  var counters = document.querySelectorAll('[data-count]');
  if (IO && counters.length) {
    var cObs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, end = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length;
        var pre = el.dataset.pre || '', suf = el.dataset.suf || '', t0 = performance.now();
        (function tick(t) {
          var k = Math.min(1, (t - t0) / 1200), v = end * (1 - Math.pow(1 - k, 3));
          el.textContent = pre + v.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
          if (k < 1) requestAnimationFrame(tick);
        })(t0);
        cObs.unobserve(el);
      });
    }, { threshold: 0.4 });
    counters.forEach(function (c) { cObs.observe(c); });
  }

  // 6b. tab / toggle groups: [data-toggle-group] buttons with data-show="key" toggle [data-panel="key"]
  document.querySelectorAll('[data-toggle-group]').forEach(function (grp) {
    var scope = grp.closest('[data-toggle-scope]') || document;
    var btns = grp.querySelectorAll('[data-show]');
    function show(key) {
      btns.forEach(function (b) { var on = b.dataset.show === key; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      scope.querySelectorAll('[data-panel]').forEach(function (p) { p.classList.toggle('on', p.dataset.panel === key); });
      scope.setAttribute('data-state', key);
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () { show(b.dataset.show); });
      if (grp.hasAttribute('data-hover')) b.addEventListener('mouseenter', function () { show(b.dataset.show); });
    });
    if (btns[0]) show(btns[0].dataset.show);
  });

  // 6c. drag / slider to "turn" a stack of render angles
  document.querySelectorAll('[data-turntable]').forEach(function (tt) {
    var imgs = tt.querySelectorAll('img'), range = tt.parentNode.querySelector('input[type=range]'), idx = 0, startX = null;
    function set(i) {
      idx = (i + imgs.length) % imgs.length;
      imgs.forEach(function (im, k) { im.classList.toggle('on', k === idx); });
      if (range) range.value = idx;
    }
    tt.addEventListener('pointerdown', function (e) { startX = e.clientX; tt.setPointerCapture && tt.setPointerCapture(e.pointerId); });
    tt.addEventListener('pointermove', function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 60) { set(idx + (dx < 0 ? 1 : -1)); startX = e.clientX; }
    });
    tt.addEventListener('pointerup', function () { startX = null; });
    if (range) range.addEventListener('input', function () { set(+range.value); });
    set(0);
  });


  // 7. Ambient background field — drifting objects with inertia that scatter from the cursor
  (function ambient() {
    var host = document.querySelector('[data-ambient] .ambient-field');
    if (!host) return;
    // [symbol, px size, mass, colour class]
    var KINDS = [
      ['note', 30, .9, 'c-music'], ['beam', 36, .9, 'c-music'],
      ['ball', 34, 1.15, 'c-ball'], ['ball', 26, 1.15, 'c-ball'],
      ['plantcell', 42, 1.0, 'c-plant'], ['cell', 40, 1.0, 'c-cell'], ['dna', 32, .85, 'c-cell'],
      ['screwdriver', 30, .8, 'c-tool'], ['wrench', 34, .95, 'c-tool'], ['caliper', 34, .9, 'c-tool'],
      ['gear', 32, 1.0, 'c-tool'],
      ['flask', 30, .85, 'c-lab'], ['pipette', 26, .7, 'c-lab'],
      ['sigma', 30, .8, 'c-math'], ['integral', 32, .75, 'c-math'], ['pi', 28, .7, 'c-math'],
      ['delta', 32, .8, 'c-math'], ['pval', 40, .8, 'c-math'], ['sd', 28, .7, 'c-math'],
      ['euler', 46, .85, 'c-math'], ['mu', 26, .7, 'c-math']
    ];
    var count = innerWidth < 760 ? 12 : (innerWidth < 1200 ? 17 : 23);
    var items = [], W = innerWidth, H = innerHeight;
    var mouse = { x: -9999, y: -9999, active: false };

    for (var i = 0; i < count; i++) {
      var k = KINDS[i % KINDS.length];
      var el = document.createElement('span');
      el.className = 'am ' + k[3];
      el.innerHTML = '<svg viewBox="0 0 40 34" width="' + k[1] + '" height="' + (k[1] * .85) + '"><use href="#am-' + k[0] + '"/></svg>';
      host.appendChild(el);
      var ang = Math.random() * Math.PI * 2, sp = 9 + Math.random() * 11;
      items.push({
        el: el, r: k[1] * .5, m: k[2],
        x: Math.random() * W, y: Math.random() * H,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        a: Math.random() * 360, va: (Math.random() - .5) * 9,
        // each one wanders on its own slow heading
        wa: Math.random() * Math.PI * 2, ws: 0.18 + Math.random() * 0.3
      });
    }

    addEventListener('resize', function () { W = innerWidth; H = innerHeight; });
    addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; }, { passive: true });
    addEventListener('pointerleave', function () { mouse.active = false; mouse.x = mouse.y = -9999; });

    var last = 0, running = true, layer = document.querySelector('[data-ambient]'), fade = 1;
    document.addEventListener('visibilitychange', function () { running = !document.hidden; last = 0; });
    // only on the landing page: fade out over the first screen, then stop
    function updateFade() {
      var hero = document.querySelector('.hero');
      var span = hero ? hero.offsetHeight * 0.7 : innerHeight * 0.7;
      var f = 1 - Math.min(1, Math.max(0, scrollY / span));
      if (Math.abs(f - fade) > 0.01) { fade = f; layer.style.setProperty('--amb-fade', f.toFixed(2)); }
    }
    addEventListener('scroll', updateFade, { passive: true });
    updateFade();

    function step(t) {
      requestAnimationFrame(step);
      if (!running || fade <= 0.02) { last = 0; return; }   // stopped once it has faded out
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016; last = t;
      var R = 170, R2 = R * R;
      for (var i = 0; i < items.length; i++) {
        var p = items[i];
        if (mouse.active) {
          var dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 1) {
            var d = Math.sqrt(d2), f = 1 - d / R;
            var push = f * f * 3400 / p.m;
            p.vx += (dx / d) * push * dt;
            p.vy += (dy / d) * push * dt;
            p.va += (dx / d) * f * 90 * dt;
          }
        }
        // slow wandering heading keeps everything drifting instead of settling
        p.wa += (Math.random() - .5) * 1.2 * dt + p.ws * dt;
        p.vx += Math.cos(p.wa) * 13 * dt;
        p.vy += Math.sin(p.wa) * 13 * dt;
        // light drag only — enough to damp a cursor hit, not enough to stop the drift
        var drag = Math.exp(-0.22 * dt);
        p.vx *= drag; p.vy *= drag; p.va *= Math.exp(-0.35 * dt);
        var sp = Math.hypot(p.vx, p.vy);
        if (sp > 190) { p.vx *= 190 / sp; p.vy *= 190 / sp; }
        else if (sp < 5) { var s2 = 5 / (sp || 1); p.vx *= s2; p.vy *= s2; }   // never fully stall
        p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
        if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx) * .8; p.va += 10; }
        else if (p.x > W - p.r) { p.x = W - p.r; p.vx = -Math.abs(p.vx) * .8; p.va -= 10; }
        if (p.y < p.r) { p.y = p.r; p.vy = Math.abs(p.vy) * .8; }
        else if (p.y > H - p.r) { p.y = H - p.r; p.vy = -Math.abs(p.vy) * .8; }
        p.el.style.transform = 'translate3d(' + (p.x - p.r) + 'px,' + (p.y - p.r * .85) + 'px,0) rotate(' + p.a + 'deg)';
      }
    }
    requestAnimationFrame(step);
  })();
})();

// ═════════════════════════════════════════════════════════════
// 8. Blueprint drawing set (home page) and drafting tools (every page)
// ═════════════════════════════════════════════════════════════
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function press(group, btn) { group.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); }); }

  // 8a. Parts lists: hover a part (in the list or the drawing) to light it up; click to pin.
  $$('[data-sheet]').forEach(function (sheet) {
    var callout = $('[data-callout]', sheet), pinned = null, hov = null, auto = null;
    var buttons = $$('.bp-part', sheet);
    function show(key) {
      $$('.pt[data-part]', sheet).forEach(function (g) { g.classList.toggle('on', g.getAttribute('data-part') === key); });
      buttons.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-part') === key); b.setAttribute('aria-pressed', b.getAttribute('data-part') === pinned ? 'true' : 'false'); });
      if (!callout) return;
      var b = key && buttons.filter(function (x) { return x.getAttribute('data-part') === key; })[0];
      var n = b ? buttons.indexOf(b) + 1 : 0;
      $('.bp-callout-t', callout).textContent = b ? (n < 10 ? '0' : '') + n + ' · ' + b.getAttribute('data-name') : callout.getAttribute('data-t');
      $('.bp-callout-s', callout).textContent = b ? b.getAttribute('data-spec') : callout.getAttribute('data-s');
    }
    sheet.pin = function (key) { pinned = key; show(key); };
    sheet.autoShow = function (key) { auto = key; if (!pinned && !hov) show(key); };
    buttons.forEach(function (b) {
      var k = b.getAttribute('data-part');
      b.addEventListener('mouseenter', function () { hov = k; show(k); });
      b.addEventListener('focus', function () { hov = k; show(k); });
      b.addEventListener('mouseleave', function () { hov = null; show(pinned || auto); });
      b.addEventListener('blur', function () { hov = null; show(pinned || auto); });
      b.addEventListener('click', function () { pinned = pinned === k ? null : k; show(pinned || k); });
    });
    $$('.pt[data-part]', sheet).forEach(function (g) {
      var k = g.getAttribute('data-part');
      g.addEventListener('mouseenter', function () { hov = k; show(k); });
      g.addEventListener('mouseleave', function () { hov = null; show(pinned || auto); });
      g.addEventListener('click', function () { pinned = pinned === k ? null : k; show(pinned || k); });
    });
  });
  function pin(el, key) { var s = el.closest('[data-sheet]'); if (s && s.pin) s.pin(key); }

  // 8b. Sheet controls. Each [data-ctl] button drives one part of its drawing.
  function ctl(name) { return $$('[data-ctl="' + name + '"]'); }
  // cover: 2D drawing / 3D model
  var viewBtns = ctl('view');
  viewBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      press(viewBtns, b);
      $$('[data-view]').forEach(function (v) { v.hidden = v.getAttribute('data-view') !== b.getAttribute('data-v'); });
      if (b.getAttribute('data-v') === '3d') cad.forEach(function (c) { c.resize(); });
    });
  });
  // cover: side-bay module
  var modBtns = ctl('rv-mod');
  modBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      press(modBtns, b);
      var t = $('#rv-mod'); if (t) t.textContent = b.getAttribute('data-v');
      cad.forEach(function (c) { c.state.mod = b.getAttribute('data-v'); c.draw(); });
      pin(b, 'bay');
    });
  });
  // cover: soil probe. --rv on the svg (0 = up, 1 = in the soil) moves #rv-shaft and #rv-car;
  // .rv-read runs the NIR waves, ions and labels. Scroll sets it (section 11); the button tweens it.
  window.BP = window.BP || {};
  BP.rv = function (t) {
    var svg = $('#rv-car') && $('#rv-car').ownerSVGElement; if (!svg) return;
    svg.style.setProperty('--rv', t.toFixed(3));
    svg.classList.toggle('rv-read', t > .985);
    ctl('rv-probe').forEach(function (b) { b.setAttribute('aria-pressed', t > .5 ? 'true' : 'false'); b.textContent = t > .5 ? 'Retract probe' : 'Deploy probe'; });
    cad.forEach(function (c) { if (c.state.probe !== t > .5) { c.state.probe = t > .5; c.draw(); } });
  };
  var rvNow = 0, rvAnim = 0;
  BP.rvSet = function (t) { rvNow = t; BP.rv(t); };
  ctl('rv-probe').forEach(function (b) {
    b.addEventListener('click', function () {
      var from = rvNow, to = b.getAttribute('aria-pressed') === 'true' ? 0 : 1, t0 = performance.now();
      cancelAnimationFrame(rvAnim);
      (function step(now) {
        var k = Math.min(1, (now - t0) / 1300), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        BP.rvSet(from + (to - from) * e);
        if (k < 1) rvAnim = requestAnimationFrame(step);
      })(t0);
      pin(b, 'probe');
    });
  });
  // profile: section / exterior
  var brBtns = ctl('br-view');
  brBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      press(brBtns, b);
      var s = $('[data-br]'); if (s) s.classList.toggle('is-ext', b.getAttribute('data-v') === 'ext');
    });
  });
  // research: rupture disk, target shelf, scaffold side
  var gg = { psi: 1100, shelf: 1, apical: true };
  function wav(y, dy) { var p = []; for (var i = 0; i < 23; i++) p.push((590 + i * 5) + ',' + (y + (i % 2 ? dy : 0))); return p.join(' '); }
  function drawGG() {
    if (!$('[data-gg]')) return;
    var sy = [238, 316, 394, 472][gg.shelf], ty = sy - 5, a = (-225 + gg.psi / 2000 * 270) * Math.PI / 180;
    var set = function (id, k, v) { var e = $('#' + id); if (e) e.setAttribute(k, v); };
    set('gg-needle', 'x2', (470 + 17 * Math.cos(a)).toFixed(1)); set('gg-needle', 'y2', (62 + 17 * Math.sin(a)).toFixed(1));
    $('#gg-disk').textContent = gg.psi.toLocaleString('en-US') + ' PSI DISK';
    set('gg-target', 'transform', 'translate(0 ' + sy + ')');
    set('gg-cone', 'points', '200,' + ty + ' 240,164 280,' + ty);
    set('gg-dext', 'transform', 'translate(0 ' + ty + ')');
    set('gg-dline', 'y2', ty);
    set('gg-darrow', 'points', '332,' + ty + ' 329.7,' + (ty - 7) + ' 334.3,' + (ty - 7));
    set('gg-dtxt', 'y', ((160 + ty) / 2 + 4).toFixed(1));
    $('#gg-dtxt').textContent = 'd = ' + [3, 6, 9, 12][gg.shelf] + ' CM';
    var L = gg.psi === 1100
      ? ['1,100 PSI · TARGET DISTANCE EFFECT N.S.', 'MANN-WHITNEY U = 89.0 · p = 0.269', 'MEDIANS 7.5 VS 4.0', 'CV > 120 % IN BOTH GROUPS']
      : ['1,350 PSI · COMPARISON p = 0.053', 'MEDIANS NOT REPORTED AT 1,350 PSI', 'SWITCH TO 1,100 PSI FOR MEDIANS', 'CV > 120 % IN BOTH GROUPS'];
    L.forEach(function (t, i) { var e = $('#gg-l' + (i + 1)); if (e) e.textContent = t; });
    set('gg-ap', 'points', gg.apical ? '590,452 700,452' : '590,474 700,474');
    set('gg-b1', 'points', gg.apical ? wav(470, -3) : wav(456, 3));
    set('gg-b2', 'points', gg.apical ? wav(465, -3) : wav(461, 3));
    $('#gg-side').textContent = gg.apical ? 'APICAL SIDE UP' : 'BASAL SIDE UP';
  }
  var psiBtns = ctl('gg-psi'), shelfBtns = ctl('gg-shelf');
  psiBtns.forEach(function (b) { b.addEventListener('click', function () { press(psiBtns, b); gg.psi = +b.getAttribute('data-v'); drawGG(); pin(b, 'disk'); }); });
  shelfBtns.forEach(function (b) { b.addEventListener('click', function () { press(shelfBtns, b); gg.shelf = +b.getAttribute('data-v'); drawGG(); pin(b, 'target'); }); });
  ctl('gg-flip').forEach(function (b) {
    b.addEventListener('click', function () {
      gg.apical = !gg.apical; b.setAttribute('aria-pressed', gg.apical ? 'false' : 'true');
      b.textContent = gg.apical ? 'Flip: basal side up' : 'Flip: apical side up'; drawGG(); pin(b, 'ecm');
    });
  });
  drawGG();
  BP.gg = function (shelf, psi, apical) {
    if (gg.shelf === shelf && gg.psi === psi && gg.apical === apical) return;
    gg.shelf = shelf; gg.psi = psi; gg.apical = apical;
    shelfBtns.forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-v') === shelf ? 'true' : 'false'); });
    psiBtns.forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-v') === psi ? 'true' : 'false'); });
    ctl('gg-flip').forEach(function (b) { b.setAttribute('aria-pressed', apical ? 'false' : 'true'); b.textContent = apical ? 'Flip: basal side up' : 'Flip: apical side up'; });
    drawGG();
  };
  // experience: exploded / assembled electrode
  var elBtns = ctl('el-view');
  // t: 0 = exploded, 1 = assembled (section 11 drives it from scroll)
  BP.el = function (t) {
    $$('[data-el] [data-off]').forEach(function (g) { g.setAttribute('transform', 'translate(0 ' + (t * g.getAttribute('data-off')).toFixed(1) + ')'); });
    $$('[data-el] .lead[data-follow="off"]').forEach(function (l) {
      var g = $('[data-el] [data-off][data-part="' + l.getAttribute('data-key') + '"]'), off = g ? t * g.getAttribute('data-off') : 0;
      l.setAttribute('y2', (+l.getAttribute('data-ay') + off).toFixed(1)); var d = l.nextElementSibling; if (d) d.setAttribute('cy', l.getAttribute('y2'));
    });
    var as = t > .99, a = $('#el-assy'); if (a) a.style.display = as ? 'none' : '';
    var svgEl = $('[data-el]'); if (svgEl) svgEl.classList.toggle('is-as', as);
    var l = $('#el-lab'); if (l) l.textContent = (as ? 'ASSEMBLED' : 'EXPLODED') + ' SECTION  ·  SCALE NTS';
    elBtns.forEach(function (b) { b.setAttribute('aria-pressed', (b.getAttribute('data-v') === 'ex') !== as ? 'true' : 'false'); });
  };
  elBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      press(elBtns, b);
      var ex = b.getAttribute('data-v') === 'ex';
      $$('[data-el] [data-off]').forEach(function (g) { g.setAttribute('transform', 'translate(0 ' + (ex ? 0 : g.getAttribute('data-off')) + ')'); });
      $$('[data-el] .lead[data-follow="off"]').forEach(function (l) {
        var g = $('[data-el] [data-off][data-part="' + l.getAttribute('data-key') + '"]'), off = ex || !g ? 0 : +g.getAttribute('data-off');
        l.setAttribute('y2', (+l.getAttribute('data-ay') + off).toFixed(1)); var d = l.nextElementSibling; if (d) d.setAttribute('cy', l.getAttribute('y2'));
      });
      var a = $('#el-assy'); if (a) a.style.display = ex ? '' : 'none';
      var svgEl = $('[data-el]'); if (svgEl) svgEl.classList.toggle('is-as', !ex);
      var l = $('#el-lab'); if (l) l.textContent = (ex ? 'EXPLODED' : 'ASSEMBLED') + ' SECTION  ·  SCALE NTS';
    });
  });
  // projects: carriage travel, leg support, dispenser lever
  ctl('ch-travel').forEach(function (r) {
    r.addEventListener('input', function () {
      var x = +r.value, car = $('#ch-car');
      if (car) car.setAttribute('transform', 'translate(' + (x * 0.3).toFixed(1) + ' 0)');
      $$('.lead[data-follow="car"]').forEach(function (l) { l.setAttribute('x2', (+l.getAttribute('data-ax') + x * 0.3).toFixed(1)); var d = l.nextElementSibling; if (d) d.setAttribute('cx', l.getAttribute('x2')); });
      $$('#ch-x, [data-ch-x]').forEach(function (e) { e.textContent = x; });
      pin(r, 'drive');
    });
  });
  ctl('ch-leg').forEach(function (b) {
    b.addEventListener('click', function () {
      var up = b.getAttribute('aria-pressed') !== 'true', g = $('#ch-leg');
      b.setAttribute('aria-pressed', up ? 'true' : 'false');
      b.textContent = up ? 'Leg support raised' : 'Leg support lowered';
      if (g) g.setAttribute('transform', 'rotate(' + (up ? -84 : -14) + ' ' + g.getAttribute('data-px') + ' ' + g.getAttribute('data-py') + ')');
      pin(b, 'legrest');
    });
  });
  var day = 1;
  BP.dp = function (d) {
    if (d === day) return; day = d;
    $$('.dp-rot').forEach(function (g) { g.setAttribute('transform', 'rotate(' + ((day - 1) * 360 / 28).toFixed(2) + ' ' + g.getAttribute('data-cx') + ' ' + g.getAttribute('data-cy') + ')'); });
    var e = $('#dp-day'); if (e) e.textContent = 'DAY ' + day;
    var s = $('#dp-step'); if (s) s.textContent = 'STEP ' + Math.ceil(day / 7) + ' OF 4';
  };
  ctl('dp-press').forEach(function (b) {
    b.addEventListener('click', function () {
      day = day % 28 + 1;
      $$('.dp-rot').forEach(function (g) { g.setAttribute('transform', 'rotate(' + ((day - 1) * 360 / 28).toFixed(2) + ' ' + g.getAttribute('data-cx') + ' ' + g.getAttribute('data-cy') + ')'); });
      var d = $('#dp-day'); if (d) d.textContent = 'DAY ' + day;
      var s = $('#dp-step'); if (s) s.textContent = 'STEP ' + Math.ceil(day / 7) + ' OF 4';
      pin(b, 'carousel');
    });
  });
  // personal: pluck a string (sound only on click)
  var ac;
  function pluck(n, hz) {
    try {
      var A = window.AudioContext || window.webkitAudioContext; ac = ac || new A();
      var t = ac.currentTime, o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
      o.type = 'triangle'; o.frequency.value = hz; o2.type = 'sine'; o2.frequency.value = hz * 2;
      lp.type = 'lowpass'; lp.frequency.value = 900;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(ac.destination); o.start(t); o2.start(t); o.stop(t + 1.9); o2.stop(t + 1.9);
    } catch (e) {}
    $$('.bs-str').forEach(function (s) { s.classList.toggle('on', s.getAttribute('data-n') === n); });
    $$('button[data-pluck]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-pluck') === n ? 'true' : 'false'); });
  }
  // scroll strums the strings silently (sound only on click)
  BP.bs = function (n) {
    $$('.bs-str').forEach(function (s) {
      var on = s.getAttribute('data-n') === n; s.classList.toggle('on', on);
      if (on) { s.classList.remove('vib'); void s.getBBox(); s.classList.add('vib'); }
    });
  };
  $$('[data-pluck]').forEach(function (el) {
    el.addEventListener('click', function () { pluck(el.getAttribute('data-pluck'), +el.getAttribute('data-hz')); pin(el, 'strings'); });
  });

  // 8c. Top bar: underline the sheet that's on screen.
  var navLinks = $$('.bp-nav [data-nav]');
  if (navLinks.length && 'IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) navLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === e.target.id); }); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    $$('.bp-sheet[id]').forEach(function (s) { spy.observe(s); });
  }

  // 8d. Rotatable 3D wireframe of the rover (mm, z up). Drag to turn it; it keeps spinning a little, then settles.
  var cad = [];
  function circle(cx, cy, cz, r, axis, n) {
    var p = [];
    for (var i = 0; i <= n; i++) {
      var a = i / n * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r;
      p.push(axis === 'y' ? [cx + c, cy, cz + s] : [cx + c, cy + s, cz]);
    }
    return p;
  }
  function box(x0, x1, y0, y1, z0, z1, segs) {
    var v = [[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
    [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].forEach(function (e) { segs.push([v[e[0]], v[e[1]]]); });
  }
  function poly(p, segs) { for (var i = 1; i < p.length; i++) segs.push([p[i - 1], p[i]]); }
  function rover(st) {
    var S = [], k = 'hi';
    var body = [[-590,-250],[520,-250],[590,-250],[590,250],[520,250],[-590,250]];
    // chassis with a chamfered nose
    [[-250],[250]].forEach(function (y) {
      y = y[0]; poly([[-590,y,380],[590,y,380],[590,y,520],[520,y,580],[-590,y,580],[-590,y,380]], S);
    });
    [[-590,380],[590,380],[590,520],[520,580],[-590,580]].forEach(function (p) { S.push([[p[0],-250,p[1]],[p[0],250,p[1]]]); });
    poly([[-590,-250,560],[520,-250,560]], S); poly([[-590,250,560],[520,250,560]], S);
    // wheels
    [-430, 430].forEach(function (x) {
      [-350, 350].forEach(function (y) {
        var a = circle(x, y - 65, 210, 210, 'y', 28), b = circle(x, y + 65, 210, 210, 'y', 28);
        poly(a, S); poly(b, S);
        for (var i = 0; i < 28; i += 2) S.push([a[i], b[i]]);
        var o = y > 0 ? 65 : -65;
        poly(circle(x, y + o, 210, 140, 'y', 20), S); poly(circle(x, y + o, 210, 45, 'y', 12), S);
        for (var s = 0; s < 5; s++) { var t = s / 5 * Math.PI * 2; S.push([[x + 45 * Math.cos(t), y + o, 210 + 45 * Math.sin(t)], [x + 140 * Math.cos(t + .2), y + o, 210 + 140 * Math.sin(t + .2)]]); }
        S.push([[x, y > 0 ? 250 : -250, 380], [x, y + (y > 0 ? -65 : 65), 210]]);
      });
    });
    // mast, sensor head, GPS
    box(405, 455, -25, 25, 580, 1000, S); box(330, 540, -100, 100, 1000, 1090, S);
    poly(circle(430, 0, 1090, 50, 'z', 16), S); poly(circle(430, 0, 1130, 50, 'z', 16), S);
    [0, 4, 8, 12].forEach(function (i) { var c1 = circle(430, 0, 1090, 50, 'z', 16), c2 = circle(430, 0, 1130, 50, 'z', 16); S.push([c1[i], c2[i]]); });
    S.push([[430, 0, 1130], [430, 0, 1170]]);
    // side-bay module (the swappable part) on both sides
    var mod = [];
    [-1, 1].forEach(function (sd) { box(-330, 110, sd * 250, sd * 292, 410, 570, mod); });
    if (st.mod === 'EXT. BATTERY') box(-560, -350, -200, 200, 580, 660, mod);
    // soil probe
    var pr = []; box(240, 300, -30, 30, 260, 380, pr); pr.push([[270, 0, 260], [270, 0, st.probe ? -150 : 110]]);
    // ground grid
    var gr = []; for (var g = -900; g <= 900; g += 150) { gr.push([[g, -700, 0], [g, 700, 0]]); gr.push([[-900, g * 700 / 900, 0], [900, g * 700 / 900, 0]]); }
    return [{ segs: gr, cls: 'grid' }, { segs: S, cls: 'ink' }, { segs: mod, cls: k }, { segs: pr, cls: st.probe ? k : 'ink' }];
  }
  var VIEWS = { iso: [-0.75, 0.42], front: [-Math.PI / 2, 0], side: [0, 0], top: [0, Math.PI / 2 - 0.001] };
  $$('canvas[data-cad]').forEach(function (cv) {
    var ctx = cv.getContext('2d'), st = { yaw: VIEWS.iso[0], pitch: VIEWS.iso[1], vy: 0, vp: 0, mod: 'SOIL PROBE', probe: false };
    var raf = null, drag = null, W = 820, H = 560, dpr = 1;
    var css = getComputedStyle(document.documentElement);
    var ink = css.getPropertyValue('--bp-ink').trim() || '#EAF2FF', hi = css.getPropertyValue('--bp-hi').trim() || '#8FF0E2';
    function proj(p) {
      var cy = Math.cos(st.yaw), sy = Math.sin(st.yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
      var x = p[0] * cy - p[1] * sy, y = p[0] * sy + p[1] * cy, z = p[2] - 450;
      var d = y * cp - z * sp, zz = y * sp + z * cp;   // depth, height
      var f = 2600 / (2600 + d), sc = Math.min(W, H) / 1500;
      return [W / 2 + x * sc * f, H * .56 - zz * sc * f, d];
    }
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      rover(st).forEach(function (layer) {
        ctx.lineWidth = layer.cls === 'grid' ? .6 : 1.1;
        layer.segs.forEach(function (s) {
          var a = proj(s[0]), b = proj(s[1]), depth = (a[2] + b[2]) / 2;
          var al = layer.cls === 'grid' ? .18 : Math.max(.35, Math.min(1, .75 - depth / 2400));
          ctx.globalAlpha = al; ctx.strokeStyle = layer.cls === 'hi' ? hi : ink;
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        });
      });
      // axis triad
      ctx.globalAlpha = .9; ctx.font = '500 11px "IBM Plex Mono", monospace'; ctx.fillStyle = ink;
      var o = [56, H - 46];
      [['X', [1, 0, 0]], ['Y', [0, 1, 0]], ['Z', [0, 0, 1]]].forEach(function (ax) {
        var p0 = proj([0, 0, 450]), p1 = proj([ax[1][0] * 260, ax[1][1] * 260, 450 + ax[1][2] * 260]);
        var dx = p1[0] - p0[0], dy = p1[1] - p0[1], n = Math.hypot(dx, dy) || 1, L = 30;
        ctx.strokeStyle = ax[0] === 'Z' ? hi : ink; ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(o[0] + dx / n * L, o[1] + dy / n * L); ctx.stroke();
        ctx.fillText(ax[0], o[0] + dx / n * (L + 8) - 4, o[1] + dy / n * (L + 8) + 4);
      });
      ctx.fillText('YAW ' + Math.round((st.yaw * 180 / Math.PI) % 360) + '°  PITCH ' + Math.round(st.pitch * 180 / Math.PI) + '°', W - 190, H - 18);
      ctx.globalAlpha = 1;
    }
    function loop() {
      raf = null;
      if (!drag) {
        st.yaw += st.vy; st.pitch = Math.max(-1.2, Math.min(1.55, st.pitch + st.vp));
        st.vy *= .94; st.vp *= .9;
        if (st.goal) { st.yaw += (st.goal[0] - st.yaw) * .14; st.pitch += (st.goal[1] - st.pitch) * .14; if (Math.abs(st.goal[0] - st.yaw) + Math.abs(st.goal[1] - st.pitch) < .002) st.goal = null; }
      }
      draw();
      if (drag || st.goal || Math.abs(st.vy) + Math.abs(st.vp) > .0005) raf = requestAnimationFrame(loop);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }
    function resize() {
      var r = cv.getBoundingClientRect(); if (!r.width) return;
      dpr = window.devicePixelRatio || 1; W = r.width; H = r.width * 560 / 820;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); draw();
    }
    cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; st.goal = null; cv.setPointerCapture(e.pointerId); kick(); });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY };
      st.vy = dx * .008; st.vp = dy * .008; st.yaw += st.vy; st.pitch = Math.max(-1.2, Math.min(1.55, st.pitch + st.vp));
    });
    function end() { drag = null; kick(); }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('dblclick', function () { st.goal = VIEWS.iso.slice(); kick(); });
    var vb = $$('[data-cadview]', cv.parentNode);
    vb.forEach(function (b) { b.addEventListener('click', function () { press(vb, b); var v = VIEWS[b.getAttribute('data-cadview')]; st.vy = st.vp = 0; st.yaw = st.yaw % (Math.PI * 2); st.goal = v.slice(); kick(); }); });
    window.addEventListener('resize', resize);
    cad.push({ state: st, draw: draw, resize: resize });
  });

  // 8e. Drafting tools: draw dimensioned lines, circles and freehand marks over any page.
  var layer = $('[data-draft-layer]'), bar = $('[data-draft-bar]');
  if (!layer || !bar) return;
  var NS = 'http://www.w3.org/2000/svg', MM = 25.4 / 96, tool = 'none', cur = null, shapes = [];
  var KEY = 'yk-drafting:' + location.pathname, read = $('[data-draft-read]', bar);
  var tools = $$('[data-tool]', bar);
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function size() { layer.setAttribute('height', document.documentElement.scrollHeight); layer.style.height = document.documentElement.scrollHeight + 'px'; }
  function setTool(t) {
    tool = t; document.body.classList.toggle('drafting', t !== 'none');
    tools.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tool') === t ? 'true' : 'false'); });
    size();
  }
  function arrowHead(g, x, y, ux, uy) { el('polygon', { points: [x, y, x - 8 * ux + 3 * uy, y - 8 * uy - 3 * ux, x - 8 * ux - 3 * uy, y - 8 * uy + 3 * ux].join(' ') }, g); }
  function render(s) {
    var g = el('g', {}, layer);
    if (s.t === 'line') {
      var dx = s.x2 - s.x1, dy = s.y2 - s.y1, n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, px = -uy, py = ux;
      el('line', { x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 }, g);
      [[s.x1, s.y1], [s.x2, s.y2]].forEach(function (p) { el('line', { class: 'ext', x1: p[0] - px * 9, y1: p[1] - py * 9, x2: p[0] + px * 9, y2: p[1] + py * 9 }, g); });
      if (n > 24) { arrowHead(g, s.x2, s.y2, ux, uy); arrowHead(g, s.x1, s.y1, -ux, -uy); }
      var ang = Math.atan2(dy, dx) * 180 / Math.PI; if (ang > 90 || ang < -90) ang += 180;
      var t = el('text', { x: (s.x1 + s.x2) / 2 + px * 12, y: (s.y1 + s.y2) / 2 + py * 12, 'text-anchor': 'middle', transform: 'rotate(' + ang.toFixed(1) + ' ' + ((s.x1 + s.x2) / 2 + px * 12) + ' ' + ((s.y1 + s.y2) / 2 + py * 12) + ')' }, g);
      t.textContent = (n * MM).toFixed(1) + ' mm';
    } else if (s.t === 'circle') {
      var r = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
      el('circle', { cx: s.x1, cy: s.y1, r: r }, g);
      el('line', { class: 'ext', x1: s.x1 - 6, y1: s.y1, x2: s.x1 + 6, y2: s.y1 }, g); el('line', { class: 'ext', x1: s.x1, y1: s.y1 - 6, x2: s.x1, y2: s.y1 + 6 }, g);
      var ct = el('text', { x: s.x1 + r * .72 + 6, y: s.y1 - r * .72 - 6 }, g); ct.textContent = 'Ø ' + (2 * r * MM).toFixed(1) + ' mm';
    } else {
      el('polyline', { points: s.p.map(function (q) { return q.join(','); }).join(' ') }, g);
    }
    return g;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(shapes.map(function (s) { return s.d; }))); } catch (e) {} }
  try { (JSON.parse(localStorage.getItem(KEY)) || []).forEach(function (d) { shapes.push({ d: d, g: render(d) }); }); } catch (e) {}
  function pt(e) { return [Math.round(e.pageX * 10) / 10, Math.round(e.pageY * 10) / 10]; }
  layer.addEventListener('pointerdown', function (e) {
    if (tool === 'none') return;
    e.preventDefault(); layer.setPointerCapture(e.pointerId);
    var p = pt(e);
    cur = tool === 'pencil' ? { t: 'pencil', p: [p] } : { t: tool, x1: p[0], y1: p[1], x2: p[0], y2: p[1] };
    cur.g = render(cur);
  });
  layer.addEventListener('pointermove', function (e) {
    if (!cur) return;
    var p = pt(e);
    if (cur.t === 'pencil') cur.p.push(p);
    else {
      var dx = p[0] - cur.x1, dy = p[1] - cur.y1;
      if (e.shiftKey && cur.t === 'line') { var a = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12), n = Math.hypot(dx, dy); dx = Math.cos(a) * n; dy = Math.sin(a) * n; }
      cur.x2 = cur.x1 + dx; cur.y2 = cur.y1 + dy;
    }
    var g = render(cur); layer.replaceChild(g, cur.g); cur.g = g;
  });
  function finish() {
    if (!cur) return;
    var tiny = cur.t === 'pencil' ? cur.p.length < 2 : Math.hypot(cur.x2 - cur.x1, cur.y2 - cur.y1) < 4;
    if (tiny) layer.removeChild(cur.g);
    else { var d = {}; for (var k in cur) if (k !== 'g') d[k] = cur[k]; shapes.push({ d: d, g: cur.g }); save(); }
    cur = null;
  }
  layer.addEventListener('pointerup', finish); layer.addEventListener('pointercancel', finish);
  document.addEventListener('pointermove', function (e) { if (read) read.textContent = 'X ' + (e.pageX * MM).toFixed(1) + ' · Y ' + (e.pageY * MM).toFixed(1) + ' mm'; }, { passive: true });
  function undo() { var s = shapes.pop(); if (s) { layer.removeChild(s.g); save(); } }
  tools.forEach(function (b) { b.addEventListener('click', function () { setTool(b.getAttribute('data-tool')); }); });
  $('[data-draft-undo]', bar).addEventListener('click', undo);
  $('[data-draft-clear]', bar).addEventListener('click', function () { shapes.forEach(function (s) { layer.removeChild(s.g); }); shapes = []; save(); });
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z') && shapes.length) { e.preventDefault(); undo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var map = { l: 'line', p: 'pencil', c: 'circle', Escape: 'none' };
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (map[k]) setTool(map[k]);
  });
  window.addEventListener('resize', size); window.addEventListener('load', size); size();
})();

// ═════════════════════════════════════════════════════════════
// 9. Buttons: a hidden layer whose thin construction lines run past the
//    edges on hover (style.css), labelled with the button's width in mm.
// ═════════════════════════════════════════════════════════════
(function () {
  if (!document.body.classList.contains('bp')) return;
  var MM = 25.4 / 96;
  var skip = '.draft-tool, .folder, .pv button, .gondola, svg button, [data-no-fx]';
  document.querySelectorAll('.btn, .chip, .bp-btn, .ds-card, button').forEach(function (b) {
    if (b.matches(skip) || b.querySelector('.fx-l')) return;
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
    b.classList.add('fx');
    var l = document.createElement('span'); l.className = 'fx-l'; l.setAttribute('aria-hidden', 'true');
    l.innerHTML = '<i></i><i></i><i></i><i></i>';
    b.appendChild(l);
    function measure() { l.setAttribute('data-w', (b.getBoundingClientRect().width * MM).toFixed(1) + ' mm'); }
    b.addEventListener('mouseenter', measure); b.addEventListener('focus', measure);
  });
})();

// ═════════════════════════════════════════════════════════════
// 10. Photo folders: hover slides the photo out (CSS); click opens the
//     viewer, which grows from the folder. Arrows / ← → step through the
//     folders in the same group; Esc or a click outside closes.
// ═════════════════════════════════════════════════════════════
(function () {
  var folders = Array.prototype.slice.call(document.querySelectorAll('.folder[data-src]'));
  if (!folders.length) return;
  var pv = document.createElement('div');
  pv.className = 'pv'; pv.hidden = true; pv.setAttribute('role', 'dialog'); pv.setAttribute('aria-modal', 'true'); pv.setAttribute('aria-label', 'Photo');
  pv.innerHTML = '<div class="pv-sheet"><button type="button" class="pv-close" aria-label="Close">×</button>' +
    '<button type="button" class="pv-btn pv-prev" aria-label="Previous photo">←</button><img class="pv-img" alt="">' +
    '<button type="button" class="pv-btn pv-next" aria-label="Next photo">→</button>' +
    '<div class="pv-meta"><div><p class="pv-cap"></p><p class="pv-note"></p></div><span class="pv-count"></span></div></div>';
  document.body.appendChild(pv);
  var img = pv.querySelector('.pv-img'), sheet = pv.querySelector('.pv-sheet'), group = [], idx = 0, opener = null;
  function show(i) {
    idx = (i + group.length) % group.length;
    var f = group[idx];
    img.src = f.getAttribute('data-src'); img.alt = f.getAttribute('data-caption');
    pv.querySelector('.pv-cap').textContent = f.getAttribute('data-caption');
    pv.querySelector('.pv-note').textContent = f.getAttribute('data-note') || '';
    pv.querySelector('.pv-count').textContent = 'PHOTO ' + (idx + 1) + ' / ' + group.length;
    var multi = group.length > 1;
    pv.querySelector('.pv-prev').hidden = !multi; pv.querySelector('.pv-next').hidden = !multi;
  }
  function open(f) {
    opener = f;
    group = folders.filter(function (x) { return x.getAttribute('data-folder-group') === f.getAttribute('data-folder-group'); });
    show(group.indexOf(f));
    var r = f.getBoundingClientRect();
    sheet.style.setProperty('--ox', (r.left + r.width / 2) / innerWidth * 100 + '%');
    sheet.style.setProperty('--oy', (r.top + r.height / 2) / innerHeight * 100 + '%');
    pv.hidden = false; requestAnimationFrame(function () { pv.classList.add('open'); });
    pv.querySelector('.pv-close').focus();
  }
  function close() {
    pv.classList.remove('open');
    setTimeout(function () { pv.hidden = true; img.removeAttribute('src'); }, 300);
    if (opener) opener.focus();
  }
  folders.forEach(function (f) { f.addEventListener('click', function () { open(f); }); });
  pv.querySelector('.pv-close').addEventListener('click', close);
  pv.querySelector('.pv-prev').addEventListener('click', function () { show(idx - 1); });
  pv.querySelector('.pv-next').addEventListener('click', function () { show(idx + 1); });
  pv.addEventListener('click', function (e) { if (e.target === pv) close(); });
  document.addEventListener('keydown', function (e) {
    if (pv.hidden) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    else if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key === 'ArrowRight') show(idx + 1);
  }, true);
})();

// ═════════════════════════════════════════════════════════════
// 11. Scroll: each drawing plots itself as its sheet comes in (--d on the
//     svg, --o per line = how far along the plotter has to be before that
//     line starts); --p on the sheet = how far you have read, for the
//     dimension line between the columns; the callout steps through the
//     parts as you read (unless one is hovered or pinned).
// ═════════════════════════════════════════════════════════════
(function () {
  var sheets = Array.prototype.slice.call(document.querySelectorAll('[data-sheet]'));
  if (!sheets.length) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MM = 25.4 / 96, running = false;
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function prepare(svg) {
    var vb = svg.viewBox.baseVal;
    svg.querySelectorAll('line, path, rect, circle, ellipse, polygon, polyline, text').forEach(function (e) {
      if (e.matches('.hit')) return;
      if (e.matches('.ln, .th, .dm, .lead') && e.tagName.toLowerCase() !== 'text') e.setAttribute('pathLength', '1');
      var b = null; try { b = e.getBBox(); } catch (x) {}
      var o = b && vb && vb.width ? ((b.x + b.width / 2 - vb.x) / vb.width) * .55 + ((b.y - vb.y) / vb.height) * .12 : 0;
      e.style.setProperty('--o', Math.max(0, o).toFixed(3));
    });
    svg.style.setProperty('--d', '0');
    svg.setAttribute('data-draw', '');
  }
  var items = sheets.map(function (sh) {
    var svg = sh.querySelector('.bp-svg');
    if (svg && !reduce) prepare(svg);
    var keys = Array.prototype.map.call(sh.querySelectorAll('.bp-part'), function (b) { return b.getAttribute('data-part'); });
    return { sh: sh, svg: svg, shown: reduce ? 1 : 0, keys: keys, last: null, meter: sh.querySelector('[data-meter]'), chair: !!sh.querySelector('#ch-car') };
  });
  // projects sheet: the transfer chair rides the rails as you read, then the seat
  // turns about its post (shown as the side view foreshortening through 180°)
  var chRange = document.getElementById('ch-travel');
  function chairScroll(p) {
    var car = document.getElementById('ch-car'), turn = document.getElementById('ch-turn');
    if (!car) return;
    var t = clamp(p / .75), x = Math.round((-520 + 1040 * (t * t * (3 - 2 * t))) / 10) * 10;
    var a = clamp((p - .55) / .35) * Math.PI, sx = Math.cos(a);
    car.setAttribute('transform', 'translate(' + (x * 0.3).toFixed(1) + ' 0)');
    document.querySelectorAll('.lead[data-follow="car"]').forEach(function (l) { l.setAttribute('x2', (+l.getAttribute('data-ax') + x * 0.3).toFixed(1)); var d = l.nextElementSibling; if (d) d.setAttribute('cx', l.getAttribute('x2')); });
    document.querySelectorAll('#ch-x, [data-ch-x]').forEach(function (e) { e.textContent = x; });
    if (chRange) chRange.value = x;
    if (turn) { var cx = +turn.getAttribute('data-cx'); turn.setAttribute('transform', 'translate(' + cx + ' 0) scale(' + (Math.abs(sx) < .04 ? .04 * (sx < 0 ? -1 : 1) : sx).toFixed(3) + ' 1) translate(' + (-cx) + ' 0)'); }
  }
  // every other drawing moves with the scroll too (p = 0…1 through its sheet)
  function sm(t) { t = clamp(t); return t * t * (3 - 2 * t); }
  var SCENES = {
    top: function () { if (BP.rvSet) BP.rvSet(sm((window.scrollY - 40) / 380)); },
    profile: function (p, it) {
      var a = window.scrollY * .012, sx = Math.cos(a);
      it.sh.querySelectorAll('.br-bl').forEach(function (g, i) {
        var k = Math.cos(a + i * .9);
        g.setAttribute('transform', 'translate(400 0) scale(' + (Math.abs(k) < .05 ? (k < 0 ? -.05 : .05) : k).toFixed(3) + ' 1) translate(-400 0)');
      });
      var m = (window.scrollY * .004) % 1;
      it.sh.querySelectorAll('.br-bub').forEach(function (g, i) {
        var q = (m + i * .5) % 1;
        g.setAttribute('transform', 'translate(0 ' + (-q * 190).toFixed(1) + ')'); g.style.opacity = (q < .15 ? q / .15 : 1 - (q - .15) / .85).toFixed(2);
      });
    },
    research: function (p) { if (BP.gg) BP.gg(Math.min(3, Math.floor(clamp(p / .6) * 4)), p < .72 ? 1100 : 1350, p < .86); },
    experience: function (p) { if (BP.el) BP.el(sm((p - .08) / .45)); },
    projects: function (p) { if (BP.dp) BP.dp(1 + Math.min(27, Math.floor(clamp(p) * 28))); },
    personal: function (p, it) {
      var n = ['E', 'A', 'D', 'G'][Math.min(3, Math.floor(clamp((p - .05) / .8) * 4))];
      if (p > .05 && n !== it.str) { it.str = n; BP.bs && BP.bs(n); }
    }
  };
  function frame() {
    var H = window.innerHeight, busy = false;
    items.forEach(function (it) {
      var r = it.sh.getBoundingClientRect();
      if (it.svg && !reduce) {
        var target = clamp((H - r.top) / (H * .85));
        it.shown += (target - it.shown) * .07;
        if (Math.abs(target - it.shown) < .002) it.shown = target; else busy = true;
        it.svg.style.setProperty('--d', it.shown.toFixed(3));
      }
      var read = Math.max(0, H * .45 - r.top), p = clamp(read / Math.max(1, r.height - H * .3));
      it.sh.style.setProperty('--p', p.toFixed(4));
      if (it.meter) it.meter.textContent = '(' + Math.round(Math.min(read, r.height) * MM) + ') READ';
      if (it.chair) chairScroll(p);
      var sc = SCENES[it.sh.id]; if (sc && window.BP) sc(p, it);
      if (it.keys.length && it.sh.autoShow && p > .02 && p < .999) {
        var k = it.keys[Math.min(it.keys.length - 1, Math.floor(p * it.keys.length))];
        if (k !== it.last) { it.last = k; it.sh.autoShow(k); }
      }
    });
    if (busy) requestAnimationFrame(frame); else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);
  kick();
})();

// ═════════════════════════════════════════════════════════════
// 12. Part pop-outs: a part with `pop:` in _data/sheets.yml gets a box
//     (.bp-pop[data-pop="key also…"], rendered in drawing-set.html) that opens
//     beside whichever of those parts is hovered or tapped in the drawing.
// ═════════════════════════════════════════════════════════════
(function () {
  document.querySelectorAll('.bp-pop[data-pop]').forEach(function (pop) {
    var dwg = pop.closest('.im-dwg'), hide = 0;
    if (!dwg) return;
    var targets = [];
    pop.getAttribute('data-pop').split(/\s+/).forEach(function (k) {
      dwg.querySelectorAll('.bp-svg [data-part="' + k + '"]').forEach(function (t) { targets.push(t); });
    });
    function place(t) {
      var box = dwg.getBoundingClientRect(), r = t.getBoundingClientRect();
      var w = pop.offsetWidth, h = pop.offsetHeight, x = r.right - box.left + 14, y = r.top - box.top + r.height / 2 - h / 2;
      if (x + w > box.width) x = r.left - box.left - w - 14;
      if (x < 0) x = Math.max(0, Math.min(box.width - w, r.left - box.left));
      pop.style.left = x + 'px';
      pop.style.top = Math.max(0, Math.min(y, box.height - h)) + 'px';
    }
    function open(e) { clearTimeout(hide); place(e.currentTarget); pop.classList.add('is-open'); }
    function close() { hide = setTimeout(function () { pop.classList.remove('is-open'); }, 160); }
    targets.forEach(function (t) {
      t.addEventListener('mouseenter', open); t.addEventListener('mouseleave', close); t.addEventListener('click', open);
    });
    pop.addEventListener('mouseenter', function () { clearTimeout(hide); });
    pop.addEventListener('mouseleave', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') pop.classList.remove('is-open'); });
  });
})();
