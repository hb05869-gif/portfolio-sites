# Corrida Neon: mini game do portfólio (rodada 4)

![Prévia do mini game Corrida Neon: carro esportivo menta com lanternas e aerofólio numa pista de cinco faixas que faz uma curva à direita, à noite, com o feixe do farol acompanhando a curva, barreiras, carros do tráfego e um losango](preview.png)

> **Mini game de portfólio, sem marca nem dado real.** Tudo é desenhado por código no canvas: sem imagens, sem biblioteca, sem direitos de terceiros. Nada de arte, música ou nome de outro jogo foi copiado. A velocidade em km/h é só um número de exibição (velocidade interna x 22).

## O que é

Um jogo de corrida para o navegador. Você troca entre **cinco faixas** de uma pista neon infinita, desvia de barreiras e dos carros do tráfego, passa colado neles para ganhar nitro, junta losangos e atravessa portais de checkpoint. A corrida **começa de dia, escurece, acende os faróis, pega chuva e amanhece**, um trecho por nível. HTML, CSS e JavaScript puros, sem build, funciona no GitHub Pages.

## O que mudou na rodada 4

1. **Farol alinhado com a pista, inclusive nas curvas.** A pista da rodada 3 era reta (não existia curva nenhuma), então não havia o que o farol acompanhar. Esta rodada **acrescentou curvas suaves, só visuais**: a lógica continua em cinco faixas, a colisão e a justiça não mudam (a faixa do meio é sempre a faixa 2; curva nenhuma muda quem bate em quem). O feixe do farol agora é um polígono feito de fatias de profundidade que usam **a mesma projeção da pista** (`xAt`, que inclui a curva), então ele é projetado sobre o asfalto e dobra junto. São dois cones: luz baixa (larga e curta) e luz alta (estreita e mais longa). Na chuva o feixe é mais forte (pista molhada). Em reta o feixe é reto.
2. **Outros carros trocam de faixa, com seta antes.** De vez em quando um carro pisca a seta (lanterna âmbar do lado do destino mais uma seta ao lado do carro, a 2,5 piscadas por segundo, abaixo do limite de 3 por segundo) por 0,8 a 1,4 s e então passa para a faixa vizinha em 0,4 s. Regras de justiça: (a) só começa se o carro ainda levar pelo menos seta + 0,4 s + 0,25 s para chegar até você (em velocidade máxima quase nenhum carro troca); (b) durante a seta e a troca o carro conta como ocupando **as duas faixas**; (c) a troca só vale se a fileira continuar com pelo menos uma faixa livre e se a regra "de qualquer faixa aberta da fileira anterior dá para chegar a uma aberta da seguinte com 1 troca" continuar valendo nos dois lados, contando as duas faixas do carro que se mexe; (d) nunca pega a faixa de um losango da própria fileira; (e) se o carro se aproximar rápido demais durante a seta (nitro), ele desiste. Com movimento reduzido a seta fica **acesa, sem piscar**. No modo calmo a seta dura mais.
3. **Carro com cara de carro de verdade.** O carro do jogador e os do tráfego foram redesenhados por trás: silhueta com para-choque, porta-malas, cabine com coluna C, vidro traseiro com reflexo e terceira luz de freio, retrovisores, lanternas, placa, escapamentos, pneus e sombra de contato. Quatro carrocerias para o tráfego (táxi âmbar, SUV azul, esportivo violeta e hatch prata); o carro do jogador é um esportivo menta com aerofólio e luz de borda neon. Ele **rola nas curvas** (pende para fora da curva) e inclina ao trocar de faixa; os carros do tráfego guinam um pouco ao trocar de faixa. As lanternas brilham à noite e na chuva, e as chamas do nitro saem dos dois escapamentos.
4. **Mantido sem mudança de regra:** 5 faixas, nitro, losangos, clima, controles de toque, "vire o celular", tela cheia, recorde e acessibilidade. As 255 verificações de regressão da rodada 3 foram reexecutadas e passaram.

Efeitos colaterais da pista nova (honestos): a pista agora converge a um ponto de fuga verdadeiro no horizonte (antes terminava com ~5% de largura); o custo por quadro variou de -0,2 a +0,4 ms conforme o cenário (medido, 8 cenários).

## O que mudou na rodada 3

Pedido do Henrique (07/12/2026) → o que foi feito.

