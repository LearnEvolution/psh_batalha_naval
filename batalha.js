// Batalha Naval PSH.Evolution - rodar: node batalha.js  (porta 3006, sem npm install)
const http = require('http');
const NIVEIS = {facil:[10,[5,4,3,3,2]],medio:[12,[5,4,4,3,3,3,2,2]],insano:[15,[5,4,3,3,2,2,2]],dificil:[15,[5,5,4,4,3,3,3,3,2,2,2,2]]};
let N = 10, FROTA = NIVEIS.facil[1];
const salas = new Map();

const celulas = s => Array.from({ length: s.l }, (_, i) => (s.y + (s.v ? i : 0)) * N + s.x + (s.v ? 0 : i));
function frotaValida(f) {
  if (!Array.isArray(f) || f.length !== FROTA.length) return false;
  const usadas = new Set();
  return f.every((s, i) => s && s.l === FROTA[i] && Number.isInteger(s.x) && Number.isInteger(s.y) &&
    s.x >= 0 && s.y >= 0 && s.x + (s.v ? 1 : s.l) <= N && s.y + (s.v ? s.l : 1) <= N &&
    celulas(s).every(c => !usadas.has(c) && usadas.add(c)));
}
const afundado = (s, tiros) => celulas(s).every(c => tiros.includes(c));

function acao(d) {
  const nome = String(d.sala || 'mar').slice(0, 20);
  let sala = salas.get(nome);
  if (!sala || sala.p.every(p => Date.now() - p.visto > 60000)) {
    if (salas.size >= 500) return { erro: 'Muitas salas abertas. Tente depois.' };
    salas.set(nome, sala = { p: [], vez: 0, fim: null, nivel: ['facil','medio','dificil','insano'].includes(d.nivel) ? d.nivel : 'facil' });
  }
  sala.t = Date.now(); [N, FROTA] = NIVEIS[sala.nivel];
  const id = String(d.id || '').slice(0, 40);
  let eu = sala.p.findIndex(p => p.id === id);
  if (eu < 0) {
    // vaga de quem sumiu há mais de 1 minuto é liberada
    const sumiu = sala.p.findIndex(p => Date.now() - p.visto > 60000);
    if (sala.p.length < 2) eu = sala.p.length;
    else if (sumiu >= 0) { eu = sumiu; sala.p.forEach(p => { p.frota = null; p.tiros = []; }); sala.fim = null; }
    else return { erro: 'Sala cheia. Use outro nome no fim do link: ?sala=nome' };
    sala.p[eu] = { id, frota: null, tiros: [] };
  }
  const p = sala.p[eu];
  p.visto = Date.now();
  if (d.nome) p.nome = String(d.nome).slice(0, 14);
  const o = sala.p[1 - eu];
  if (d.a === 'pronto' && !p.frota && frotaValida(d.frota)) p.frota = d.frota;
  if (d.a === 'tiro' && o && o.frota && p.frota && sala.fim === null && sala.vez === eu &&
      Number.isInteger(d.c) && d.c >= 0 && d.c < N * N && !p.tiros.includes(d.c)) {
    p.tiros.push(d.c);
    if (o.frota.every(s => afundado(s, p.tiros))) sala.fim = eu;
    else if (!o.frota.some(s => celulas(s).includes(d.c))) sala.vez = 1 - eu; // acertou, joga de novo
  }
  if (d.a === 'revanche' && sala.fim !== null) {
    sala.p.forEach(x => { x.frota = null; x.tiros = []; });
    sala.vez = 1 - sala.fim; sala.fim = null;
  }
  if (sala.nivel === 'insano' && p.frota && o && o.frota && sala.fim === null) {
    if (!sala.prazo) sala.prazo = Date.now() + 20000;
    else if (Date.now() > sala.prazo) { sala.vez = 1 - sala.vez; sala.prazo = Date.now() + 20000; }
    if (d.a === 'tiro' && p.tiros[p.tiros.length - 1] === d.c) sala.prazo = Date.now() + 20000;
  } else sala.prazo = 0;
  const cheias = o && o.frota ? o.frota.flatMap(celulas) : [];
  return {
    restam: sala.prazo ? Math.ceil((sala.prazo - Date.now()) / 1000) : 0,
    nivel: sala.nivel, nomeRival: o ? o.nome : '', rival: !!o && Date.now() - o.visto < 30000, rivalPronto: !!(o && o.frota),
    frota: p.frota, vez: sala.vez === eu, fim: sala.fim === null ? null : sala.fim === eu,
    meus: p.tiros.map(c => [c, cheias.includes(c)]),
    deles: o ? o.tiros.map(c => [c, !!p.frota && p.frota.some(s => celulas(s).includes(c))]) : [],
    afundados: o && o.frota ? o.frota.filter(s => sala.fim !== null || afundado(s, p.tiros)) : []
  };
}
setInterval(() => salas.forEach((s, n) => { if (Date.now() - s.t > 3600000) salas.delete(n); }), 60000);

