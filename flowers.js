// Draws baby's breath sprays into SVG elements. Seeded, so every visit looks the same.
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var STEM = '#9bab8f';
  var BUD = '#b9c7a8';
  var PETAL = '#ffffff';
  var PETAL_EDGE = '#b4c1a7';
  var HEART = '#e6e2b4';

  function seeded(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function el(name, attrs) {
    var node = document.createElementNS(NS, name);
    for (var key in attrs) node.setAttribute(key, attrs[key]);
    return node;
  }

  function fix(n) { return Math.round(n * 10) / 10; }

  // options: seed, stems: [{x, y, angle (degrees, 0 = right, -90 = up), length}], depth, scale
  function drawSpray(svg, options) {
    if (!svg) return;
    var rand = seeded(options.seed || 1);
    var scale = options.scale || 1;
    var stemLayer = el('g', { fill: 'none', stroke: STEM, 'stroke-linecap': 'round' });
    var bloomLayer = el('g', {});

    function bloom(x, y) {
      var roll = rand();
      if (roll < 0.14) {
        bloomLayer.appendChild(el('circle', { cx: fix(x), cy: fix(y), r: fix((1.2 + rand() * 0.8) * scale), fill: BUD, 'class': 'bloom' }));
        return;
      }
      var size = (3.1 + rand() * 2.9) * scale;
      var petals = 5;
      var turn = rand() * Math.PI;
      var flower = el('g', { fill: PETAL, stroke: PETAL_EDGE, 'stroke-width': 0.5, 'class': 'bloom' });
      for (var i = 0; i < petals; i++) {
        var a = turn + i * (Math.PI * 2 / petals);
        flower.appendChild(el('circle', {
          cx: fix(x + Math.cos(a) * size * 0.55),
          cy: fix(y + Math.sin(a) * size * 0.55),
          r: fix(size * 0.58)
        }));
      }
      flower.appendChild(el('circle', { cx: fix(x), cy: fix(y), r: fix(size * 0.5), stroke: 'none' }));
      flower.appendChild(el('circle', { cx: fix(x), cy: fix(y), r: fix(size * 0.24), fill: HEART, stroke: 'none' }));
      bloomLayer.appendChild(flower);
    }

    function branch(x, y, angle, length, depth, width) {
      var bend = (rand() - 0.5) * 0.9;
      var ex = x + Math.cos(angle) * length;
      var ey = y + Math.sin(angle) * length;
      var mx = (x + ex) / 2 + Math.cos(angle + Math.PI / 2) * bend * length * 0.35;
      var my = (y + ey) / 2 + Math.sin(angle + Math.PI / 2) * bend * length * 0.35;
      stemLayer.appendChild(el('path', {
        d: 'M' + fix(x) + ' ' + fix(y) + 'Q' + fix(mx) + ' ' + fix(my) + ' ' + fix(ex) + ' ' + fix(ey),
        'stroke-width': fix(width)
      }));
      if (depth <= 0 || length < 9 * scale) {
        bloom(ex, ey);
        var extra = rand() < 0.75 ? (rand() < 0.4 ? 2 : 1) : 0;
        for (var k = 0; k < extra; k++) {
          var ta = angle + (rand() - 0.5) * 2.4;
          var tl = (7 + rand() * 9) * scale;
          var tx = ex + Math.cos(ta) * tl, ty = ey + Math.sin(ta) * tl;
          stemLayer.appendChild(el('path', { d: 'M' + fix(ex) + ' ' + fix(ey) + 'L' + fix(tx) + ' ' + fix(ty), 'stroke-width': 0.5 }));
          bloom(tx, ty);
        }
        return;
      }
      var count = 2 + (rand() < 0.5 ? 1 : 0);
      var fan = 0.34 + rand() * 0.22;
      for (var i = 0; i < count; i++) {
        var childAngle = angle + (i - (count - 1) / 2) * fan + (rand() - 0.5) * 0.25;
        branch(ex, ey, childAngle, length * (0.5 + rand() * 0.26), depth - 1, Math.max(0.5, width * 0.72));
      }
      if (rand() < 0.5) {
        var side = rand() < 0.5 ? -1 : 1;
        branch(mx, my, angle + side * (0.5 + rand() * 0.4), length * 0.42, Math.max(0, depth - 2), Math.max(0.5, width * 0.6));
      }
    }

    options.stems.forEach(function (stem) {
      branch(stem.x, stem.y, stem.angle * Math.PI / 180, stem.length, options.depth || 3, 1.1 * scale);
    });
    // Timings for the sketch-in: stems run outward from the base, then blossoms open the same way.
    var stems = stemLayer.childNodes, blooms = bloomLayer.childNodes, i;
    for (i = 0; i < stems.length; i++) {
      stems[i].setAttribute('pathLength', '1');
      stems[i].style.setProperty('--d', fix(i / stems.length * 1300) + 'ms');
    }
    for (i = 0; i < blooms.length; i++) {
      blooms[i].style.setProperty('--d', fix(700 + i / blooms.length * 1500) + 'ms');
    }
    svg.classList.add('sketch');
    svg.appendChild(stemLayer);
    svg.appendChild(bloomLayer);
  }

  function fanStems(cx, cy, fromDeg, toDeg, count, length, rand) {
    var stems = [];
    for (var i = 0; i < count; i++) {
      var t = count === 1 ? 0.5 : i / (count - 1);
      var edge = Math.abs(t - 0.5) * 2;                    // 0 in the middle, 1 at the sides
      stems.push({
        x: cx + (t - 0.5) * 26,
        y: cy,
        angle: fromDeg + (toDeg - fromDeg) * t + (rand() - 0.5) * 8,
        length: length * (0.78 + (1 - edge) * 0.1 + rand() * 0.22)
      });
    }
    return stems;
  }

  var pick = seeded(7);
  drawSpray(document.getElementById('sprayTop'), {
    seed: 41, depth: 3,
    stems: fanStems(320, 298, -152, -28, 8, 120, pick)
  });
  drawSpray(document.getElementById('sprigMid'), {
    seed: 12, depth: 2, scale: 0.8,
    stems: [
      { x: 160, y: 40, angle: -168, length: 58 }, { x: 160, y: 40, angle: -12, length: 58 },
      { x: 160, y: 40, angle: 172, length: 34 }, { x: 160, y: 40, angle: 8, length: 34 },
      { x: 160, y: 40, angle: -90, length: 12 }
    ]
  });
  drawSpray(document.getElementById('coverSpray'), {
    seed: 77, depth: 3,
    stems: fanStems(320, 298, -158, -22, 9, 118, pick)
  });
  drawSpray(document.getElementById('sprayFoot'), {
    seed: 23, depth: 3, scale: 0.9,
    stems: fanStems(320, 216, -150, -30, 6, 84, pick)
  });
})();