| Pedido | O que entrou |
|---|---|
| Mais dinâmico: ritmo, resposta dos comandos, sensação de velocidade | Postes de luz correndo nos dois lados (o que mais dá sensação de velocidade); velocidade inicial 5,5 → 6,0 e subida 0,075 → 0,085 por segundo; direção responde mais rápido (20/s em vez de 16/s) e **segurar a tecla ou o botão repete a troca de faixa**; portal de checkpoint a cada nível; ultrapassagem, raspão, losango e portal enchem o nitro |
| Comandos touch dentro da tela | Esquerda/direita embaixo à esquerda, **nitro (segurar) embaixo à direita** com anel que mostra a carga, pausa, som e tela cheia no canto. Alvos de 44 px ou mais, sem selecionar texto, sem menu de contexto, sem zoom |
| Celular em pé: "vire o celular" | Tela cheia de aviso com ícone animado; **o jogo pausa sozinho** ao virar e mostra o motivo; botão "Jogar em pé mesmo assim" (para quem não pode girar o aparelho) |
| Tela cheia no deitado e no desktop | Celular deitado preenche a tela e na 1ª corrida pede a tela cheia (e tenta travar deitado no Android). Desktop: botão no canto e tecla **F**. Sair da tela cheia durante a corrida pausa e explica |
| Mais faixas | 3 → **5 faixas** |
| Ultrapassagens com carros NPC, mantendo obstáculos e faixa livre | Carros em 3 cores (âmbar, azul, violeta) desde o nível 1; **ultrapassagem** paga e enche nitro; barreiras continuam; regra de justiça nova e mais forte (abaixo) |
| Moedas enchendo o nitro mais rápido | Losango: **+25% → +40%** do nitro |
| Dia → noite/chuva "tipo Top Gear", leve no canvas | Ciclo de 6 estágios por nível; farol à noite; pista molhada com respingos e reflexo; aviso na tela antes da chuva; sprites pré-desenhados e modo leve automático |

## Como o jogo funciona

**Controles.**

| | Teclado | Toque | Mouse |
|---|---|---|---|
| Trocar de faixa | `←` `→` ou `A` `D` (segurar repete) | botões embaixo à esquerda (segurar repete), ou deslizar, ou tocar a metade esquerda/direita | clicar na metade esquerda/direita |
| Nitro | `Shift`, `↑` ou `W` (segurar) | botão embaixo à direita (segurar) | botão Nitro (segurar) |
| Pausar | `Espaço`, `P` ou `Esc` | botão no canto | botão no canto |
| Tela cheia | `F` | botão no canto (não existe no iPhone) | botão no canto |
| Som | `M` | botão no canto | botão no canto |

Quem não consegue segurar o nitro: `Enter` ou `Espaço` no botão Nitro **liga e desliga**.

**Regras e pontuação (fórmulas completas)**

| O quê | Regra |
|---|---|
| Pontos pela distância | `10 x velocidade-base x (1 + nitro)` por segundo. `nitro` vai de 0 a 1 (suavizado), então o nitro cheio é **no máximo x2** |
| Velocidade-base | normal: `6,0 + 0,085 x tempo`, teto 12,5, +0,4 por nível até +2 (teto 14,5). Calmo: `4,6 + 0,048 x tempo`, teto 8,8, +0,2 por nível até +1 |
| Nitro | velocidade x`(1 + 0,45 x nitro)`. Começa com 50%, gasta 34% por segundo (barra cheia dura ~3 s). **Enchem:** losango +40%, ultrapassagem +10%, raspão +6%, portal de checkpoint +20% |
| Losango | `50 x combo`. Combo vai de 1 a 5 e zera após 4 s sem pegar losango |
| Ultrapassagem | **+30 x encadeamento** (até x4, janela de 5 s). Vale quando um carro passa colado em você (a menos de 1,3 faixa) depois de ter chegado perto da sua linha e você **trocou de faixa nos últimos 1,6 s**. Parado ao lado do tráfego não paga |
| Raspão | +25 (só em barreira). Vale quando a menor distância lateral ao obstáculo, enquanto ele passa pelo seu carro, fica entre 0,62 e 0,97 faixa. Parado na faixa ao lado = 1,0 = não vale. No máximo 1 a cada 0,6 s |
| Nível | `1 + piso(pontos / 1.500)`. A cada nível: aviso na tela e por leitor de tela, teto de velocidade maior, **portal de checkpoint** e mudança de luz/clima |
| Carros do tráfego | Chance por obstáculo: `min(42%, 10% + 6% x (nível - 1))`. Andam a 85–93% da velocidade da pista. Bateu em barreira ou em carro = fim |
| Fileiras | 1 a 4 faixas bloqueadas (no calmo, até 3), **sempre pelo menos uma livre**. Tempo entre fileiras: normal 1,15 s caindo até 0,85 s; calmo 1,35 s até 1,0 s; na chuva +12% |