const HTML = `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Batalha Naval</title>
<small>PSH.Evolution</small><h1>BATALHA NAVAL</h1><div id="msg">Toque para embarcar</div>
<button id="ini">Entrar no combate</button>
<div id="jogo" hidden><canvas id="mar" width="500" height="500"></canvas>
<div id="arr"><button id="gira">Girar</button><button id="sort">Sortear</button><button id="ok">Pronto!</button></div>
<button id="rev" hidden>Revanche</button><canvas id="mini" width="500" height="500" hidden></canvas></div>
<script>
let N=10,$=i=>document.getElementById(i),FROTA=[5,4,3,3,2],NOMES=['Porta-aviões','Encouraçado','Cruzador','Submarino','Destróier'];
const sala=new URLSearchParams(location.search).get('sala')||'';
const id=sessionStorage.id||(sessionStorage.id=Math.random().toString(36).slice(2));
let frota=[],vertical=false,est=null,ac,parts=[],vistos=null,ocupado=false;
const cel=s=>Array.from({length:s.l},(_,i)=>(s.y+(s.v?i:0))*N+s.x+(s.v?0:i));
const cabe=s=>s.x+(s.v?1:s.l)<=N&&s.y+(s.v?s.l:1)<=N&&!cel(s).some(c=>frota.flatMap(cel).includes(c));
function sortear(){frota=[];for(const l of FROTA){let s;do{s={l,x:Math.random()*N|0,y:Math.random()*N|0,v:Math.random()<.5}}while(!cabe(s));frota.push(s)}}
// sons gerados no próprio celular
function nota(f,q,d,tipo,vol){const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+q;o.type=tipo;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}
function ruido(d,freq,vol,q){const n=ac.sampleRate*d,b=ac.createBuffer(1,n,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=freq;g.gain.value=vol;s.connect(f).connect(g).connect(ac.destination);s.start(ac.currentTime+(q||0))}
function marcha(){[392,392,523,392,523,659].forEach((f,i)=>nota(f,i*.16,.15,'sawtooth',.12));for(let i=0;i<8;i++)ruido(.08,3000,.3,i*.14)}
function explode(){ruido(1.4,700,1.6);nota(55,0,.8,'sine',.9);navigator.vibrate&&navigator.vibrate(250);document.body.classList.add('treme');setTimeout(()=>document.body.classList.remove('treme'),500)}
function agua(){nota(900,0,.25,'sine',.15);ruido(.6,2500,.5,.2)}
function efeito(cv,c,acerto){const x=c%N*50+25,y=(c/N|0)*50+25;for(let i=0;i<45;i++){const a=Math.random()*7,v=Math.random()*4;parts.push({cv,x,y,dx:Math.cos(a)*v,dy:Math.sin(a)*v-2,vida:40+Math.random()*20,cor:acerto?['#fff3a0','#ff9d1e','#e8361a','#444'][i%4]:['#fff','#bfe9f2'][i%2]})}}
function navio(g,s,morto){g.save();g.translate(s.x*50,s.y*50);if(s.v){g.translate(50,0);g.rotate(Math.PI/2)}const w=s.l*50;
g.fillStyle='#0006';g.beginPath();g.ellipse(w/2,30,w/2,19,0,0,7);g.fill();
const gr=g.createLinearGradient(0,8,0,42);gr.addColorStop(0,morto?'#555':'#c3ced3');gr.addColorStop(1,morto?'#1c1c1c':'#4d5c65');g.fillStyle=gr;
g.beginPath();g.moveTo(5,13);g.lineTo(w-30,9);g.quadraticCurveTo(w,18,w-2,25);g.quadraticCurveTo(w,32,w-30,41);g.lineTo(5,37);g.closePath();g.fill();
g.fillStyle=morto?'#333':'#77868e';g.fillRect(w*.38,16,w*.24,18);g.fillStyle='#2b363c';
if(s.l===5){g.fillRect(12,19,w-45,12);g.strokeStyle='#fff';g.setLineDash([8,6]);g.beginPath();g.moveTo(18,25);g.lineTo(w-40,25);g.stroke();g.setLineDash([])}
else for(const p of [.2,.76]){g.beginPath();g.arc(w*p,25,8,0,7);g.fill();g.fillRect(w*p,21,18,3);g.fillRect(w*p,27,18,3)}g.restore()}
function desenha(cv,t){const g=cv.getContext('2d'),gr=g.createLinearGradient(0,0,500,500);gr.addColorStop(0,'#1583a3');gr.addColorStop(1,'#06384f');g.fillStyle=gr;g.fillRect(0,0,500,500);
g.strokeStyle='#bff0ff30';g.lineWidth=3;for(let y=12;y<500;y+=25){g.beginPath();for(let x=0;x<=500;x+=20)g.lineTo(x,y+Math.sin(x/35+t/500+y)*5);g.stroke()}
g.lineWidth=1;g.strokeStyle='#ffffff30';for(let i=50;i<500;i+=50){g.strokeRect(i,-1,0,502);g.strokeRect(-1,i,502,0)}
const jogando=est&&est.frota&&est.rivalPronto,meu=cv.id==='mini'||!jogando;
const navios=meu?frota:est.afundados,tiros=!jogando?[]:meu?est.deles:est.meus;
navios.forEach(s=>navio(g,s,!meu||cel(s).every(c=>tiros.some(a=>a[0]===c))));
for(const [c,a] of tiros){const x=c%N*50+25,y=(c/N|0)*50+25;if(a){for(let i=0;i<3;i++){g.fillStyle=['#e8361acc','#ff9d1ecc','#fff3a0'][i];g.beginPath();g.arc(x,y-i*4,16-i*5+Math.sin(t/80+i+c)*2,0,7);g.fill()}}else{g.strokeStyle='#fffc';g.lineWidth=3;g.beginPath();g.arc(x,y,9+Math.sin(t/300+c)*2,0,7);g.stroke()}}
for(const p of parts)if(p.cv===cv.id){g.fillStyle=p.cor;g.fillRect(p.x,p.y,6,6)}}
function anima(t){for(const p of parts){p.x+=p.dx;p.y+=p.dy;p.dy+=.12;p.vida--}parts=parts.filter(p=>p.vida>0);desenha($('mar'),t);desenha($('mini'),t);requestAnimationFrame(anima)}
async function envia(extra){try{const r=await(await fetch('/api',{method:'POST',body:JSON.stringify({sala,id,...extra})})).json();trata(r)}catch(e){$('msg').textContent='Sem conexão. Tentando de novo...'}}
function trata(r){if(r.erro){$('msg').textContent=r.erro;return}
const antes=est;est=r;if(r.frota)frota=r.frota;else if(antes&&antes.frota)sortear();
const n=[r.meus.length,r.deles.length];
if(vistos){if(n[0]>vistos[0]){const [c,a]=r.meus[n[0]-1];ruido(.3,500,1);setTimeout(()=>{a?explode():agua();efeito('mar',c,a)},300)}
if(n[1]>vistos[1]){const [c,a]=r.deles[n[1]-1];a?explode():agua();efeito('mini',c,a)}
if(antes.afundados.length<r.afundados.length)setTimeout(marcha,1200);
if(!(antes.frota&&antes.rivalPronto)&&r.frota&&r.rivalPronto)marcha();
if(!antes.rival&&r.rival)nota(880,0,.4,'square',.2);
if(antes.fim===null&&r.fim!==null)setTimeout(()=>r.fim?marcha():[300,250,200,150].forEach((f,i)=>nota(f,i*.3,.35,'triangle',.3)),1500)}
vistos=n;const jog=r.frota&&r.rivalPronto;
$('arr').hidden=!!r.frota;$('mini').hidden=!jog;$('rev').hidden=r.fim===null;
$('msg').textContent=r.fim!==null?(r.fim?'🏆 Vitória! Frota inimiga no fundo do mar':'💥 Sua frota foi destruída'):
!r.frota?'Toque no mar para posicionar: '+(NOMES[frota.length]||'tudo pronto!')+(r.rival?'':' (aguardando rival)'):
!jog?'Aguardando o rival posicionar a frota':!r.rival?'O rival saiu do alcance...':
(r.vez?'🎯 Sua vez! Atire no mar inimigo':'⏳ Inimigo mirando...')+' | Afundados: '+r.afundados.length+'/'+FROTA.length}
$('mar').onclick=e=>{if(!est)return;const b=$('mar').getBoundingClientRect(),x=(e.clientX-b.left)/b.width*N|0,y=(e.clientY-b.top)/b.height*N|0,c=y*N+x;
if(!est.frota){const i=frota.findIndex(s=>cel(s).includes(c));if(i>=0){frota=[];$('msg').textContent='Frota recolhida, posicione de novo';return}
if(frota.length<FROTA.length){const s={l:FROTA[frota.length],x,y,v:vertical};if(cabe(s)){frota.push(s);nota(200,0,.2,'square',.2);$('msg').textContent=NOMES[frota.length]?'Agora: '+NOMES[frota.length]:'Frota completa! Toque em Pronto'}else $('msg').textContent='Não cabe aí'}}
else if(est.vez&&est.fim===null&&est.rivalPronto)envia({a:'tiro',c})};
$('gira').onclick=()=>{vertical=!vertical;$('msg').textContent='Próximo navio '+(vertical?'em pé':'deitado')};
$('sort').onclick=()=>{sortear();$('msg').textContent='Frota sorteada. Toque em Pronto'};
$('ok').onclick=()=>{if(frota.length<FROTA.length)$('msg').textContent='Faltam navios';else envia({a:'pronto',frota})};
$('rev').onclick=()=>{frota=[];envia({a:'revanche'})};
$('ini').onclick=async()=>{ac=new(window.AudioContext||window.webkitAudioContext)();$('ini').hidden=true;$('jogo').hidden=false;marcha();requestAnimationFrame(anima);
const volta=async()=>{await envia({});setTimeout(volta,900)};volta()};
</script></html>`;

