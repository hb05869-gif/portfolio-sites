# Arena das Lendas

Mini game de luta 1x1 para navegador, estilo arcade, feito em HTML, CSS e JavaScript puros (sem build, sem biblioteca e **sem imagens**: tudo é desenhado por código num `<canvas>`). Escolha um entre oito lutadores originais, enfrente a CPU em melhor de três rounds e use especiais e super com a barra de energia.

> **Aviso:** os lutadores são personagens **originais**, inspirados só em arquétipos de filme e HQ (herói de teia, soldado de capa, gângster de terno, ninja, guerreira da selva, máquina de guerra, maga e vigilante de adagas). Nenhum usa nome, rosto, uniforme, logo ou arte de personagem protegido, e não há gore nem fatality.

Abrir: [index.html](index.html). Para jogar de verdade pelo servidor: `python3 -m http.server` na raiz do portfólio e abrir `mini-game-arena-lendas/`.

## O que tem

- **Seleção:** grade com os 8 lutadores (miniatura desenhada por código), painel com arquétipo, estilo, especial, super, frase de vitória e barras de Velocidade, Força, Vida e Alcance (calculadas dos números reais do lutador, não decorativas). Oponente **aleatório ou selecionável**, três dificuldades de CPU (Fácil, Normal, Difícil) e botão Lutar.
- **Luta:** arena lateral com andar, pular, agachar, defender, soco leve, chute forte, especial (custa energia) e super (barra cheia). Melhor de 3 rounds de 60 s, barras de vida no topo, relógio, anúncio de round, K.O., tempo esgotado, revanche e voltar à seleção.
- **Visual:** lutadores com esqueleto articulado (poses por ângulo de cada junta), cenário em camadas com parallax e luz diferente a cada round (pôr do sol, noite, amanhecer), torcida, tochas, partículas de impacto, hitstop, tremida de tela nos golpes fortes, rastro de arma, aura no super.
- **Som:** sintetizado (Web Audio), opcional, com voz e efeitos diferentes por lutador. Liga no primeiro toque ou tecla e tem botão de mudo.
- **Controles:** teclado no computador; no celular, botões dentro da tela (direção de um lado, golpes do outro, multitoque); tela "vire o celular" no retrato; tela cheia no computador e no celular deitado.
- **Acessibilidade:** foco visível (contorno de 3 px) em tudo, grade de lutadores navegável por setas, `aria-live` para round, K.O. e resultado, botões com 44 px ou mais, pausa (P, Esc, botão e automática ao perder o foco ou virar o celular), "Efeitos reduzidos" (já ligado se o sistema pede menos movimento: sem tremor, sem clarão, sem balanço da torcida) e estados marcados também com ✓, não só por cor.

## Controles

| Ação | Teclado | Celular |
| --- | --- | --- |
| Andar | `←` `→` ou `A` `D` | setas (esquerda da tela) |
| Pular / agachar | `↑` `W` / `↓` `S` | ↑ / ↓ |
| Soco leve | `J` (ou `Z`) | Soco |
| Chute forte | `K` (ou `X`) | Chute |
| Especial | `L` (ou `C`) | Especial |
| Super | `I` (ou `V`) | Super (anel de energia) |
| Defender | `U` ou `Shift` | Defesa |
| Avanço rápido | toque duplo `←`/`→` | toque duplo nas setas |
| Pausa / tela cheia / som | `P` ou `Esc` / `F` / `M` | botões embaixo, no meio |

## Os lutadores

Cada um tem vida, velocidade, pulo, peso, alcance, golpe leve e forte (com animação própria), especial, super, avanço, som e frase próprios. Números reais do código (`FIGHTERS` em `script.js`):