**Regra de justiça (nova, mais forte).** Na rodada 2 a regra era "a faixa livre fica a no máximo 1 faixa da livre anterior". Com 5 faixas isso **não basta**: quem estava numa faixa aberta que não era "a" livre podia ficar a 3 faixas da próxima saída. Eu achei isso rodando o piloto de teste (veja "Defeitos que eu mesmo achei"). Agora: **de qualquer faixa que estava aberta na fileira anterior, dá para chegar a uma faixa aberta da próxima com no máximo 1 troca de faixa.** Se o sorteio não cumpre, a fileira bloqueia menos faixas. O efeito é um ritmo natural: fileiras difíceis (uma só saída) vêm em sequência e depois abrem.

**Luz e clima (por nível, o ciclo se repete a cada 6).**

| Nível | Estágio | Luz | Chuva |
|---|---|---|---|
| 1 | Dia | dia | não |
| 2 | Entardecer | sol listrado neon (o visual original) | não |
| 3 | Noite | lua, estrelas, **faróis acesos** | não |
| 4 | Noite com chuva | noite | sim |
| 5 | Amanhecer | entardecer | não |
| 6 | Chuva de dia | dia fechado | sim |

A luz muda aos poucos (dia → noite em ~7 s) e a chuva chega em ~3 s. **Aviso antes:** no começo do nível aparece o nome do nível e do trecho ("Nível 4 · Noite com chuva", "Chuva: pista molhada, o carro derrapa mais"), e o leitor de tela anuncia. **Chuva:** a pista só fica molhada de verdade depois de as gotas aparecerem (~1 s); aí o carro segue o comando mais devagar (12/s em vez de 20/s) e há respingos nas rodas e reflexo nas barreiras. **Para não punir injustamente**, as fileiras ganham 12% mais tempo na chuva, mudar uma faixa continua levando menos de 0,25 s, e as barreiras e carros ficam desenhados por cima da névoa, sempre legíveis. **Sem relâmpago** nem clarão (fotossensibilidade).

**Telas e layout.**

- **Desktop:** o jogo fica na página (16:9). Botão de tela cheia ou `F`: o jogo cobre a janela, o HUD e o nitro crescem junto com a tela.
- **Celular deitado:** o jogo preenche a tela (sem cabeçalho nem rodapé), com controles dentro. A 1ª corrida pede a tela cheia. Onde a tela cheia não existe (iPhone), o jogo preenche a janela do mesmo jeito.
- **Celular em pé:** aviso "Vire o celular". "Jogar em pé mesmo assim" libera o jogo em pé, com os mesmos controles; vale só até girar.
- Dentro do jogo em tela cheia há link "Voltar à vitrine" nas telas de início, pausa e fim.

**Pausa automática.** Sair da aba, perder o foco da janela, **virar o celular** ou **fechar a tela cheia** pausa. A tela de pausa escreve o motivo, mostra pontos e nível, e voltar exige apertar Continuar e vem com contagem de 3, 2, 1.

**Som.** Ligado por padrão, mas só toca depois do primeiro gesto. Um só `AudioContext`, com compressor. Motor, efeitos e agora **chuva** (ruído filtrado, bem baixo, que sobe e desce com a chuva). Tudo é solto em pausa, batida, som desligado e saída da página. Dá para desligar no botão do canto, em `M` ou no chip.

**Desempenho ("leve no canvas").** Barreiras, carros, losango e o carro do jogador são **sprites desenhados uma vez** (com o brilho neon já dentro) e só esticados com `drawImage`; o brilho por `shadowBlur`, que era o maior custo, saiu do laço. Os brilhos das bordas, lâmpadas, chama e portal são traços largos e fracos por baixo do forte. O sol, a lua, as nuvens e os prédios são pré-renderizados (3 céus, misturados por transparência). O canvas tem teto de ~3,2 milhões de pixels (tela cheia em monitor grande). Se o aparelho não dá conta (quadro médio acima de 30 ms por ~1,5 s), o **modo leve** liga sozinho: canvas com ~65% da resolução e metade da chuva e dos rastros.