http.createServer({ requestTimeout: 10000, headersTimeout: 5000 }, (req, res) => { if (abuso(req)) { res.writeHead(429); return res.end(); }
  if (req.method === 'POST' && req.url === '/api') {
    let corpo = '';
    req.on('data', c => { corpo += c; if (corpo.length > 2000) req.destroy(); });
    req.on('end', () => {
      try {
        const r = acao(JSON.parse(corpo));
        res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(r));
      } catch (e) { res.writeHead(400); res.end(); }
    });
    return;
  }
  if (req.url === '/estilo.css') return require('fs').readFile(__dirname + '/publico/estilo.css', (e, css) => { res.writeHead(e ? 404 : 200, { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'no-cache' }); res.end(css); });
  const pub = /^\/(cenas|placar|musica)\.js$/.exec(req.url);
  if (pub) return require('fs').readFile(__dirname + '/publico/' + pub[1] + '.js', (e, src) => { res.writeHead(e ? 404 : 200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' }); res.end(src); });
  const foto = /^\/ajuda\/([1-5])\.jpg$/.exec(req.url);
  if (foto) return require('fs').readFile(__dirname + '/ajuda/' + foto[1] + '.jpg', (e, img) => { res.writeHead(e ? 404 : 200, { 'Content-Type': 'image/jpeg' }); res.end(img); });
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(HTML.replace('</html>', () => extra() + '</html>'));
}).listen(process.env.PORT || 3006, () => console.log('Batalha Naval no ar, porta ' + (process.env.PORT || 3006)));
function extra(){try{return require('fs').readFileSync(__dirname+'/extra.html','utf8')}catch(e){return ''}}
//BOT
const acaoBase = acao;
const sorte = n => Math.random() * n | 0;
const vivo = x => !!x && Date.now() - x.visto < 30000;
const maquina = new Map(), pedidos = new Map();
function sortearCpu(nivel) {
  const [t, f] = NIVEIS[nivel], lista = [], usadas = new Set();
  for (const l of f) {
    let s, c;
    do { s = { l, x: sorte(t), y: sorte(t), v: Math.random() < .5 }; c = celulas(s); }
    while ((s.v ? s.y : s.x) + l > t || c.some(k => usadas.has(k)));
    c.forEach(k => usadas.add(k)); lista.push(s);
  }
  return lista;
}
function mira(s) {
  const [eu, bot] = s.p, todas = [...Array(N * N).keys()], tiro = new Set(bot.tiros);
  const livre = c => c >= 0 && c < N * N && !tiro.has(c);
  const fundos = eu.frota.filter(n => afundado(n, bot.tiros)), mortos = new Set(fundos.flatMap(celulas));
  const feridos = new Set(eu.frota.flatMap(celulas).filter(c => tiro.has(c) && !mortos.has(c)));
  const um = l => l[sorte(l.length)];
  const viz = c => [c - N, c + N, c % N ? c - 1 : -1, c % N < N - 1 ? c + 1 : -1];
  const perto = [...feridos].flatMap(viz).filter(livre);
  if (s.nivel === 'insano') { // conta onde os navios restantes ainda cabem
    const restam = eu.frota.filter(n => !fundos.includes(n)).map(n => n.l), peso = new Array(N * N).fill(0);
    for (const l of restam) for (const v of [false, true]) for (let y = 0; y + (v ? l : 1) <= N; y++) for (let x = 0; x + (v ? 1 : l) <= N; x++) {
      const cs = celulas({ l, x, y, v });
      if (cs.some(c => mortos.has(c) || (tiro.has(c) && !feridos.has(c)))) continue;
      const w = 1 + 50 * cs.filter(c => feridos.has(c)).length;
      cs.forEach(c => { if (!tiro.has(c)) peso[c] += w; });
    }
    const max = Math.max(...todas.filter(livre).map(c => peso[c]));
    return um(todas.filter(c => livre(c) && peso[c] === max));
  }
  if (s.nivel === 'dificil') { // segue a linha do navio atingido
    const linha = [...feridos].flatMap(c => viz(c).filter((v, i) => livre(v) && feridos.has(viz(c)[i ^ 1])));
    if (linha.length) return um(linha);
  }
  if (perto.length && (s.nivel !== 'facil' || Math.random() < .4)) return um(perto);
  const xadrez = todas.filter(c => livre(c) && (c % N + (c / N | 0)) % 2 === 0);
  return um(s.nivel === 'dificil' && xadrez.length ? xadrez : todas.filter(livre));
}
function contraCpu(d) {
  if (d.novo) salas.delete(d.sala);
  const r = acaoBase(d), s = salas.get(d.sala);
  if (r.erro || !s) return r;
  if (!s.cpu) { s.cpu = true; s.p[1] = { id: 'cpu', nome: 'Máquina', frota: null, tiros: [] }; }
  const [eu, bot] = s.p;
  bot.visto = Date.now();
  if (!bot.frota) bot.frota = sortearCpu(s.nivel);
  if (eu.frota && s.fim === null && s.vez === 1) {
    if (Date.now() - (s.jogou || 0) > 1500) { acaoBase({ sala: d.sala, id: 'cpu', a: 'tiro', c: mira(s) }); s.jogou = Date.now(); }
  } else s.jogou = Date.now();
  return acaoBase({ ...d, a: undefined });
}
acao = function (d) {
  const base = String(d.base || 'mar').slice(0, 20), id = String(d.id || '').slice(0, 40), nome = String(d.nome || 'Alguém').slice(0, 14);
  let p = pedidos.get(base), m = maquina.get(base);
  if (p && !vivo(p)) { pedidos.delete(base); p = null; }
  if (!vivo(m)) m = null;
  if (p && p.id === id) p.visto = Date.now();
  if (d.cpu) {
    if (p && p.id === id && p.status === 'aceito') return { ir: true, nivel: p.nivel };
    if (!m || m.id === id) maquina.set(base, m = { id, nome, visto: Date.now() });
    const dono = m.id === id && p && p.id !== id;
    if (dono && d.a === 'aceitar') { p.status = 'aceito'; salas.delete(base); maquina.delete(base); return { ir: true, nivel: p.nivel }; }
    if (dono && d.a === 'esperar') p.status = 'espere';
    const r = contraCpu(d);
    if (dono && p.status !== 'aceito') r.desafio = { nome: p.nome, adiado: p.status === 'espere' };
    r.sala = d.sala;
    return r;
  }
  if (m && m.id === id) { maquina.delete(base); m = null; }
  if (m && !(p && p.id === id && p.status === 'aceito')) {
    if (!p) pedidos.set(base, p = { id, nome, nivel: d.nivel, visto: Date.now(), status: 'novo' });
    return { ocupado: m.nome, adiado: p.id === id && p.status === 'espere' };
  }
  const s = salas.get(base);
  if (d.novo && s && !s.p.some(x => x.id !== id && vivo(x))) salas.delete(base);
  const r = acaoBase({ ...d, sala: base });
  if (p && p.status === 'aceito' && salas.get(base) && salas.get(base).p.length === 2) pedidos.delete(base);
  r.sala = base;
  return r;
};
//SEG
const acaoJogo = acao;
setInterval(() => {
  for (const mapa of [maquina, pedidos]) mapa.forEach((v, k) => { if (!vivo(v)) mapa.delete(k); });
  salas.forEach((s, n) => { if (Date.now() - s.t > 300000) salas.delete(n); });
}, 10000);
acao = function (d) {
  if (!d || typeof d !== 'object') return { erro: 'Pedido inválido' };
  if (d.a === 'criar') d.a = undefined;
  if (maquina.size + pedidos.size > 2000) return { erro: 'Servidor cheio' };
  const id = String(d.id || '').slice(0, 40), eu = '~' + id.slice(0, 18);
  if (!id || id === 'cpu' || (String(d.base || '').startsWith('~') && d.base !== eu) || (d.cpu ? d.sala !== eu : !d.base)) return { erro: 'Pedido inválido' };
  if (d.a === 'sair') {
    const base = String(d.base).slice(0, 20), s = salas.get(base);
    if (s) s.p.forEach(p => { if (p.id === id) p.visto = 0; });
    salas.delete(eu);
    for (const mapa of [maquina, pedidos]) mapa.forEach((v, k) => { if (v.id === id) mapa.delete(k); });
    return { saiu: true };
  }
  return acaoJogo(d);
};
//ANTI
function abuso(req) {
  const ip = String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim();
  const agora = Date.now();
  if (!abuso.m || agora - abuso.t > 10000) { abuso.m = new Map(); abuso.t = agora; }
  const n = (abuso.m.get(ip) || 0) + 1;
  abuso.m.set(ip, n);
  return n > 600 || abuso.m.size > 5000;
}
