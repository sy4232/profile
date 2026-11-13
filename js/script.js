// One wheel gesture or arrow key moves exactly one screen; sections fade in; the video plays only while visible.
(function () {
  var screens = Array.prototype.slice.call(document.querySelectorAll('.screen'));
  var dots = Array.prototype.slice.call(document.querySelectorAll('.dots a'));
  var video = document.getElementById('tour');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var paged = function () { return window.matchMedia('(min-width: 901px) and (min-height: 601px)').matches; };

  function current() {
    var y = window.scrollY + window.innerHeight / 2, i = 0;
    screens.forEach(function (s, k) { if (s.offsetTop <= y) i = k; });
    return i;
  }
  function go(i) {
    i = Math.max(0, Math.min(screens.length - 1, i));
    window.scrollTo({ top: screens[i].offsetTop, behavior: reduce ? 'auto' : 'smooth' });
  }

  // wheel: one gesture = one screen (ignore the tail of a trackpad swipe)
  var lock = false, quietTimer = null;
  window.addEventListener('wheel', function (e) {
    if (!paged() || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    e.preventDefault();
    clearTimeout(quietTimer);
    quietTimer = setTimeout(function () { lock = false; }, 180);
    if (lock || Math.abs(e.deltaY) < 4) return;
    lock = true;
    go(current() + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });

  window.addEventListener('keydown', function (e) {
    if (!paged() || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    var d = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (e.key === 'Home') d = -99; if (e.key === 'End') d = 99;
    if (!d) return;
    e.preventDefault(); go(current() + d);
  });

  // fade-in, active dot, and video play/pause
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) en.target.classList.add('in');
      if (en.target.id === 'top' && video) {
        if (en.intersectionRatio > 0.5 && !userPaused) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
        else video.pause();
      }
      if (en.intersectionRatio > 0.5) dots.forEach(function (d) { d.classList.toggle('on', d.getAttribute('data-for') === en.target.id); });
    });
  }, { threshold: [0, 0.5, 0.9] });
  screens.forEach(function (s) { io.observe(s); });

  // a click on the video pauses or resumes it
  var userPaused = false;
  if (video) {
    video.style.cursor = 'pointer';
    video.title = 'Click to pause or play';
    video.addEventListener('click', function () {
      if (video.paused) { userPaused = false; video.play(); } else { userPaused = true; video.pause(); }
    });
  }
})();
