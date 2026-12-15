// Cenas de fim de partida, desenhadas no Canvas 2D (sem bibliotecas).
const Cenas = (() => {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const suave = k => k * k * (3 - 2 * k);

  // Navio de guerra em coordenadas locais (0,0 = linha d'água, no centro do casco).
  function navio(g, cor) {
    g.fillStyle = cor.casco; g.beginPath(); g.moveTo(-140, -8); g.lineTo(150, -22); g.quadraticCurveTo(172, -10, 150, 16); g.lineTo(-132, 20); g.closePath(); g.fill();
    g.fillStyle = cor.faixa; g.fillRect(-134, 8, 272, 5);
    g.fillStyle = cor.cabine; g.fillRect(-44, -48, 96, 30); g.fillRect(-22, -72, 50, 26); g.fillRect(-92, -34, 40, 14);
    g.fillStyle = cor.casco; g.fillRect(-78, -66, 18, 36); g.fillRect(4, -116, 4, 46); g.fillRect(-8, -104, 28, 3);
    g.fillRect(70, -36, 46, 5); g.fillRect(104, -40, 3, 10);
    g.fillStyle = cor.janela; for (let i = 0; i < 6; i++) g.fillRect(-36 + i * 14, -40, 6, 5);
  }
  const ponto = (x, y, esc, ang, lx, ly) => [x + (lx * Math.cos(ang) - ly * Math.sin(ang)) * esc, y + (lx * Math.sin(ang) + ly * Math.cos(ang)) * esc];
  const ondaY = (x, t, base, a) => base + Math.sin(x / 38 + t / 700) * a + Math.sin(x / 17 - t / 450) * a * .4;

  function prepara(cv) {
    const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight * .5;
    cv.width = w * dpr; cv.height = h * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr); return { g, w, h };
  }
  function laco(desenho) {
    let vivo = true, ini = performance.now();
    const quadro = agora => { if (!vivo) return; desenho(Math.max(0, agora - ini)); requestAnimationFrame(quadro); };
    requestAnimationFrame(quadro); return () => { vivo = false; };
  }

  // ---------- DERROTA: o navio em chamas afunda, com fumaça, fogo e brasas ----------
  function derrota(cv) {
    const { g, w, h } = prepara(cv), fumaca = [], brasas = [], bolhas = [], DUR = 10500;
    const agua = h * .62, esc = Math.min(1.25, w / 330);
    const pontosFogo = [[-60, -40], [-10, -74], [30, -50], [90, -28], [-100, -26]];
    let raio = 0, proxRaio = 900;
    return laco(t => {
      const p = Math.pow(Math.min(1, t / DUR), 1.7), fogo = Math.pow(1 - p, .6);
      const x = w * .5, y = agua + p * h * .2, ang = -p * .3;
      // céu tempestuoso
      let c = g.createLinearGradient(0, 0, 0, agua); c.addColorStop(0, '#05070c'); c.addColorStop(.7, '#1a1218'); c.addColorStop(1, '#3a1a14');
      g.fillStyle = c; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) { const r = g.createRadialGradient(w * (.1 + i * .22), h * .18, 0, w * (.1 + i * .22), h * .18, w * .4); r.addColorStop(0, 'rgba(60,58,66,.35)'); r.addColorStop(1, 'rgba(60,58,66,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
      // clarão do incêndio no céu
      g.globalCompositeOperation = 'lighter';
      c = g.createRadialGradient(x, agua - 30, 0, x, agua - 30, w * .7); c.addColorStop(0, `rgba(255,120,40,${.38 * fogo})`); c.addColorStop(1, 'rgba(255,60,20,0)'); g.fillStyle = c; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'source-over';
      // navio
      g.save(); g.translate(x, y); g.rotate(ang); g.scale(esc, esc); navio(g, { casco: '#56626c', faixa: '#8a3128', cabine: '#6a7782', janela: `rgba(255,170,70,${.9 * fogo})` }); g.restore();
      // fogo no convés
      g.globalCompositeOperation = 'lighter';
      for (const [lx, ly] of pontosFogo) {
        const [px, py] = ponto(x, y, esc, ang, lx, ly);
        for (let k = 0; k < 2; k++) { const r = rnd(9, 20) * fogo * esc, f = g.createRadialGradient(px, py - r * .3, 0, px, py - r * .3, r); f.addColorStop(0, `rgba(255,230,140,${.9 * fogo})`); f.addColorStop(.4, `rgba(255,120,30,${.6 * fogo})`); f.addColorStop(1, 'rgba(200,30,10,0)'); g.fillStyle = f; g.beginPath(); g.arc(px, py - r * .3, r, 0, 7); g.fill(); }
        if (Math.random() < .1 * fogo) brasas.push({ x: px + rnd(-8, 8), y: py, vx: rnd(-10, 25), vy: -rnd(30, 90), v: 0, max: rnd(1, 2.2) });
        if (Math.random() < .9 * fogo + .15) fumaca.push({ x: px, y: py - 10, vx: rnd(8, 30), vy: -rnd(25, 55), r: rnd(9, 16) * esc, cres: rnd(12, 24), v: 0, max: rnd(3.5, 6) });
      }
      g.globalCompositeOperation = 'source-over';
      // fumaça (por cima do navio)
      for (let i = fumaca.length - 1; i >= 0; i--) { const s = fumaca[i]; s.v += 1 / 60; if (s.v > s.max) { fumaca.splice(i, 1); continue; } const k = s.v / s.max; s.x += s.vx / 60; s.y += s.vy / 60; s.r += s.cres / 60;
        const f = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r); f.addColorStop(0, `rgba(22,22,26,${.5 * (1 - k)})`); f.addColorStop(1, 'rgba(22,22,26,0)'); g.fillStyle = f; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); }
      // brasas
      g.globalCompositeOperation = 'lighter';
      for (let i = brasas.length - 1; i >= 0; i--) { const b = brasas[i]; b.v += 1 / 60; if (b.v > b.max) { brasas.splice(i, 1); continue; } b.x += b.vx / 60; b.y += b.vy / 60; g.fillStyle = `rgba(255,${150 + Math.random() * 80 | 0},60,${1 - b.v / b.max})`; g.fillRect(b.x, b.y, 2, 2); }
      g.globalCompositeOperation = 'source-over';
      // mar por cima (esconde a parte submersa)
      g.beginPath(); g.moveTo(0, h); for (let X = 0; X <= w; X += 6) g.lineTo(X, ondaY(X, t, agua, 3)); g.lineTo(w, h); g.closePath();
      c = g.createLinearGradient(0, agua - 6, 0, h); c.addColorStop(0, '#2a1a1c'); c.addColorStop(.25, '#0b1219'); c.addColorStop(1, '#03060a'); g.fillStyle = c; g.fill();
      g.globalCompositeOperation = 'lighter';
      c = g.createRadialGradient(x, agua + 4, 0, x, agua + 4, w * .45); c.addColorStop(0, `rgba(255,110,40,${.4 * fogo})`); c.addColorStop(1, 'rgba(255,60,20,0)'); g.save(); g.scale(1, .35); g.translate(0, agua * 1.86); g.fillStyle = c; g.fillRect(0, -agua, w, h * 2); g.restore();
      // espuma e bolhas na linha d'água
      if (p > .12 && p < .95) if (Math.random() < .35) bolhas.push({ x: x + rnd(-130, 130) * esc, y: ondaY(x, t, agua, 3) + rnd(0, 8), v: 0, max: rnd(.8, 1.6), r: rnd(1.5, 4) });
      for (let i = bolhas.length - 1; i >= 0; i--) { const b = bolhas[i]; b.v += 1 / 60; if (b.v > b.max) { bolhas.splice(i, 1); continue; } b.y -= .4; g.strokeStyle = `rgba(200,225,235,${.55 * (1 - b.v / b.max)})`; g.lineWidth = 1; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.stroke(); }
      g.globalCompositeOperation = 'source-over';
      // relâmpago discreto
      if (t > proxRaio) { raio = .55; proxRaio += rnd(2500, 3800); }
      if (raio > .01) { g.fillStyle = `rgba(190,210,255,${raio})`; g.fillRect(0, 0, w, h); raio *= .88; }
      // vinheta
      c = g.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, h * .95); c.addColorStop(0, 'rgba(0,0,0,0)'); c.addColorStop(1, 'rgba(0,0,0,.65)'); g.fillStyle = c; g.fillRect(0, 0, w, h);
    });
  }

  // ---------- VITÓRIA: nascer do sol, brilho na água e o navio seguindo em frente ----------
  function vitoria(cv) {
    const { g, w, h } = prepara(cv), hor = h * .58, esc = Math.min(.55, w / 700), brilhos = Array.from({ length: 90 }, () => ({ o: rnd(0, 6.3), dy: Math.random(), v: rnd(.6, 1.6) })), poeira = [];
    return laco(t => {
      const s = suave(Math.min(1, t / 6000)), sx = w * .5, sy = hor + 26 - s * (h * .3);
      let c = g.createLinearGradient(0, 0, 0, hor);
      c.addColorStop(0, `rgb(${10 + 20 * s | 0},${22 + 20 * s | 0},${48 + 24 * s | 0})`); c.addColorStop(.6, `rgb(${90 + 60 * s | 0},${50 + 40 * s | 0},${70 + 10 * s | 0})`); c.addColorStop(1, `rgb(${200 + 40 * s | 0},${120 + 50 * s | 0},${70 + 20 * s | 0})`);
      g.fillStyle = c; g.fillRect(0, 0, w, hor + 2);
      g.globalCompositeOperation = 'lighter';
      // raios de luz
      g.save(); g.translate(sx, sy); for (let i = 0; i < 9; i++) { g.rotate(Math.PI * 2 / 9); const l = g.createLinearGradient(0, 0, 0, -w); l.addColorStop(0, `rgba(255,220,150,${.16 * s})`); l.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.lineTo(60, -w); g.lineTo(-60, -w); g.fill(); } g.restore();
      c = g.createRadialGradient(sx, sy, 0, sx, sy, w * .55); c.addColorStop(0, `rgba(255,235,170,${.8 * s})`); c.addColorStop(.25, `rgba(255,170,80,${.4 * s})`); c.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = c; g.fillRect(0, 0, w, hor);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = `rgba(255,244,205,${Math.min(1, s * 2)})`; g.save(); g.beginPath(); g.rect(0, 0, w, hor); g.clip(); g.beginPath(); g.arc(sx, sy, 26, 0, 7); g.fill(); g.restore();
      // mar
      c = g.createLinearGradient(0, hor, 0, h); c.addColorStop(0, `rgb(${150 * s + 30 | 0},${90 * s + 40 | 0},${70 * s + 50 | 0})`); c.addColorStop(.4, '#10324a'); c.addColorStop(1, '#06141f'); g.fillStyle = c; g.fillRect(0, hor, w, h - hor);
      g.globalCompositeOperation = 'lighter';
      for (const b of brilhos) { const d = b.dy * (h - hor), y = hor + 3 + d, alc = 14 + d * .45, x = sx + Math.sin(t / 900 * b.v + b.o) * alc, a = (.5 + .5 * Math.sin(t / 220 * b.v + b.o)) * (1 - b.dy * .7) * s; g.fillStyle = `rgba(255,225,150,${a})`; g.fillRect(x - 8 * (.4 + b.dy), y, 16 * (.4 + b.dy), 1.6); }
      g.globalCompositeOperation = 'source-over';
      // navio em silhueta, balançando
      const nx = w * (.2 + .3 * suave(Math.min(1, t / 9000))), ny = hor + 10 + Math.sin(t / 500) * 1.6;
      g.save(); g.translate(nx, ny); g.rotate(Math.sin(t / 700) * .012); g.scale(esc, esc); navio(g, { casco: '#0a1118', faixa: '#14202a', cabine: '#0d161d', janela: 'rgba(255,200,110,.9)' });
      g.fillStyle = '#d8b24a'; g.beginPath(); g.moveTo(8, -116); g.lineTo(46, -108 + Math.sin(t / 150) * 3); g.lineTo(8, -98); g.fill(); g.restore();
      g.globalCompositeOperation = 'lighter'; if (Math.random() < .6) poeira.push({ x: rnd(0, w), y: h * .6 + rnd(0, h * .4), vy: -rnd(6, 20), v: 0, max: rnd(2, 4) });
      for (let i = poeira.length - 1; i >= 0; i--) { const d = poeira[i]; d.v += 1 / 60; if (d.v > d.max) { poeira.splice(i, 1); continue; } d.y += d.vy / 60; g.fillStyle = `rgba(255,214,120,${.5 * Math.sin(Math.PI * d.v / d.max)})`; g.fillRect(d.x, d.y, 2, 2); }
      g.globalCompositeOperation = 'source-over';
      c = g.createRadialGradient(w / 2, h / 2, h * .4, w / 2, h / 2, h); c.addColorStop(0, 'rgba(0,0,0,0)'); c.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = c; g.fillRect(0, 0, w, h);
    });
  }
  return { derrota, vitoria };
})();
