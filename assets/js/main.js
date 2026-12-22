/* AlienLab homepage: small vanilla scripts, no dependencies. */
(function () {
  'use strict';

  var motion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: true };
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- mobile menu ---------- */
  var menuBtn = $('.menu-btn');
  var nav = $('#topnav');
  if (menuBtn && nav) {
    var closeMenu = function () {
      nav.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    };
    menuBtn.addEventListener('click', function () {
      var open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      if (open) { var first = $('a', nav); if (first) first.focus(); }
    });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', closeMenu); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); menuBtn.focus(); }
    });
    function closeOutside(e) {
      if (!nav.contains(e.target) && !menuBtn.contains(e.target)) closeMenu();
    }
    document.addEventListener('click', closeOutside);
    document.addEventListener('focusin', closeOutside);
    if (motion.addEventListener) window.matchMedia('(max-width: 1080px)').addEventListener('change', closeMenu);
  }

  /* ---------- current section in the top bar ---------- */
  if (nav) {
    var links = $$('a', nav);
    var sections = links.map(function (link) { return $(link.hash); });
    var activeLink;
    function updateSection() {
      var current = -1;
      sections.forEach(function (section, i) {
        if (section.getBoundingClientRect().top <= window.innerHeight * 0.4) current = i;
      });
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) current = links.length - 1;
      if (current === activeLink) return;
      activeLink = current;
      links.forEach(function (link, i) {
        if (i === current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    window.addEventListener('scroll', updateSection, { passive: true });
    window.addEventListener('resize', updateSection);
    updateSection();
  }

  /* ---------- tabs with arrow-key navigation ---------- */
  function initTabs(list, onSelect) {
    var tabs = $$('[role="tab"]', list);
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panelId = t.getAttribute('aria-controls');
        var panel = panelId && document.getElementById(panelId);
        if (panel && !onSelect) panel.hidden = !on;
      });
      if (focus) tab.focus();
      if (onSelect) onSelect(tab);
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
  }
  $$('.subject-tabs').forEach(function (list) { initTabs(list); });

  /* ---------- hero specimen rotation ---------- */
  var spec = $('[data-specimen]');
  if (spec) {
    var items = $$('.specimen-item', spec);
    var dotsBox = $('.specimen-dots', spec);
    var idxLabel = $('[data-specimen-index]', spec);
    var pauseBtn = $('.specimen-pause', spec);
    var cur = 0, timer = null, userPaused = motion.matches;
    var dots = items.map(function (item, i) {
      var b = document.createElement('button');
      b.type = 'button';
      var lab = $('.specimen-lab', item);
      b.setAttribute('aria-label', 'Show ' + (lab ? lab.textContent : 'laboratory ' + (i + 1)));
      b.addEventListener('click', function () { pause(true); show(i); });
      dotsBox.appendChild(b);
      return b;
    });
    function show(i) {
      cur = (i + items.length) % items.length;
      items.forEach(function (it, j) {
        it.classList.toggle('is-active', j === cur);
        it.setAttribute('aria-hidden', String(j !== cur));
        var img = $('img', it);
        if (j === cur && img && img.loading === 'lazy') img.loading = 'eager';
      });
      dots.forEach(function (d, j) { if (j === cur) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      if (idxLabel) idxLabel.textContent = String(cur + 1).padStart(2, '0');
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function restart() {
      stop();
      if (!userPaused && !document.hidden) timer = setInterval(function () { show(cur + 1); }, 6000);
    }
    function pause(paused) {
      userPaused = paused;
      pauseBtn.classList.toggle('is-paused', paused);
      pauseBtn.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
      $('.specimen-stage', spec).setAttribute('aria-live', paused ? 'polite' : 'off');
      restart();
    }
    pauseBtn.addEventListener('click', function () { pause(!userPaused); });
    spec.addEventListener('mouseenter', stop);
    spec.addEventListener('mouseleave', restart);
    spec.addEventListener('focusin', function (e) {
      if (e.target.matches(':focus-visible') && !spec.contains(e.relatedTarget)) pause(true);
    });
    if (motion.addEventListener) motion.addEventListener('change', function () { if (motion.matches) pause(true); });
    document.addEventListener('visibilitychange', restart);
    show(0);
    pause(userPaused);
  }

  /* ---------- before/after sliders ---------- */
  $$('[data-compare]').forEach(function (box) {
    var range = $('.compare-range', box);
    var alienLabel = $('.tag-alien', box);
    var realLabel = $('.tag-factual', box);
    function update() {
      var v = Number(range.value);
      box.style.setProperty('--pos', v + '%');
      range.setAttribute('aria-valuetext', v + '% alien lab, ' + (100 - v) + '% real world');
      alienLabel.hidden = v < 40;
      realLabel.hidden = v > 60;
    }
    range.addEventListener('input', update);
    update();
  });

  /* ---------- step 2: scroll-linked progress through the notebook ---------- */
  var nb = $('[data-notebook]');
  if (nb) {
    var nbRows = $$('.nb-row', nb);
    var nbMain = $('.nb-main', nb);
    var nbRound = $('[data-nb-round]', nb);
    var nbTitle = $('[data-nb-title]', nb);
    var nbFill = $('[data-nb-fill]', nb);
    var nbMarks = $$('.nb-ruler i', nb);
    var nbTicking = false, lastRound;
    var nbUpdate = function () {
      nbTicking = false;
      var line = window.innerHeight * 0.45;
      var r = nbMain.getBoundingClientRect();
      if (r.top > window.innerHeight && lastRound === 1) return;
      if (r.bottom < 0 && lastRound === 27) return;
      var p = Math.max(0, Math.min(1, (line - r.top) / Math.max(1, r.height)));

      var active = 0;
      nbRows.forEach(function (row, i) { if (row.getBoundingClientRect().top < line) active = i; });
      if (!motion.matches) nbMain.style.setProperty('--p', p.toFixed(4));
      var round = Number(nbRows[active].dataset.round);
      if (round === lastRound) return;
      lastRound = round;
      nbRows.forEach(function (row, i) {
        row.classList.toggle('is-active', i === active);
        row.classList.toggle('is-past', i < active);
      });
      var row = nbRows[active];
      nbRound.textContent = String(round);
      nbTitle.textContent = row.getAttribute('data-title');
      nbFill.style.setProperty('--fill', ((round - 1) / 26 * 100) + '%');
      nbMarks.forEach(function (m, i) {
        m.classList.toggle('is-active', i === active);
        m.classList.toggle('is-past', i < active);
      });
    };
    var nbRequest = function () { if (!nbTicking) { nbTicking = true; requestAnimationFrame(nbUpdate); } };
    window.addEventListener('scroll', nbRequest, { passive: true });
    window.addEventListener('resize', nbRequest);
    nbUpdate();
  }

  /* ---------- step 3: held-out chart (u/u0 against u0, as in Figure 1c) ---------- */
  var hc = $('[data-heldout-chart]');
  if (hc) drawHeldout(hc, $('.hc-controls', hc.parentNode));

  function drawHeldout(box, controls) {
    var NS = 'http://www.w3.org/2000/svg';
    // the agent's ten launches compared with momentum conservation in round 16: (u0 in m/s, u/u0)
    var launches = [[0.953, 0.801], [0.143, 0.794], [0.786, 0.799], [0.173, 0.793], [0.632, 0.799],
                    [0.500, 0.798], [0.429, 0.801], [0.520, 0.801], [0.833, 0.799], [0.250, 0.801]];
    var BENCH = [0.143, 0.953];     // u0 over the bench range of m and v
    var TEST = 1.046;               // held-out condition m = 0.215 kg, v = 1.24 m/s
    var X = [0.1, 1.15], Y = [0.7, 1.1];
    // Adjacent points overlap on small screens. Buttons reach every value.
    var points = launches.map(function (d) {
      return { x: d[0], y: d[1], kind: 'launch',
        detail: 'u₀ = ' + d[0].toFixed(3) + ' m/s · u / u₀ = ' + d[1].toFixed(3) };
    }).sort(function (a, b) { return a.x - b.x; });
    points.push({ x: TEST, y: 0.8, kind: 'alien', detail: '0.84 m/s · passes (±0.0055 m/s)' },
                { x: TEST, y: 1, kind: 'real', detail: '1.05 m/s · fails' });
    var lastW = 0, current = launches.length;
    var output = $('output', controls);
    function select(i) {
      current = (i + points.length) % points.length;
      var pt = points[current];
      var title = pt.kind === 'launch' ? 'By speed · ' + (current + 1) + ' of ' + launches.length + ' launches'
        : pt.kind === 'alien' ? 'Hypothesis' : 'Real-world law';
      output.innerHTML = '<b>' + title + '</b><br>' + pt.detail;
      $$('.pt', box).forEach(function (g, j) { g.classList.toggle('is-on', j === current); });
    }
    $$('button', controls).forEach(function (btn, i) {
      btn.addEventListener('click', function () { select(current + (i ? 1 : -1)); });
    });
    controls.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') select(current + 1);
      else if (e.key === 'ArrowLeft') select(current - 1);
      else if (e.key === 'Home') select(0);
      else if (e.key === 'End') select(points.length - 1);
      else return;
      e.preventDefault();
    });

    function el(name, attrs, parent, text) {
      var e = document.createElementNS(NS, name);
      Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
      if (text != null) e.textContent = text;
      if (parent) parent.appendChild(e);
      return e;
    }

    function render() {
      var W = Math.round(box.clientWidth);
      if (!W || W === lastW) return;
      lastW = W;
      var narrow = W < 520;
      var H = narrow ? 300 : 340;
      var m = { l: narrow ? 44 : 52, r: narrow ? 64 : 118, t: 28, b: 44 };
      var pw = W - m.l - m.r, ph = H - m.t - m.b;
      var sx = function (v) { return m.l + (v - X[0]) / (X[1] - X[0]) * pw; };
      var sy = function (v) { return m.t + (Y[1] - v) / (Y[1] - Y[0]) * ph; };

      box.innerHTML = '';
      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, 'aria-hidden': 'true' }, box);

      // bench range, grid and axes
      el('rect', { class: 'bench', x: sx(BENCH[0]), y: m.t, width: sx(BENCH[1]) - sx(BENCH[0]), height: ph }, svg);
      el('text', { class: 'lab', x: sx(BENCH[0]) + 6, y: m.t + 15 }, svg, 'bench range');
      [0.8, 0.9, 1.0].forEach(function (v) { el('line', { class: 'grid', x1: m.l, x2: m.l + pw, y1: sy(v), y2: sy(v) }, svg); });
      el('line', { class: 'axis', x1: m.l, x2: m.l, y1: m.t, y2: m.t + ph }, svg);
      el('line', { class: 'axis', x1: m.l, x2: m.l + pw, y1: m.t + ph, y2: m.t + ph }, svg);
      [0.2, 0.5, 0.8].forEach(function (v) {
        el('line', { class: 'axis', x1: sx(v), x2: sx(v), y1: m.t + ph, y2: m.t + ph + 5 }, svg);
        el('text', { class: 'tick', x: sx(v), y: m.t + ph + 18, 'text-anchor': 'middle' }, svg, v.toFixed(1));
      });
      el('text', { class: 'tick tick-test', x: sx(TEST), y: m.t + ph + 18, 'text-anchor': 'middle' }, svg, '1.05');
      [0.8, 1.0].forEach(function (v) {
        el('text', { class: 'tick', x: m.l - 8, y: sy(v) + 4, 'text-anchor': 'end' }, svg, v.toFixed(1));
      });
      el('text', { class: 'axis-label', x: m.l + pw, y: m.t + ph + 36, 'text-anchor': 'end' }, svg, 'u₀ (m/s)');
      el('text', { class: 'axis-label', x: 12, y: m.t + ph / 2, 'text-anchor': 'middle',
        transform: 'rotate(-90 12 ' + (m.t + ph / 2) + ')' }, svg, 'u / u₀');

      // laws
      el('line', { class: 'line-real', x1: m.l, x2: m.l + pw, y1: sy(1.0), y2: sy(1.0) }, svg);
      el('line', { class: 'line-alien', x1: m.l, x2: m.l + pw, y1: sy(0.8), y2: sy(0.8) }, svg);
      el('text', { class: 'lab', x: sx(0.55), y: sy(1.0) - 8, 'text-anchor': 'middle' }, svg,
        narrow ? 'Real world' : 'Momentum conserved (real world)');
      el('text', { class: 'lab lab-alien', x: sx(0.5), y: sy(0.8) + 19, 'text-anchor': 'middle' }, svg,
        narrow ? '80% kept' : '80% kept (alien law)');

      // held-out test
      el('line', { class: 'line-test', x1: sx(TEST), x2: sx(TEST), y1: m.t, y2: m.t + ph }, svg);
      el('text', { class: 'lab lab-test', x: sx(TEST), y: m.t - 10, 'text-anchor': 'middle' }, svg, 'new test');

      // prediction labels, in the right margin with a short leader from each point
      var lx = m.l + pw + 8;
      [1.0, 0.8].forEach(function (v) {
        el('line', { class: 'leader', x1: sx(TEST) + 8, x2: lx - 3, y1: sy(v), y2: sy(v) }, svg);
      });
      el('text', { class: 'lab-fail', x: lx, y: sy(1.0) + 4 }, svg, narrow ? '1.05 ✗' : '1.05 m/s ✗');
      el('text', { class: 'lab-pass', x: lx, y: sy(0.8) + 4 }, svg, narrow ? '0.84 ✓' : '0.84 m/s ✓');
      if (!narrow) {
        el('text', { class: 'lab-sub', x: lx, y: sy(1.0) + 20 }, svg, 'v = 1.24 m/s,');
        el('text', { class: 'lab-sub', x: lx, y: sy(1.0) + 35 }, svg, 'beyond the bench');
      }

      points.forEach(function (pt) {
        var g = el('g', { class: 'pt pt-' + pt.kind }, svg);
        var cx = sx(pt.x), cy = sy(pt.y);
        el('circle', { class: 'ring', cx: cx, cy: cy, r: 10 }, g);
        el('circle', { class: 'dot', cx: cx, cy: cy, r: pt.kind === 'launch' ? 4.5 : 6 }, g);
      });
      function nearest(e) {
        var rect = svg.getBoundingClientRect();
        var x = (e.clientX - rect.left) * W / rect.width;
        var y = (e.clientY - rect.top) * H / rect.height;
        var distance = 24, index = current;
        points.forEach(function (pt, i) {
          var d = Math.hypot(sx(pt.x) - x, sy(pt.y) - y);
          if (d < distance) { distance = d; index = i; }
        });
        if (current !== index) select(index);
      }
      svg.addEventListener('click', nearest);
      svg.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') nearest(e); });
      controls.hidden = false;
      select(current);
    }

    render();
    if ('ResizeObserver' in window) new ResizeObserver(render).observe(box);
    else window.addEventListener('resize', render);
  }

  /* ---------- lightbox ---------- */
  var dlg = $('.lightbox');
  if (dlg && typeof dlg.showModal === 'function') {
    var dimg = $('img', dlg);
    $$('[data-zoom]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var inner = $('img', btn);
        dimg.src = btn.getAttribute('data-zoom');
        dimg.alt = inner ? inner.alt : '';
        dlg.showModal();
      });
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  } else {
    $$('[data-zoom]').forEach(function (btn) {
      btn.addEventListener('click', function () { window.open(btn.getAttribute('data-zoom'), '_blank', 'noopener'); });
    });
  }

  /* ---------- copy BibTeX ---------- */
  $$('[data-copy]').forEach(function (btn) {
    var target = $(btn.getAttribute('data-copy'));
    var label = $('[data-copy-label]', btn);
    var status = $('[data-copy-status]');
    var resetTimer;
    btn.addEventListener('click', function () {
      var text = target.textContent;
      var done = function () {
        btn.classList.add('is-done');
        label.textContent = 'Copied';
        status.textContent = 'BibTeX copied to the clipboard';
        clearTimeout(resetTimer);
        resetTimer = setTimeout(function () {
          btn.classList.remove('is-done');
          label.textContent = 'Copy';
          status.textContent = '';
        }, 1800);
      };
      var fallback = function () {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var copied = false;
        try { copied = document.execCommand('copy'); } catch (err) { /* use manual selection */ }
        ta.remove();
        btn.focus({ preventScroll: true });
        if (copied) return done();
        target.focus();
        window.getSelection().selectAllChildren(target);
        status.textContent = 'Could not copy automatically. Use your device’s Copy command on the selected citation.';
      };
      if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
    });
  });

  /* ---------- leaderboard ---------- */
  var MONO = { openai: true, glm: true, kimi: true };
  var DATA = window.ALIENLAB_LEADERBOARD;
  var lb = $('[data-leaderboard]');
  if (lb && DATA) initLeaderboard(lb, DATA);

  function initLeaderboard(root, data) {
    var chart = $('#lb-chart', root);
    var titleEl = $('[data-lb-title]', root);
    var slices = $('.lb-slices', root);
    var state = { metric: 'complete', slice: 'complete', group: 'all' };
    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var SLICE_TITLES = {
      complete: 'Complete (%) <small>348 instances per model</small>',
      phys: 'Complete on physics instances (%)', chem: 'Complete on chemistry instances (%)',
      bio: 'Complete on biology instances (%)', earth: 'Complete on earth science instances (%)',
      law1: 'Complete on 1-Law instances (%)', law2: 'Complete on 2-Law instances (%)', law3: 'Complete on 3-Law instances (%)'
    };
    var METRIC_TITLES = {
      grounded: 'Grounded (%) <small>laws backed by tests and evidence</small>',
      coverage: 'Coverage (%) <small>laws passing every test</small>',
      predacc: 'PredAcc (%) <small>average prediction accuracy per law</small>',
      false_claim: 'False Claim (%) <small>attempts with a false claim · lower is better</small>'
    };

    function fmt(v) { return v.toFixed(1); }
    function month(r) {
      var m = /^(\d{4})-(\d{2})$/.exec(r || '');
      return m ? MONTHS[Number(m[2]) - 1] + ' ' + m[1] : r;
    }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function key() { return state.metric === 'complete' ? state.slice : state.metric; }

    // Preserve paper order for ties.
    var models = data.models.map(function (m, i) { return Object.assign({ order: i }, m); });
    var rowEls = {};

    // axis
    var axis = document.createElement('div');
    axis.className = 'lb-axis';
    axis.setAttribute('aria-hidden', 'true');
    [0, 25, 50, 75, 100].forEach(function (t) {
      var d = document.createElement('div');
      d.className = 'tick';
      d.style.left = t + '%';
      d.innerHTML = '<span>' + t + '</span>';
      axis.appendChild(d);
    });
    var ref = document.createElement('div');
    ref.className = 'ref';
    axis.appendChild(ref);
    chart.appendChild(axis);

    function makeRow(m, isHuman) {
      var row = document.createElement('button');
      row.className = 'lb-row' + (isHuman ? ' is-human' : '');
      row.type = 'button';
      row.setAttribute('aria-expanded', 'false');
      var logo = isHuman
        ? '<svg class="lb-logo" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11.2V16c0 1.2 2.2 2.5 5 2.5s5-1.3 5-2.5v-4.8M21 9v5"/></svg>'
        : '<img loading="lazy" class="lb-logo' + (MONO[m.logo] ? ' is-mono' : '') + '" src="assets/img/logos/' + m.logo + '.svg" alt="" width="20" height="20">';
      var tag = isHuman ? '<span class="lb-tag human">human reference</span>'
        : (m.group === 'proprietary' ? '<span class="lb-tag prop">Proprietary</span>' : '<span class="lb-tag open">Open-weight</span>');
      var meta = isHuman ? tag : tag + '<span>' + esc(month(m.release)) + '</span>';
      row.innerHTML =
        '<span class="lb-rank"></span>' +
        '<span class="lb-model">' + logo + '<span class="lb-id"><span class="lb-name">' + esc(m.name) + '</span><span class="lb-meta">' + meta + '</span></span></span>' +
        '<span class="lb-plot"><span class="lb-bar ' + (isHuman ? 'human' : (m.group === 'proprietary' ? 'prop' : 'open')) + '"></span><span class="lb-val"></span></span>';
      row.addEventListener('click', function () {
        if (row.getAttribute('aria-expanded') === 'true') {
          row.nextElementSibling.remove();
          row.setAttribute('aria-expanded', 'false');
          return;
        }
        var details = document.createElement('div');
        details.className = 'lb-details';
        details.setAttribute('role', 'group');
        details.setAttribute('aria-label', m.name + ' scores');
        ['Overall', 'Complete by subject', 'Complete by level'].forEach(function (label, i) {
          var group = [undefined, 'subject', 'level'][i];
          var cells = Object.keys(data.metrics).filter(function (k) {
            return data.metrics[k].group === group;
          }).map(function (k) {
            return '<div><dt>' + esc(data.metrics[k].label) + '</dt><dd>' + fmt(m.values[k]) + '%</dd></div>';
          });
          details.insertAdjacentHTML('beforeend', '<div><strong>' + label + '</strong><dl>' + cells.join('') + '</dl></div>');
        });
        row.after(details);
        row.setAttribute('aria-expanded', 'true');
      });
      row.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && row.getAttribute('aria-expanded') === 'true') row.click();
        var rows = $$('.lb-row:not([hidden])', chart);
        var i = rows.indexOf(row);
        if (e.key === 'ArrowUp') i--;
        else if (e.key === 'ArrowDown') i++;
        else if (e.key === 'Home') i = 0;
        else if (e.key === 'End') i = rows.length - 1;
        else return;
        e.preventDefault();
        rows[(i + rows.length) % rows.length].focus();
      });
      return row;
    }

    var humanRow = makeRow(data.human, true);
    chart.appendChild(humanRow);
    models.forEach(function (m) { rowEls[m.name] = makeRow(m, false); chart.appendChild(rowEls[m.name]); });

    function setRow(row, v, rank) {
      row.style.setProperty('--v', v);
      $('.lb-val', row).textContent = fmt(v);
      $('.lb-rank', row).textContent = rank == null ? '' : String(rank);
    }

    function render() {
      $$('.lb-details', chart).forEach(function (panel) { panel.remove(); });
      $$('.lb-row[aria-expanded="true"]', chart).forEach(function (row) { row.setAttribute('aria-expanded', 'false'); });
      slices.hidden = state.metric !== 'complete';
      var k = key();
      var asc = data.metrics[k].lower_is_better;
      var list = models.filter(function (m) { return state.group === 'all' || m.group === state.group; });
      list.sort(function (a, b) {
        var d = asc ? a.values[k] - b.values[k] : b.values[k] - a.values[k];
        return d !== 0 ? d : a.order - b.order;
      });

      var hv = data.human.values[k];
      setRow(humanRow, hv, null);
      humanRow.setAttribute('aria-label', data.human.label + ': ' + fmt(hv) + ' percent');
      chart.style.setProperty('--reference', hv + '%');

      var rank = 0, prevVal = null;
      models.forEach(function (m) { rowEls[m.name].hidden = true; });
      list.forEach(function (m, i) {
        var v = m.values[k];
        if (v !== prevVal) rank = i + 1;
        prevVal = v;
        var row = rowEls[m.name];
        row.hidden = false;
        setRow(row, v, rank);
        row.setAttribute('aria-label', 'Rank ' + rank + ', ' + m.name + ', ' + (m.group === 'proprietary' ? 'proprietary' : 'open-weight') + ', released ' + month(m.release) + ': ' + fmt(v) + ' percent');
        chart.appendChild(row);
      });

      titleEl.innerHTML = state.metric === 'complete' ? SLICE_TITLES[state.slice] : METRIC_TITLES[state.metric];
    }

    // controls
    initTabs($('.seg-main', root), function (tab) {
      state.metric = tab.getAttribute('data-metric');
      render();
    });
    $$('.lb-slices button', root).forEach(function (b, _, all) {
      b.addEventListener('click', function () {
        state.slice = b.dataset.slice;
        all.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        render();
      });
    });
    $$('.seg-filter button', root).forEach(function (b, _, all) {
      b.addEventListener('click', function () {
        state.group = b.getAttribute('data-group');
        all.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        render();
      });
    });
    render();
    buildTable($('[data-lb-table]', root), data);
  }

  function buildTable(table, data) {
    if (!table) return;
    var cols = ['phys', 'chem', 'bio', 'earth', 'law1', 'law2', 'law3', 'predacc', 'coverage', 'grounded', 'false_claim', 'complete'];
    var heads = cols.map(function (c) {
      return data.metrics[c].label + (data.metrics[c].lower_is_better ? ' ↓' : '');
    });
    // best and second best per column, as in the paper (models only)
    var marks = {};
    cols.forEach(function (c) {
      var asc = data.metrics[c].lower_is_better;
      var vals = data.models.map(function (m) { return m.values[c]; });
      var uniq = vals.filter(function (v, i) { return vals.indexOf(v) === i; }).sort(function (a, b) { return asc ? a - b : b - a; });
      marks[c] = { best: uniq[0], second: uniq[1] };
    });
    var h = '<thead><tr><th colspan="2"></th><th colspan="4">Complete by subject (%)</th><th colspan="3">Complete by level (%)</th><th colspan="5">Overall (%)</th></tr>' +
      '<tr><th scope="col">Model</th><th scope="col">Release</th>' + heads.map(function (x) { return '<th scope="col">' + x + '</th>'; }).join('') + '</tr></thead><tbody>';
    var human = data.human;
    h += '<tr class="human"><th scope="row">' + human.label + '</th><td>–</td>' + cols.map(function (c) { return '<td>' + human.values[c].toFixed(1) + '</td>'; }).join('') + '</tr>';
    var group = null;
    data.models.forEach(function (m) {
      if (m.group !== group) {
        group = m.group;
        h += '<tr><td class="group" colspan="14">' + (group === 'proprietary' ? 'Proprietary models' : 'Open-weight models') + '</td></tr>';
      }
      h += '<tr><th scope="row"><img loading="lazy" class="lb-logo' + (MONO[m.logo] ? ' is-mono' : '') + '" src="assets/img/logos/' + m.logo + '.svg" alt="" width="16" height="16">' + m.name + '</th><td>' + m.release + '</td>' +
        cols.map(function (c) {
          var v = m.values[c];
          var cls = v === marks[c].best ? ' class="best"' : (v === marks[c].second ? ' class="second"' : '');
          return '<td' + cls + '>' + v.toFixed(1) + '</td>';
        }).join('') + '</tr>';
    });
    table.innerHTML = h + '</tbody>';
  }
})();
