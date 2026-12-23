// Paintings that draw themselves: the dark ink lines appear first, spreading from one spot,
// then the watercolour washes in behind them. Works on any image with the class "ink".
(function () {
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var INK = [62, 62, 56];
  var MAX_PIXELS = 420000;
  var seedCount = 0;

  function finish(img, canvas) {
    img.classList.add('drawn');
    if (canvas) setTimeout(function () { canvas.remove(); }, 450);
  }

  // Soft blotchy noise, so the edge of the ink and the wash wanders like wet paint.
  function blotches(w, h, cell, seed) {
    var cols = Math.ceil(w / cell) + 2, rows = Math.ceil(h / cell) + 2;
    var grid = new Float32Array(cols * rows);
    for (var i = 0; i < grid.length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      grid[i] = seed / 4294967296;
    }
    return function (x, y) {
      var gx = x / cell, gy = y / cell;
      var x0 = gx | 0, y0 = gy | 0, fx = gx - x0, fy = gy - y0;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      var a = grid[y0 * cols + x0], b = grid[y0 * cols + x0 + 1];
      var c = grid[(y0 + 1) * cols + x0], d = grid[(y0 + 1) * cols + x0 + 1];
      return a + (b - a) * fx + (c - a + (a - b - c + d) * fx) * fy;
    };
  }

  function draw(img) {
    var boxW = img.clientWidth, boxH = img.clientHeight;
    if (!boxW || !boxH || !img.naturalWidth) return finish(img);

    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.round(boxW * ratio), h = Math.round(boxH * ratio);
    var shrink = Math.sqrt(MAX_PIXELS / (w * h));
    if (shrink < 1) { w = Math.round(w * shrink); h = Math.round(h * shrink); }

    var canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    canvas.className = 'ink-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    var look = getComputedStyle(img);
    canvas.style.left = img.offsetLeft + img.clientLeft + 'px';
    canvas.style.top = img.offsetTop + img.clientTop + 'px';
    canvas.style.width = boxW + 'px';
    canvas.style.height = boxH + 'px';
    canvas.style.borderRadius = look.borderRadius;
    canvas.style.boxShadow = look.boxShadow;

    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    var source;
    try {
      // Same crop as object-fit: cover.
      var scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      var dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      source = ctx.getImageData(0, 0, w, h).data;
    } catch (error) {
      return finish(img);
    }
    ctx.clearRect(0, 0, w, h);

    // When each pixel's ink and colour arrive, as 0..255 along the animation.
    var count = w * h;
    var inkAt = new Uint8Array(count), colourAt = new Uint8Array(count), inkStrength = new Uint8Array(count);
    var seed = 9001 + (seedCount++) * 7919;
    var big = blotches(w, h, Math.max(18, w / 9), seed), small = blotches(w, h, Math.max(5, w / 60), seed + 1);
    var ox = w * (0.2 + 0.6 * ((seed % 97) / 97)), oy = h * (0.35 + 0.4 * ((seed % 53) / 53));
    var far = Math.sqrt(Math.max(ox, w - ox) * Math.max(ox, w - ox) + Math.max(oy, h - oy) * Math.max(oy, h - oy));
    for (var y = 0, i = 0; y < h; y++) {
      for (var x = 0; x < w; x++, i++) {
        var p = i * 4;
        var light = (source[p] * 3 + source[p + 1] * 6 + source[p + 2]) / 10;
        var d = Math.sqrt((x - ox) * (x - ox) + (y - oy) * (y - oy)) / far;
        var n = big(x, y) * 0.7 + small(x, y) * 0.3;
        var dark = (170 - light) / 110;
        dark = dark < 0 ? 0 : dark > 1 ? 1 : dark;
        inkStrength[i] = dark * 235;
        inkAt[i] = (0.02 + d * 0.42 + n * 0.14 + (1 - dark) * 0.06) * 255;
        colourAt[i] = (0.26 + d * 0.4 + n * 0.22) * 255;
      }
    }

    img.parentNode.appendChild(canvas);
    var frame = ctx.createImageData(w, h);
    var out = frame.data;
    var length = 2400 + Math.min(1400, boxW * 2);
    var started = performance.now();

    function step(now) {
      var t = Math.min(1, (now - started) / length);
      var at = t * 255 * 1.12;                    // overshoot so the last soft edges finish
      for (var i = 0, p = 0; i < count; i++, p += 4) {
        var a = (at - inkAt[i]) * 14;             // ink comes in over a short, soft edge
        if (a <= 0) { out[p + 3] = 0; continue; }
        if (a > 255) a = 255;
        var c = (at - colourAt[i]) * 7;           // colour blooms more slowly
        c = c < 0 ? 0 : c > 255 ? 255 : c;
        var alpha = a * inkStrength[i] / 255;
        if (c > alpha) alpha = c;
        var k = c / 255, inv = 1 - k;
        out[p] = INK[0] * inv + source[p] * k;
        out[p + 1] = INK[1] * inv + source[p + 1] * k;
        out[p + 2] = INK[2] * inv + source[p + 2] * k;
        out[p + 3] = alpha * source[p + 3] / 255;
      }
      ctx.putImageData(frame, 0, 0);
      if (t < 1) requestAnimationFrame(step); else finish(img, canvas);
    }
    requestAnimationFrame(step);
  }

  function whenLoaded(img, then) {
    if (img.complete && img.naturalWidth) return then();
    img.addEventListener('load', then, { once: true });
    img.addEventListener('error', function () { finish(img); }, { once: true });
  }

  // Call for each painting once it is in the page.
  window.inkDraw = function (img) {
    img.classList.add('ink');
    img.loading = 'eager';
    if (img.parentNode) img.parentNode.classList.add('ink-host');
    if (calm || !('IntersectionObserver' in window) || !window.requestAnimationFrame) return finish(img);
    var seen = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting || document.body.classList.contains('sealed')) return;
      seen.disconnect();
      whenLoaded(img, function () { draw(img); });
    }, { threshold: 0.3 });
    seen.observe(img);
  };
})();
