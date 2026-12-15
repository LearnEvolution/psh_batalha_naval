// Pontuação e troféus. Tudo fica guardado no próprio aparelho (localStorage).
const Placar = (() => {
  const CHAVE = 'placar';
  const TROFEUS = [
    { id: 'primeira', icone: '🥇', nome: 'Primeira vitória', dica: 'Vença uma partida' },
    { id: 'semBaixas', icone: '🛡️', nome: 'Sem baixas', dica: 'Vença sem perder nenhum navio' },
    { id: 'olhoAguia', icone: '🎯', nome: 'Olho de águia', dica: 'Vença com 70% de precisão ou mais' },
    { id: 'relampago', icone: '⚡', nome: 'Relâmpago', dica: 'Vença com 30 tiros ou menos' },
    { id: 'sequencia', icone: '🔥', nome: 'Em chamas', dica: 'Vença 3 partidas seguidas' },
    { id: 'amigo', icone: '🤝', nome: 'Duelo de amigos', dica: 'Vença um amigo' },
    { id: 'dificil', icone: '🏴‍☠️', nome: 'Lobo do mar', dica: 'Vença no nível Difícil' },
    { id: 'insano', icone: '💀', nome: 'Lenda insana', dica: 'Vença no nível Insano' },
    { id: 'veterano', icone: '⚓', nome: 'Veterano', dica: 'Jogue 10 partidas' },
    { id: 'mil', icone: '💎', nome: 'Mil pontos', dica: 'Some 1.000 pontos' }
  ];
  const MULT = { facil: 1, medio: 1.5, dificil: 2, insano: 3 };
  const vazio = () => ({ total: 0, partidas: 0, vitorias: 0, sequencia: 0, melhor: 0, trofeus: {} });
  const ler = () => { try { return { ...vazio(), ...JSON.parse(localStorage.getItem(CHAVE)) }; } catch (e) { return vazio(); } };

  // d = { venceu, nivel, contraMaquina, tiros, acertos, afundou, perdeu, restaram }
  function registra(d) {
    const p = ler(), precisao = d.tiros ? Math.round(d.acertos / d.tiros * 100) : 0;
    let base = d.acertos * 10 + d.afundou * 50;
    if (d.venceu) base += 300 + precisao * 3 + d.restaram * 40;
    const pontos = Math.round(base * (MULT[d.nivel] || 1));
    p.total += pontos; p.partidas++; p.melhor = Math.max(p.melhor, pontos);
    p.sequencia = d.venceu ? p.sequencia + 1 : 0;
    if (d.venceu) p.vitorias++;
    const ganhou = {
      primeira: d.venceu, semBaixas: d.venceu && d.perdeu === 0, olhoAguia: d.venceu && d.tiros >= 10 && precisao >= 70,
      relampago: d.venceu && d.tiros <= 30, sequencia: p.sequencia >= 3, amigo: d.venceu && !d.contraMaquina,
      dificil: d.venceu && d.nivel === 'dificil', insano: d.venceu && d.nivel === 'insano', veterano: p.partidas >= 10, mil: p.total >= 1000
    };
    const novos = TROFEUS.filter(t => ganhou[t.id] && !p.trofeus[t.id]);
    novos.forEach(t => { p.trofeus[t.id] = Date.now(); });
    try { localStorage.setItem(CHAVE, JSON.stringify(p)); } catch (e) { /* sem espaço: ignora */ }
    return { pontos, precisao, novos, total: p.total };
  }
  return { TROFEUS, ler, registra };
})();
