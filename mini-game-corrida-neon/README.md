# Corrida Neon: mini game do portfólio (rodada 2)

![Prévia do mini game Corrida Neon: carro menta com nitro ligado, barreira, carro âmbar e losango na pista, combo x4](preview.png)

> **Mini game de portfólio, sem marca nem dado real.** Tudo é desenhado por código no canvas: sem imagens, sem biblioteca, sem direitos de terceiros. A velocidade em km/h é só um número de exibição (velocidade interna x 22).

## O que é

Um jogo de corrida para o navegador. Você troca entre três faixas de uma pista neon infinita, desvia de barreiras e de carros, junta losangos e usa o nitro. O nível sobe a cada 1.500 pontos. HTML, CSS e JavaScript puros, sem build, funciona no GitHub Pages.

## O que mudou na rodada 2

A rodada 1 foi publicada. Depois disso o código publicado recebeu mudanças diretas (som ligado, carros inimigos, nitro, níveis, combo, raspão, motor), e o jogo ficou quebrado. Esta rodada partiu do **código publicado**, auditou, consertou com teste e melhorou. Não foi reescrito, nem trocou de tecnologia.

### Defeitos encontrados no código publicado (todos reproduzidos antes de consertar)

| # | Defeito | Prova | Conserto |
|---|---|---|---|
| 1 | **O jogo congelava com 0 pontos.** Uma `var level` declarada dentro de `update()` escondia o nível do jogo: velocidade, distância e placar viravam `NaN` no primeiro quadro. Depois o `AudioParam` do motor recusava o valor, lançava erro e **matava o laço do jogo** | Teste na página publicada: `v`, `score` e `dist` = `NaN` em todas as leituras; `Failed to set the 'value' property on 'AudioParam': non-finite` | Variáveis renomeadas; o laço agenda o próximo quadro **antes** de executar, e um erro nunca mais o mata |
| 2 | **Injusto com carros.** Carros mais lentos chegam depois das barreiras da mesma fileira e embaralham a ordem das fileiras, e a garantia de "sempre há uma faixa livre" deixava de valer | O mesmo piloto de planejamento exato, com só o `NaN` consertado no publicado: **0 de 8 vivos em 120 s** (morre aos 44 s, mediana). Na rodada 2: **8 de 8** | O tempo até a próxima fileira soma a folga que os carros levam a mais (x 1,1). A ordem de chegada nunca se inverte |
| 3 | **Raspão pago a toda barreira na faixa ao lado** (regra `distância >= 0,62 e < 1,25` incluía o 1,0 de quem só está passando) | Piloto: 41,7 raspões por minuto no publicado contra 0,0 na rodada 2 | Raspão só paga no desvio de verdade (veja a fórmula) |
| 4 | **Nitro valia x2,9, não x2**: velocidade x1,45 e pontos x2 por cima | Medido: razão pontos/s com nitro cheio = 1,97 x o normal na rodada 2 | Pontos usam a velocidade-base; nitro = no máximo x2 |
| 5 | **Nitro preso**: segurar Shift (ou o botão) e perder o foco da janela, ou pausar, deixava o nitro ligado ao voltar | Teste: `boost` = 0 depois de pausar e continuar | Nitro solta em pausa, batida, perda de foco e início |
| 6 | **Áudio**: sem desbloqueio robusto para iOS; motor com corte seco (estalo); volumes sem limite | Teste de áudio (abaixo) | Veja "Som" |
| 7 | **Spam no leitor de tela**: `aria-live` anunciava a cada 1.000 pontos (a cada ~8 s) | 8 avisos em 90 s, todos de nível ou início | Só início, nível, pausa, retomada e fim |
| 8 | **HUD de 5 caixas** cortava e quebrava no celular | Layout testado em 8 larguras | HUD novo (abaixo) |

## Como o jogo funciona

