(function () {
  'use strict';

  var AKAR = document.documentElement;
  var DAFTAR = window.PRATELAN || [];
  var KT = window.KT = {
    bab: {},
    isi: function (slug, data) { KT.bab[slug] = data; }
  };

  var S = {
    jupuk: function (k, d) { try { var v = localStorage.getItem('kt2.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    simpen: function (k, v) { try { localStorage.setItem('kt2.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var setelan = S.jupuk('setelan', { mode: 'lembar', ukuran: 'm', kertas: 'rontal', gendhing: 'urip', swara: 42 });
  var tenger = S.jupuk('tenger', []);
  var rampung = S.jupuk('rampung', []);
  var pungkasan = S.jupuk('pungkasan', null);

  function pasangSetelan() {
    AKAR.setAttribute('data-mode', setelan.mode);
    AKAR.setAttribute('data-ukuran', setelan.ukuran);
    AKAR.setAttribute('data-kertas', setelan.kertas);
    [].forEach.call(document.querySelectorAll('.pilihan'), function (g) {
      var k = g.getAttribute('data-kunci');
      [].forEach.call(g.children, function (b) {
        b.setAttribute('aria-pressed', String(setelan[k] === b.getAttribute('data-v')));
      });
    });
    var sw = document.getElementById('swara');
    if (sw) sw.value = setelan.swara;
  }

  var jamUnjuk;
  function unjuk(teks) {
    var el = document.getElementById('unjuk');
    el.textContent = teks; el.classList.add('katon');
    clearTimeout(jamUnjuk);
    jamUnjuk = setTimeout(function () { el.classList.remove('katon'); }, 2200);
  }

  var layar = { sampul: 'v-sampul', pratelan: 'v-pratelan', waca: 'v-waca' };
  var saiki = 'sampul';
  function tekan(nama) {
    saiki = nama;
    Object.keys(layar).forEach(function (k) {
      var el = document.getElementById(layar[k]);
      el.hidden = k !== nama;
      if (k === nama) { el.classList.remove('mlebu'); void el.offsetWidth; el.classList.add('mlebu'); }
    });
    window.scrollTo(0, 0);
  }

  function muat(slug) {
    if (KT.bab[slug]) return Promise.resolve(KT.bab[slug]);
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'data/' + slug + '.js';
      s.onload = function () { KT.bab[slug] ? res(KT.bab[slug]) : rej(); };
      s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  var babKini = null, halKini = 0, pecahan = [], simpul = [];
  var lembar = document.getElementById('lembar');

  function nomer(slug) { for (var i = 0; i < DAFTAR.length; i++) if (DAFTAR[i].slug === slug) return i; return -1; }

  function bukak(slug, hal) {
    muat(slug).then(function (d) {
      babKini = DAFTAR[nomer(slug)];
      tekan('waca');
      document.getElementById('waca-jdl').textContent = babKini.label + ' \u00b7 ' + babKini.title;
      gambarLembar(d);
      pecah();
      halKini = 0;
      lungaHal(typeof hal === 'number' ? hal : 0, true);
    }).catch(function () { unjuk('Lembar itu tidak bisa dibuka.'); });
  }

  function gambarLembar(d) {
    var h = ['<div class="bolong kiwa"></div><div class="bolong tengen"></div>',
      '<header class="kepala"><p class="n">' + babKini.label + '</p><h1>' + babKini.title + '</h1>' +
      '<p class="m">&plusmn; ' + babKini.menit + ' menit</p><p class="hias" aria-hidden="true"><span>\u25c7</span></p></header>'];
    d.paragraf.forEach(function (p) {
      h.push(p === '---' ? '<div class="jeda" aria-hidden="true">\u25c7</div>' : '<p>' + p + '</p>');
    });
    lembar.innerHTML = h.join('');
    simpul = [].slice.call(lembar.children).filter(function (n) { return !n.classList.contains('bolong'); });
  }

  function pecah() {
    if (setelan.mode === 'gulung') {
      pecahan = [[0, simpul.length]];
      simpul.forEach(function (n) { n.hidden = false; });
      return;
    }
    simpul.forEach(function (n) { n.hidden = false; });
    var gaya = getComputedStyle(lembar);
    var dhuwur = lembar.clientHeight - parseFloat(gaya.paddingTop) - parseFloat(gaya.paddingBottom);
    if (!(dhuwur > 120)) { pecahan = [[0, simpul.length]]; return; }
    var wiwit = simpul.length ? simpul[0].offsetTop : 0;
    var tol = Math.max(20, dhuwur * 0.05);
    pecahan = []; var a = 0;
    for (var i = 0; i < simpul.length; i++) {
      var n = simpul[i];
      var dhuwure = n.offsetTop + n.offsetHeight - wiwit;
      var wates = (pecahan.length ? simpul[a].offsetTop - wiwit : 0) + dhuwur;
      if (dhuwure > wates + tol && i > a) { pecahan.push([a, i]); a = i; }
    }
    pecahan.push([a, simpul.length]);
  }

  function lungaHal(h, langsung) {
    if (!pecahan.length) return;
    var arah = h > halKini ? 1 : -1;
    halKini = Math.max(0, Math.min(pecahan.length - 1, h));
    var r = pecahan[halKini];
    simpul.forEach(function (n, i) { n.hidden = !(i >= r[0] && i < r[1]); });
    lembar.classList.toggle('ora-kapital', halKini > 0);
    if (!langsung) {
      lembar.classList.remove('mlumpat', 'mlumpat-bali'); void lembar.offsetWidth;
      lembar.classList.add(arah > 0 ? 'mlumpat' : 'mlumpat-bali');
    }
    if (setelan.mode === 'gulung') window.scrollTo(0, 0);
    document.getElementById('w-cacah').textContent = setelan.mode === 'gulung'
      ? babKini.label : 'Lembar ' + (halKini + 1) + ' / ' + pecahan.length;
    var i = nomer(babKini.slug);
    document.getElementById('w-mundur').disabled = halKini === 0 && i <= 0;
    document.getElementById('w-maju').disabled = halKini === pecahan.length - 1 && i >= DAFTAR.length - 1;
    lanjutGaris();
    tandhaTenger();
    pungkasan = { slug: babKini.slug, hal: halKini, label: babKini.label, title: babKini.title };
    S.simpen('pungkasan', pungkasan);
    if (halKini === pecahan.length - 1 && rampung.indexOf(babKini.slug) < 0) {
      rampung.push(babKini.slug); S.simpen('rampung', rampung);
    }
    location.replace('#waca/' + babKini.slug + '/' + halKini);
  }

  function lanjutGaris() {
    var i = nomer(babKini.slug);
    var isi = (i + (pecahan.length ? (halKini + 1) / pecahan.length : 0)) / DAFTAR.length;
    document.getElementById('garis-isi').style.width = (isi * 100).toFixed(2) + '%';
  }

  function maju(n) {
    var i = nomer(babKini.slug);
    if (n > 0) {
      if (halKini < pecahan.length - 1) return lungaHal(halKini + 1);
      if (i < DAFTAR.length - 1) return bukak(DAFTAR[i + 1].slug, 0);
    } else {
      if (halKini > 0) return lungaHal(halKini - 1);
      if (i > 0) return muat(DAFTAR[i - 1].slug).then(function () { bukak(DAFTAR[i - 1].slug, 1e9); });
    }
  }

  function keteng(slug, hal) {
    for (var i = 0; i < tenger.length; i++) if (tenger[i].slug === slug && tenger[i].hal === hal) return i;
    return -1;
  }
  function tandhaTenger() {
    var ana = keteng(babKini.slug, halKini) >= 0;
    document.getElementById('pita-lembar').hidden = !ana;
    [].forEach.call(document.querySelectorAll('.tenger-btn'), function (b) {
      b.setAttribute('aria-pressed', String(ana));
    });
  }
  function balikTenger() {
    if (!babKini) return;
    var i = keteng(babKini.slug, halKini);
    if (i >= 0) { tenger.splice(i, 1); unjuk('Tenger dijupuk.'); }
    else {
      var cuplik = '';
      simpul.forEach(function (n) { if (!n.hidden && !cuplik && n.tagName === 'P') cuplik = n.textContent.slice(0, 90); });
      tenger.push({ slug: babKini.slug, hal: halKini, label: babKini.label, title: babKini.title, cuplik: cuplik });
      unjuk('Tenger ditempel di lembar ini.');
    }
    S.simpen('tenger', tenger);
    tandhaTenger();
  }

  function gambarPratelan() {
    var l = document.getElementById('larik');
    l.innerHTML = DAFTAR.map(function (b) {
      var kelas = 'baris-bab';
      if (rampung.indexOf(b.slug) >= 0) kelas += ' rampung';
      if (tenger.some(function (t) { return t.slug === b.slug; })) kelas += ' ditenger';
      if (pungkasan && pungkasan.slug === b.slug) kelas += ' kene';
      return '<li><button class="' + kelas + '" data-slug="' + b.slug + '">' +
        '<span class="n">' + b.label + '</span><span class="j">' + b.title + '</span>' +
        '<span class="m">' + b.menit + 'm</span></button></li>';
    }).join('');
    [].forEach.call(l.querySelectorAll('[data-slug]'), function (b) {
      b.addEventListener('click', function () {
        var s = b.getAttribute('data-slug');
        var t = tenger.filter(function (x) { return x.slug === s; })[0];
        bukak(s, pungkasan && pungkasan.slug === s ? pungkasan.hal : (t ? t.hal : 0));
      });
    });
  }

  var audio = document.getElementById('gendhing');
  function gendhing() {
    var g = window.GENDHING || { judul: 'Gendhing', berkas: 'tamaskara.mp3' };
    audio.src = 'audio/' + g.berkas;
    audio.volume = 0;
    [].forEach.call(document.querySelectorAll('[data-judul-gendhing]'), function (e) { e.textContent = g.judul; });
    var ana = true;
    audio.addEventListener('error', function () {
      ana = false;
      AKAR.setAttribute('data-muni', 'false');
      [].forEach.call(document.querySelectorAll('.pm-kahanan'), function (e) { e.textContent = 'Durung ana'; });
    });
    function lukis() {
      var muni = !audio.paused;
      AKAR.setAttribute('data-muni', String(muni));
      [].forEach.call(document.querySelectorAll('.pm-kahanan'), function (e) {
        e.textContent = ana ? (muni ? 'Lagi muni' : 'Mandheg') : 'Durung ana';
      });
    }
    function mundhak() {
      var t = 0, target = setelan.swara / 100;
      var jam = setInterval(function () {
        t += 0.05; audio.volume = Math.min(target, t);
        if (audio.volume >= target - 0.001) clearInterval(jam);
      }, 110);
    }
    function urip() { var p = audio.play(); if (p && p.then) p.then(mundhak).catch(function () {}); }
    audio.addEventListener('play', lukis);
    audio.addEventListener('pause', lukis);
    [].forEach.call(document.querySelectorAll('.gendhing-btn'), function (b) {
      b.addEventListener('click', function () {
        if (audio.paused) { setelan.gendhing = 'urip'; urip(); }
        else { setelan.gendhing = 'mati'; audio.pause(); }
        S.simpen('setelan', setelan); pasangSetelan();
      });
    });
    if (setelan.gendhing === 'urip') {
      urip();
      var sepisan = function () { if (setelan.gendhing === 'urip' && audio.paused) urip(); };
      document.addEventListener('pointerdown', sepisan, { once: true });
      document.addEventListener('keydown', sepisan, { once: true });
    }
    lukis();
  }

  function seret() {
    [].forEach.call(document.querySelectorAll('.seret'), function (el) {
      var dx = 0, dy = 0, x0 = 0, y0 = 0, id = null;
      el.addEventListener('pointerdown', function (e) {
        id = e.pointerId; x0 = e.clientX - dx; y0 = e.clientY - dy;
        el.setPointerCapture(id); el.classList.add('dicekel');
      });
      el.addEventListener('pointermove', function (e) {
        if (id === null || e.pointerId !== id) return;
        dx = e.clientX - x0; dy = e.clientY - y0;
        el.style.setProperty('--dx', dx + 'px');
        el.style.setProperty('--dy', dy + 'px');
      });
      ['pointerup', 'pointercancel'].forEach(function (t) {
        el.addEventListener(t, function () { id = null; el.classList.remove('dicekel'); });
      });
    });
  }


  function pusatLontar() {
    var sec = document.getElementById('v-sampul');
    var isi = document.querySelector('.sampul-isi');
    var meja = document.querySelector('.meja');
    if (!sec || !isi || !meja || sec.hidden) return;
    isi.style.transform = 'none';
    var rs = sec.getBoundingClientRect();
    var ri = isi.getBoundingClientRect();
    var rm = meja.getBoundingClientRect();
    var batas = rs.bottom - 8;
    if (window.matchMedia('(max-width:979px)').matches) {
      var brg = sec.querySelectorAll('.barang');
      for (var i = 0; i < brg.length; i++) {
        var rb = brg[i].getBoundingClientRect();
        if (rb.height > 0 && rb.top > rm.bottom) batas = Math.min(batas, rb.top - 10);
      }
    }
    var naik = Math.min(72, rs.height * 0.12);
    var geser = (rs.top + rs.height / 2) - (rm.top + rm.bottom) / 2 - naik;
    geser = Math.min(geser, batas - ri.bottom);
    if (!(geser > 1)) { isi.style.transform = 'none'; return; }
    isi.style.transform = 'translateY(' + geser.toFixed(1) + 'px)';
  }

  function sakaHash() {
    var h = location.hash.replace(/^#/, '');
    if (!h) { tekan('sampul'); return; }
    if (h === 'pratelan') { gambarPratelan(); tekan('pratelan'); return; }
    var m = h.match(/^waca\/([a-z0-9-]+)(?:\/(\d+))?$/);
    if (m && nomer(m[1]) >= 0) { bukak(m[1], parseInt(m[2] || '0', 10)); return; }
    tekan('sampul');
  }

  document.addEventListener('DOMContentLoaded', function () {
    pasangSetelan();
    gendhing();
    seret();

    var tombolTerus = document.getElementById('s-tenger');
    function lukisTerus() {
      var p = pungkasan || tenger[tenger.length - 1];
      tombolTerus.disabled = !p;
      tombolTerus.querySelector('small').textContent = p ? (p.label.toLowerCase() + ', lembar ' + (p.hal + 1)) : 'durung ana tenger';
    }
    lukisTerus();

    document.getElementById('bukak-lontar').addEventListener('click', function () {
      var l = this; l.classList.add('mbukak');
      setTimeout(function () { l.classList.remove('mbukak'); bukak(DAFTAR[0].slug, 0); }, 480);
    });
    document.getElementById('s-bukak').addEventListener('click', function () { bukak(DAFTAR[0].slug, 0); });
    tombolTerus.addEventListener('click', function () {
      var p = pungkasan || tenger[tenger.length - 1];
      if (p) bukak(p.slug, p.hal);
    });

    [].forEach.call(document.querySelectorAll('[data-menyang]'), function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-menyang');
        if (t === 'pratelan') { gambarPratelan(); location.hash = 'pratelan'; }
        else { location.hash = ''; tekan('sampul'); pusatLontar(); }
      });
    });
    [].forEach.call(document.querySelectorAll('.tenger-btn'), function (b) { b.addEventListener('click', balikTenger); });
    document.getElementById('w-maju').addEventListener('click', function () { maju(1); });
    document.getElementById('w-mundur').addEventListener('click', function () { maju(-1); });

    var jendhela = document.getElementById('setelan'), tirai = document.getElementById('tirai');
    function bukaSetelan(ya) { jendhela.hidden = !ya; tirai.hidden = !ya; }
    [].forEach.call(document.querySelectorAll('[data-buka="setelan"]'), function (b) {
      b.addEventListener('click', function () { bukaSetelan(true); });
    });
    document.getElementById('set-tutup').addEventListener('click', function () { bukaSetelan(false); });
    tirai.addEventListener('click', function () { bukaSetelan(false); });
    [].forEach.call(document.querySelectorAll('.pilihan'), function (g) {
      g.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        var k = g.getAttribute('data-kunci');
        setelan[k] = b.getAttribute('data-v');
        S.simpen('setelan', setelan); pasangSetelan();
        if (k === 'gendhing') { if (setelan.gendhing === 'mati') audio.pause(); else audio.play().catch(function () {}); }
        if (babKini) { var h = halKini; pecah(); lungaHal(Math.min(h, pecahan.length - 1), true); }
      });
    });
    document.getElementById('swara').addEventListener('input', function () {
      setelan.swara = parseInt(this.value, 10); audio.volume = setelan.swara / 100; S.simpen('setelan', setelan);
    });
    document.getElementById('busak-tenger').addEventListener('click', function () {
      tenger = []; S.simpen('tenger', tenger);
      if (babKini) tandhaTenger();
      unjuk('Kabeh tenger wis dibusak.');
    });

    document.addEventListener('keydown', function (e) {
      if (saiki !== 'waca' || e.metaKey || e.ctrlKey || !jendhela.hidden) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); maju(1); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); maju(-1); }
      if (e.key.toLowerCase() === 't') balikTenger();
    });

    var sx = 0, sy = 0;
    document.getElementById('rangkep').addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
    document.getElementById('rangkep').addEventListener('pointerup', function (e) {
      if (setelan.mode !== 'lembar') return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 70 && Math.abs(dy) < 60) maju(dx < 0 ? 1 : -1);
    });

    var jamUkur;
    window.addEventListener('resize', function () {
      pusatLontar();
      var vw = document.getElementById('v-waca');
      if (!babKini || !vw || vw.hidden) return;
      clearTimeout(jamUkur);
      jamUkur = setTimeout(function () { var h = halKini; pecah(); lungaHal(Math.min(h, pecahan.length - 1), true); }, 220);
    });

    window.addEventListener('hashchange', sakaHash);
    sakaHash();
    pusatLontar();
    requestAnimationFrame(pusatLontar);
    window.addEventListener('load', pusatLontar);
    setTimeout(pusatLontar, 400);
  });
})();
