// Trilha sonora sintetizada com a Web Audio API: metais, cordas, tímpanos, caixa, sinos e eco de sala.
// Nenhum arquivo de áudio: tudo é composto e tocado em código.
const Musica = (() => {
  const mid = n => 440 * Math.pow(2, (n - 69) / 12);
  const sala = (c, seg) => { const n = c.sampleRate * seg, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); } return b; };

  // Uma cadeia por contexto (compressor + reverb), compartilhada; cada música ganha só um ganho próprio.
  const bases = new WeakMap();
  function base(c, saida) {
    let b = bases.get(c); if (b) return b;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(saida);
    const mestre = c.createGain(); mestre.gain.value = .9; mestre.connect(comp);
    const conv = c.createConvolver(); conv.buffer = sala(c, 1.8); const molhado = c.createGain(); molhado.gain.value = .34; conv.connect(molhado).connect(mestre);
    const bus = c.createGain(); bus.connect(mestre); bus.connect(conv);
    const rb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = rb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    b = { bus, ruido: rb }; bases.set(c, b); return b;
  }
  function montar(c, saida, volume = .9) { const b = base(c, saida), peca = c.createGain(); peca.gain.value = volume; peca.connect(b.bus); return { c, bus: peca, mestre: peca, ruido: b.ruido }; }
  const osc = (M, tipo, f, t, fim, destino, detune = 0) => { const o = M.c.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = detune; o.connect(destino); o.start(t); o.stop(fim); return o; };

  const I = {
    bronze(M, n, t, dur, v) { const c = M.c, f = mid(n), g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 1.1;
      fl.frequency.setValueAtTime(450, t); fl.frequency.exponentialRampToValueAtTime(Math.min(5000, f * 6), t + .09); fl.frequency.exponentialRampToValueAtTime(Math.min(2400, f * 3), t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .05); g.gain.setValueAtTime(v * .85, t + Math.max(.06, dur - .1)); g.gain.linearRampToValueAtTime(0, t + dur + .12);
      [-6, 6].forEach(d => osc(M, 'sawtooth', f, t, t + dur + .2, fl, d)); fl.connect(g).connect(M.bus); },
    cordas(M, n, t, dur, v) { const c = M.c, f = mid(n), g = c.createGain(), fl = c.createBiquadFilter(), lfo = c.createOscillator(), lg = c.createGain(); fl.type = 'lowpass'; fl.frequency.value = 1700;
      lfo.frequency.value = 5.3; lg.gain.value = 7; lfo.connect(lg); lfo.start(t); lfo.stop(t + dur + .8);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.5, dur * .4)); g.gain.setValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .7);
      [-10, 0, 10].forEach(d => { const o = osc(M, 'sawtooth', f, t, t + dur + .8, fl, d); lg.connect(o.detune); }); fl.connect(g).connect(M.bus); },
    timpano(M, n, t, v) { const c = M.c, f = mid(n), g = c.createGain(), o = c.createOscillator(); o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f, t + .12);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .9); o.connect(g).connect(M.bus); o.start(t); o.stop(t + 1);
      const r = c.createBufferSource(), rf = c.createBiquadFilter(), rg = c.createGain(); r.buffer = M.ruido; rf.type = 'lowpass'; rf.frequency.value = 700; rg.gain.setValueAtTime(v * .6, t); rg.gain.exponentialRampToValueAtTime(.001, t + .05); r.connect(rf).connect(rg).connect(M.bus); r.start(t); r.stop(t + .1); },
    caixa(M, n, t, v) { const c = M.c, r = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); r.buffer = M.ruido; f.type = 'highpass'; f.frequency.value = 1800;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); r.connect(f).connect(g).connect(M.bus); r.start(t); r.stop(t + .15);
      const g2 = c.createGain(); g2.gain.setValueAtTime(v * .5, t); g2.gain.exponentialRampToValueAtTime(.001, t + .07); osc(M, 'triangle', 190, t, t + .1, g2); g2.connect(M.bus); },
    prato(M, n, t, v) { const c = M.c, r = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); r.buffer = M.ruido; r.loop = true; f.type = 'highpass'; f.frequency.value = 5500;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.8); r.connect(f).connect(g).connect(M.bus); r.start(t); r.stop(t + 1.9); },
    sino(M, n, t, v, dec = 3) { const f = mid(n); [[1, 1], [2.76, .45], [5.4, .2]].forEach(([k, a]) => { const g = M.c.createGain(); g.gain.setValueAtTime(v * a, t); g.gain.exponentialRampToValueAtTime(.001, t + dec / k); osc(M, 'sine', f * k, t, t + dec, g); g.connect(M.bus); }); },
    baixo(M, n, t, dur, v) { const c = M.c, g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 420; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); osc(M, 'triangle', mid(n), t, t + dur + .05, fl); fl.connect(g).connect(M.bus); },
    acordeao(M, n, t, dur, v) { const c = M.c, f = mid(n), g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 1500;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.setValueAtTime(v, t + dur * .8); g.gain.linearRampToValueAtTime(0, t + dur);
      osc(M, 'square', f, t, t + dur + .05, fl, -7); osc(M, 'sawtooth', f, t, t + dur + .05, fl, 7); fl.connect(g).connect(M.bus); }
  };
  function agendar(M, eventos, bpm, t0) { const b = 60 / bpm; eventos.forEach(([beat, inst, n, dur, v]) => { const t = t0 + beat * b; if (inst === 'timpano' || inst === 'caixa' || inst === 'prato') I[inst](M, n, t, v); else if (inst === 'sino') I.sino(M, n, t, v, dur); else I[inst](M, n, t, dur * b, v); }); }

  const acorde = (beat, dur, notas, inst, v) => notas.map(n => [beat, inst, n, dur, v]);
  const PARTES = {
    // Vitória: fanfarra heroica em Dó maior, 120 bpm
    vitoria: { bpm: 120, ev: () => [
      ...[[0, 67, .5], [.5, 67, .5], [1, 67, .5], [1.5, 72, 2.5], [4, 71, .5], [4.5, 72, .5], [5, 74, .5], [5.5, 76, 2.5], [8, 79, 1.5], [9.5, 77, .5], [10, 76, 1], [11, 74, 1], [12, 81, 1], [13, 79, 1], [14, 79, 2], [16, 84, 4]].map(([b, n, d]) => [b, 'bronze', n, d, .15]),
      ...acorde(0, 4, [48, 55, 60, 64], 'cordas', .06), ...acorde(4, 4, [43, 50, 55, 59], 'cordas', .06), ...acorde(8, 4, [45, 52, 57, 60], 'cordas', .06), ...acorde(12, 2, [41, 48, 53, 57], 'cordas', .06), ...acorde(14, 2, [43, 50, 55, 59], 'cordas', .06), ...acorde(16, 4, [36, 48, 55, 60, 64, 67], 'cordas', .07),
      ...acorde(0, 3.5, [48, 55, 64], 'bronze', .05), ...acorde(4, 3.5, [50, 55, 59], 'bronze', .05), ...acorde(8, 3.5, [52, 57, 60], 'bronze', .05), ...acorde(16, 3.5, [48, 55, 64], 'bronze', .07),
      [0, 'timpano', 36, 0, .5], [4, 'timpano', 36, 0, .35], [8, 'timpano', 36, 0, .35], [12, 'timpano', 43, 0, .4], [14, 'timpano', 43, 0, .45], [16, 'timpano', 36, 0, .8],
      [15, 'caixa', 0, 0, .06], [15.25, 'caixa', 0, 0, .08], [15.5, 'caixa', 0, 0, .1], [15.75, 'caixa', 0, 0, .14], [16, 'prato', 0, 0, .16],
      [16.5, 'sino', 96, 2.5, .05], [17, 'sino', 100, 2.5, .05], [17.5, 'sino', 103, 2.5, .05]] },
    // Derrota: réquiem lento em Ré menor, com sino de igreja
    derrota: { bpm: 80, ev: () => [
      ...[[0, 69, 2], [2, 67, 1], [3, 65, 1], [4, 64, 2], [6, 65, 1], [7, 62, 1], [8, 62, 2], [10, 61, 1], [11, 62, 1], [12, 62, 5]].map(([b, n, d]) => [b, 'bronze', n, d, .08]),
      ...acorde(0, 4, [38, 45, 50, 53, 57], 'cordas', .09), ...acorde(4, 4, [34, 46, 50, 53, 58], 'cordas', .09), ...acorde(8, 2, [31, 43, 50, 55, 58], 'cordas', .09), ...acorde(10, 2, [33, 45, 52, 57, 61], 'cordas', .09), ...acorde(12, 5, [38, 45, 50, 53, 57], 'cordas', .1),
      [0, 'timpano', 38, 0, .5], [2, 'timpano', 38, 0, .25], [4, 'timpano', 38, 0, .4], [8, 'timpano', 38, 0, .4], [12, 'timpano', 38, 0, .55],
      [0, 'sino', 50, 5, .09], [4, 'sino', 50, 5, .08], [8, 'sino', 50, 5, .08], [12, 'sino', 50, 6, .09]] },
    // Tensão: marcha de marinheiro, suave, em Lá menor, 2/4, 8 compassos
    tensao: { bpm: 96, ev: () => {
      const e = [], raiz = [45, 45, 41, 41, 43, 43, 40, 40], quinta = [52, 52, 48, 48, 50, 50, 47, 47];
      for (let c = 0; c < 8; c++) { const b = c * 2;
        e.push([b, 'caixa', 0, 0, .05], [b + .5, 'caixa', 0, 0, .02], [b + 1, 'caixa', 0, 0, .05], [b + 1.5, 'caixa', 0, 0, .02], [b + 1.75, 'caixa', 0, 0, .03], [b, 'timpano', 33, 0, .22], [b + 1, 'timpano', 33, 0, .12],
          [b, 'baixo', raiz[c], .8, .2], [b + 1, 'baixo', quinta[c], .8, .14]); }
      [[0, 69, .5], [.5, 71, .5], [1, 72, .5], [1.5, 71, .5], [2, 69, 1], [3, 64, 1], [4, 72, .5], [4.5, 74, .5], [5, 76, .5], [5.5, 74, .5], [6, 72, 1], [7, 69, 1], [8, 74, .5], [8.5, 76, .5], [9, 77, .5], [9.5, 76, .5], [10, 74, 1], [11, 71, 1], [12, 76, .5], [12.5, 80, .5], [13, 83, .5], [13.5, 80, .5], [14, 80, 1], [15, 76, 1]].forEach(([b, n, d]) => e.push([b, 'acordeao', n, d * .92, .05]));
      e.push(...acorde(0, 16, [45, 52], 'cordas', .035)); return e; } }
  };

  let atual = null, loop = null;
  const pronto = () => (typeof audioOk === 'function' ? audioOk() : typeof ac !== 'undefined' && ac && ac.state === 'running');
  function tocar(nome) { if (!pronto()) return; parar(); const M = montar(ac, ac.destination, .72), p = PARTES[nome]; agendar(M, p.ev(), p.bpm, ac.currentTime + .05); atual = M; }
  function parar() { if (!atual) return; const M = atual; atual = null; try { M.mestre.gain.setTargetAtTime(0, M.c.currentTime, .15); setTimeout(() => { try { M.mestre.disconnect(); } catch (e) { /* já desligado */ } }, 900); } catch (e) { /* ignora */ } }
  function tensao(ligar) {
    if (!ligar) { if (loop) { clearInterval(loop.id); const M = loop.M; loop = null; try { M.mestre.gain.setTargetAtTime(0, M.c.currentTime, .25); setTimeout(() => { try { M.mestre.disconnect(); } catch (e) { /* ok */ } }, 1500); } catch (e) { /* ignora */ } } return; }
    if (loop || !pronto()) return;
    const p = PARTES.tensao, M = montar(ac, ac.destination, .55), dur = 16 * 60 / p.bpm; M.mestre.gain.value = 0; M.mestre.gain.setTargetAtTime(.55, ac.currentTime, .6);
    loop = { M, prox: ac.currentTime + .1 }; loop.id = setInterval(() => { if (!pronto()) return; while (loop.prox < ac.currentTime + 1.5) { agendar(M, p.ev(), p.bpm, loop.prox); loop.prox += dur; } }, 300);
  }
  // Apenas para testes: toca uma peça em qualquer contexto (inclusive OfflineAudioContext).
  function renderizar(c, nome) { const M = montar(c, c.destination), p = PARTES[nome]; agendar(M, p.ev(), p.bpm, .05); }
  // Falha de áudio nunca pode derrubar o jogo: avisa no botão de som e segue.
  const seguro = f => (...a) => { try { return f(...a); } catch (e) { if (typeof erroAudio === 'function') erroAudio(e); } };
  return { vitoria: seguro(() => tocar('vitoria')), derrota: seguro(() => tocar('derrota')), tensao: seguro(tensao), parar: seguro(parar), renderizar };
})();
