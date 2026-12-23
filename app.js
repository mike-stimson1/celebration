(function () {
  var cfg = window.WEDDING || {};
  var $ = function (id) { return document.getElementById(id); };
  var token = new URLSearchParams(location.search).get('i') || '';
  var preview = !cfg.apiUrl || new URLSearchParams(location.search).has('preview');
  var guest = null;

  // ---- Fixed wording -------------------------------------------------
  function text(id, value) { var node = $(id); if (node) node.textContent = value || ''; }
  text('intro', cfg.intro);
  text('p1', cfg.partnerOne);
  text('p2', cfg.partnerTwo);
  text('request', cfg.request);
  text('date', cfg.date);
  text('time', cfg.time);
  text('venue', cfg.venue);
  text('address', cfg.address);
  text('after', cfg.after);
  text('afterNote', cfg.afterNote);
  text('parking', cfg.parking);
    text('rsvpBy', cfg.rsvpBy ? 'By ' + cfg.rsvpBy : '');
  text('footer', cfg.footer);
  text('monogram', initial(cfg.partnerOne) + ' \u00B7 ' + initial(cfg.partnerTwo));
  document.title = (cfg.partnerOne || '') + ' & ' + (cfg.partnerTwo || '') + ' \u2014 You\u2019re invited';
  if (cfg.mapUrl) { $('map').href = cfg.mapUrl; $('mapButton').href = cfg.mapUrl; }
  text('heroDate', [cfg.date, String(cfg.time || '').replace(/ /g, '\u00A0')].filter(Boolean).join('  \u00B7  '));
  text('coverNames', (cfg.partnerOne || '') + ' & ' + (cfg.partnerTwo || ''));
  text('coverDate', cfg.date);
  text('seal', initial(cfg.partnerOne) + '&' + initial(cfg.partnerTwo));
  text('barMark', initial(cfg.partnerOne) + ' & ' + initial(cfg.partnerTwo));

  function initial(name) { return (name || '').trim().charAt(0); }

  // ---- Talking to the sheet -------------------------------------------
  // A guest is one invitation: { name, people: [{ name, rsvp }], kidsMax, kids, notes }.
  function loadGuest() {
    if (preview) {
      var solo = new URLSearchParams(location.search).get('solo');
      return Promise.resolve({ ok: true, guest: solo
        ? { name: 'Alex Taylor', people: [{ name: 'Alex Taylor', rsvp: '' }], kidsMax: 0, kids: 0, notes: '' }
        : { name: 'Alex & Sam', people: [{ name: 'Alex Taylor', rsvp: '' }, { name: 'Sam Taylor', rsvp: '' }], kidsMax: 2, kids: 0, notes: '' } });
    }
    return fetch(cfg.apiUrl + '?token=' + encodeURIComponent(token)).then(asJson);
  }

  function saveReply(reply) {
    if (preview) {
      return new Promise(function (done) { setTimeout(function () { done({ ok: true }); }, 500); });
    }
    // text/plain keeps the browser from sending a preflight, which Apps Script cannot answer.
    return fetch(cfg.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(reply)
    }).then(asJson);
  }

  function asJson(response) {
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.json();
  }

  // ---- Screen states --------------------------------------------------
  function show(id) {
    ['stateLoading', 'stateNoLink', 'stateError', 'form', 'thanks'].forEach(function (other) {
      $(other).hidden = other !== id;
    });
  }

  function fail(message) {
    text('stateError', message);
    show('stateError');
  }

  function firstName(name) { return String(name).trim().split(/\s+/)[0]; }

  function list(names) {
    return names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  }

  function pill(group, value, label, checked) {
    var wrap = document.createElement('label');
    wrap.className = 'pill';
    var input = document.createElement('input');
    input.type = 'radio';
    input.name = group;
    input.value = value;
    input.checked = checked;
    input.addEventListener('change', answerChanged);
    var face = document.createElement('span');
    face.textContent = label;
    wrap.appendChild(input);
    wrap.appendChild(face);
    return wrap;
  }

  function fillForm() {
    $('guestLine').textContent = 'Dear ' + guest.name + ',';
    $('guestLine').hidden = false;
    text('coverTo', 'For ' + guest.name);

    var household = guest.people.length > 1;
    $('choices').hidden = household;
    $('people').hidden = !household;
    $('people').innerHTML = '';
    if (household) {
      guest.people.forEach(function (person, index) {
        var row = document.createElement('fieldset');
        row.className = 'person';
        var legend = document.createElement('legend');
        legend.textContent = person.name;
        var pair = document.createElement('div');
        pair.className = 'pair';
        pair.appendChild(pill('person' + index, 'yes', 'Coming', person.rsvp === 'yes'));
        pair.appendChild(pill('person' + index, 'no', 'Can\u2019t come', person.rsvp === 'no'));
        row.appendChild(legend);
        row.appendChild(pair);
        $('people').appendChild(row);
      });
    } else {
      document.querySelectorAll('input[name=attending]').forEach(function (radio) {
        radio.checked = radio.value === guest.people[0].rsvp;
      });
    }

    var select = $('kids');
    select.innerHTML = '';
    for (var n = 0; n <= guest.kidsMax; n++) {
      var option = document.createElement('option');
      option.value = n;
      option.textContent = n === 0 ? 'None' : String(n);
      select.appendChild(option);
    }
    select.value = guest.kids;
    $('notes').value = guest.notes || '';
    answerChanged();
  }

  // One 'yes' / 'no' / '' per person, in the order the sheet lists them.
  function answers() {
    return guest.people.map(function (person, index) {
      var name = guest.people.length > 1 ? 'person' + index : 'attending';
      var radio = document.querySelector('input[name=' + name + ']:checked');
      return radio ? radio.value : '';
    });
  }

  function answerChanged() {
    $('formError').hidden = true;
    $('kidsField').hidden = !(guest.kidsMax > 0 && answers().indexOf('yes') >= 0);
  }

  function showThanks() {
    var coming = guest.people.filter(function (p) { return p.rsvp === 'yes'; }).map(function (p) { return firstName(p.name); });
    var away = guest.people.filter(function (p) { return p.rsvp === 'no'; }).map(function (p) { return firstName(p.name); });
    text('thanksTitle', coming.length ? 'Wonderful \u2014 see you there' : 'You will be missed');
    var body;
    if (guest.people.length === 1) {
      body = coming.length ? 'Your reply is saved. Thank you, ' + coming[0] + '.' : 'Thank you for letting us know, ' + away[0] + '. Your reply is saved.';
    } else {
      body = 'Your reply is saved.' +
        (coming.length ? ' Coming: ' + list(coming) + '.' : '') +
        (away.length ? ' Can\u2019t make it: ' + list(away) + '.' : '');
    }
    if (coming.length && guest.kids > 0) body += ' Plus ' + guest.kids + (guest.kids === 1 ? ' child.' : ' children.');
    text('thanksBody', body);
    show('thanks');
  }

  // ---- Events ---------------------------------------------------------
  document.querySelectorAll('input[name=attending]').forEach(function (radio) {
    radio.addEventListener('change', answerChanged);
  });

  $('change').addEventListener('click', function () { fillForm(); show('form'); });

  $('form').addEventListener('submit', function (event) {
    event.preventDefault();
    var given = answers();
    if (given.indexOf('') >= 0) {
      text('formError', guest.people.length > 1 ? 'Please choose an answer for each person.' : 'Please choose whether you can come.');
      $('formError').hidden = false;
      return;
    }
    var anyone = given.indexOf('yes') >= 0;
    var reply = {
      token: token,
      answers: given,
      kids: anyone ? Number($('kids').value) || 0 : 0,
      notes: $('notes').value.trim()
    };
    var button = $('send');
    button.disabled = true;
    button.textContent = 'Sending\u2026';
    $('formError').hidden = true;

    saveReply(reply).then(function (result) {
      if (!result.ok) throw new Error(result.error || 'not saved');
      guest.people.forEach(function (person, index) { person.rsvp = given[index]; });
      guest.kids = reply.kids;
      guest.notes = reply.notes;
      showThanks();
      if (given.indexOf('yes') >= 0 && window.petalBurst) window.petalBurst();
    }).catch(function () {
      text('formError', 'Sorry, your reply could not be saved. Please try again in a moment.');
      $('formError').hidden = false;
    }).then(function () {
      button.disabled = false;
      button.textContent = 'Send reply';
    });
  });

  // ---- Start ----------------------------------------------------------
  if (preview) $('previewNote').hidden = false;

  if (!preview && !token) {
    show('stateNoLink');
  } else {
    loadGuest().then(function (result) {
      if (!result.ok || !result.guest || !result.guest.people || !result.guest.people.length) {
        fail('We could not find this invitation. Please use the link from your email, or get in touch with us.');
        return;
      }
      guest = result.guest;
      guest.kidsMax = Math.max(0, Number(guest.kidsMax) || 0);
      guest.kids = Math.min(guest.kidsMax, Math.max(0, Number(guest.kids) || 0));
      fillForm();
      var replied = guest.people.every(function (p) { return p.rsvp === 'yes' || p.rsvp === 'no'; });
      if (replied) showThanks(); else show('form');
    }).catch(function () {
      fail('We could not load your invitation just now. Please try again in a moment.');
    });
  }
})();