| Lutador | Vida | Vel. | Leve / Forte (dano) | Especial (custo) | Super |
| --- | --- | --- | --- | --- | --- |
| Aracnídeo Urbano | 92 | 4,0 (pulo mais alto) | 3 / 8, leve encadeia | Teia que puxa (30) | Chuva de teias |
| Capitão Tirano | 124 | 2,6 | 7 / 16 | Raio dos olhos (35), agachar passa por baixo | Voo rasante com raio |
| Chefão de Miami | 100 | 3,0 | 4 / 9 | Rajada de 3 tiros (30) | Rajada longa com recuo |
| Ninja Sombrio | 98 | 3,7 | 4,4 / 9,5 | Lâminas giratórias, duas alturas (30) | Clones de sombra |
| Amazona da Selva | 100 | 3,2 | 4,6 / 9 (lança, alcance longo) | Chicote de energia que puxa (30) | Salto giratório com onda de choque |
| Robô de Aço | 146 | 2,3 | 8 / 17 | Míssil teleguiado lento (40) | Rajada do peito |
| Feiticeira Rubra | 80 | 2,9 (flutua) | 4,4 / 11 (energia, média distância) | Onda que empurra e quebra defesa (35) | Explosão rubra em área |
| Caçadora Noturna | 84 | 4,3 (a mais rápida) | 3 / 6,2, combo de até 3 golpes + forte | Salto giratório por cima do oponente (30) | Chuva de adagas |

Avanço (toque duplo): Aracnídeo salta, Ninja **teleporta** (passa pelo oponente), Feiticeira desliza no ar, os demais dão um passo rápido.

## Como a luta funciona (para quem for revisar o código)

- **Passo fixo de 1/60 s.** Golpes são dados: início (startup), ativo, recuperação, dano, caixa de acerto (alcance e altura), atordoamento, empurrão, hitstop. Há buffer de entrada de 7 passos.
- **Um golpe só acerta uma vez por execução:** cada execução tem um `exec` e cada caixa de acerto tem um `hid`; o log de acertos (`__arena.log()`) é auditado nos testes. Projéteis são caixas próprias, cada uma acerta uma vez.
- **Defesa:** de frente, em pé ou agachado, reduz o dano a 10% (22% no super), sem matar. A onda e a explosão da Feiticeira **quebram a guarda**. Agachar tira o corpo de golpes e raios altos; pular passa por golpes baixos.
- **Energia:** ganha ao bater e ao apanhar, e um pouco com o tempo. Especial gasta o custo marcado na barra, super zera a barra cheia.
- **Sequências:** o dano cai a cada acerto seguido (100, 100, 92, 82, 72, 62, 50%). Quem levanta de uma queda fica invulnerável por um instante.
- **CPU justa:** aperta os mesmos botões do jogador, **não lê as teclas dele** (o código da CPU não toca em nenhuma entrada, o que é verificado por busca no código), enxerga só o que aparece na tela (posição, fase do golpe, projéteis) com atraso de reação (Fácil 26, Normal 17, Difícil 10 passos) e não tem bônus de vida nem de dano. Perto de quem repete ataques ela passa a defender mais, também só com o que viu.

## Ganchos de teste

`window.render_game_to_text()` (estado em JSON), `window.advanceTime(ms)` (avança a lógica em passos fixos), `?seed=N` (mesma semente, mesma luta) e `?manual=1` (relógio manual). `window.__arena` expõe `simulate`, `measure`, `start`, `input`, `log` e `setCtl`, usados pelos testes. Não fazem nada no jogo normal.

## Stack, skills e ferramentas

HTML5, CSS3, JavaScript puro, Canvas 2D e Web Audio. Fonte Russo One (Google Fonts); sem internet entra a fonte do sistema. Testes com Playwright e Google Chrome no Mac, Pillow só para montar as folhas de contato.

**Skills:** só a `frontend-design` estava disponível e foi carregada (a instrução pedia identidade própria por lutador e um único momento marcante). `Impeccable`, `web-design-guidelines`, `webapp-testing`, `game-qa` e outras do manual **não** foram usadas; a revisão foi manual, por print em desktop e celular emulado, e os testes são scripts próprios.

## Limites conhecidos

Veja o relatório em `relatorio/RELATORIO.md` (o que foi testado e o que **não** foi verificado). Resumo: nunca rodou em aparelho real, Safari ou Firefox; o som não foi ouvido; a tela cheia não pôde ser testada no Chrome headless; "jogar em pé" no celular deixa o campo pequeno (fallback); o equilíbrio entre lutadores foi medido só entre CPUs.
