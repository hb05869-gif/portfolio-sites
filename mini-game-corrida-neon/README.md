# Corrida Futurista (antes Corrida Neon)

Mini game de navegador em HTML, CSS e JavaScript puros, desenhado todo em canvas (sem imagens, sem biblioteca). Rodada 7: veículos em 3D, água e céu de verdade e rampas com sentido (sobre a rodada 6, sem perseguição), com três veículos, três mapas e um mapa que muda no caminho. A identidade (menta, coral, âmbar, azul-noite e neon) é a mesma.

**A pasta continua `mini-game-corrida-neon/`** para não quebrar o link da vitrine (regra I-15). O recorde salvo também usa as mesmas chaves de antes (`corrida-neon:*`), então quem já tinha recorde não o perde.

## O que mudou na rodada 7
- **Veículos em 3D:** carros (jogador e tráfego), barcos e jatos agora são malhas 3D de verdade (polígonos com normais, montados em código), com volume, luz de cima e da esquerda, brilho, vidro com reflexo, pneus, lanternas e sombra. A câmera fica atrás e um pouco acima, então aparecem a tampa do porta-malas, o teto e as asas. Cada veículo continua sendo **um sprite desenhado uma vez** (um `drawImage` por quadro); o jogador tem 5 ângulos de giro e vira para o lado da troca de faixa. Barreiras (concreto, boias, painel de energia) e rampas também são 3D. Custo por quadro antes e depois: veja `relatorio/RELATORIO.md`.
- **Cenário coerente:** o carro anda no **asfalto** (como antes); o barco anda na **água** (canal de água mais clara, ondas e reflexos que correm, espuma nas bordas e nas divisórias, ondas em volta do casco, esteira e balanço); o jato **voa no céu** (corredor de vidro com trilhos de luz sobre uma camada de nuvens, com a cidade lá embaixo, sem postes no ar). Nos portais as três camadas se misturam em ~1,7 s, junto com o veículo.
- **Rampas com sentido:** de vez em quando (cerca de uma vez a cada 20 a 55 s (medido com robô), no mínimo 6 fileiras entre uma e outra; nunca em funil, zigue-zague ou túnel) uma rampa aparece numa faixa livre e a fileira seguinte, 0,45 s depois, tem barreira nessa faixa. Quem pega a rampa salta por cima das barreiras daquela fileira ("Por cima! +60") e pousa com folga de pelo menos 0,8 s até a fileira seguinte. Quem não pega a rampa tem saída livre como em qualquer fileira (a regra de justiça vale igual). Só a fileira da rampa pode ser pulada; as outras batidas continuam valendo no ar. Fileira de rampa só tem barreiras (sem carros).
- Ganchos novos de teste (não aparecem na interface): `?ramp=1` (rampa sempre que pode), `?ramp=0` (sem rampa), `window.__spriteSheet()` (devolve os sprites como imagem).

## O que mudou na rodada 6
- **Nome:** Corrida Futurista (antes Corrida Neon, e por um dia com outro nome), na vitrine, no jogo, no `<title>` e nos textos.
- **Sem perseguição:** o veículo perseguidor (carro, barco e jato), as luzes vermelhas e azuis, a sirene, o texto de fim por abordagem e qualquer aviso desse tipo foram retirados do código. Bater volta a ser só o fim da corrida: o veículo balança por 0,9 s (como na rodada 4), aparece "Fim da corrida" e a tela de pontos. A regra de justiça, os veículos do jogador, os portais, o mapa e o som (com "Testar som") não mudaram.

