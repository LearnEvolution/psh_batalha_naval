<div align="center">

![Batalha Naval](banner.svg)

[![Jogar agora](https://img.shields.io/badge/🎮_JOGAR_AGORA-e0b04a?style=for-the-badge)](https://psh-batalha-naval.onrender.com)

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Canvas](https://img.shields.io/badge/Canvas_2D-0e5a78?style=for-the-badge)
![Web Audio](https://img.shields.io/badge/Web_Audio_API-c2650c?style=for-the-badge)
![OpenWrt](https://img.shields.io/badge/Roda_no_OpenWrt-00b5e2?style=for-the-badge)

*O primeiro acesso pode levar cerca de 1 minuto (servidor gratuito acordando).*

</div>

<div align="center">
<img src="docs/menu.jpg" width="23%" alt="Menu inicial">
<img src="docs/batalha.jpg" width="23%" alt="Batalha com explosão">
<img src="docs/vitoria.jpg" width="23%" alt="Tela de vitória">
<img src="docs/derrota.jpg" width="23%" alt="Tela de derrota">
</div>

## 🌊 O jogo
Batalha Naval multiplayer para celular: posicione a frota, desafie um amigo ou enfrente a máquina e afunde todos os navios inimigos. Abre direto no navegador, **sem instalar nada**.

## ⚓ Destaques
- 🤖 **Campanha contra a máquina**: Fácil → Médio → Difícil → Insano, com progresso salvo.
- 👥 **Duelo online** por link de convite ou por número de sala.
- 🧠 **IA diferente em cada nível** (veja a tabela abaixo). A máquina nunca enxerga a sua frota.
- 💥 **Cinema no celular**: explosões com partículas, respingos, tela tremendo, vibração e som sintetizado.
- 🌅 **Vitória e derrota em cena**: nascer do sol com fogos de artifício e estrelas por precisão; ou um navio em chamas afundando entre fumaça e brasas, tudo desenhado em Canvas 2D.
- 🎼 **Trilha sonora composta em código**: fanfarra de vitória, réquiem de derrota e uma marcha de marinheiro que entra quando resta o último navio. Metais, cordas, tímpanos e sinos sintetizados com a Web Audio API, sem arquivos de áudio.
- 🏆 **Pontuação e 10 troféus** (precisão, sequência de vitórias, nível Insano e mais). O progresso fica salvo no próprio aparelho.
- 🎨 **3 temas** (Oceano, Patrulha noturna, Alvorada) e botão de som.
- ❓ **Tutorial ilustrado** dentro do jogo.
- 🏆 Patentes por vitórias.

## 🎯 Níveis

| Nível | Navios | Tabuleiro | Como a máquina joga |
|:-:|:-:|:-:|---|
| 🟢 Fácil | 5 | 10×10 | Atira ao acaso e só às vezes persegue um acerto |
| 🔵 Médio | 8 | 12×12 | Ao acertar, ataca as casas vizinhas |
| 🟠 Difícil | 12 | 15×15 | Segue a linha do navio atingido e busca em xadrez |
| 🔴 Insano | 7 | 15×15 | Calcula onde os navios restantes ainda cabem e tem **20 s por tiro** |

## 🕹️ Como jogar
1. Escolha o nível e toque em **Jogar contra a máquina**, ou em **Desafiar um amigo**.
2. Posicione os navios: toque no mar, use **Girar**, **Limpar** ou **Sortear**, e confirme em **Pronto!**
3. Toque no mar inimigo para atirar. Acertou, joga de novo.
4. Afunde todos os navios para vencer. Contra a máquina, a vitória libera o próximo nível.

**Com um amigo:** toque em **Desafiar um amigo** e em **Convidar** para enviar o link, ou combinem um número de sala em **Entrar com número**.

## 🧭 Como funciona
O servidor guarda todo o estado da partida e **valida cada jogada**; o navegador só desenha e envia pedidos. Isso impede trapaças como atirar duas vezes seguidas ou espiar a frota do rival.

```mermaid
sequenceDiagram
  participant A as 📱 Jogador 1
  participant S as ⚙️ Servidor Node.js
  participant B as 📱 Jogador 2
  A->>S: posiciona a frota (validada)
  B->>S: posiciona a frota (validada)
  loop a cada ~1 s
    A->>S: tiro / atualização
    S-->>A: só o que o jogador pode ver
    B->>S: atualização
    S-->>B: só o que o jogador pode ver
  end
```

**Decisões de projeto**
- **Zero dependências**: só o módulo `http` do Node. Roda até em um roteador (o serviço limita o Node a 64 MB).
- **HTTP simples em vez de WebSocket**: menos código, funciona atrás de qualquer proxy.
- **Proteções**: limite de pedidos por IP, limite de salas, tamanho máximo de requisição e salas inativas removidas após 5 minutos.
- **Tailwind CSS v4 compilado**: o estilo é gerado em `publico/estilo.css` e versionado, então o servidor continua sem nenhuma dependência para rodar. O Tailwind só é usado no desenvolvimento.
- **Efeitos 100% sintetizados**: sons pela Web Audio API e partículas no Canvas, sem arquivos de áudio.

## 🚀 Como rodar

**Computador ou Termux (Android)**
```bash
git clone https://github.com/LearnEvolution/psh_batalha_naval.git
cd psh_batalha_naval
node batalha.js          # porta 3006
# ou: PORT=3007 node batalha.js
```
Abra `http://localhost:3006`. Para jogar com alguém na mesma rede Wi-Fi, use o IP do aparelho, por exemplo `http://192.168.1.10:3006`.

Requer **Node.js 18 ou superior**.

**Mexendo no visual (Tailwind)**
```bash
npm install      # só para desenvolver; baixa o Tailwind
npm run css      # gera publico/estilo.css
```
A paleta (`fundo`, `painel`, `ouro`, `facil`...) fica em `fonte/entrada.css`. Navegadores recentes são necessários (Chrome 111+, Safari 16.4+, Firefox 128+).

**Em um roteador OpenWrt** — o arquivo `batalha.init` é um serviço `procd` que inicia o jogo no boot, com reinício automático e limite de memória.

## 🗂️ Estrutura
```
batalha.js     servidor, regras, máquina e página base
extra.html     interface: efeitos, sons, menus e tutorial
ajuda/         fotos do tutorial dentro do jogo
docs/          imagens deste README
batalha.init   serviço para OpenWrt
fonte/         entrada do Tailwind (paleta) e CSS próprio das animações
ferramentas/   script que compila o CSS
publico/       estilo.css gerado, cenas.js (vitória e derrota), musica.js (trilha sonora) e placar.js (pontos e troféus)
```

## 🔭 Próximos passos
- Reorganizar o front-end em arquivos separados e adicionar testes automatizados das regras.
- Converter também a tela de jogo e os painéis para classes Tailwind.
- Ranking online.

## 👨‍💻 Autoria
**Cleber Almeida (PSH.Evolution)**: ideia, direção, testes e publicação. Código desenvolvido com ajuda do **Claude**, IA da Anthropic.

© 2026 Cleber Almeida. Todos os direitos reservados.