**Efeitos reduzidos** (liga sozinho com `prefers-reduced-motion`, ou pelo botão): sem tremor, clarão, rastros de velocidade, balanço dos losangos nem pista animada na tela inicial; menos partículas; **chuva mais leve** (22 gotas, mais lentas e fracas); o ícone do aviso de rotação fica parado.

**Acessibilidade.** Jogável só com teclado. Foco visível. Barreira (bloco listrado), carros (silhueta de carro, 3 cores) e losango (losango âmbar) se diferenciam por forma. Contraste calculado do texto do HUD sobre o pior fundo possível (céu branco de dia): 5,05:1 o rótulo e 9,2:1 o texto principal. Botões de ícone e de toque a partir de 44 px. Rótulos fixos nos botões com estado (`aria-pressed`). O aviso de rotação é um diálogo, o foco vai para ele (não para o botão, para Espaço/Enter não ativarem sem querer) e o jogo atrás fica inerte. `aria-live` só em início, nível/clima, pausa, retomada e fim.

## Referências absorvidas e o que ficou de fora

Lista do TechTudo (15 jogos) e o Top Gear/Freegear, lidos pelas notas da pasta `06-referencias/jogos` (**não consegui abrir a página do TechTudo e não joguei nenhum deles**).

| Veio de | Entrou |
|---|---|
| Racing Limits | ultrapassagem em tráfego e raspão alimentam o nitro; nitro separado; dia/noite; esquerda/direita + nitro no toque |
| Night City Racing, Turbo OutRun, Virtua Racing | neon, noite, pseudo-3D, checkpoint (o portal por nível) |
| Top Gear / Freegear | dia escurecendo para noite, farol, chuva que muda visibilidade e aderência, nitro limitado, cenário que muda por trecho, pseudo-3D |
| **Não entrou** | botões de toque trocáveis de lado (PolyTrack); câmera; contra o tempo; drift; **combustível/pit** (Top Gear); mais de um cenário de fundo (os prédios são os mesmos, só a luz e o clima mudam) |

## Ganchos de teste

Nada disso aparece na interface.

- `?seed=123`: sorteio do jogo determinístico.
- `?level=N`: começa no nível N (com os pontos desse nível) para ver e medir cada clima.
- `?freeze=1`: o nível não sobe (o clima do estágio fica fixo).
- `?nohit=1`: modo ensaio, nada bate (serve para testar toque e layout sem morrer).
- `?lite=1`: liga o modo leve desde o começo.
- `?curve=X` (de -1 a 1): fixa a curvatura da pista (sem isso a pista tem curvas próprias, que começam depois de ~40 de distância). `?beam=straight`: faz o farol apontar reto, como na rodada 3 (controle de teste: tem de falhar nas curvas). `?beam=off`: apaga o feixe (para isolar o feixe numa diferença de prints). `?npc=0`: desliga a troca de faixa dos carros. `window.__setBeam(m)` troca o modo do feixe e redesenha o mesmo quadro.
- `window.render_game_to_text()`: estado em JSON (modo, pontos, nível, faixas, clima, layout, objetos com faixa, distância e velocidade, áudio).
- `window.advanceTime(ms)`: avança o jogo em passos de 1/60 s e desenha; a partir da 1ª chamada o relógio do navegador deixa de mover o jogo.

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

**Nenhuma skill foi carregada, nem na rodada 3 nem na rodada 4.** O manual (`06-referencias/manual-skills-claude.md`) indica, para site que já existe, Impeccable + unslop + webapp-testing; essas não estão instaladas neste Mac. Fiz a revisão manual por print (desktop 1440 e 1920, celular deitado em 4 tamanhos, em pé, tablet) e testei com Playwright e o Google Chrome do Mac, que é o que a `webapp-testing` faria. As skills de jogo da rodada 2 (`improve-game`, `game-qa`, `game-feel`) **não foram reinstaladas nem relidas**; o método (piloto automático de teste, ganchos de leitura, prints) é o mesmo.

## O que foi testado na rodada 4

