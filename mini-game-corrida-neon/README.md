# Corrida Neon: mini game do portfólio

![Prévia do mini game Corrida Neon](preview.png)

> **Mini game de portfólio, sem marca nem dado real.** Tudo é desenhado por código no canvas: sem imagens, sem biblioteca, sem direitos de terceiros. A "velocidade em km/h" é só um número de exibição.

## O que é

Um jogo de corrida para o navegador. O jogador troca entre três faixas de uma pista neon infinita para desviar de barreiras e pegar losangos. A velocidade sobe com o tempo. Roda em HTML, CSS e JavaScript puros, sem build, e funciona no GitHub Pages.

## O que foi feito

**Jogo**
1. Pista pseudo-3D (perspectiva calculada à mão no canvas 2D): céu com sol listrado, prédios no horizonte, chão em grade e três faixas
2. **Placar** (1 ponto a cada 0,1 de distância; losango vale 50) e **recorde salvo no navegador** (`localStorage`, com `try/catch`: se o navegador bloquear, o jogo funciona sem salvar)
3. **Velocidade crescente**: de 121 a 264 km/h em cerca de 90 s (modo normal). As barreiras nascem mais juntas conforme a velocidade sobe
4. **Justiça das barreiras:** a faixa livre de cada fileira fica a, no máximo, uma faixa da faixa livre da fileira anterior, então sempre dá tempo de chegar nela. Nunca há três barreiras na mesma fileira
5. **Telas:** início, pausa e fim de jogo (com "Novo recorde!"). Pausa automática ao trocar de aba ou perder o foco da janela
6. **Controles:** teclado (`←` `→` ou `A` `D`; `Espaço` começa, pausa e retoma; `P` ou `Esc` pausam), toque (tocar na metade esquerda ou direita do jogo, ou deslizar), mouse e três botões grandes abaixo do jogo
7. **Som opcional**, desligado por padrão (Web Audio, bipes gerados por código)
8. **Modo calmo:** velocidade máxima menor (8,5 contra 12) e mais espaço entre barreiras

**Acessibilidade**
- Jogável só com teclado, com aviso na tela inicial
- Foco visível em tudo; link "Pular para o jogo"; botões de toque com 72 px de altura, e as opções com 48 px
- Barreira (bloco listrado) e bônus (losango) se diferenciam por **forma**, não só por cor
- Placar em HTML real fora do canvas; avisos de início, pausa, fim e a cada 1.000 pontos numa região `aria-live="polite"` (não a cada quadro)
- `prefers-reduced-motion`: liga o Modo calmo, desliga tremor de tela, clarão, balanço dos losangos e a pista animada atrás da tela inicial, e reduz as partículas
- Contraste medido (razão WCAG): texto principal 17,6:1, texto secundário no pior fundo 7,98:1, botão principal 13,4:1; bordas e objetos do jogo (não texto) a partir de 5,55:1

## Stack

HTML, CSS e JavaScript puros. Fonte **Chakra Petch** (Google Fonts, precisa de internet; sem ela entra a fonte do sistema e o jogo funciona igual). Favicon em SVG embutido.

```
mini-game-corrida-neon/
├── index.html
├── style.css
├── script.js
├── preview.png
└── README.md
```

## Skills usadas

- **`frontend-design`** (decisora do design): rodou de fato. Plano de paleta e tipografia feito antes do código e revisado contra o visual "synthwave roxo" padrão (por isso: menta + coral + âmbar sobre azul-noite, sem roxo)
- **Revisora e testadora do combo (Impeccable, web-design-guidelines, webapp-testing): não estavam disponíveis e não rodaram.** No lugar: revisão manual por print (desktop 1440 px e celular 390 px) e testes próprios com Playwright + Google Chrome em modo headless (abaixo). Os prints pegaram dois defeitos, já corrigidos: texto "Pausar" estourando o botão no celular e barreiras desenhadas no topo do jogo depois da batida

## O que foi testado

Servidor local (`python http.server`) e Chrome headless, via Playwright. Zero erro de JS, zero 404 e zero imagem quebrada em todas as telas (o único 404 achado era o `favicon.ico` inexistente, corrigido com o favicon embutido).

- **Fluxo completo no desktop (1440 px):** `Espaço` no botão começa; `P`, `Esc` e `Espaço` pausam e retomam; sem controlar o carro, ele bate e abre a tela de fim; o foco vai para o botão certo em cada tela; recorde salvo e lido de novo depois de recarregar a página
- **Piloto automático** (script que lê as barreiras e troca de faixa): sobreviveu 70 s seguidos, chegando a 10,8 de velocidade (de um máximo de 12), sem bater
- **Celular emulado (390 px, toque):** botões esquerda e direita, toque nas duas metades do jogo, sem rolagem horizontal, alvos de toque medidos
- **`prefers-reduced-motion`:** aviso visível e Modo calmo ligado sozinho
- **Vitrine:** card clica e abre o jogo, "Voltar à vitrine" volta, imagens carregam, sem rolagem horizontal em 1440 px e 390 px

## O que NÃO foi verificado

- **Nunca testado em celular de verdade**, nem em Safari ou Firefox: só Chrome, com toque emulado. Não medi quadros por segundo em aparelho fraco
- **O piloto automático não cobriu os últimos 17 s da rampa** (velocidade de 10,8 a 12, depois de ~87 s) nem uma corrida longa no Modo calmo. A justiça das barreiras nessa faixa é por construção, não por teste
- **O som nunca foi ouvido:** só verifiquei que o botão liga e desliga. Pode estar alto, baixo ou chato
- **Nenhum leitor de tela real** (VoiceOver, NVDA) foi usado: as regiões `aria-live` e a ordem de foco foram conferidas pelo código e por teste automático, não de ouvido
- O jogo exige reflexo. O Modo calmo ajuda, mas não existe versão sem pressão de tempo
- A pausa ao perder o foco da janela pode incomodar quem joga com outra janela ao lado

## Limites conhecidos

- Pontuação sem teto e recorde só local (não há ranking)
- Uma só pista, sem níveis, sem carros inimigos em movimento
- O Modo calmo só vale a partir da próxima corrida

[Ver ao vivo](https://hb05869-gif.github.io/portfolio-sites/mini-game-corrida-neon/)
