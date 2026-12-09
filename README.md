# Pokédex — Caderno de Campo

Pokédex inspirada no visual de Pokémon Legends: Arceus. Feita com Next.js (App Router), TypeScript e framer-motion. Dados da [PokéAPI](https://pokeapi.co).

## Recursos

- Lista dos 1025 Pokémon com busca, filtros (geração, tipo, favoritos) e navegação por teclado
- Ficha com registro, atributos, evolução (clicável) e habilidades
- Sprites de cada jogo (Red/Blue até Ultra Sun/Ultra Moon), frente/costas/shiny, formas alternativas (Mega, regionais, Gigantamax)
- Times salvos no navegador (localStorage), análise de fraquezas em comum e link de compartilhamento
- Textos traduzidos para PT-BR em tempo de execução (a PokéAPI não tem português), com cache local
- Sons de interface sintetizados e grito do Pokémon

## Rodando

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## Atalhos

`↑` `↓` navegam · `PageUp`/`PageDown` pulam 10 · `Enter` abre a ficha · `Esc` volta

Decisões de design em [DESIGN.md](DESIGN.md).
