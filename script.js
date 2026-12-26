/* Vedika Bajpai — portfolio scripts. No dependencies. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  $('#year').textContent = new Date().getFullYear();

  /* ---------------- Nav menu (small screens) ---------------- */
  var navbar = $('#navbar');
  var navToggle = $('#nav-toggle');
  navToggle.addEventListener('click', function () {
    var open = navbar.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  $$('.nav-menu a, .nav-brand').forEach(function (a) {
    a.addEventListener('click', function () {
      navbar.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Open menu');
    });
  });

  /* ---------------- Highlight the current section in the nav ---------------- */
  (function sectionSpy() {
    var links = $$('.nav-menu a'), sections = $$('main > section'), queued = false;
    function update() {
      queued = false;
      var line = window.innerHeight * 0.4, current = sections[0];
      sections.forEach(function (s) { if (s.getBoundingClientRect().top <= line) current = s; });
      // the last section is short, so it may never reach the line on tall screens
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = sections[sections.length - 1];
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + current.id;
        a.classList.toggle('is-current', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();
  })();

  /* ---------------- Typed title ---------------- */
  (function typeTitle() {
    if (reduceMotion) return; // the full title is already in the page
    var typed = $('#typed');
    var parts = [['hi, i\'m ', null], ['vedika', 'intro-name']];
    typed.textContent = '';
    var p = 0, i = 0, node = null;
    function step() {
      if (p >= parts.length) return;
      if (i === 0) {
        node = parts[p][1] ? document.createElement('span') : document.createTextNode('');
        if (parts[p][1]) node.className = parts[p][1];
        typed.appendChild(node);
      }
      node.textContent += parts[p][0][i++];
      if (i >= parts[p][0].length) { p++; i = 0; }
      setTimeout(step, 90 + Math.random() * 60);
    }
    setTimeout(step, 700);
  })();

  /* ---------------- Scroll reveal ---------------- */
  var faders = $$('.fade-in-section');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.08 });
    faders.forEach(function (el) { io.observe(el); });
  } else {
    faders.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------------- Experience tabs ---------------- */
  var tabs = $$('.job-tabs [role="tab"]');
  var indicator = $('.job-indicator');
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    moveIndicator();
    if (focus) tab.focus();
  }
  function moveIndicator() {
    var tab = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0];
    if (!tab) return;
    if (window.matchMedia('(max-width: 767px)').matches) {
      indicator.style.width = tab.offsetWidth + 'px';
      indicator.style.transform = 'translateX(' + tab.offsetLeft + 'px)';
    } else {
      indicator.style.width = '';
      indicator.style.transform = 'translateY(' + tab.offsetTop + 'px)';
    }
  }
  tabs.forEach(function (tab, idx) {
    tab.addEventListener('click', function () { selectTab(tab); });
    tab.addEventListener('keydown', function (e) {
      var d = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      selectTab(tabs[(idx + d + tabs.length) % tabs.length], true);
    });
  });
  selectTab(tabs[0]);
  window.addEventListener('resize', moveIndicator);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);

  // "Read more" links on the security cards open the matching job
  $$('[data-tab]').forEach(function (a) {
    a.addEventListener('click', function () {
      var t = document.getElementById(a.getAttribute('data-tab'));
      if (t) selectTab(t);
    });
  });

  /* ---------------- Spotlight carousel ---------------- */
  (function carousel() {
    var root = $('#spotlight');
    var slides = $$('.spot', root);
    var dots = $('#spot-indicators');
    var current = 0, timer = null;
    slides.forEach(function (s, i) {
      var b = document.createElement('button');
      b.setAttribute('aria-label', 'Show ' + $('.spot-title', s).textContent);
      b.addEventListener('click', function () { go(i); restart(); });
      dots.appendChild(b);
    });
    function go(n) {
      current = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle('is-active', i === current); });
      $$('button', dots).forEach(function (b, i) { b.classList.toggle('is-active', i === current); });
    }
    function stop() { clearInterval(timer); timer = null; }
    function restart() {
      stop();
      if (!reduceMotion) timer = setInterval(function () { go(current + 1); }, 6000);
    }
    $('#spot-prev').addEventListener('click', function () { go(current - 1); restart(); });
    $('#spot-next').addEventListener('click', function () { go(current + 1); restart(); });
    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', restart);
    root.addEventListener('focusin', stop);
    root.addEventListener('focusout', restart);
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { go(current - 1); } else if (e.key === 'ArrowRight') { go(current + 1); }
    });
    go(0);
    restart();
  })();

  /* ---------------- Hero: particles that assemble into ASCII art ---------------- */
  (function hero() {
    var canvas = $('#hero-canvas');
    var art = window.HERO_ART;
    if (!canvas || !canvas.getContext || !art) return;
    var ctx = canvas.getContext('2d');
    var SIZE = 400, CELL_W = 5.2, CELL_H = 7.0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;

    var cols = art.lines.reduce(function (m, l) { return Math.max(m, l.length); }, 0);
    var offX = (SIZE - cols * CELL_W) / 2;
    var offY = (SIZE - art.lines.length * CELL_H) / 2 + CELL_H;
    var top = art.ramp.length - 1;
    var particles = [];
    art.lines.forEach(function (line, row) {
      for (var c = 0; c < line.length; c++) {
        var ch = line[c];
        if (ch === ' ') continue;
        var a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 190;
        particles.push({
          ch: ch, tier: art.ramp.indexOf(ch) / top,
          tx: offX + c * CELL_W, ty: offY + row * CELL_H,
          x: SIZE / 2 + Math.cos(a) * r, y: SIZE / 2 + Math.sin(a) * r,
          vx: (Math.random() - 0.5) * 0.6, vy: (Math.random() - 0.5) * 0.6,
          delay: Math.random() * 500
        });
      }
    });

    function colour(t) {
      // sparse characters are dim, dense ones are bright lavender
      return 'rgba(185,165,255,' + (0.28 + 0.72 * t).toFixed(2) + ')';
    }
    var buckets = {};
    particles.forEach(function (p) { (buckets[p.ch] = buckets[p.ch] || []).push(p); });

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.font = '7.6px ' + getComputedStyle(document.documentElement).getPropertyValue('--mono');
      Object.keys(buckets).forEach(function (ch) {
        var list = buckets[ch];
        ctx.fillStyle = colour(list[0].tier);
        for (var i = 0; i < list.length; i++) ctx.fillText(ch, list[i].x, list[i].y);
      });
    }

    var mouse = null, start = null, running = false, assembling = !reduceMotion;
    var HOLD = 900; // ms of drifting before the picture forms

    function frame(now) {
      if (start === null) start = now;
      var t = now - start, moving = false;
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        if (assembling && t < HOLD + p.delay) {
          p.x += p.vx; p.y += p.vy; moving = true;
          continue;
        }
        var dx = p.tx - p.x, dy = p.ty - p.y;
        p.vx = (p.vx + dx * 0.012) * 0.86;
        p.vy = (p.vy + dy * 0.012) * 0.86;
        if (mouse) {
          var mx = p.x - mouse.x, my = p.y - mouse.y, d2 = mx * mx + my * my;
          if (d2 < 2500) {
            var f = (1 - d2 / 2500) * 1.6, d = Math.sqrt(d2) || 1;
            p.vx += mx / d * f; p.vy += my / d * f;
          }
        }
        p.x += p.vx; p.y += p.vy;
        if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15 || Math.abs(p.vx) > 0.05 || Math.abs(p.vy) > 0.05) moving = true;
      }
      draw();
      if (moving || mouse) requestAnimationFrame(frame);
      else { running = false; assembling = false; }
    }
    function wake() { if (!running) { running = true; requestAnimationFrame(frame); } }

    if (reduceMotion) {
      particles.forEach(function (p) { p.x = p.tx; p.y = p.ty; });
      draw();
      return;
    }
    function point(e) {
      var r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * SIZE / r.width, y: (e.clientY - r.top) * SIZE / r.height };
    }
    canvas.addEventListener('pointermove', function (e) { mouse = point(e); wake(); });
    canvas.addEventListener('pointerleave', function () { mouse = null; wake(); });
    canvas.addEventListener('click', function () {
      // scatter, then let the picture form again
      particles.forEach(function (p) {
        var a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 10;
        p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s;
      });
      wake();
    });
    draw();
    wake();
  })();

  /* ---------------- Terminal ---------------- */
  (function terminal() {
    var panel = $('#terminal'), toggle = $('#terminal-toggle');
    var out = $('#terminal-output'), input = $('#terminal-input'), body = $('#terminal-body');
    var history = [], hIndex = 0, greeted = false;

    var LINKS = {
      github: 'https://github.com/v-bajpai',
      linkedin: 'https://www.linkedin.com/in/vedikabajpai',
      resume: 'assets/Vedika_Bajpai_Resume.pdf',
      email: 'https://mail.google.com/mail/?view=cm&fs=1&to=vedikabajpai@gmail.com',
      otto: 'https://v-bajpai.github.io/OTTO/',
      datamap: 'https://v-bajpai.github.io/datamap/',
      'trading-bot': 'https://v-bajpai.github.io/ai-trading-bot/',
      'geoguard': 'https://v-bajpai.github.io/geoguard/',
      'impossible-travel': 'https://v-bajpai.github.io/geoguard/',
      'usb-forensics': 'https://v-bajpai.github.io/usb-forensics/',
      'one-hacked-account': 'https://v-bajpai.github.io/one-hacked-account/',
      'spot-the-phish': 'https://v-bajpai.github.io/spot-the-phish/',
      'desk-guard': 'https://v-bajpai.github.io/desk-guard/',
      'class-monitor': 'https://github.com/v-bajpai/umd-class-monitor',
      'coffee-club': 'https://umdcoffee.vercel.app/about'
    };

    function has(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }
    function print(text, cls) {
      var d = document.createElement('div');
      if (cls) d.className = cls;
      d.textContent = text;
      out.appendChild(d);
    }
    function scrollDown() { body.scrollTop = body.scrollHeight; }
    function jump(id) { document.getElementById(id).scrollIntoView(); }

    var commands = {
      help: function () {
        print('Available commands:', 't-accent');
        print('  whoami        who is this\n  about         jump to about me\n  experience    where I have worked\n  projects      things I have built\n  skills        tools I use\n  certs         certifications\n  contact       how to reach me\n  open <name>   github, linkedin, resume, email, otto, datamap,\n                coffee-club, class-monitor, trading-bot,\n                geoguard, usb-forensics,\n                one-hacked-account, spot-the-phish, desk-guard\n  clear         clear the screen\n  exit          close the terminal');
      },
      whoami: function () {
        print('vedika bajpai', 't-accent');
        print('CS (cybersecurity) @ University of Maryland, class of 2028\nCyber Security Intern, Identity & Access Management @ Exelon\nBaltimore, MD');
      },
      about: function () { jump('about'); print('Scrolled to /about.'); },
      experience: function () {
        print('2026-now   Exelon, Cyber Security Intern (IAM)\n2024-2025  Baltimore City Office of Information & Technology, IT Intern\n2024       Peritus, Security Operations & AI Automation Intern\n2023-2024  Dulaney High School, IT Intern\n2022       CCBC, Career Development Program Analyst');
        jump('experience');
      },
      projects: function () {
        print('otto                autonomous money management agent (Technica 2026)\ndatamap             maps which services receive user data (hackathon finalist)\ntrippy-tacos        finds local events for a taco truck, on a heatmap\ncoffee-club         website for Coffee Club @ UMD\nclass-monitor       pings my phone when a full class opens up\ntrading-bot         trades on the mood of the news, with fake money\ngeoguard            flags logins no one could make in person\nusb-forensics       recovers a deleted file from a USB stick\none-hacked-account  shows how far one stolen password can spread\nspot-the-phish      a 60-second game of real emails and scams\ndesk-guard          phone alerts when someone touches my desk (in progress)');
        print('Try: open otto', 't-accent');
        jump('software');
      },
      skills: function () {
        print('languages   Python, JavaScript, TypeScript, Java, C, SQL\nweb         React, Next.js, Supabase\nsecurity    IAM, RBAC, access reviews, firewall rules, log analysis, incident response');
      },
      certs: function () { print('CompTIA Security+ (SY0-701), April 2025'); jump('security'); },
      contact: function () { print('email     vedikabajpai@gmail.com\nlinkedin  linkedin.com/in/vedikabajpai\ngithub    github.com/v-bajpai'); },
      open: function (arg) {
        if (arg === 'trippy-tacos') { print('trippy-tacos is a private team project, so there is no link to open.', 't-warn'); return; }
        if (!arg || !has(LINKS, arg)) { print('usage: open <' + Object.keys(LINKS).filter(function (k) { return k !== 'impossible-travel'; }).join('|') + '>', 't-warn'); return; }
        print('Opening ' + arg + '...');
        window.open(LINKS[arg], '_blank', 'noopener');
      },
      ls: function () { print('about  experience  projects  skills  certs  contact'); },
      cat: function (arg) { if (has(commands, arg) && arg !== 'cat') commands[arg](); else print('cat: ' + (arg || '') + ': no such file', 't-warn'); },
      sudo: function () { print('Nice try. This incident will be reported.', 't-warn'); },
      clear: function () { out.textContent = ''; },
      exit: function () { close(); }
    };
    commands.resume = function () { commands.open('resume'); };
    commands.github = function () { commands.open('github'); };

    function run(raw) {
      var line = raw.trim();
      print(line, 't-cmd');
      if (!line) return;
      history.push(line); hIndex = history.length;
      var parts = line.toLowerCase().split(/\s+/);
      var fn = has(commands, parts[0]) ? commands[parts[0]] : null;
      if (fn) fn(parts[1]); else print('command not found: ' + parts[0] + '. Type "help".', 't-warn');
    }

    function open() {
      panel.hidden = false;
      toggle.setAttribute('aria-pressed', 'true');
      if (!greeted) { print('Welcome. Type "help" to see what you can do here.', 't-accent'); greeted = true; }
      input.focus();
    }
    function close() {
      panel.hidden = true;
      toggle.setAttribute('aria-pressed', 'false');
      toggle.focus();
    }

    toggle.addEventListener('click', function () { if (panel.hidden) open(); else close(); });
    $('#terminal-close').addEventListener('click', close);
    body.addEventListener('click', function () { if (!String(window.getSelection())) input.focus(); });
    $('#terminal-form').addEventListener('submit', function (e) {
      e.preventDefault();
      run(input.value);
      input.value = '';
      scrollDown();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' && history.length) { e.preventDefault(); hIndex = Math.max(0, hIndex - 1); input.value = history[hIndex]; }
      else if (e.key === 'ArrowDown' && history.length) { e.preventDefault(); hIndex = Math.min(history.length, hIndex + 1); input.value = history[hIndex] || ''; }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) close(); });
  })();
})();