**Controles.** Teclado: `←` `→` ou `A` `D` trocam de faixa; `Shift`, `↑` ou `W` seguram o nitro; `Espaço` começa, pausa e retoma; `P` e `Esc` pausam. Toque: toque na metade esquerda ou direita do jogo, ou deslize; botões grandes embaixo (72 px de altura); o botão **Nitro** tem 64 px e funciona como barra de carga. Quem não consegue segurar: `Enter` ou `Espaço` no botão Nitro **liga e desliga**.

**Regras e pontuação (fórmula completa)**

| O quê | Regra |
|---|---|
| Pontos pela distância | `10 x velocidade-base x (1 + nitro)` por segundo. `nitro` vai de 0 a 1 (suavizado), então o nitro cheio é **no máximo x2** |
| Velocidade-base | normal: `5,5 + 0,075 x tempo`, com teto 12, subindo 0,4 por nível até +2 (teto 14). Calmo: `4,4 + 0,045 x tempo`, teto 8,5, +0,2 por nível até +1 |
| Nitro | velocidade x`(1 + 0,45 x nitro)`. Começa com 50%, gasta 34% por segundo (barra cheia dura ~3 s), cada losango dá +25% |
| Losango | `50 x combo`. Combo vai de 1 a 5 e zera após 4 s sem pegar losango (50, 100, 150, 200, 250) |
| Raspão | +25. Vale quando a menor distância lateral ao obstáculo, enquanto ele passa pelo seu carro, fica entre 0,62 e 0,97 faixa (desvio no último instante). Parado na faixa ao lado = 1,0 = não vale. No máximo 1 a cada 0,6 s. Não é multiplicado pelo nitro |
| Nível | `1 + piso(pontos / 1.500)`. A cada nível: aviso na tela e por leitor de tela, teto de velocidade maior |
| Carros inimigos | Só a partir do nível 2. Chance por obstáculo: `12% x (nível - 1)`, no máximo 35%. Andam a 85–93% da velocidade da pista. Bateu em barreira ou em carro = fim |
| Fileiras | 1 ou 2 faixas bloqueadas, **sempre uma livre**, a no máximo 1 faixa da livre da fileira anterior. Duas bloqueadas com chance `min(65%, 12% + 55% x dificuldade)`, a partir de dificuldade 0,15. Tempo entre fileiras: normal 1,15 s caindo até 0,85 s; calmo 1,35 s até 1,0 s |
| Ritmo típico | cerca de 100 a 140 pontos por segundo, sem nitro |

**Sobre o recorde de 25.417 do Henrique:** não consigo reproduzir como erro da fórmula base. A pontuação inflada no código publicado vinha do raspão pago a toda barreira vizinha (~42 a 54 por minuto, +17 a +22 pontos por segundo), do nitro x2,9 e de o jogo ter variado muito entre versões. O publicado atual nem pontua (congela em `NaN`), então esse recorde veio de uma versão que eu não vi. Recordes antigos continuam salvos no navegador.

**Pausa automática.** Sair da aba ou perder o foco da janela pausa. A tela de pausa **escreve o motivo** ("Pausei porque a janela perdeu o foco."), mostra pontos e nível, e voltar exige apertar Continuar e vem com **contagem de 3, 2, 1**, para ninguém bater por voltar de surpresa. Decisão: manter, porque num jogo em tempo real perder o foco sem pausar bate o carro sem o jogador ver.

**Som.** Ligado por padrão (pedido do Henrique), mas só toca depois do primeiro gesto do jogador. Um só `AudioContext`, com ganho geral e compressor (pico medido 0,19 de 1,0). O primeiro toque, clique ou tecla cria e retoma o contexto e toca um som silencioso (o truque que libera o iOS/Safari). Motor com subida e descida suaves; ele é solto em pausa, batida, contagem, som desligado e saída da página. Dá para desligar no botão **Som**.

**Efeitos (pelo guia `game-feel`).** Tiers: pequeno (trocar de faixa: som curto), médio (losango: partículas e popup; raspão: popup e tremor leve), grande (batida: tremor por trauma, 0,12 s de hit-stop, clarão, 54 partículas). Rastros de velocidade e vinheta crescem com a velocidade e o nitro; chama e borda âmbar no nitro; aviso grande de nível. O tremor decai em tempo real e o hit-stop só acontece na batida. **Efeitos reduzidos** (liga sozinho com `prefers-reduced-motion`, ou pelo botão): sem tremor, clarão, rastros, balanço dos losangos nem pista animada na tela inicial, e menos partículas.

