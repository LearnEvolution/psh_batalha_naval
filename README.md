![Batalha Naval](banner.svg)

![Node.js](https://img.shields.io/badge/Node.js-sem_dependências-339933?logo=nodedotjs&logoColor=white)
![OpenWrt](https://img.shields.io/badge/OpenWrt-TV_box-00B5E2?logo=openwrt&logoColor=white)

Jogo de batalha naval para jogar pelo navegador do celular, com o servidor rodando numa **TV box reaproveitada** com OpenWrt.

## ⚓ O que tem

- 👥 Duelo entre dois celulares, com convite para quem chega
- 🤖 Partida contra a máquina
- 🎚️ Três níveis: 5 navios (10×10), 8 (12×12) e 12 (15×15)
- 🌊 Água animada, 3 temas, explosões e sons gerados no próprio navegador
- 🏆 Patentes por vitórias, confetes para o vencedor

## 🚀 Como rodar

```
git clone https://github.com/LearnEvolution/psh_batalha_naval.git
cd psh_batalha_naval
node batalha.js
```

Abra `http://IP_DO_SERVIDOR:3006/?sala=amigos`.

## 🎮 Como jogar

1. Digite seu nome, escolha o nível e toque em **Entrar**
2. Posicione a frota (toque num navio para girar) ou use **Sortear**
3. Toque em **Pronto** e ataque. Acertou, joga de novo!

## 🗂️ Arquivos

| Arquivo | Função |
|---|---|
| `batalha.js` | Servidor, regras, máquina e base do jogo |
| `extra.html` | Visual, sons e telas |
| `batalha.init` | Serviço para ligar junto com o OpenWrt |

## 🛠️ Autoria

Projeto de **Cleber Almeida (PSH.Evolution)**: ideia, direção, testes e infraestrutura. Código desenvolvido com ajuda do **Claude**, IA da Anthropic.
