# Portfolio Sites

[Ver ao vivo](https://hb05869-gif.github.io/portfolio-sites/)

Oito projetos em HTML, CSS e JavaScript puros, um por dia: cinco sites de uma página e três mini games jogáveis, cada um com identidade visual própria. Servem como amostra de layout, tipografia, microinterações e acessibilidade, sem framework e sem etapa de build.

> **Aviso:** os projetos são **fictícios**, criados só para portfólio. Marcas, preços, depoimentos, a instrutora "Marina Alves", o link curto `qr.exemplo.com` e os links de compra e de WhatsApp não existem. O redirecionamento e as estatísticas do Mudou são simulados no navegador. As fotos do Taproom e do Foto de Bolso são do **Unsplash**, com crédito abaixo e no rodapé de cada site.

## Projetos por categoria (a vitrine agrupa em Jogos, Ferramentas e Sites)

- **Jogos:** Torre Alta, Mira: Defesa da Cidade, Corrida Futurista (antes Corrida Neon)
- **Ferramentas:** Pomo, Quanto Sai, Mudou
- **Sites:** Taproom Pedra Azul, Foto de Bolso

Do mais novo ao mais antigo:

| Projeto | O que é | Abrir |
| --- | --- | --- |
| **Torre Alta** (mini game) | Empilhe andares pendurados num guindaste ao entardecer: o que sobra cai, a torre afina, alinhamento perfeito dá bônus e devolve largura, e o sol se põe conforme você sobe. Mouse, teclado, toque (em pé no celular) e tela cheia. | [mini-game-torre-alta/](mini-game-torre-alta/index.html) · [README](mini-game-torre-alta/README.md) |
| **Mira: Defesa da Cidade** (mini game) | Defesa da cidade ao entardecer contra drones de metal: mire e atire com clique ou toque, combo de precisão, EMP que limpa a tela e chefão a cada 5 ondas, tudo desenhado em canvas. Mouse, teclado, toque e tela cheia. | [mini-game-mira-defesa-da-cidade/](mini-game-mira-defesa-da-cidade/index.html) · [README](mini-game-mira-defesa-da-cidade/README.md) |
| **Corrida Futurista** (mini game, antes Corrida Neon) | Corra em cinco faixas e desvie de tudo: bateu, a corrida acaba. Carro, barco e jato em 3D: o carro anda no asfalto, o barco na água e o jato voa sobre as nuvens, e os portais trocam veículo e cenário juntos. Curvas, subidas, pontes, túneis debaixo d'água e rampas que servem para saltar por cima de uma fileira de barreiras. Teclado, toque e tela cheia. Progressão bem mais lenta, carro com suspensão e instalável como app (Android e iPhone). | [mini-game-corrida-neon/](mini-game-corrida-neon/index.html) · [README](mini-game-corrida-neon/README.md) |
| **Pomo** | Timer Pomodoro de foco: ciclos de 25 min, pausas, tarefas e histórico do dia. | [pomodoro-foco/](pomodoro-foco/index.html) · [README](pomodoro-foco/README.md) |
| **Quanto Sai** | Calculadora de parcelamento: parcela, total pago e juros na hora, com Price, SAC e juros embutidos. | [calculadora-parcelamento/](calculadora-parcelamento/index.html) · [README](calculadora-parcelamento/README.md) |
| **Mudou** | Gerador de QR Code dinâmico, com destino editável, histórico salvo no navegador e download em PNG. | [qr-code-dinamico/](qr-code-dinamico/index.html) · [README](qr-code-dinamico/README.md) |
| **Taproom Pedra Azul** | Landing de uma cervejaria artesanal em Cuiabá, com cardápio filtrável e reserva por WhatsApp. | [taproom-pedra-azul/](taproom-pedra-azul/index.html) · [README](taproom-pedra-azul/README.md) |
| **Foto de Bolso** | Página de venda de um curso online de fotografia com celular, com quiz e comparação antes/depois. | [foto-de-bolso/](foto-de-bolso/index.html) · [README](foto-de-bolso/README.md) |

Vitrine com os oito: abra [index.html](index.html) na raiz. Ela tem identidade nova (corredor dimensional, ícone "H") e capas desenhadas por código em [capas/](capas/). Na rodada de 10/12/2026 ela passou a apresentar **Henrique Magalhães, Desenvolvedor de Software & Designer** (Cuiabá, MT): bloco de serviços (Desenvolvimento e Design, mais o combo site completo, do design ao código), links para GitHub, LinkedIn e Behance, tags pequenas com a tecnologia real de cada projeto, um bloco "Sobre" com a stack geral e o aviso de projetos fictícios no rodapé. Ocupa bem telas de 320 px a 4K. A pasta do jogo continua `mini-game-corrida-neon/` para não quebrar o link; renomear a pasta é decisão do Spider e do Henrique.

## Skills e ferramentas

**Ferramentas**
- Claude Code (extensão do VS Code), usado para construir os sites, escrever os READMEs e a vitrine e gerar os prints
- HTML5, CSS3 e JavaScript puro
- qrcode.js (David Shim, licença MIT), via CDN, só no Mudou
- Google Fonts: Anton, Bricolage Grotesque, Inter, Unbounded, Instrument Sans, JetBrains Mono, Archivo, IBM Plex Mono, Young Serif, Figtree, Newsreader e Hanken Grotesk
- Google Chrome em modo headless, para os `preview.png` em 1440 px e para os testes automáticos
- Unsplash, como fonte das fotos

**Skills**
- Rodada de 10/12/2026 (vitrine e Corrida Futurista): `impeccable` (crítica e detector sobre a vitrine existente, sem hook e sem redesenhar), `web-design-guidelines` (auditoria de acessibilidade, foco e animação) e `webapp-testing` (Playwright em Python no Chrome já instalado). O Chrome DevTools MCP está instalado, mas as ferramentas dele não carregaram nessa sessão: não rodou (veja o relatório da entrega). A `frontend-design` e o Figma MCP não foram usados nessa rodada, de propósito
- `frontend-design`: usada na construção do Mudou, do Quanto Sai, do Pomo e do Corrida Neon (o Mira, o Torre Alta e a rodada da Corrida Futurista com a vitrine nova não carregaram nenhuma skill: veja o README deles). O README de cada site registra o que foi usado de fato (as demais skills do manual não estavam disponíveis e foram substituídas por revisão manual por print)

## Créditos das fotos (Unsplash)

- **Taproom Pedra Azul:** [Katja Rooke](https://unsplash.com/photos/a-group-of-people-sitting-at-a-table-with-glasses-of-beer-Yr0HeJa_7Y0) e [Dan Gold](https://unsplash.com/photos/beverage-filled-clear-pint-glass-on-top-of-brown-surface-W9WN_cIR9JM)
- **Foto de Bolso:** [celular na rua](https://unsplash.com/photos/LJzZMm7zUYE), [retrato](https://unsplash.com/photos/Imlqq97CvzQ), [Sibel Kusdemir](https://unsplash.com/photos/a-young-woman-with-blonde-hair-smiles-outdoors-nkRvJgdnc5c) (instrutora), [Jimmy Woo](https://unsplash.com/photos/a-charming-street-scene-with-colorful-buildings-and-people-iCrWdQLc0Dk) (rua colorida) e [Simone Hutsch](https://unsplash.com/photos/a-very-tall-building-with-a-blue-sky-in-the-background-duxeKbu9FDE) (prédio)

O Mudou e o Quanto Sai não usam fotos. As fotos pertencem aos seus autores e seguem a [licença do Unsplash](https://unsplash.com/license).

## Licença

Código sob licença MIT — veja [LICENSE](LICENSE). As fotos não estão cobertas pela licença MIT, que cobre apenas o código.
