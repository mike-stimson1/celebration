// The envelope, scroll effects, photos and the small clickable extras. The reply form lives in app.js.
(function () {
  var cfg = window.WEDDING || {};
  var $ = function (id) { return document.getElementById(id); };
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Envelope ---------------------------------------------------------
  var cover = $('cover');
  var opened = false;

  function openEnvelope() {
    if (opened) return;
    opened = true;
    cover.classList.add('opening');
    var wait = calm ? 0 : 1900;
    setTimeout(function () {
      cover.classList.add('leaving');
      document.body.classList.remove('sealed');
      var top = $('sprayTop');
      if (top) top.classList.add('drawn');
      setTimeout(function () { cover.hidden = true; }, calm ? 0 : 800);
    }, wait);
  }
  cover.addEventListener('click', openEnvelope);

  // ---- Section numbers, side dots, reveal on scroll --------------------
  var panels = [].slice.call(document.querySelectorAll('.panel')).filter(function (p) { return !p.hidden; });
  var dots = $('dots');

  function numberPanels() {
    panels = [].slice.call(document.querySelectorAll('.panel')).filter(function (p) { return !p.hidden; });
    dots.innerHTML = '';
    panels.forEach(function (panel, index) {
      var old = panel.querySelector('.counter');
      if (old) old.remove();
      var counter = document.createElement('p');
      counter.className = 'counter';
      counter.setAttribute('aria-hidden', 'true');
      counter.textContent = two(index + 1) + ' / ' + two(panels.length);
      panel.insertBefore(counter, panel.firstChild);

      var dot = document.createElement('a');
      dot.href = '#' + panel.id;
      dot.title = panel.getAttribute('data-title');
      dot.setAttribute('aria-label', panel.getAttribute('data-title'));
      dots.appendChild(dot);
    });
  }
  function two(n) { return n < 10 ? '0' + n : String(n); }

  function watchScroll() {
    if (!('IntersectionObserver' in window)) {
      document.documentElement.className = '';
      return;
    }
    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('in'); reveal.unobserve(entry.target); }
      });
    }, { threshold: 0.15 });
    document.querySelectorAll('.reveal').forEach(function (node, index) {
      node.style.transitionDelay = (index % 4) * 90 + 'ms';
      reveal.observe(node);
    });

    var current = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var at = panels.indexOf(entry.target);
        [].forEach.call(dots.children, function (dot, index) { dot.classList.toggle('on', index === at); });
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    panels.forEach(function (panel) { current.observe(panel); });
  }

  // ---- Photos -----------------------------------------------------------
  var photos = (cfg.photos || []).filter(function (p) { return p && p.src; });
  var showing = 0;

  function headline(node, words) {
    // Last word in italics, to match the other headings.
    var parts = String(words || '').trim().split(' ');
    var last = parts.pop();
    node.textContent = parts.join(' ') + (parts.length ? ' ' : '');
    var em = document.createElement('em');
    em.textContent = last;
    node.appendChild(em);
  }

  function buildPhotos() {
    setSide('dayPhoto', cfg.dayArt);
    setSide('therePhoto', cfg.mapArt);
    if (cfg.mapUrl) $('mapArt').href = cfg.mapUrl;
    if (!photos.length) return;
    $('photos').hidden = false;
    headline($('photosTitle'), cfg.photosTitle || 'A few favourites.');
    var tilts = [-3, 2, -1.5, 3, -2.5, 1.5];
    photos.forEach(function (photo, index) {
      var frame = document.createElement('button');
      frame.type = 'button';
      frame.className = 'polaroid reveal';
      frame.style.setProperty('--tilt', tilts[index % tilts.length] + 'deg');
      frame.setAttribute('aria-label', 'Open photo ' + (index + 1));
      var img = document.createElement('img');
      img.src = photo.src;
      img.alt = photo.caption || '';
      var caption = document.createElement('span');
      caption.textContent = photo.caption || '';
      frame.appendChild(img);
      frame.appendChild(caption);
      frame.addEventListener('click', function () { openPhoto(index); });
      $('gallery').appendChild(frame);
      window.inkDraw(img);
    });
  }

  function setSide(id, src) {
    var img = $(id);
    if (!src) { img.parentNode.hidden = true; return; }
    img.src = src;
    window.inkDraw(img);
  }

  // The flower sprays sketch themselves in: stems first, then the blossoms open.
  function drawSprays() {
    var sprays = [].slice.call(document.querySelectorAll('svg.sketch'));
    if (!('IntersectionObserver' in window)) { sprays.forEach(function (s) { s.classList.add('drawn'); }); return; }
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('drawn');
        seen.unobserve(entry.target);
      });
    }, { threshold: 0.2 });
    sprays.forEach(function (spray) {
      if (spray.id === 'sprayTop') return;          // waits for the envelope
      seen.observe(spray);
    });
  }

  function openPhoto(index) {
    showing = (index + photos.length) % photos.length;
    $('lbImage').src = photos[showing].src;
    $('lbImage').alt = photos[showing].caption || '';
    $('lbCaption').textContent = photos[showing].caption || '';
    $('lightbox').hidden = false;
    $('lbClose').focus();
  }
  function closePhoto() { $('lightbox').hidden = true; }

  $('lbClose').addEventListener('click', closePhoto);
  $('lbPrev').addEventListener('click', function (e) { e.stopPropagation(); openPhoto(showing - 1); });
  $('lbNext').addEventListener('click', function (e) { e.stopPropagation(); openPhoto(showing + 1); });
  $('lightbox').addEventListener('click', function (e) { if (e.target === $('lightbox')) closePhoto(); });
  document.addEventListener('keydown', function (e) {
    if ($('lightbox').hidden) return;
    if (e.key === 'Escape') closePhoto();
    if (e.key === 'ArrowLeft') openPhoto(showing - 1);
    if (e.key === 'ArrowRight') openPhoto(showing + 1);
  });

  // ---- Calendar, countdown, Uber ----------------------------------------
  function stamp(iso) { return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''); }

  function calendarFile() {
    var place = [cfg.venue, cfg.address].filter(Boolean).join(', ');
    var title = 'Celebrating ' + (cfg.partnerOne || '') + ' & ' + (cfg.partnerTwo || '');
    var lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//celebration//EN', 'BEGIN:VEVENT',
      'UID:celebration-' + stamp(cfg.startUtc) + '@invitation',
      'DTSTAMP:' + stamp(new Date().toISOString()),
      'DTSTART:' + stamp(cfg.startUtc),
      'DTEND:' + stamp(cfg.endUtc || cfg.startUtc),
      'SUMMARY:' + icsText(title),
      'LOCATION:' + icsText(place),
      'DESCRIPTION:' + icsText([cfg.after, cfg.parking].filter(Boolean).join('. ')),
      'END:VEVENT', 'END:VCALENDAR'
    ];
    return lines.join('\r\n');
  }
  function icsText(value) { return String(value).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n'); }

  var calendarCard = $('calendarCard');
  if (cfg.startUtc) {
    calendarCard.addEventListener('click', function () {
      var link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([calendarFile()], { type: 'text/calendar' }));
      link.download = 'celebration.ics';
      document.body.appendChild(link);
      link.click();
      link.remove();
    });
    var days = Math.ceil((new Date(cfg.startUtc) - new Date()) / 86400000);
    $('countdown').textContent = days > 1 ? days + ' days to go' : days === 1 ? 'Tomorrow' : days === 0 ? 'Today' : '';
  } else {
    calendarCard.disabled = true;
    calendarCard.querySelector('.card-action').hidden = true;
  }

  var place = [cfg.venue, cfg.address].filter(Boolean).join(', ');
  if (place) {
    $('uberButton').href = 'https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[formatted_address]=' + encodeURIComponent(place);
  } else {
    $('uberButton').hidden = true;
  }
  if (!cfg.mapUrl) { $('mapButton').hidden = true; $('map').querySelector('.card-action').hidden = true; }

  // ---- Petals when someone says yes ----------------------------------------
  window.petalBurst = function () {
    if (calm) return;
    var layer = document.createElement('div');
    layer.className = 'petals';
    for (var i = 0; i < 36; i++) {
      var petal = document.createElement('i');
      petal.style.left = Math.random() * 100 + '%';
      petal.style.setProperty('--drift', (Math.random() * 160 - 80) + 'px');
      petal.style.setProperty('--size', (7 + Math.random() * 9) + 'px');
      petal.style.animationDelay = Math.random() * 0.9 + 's';
      petal.style.animationDuration = 2.6 + Math.random() * 1.8 + 's';
      layer.appendChild(petal);
    }
    document.body.appendChild(layer);
    setTimeout(function () { layer.remove(); }, 5600);
  };

  buildPhotos();
  drawSprays();
  numberPanels();
  watchScroll();
})();
