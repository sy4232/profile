// One wheel gesture or arrow key moves one page. Pages fade in, the top bar follows the page color,
// and the video plays only while its page is on screen (a click pauses it).
(function () {
  var screens = Array.prototype.slice.call(document.querySelectorAll('.screen'));
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav nav a[data-for]'));
  var nav = document.querySelector('.nav');
  var video = document.getElementById('tour');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var paged = function () { return window.matchMedia('(min-width: 901px) and (min-height: 621px)').matches; };
  var userPaused = false;

  function current() {
    var y = window.scrollY + window.innerHeight / 2, i = 0;
    screens.forEach(function (s, k) { if (s.offsetTop <= y) i = k; });
    return i;
  }
  function go(i) {
    i = Math.max(0, Math.min(screens.length - 1, i));
    window.scrollTo({ top: screens[i].offsetTop, behavior: reduce ? 'auto' : 'smooth' });
  }

  var lock = false, quiet = null;
  window.addEventListener('wheel', function (e) {
    if (!paged() || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    e.preventDefault();
    clearTimeout(quiet);
    quiet = setTimeout(function () { lock = false; }, 180);
    if (lock || Math.abs(e.deltaY) < 4) return;
    lock = true;
    go(current() + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });

  window.addEventListener('keydown', function (e) {
    if (!paged()) return;
    var d = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1, Home: -99, End: 99 }[e.key];
    if (!d) return;
    e.preventDefault(); go(current() + d);
  });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var s = en.target;
      if (en.isIntersecting) s.classList.add('in');
      if (en.intersectionRatio > 0.5) {
        nav.classList.toggle('on-dark', s.classList.contains('dark'));
        links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-for') === s.id); });
      }
      if (s.id === 'top' && video) {
        if (en.intersectionRatio > 0.5 && !userPaused) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
        else video.pause();
      }
    });
  }, { threshold: [0, 0.5, 0.9] });
  screens.forEach(function (s) { io.observe(s); });

  // size the video to the space left under the heading on the first page
  function fitVideo() {
    if (!video) return;
    var hero = document.getElementById('top'), cap = video.parentNode.querySelector('figcaption');
    if (!paged()) { video.style.width = ''; return; }
    var pad = parseFloat(getComputedStyle(hero).paddingBottom);
    var top = 0, el = video;  // offsetTop ignores the reveal transform
    while (el && el !== hero) { top += el.offsetTop; el = el.offsetParent; }
    var room = hero.clientHeight - pad - top - cap.offsetHeight - 12;
    var maxW = video.parentNode.clientWidth;
    video.style.width = Math.max(240, Math.min(maxW, room * 16 / 9)) + 'px';
  }
  window.addEventListener('resize', fitVideo);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitVideo);
  fitVideo();

  if (video) {
    video.style.cursor = 'pointer';
    video.title = 'Click to pause or play';
    video.addEventListener('click', function () {
      if (video.paused) { userPaused = false; video.play(); } else { userPaused = true; video.pause(); }
    });
  }
})();
