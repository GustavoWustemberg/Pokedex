# Pokédex — Caderno de Campo

Uma Pokédex com 1025 Pokémon, inspirada no visual de **Pokémon Legends: Arceus**: cartão de informações à esquerda, lista em barras à direita, sprites de cada jogo e times salvos no navegador.

**[Ver ao vivo](https://pokedex-gustavowustembergs-projects.vercel.app)** · Next.js 16 · TypeScript · framer-motion · Vitest · Vercel

[![CI](https://github.com/GustavoWustemberg/Pokedex/actions/workflows/ci.yml/badge.svg)](https://github.com/GustavoWustemberg/Pokedex/actions/workflows/ci.yml)

![Tela principal com a Mega X do Charizard](docs/home.png)

<table>
  <tr>
    <td width="50%"><img src="docs/ficha.png" alt="Ficha completa com sprites e atributos"></td>
    <td width="50%"><img src="docs/times.png" alt="Painel de times com fraquezas em comum"></td>
  </tr>
  <tr>
    <td align="center"><sub>Ficha completa: sprites por jogo, atributos e efetividade de tipos</sub></td>
    <td align="center"><sub>Times salvos, com fraquezas em comum</sub></td>
  </tr>
</table>

<p align="center"><img src="docs/mobile.png" alt="Versão mobile" width="260"></p>

## O que tem

- **Lista dos 1025 Pokémon** com busca, filtros (geração, tipo, favoritos) e navegação pelo teclado. A lista é virtualizada, então só renderiza o que está na tela.
- **Cartão de informações** no formato do jogo: medidas, habitat, evolução com requisito, habilidades com descrição e poder base.
- **Formas alternativas** (Mega, Gigantamax, regionais): trocam imagem, tipos, medidas e atributos.
- **Sprites por jogo**, de Red/Blue a Ultra Sun/Ultra Moon, em frente, costas e shiny, com o grito de cada Pokémon.
- **Efetividade de tipos** de qualquer Pokémon e forma (fraco a, resiste a, imune a).
- **Times** salvos no `localStorage`, com análise de fraquezas em comum e **link de compartilhamento** (`/?time=Nome:6,130,25`).
- **Favoritos**, sons de interface sintetizados (WebAudio, sem arquivos) e carregamento com pokébola animada.
- **Responsivo** e com navegação por teclado (`↑` `↓` `PageUp` `PageDown` `Enter` `Esc`).

## De onde veio

Este projeto começou como um app em Create React App, hoje descontinuado. Foi reescrito do zero em Next.js 16 (App Router), TypeScript e framer-motion, com testes em Vitest, CI no GitHub Actions e deploy contínuo na Vercel.

## Rodando

```bash
npm install
npm run dev          # http://localhost:3000
```

| Script | O que faz |
| --- | --- |
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` / `npm start` | build e servidor de produção |
| `npm run typecheck` | TypeScript sem emitir arquivos |
| `npm test` | testes (Vitest) |

Requer Node 20 ou superior.

## Como está organizado

```
app/          layout, página e estilos globais (CSS puro com tokens)
components/   Dex (tela principal), Ficha, Teams, Feedback (toast/confirmação), PokeLoader
lib/          pokeapi (dados e tabela de tipos), forms, teams, favorites, translate, sound
tests/        testes das funções puras
DESIGN.md     direção visual e decisões de design
```

## Decisões técnicas

- **Dados**: tudo vem da [PokéAPI](https://pokeapi.co), com cache em memória por requisição e pré-carregamento dos vizinhos da lista.
- **Estado compartilhado**: a forma escolhida (Mega, Gigantamax…) fica no `Dex` e é usada pelo cartão e pela ficha, então os dois mostram sempre a mesma coisa.
- **Sem biblioteca de UI**: o visual é CSS próprio, com tokens em `app/globals.css`. As decisões estão no [DESIGN.md](DESIGN.md).
- **Acessibilidade**: foco visível, diálogos que prendem o foco, `prefers-reduced-motion` respeitado.

## Limitações conhecidas

- **Tradução**: a PokéAPI não tem textos em português, então descrições e habilidades são traduzidas em tempo de execução por um serviço automático, com cache no navegador. É *best effort*: pode errar termos do jogo e, se o serviço estiver indisponível, o texto aparece em inglês.
- **Sem modelos 3D**: o jogo mostra o Pokémon em 3D, aqui são as artes oficiais e os sprites.
- **Depende da PokéAPI**: se ela estiver fora do ar, a lista não carrega.

## Aviso

Projeto de fã, sem fins comerciais e **sem vínculo com Nintendo, Game Freak, Creatures ou The Pokémon Company**. Pokémon e os nomes de personagens são marcas dos seus respectivos donos. As imagens e dados vêm da PokéAPI, e o layout é apenas inspirado em Pokémon Legends: Arceus; nenhum arquivo, fonte ou som do jogo foi usado.

## Licença

O código está sob a [licença MIT](LICENSE). Isso não cobre as imagens e marcas de Pokémon.