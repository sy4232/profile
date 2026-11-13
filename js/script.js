// Page turning: one wheel gesture or arrow key slides the next page up over the current one (0.9 s);
// the covered page recedes. The background video's time, variable and scale bar follow video/timeline.json.
(function () {
  var screens = Array.prototype.slice.call(document.querySelectorAll('.screen'));
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav nav a[data-for]'));
  var nav = document.querySelector('.nav');
  var video = document.getElementById('tour');
  var paged = function () { return window.matchMedia('(min-width: 901px) and (min-height: 621px)').matches; };
  var H = function () { return window.innerHeight; };

  // ---- page turning
  var anim = null;
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function current() { return Math.round(window.scrollY / H()); }
  function go(i) {
    i = Math.max(0, Math.min(screens.length - 1, i));
    var from = window.scrollY, to = i * H(), t0 = null, dur = 900;
    if (anim) cancelAnimationFrame(anim);
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      window.scrollTo(0, from + (to - from) * ease(k));
      anim = k < 1 ? requestAnimationFrame(step) : null;
    }
    anim = requestAnimationFrame(step);
  }
  var lock = false, quiet = null;
  window.addEventListener('wheel', function (e) {
    if (!paged() || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    e.preventDefault();
    clearTimeout(quiet);
    quiet = setTimeout(function () { lock = false; }, 200);
    if (lock || anim || Math.abs(e.deltaY) < 4) return;
    lock = true;
    go(current() + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (!paged()) return;
    var d = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1, Home: -99, End: 99 }[e.key];
    if (!d) return;
    e.preventDefault(); if (!anim) go(current() + d);
  });
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var k = screens.findIndex(function (s) { return '#' + s.id === a.getAttribute('href'); });
      if (k < 0 || !paged()) return;
      e.preventDefault(); go(k);
    });
  });
  // a scrollbar drag or a resize ends between pages: settle on the nearest one
  var settle = null;
  window.addEventListener('scroll', function () {
    render();
    if (!paged() || anim) return;
    clearTimeout(settle);
    settle = setTimeout(function () { if (!anim && Math.abs(window.scrollY - current() * H()) > 2) go(current()); }, 160);
  }, { passive: true });

  // the covered page shrinks a little and darkens as the next one slides over it
  function render() {
    var y = window.scrollY, h = H(), on = Math.min(screens.length - 1, Math.round(y / h));
    screens.forEach(function (s, i) {
      if (!paged()) { s.style.transform = ''; s.style.filter = ''; s.style.boxShadow = ''; return; }
      var p = Math.max(0, Math.min(1, (y - i * h) / h));
      s.style.transform = p ? 'scale(' + (1 - 0.06 * p) + ')' : '';
      s.style.filter = p ? 'brightness(' + (1 - 0.45 * p) + ')' : '';
      var q = (y - (i - 1) * h) / h;   // how far this page has slid in
      s.style.boxShadow = i > 0 && q > 0.001 && q < 0.999 ? '0 -24px 60px rgba(0,0,0,0.3)' : '';
    });
    var s = screens[on];
    nav.classList.toggle('on-dark', s.id === 'top' || s.id === 'career');
    links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-for') === s.id); });
    if (video) { if (on === 0) { var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); } else video.pause(); }
  }
  window.addEventListener('resize', render);
  render();

  // ---- time, variable and scale bar for the background video
  var tl = null, last = -1;
  var hudTime = document.getElementById('hudTime'), hudVar = document.getElementById('hudVar');
  var hudBar = document.getElementById('hudBar'), hudTicks = document.getElementById('hudTicks');
  function fmt(v) { return (Math.round(v * 10) / 10).toString().replace('-', '−'); }
  function drawLayer(f) {
    hudVar.textContent = f.name + (f.unit ? ' (' + f.unit + ')' : '');
    hudBar.style.background = 'linear-gradient(90deg,' + f.stops.map(function (s) { return s[1] + ' ' + (s[0] * 100) + '%'; }).join(',') + ')';
    var ticks = [];
    for (var k = 0; k <= 4; k++) ticks.push('<span>' + fmt(f.lo + (f.hi - f.lo) * k / 4) + '</span>');
    hudTicks.innerHTML = ticks.join('');
  }
  function tick() {
    if (tl && video && !video.paused) {
      var i = Math.min(tl.frames.length - 1, Math.floor(video.currentTime * tl.fps));
      if (i !== last) {
        var f = tl.frames[i], p = last >= 0 ? tl.frames[last] : null;   // [clock, layer index]
        hudTime.textContent = f[0];
        if (!p || p[1] !== f[1]) drawLayer(tl.layers[f[1]]);
        last = i;
      }
    }
    requestAnimationFrame(tick);
  }
  // loaded as a script (video/timeline.js), so it also works when the page is opened as a local file
  if (video && window.TOUR_TIMELINE) {
    tl = window.TOUR_TIMELINE; drawLayer(tl.layers[tl.frames[0][1]]); requestAnimationFrame(tick);
  }
})();
