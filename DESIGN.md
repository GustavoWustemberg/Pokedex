# DESIGN — Pokédex "Caderno de Campo" (inspirada em Legends: Arceus)

**Direção:** caderno de pesquisa de campo da Galaxy Team. Papel creme, tinta preta, um único acento laranja. Painéis cortados em ângulo, linhas finas em vez de sombras, tipografia serifada grande.

## Paleta (fechada, 5 cores)
- `--ink` #16120d — fundo escuro / texto
- `--paper` #ece3cd — papel creme
- `--tan` #b9ab87 — linhas e texto secundário
- `--bark` #2b2218 — painéis escuros
- `--ember` #e8742a — acento (seleção, barras, foco)

## Fontes
- Display: Cormorant Garamond (títulos, nomes, números grandes)
- Texto/UI: Barlow Condensed (rótulos, listas, chips), caixa-alta com tracking

## Regras
- Sem sombras suaves nem gradientes; usar linhas de 1px (`--tan`) e cortes diagonais (`clip-path`).
- Raio de borda 0. Cantos cortados em 45°.
- Acento só em: item selecionado, barras de stats, foco, número do registro.
- Animação: entradas deslizantes curtas (200–400ms, ease-out), barras que preenchem, crossfade de sprite. Respeitar `prefers-reduced-motion`.
- Sons: sintetizados via WebAudio (sem assets), desligáveis.
- Um detalhe memorável: o marcador em losango que desliza entre itens da lista.

## Exceção: cores de tipo
Os 18 tipos usam cores próprias (classes .t-*), só nos selos de tipo, como no jogo. Fora disso vale a paleta de 5 cores.

## Times
Salvos em localStorage (chave pokedex.teams.v1), até 6 Pokémon por time, vários times.

## Revisão 2 — Referência do jogo (Legends: Arceus)
Layout refeito a partir de print do jogo: cartão de informações à esquerda (faixa com Nº e nome, moldura da imagem, medidas, texto, poder base) e lista à direita em barras escuras arredondadas, com a selecionada em creme e seta dourada. Paleta agora azul-marinho (--ink #1a2034, --bark #283152, --abyss #0f1320) + creme + dourado (--ember #e9a825). Fonte única: Zen Kaku Gothic New (substitui a serifada). Bordas arredondadas (pílulas) passam a valer; a regra de raio 0 foi aposentada.

## Ficha completa
Não repete o cartão da tela principal (nome/descrição/medidas/habitat/captura ficam só lá). Mostra: visualizador de sprites por jogo e formas, atributos completos + efetividade de tipos, evolução com requisitos e habilidades com descrição.

## Revisão 3
Ficha completa sem abas: só atributos + efetividade (evolução, habilidades e registro ficam no cartão principal, agora com requisito de evolução e descrição das habilidades). Carregamento: pokébola girando com a tampa abrindo e fechando (PokeLoader); o véu só aparece se a espera passar de ~250ms.
