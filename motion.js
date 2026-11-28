/* 하위 페이지 키네틱 타이포 — 메인과 같은 방식: 제목은 글자 단위로 솟아오르고 본문·카드는 차례로 떠오름 */
(function () {
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.ticker.lagSmoothing(0);
  document.documentElement.classList.add('gs');
  var ease = 'expo.out';

  function parseStops(bg) {
    var m = bg.match(/rgba?\([^)]*\)/g) || [];
    return m.map(function (c) { return c.match(/[\d.]+/g).slice(0, 3).map(Number); });
  }
  function colorAt(stops, t) {
    if (stops.length < 2) return stops[0] ? 'rgb(' + stops[0].join(',') + ')' : null;
    var seg = (stops.length - 1) * t, i = Math.min(Math.floor(seg), stops.length - 2), k = seg - i;
    var a = stops[i], b = stops[i + 1];
    return 'rgb(' + a.map(function (v, j) { return Math.round(v + (b[j] - v) * k); }).join(',') + ')';
  }
  /* 그라데이션 글씨(span·em)는 쪼개면 background-clip이 깨지므로 글자마다 색을 나눠 칠함 */
  function paint(el) {
    el.querySelectorAll('span:not(.w):not(.ch), em').forEach(function (g) {
      var cs = getComputedStyle(g);
      if (!/gradient/.test(cs.backgroundImage)) return;
      var stops = parseStops(cs.backgroundImage);
      var u = g.querySelectorAll('.ch'); if (!u.length || !stops.length) return;
      g.style.background = 'none';
      g.style.webkitTextFillColor = 'currentColor';
      u.forEach(function (x, i) {
        var c = colorAt(stops, u.length === 1 ? 0 : i / (u.length - 1));
        x.style.setProperty('color', c, 'important'); x.style.setProperty('-webkit-text-fill-color', c, 'important');
      });
    });
  }
  /* 띄어쓰기 없이 붙은 덩어리(예: 그라데이션 '수치' + '로')는 줄이 갈라지지 않게 묶음 */
  function glue(node) {
    var kids = Array.prototype.slice.call(node.childNodes), i = 0;
    while (i < kids.length) {
      var run = [kids[i]];
      while (i + run.length < kids.length) {
        var a = run[run.length - 1], b = kids[i + run.length];
        if (a.nodeType === 1 && b.nodeType === 1 && a.tagName !== 'BR' && b.tagName !== 'BR') run.push(b); else break;
      }
      if (run.length > 1) {
        var g = document.createElement('span'); g.className = 'wg';
        node.insertBefore(g, run[0]);
        run.forEach(function (n) { g.appendChild(n); });
      }
      i += run.length;
    }
  }
  function split(el) {
    var stopsCache = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w';
            Array.from(part).forEach(function (c) { var s = document.createElement('span'); s.className = 'ch'; s.textContent = c; w.appendChild(s); });
            frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    })(el);
    paint(el);
    glue(el);
    return el.querySelectorAll('.ch');
  }

  /* 첫 화면 큰 제목 */
  var h1 = document.querySelector('.hero h1');
  if (h1) {
    var hc = split(h1);
    gsap.fromTo(hc, { yPercent: 110, rotate: 6, filter: 'blur(8px)', autoAlpha: 0 },
      { yPercent: 0, rotate: 0, filter: 'blur(0px)', autoAlpha: 1, duration: 1.2, ease: ease, stagger: .03, delay: .15 });
  }

  /* 섹션 제목 — 스크롤하면 글자가 하나씩 솟아오름 */
  document.querySelectorAll('section:not(.hero) h2').forEach(function (h) {
    var cs = split(h);
    gsap.from(cs, { yPercent: 100, autoAlpha: 0, rotateX: -70, transformOrigin: '50% 100%', duration: 1, ease: ease, stagger: .022,
      scrollTrigger: { trigger: h, start: 'top 88%' } });
  });

  /* 소제목·본문·카드 — 제목 뒤를 따라 차례로 떠오름 */
  var items = 'section:not(.hero) :is(.eyebrow,.mg-k,.lead,.mg-in p,.mg-fig,.card,.combo,.grade,.model,.tbl-wrap,.pkg .box,details,.way,.stats,.embed,.ctas)';
  var seen = [];
  document.querySelectorAll(items).forEach(function (el) {
    if (seen.some(function (p) { return p.contains(el); })) return;
    seen.push(el);
  });
  gsap.set(seen, { autoAlpha: 0 });
  ScrollTrigger.batch(seen, {
    start: 'top 90%',
    onEnter: function (b) { gsap.fromTo(b, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: ease, stagger: .09, overwrite: true }); }
  });
  ScrollTrigger.refresh();
  addEventListener('load', function () { ScrollTrigger.refresh(); });
  /* 렌더 루프가 멈춘 환경에서도 내용이 숨지 않게 */
  setTimeout(function () { seen.forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight && getComputedStyle(el).opacity === '0') gsap.set(el, { autoAlpha: 1, y: 0 }); }); }, 4000);
})();