## O que veio na rodada 5 (continua valendo)
- **Passar de fase mais demorado:** 2.100 pontos por nível (eram 1.500). Medido com o piloto de teste: o nível 6 chega em ~79 s, contra ~65 s antes (cerca de 20% a 30% mais devagar, e +40% de pontos por nível).
- **Veículos e portais:** a cada 3 níveis um portal violeta ("PORTAL: BARCO") troca o seu veículo: carro (níveis 1 a 3) → barco (4 a 6) → jato (7 a 9) → carro. Os outros veículos do tráfego também são carros, barcos ou jatos conforme o mapa em que nasceram.
- **O mapa muda junto:** Cidade (prédios em 3D leve dos dois lados, horizonte de prédios), Baía (ilhas, faróis, água) e Céu (nuvens, torres, pista de vidro). A mistura leva ~1,7 s.
- **Trechos do mapa** (cada um tem 180 de distância, 13 a 30 s): morros (subidas e descidas fortes), ponte (Cidade: pista sobre a água com guarda-corpo e pilares com cabos; Baía: arcos de aço; Céu: anéis de luz), túnel submerso (Cidade e Baía: água, peixes e bolhas; Céu: tubo de energia) e trecho aberto. Pontes e túneis são "corredores" de quadros que passam por você.
- **Subidas e descidas:** a pista sobe e desce à frente (só visual; a lógica continua em faixas). Há uma subida suave o tempo todo e morros nos trechos de morro.
- **Rampas (rodada 5, substituída na 7):** salto de 0,9 s, 40 pontos e 8% de nitro; dá para trocar de faixa no ar. Veja a rodada 7 para a regra nova (rampa alinhada antes de uma fileira de barreiras).
- **Padrões de fileira:** "funil" (só duas faixas abertas, juntas) e "zigue-zague" (a saída anda de lado), no nível 2/3 em diante e nunca no modo calmo. O túnel é sempre funil.
- **Outros veículos trocando de faixa:** mais veículos (até 55% das barreiras), 82% dão seta, e depois da primeira troca podem dar uma segunda. As regras de justiça foram mantidas e **uma falha antiga foi corrigida**: a regra usava a "foto" da fileira anterior de quando ela nasceu, então um carro que trocasse de faixa antes de a fileira seguinte nascer podia deixar uma faixa sem saída. Agora a regra usa a fileira como ela está.
- **Avisos fora do meio da tela:** losango, raspão, ultrapassagem, salto, portal e nitro vazio aparecem numa coluna pequena à esquerda, abaixo do placar, com fundo escuro. O velocímetro foi do meio para cima do botão de nitro (canto direito). Há um contador de losangos no placar.
- **Som (o Henrique jogou em 08/12 e não saía som):** causas prováveis encontradas no código: ganho geral 0,5 e efeitos de volume 0,05 a 0,1 (baixos demais para alto-falante de celular), motor grave de 55 a 200 Hz (alto-falante pequeno não toca), e, no iPhone, o interruptor de silêncio cala o Web Audio. Agora: ganho geral 1,0 e efeitos ×1,8 com compressor, motor com harmônicos médios (e um timbre por veículo), `navigator.audioSession = "playback"` quando existe, o contexto só conta como liberado quando está rodando, botão **Testar som** nas opções e uma mensagem na tela quando o navegador bloqueia o som ("Sem som? Pause e use Testar som"). **Isso foi medido no Chrome do Mac, não em celular real** (veja o relatório).

## Controles
Teclado: setas ou A e D trocam de faixa; Shift, seta para cima ou W seguram o nitro; Espaço começa e pausa; P ou Esc pausam; F tela cheia; M som. Toque: botões à esquerda (direção) e à direita (nitro), ou deslizar. Celular deitado é o modo principal (em pé, um aviso pede para virar; dá para jogar em pé mesmo assim).

## Ganchos de teste (não aparecem na interface)
`?seed=N` (sorteio fixo), `?level=N`, `?freeze=1`, `?nohit=1`, `?lite=1`, `?curve=X`, `?beam=straight|off`, `?npc=0`, e novos: `?zone=open|hills|bridge|tunnel`, `?hill=X` (-1,5 a 1,5) e `?probe=1` (medidor de som). `window.render_game_to_text()` e `window.advanceTime(ms)` seguem como antes.

## Stack e skills
HTML, CSS e JavaScript puros; canvas 2D; Web Audio; fonte Chakra Petch (Google Fonts). **Nenhuma skill carregou nesta rodada** (a `frontend-design` estava disponível, mas não a usei; a revisão foi manual por print e por teste automático). Testes: Playwright no Chrome do Mac, `axe-core` 4.10.2 instalado localmente (sem CDN). O relatório completo do que foi testado e do que não foi verificado está na entrega (`relatorio/RELATORIO.md`).

## Limites conhecidos
Nada foi visto em aparelho real, Safari ou Firefox; o som nunca foi ouvido por uma pessoa; tela cheia nunca foi vista em navegador não headless; o tráfego e as batidas usam faixas, então curva, morro, ponte e túnel não mudam a dificuldade (são só imagem). Créditos: nenhuma imagem, música ou arte de terceiros.
