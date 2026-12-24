(() => {
  'use strict';
  const C = window.CONFIG, T = C.tulisan, BAB = window.BAB, BUKTI = window.BUKTI, LOKASI = window.LOKASI, PETA = window.PETA, WAYANG = window.WAYANG, SINENGKER = window.SINENGKER;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const babOf = Object.fromEntries(BAB.map((b, i) => [b.slug, Object.assign(b, { i })]));
  const naskah = {};
  const ikon = n => `<svg class="ikon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const polos = h => h.replace(/<[^>]+>/g, '');
  const cekak = (h, n) => { const t = polos(h); return t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n)) + ' …'; };

  const kosong = () => ({ akhir: null, maju: {}, tenger: [], sinengker: [], anyar: [], setel: { ...C.setelan } });
  let K = kosong();
  try {
    const s = JSON.parse(localStorage.getItem(C.simpanan));
    if (s) K = { ...K, ...s, setel: { ...K.setel, ...s.setel } };
  } catch (e) {}
  let tundha = 0;
  const tulis = () => { clearTimeout(tundha); tundha = 0; try { localStorage.setItem(C.simpanan, JSON.stringify(K)); } catch (e) {} };
  const simpen = () => { if (!tundha) tundha = setTimeout(tulis, 250); };
  addEventListener('pagehide', tulis);
  document.addEventListener('visibilitychange', () => { if (document.hidden) tulis(); });

  const alon = matchMedia('(prefers-reduced-motion: reduce)');
  const tenang = () => K.setel.tenang || alon.matches;
  const hp = () => innerWidth < 860;

  const lokasiIng = (slug, p) => { let l = babOf[slug].adegan[0][1]; for (const [q, x] of babOf[slug].adegan) if (q <= p) l = x; return l; };
  const maju = slug => K.maju[slug] ?? -1;
  const persen = slug => clamp((maju(slug) + 1) / babOf[slug].paragraf, 0, 1);
  const buktiKetemu = b => maju(b.bab) >= b.paragraf;
  const tekan = ([bab, paragraf]) => maju(bab) >= paragraf;
  const wayangKetemu = w => tekan(w.muncul) || w.terungkap.some(tekan);
  const lokasiKetemu = id => BAB.some(b => b.adegan.some(([p, l]) => l === id && maju(b.slug) >= p));
  const kabehPersen = () => { let a = 0, t = 0; for (const b of BAB) { a += persen(b.slug) * b.menit; t += b.menit; } return a / t; };
  const angka = x => x > 0 && x < 0.01 ? '1%' : Math.floor(x * 100) + '%';

  window.NASKAH = (slug, isi) => { naskah[slug] = isi; };
  const muat = slug => naskah[slug] ? Promise.resolve(naskah[slug]) : new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = C.folderNaskah + slug + '.js?v=' + C.versi;
    s.onload = () => { s.remove(); ok(naskah[slug]); };
    s.onerror = () => { s.remove(); no(new Error(slug)); };
    document.head.append(s);
  });

  const Swara = (() => {
    let ctx, induk, riuh, lapis = {}, musik, kini = 'wengi', timer = 0, urip = false, fade = 0;
    const node = (t, o = {}) => { const n = ctx['create' + t](); for (const k in o) n[k] instanceof AudioParam ? n[k].value = o[k] : n[k] = o[k]; return n; };
    const derau = det => {
      const b = ctx.createBuffer(1, ctx.sampleRate * det, ctx.sampleRate), d = b.getChannelData(0);
      let l = 0;
      for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = (l + 0.02 * w) / 1.02; d[i] = w * 0.35 + l * 2.2; }
      return b;
    };
    const muter = (...chain) => { const s = node('BufferSource', { buffer: riuh, loop: true }); s.start(0, Math.random() * 3); return chain.reduce((a, b) => (a.connect(b), b), s); };
    const siap = () => {
      if (ctx) return;
      const A = window.AudioContext || window.webkitAudioContext;
      musik = new Audio(C.musik);
      musik.loop = true;
      musik.volume = 0;
      if (!A) return;
      ctx = new A();
      induk = node('Gain', { gain: 1 });
      induk.connect(ctx.destination);
      riuh = derau(4);
      for (const n of ['angin', 'geni', 'jangkrik', 'banyu', 'pati', 'udan']) { lapis[n] = node('Gain', { gain: 0 }); lapis[n].connect(induk); }
      const a = node('BiquadFilter', { type: 'bandpass', frequency: 380, Q: 0.7 }), ag = node('Gain', { gain: 0.5 });
      muter(a, ag, lapis.angin);
      const lfo = node('Oscillator', { frequency: 0.09 }), lg = node('Gain', { gain: 190 });
      lfo.connect(lg); lg.connect(a.frequency); lfo.start();
      muter(node('BiquadFilter', { type: 'lowpass', frequency: 240 }), node('Gain', { gain: 0.35 }), lapis.geni);
      for (const [f, r] of [[4150, 19], [4720, 23]]) {
        const o = node('Oscillator', { frequency: f }), g = node('Gain', { gain: 0 }), m = node('Oscillator', { type: 'square', frequency: r }), mg = node('Gain', { gain: 0.012 }), s = node('Oscillator', { frequency: r / 40 }), sg = node('Gain', { gain: 0.5 }), sh = node('Gain', { gain: 0.5 });
        m.connect(mg); mg.connect(g.gain); s.connect(sg); sg.connect(sh.gain);
        o.connect(g); g.connect(sh); sh.connect(lapis.jangkrik);
        o.start(); m.start(); s.start();
      }
      muter(node('BiquadFilter', { type: 'lowpass', frequency: 620 }), node('Gain', { gain: 0.3 }), lapis.banyu);
      for (const [f, v] of [[55, 0.16], [55.4, 0.14], [82.6, 0.07], [110.3, 0.04]]) { const o = node('Oscillator', { frequency: f }), g = node('Gain', { gain: v }); o.connect(g); g.connect(lapis.pati); o.start(); }
      muter(node('BiquadFilter', { type: 'bandpass', frequency: 700, Q: 5 }), node('Gain', { gain: 0.12 }), lapis.pati);
      muter(node('BiquadFilter', { type: 'highpass', frequency: 900 }), node('BiquadFilter', { type: 'lowpass', frequency: 7000 }), node('Gain', { gain: 0.32 }), lapis.udan);
      muter(node('BiquadFilter', { type: 'lowpass', frequency: 300 }), node('Gain', { gain: 0.3 }), lapis.udan);
    };
    const cuwil = (dest, f0, f1, dur, vol, q = 1, tipe = 'bandpass') => {
      const t = ctx.currentTime, s = node('BufferSource', { buffer: riuh }), b = node('BiquadFilter', { type: tipe, Q: q }), g = node('Gain');
      b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(b); b.connect(g); g.connect(dest); s.start(t, Math.random() * 3); s.stop(t + dur + 0.05);
    };
    const nada = (dest, f, vol, dur, tunggu = 0) => {
      const t = ctx.currentTime + tunggu;
      for (const [k, v] of [[1, 1], [2.76, 0.32], [5.4, 0.12]]) {
        const o = node('Oscillator', { frequency: f * k }), g = node('Gain');
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / k ** 0.5);
        o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.1);
      }
    };
    const detak = () => {
      clearTimeout(timer);
      if (!urip || !ctx) return;
      const s = C.swara[kini] || {};
      if (s.geni && Math.random() < 0.7) cuwil(lapis.geni, 1800 + Math.random() * 3000, 900, 0.03 + Math.random() * 0.03, 0.35 + Math.random() * 0.4, 2);
      if (s.banyu && Math.random() < 0.12) { const o = node('Oscillator'), g = node('Gain'), t = ctx.currentTime, f = 700 + Math.random() * 900; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.09); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(g); g.connect(lapis.banyu); o.start(); o.stop(t + 0.2); }
      if (!K.setel.musik && Math.random() < 0.02) nada(lapis.pati.gain.value > 0.05 ? lapis.pati : induk, 146.8 * [1, 1.09, 1.22, 1.5, 1.6, 2][Math.random() * 6 | 0], 0.03 * K.setel.swasana / 100, 5);
      timer = setTimeout(detak, 120 + Math.random() * 260);
    };
    const muluk = target => {
      cancelAnimationFrame(fade);
      const langkah = () => {
        const d = target - musik.volume;
        if (Math.abs(d) < 0.006) { musik.volume = target; if (!target) musik.pause(); return; }
        musik.volume = clamp(musik.volume + Math.sign(d) * 0.005, 0, 1);
        fade = requestAnimationFrame(langkah);
      };
      if (target && musik.paused) musik.play().catch(() => {});
      langkah();
    };
    const terap = () => {
      if (!urip) return;
      const s = C.swara[kini] || {}, m = K.setel.meneng || document.hidden ? 0 : 1;
      if (ctx) {
        for (const n in lapis) lapis[n].gain.setTargetAtTime((n === 'udan' ? K.setel.udan / 100 : (s[n] || 0) * K.setel.swasana / 100) * m, ctx.currentTime, 1.1);
      }
      muluk(m * K.setel.musik / 100 * (s.musik ?? 1) * 0.8);
    };
    const uripna = () => { if (urip) { if (ctx && ctx.state === 'suspended') ctx.resume(); return; } siap(); urip = true; if (ctx) ctx.resume(); terap(); detak(); };
    for (const e of ['pointerup', 'keydown']) addEventListener(e, uripna, { capture: true });
    document.addEventListener('visibilitychange', terap);
    const efek = n => {
      if (!ctx || !urip || K.setel.meneng || !K.setel.efek) return;
      const v = K.setel.efek / 100;
      if (n === 'kertas') { cuwil(induk, 900, 3800, 0.34, 0.5 * v, 0.8); cuwil(induk, 2600, 700, 0.2, 0.25 * v, 0.6); }
      if (n === 'tik') { cuwil(induk, 2400 + Math.random() * 700, 1300, 0.028, 0.55 * v, 1.6); }
      if (n === 'ketemu') { nada(induk, 293.7, 0.1 * v, 2.6); nada(induk, 440, 0.08 * v, 3, 0.16); }
      if (n === 'bukak') { nada(induk, 220, 0.09 * v, 2.6); nada(induk, 330, 0.08 * v, 2.8, 0.14); nada(induk, 440, 0.08 * v, 3.4, 0.28); }
      if (n === 'klik') cuwil(induk, 1500, 700, 0.045, 0.3 * v, 2);
    };
    return { terap, efek, swasana: s => { if (s !== kini) { kini = s; terap(); } }, get urip() { return urip; } };
  })();

  const Latar = (() => {
    const g = $$('#latar .gambar'), kanvas = $('#lebu'), x = kanvas.getContext('2d');
    let i = 0, src = '', jinis = 'bara', P = [], W = 0, H = 0, akhir = 0;
    const gawe = awal => {
      const t = jinis;
      const p = { x: Math.random() * W, y: awal ? Math.random() * H : t === 'bara' ? H + 10 : -10, r: 0.6 + Math.random() * 1.8, vx: (Math.random() - 0.5) * 0.3, vy: 0, a: Math.random() * 6.28, s: 0.4 + Math.random() };
      p.vy = t === 'bara' ? -(0.3 + Math.random() * 0.9) : t === 'kembang' ? 0.25 + Math.random() * 0.5 : t === 'udan' ? 11 + Math.random() * 7 : (Math.random() - 0.5) * 0.2;
      if (t === 'kembang') p.r = 2 + Math.random() * 3.5;
      if (t === 'udan') { p.y = awal ? p.y : -40; p.x = Math.random() * (W + 200) - 50; }
      return p;
    };
    const isi = () => { P = Array.from({ length: Math.round((jinis === 'udan' ? 0.09 : 0.034) * Math.sqrt(W * H)) }, () => gawe(true)); };
    const ukur = () => { W = kanvas.width = innerWidth; H = kanvas.height = innerHeight; isi(); };
    const gambar = t => {
      requestAnimationFrame(gambar);
      if (t - akhir < 30 || document.hidden) return;
      akhir = t;
      x.clearRect(0, 0, W, H);
      if (tenang()) return;
      for (let k = 0; k < P.length; k++) {
        const p = P[k];
        p.a += 0.02 * p.s; p.x += p.vx + Math.sin(p.a) * 0.25; p.y += p.vy;
        if (p.y < -50 || p.y > H + 30 || p.x < -60 || p.x > W + 160) { P[k] = gawe(false); continue; }
        if (jinis === 'udan') { x.strokeStyle = 'rgba(190,205,220,.22)'; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - 3, p.y + p.vy * 1.6); x.stroke(); p.x -= 1.6; continue; }
        const k2 = 0.5 + 0.5 * Math.sin(p.a * 2.3);
        if (jinis === 'kembang') { x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = `rgba(226,236,240,${0.18 + 0.25 * k2})`; x.beginPath(); x.ellipse(0, 0, p.r, p.r * (0.3 + 0.5 * k2), 0, 0, 6.3); x.fill(); x.restore(); continue; }
        x.fillStyle = jinis === 'bara' ? `rgba(255,${140 + 60 * k2 | 0},70,${0.15 + 0.5 * k2})` : jinis === 'kunang' ? `rgba(214,226,150,${0.45 * k2 * k2})` : `rgba(230,205,170,${0.1 + 0.16 * k2})`;
        x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.3); x.fill();
      }
    };
    addEventListener('resize', ukur);
    ukur();
    requestAnimationFrame(gambar);
    const lebu = r => { const j = K.setel.udan > 0 ? 'udan' : (C.rona[r] || {}).lebu || 'bara'; if (j !== jinis) { jinis = j; isi(); } };
    let ronaKini = '';
    const set = (gbr, rona) => {
      ronaKini = rona;
      document.documentElement.style.setProperty('--rona', (C.rona[rona] || {}).warna || '#a8783c');
      lebu(rona);
      if (gbr === src) return;
      src = gbr;
      const im = new Image();
      im.onload = () => { if (src !== gbr) return; i ^= 1; g[i].style.backgroundImage = `url("${gbr}")`; g[i].classList.add('katon'); g[i ^ 1].classList.remove('katon'); };
      im.src = gbr;
    };
    return { set, segar: () => lebu(ronaKini), lokasi: id => { const l = LOKASI[id]; set(l.gambar, l.rona); Swara.swasana(l.swara); } };
  })();

  const terapSetelan = () => {
    const d = document.documentElement;
    d.dataset.tema = K.setel.tema;
    d.dataset.tenang = tenang() ? '1' : '';
    d.style.setProperty('--fs', K.setel.ukuran + 'px');
    Swara.terap();
    Latar.segar();
    segarSwara();
  };
  const segarSwara = () => $$('[data-swara]').forEach(b => { b.innerHTML = ikon(K.setel.meneng ? 'bisu' : 'swara'); b.setAttribute('aria-pressed', !K.setel.meneng); });
  const tombolSwara = () => `<button class="ik" data-swara aria-label="${T.swara}">${ikon('swara')}</button>`;
  document.addEventListener('click', e => {
    if (e.target.closest('[data-swara]')) { K.setel.meneng = !K.setel.meneng; tulis(); terapSetelan(); }
    const m = e.target.closest('[data-menyang]');
    if (m) { Swara.efek('klik'); menyang(m.dataset.menyang); }
  });

  const menyang = h => { if ('#' + h === location.hash || (!h && !location.hash)) rute(); else location.hash = h; };

  const temu = (slug, p) => {
    const b = maju(slug);
    if (p <= b) return;
    K.maju[slug] = Math.min(p, babOf[slug].paragraf - 1);
    const anyar = BUKTI.filter(x => x.bab === slug && x.paragraf > b && x.paragraf <= p);
    for (const x of anyar) { if (!K.anyar.includes(x.id)) K.anyar.push(x.id); Maca.kabar(x); }
    simpen();
  };

  const Maca = (() => {
    const el = $('#v-maca');
    let slug = '', P = [], pos = 0, mode = '', ruang, buka = 0, antri = [], kabarTimer = 0, M = null, awalMelu = false, nganti = 0, kertuTimer = 0;
    const tempel = (t, k) => { const x = t.startsWith('<em>') ? -1 : t.lastIndexOf('<em>'); return x < 0 ? `<span class="${k}-tempel">${t}</span>` : `${t.slice(0, x)}<em class="${k}-tempel">${t.slice(x + 4)}`; };
    const jinis = i => ['kertas', 'lontar', 'nisan'].find(k => (babOf[slug][k] || []).includes(i));
    const html = (i, kelas = '') => { const k = jinis(i); return `<p data-p="${i}"${kelas || !i ? ` class="${kelas}${!i ? ' wiwitan' : ''}"` : ''}>${k ? tempel(P[i], k) : P[i]}</p>`; };
    const gambarAdegan = () => { const wis = new Set([babOf[slug].adegan[0][1]]), r = {}; for (const [p, l] of babOf[slug].adegan) if (!wis.has(l)) { wis.add(l); r[p] = l; } return r; };
    const figur = (l, k = '') => `<figure class="adegan${k}"><button data-gambar="${l}" aria-label="${LOKASI[l].nama}"><img src="${LOKASI[l].gambar}" alt="${LOKASI[l].nama}" width="1280" height="720"></button></figure>`;
    const pambuka = () => { const b = babOf[slug]; return `<header class="pambuka">${figur(b.adegan[0][1], ' tajuk')}<p class="label">${b.label}</p><h2>${b.judul}</h2><i class="hias"></i></header>`; };
    const pungkas = () => { const n = BAB[babOf[slug].i + 1]; return `<footer class="pungkas"><i class="hias"></i>${n ? `<button class="tbl" data-menyang="maca/${n.slug}/0"><small>${T.sabanjure}</small>${n.judul}</button>` : `<p class="tamat">${T.pungkasan}</p>`}</footer>`; };
    const isiBab = () => { const f = gambarAdegan(); return pambuka() + P.map((_, i) => (f[i] ? figur(f[i]) : '') + html(i)).join('') + pungkas(); };

    const tandhani = (p, sing = p) => {
      pos = p;
      K.akhir = { slug, p };
      temu(slug, sing);
      Latar.lokasi(lokasiIng(slug, sing));
      const ada = K.tenger.some(t => t.slug === slug && t.p === p);
      $('[data-tenger]', el).classList.toggle('urip', ada);
      $('[data-tenger]', el).setAttribute('aria-pressed', ada);
      simpen();
    };
    const lintasan = (x, teks) => { $('.lintasan i', el).style.width = clamp(x, 0, 1) * 100 + '%'; $('.nomer', el).textContent = teks; $('.lintasan', el).setAttribute('aria-valuenow', Math.round(x * 100)); };

    const Lontar = () => {
      let cw, ch, step, jml = 1, h = 0, loro, peta = [], muter = null, induk;
      const jarak = 64;
      ruang.innerHTML = '<div class="lontar"><div class="tumpukan"></div><i class="tali"></i><i class="bingkai"></i></div>';
      const lontar = $('.lontar', ruang), tumpukan = $('.tumpukan', lontar);
      const hal = n => {
        const d = document.createElement('div'), k = document.createElement('div');
        d.className = 'hal';
        k.className = 'kaca';
        d.append(k);
        if (n < 0 || n >= jml) return d;
        const isi = induk.cloneNode(true);
        isi.style.transform = `translateX(${-n * step}px)`;
        k.append(isi);
        const a = document.createElement('div'), c = document.createElement('div');
        a.className = 'sirah'; a.textContent = n ? (n % 2 ? babOf[slug].judul : C.judul) : '';
        c.className = 'sikil'; c.textContent = n + 1;
        d.append(a, c);
        if (!n) d.append($('.tajuk', induk).cloneNode(true));
        return d;
      };
      const rontal = n => {
        const d = document.createElement('div');
        d.className = 'rontal';
        d.append(hal(n));
        if (loro) d.append(hal(n + 1));
        return d;
      };
      const lebar = () => loro ? 2 : 1;
      const pasang = () => tumpukan.replaceChildren(rontal(h));
      const lapor = () => {
        const z = h + lebar() - 1;
        let a = peta.findIndex(x => x >= h && x <= z), b = 0;
        for (let i = 0; i < peta.length; i++) if (peta[i] <= z) b = i;
        if (a < 0) a = b;
        if (z >= jml - 1) b = P.length - 1;
        tandhani(a, b);
        lintasan(jml > lebar() ? h / (jml - lebar()) : 1, `${Math.min(z + 1, jml)} / ${jml}`);
      };
      const susun = p => {
        const s = getComputedStyle(ruang);
        const aw = ruang.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), ah = ruang.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom);
        loro = aw > 780 && aw / ah > 1.12;
        const gb = loro && ah > 460 ? 62 : 34, tp = Math.round(gb * 0.57);
        const hh = Math.floor(ah - tp * 2), hw = Math.floor(loro ? Math.min((aw - tp * 2) / 2, hh * 1.15, 680) : Math.min(aw - tp * 2, 640));
        const px = Math.round(hw < 430 ? hw * 0.066 : clamp(hw * 0.1, 18, 62)), pt = hh < 520 ? 32 : 46;
        const lh = Math.round(K.setel.ukuran * 1.62);
        cw = hw - px * 2;
        ch = Math.floor((hh - pt * 2) / lh) * lh;
        step = cw + jarak;
        for (const [k, v] of [['--hw', hw], ['--hh', hh], ['--gb', gb], ['--tp', tp], ['--px', px], ['--pt', Math.floor((hh - ch) / 2)], ['--cw', cw], ['--ch', ch], ['--lh', lh], ['--jarak', jarak]]) lontar.style.setProperty(k, v + 'px');
        lontar.classList.toggle('loro', loro);
        lontar.style.setProperty('--tj', Math.round(Math.min(hw * 0.62, hh * (hh < 340 ? 0.36 : hh < 480 ? 0.38 : 0.46))) + 'px');
        lontar.classList.toggle('cendhek', hh < 480);
        lontar.classList.toggle('cepak', hh < 340);
        induk = document.createElement('div');
        induk.className = 'isi';
        induk.innerHTML = isiBab();
        const uji = document.createElement('div');
        uji.className = 'kaca uji';
        uji.append(induk);
        tumpukan.replaceChildren(uji);
        const r0 = uji.getBoundingClientRect(), b0 = r0.left, skala = r0.width / cw || 1;
        jml = Math.max(1, Math.round((induk.scrollWidth + jarak) / step));
        peta = $$('[data-p]', induk).map(x => Math.round((x.getClientRects()[0].left - b0) / skala / step));
        induk.remove();
        h = p === 0 ? 0 : p >= P.length ? jml - 1 : peta[p] || 0;
        if (loro) h -= h % 2;
        pasang();
        lapor();
      };
      const rampungna = () => { if (muter) { muter.cancel(); muter = null; pasang(); } };
      const pindhah = t => {
        rampungna();
        t = clamp(t, 0, jml - 1);
        if (loro) t -= t % 2;
        if (t === h) return;
        const terus = t > h, lawas = h;
        h = t;
        if (tenang()) { pasang(); lapor(); return; }
        Swara.efek('kertas');
        const ndhuwur = rontal(terus ? lawas : t);
        tumpukan.replaceChildren(rontal(terus ? t : lawas), ndhuwur);
        const k = [{ transform: 'rotateX(0deg)', opacity: 1 }, { transform: 'rotateX(58deg) translateY(-7%)', opacity: 1, offset: 0.62 }, { transform: 'rotateX(96deg) translateY(-14%)', opacity: 0 }];
        const anim = ndhuwur.animate(k, { duration: 560, easing: 'cubic-bezier(.4,.05,.4,1)', fill: 'both', direction: terus ? 'normal' : 'reverse' });
        muter = anim;
        anim.onfinish = () => { if (muter === anim) { muter = null; pasang(); } };
        lapor();
      };
      susun(pos);
      return {
        maju: () => h + lebar() >= jml ? babLiyane(1) : pindhah(h + lebar()),
        mundur: () => h <= 0 ? babLiyane(-1) : pindhah(h - lebar()),
        lompat: x => pindhah(Math.round(x * (jml - 1))),
        ukur: () => { rampungna(); susun(pos); },
        bubar: rampungna,
        klik: e => { if (e.target.closest('button,a')) return; const r = lontar.getBoundingClientRect(); e.clientX > r.left + r.width / 2 ? M.maju() : M.mundur(); }
      };
    };

    const Gulung = () => {
      ruang.innerHTML = `<div class="gulung" tabindex="0"><article class="isi kertas">${isiBab()}</article></div><i class="bingkai"></i>`;
      const g = $('.gulung', ruang);
      let ps = $$('[data-p]', g), tick = 0;
      const deleng = () => {
        tick = 0;
        const r = g.getBoundingClientRect(), garis = r.top + r.height * 0.72;
        let a = 0, b = 0, lo = 0, hi = ps.length - 1;
        while (lo <= hi) { const m = (lo + hi) >> 1; if (ps[m].getBoundingClientRect().top <= garis) { b = m; lo = m + 1; } else hi = m - 1; }
        a = b;
        while (a > 0 && ps[a - 1].getBoundingClientRect().bottom > r.top + 30) a--;
        const max = g.scrollHeight - g.clientHeight, x = max > 0 ? g.scrollTop / max : 1;
        if (x > 0.995) b = P.length - 1;
        tandhani(g.scrollTop < 40 ? 0 : a, g.scrollTop < 5 ? Math.min(b, 1) : b);
        lintasan(x, angka(x));
      };
      const turu = () => { if (!tick) tick = requestAnimationFrame(deleng); };
      const menyangP = p => { g.scrollTop = p > 0 ? ps[Math.min(p, ps.length - 1)].offsetTop - 28 : 0; };
      menyangP(pos);
      g.addEventListener('scroll', turu, { passive: true });
      deleng();
      const gulir = d => g.scrollBy({ top: d * g.clientHeight * 0.85, behavior: tenang() ? 'auto' : 'smooth' });
      return {
        maju: () => g.scrollTop + g.clientHeight >= g.scrollHeight - 4 ? babLiyane(1) : gulir(1),
        mundur: () => g.scrollTop <= 2 ? babLiyane(-1) : gulir(-1),
        lompat: x => { g.scrollTop = x * (g.scrollHeight - g.clientHeight); },
        ukur: () => { const p = pos; menyangP(p); deleng(); },
        bubar: () => cancelAnimationFrame(tick)
      };
    };

    const Ketik = () => {
      ruang.innerHTML = `<div class="ketik"><article class="isi kertas"></article><i class="bingkai"></i><button class="tbl mlaku" aria-pressed="false">${ikon('mlaku')}<span>${T.mlaku}</span></button></div>`;
      const w = $('article', ruang), f = gambarAdegan(), auto = $('.mlaku', ruang);
      let i = pos, raf = 0, tunggu = 0, nulis = null, oto = false;
      const ngisor = () => { w.scrollTop = w.scrollHeight; };
      const wadah = n => { const t = document.createElement('div'); t.innerHTML = (n === 0 ? pambuka() : f[n] ? figur(f[n]) : '') + html(n); return [...t.childNodes]; };
      const entek = () => { cancelAnimationFrame(raf); if (nulis) { nulis.forEach(([n, s]) => { n.data = s; }); nulis = null; $$('.kalam', w).forEach(x => x.classList.remove('kalam')); ngisor(); } clearTimeout(tunggu); if (i >= P.length - 1 && !$('.pungkas', w)) { w.insertAdjacentHTML('beforeend', pungkas()); ngisor(); } else if (oto && i < P.length - 1) tunggu = setTimeout(() => mulai(i + 1), 700 + polos(P[i]).length * 6); };
      const mulai = n => {
        i = n;
        const els = wadah(n), p = els[els.length - 1];
        w.append(...els);
        while (w.childElementCount > 60) w.firstElementChild.remove();
        tandhani(i);
        lintasan(P.length > 1 ? i / (P.length - 1) : 1, `${i + 1} / ${P.length}`);
        const jalan = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), t = [];
        while (jalan.nextNode()) t.push([jalan.currentNode, jalan.currentNode.data]);
        if (tenang()) { nulis = null; ngisor(); entek(); return; }
        t.forEach(([x]) => { x.data = ''; });
        p.classList.add('kalam');
        nulis = t;
        let a = 0, b = 0, tik = 0, sadurunge = performance.now(), sisa = 0;
        const cps = [18, 32, 52, 85, 150][K.setel.cepet - 1] || 52;
        const langkah = now => {
          if (now < nganti) { sadurunge = now; raf = requestAnimationFrame(langkah); return; }
          sisa += Math.min(100, now - sadurunge) / 1000 * cps; sadurunge = now;
          let k = Math.floor(sisa); sisa -= k;
          while (k-- > 0 && a < t.length) { b++; t[a][0].data = t[a][1].slice(0, b); if (b >= t[a][1].length) { a++; b = 0; } if (++tik % 3 === 0) Swara.efek('tik'); }
          ngisor();
          if (a >= t.length) entek(); else raf = requestAnimationFrame(langkah);
        };
        raf = requestAnimationFrame(langkah);
      };
      const wiwit = p => { cancelAnimationFrame(raf); clearTimeout(tunggu); nulis = null; w.replaceChildren(); for (let k = Math.max(0, p - 5); k < p; k++) w.append(...wadah(k)); mulai(p); };
      wiwit(clamp(i, 0, P.length - 1));
      auto.addEventListener('click', () => { oto = !oto; auto.setAttribute('aria-pressed', oto); clearTimeout(tunggu); if (oto && !nulis) i < P.length - 1 ? mulai(i + 1) : 0; });
      return {
        maju: () => { clearTimeout(tunggu); if (nulis) entek(); else if (i < P.length - 1) mulai(i + 1); else babLiyane(1); },
        mundur: () => i > 0 ? wiwit(i - 1) : babLiyane(-1),
        lompat: x => wiwit(Math.round(x * (P.length - 1))),
        ukur: ngisor,
        bubar: () => { cancelAnimationFrame(raf); clearTimeout(tunggu); },
        klik: e => { if (!e.target.closest('button,a')) M.maju(); }
      };
    };

    const babLiyane = d => { const n = BAB[babOf[slug].i + d]; if (n) menyang(`maca/${n.slug}/${d > 0 ? 0 : 'pungkas'}`); };
    const pasangMode = () => {
      if (M) M.bubar();
      mode = T.mode[K.setel.mode] ? K.setel.mode : C.setelan.mode;
      K.setel.mode = mode;
      el.dataset.mode = mode;
      M = ({ lontar: Lontar, gulung: Gulung, ketik: Ketik }[mode])();
      const b = $('[data-mode]', el);
      b.innerHTML = ikon(mode) + `<span>${T.mode[mode]}</span>`;
    };
    const rangka = () => {
      el.innerHTML = `<header class="hud">
        <button class="ik" data-menyang="" aria-label="${T.omah}">${ikon('omah')}</button>
        <div class="papan" aria-live="polite"><button class="judul" data-menyang="bab"><small></small><b></b></button><button class="kabar" hidden></button></div>
        <button class="ik" data-tenger aria-label="${T.tenger}">${ikon('tenger')}</button>${tombolSwara()}
      </header>
      <nav class="alat"><button data-mode></button>${['bab', 'peta', 'peti', 'wayang', 'setelan'].map(n => `<button data-menyang="${n}">${ikon(n)}<span>${T[n]}</span></button>`).join('')}</nav>
      <div class="ruang"></div>
      <footer class="dalan"><button class="ik" data-mundur aria-label="‹">${ikon('kiwa')}</button><div class="lintasan" role="slider" tabindex="0" aria-label="${T.bab}" aria-valuemin="0" aria-valuemax="100"><i></i></div><span class="nomer"></span><button class="ik" data-maju aria-label="›">${ikon('tengen')}</button></footer>`;
      ruang = $('.ruang', el);
      $('[data-mundur]', el).onclick = () => M.mundur();
      $('[data-maju]', el).onclick = () => M.maju();
      $('[data-mode]', el).onclick = () => { const u = Object.keys(T.mode); K.setel.mode = u[(u.indexOf(mode) + 1) % u.length]; tulis(); Swara.efek('klik'); pasangMode(); };
      $('[data-tenger]', el).onclick = () => { const i = K.tenger.findIndex(t => t.slug === slug && t.p === pos); i < 0 ? K.tenger.push({ slug, p: pos, cuplikan: cekak(P[pos], 110) }) : K.tenger.splice(i, 1); tulis(); Swara.efek('klik'); tandhani(pos, Math.max(pos, maju(slug) < 0 ? 0 : pos)); };
      const l = $('.lintasan', el);
      l.onclick = e => { const r = l.getBoundingClientRect(); M.lompat(clamp((e.clientX - r.left) / r.width, 0, 1)); };
      let sx = 0, sy = 0, geser = false;
      ruang.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; geser = false; });
      ruang.addEventListener('pointerup', e => { const dx = e.clientX - sx; if (mode === 'lontar' && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - sy) * 1.4 && !String(getSelection())) { geser = true; dx < 0 ? M.maju() : M.mundur(); } });
      ruang.addEventListener('click', e => {
        if (geser) { geser = false; e.preventDefault(); e.stopPropagation(); return; }
        const g = e.target.closest('[data-gambar]');
        if (g) { const x = LOKASI[g.dataset.gambar]; bukakGambar(x.gambar, ''); return; }
        if (String(getSelection())) return;
        if (M.klik) M.klik(e);
      });
    };
    addEventListener('keydown', e => {
      if (el.hidden || $('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target.closest('.lintasan') && /^Arrow/.test(e.key)) { e.preventDefault(); }
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); M && M.maju(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); M && M.mundur(); }
      else if (e.key === ' ' && mode !== 'gulung' && !e.target.closest('button')) { e.preventDefault(); M && M.maju(); }
    });
    let ut = 0, uw = 0, uh = 0;
    addEventListener('resize', () => { clearTimeout(ut); ut = setTimeout(() => { if (!el.hidden && M && (uw !== innerWidth || uh !== innerHeight)) { uw = innerWidth; uh = innerHeight; M.ukur(); } }, 160); });

    const kertu = () => {
      const b = babOf[slug], d = document.createElement('div'), g = new Image(), id = buka;
      d.className = 'kertu-bab';
      d.setAttribute('role', 'status');
      d.innerHTML = `<div class="kertu"><div class="kertu-isi"><p class="label">${b.label}</p><h2>${b.judul}</h2><i class="hias"></i><p>${b.menit} ${T.menit}</p></div><i class="bingkai"></i></div>`;
      g.alt = '';
      g.src = LOKASI[b.gambar].gambar;
      $('.kertu-isi', d).prepend(g);
      nganti = performance.now() + 4000;
      el.append(d);
      Promise.race([g.decode().catch(() => {}), new Promise(o => setTimeout(o, 900))]).then(() => {
        if (id !== buka) return;
        d.classList.add('metu');
        Swara.efek('kertas');
        nganti = performance.now() + 2700;
        kertuTimer = setTimeout(() => d.replaceWith(), 3000);
      });
    };
    const kabarMetu = () => {
      const k = $('.kabar', el), j = $('.judul', el);
      if (!k) return;
      if (performance.now() < nganti) { kabarTimer = setTimeout(kabarMetu, 250); return; }
      const b = antri.shift();
      if (!b) { k.hidden = true; j.hidden = false; kabarTimer = 0; return; }
      k.innerHTML = `<img src="${b.gambar}" alt=""><span><small>${T.ketemu}</small><b>${b.nama}</b></span>`;
      k.onclick = () => bukakGambar(b.gambar, b.nama, b.isi);
      k.hidden = false; j.hidden = true;
      Swara.efek('ketemu');
      kabarTimer = setTimeout(kabarMetu, 5200);
    };
    return {
      kabar: b => { antri.push(b); if (!kabarTimer) kabarTimer = setTimeout(kabarMetu, 350); },
      mbukak: async (s, p) => {
        const id = ++buka;
        const aksara = Promise.all(['500 19px Lora', 'italic 19px Lora', '600 30px "Cormorant Garamond"'].map(f => document.fonts.load(f))).catch(() => {});
        try { await muat(s); } catch (e) { if (id === buka) menyang('bab'); return; }
        await aksara;
        if (id !== buka) return;
        slug = s; P = naskah[s];
        pos = p === 'pungkas' ? P.length : p == null ? (K.akhir && K.akhir.slug === s ? K.akhir.p : 0) : clamp(+p || 0, 0, P.length - 1);
        clearTimeout(kabarTimer); kabarTimer = 0; antri = [];
        clearTimeout(kertuTimer); nganti = 0;
        if (p != null) history.replaceState(null, '', '#maca/' + s);
        rangka(); segarSwara();
        $('.judul small', el).textContent = babOf[s].label;
        $('.judul b', el).textContent = babOf[s].judul;
        document.title = `${babOf[s].judul} - ${C.judul}`;
        uw = innerWidth; uh = innerHeight;
        if (!pos) kertu();
        pasangMode();
        const n = BAB[babOf[s].i + 1];
        if (n) muat(n.slug).catch(() => {});
      },
      tutup: () => { buka++; if (M) { M.bubar(); M = null; } $$('.kertu-bab', el).forEach(x => x.replaceWith()); clearTimeout(kertuTimer); clearTimeout(kabarTimer); kabarTimer = 0; antri = []; }
    };
  })();

  const Sampul = (() => {
    const el = $('#v-sampul');
    const gambar = {};
    let kanvas, foto, wujud = '', lagi = false, jaga;
    const alamat = (w, i, n = 0) => `${C.sampul.lontar[w].folder}${String(i).padStart(2, '0')}.webp?v=${C.versi}${n ? '-' + n : ''}`;
    const pigura = (w, i) => {
      const g = gambar[w] = gambar[w] || [];
      if (!g[i]) { g[i] = new Image(); g[i].src = alamat(w, i); }
      return g[i];
    };
    const lukis = i => {
      const g = pigura(wujud, i), [a, b] = C.sampul.lontar[wujud].ukuran;
      if (!g.complete || !g.naturalWidth) return false;
      const c = kanvas.getContext('2d');
      c.clearRect(0, 0, a, b);
      c.drawImage(g, 0, 0, a, b);
      return true;
    };
    const muatFoto = (w, n = 0) => {
      const f = foto;
      f.onload = () => { if (f === foto && w === wujud) { f.parentNode.classList.add('siap'); for (let i = 1; i < C.sampul.lontar[w].jumlah; i++) pigura(w, i); } };
      f.onerror = () => { if (n < 6) setTimeout(() => { if (f === foto && w === wujud) muatFoto(w, n + 1); }, 600 * (n + 1)); };
      f.src = alamat(w, 0, n);
    };
    const ukur = () => {
      const k = $('.papan-lontar', el);
      if (!k || el.hidden || lagi) return;
      const W = k.clientWidth, H = k.clientHeight;
      if (!W || !H) return;
      const w = W < 600 && H > W * 0.82 ? 'ngadeg' : 'turu';
      const { ukuran: [a, b], isi: [x, y, iw, ih] } = C.sampul.lontar[w], z = Math.min(W / iw, H / ih, 1.05);
      const papan = { width: a * z + 'px', height: b * z + 'px', left: (W - iw * z) / 2 - x * z + 'px', top: (H - ih * z) / 2 - y * z + 'px' };
      Object.assign(kanvas.style, papan);
      Object.assign(foto.style, papan);
      if (w !== wujud) { wujud = w; kanvas.width = a; kanvas.height = b; k.classList.remove('siap'); muatFoto(w); }
    };
    const gawe = () => {
      const a = K.akhir, b = a && babOf[a.slug];
      wujud = ''; lagi = false;
      el.classList.remove('mbukak');
      el.innerHTML = `<header class="irah"><h1>${C.judul.split(' ').map(x => `<span>${x}</span>`).join(' ')}</h1><p class="penulis">${C.anggitan}</p></header>
      <button class="mlebu-lontar" aria-label="${T.pencet}"><span class="papan-lontar"><i class="sorot"></i><i class="cadhangan"></i><img alt=""><canvas></canvas></span><span class="pencet"><b>${T.pencet}</b><small>${b ? `${T.terusna} ${b.label}` : BAB[0].label}</small></span></button>
      <nav class="menu">${['bab', 'peta', 'peti', 'wayang', 'setelan'].map(k => `<button data-menyang="${k}">${ikon(k)}<span>${T[k]}</span></button>`).join('')}${tombolSwara()}</nav>
      <i class="cahya"></i>`;
      kanvas = $('canvas', el);
      foto = $('.papan-lontar img', el);
      if (jaga) jaga.disconnect();
      if (window.ResizeObserver) { jaga = new ResizeObserver(ukur); jaga.observe($('.papan-lontar', el)); }
      segarSwara();
      $('.mlebu-lontar', el).onclick = () => {
        if (lagi) return;
        const h = b ? `maca/${a.slug}` : `maca/${BAB[0].slug}/0`;
        Swara.efek('kertas');
        if (tenang()) return menyang(h);
        lagi = true;
        el.classList.add('mbukak');
        const n = C.sampul.lontar[wujud].jumlah, t0 = performance.now(), suwe = 1250;
        const mlaku = t => {
          const x = clamp((t - t0) / suwe, 0, 1);
          if (lukis(Math.round(x * (n - 1)))) kanvas.parentNode.classList.add('mlaku');
          if (x < 1) requestAnimationFrame(mlaku); else setTimeout(() => { if (!el.hidden) menyang(h); }, 260);
        };
        requestAnimationFrame(mlaku);
      };
      document.title = C.judul;
      Latar.set(C.sampul.latar, C.sampul.rona);
      Swara.swasana('wengi');
      requestAnimationFrame(ukur);
    };
    addEventListener('resize', ukur);
    addEventListener('pointermove', e => {
      if (el.hidden || e.pointerType === 'touch' || tenang()) return;
      const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      el.style.setProperty('--mx', x.toFixed(3)); el.style.setProperty('--my', y.toFixed(3));
      $('#latar').style.setProperty('--mx', x.toFixed(3)); $('#latar').style.setProperty('--my', y.toFixed(3));
    });
    return { gawe };
  })();

  const Menu = (() => {
    const el = $('#v-menu');
    let filter = 'kabeh', pilihBab = '', petaKini = 'giriwangi', pilihLok = '', pilihBukti = '', pilihWayang = '', tabPeti = 'barang', kini = '';
    const rangka = n => {
      const bali = K.akhir ? `maca/${K.akhir.slug}` : '';
      el.dataset.menu = n;
      el.innerHTML = `<header class="hud"><button class="ik" data-menyang="${bali}" aria-label="${T.terusna}">${ikon('kiwa')}</button><h2>${T[n]}</h2>${tombolSwara()}</header>
      <nav class="alat">${['omah', 'bab', 'peta', 'peti', 'wayang', 'setelan'].map(k => `<button data-menyang="${k === 'omah' ? '' : k}"${k === n ? ' aria-current="page"' : ''}>${ikon(k)}<span>${T[k]}</span></button>`).join('')}</nav><div class="ruang"></div>`;
      segarSwara();
      document.title = `${T[n]} - ${C.judul}`;
      return $('.ruang', el);
    };
    const tabs = (daftar, kiwari, fn) => { const d = document.createElement('div'); d.className = 'tabs'; d.innerHTML = daftar.map(([k, t]) => `<button aria-pressed="${k === kiwari}" data-k="${k}">${t}</button>`).join(''); d.onclick = e => { const b = e.target.closest('button'); if (b) { Swara.efek('klik'); fn(b.dataset.k); } }; return d; };
    const panel = (r, isi) => {
      const p = $('.panel', r);
      p.innerHTML = `<button class="ik nutup" aria-label="${T.tutup}">${ikon('tutup')}</button><div class="panel-isi">${isi}</div>`;
      $('.nutup', p).onclick = () => p.classList.remove('mbukak');
      $$('[data-zoom]', p).forEach(b => { b.onclick = () => bukakGambar(b.dataset.zoom, b.dataset.nama); });
      return p;
    };

    const bab = () => {
      const r = rangka('bab');
      r.innerHTML = '<div class="kiwane"></div><aside class="panel"></aside>';
      const kiri = $('.kiwane', r);
      const isi = () => {
        kiri.replaceChildren(tabs([['kabeh', T.kabeh], ['lagi', T.lagi], ['rampung', T.rampung], ['tenger', T.tenger]], filter, k => { filter = k; isi(); }));
        const d = document.createElement('div');
        d.className = 'daftar';
        if (filter === 'tenger') d.innerHTML = K.tenger.map((t, i) => `<div class="tengeran"><button data-menyang="maca/${t.slug}/${t.p}"><small>${babOf[t.slug].label} - ${babOf[t.slug].judul}</small><span>${t.cuplikan}</span></button><button class="ik" data-busak="${i}" aria-label="${T.busak}">${ikon('tutup')}</button></div>`).join('');
        else d.innerHTML = BAB.filter(b => filter === 'kabeh' || (filter === 'rampung' ? persen(b.slug) >= 1 : persen(b.slug) > 0 && persen(b.slug) < 1)).map(b => { const x = persen(b.slug); return `<button class="baris${x >= 1 ? ' rampung' : ''}" data-slug="${b.slug}"><img loading="lazy" src="${LOKASI[b.gambar].gambar}" alt=""><span><small>${b.label} - ${b.menit} ${T.menit}</small><b>${b.judul}</b><i class="garis"><i style="width:${x * 100}%"></i></i></span><em>${x >= 1 ? ikon('rampung') : x > 0 ? angka(x) : ''}</em></button>`; }).join('');
        if (!d.innerHTML) d.innerHTML = `<p class="kothongan">${T.kosong}</p>`;
        d.onclick = e => { const b = e.target.closest('[data-slug]'), x = e.target.closest('[data-busak]'); if (x) { K.tenger.splice(+x.dataset.busak, 1); tulis(); isi(); } if (b) { Swara.efek('klik'); pilih(b.dataset.slug, true); } };
        kiri.append(d);
        tandha();
      };
      const tandha = () => $$('.baris', kiri).forEach(b => b.setAttribute('aria-current', b.dataset.slug === pilihBab));
      const pilih = (s, buka) => {
        pilihBab = s;
        const b = babOf[s], x = persen(s), l = LOKASI[b.gambar], lagi = K.akhir && K.akhir.slug === s && x < 1;
        const p = panel(r, `<button class="gbr" data-zoom="${l.gambar}" data-nama="${l.nama}"><img src="${l.gambar}" alt="${l.nama}"></button><p class="label">${b.label}</p><h3>${b.judul}</h3><p class="ket">${b.menit} ${T.menit}</p><p class="cuplik">${b.pembuka}</p><button class="tbl utama" data-menyang="maca/${s}${lagi ? '' : '/0'}">${lagi ? T.terusna : x >= 1 ? T.maneh : T.waca}</button>`);
        if (buka) p.classList.add('mbukak');
        Latar.set(l.gambar, l.rona);
        tandha();
      };
      pilihBab = pilihBab || (K.akhir ? K.akhir.slug : BAB[0].slug);
      isi(); pilih(pilihBab);
      const c = $(`[data-slug="${pilihBab}"]`, kiri), d = $('.daftar', kiri);
      if (c) d.scrollTop = c.offsetTop - d.clientHeight / 2 + 40;
    };

    const peta = ing => {
      if (PETA.some(m => m.id === ing)) petaKini = ing;
      const r = rangka('peta');
      r.innerHTML = '<div class="kiwane"></div><aside class="panel ngisor"></aside>';
      const kiri = $('.kiwane', r), m = PETA.find(x => x.id === petaKini);
      const ketemu = t => t.lokasi ? lokasiKetemu(t.lokasi) : PETA.find(x => x.id === t.peta).titik.some(y => y.lokasi && lokasiKetemu(y.lokasi));
      kiri.append(tabs(PETA.map(x => [x.id, x.nama]), petaKini, k => { pilihLok = ''; menyang('peta/' + k); }));
      const bidang = document.createElement('div');
      bidang.className = 'bidang';
      bidang.innerHTML = `<div class="geser"><div class="jagad"><img src="${m.gambar}" alt="${m.nama}" draggable="false">${m.titik.map((t, i) => ketemu(t) ? '' : `<span class="pedhut" style="left:${t.x}%;top:${t.y}%"></span>`).join('')}${m.titik.map((t, i) => { const k = ketemu(t), n = t.nama || LOKASI[t.lokasi].nama; return `<button class="titik${k ? '' : ' samar'}" data-i="${i}" style="left:${t.x}%;top:${t.y}%" aria-label="${k ? n : T.durung}"><i>${k ? '' : '<b>?</b>'}</i>${k ? `<span>${n}</span>` : ''}</button>`; }).join('')}</div></div>`;
      kiri.append(bidang);
      $('.hud h2', el).insertAdjacentHTML('afterend', `<div class="zum"><button class="ik" data-z="1" aria-label="+">${ikon('gedhe')}</button><button class="ik" data-z="-1" aria-label="-">${ikon('cilik')}</button></div>`);
      const g = $('.geser', bidang), j = $('.jagad', bidang);
      let z = 1;
      const tata = () => {
        const W = j.offsetWidth, H = j.offsetHeight, b = $$('.titik', j), kebak = m.titik.map(t => [t.x / 100 * W - 14, t.y / 100 * H - 14, t.x / 100 * W + 14, t.y / 100 * H + 14]);
        b.forEach((e, i) => {
          const s = $('span', e);
          if (!s) return;
          const w = s.offsetWidth, h = s.offsetHeight, x = m.titik[i].x / 100 * W, y = m.titik[i].y / 100 * H;
          const o = { ndhuwur: [x - w / 2, y - 16 - h, x + w / 2, y - 16], tengen: [x + 14, y - h / 2, x + 14 + w, y + h / 2], kiwa: [x - 14 - w, y - h / 2, x - 14, y + h / 2], ngisor: [x - w / 2, y + 15, x + w / 2, y + 15 + h] };
          const a = Object.keys(o).find(k => { const r = o[k]; return r[0] > 4 && r[1] > 4 && r[2] < W - 4 && r[3] < H - 4 && !kebak.some((q, n) => n !== i && r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]); });
          e.dataset.arah = a || 'ora';
          if (a) kebak.push(o[a]);
        });
      };
      const ukur = (cx = 0.5, cy = 0.5) => {
        const cw = g.clientWidth, ch = g.clientHeight, dasar = hp() ? Math.max(cw, ch * 16 / 9) * (m.titik.length > 8 ? 1.7 : 1) : Math.min(cw, ch * 16 / 9), w = Math.round(dasar * z);
        j.style.width = w + 'px'; j.style.height = Math.round(w * 9 / 16) + 'px';
        g.scrollLeft = w * cx - cw / 2; g.scrollTop = w * 9 / 16 * cy - ch / 2;
        tata();
      };
      const tengah = () => [(g.scrollLeft + g.clientWidth / 2) / j.offsetWidth, (g.scrollTop + g.clientHeight / 2) / j.offsetHeight];
      const zum = d => { const c = tengah(); z = clamp(z * (d > 0 ? 1.35 : 1 / 1.35), 1, 3.4); ukur(...c); };
      $('.zum', el).onclick = e => { const b = e.target.closest('[data-z]'); if (b) zum(+b.dataset.z); };
      g.addEventListener('wheel', e => { e.preventDefault(); zum(-e.deltaY); }, { passive: false });
      let s = null, obah = false;
      g.onpointerdown = e => { obah = false; if (e.pointerType === 'mouse') s = [e.clientX, e.clientY, g.scrollLeft, g.scrollTop]; };
      const gerak = e => { if (!s) return; if (Math.hypot(e.clientX - s[0], e.clientY - s[1]) > 5) obah = true; g.scrollLeft = s[2] - e.clientX + s[0]; g.scrollTop = s[3] - e.clientY + s[1]; };
      g.onpointermove = gerak; g.onpointerup = g.onpointerleave = () => { s = null; };
      new ResizeObserver(() => ukur(...(j.offsetWidth ? tengah() : [0.5, 0.5]))).observe(g);
      const pilih = i => {
        const t = m.titik[i], k = ketemu(t);
        $$('.titik', j).forEach(b => b.setAttribute('aria-current', b.dataset.i == i));
        if (t.peta && k) { menyang('peta/' + t.peta); return; }
        if (!k) { pilihLok = ''; panel(r, `<div class="gbr samar"><b>?</b></div><h3>${T.durung}</h3>`); return; }
        pilihLok = t.lokasi;
        const l = LOKASI[t.lokasi];
        const ing = BAB.map(b => { const a = b.adegan.find(([p, x]) => x === t.lokasi && maju(b.slug) >= p); return a && [b, a[0]]; }).filter(Boolean);
        const ada = BUKTI.filter(b => buktiKetemu(b) && lokasiIng(b.bab, b.paragraf) === t.lokasi);
        panel(r, `<button class="gbr" data-zoom="${l.gambar}" data-nama="${l.nama}"><img src="${l.gambar}" alt="${l.nama}"></button><h3>${l.nama}</h3>${l.isi.map(x => `<p>${x}</p>`).join('')}${ada.length ? `<div class="cilikan">${ada.map(b => `<button data-menyang="peti/${b.id}" aria-label="${b.nama}"><img src="${b.gambar}" alt="${b.nama}"></button>`).join('')}</div>` : ''}<h4>${T.ana}</h4><div class="kepingan">${ing.map(([b, p]) => `<button data-menyang="maca/${b.slug}/${p}">${b.label}</button>`).join('')}</div>`);
        Latar.set(l.gambar, l.rona);
      };
      j.onclick = e => { const b = e.target.closest('.titik'); if (b && !obah) { Swara.efek('klik'); pilih(+b.dataset.i); } };
      let i = m.titik.findIndex(t => t.lokasi && (pilihLok ? t.lokasi === pilihLok : K.akhir && lokasiIng(K.akhir.slug, K.akhir.p) === t.lokasi));
      if (i < 0 || !ketemu(m.titik[i])) i = m.titik.findIndex(t => t.lokasi && ketemu(t));
      if (i >= 0) { pilih(i); requestAnimationFrame(() => ukur(m.titik[i].x / 100, m.titik[i].y / 100)); }
      else { Latar.set(C.sampul.latar, C.sampul.rona); panel(r, `<div class="gbr samar"><b>?</b></div><h3>${m.nama}</h3><p class="ket">${T.durung}</p>`); }
    };

    const wayang = ing => {
      const r = rangka('wayang'), ada = WAYANG.filter(wayangKetemu);
      Latar.set(C.sampul.latar, C.sampul.rona);
      if (!ada.length) { r.innerHTML = `<p class="kothongan">${T.kosong}</p>`; return; }
      r.innerHTML = `<div class="kiwane"><div class="kelir">${ada.map(w => `<button data-id="${w.id}"><img loading="lazy" src="${w.gambar.replace('wayang/', 'wayang/cilik/')}" alt="" width="352" height="440"><b>${w.nama}</b></button>`).join('')}</div></div><aside class="panel"></aside>`;
      const kelir = $('.kelir', r);
      const pilih = (id, buka) => {
        const w = ada.find(x => x.id === id) || ada[0], sejati = w.terungkap.filter(tekan), rupa = w.rupa && w.rupa.muncul.some(tekan) ? [w, w.rupa] : [];
        pilihWayang = w.id;
        $$('[data-id]', kelir).forEach(x => x.setAttribute('aria-current', x.dataset.id === w.id));
        const p = panel(r, `<button class="gbr-wong" data-zoom="${w.gambar}" data-nama="${w.nama}"><img src="${w.gambar}" alt="${w.nama}" width="704" height="880"></button>${rupa.length ? `<div class="rupa">${rupa.map((x, i) => `<button data-rupa="${i}" aria-pressed="${!i}">${x.nama}</button>`).join('')}</div>` : ''}<h3>${w.nama}</h3><p class="ket">${w.sebutan}</p><p class="isine">${w.isi}</p>${sejati.length ? `<div class="sejati"><h4>${T.sejati}</h4>${sejati.map(x => `<p>${x[2]}</p>`).join('')}</div>` : ''}`);
        $$('[data-rupa]', p).forEach(t => {
          t.onclick = () => {
            const x = rupa[t.dataset.rupa], g = $('.gbr-wong', p), i = $('img', g);
            Swara.efek('klik');
            $$('[data-rupa]', p).forEach(y => y.setAttribute('aria-pressed', y === t));
            g.dataset.zoom = i.src = x.gambar;
            g.dataset.nama = i.alt = x.nama;
            $('h3', p).textContent = x.nama;
            $('.ket', p).textContent = x.sebutan;
            $('.isine', p).textContent = x.isi;
          };
        });
        if (buka) p.classList.add('mbukak');
      };
      kelir.onclick = e => { const b = e.target.closest('[data-id]'); if (b) { Swara.efek('klik'); pilih(b.dataset.id, true); } };
      pilih(ing || pilihWayang, ada.some(w => w.id === ing));
    };

    const peti = ing => {
      if (BUKTI.some(b => b.id === ing)) { pilihBukti = ing; tabPeti = 'barang'; }
      const r = rangka('peti');
      r.innerHTML = '<div class="kiwane"></div><aside class="panel"></aside>';
      const kiri = $('.kiwane', r);
      const isi = () => {
        const n = BUKTI.filter(buktiKetemu).length;
        r.classList.toggle('jembar', tabPeti === 'sinengker');
        kiri.replaceChildren(tabs([['barang', `${T.barang} <small>${n}/${BUKTI.length}</small>`], ['sinengker', `${T.sinengker} <small>${K.sinengker.length}/${SINENGKER.length}</small>`]], tabPeti, k => { tabPeti = k; isi(); }));
        const d = document.createElement('div');
        if (tabPeti === 'barang') {
          d.className = 'rak';
          d.innerHTML = BUKTI.map(b => buktiKetemu(b) ? `<button data-id="${b.id}" class="${K.anyar.includes(b.id) ? 'anyar' : ''}"><img loading="lazy" src="${b.gambar}" alt=""><span>${b.nama}</span></button>` : `<div class="slot"><b>?</b></div>`).join('');
          d.onclick = e => { const b = e.target.closest('[data-id]'); if (b) { Swara.efek('klik'); pilih(b.dataset.id, true); } };
          kiri.append(d);
          const p0 = BUKTI.find(b => b.id === pilihBukti && buktiKetemu(b)) || BUKTI.find(buktiKetemu);
          if (p0) pilih(p0.id, !!ing); else { panel(r, `<div class="gbr samar kothak"><b>?</b></div><h3>${T.kosong}</h3>`); Latar.set(C.sampul.latar, C.sampul.rona); }
          ing = '';
        } else {
          d.className = 'segel';
          d.innerHTML = SINENGKER.map(s => { const u = K.sinengker.includes(s.id); return `<button data-id="${s.id}" class="${u ? 'mbukak' : ''}"><img src="${s.gambar}" alt=""><i class="lilin"></i><span><b>${u ? s.judul : '? ? ?'}</b></span></button>`; }).join('');
          d.onclick = e => { const b = e.target.closest('[data-id]'); if (b) { Swara.efek('klik'); bukakTeka(SINENGKER.find(s => s.id === b.dataset.id), isi); } };
          kiri.append(d);
          $('.panel', r).innerHTML = '';
          $('.panel', r).classList.remove('mbukak');
        }
      };
      const pilih = (id, buka) => {
        pilihBukti = id;
        const b = BUKTI.find(x => x.id === id), l = LOKASI[lokasiIng(b.bab, b.paragraf)];
        K.anyar = K.anyar.filter(x => x !== id); simpen();
        $$('.rak [data-id]', kiri).forEach(x => { x.setAttribute('aria-current', x.dataset.id === id); if (x.dataset.id === id) x.classList.remove('anyar'); });
        const p = panel(r, `<div class="kartu"><div class="kartu-isi"><button class="rai" aria-label="${T.deleng}"><img src="${b.gambar}" alt="${b.nama}"></button><div class="geger"><div><p>${b.isi}</p></div></div></div></div><h3>${b.nama}</h3><p class="ket">${babOf[b.bab].label} - ${l.nama}</p><div class="aksi"><button class="tbl" data-balik>${T.balik}</button><button class="tbl" data-zoom="${b.gambar}" data-nama="${b.nama}">${T.deleng}</button>${b.serat ? `<button class="tbl utama" data-serat>${T.bukak}</button>` : ''}<button class="tbl" data-menyang="maca/${b.bab}/${b.paragraf}">${T.menyang}</button></div>`);
        if (buka) p.classList.add('mbukak');
        const k = $('.kartu', p);
        const kertas = $('.geger', p), rai = $('.rai', p);
        const balik = () => { k.classList.toggle('kuwalik'); kertas.inert = !k.classList.contains('kuwalik'); rai.inert = !kertas.inert; Swara.efek('kertas'); };
        kertas.inert = true;
        $('[data-balik]', p).onclick = balik;
        rai.onclick = () => bukakGambar(b.gambar, b.nama);
        const s = $('[data-serat]', p);
        if (s) s.onclick = () => bukakSerat(b);
        Latar.set(l.gambar, l.rona);
      };
      isi();
    };

    const setelan = () => {
      const r = rangka('setelan'), S = K.setel, W = T.setel;
      if (K.akhir) Latar.lokasi(lokasiIng(K.akhir.slug, K.akhir.p)); else Latar.set(C.sampul.latar, C.sampul.rona);
      const pil = (k, o) => `<div class="setel" data-pil="${k}"><span>${W[k]}</span><div class="pil"><button class="ik" data-d="-1" aria-label="‹">${ikon('kiwa')}</button><b>${o[S[k]]}</b><button class="ik" data-d="1" aria-label="›">${ikon('tengen')}</button></div></div>`;
      const ges = (k, a, b, s = 1) => `<label class="setel"><span>${W[k]}</span><div class="ges"><input type="range" data-ges="${k}" min="${a}" max="${b}" step="${s}" value="${S[k]}" style="--v:${(S[k] - a) / (b - a) * 100}%"><output>${S[k]}</output></div></label>`;
      const sak = k => `<label class="setel"><span>${W[k]}</span><input type="checkbox" role="switch" data-sak="${k}"${S[k] ? ' checked' : ''}></label>`;
      r.innerHTML = `<div class="papan-setel"><div>${pil('mode', T.mode)}${pil('tema', T.tema)}${ges('ukuran', 15, 28)}<p class="conto kertas">${C.kutipan.join(' ')}</p>${ges('cepet', 1, 5)}${sak('tenang')}</div><div>${ges('musik', 0, 100, 5)}${ges('swasana', 0, 100, 5)}${ges('udan', 0, 100, 5)}${ges('efek', 0, 100, 5)}${sak('meneng')}<div class="setel busak"><span>${W.busak}</span><div class="aksi"><button class="tbl" data-busak>${T.busak}</button></div></div></div></div>`;
      $$('[data-pil]', r).forEach(d => { d.onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; const k = d.dataset.pil, o = Object.keys(T[k]); S[k] = o[(o.indexOf(S[k]) + +b.dataset.d + o.length) % o.length]; $('b', d).textContent = T[k][S[k]]; tulis(); terapSetelan(); Swara.efek('klik'); }; });
      $$('[data-ges]', r).forEach(i => { i.oninput = () => { S[i.dataset.ges] = +i.value; i.style.setProperty('--v', (i.value - i.min) / (i.max - i.min) * 100 + '%'); i.nextElementSibling.textContent = i.value; simpen(); terapSetelan(); }; i.onchange = () => { if (i.dataset.ges === 'efek') Swara.efek('kertas'); }; });
      $$('[data-sak]', r).forEach(i => { i.onchange = () => { S[i.dataset.sak] = i.checked; tulis(); terapSetelan(); }; });
      const a = $('.busak .aksi', r), tekon = () => { a.innerHTML = `<b>${T.yakin}</b><button class="tbl" data-ya>${T.ya}</button><button class="tbl" data-ora>${T.ora}</button>`; $('[data-ya]', a).onclick = () => { const s = K.setel; K = kosong(); K.setel = s; tulis(); pilihBab = pilihLok = pilihBukti = ''; petaKini = 'giriwangi'; menyang(''); }; $('[data-ora]', a).onclick = setelan; };
      $('[data-busak]', r).onclick = tekon;
      r.addEventListener('change', e => { if (e.target.matches('[data-sak="meneng"]')) segarSwara(); });
    };
    document.addEventListener('click', e => { if (e.target.closest('[data-swara]') && kini === 'setelan' && !el.hidden) { const i = $('[data-sak="meneng"]', el); if (i) i.checked = K.setel.meneng; } });
    return { mbukak: (n, x) => { kini = n; ({ bab, peta, peti, wayang, setelan })[n](x); } };
  })();

  const dhialog = (d, isi, mati) => {
    d.innerHTML = isi;
    d.onclick = e => { if (e.target === d || e.target.closest('[data-tutup]')) d.close(); };
    d.onclose = () => { d.innerHTML = ''; if (mati) mati(); };
    if (!d.open) d.showModal();
  };

  const bukakGambar = (src, nama, teks) => {
    const d = $('#deleng');
    dhialog(d, `<div class="deleng-atas"><b>${nama}</b><button class="ik" data-z="-1" aria-label="-">${ikon('cilik')}</button><button class="ik" data-z="1" aria-label="+">${ikon('gedhe')}</button><button class="ik" data-tutup aria-label="${T.tutup}">${ikon('tutup')}</button></div><div class="deleng-ruang"><img src="${src}" alt="${nama}" draggable="false"></div>${teks ? `<p class="deleng-teks">${teks}</p>` : ''}`);
    const r = $('.deleng-ruang', d), im = $('img', r), jari = new Map();
    let z = 1, x = 0, y = 0, jarak = 0;
    const pas = () => { const mx = Math.max(0, (im.offsetWidth * z - r.clientWidth) / 2), my = Math.max(0, (im.offsetHeight * z - r.clientHeight) / 2); x = clamp(x, -mx, mx); y = clamp(y, -my, my); im.style.transform = `translate(${x}px,${y}px) scale(${z})`; r.classList.toggle('gedhe', z > 1); };
    const zum = f => { const n = clamp(z * f, 1, 5); x *= n / z; y *= n / z; z = n; pas(); };
    $$('[data-z]', d).forEach(b => { b.onclick = () => zum(+b.dataset.z > 0 ? 1.5 : 1 / 1.5); });
    r.onwheel = e => { e.preventDefault(); zum(e.deltaY < 0 ? 1.18 : 1 / 1.18); };
    r.ondblclick = () => { if (z > 1) { z = 1; pas(); } else zum(2.4); };
    r.onpointerdown = e => { jari.set(e.pointerId, [e.clientX, e.clientY]); r.setPointerCapture(e.pointerId); jarak = 0; };
    r.onpointermove = e => {
      const a = jari.get(e.pointerId);
      if (!a) return;
      if (jari.size === 1) { x += e.clientX - a[0]; y += e.clientY - a[1]; pas(); }
      jari.set(e.pointerId, [e.clientX, e.clientY]);
      if (jari.size === 2) { const [p, q] = [...jari.values()], j = Math.hypot(p[0] - q[0], p[1] - q[1]); if (jarak) zum(j / jarak); jarak = j; }
    };
    r.onpointerup = r.onpointercancel = e => { jari.delete(e.pointerId); jarak = 0; };
  };

  const bukakSerat = b => {
    const d = $('#serat');
    dhialog(d, `<button class="ik nutup" data-tutup aria-label="${T.tutup}">${ikon('tutup')}</button><div class="serat-ruang"><button class="bungkus" aria-label="${T.bukak}"><i class="pita"></i><i class="lilin"></i><span>${b.nama}</span></button><div class="lempiran" hidden>${b.serat.map((s, i) => `<div class="lempir" style="--n:${i}"><p>${s}</p></div>`).join('')}</div></div>`);
    $('.bungkus', d).onclick = e => { const k = e.currentTarget; Swara.efek('bukak'); Swara.efek('kertas'); k.classList.add('mbukak'); setTimeout(() => { k.remove(); const l = $('.lempiran', d); if (l) l.hidden = false; }, tenang() ? 0 : 620); };
  };

  const bukakTeka = (s, rampung) => {
    const d = $('#teka');
    const wis = () => K.sinengker.includes(s.id);
    const isi = () => s.cermin ? `<div class="cermin">${s.cermin.map(c => `<section><h4>${c.judul}</h4>${c.isi.map(x => `<p>${x}</p>`).join('')}</section>`).join('')}</div>` : s.isi.map(x => `<p>${x}</p>`).join('');
    const mbukak = () => { $('.teka-isi', d).innerHTML = `<div class="kertas sinengker"><h3>${s.judul}</h3><i class="hias"></i>${isi()}</div>`; $('.teka-isi', d).scrollTop = 0; };
    dhialog(d, `<button class="ik nutup" data-tutup aria-label="${T.tutup}">${ikon('tutup')}</button><div class="teka-isi"></div>`, rampung);
    if (wis()) { mbukak(); return; }
    const w = $('.teka-isi', d);
    w.innerHTML = `<blockquote>${s.petunjuk}</blockquote><div class="dolanan"></div><button class="tbl" data-menyang="maca/${s.bab}/${s.paragraf}">${babOf[s.bab].label}</button>`;
    const g = $('.dolanan', w);
    const menang = () => { K.sinengker.push(s.id); tulis(); Swara.efek('bukak'); w.classList.add('menang'); setTimeout(() => { w.classList.remove('menang'); if (d.open) mbukak(); }, tenang() ? 0 : 900); };
    if (s.jenis === 'angka') {
      const a = [...s.jawaban].map(() => 0);
      g.innerHTML = `<div class="angka">${a.map((_, i) => `<div data-i="${i}"><button class="ik" data-d="1" aria-label="+">${ikon('gedhe')}</button><b>0</b><button class="ik" data-d="-1" aria-label="-">${ikon('cilik')}</button></div>`).join('')}</div>`;
      let mari = false;
      g.onclick = e => { const b = e.target.closest('[data-d]'); if (!b || mari) return; const o = b.closest('[data-i]'), i = +o.dataset.i; a[i] = (a[i] + +b.dataset.d + 10) % 10; $('b', o).textContent = a[i]; Swara.efek('tik'); if (a.join('') === s.jawaban) { mari = true; menang(); } };
    }
    if (s.jenis === 'pelita') {
      const n = 7, a = Array(n).fill(false);
      for (const k of [0, 2, 3]) for (const q of [k, (k + 1) % n, (k + n - 1) % n]) a[q] = !a[q];
      g.innerHTML = `<div class="pelita">${a.map((_, i) => `<button style="--a:${i / n * 360}deg" data-i="${i}" aria-label="${i + 1}"><i></i></button>`).join('')}</div>`;
      const cat = () => $$('.pelita button', g).forEach((b, i) => { b.classList.toggle('urip', a[i]); b.setAttribute('aria-pressed', a[i]); });
      let mari = false;
      cat();
      g.onclick = e => { const b = e.target.closest('[data-i]'); if (!b || mari) return; const k = +b.dataset.i; for (const q of [k, (k + 1) % n, (k + n - 1) % n]) a[q] = !a[q]; Swara.efek('klik'); cat(); if (a.every(Boolean)) { mari = true; menang(); } };
    }
    if (s.jenis === 'puter') {
      const a = Array.from({ length: 9 }, (_, i) => [1, 3, 2, 2, 1, 3, 3, 2, 1][i]);
      g.innerHTML = `<div class="puter">${a.map((_, i) => `<button data-i="${i}" aria-label="${i + 1}"><i style="background-image:url('${s.gambar}');background-position:${i % 3 * 50}% ${(i / 3 | 0) * 50}%"></i></button>`).join('')}</div>`;
      const cat = () => $$('i', g).forEach((x, i) => { x.style.transform = `rotate(${a[i] * 90}deg)`; });
      let mari = false;
      cat();
      g.onclick = e => { const b = e.target.closest('[data-i]'); if (!b || mari) return; a[+b.dataset.i]++; Swara.efek('klik'); cat(); if (a.every(x => x % 4 === 0)) { mari = true; menang(); } };
    }
  };

  const rute = () => {
    $$('dialog[open]').forEach(d => d.close());
    const [n, a, b] = decodeURIComponent(location.hash.slice(1)).split('/');
    const v = n === 'maca' && babOf[a] ? 'maca' : ['bab', 'peta', 'peti', 'wayang', 'setelan'].includes(n) ? 'menu' : 'sampul';
    if (v !== 'maca') Maca.tutup();
    for (const x of ['sampul', 'maca', 'menu']) { const s = $('#v-' + x), k = x === v; if (k && s.hidden) { s.classList.remove('mlebu'); void s.offsetWidth; s.classList.add('mlebu'); } s.hidden = !k; }
    document.body.dataset.layar = v;
    if (v === 'maca') Maca.mbukak(a, b); else if (v === 'menu') Menu.mbukak(n, a); else Sampul.gawe();
  };
  addEventListener('hashchange', rute);
  terapSetelan();
  rute();
})();