**HUD novo.** Pontos grandes no canto esquerdo (com "Combo x" quando vale), Recorde, Nível e Velocidade no direito, tudo sobre o jogo, com fundo escuro. O Nitro é o próprio botão, com **barra de carga** e a porcentagem. Some enquanto há tela por cima (início, pausa, fim). No celular de 390 px o jogo, os botões e o nitro cabem na tela de 844 px sem rolar.

**Acessibilidade.** Jogável só com teclado, com aviso na tela. Foco visível. Barreira (bloco listrado), carro (carro âmbar) e losango (losango âmbar) se diferenciam por forma. Contraste medido: pior par de texto **6,00:1** (rótulo do HUD sobre o sol); objetos do jogo a partir de 5,55:1. `aria-live` sem spam. Botão para efeitos reduzidos e Modo calmo.

## Ganchos de teste

- `?seed=123` na URL deixa o sorteio do jogo determinístico.
- `window.render_game_to_text()` devolve o estado em JSON (modo, pontos, nível, velocidade, nitro, combo, objetos com faixa e distância, áudio).
- `window.advanceTime(ms)` avança o jogo em passos de 1/60 s e desenha; a partir da primeira chamada o relógio do navegador deixa de mover o jogo.

## Stack

HTML, CSS e JavaScript puros. Fonte **Chakra Petch** (Google Fonts, precisa de internet; sem ela entra a fonte do sistema). Favicon SVG embutido.

```
mini-game-corrida-neon/
├── index.html
├── style.css
├── script.js
├── preview.png
└── README.md
```

## Skills usadas

Combo do manual: 1 decisora + 1 revisora + 1 testadora.

- **improve-game** (decisora) e **game-qa** (testadora), de `playableintelligence/game-creator`, e **game-feel** (revisora de sensação), de `gamedev-skills/awesome-gamedev-agent-skills`. Instaladas **só essas três**, com `npx skills add ... --skill <nome>` (nenhum dos dois pacotes inteiros), numa pasta descartável fora do portfólio. O que isso significa na prática: são pacotes de **instruções em Markdown**; eu li cada `SKILL.md` e segui o roteiro, **não** foram carregadas como skills da sessão.
  - `improve-game`: usei a estrutura (auditar, pontuar por área, priorizar, implementar, verificar, reportar). As partes de Phaser/Three, `npm run build` e `Constants.js` não se aplicam a um jogo de um arquivo só e foram ignoradas.
  - `game-feel`: usei os tiers, o tremor por trauma com decaimento em tempo real, o hit-stop curto que só o último pedido restaura, os limites de clarão e os controles de efeitos reduzidos.
  - `game-qa`: usei os padrões (pontuar, morrer sem entrada, `render_game_to_text`, `advanceTime`, mobile, relógio controlado). **Os scripts de execução dela (`cdp.mjs`, `browser-test.mjs`) não vieram na cópia instalada**, então os testes rodaram no meu Playwright com o Google Chrome do Mac.
- Revisão visual manual por print (desktop 1440 px e celular 390 px), que pegou dois defeitos que os testes automáticos deixaram passar (HUD aparecendo por trás das telas e, antes, texto estourando no botão).

## O que foi testado

Tudo nos arquivos exatamente como estão nesta entrega. Detalhes e logs no relatório (`relatorio/`).