| Teste | Resultado |
|---|---|
| **Farol alinhado**: mesmo quadro com e sem feixe, diferença isola o feixe, mede onde o centro do feixe cai entre as bordas da pista em cada linha (esperado = faixa do jogador) | 8 cenários (reta, curva direita/esquerda, chuva, jogador na faixa 0 e na 4, curva fraca): desvio no percentil 90 de **0,002 a 0,040** da largura da pista. **Controle** (`?beam=straight`) nas curvas: **0,12 a 0,22**, ou seja, o teste falha quando o farol está errado |
| **Troca de faixa, piloto atento** (vê a seta, trata as duas faixas como ocupadas), 66 corridas (normal, nitro, calmo, movimento reduzido) | **66/66 vivos**, zero quadro sem saída; 1,6 a 8 trocas por minuto; nenhuma sem seta; seta mínima 0,80 s; tempo mínimo até chegar 1,41 s |
| Controle: mesmas sementes **sem** troca (`npc=0`) | 16/16 e placar mediano parecido (44 310 contra 44 100 com trocas) |
| Controle: piloto **distraído** (ignora a seta) | **10/16**: 6 mortes por carro que trocou de faixa (a seta importa) |
| Controle: erro de tempo de ±200 ms (piloto cauteloso) | 0/10 na rodada 4 **e 0/10 no código da rodada 3** e 0/10 com `npc=0`: é o piloto que erra, não a troca de faixa. Com ±100 ms: 10/10 nos três |
| Custo por quadro (1440x900, 1920x1080, dia, noite, chuva, leve) | rodada 3: 3,3 a 8,6 ms; rodada 4: 3,7 a 8,8 ms |
| Regressão da rodada 3 (layout 156, toque 20, clima 13, jogabilidade 9, fluxos 32, áudio 25) | **255/255** |

Logs e scripts em `relatorio/`. O que segue abaixo é o teste da rodada 3, mantido como referência (**não foi reexecutado por inteiro**, só as suítes acima).

## O que foi testado (rodada 3)

Tudo nos arquivos exatamente como estão nesta entrega (os três hashes estão em `relatorio/hashes-testados.txt`). Logs em `relatorio/`.

| Teste | Resultado |
|---|---|
| Piloto automático em tempo simulado (planejamento exato com 150 ms de latência), normal sem nitro, 20 sementes x 240 s | **20/20 vivos**, zero situação sem saída |
| Idem, nitro em rajadas, 20 x 240 s / nitro sempre, 12 x 180 s | 20/20 / 12/12 |
| Modo calmo, 12 x 240 s, e calmo com nitro, 12 x 240 s | 12/12 e 12/12 |
| `prefers-reduced-motion`, 6 x 200 s | 6/6 |
| Controles do piloto: sem entrada / com erro de tempo de ±700 ms | bate aos 3,6 s / 0 de 6 vivos (o teste consegue falhar) |
| Layout em 16 tamanhos (320x568 a 1920x1080, toque e mouse), jogando e com pausa: tudo dentro do palco, nada sobre nada, alvos de 44 px ou mais, sem rolagem horizontal; aviso de rotação; tela cheia (botão, tecla F, sair pausa, sem API como no iPhone) | 156/156 |
| Toque real por CDP: nitro segurado, 1 toque = 1 faixa, segurar repete, dois dedos, toque longo sem seleção nem menu, deslizar, perda de foco com o dedo no nitro | 20/20 |
| Clima: cada estágio converge para a luz e a chuva certas, transições graduais (luz até 0,15/s, chuva até 0,34/s), direção mais lenta no molhado (0,13 s seco, 0,23 s molhado), 11% menos fileiras na chuva | 13/13 |
| Jogabilidade: ultrapassagens (15,7 por minuto no piloto), losango +40%, ultrapassagem +10%, portal +20%, encadeamento até x4, parado na faixa do meio por 90 s = zero ultrapassagem | 9/9 |
| Fluxos e regras da rodada 2 (teclado, pausa, contagem, recorde, calmo, efeitos, níveis, fórmula do nitro) | 32/32 |
| Áudio (osciladores, contexto, pico, **chuva** ligando e parando, 7 corridas sem vazar fonte) | 25/25 |
| Console e rede | zero erro de JavaScript e zero 404 em todos os testes |

## O que NÃO foi verificado (rodada 4)

- **Seta legível em celular real e em velocidade alta**: a seta é pequena a distância (mínimo de 8,5 px). Só vi em prints.
- **Sensação de jogo das curvas e da troca de faixa por pessoas**: só medi com piloto automático. Curva visual pode enjoar alguém, por isso ela suaviza com movimento reduzido (35%) e modo calmo (60%), mas não testei com ninguém.
- Frequência das trocas **por nível** (medi só o total por minuto).
- Safari, Firefox e aparelho real; leitor de tela não anuncia as trocas de faixa dos carros.

## O que NÃO foi verificado (rodada 3)

- **Celular de verdade**, Safari e Firefox: só Google Chrome, com toque emulado. A tela cheia, a trava de orientação e o comportamento do botão "voltar" do navegador no celular **não foram vistos num aparelho**. No iPhone não existe API de tela cheia para páginas; o caminho "sem API" foi testado só simulando a falta dela. O menu de "Copiar/Pesquisar" do sistema ao segurar o dedo é comportamento do sistema e não pude reproduzir.
- **Som ouvido.** Medi contagem de fontes, estado do contexto e pico; não sei se a chuva ou o motor agradam. O desbloqueio do iOS não foi testado em iPhone.
- **Leitor de tela real** (VoiceOver, NVDA).
- **Desempenho em aparelho real.** O Chrome sem tela fica em 60 fps e **não mede a GPU de um celular**. O custo por quadro com leitura forçada do canvas ficou entre 6 e 9 ms em 1440x900 e 1920x1080 (medida ruidosa, repetida várias vezes; antes dos sprites era 13 a 17 ms). O modo leve foi acionado e medido, mas **o limiar de 30 ms é um palpite meu**.
- **Dificuldade e "ficou dinâmico" para uma pessoa.** O piloto prova que **sempre existe saída**, não que é divertido nem fácil. A sensação de velocidade, o ritmo e o equilíbrio do nitro e das ultrapassagens são juízo meu, sem jogador.
- Tela cheia em monitor 4K (só o teto de pixels foi calculado, não rodei), `localStorage` bloqueado, fonte do Google offline.
- A vitrine **não foi alterada**; sugestão de texto para o card: "Corrida de cinco faixas no navegador: tráfego, ultrapassagens, nitro, dia que vira noite e chuva. Teclado, toque na tela e tela cheia."

## Defeitos que eu mesmo achei durante a rodada

1. **Regra de justiça insuficiente com 5 faixas** (piloto: 4 de 20 corridas normais e 1 de 12 no calmo com nitro morreram aos 117 a 229 s, todas numa fileira com 3 ou 4 faixas bloqueadas; na que analisei a fundo o jogador estava a 3 faixas da única saída). Regra nova acima; depois 82 de 82 corridas vivas.
2. **Ultrapassagem quase nunca disparava** (5 em 20 minutos simulados), porque exigia ficar na linha do carro. Redefinida (trocar de faixa e passar colado): 15,7 por minuto.
3. **Foco no aviso de rotação** ia para o botão "Jogar em pé"; apertar Espaço o ativava sem querer. O foco agora vai para o próprio aviso.
4. **Custo do canvas**: o brilho por `shadowBlur` custava ~7 ms por quadro; trocado por sprites.
5. **Defeitos de layout que só o print mostrou** (os testes automáticos de geometria tinham passado): o aviso de nível cobria o texto "Chuva à frente"; o velocímetro ficava atrás do botão de direção no celular em pé; em tela cheia 1080p o HUD e o nitro ficavam pequenos demais.

## Autoavaliação (minha, subjetiva, de 1 a 5)

| Área | Rodada 2 | Rodada 3 |
|---|---|---|
| Gameplay e sensação | 4 | 4 (mais conteúdo; "dinâmico" não medido com pessoa) |
| Visual e polimento | 4 | 4,5 (dia, noite, chuva, faróis; prédios iguais em todos os estágios) |
| Mobile | 3 | 3,5 (layout e toque testados; aparelho real não) |
| Tela cheia / desktop | 3 | 4 |
| Acessibilidade | 4 | 4 (leitor de tela real ainda não) |
| Desempenho | 3 | 3,5 (sem aparelho real) |
| Invariantes e testes | 5 | 5 |

## Limites conhecidos

- Pontuação sem teto; recorde só local.
- Uma só pista e um só cenário de prédios. Depois do nível 6 o teto de velocidade para de subir (a dificuldade segue pela densidade das fileiras).
- O Modo calmo vale na próxima corrida; som e efeitos valem na hora.
- Sem combustível, pit nem tempo contra o relógio.