| Teste | Resultado |
|---|---|
| Piloto automático em tempo simulado (planejamento exato com 150 ms de latência), normal sem nitro, 20 sementes x 240 s | **20/20 vivos**, zero situação sem saída |
| Idem, nitro em rajadas, 20 x 240 s | 20/20 |
| Idem, nitro sempre ligado, 12 x 180 s | 12/12 |
| Modo calmo, 12 x 240 s, e calmo com nitro, 12 x 240 s | 12/12 e 12/12 |
| `prefers-reduced-motion`, 6 x 200 s | 6/6 |
| Folga de tempo (maior folga de cada lado que ainda deixava um caminho livre) | pior caso **150 ms** (normal) e **250 ms** (calmo); decisões com folga menor que 250 ms: 0,00% a 0,10% |
| Controles do teste: sem entrada / com erro de tempo de ±700 ms | bate aos 7,2 s / 0 de 6 vivos (o teste consegue falhar) |
| Raspão: desvio com a tecla de 20 a 800 ms antes de entrar na janela | bate se ≤ 50 ms; **raspão de 80 a 180 ms**; nada se ≥ 220 ms |
| Áudio (contas de osciladores, contexto, pico) | 16/16 |
| Toque e nitro (toque real por CDP, dois dedos, toque longo, perda de foco) | 13/13 |
| Fluxos e regras (teclado, pausa, contagem, recorde, calmo, efeitos, níveis, carros, fórmula) | 32/32 |
| Layout do HUD em 8 larguras (320 a 1440 px), sem rolagem horizontal | 8/8 |
| Console e rede | zero erro de JavaScript e zero 404 em todos os testes |

## O que NÃO foi verificado

- **Celular de verdade**, Safari e Firefox: só Google Chrome, com toque emulado. O toque longo foi testado por CDP; o menu de "Copiar/Pesquisar" do iOS e do Android é comportamento do sistema e **não pude reproduzir**. A proteção (sem seleção, sem menu de contexto, `touch-action`, `-webkit-touch-callout`) está implementada e passa no emulador. Zoom por pinça não foi testado.
- **Som ouvido de verdade.** Medi contagem de osciladores, estado do contexto e pico de amplitude; não sei se está agradável, alto ou baixo. O desbloqueio do iOS usa o truque padrão, **não foi testado em iPhone**. A chave de silêncio do iPhone pode mudar o que se ouve.
- **Leitor de tela real** (VoiceOver, NVDA): `aria-live`, ordem de foco e nomes foram conferidos por código e por teste automático.
- **Desempenho em aparelho real.** O custo de JavaScript por quadro é 0,08 ms sem limite e 0,31 a 0,45 ms com CPU 4x e 6x mais lenta, mas o Chrome sem tela trava em 60 fps e **não mede a GPU**.
- **Dificuldade para uma pessoa.** O piloto prova que **sempre existe saída**, não que é fácil. Com erro aleatório de ±200 ms em todo toque, nem o piloto cauteloso sobrevive (0 de 10, também no calmo); com ±100 ms sobrevive 10 de 10. Quem erra o tempo por mais de ~150 ms em uma manobra apertada perde. O Modo calmo ajuda, mas não elimina a pressão de tempo.
- Tela cheia em celular deitado (há regra de CSS, sem print), `localStorage` bloqueado, fonte do Google offline.
- A vitrine **não foi alterada** nesta rodada; o texto do card ainda não cita carros e nitro (sugestão: atualizar).

## Autoavaliação no formato da skill `improve-game` (nota minha, subjetiva, de 1 a 5)

| Área | Publicado | Rodada 2 |
|---|---|---|
| Gameplay e sensação | 1 (congelava) | 4 |
| Visual e polimento | 3 | 4 |
| Fim de jogo e UI | 3 | 4 |
| Áudio | 1 (erro matava o laço) | 3 (sem ouvir) |
| Restart seguro | 2 | 4 (10 corridas seguidas sem vazar nada) |
| Desempenho | ? | 3 (sem aparelho real) |
| Mobile | 2 | 3 (sem aparelho real) |
| Invariantes e testes | 1 | 5 |

## Limites conhecidos

- Pontuação sem teto; recorde só local.
- Uma só pista. Depois do nível 6 o teto de velocidade para de subir (a dificuldade segue pela densidade das fileiras).
- O Modo calmo, o Som e os Efeitos só mudam a próxima corrida (calmo) ou valem na hora (som e efeitos).
