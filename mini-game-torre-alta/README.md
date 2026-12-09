# Torre Alta

![Prévia do Torre Alta: um prédio de andares em tons de areia e terracota com janelas acesas sendo erguido ao entardecer, um guindaste laranja segurando o próximo andar e o sol baixo atrás da torre](preview.png)

Mini game de empilhar andares para navegador, o terceiro jogo da vitrine. Um guindaste balança um andar de um lado para o outro; você solta na hora certa, o que sobra da borda cai e o próximo andar nasce mais estreito. Alinhamento perfeito dá bônus e devolve largura. HTML, CSS e JavaScript puros, sem build, sem imagens, sem biblioteca e sem fonte externa: tudo é desenhado em canvas e o som é sintetizado (Web Audio).

> Projeto de portfólio. Nada é real: não há conta, servidor nem dado pessoal. O recorde fica só no `localStorage` do navegador.

## Identidade

Identidade própria, sem brilho de luz artificial e sem repetir os jogos anteriores: página em areia e terracota, palco em entardecer (céu em degradê de índigo a pêssego, sol baixo com halo, nuvens, pássaros), prédios em tons de concreto, tijolo e arenito com janelas que acendem uma a uma, guindaste de obra, rua com postes. Conforme a torre sobe a câmera sobe junto, o sol se põe, o céu escurece e aparecem estrelas.

## Como jogar

- **Soltar:** clique, toque em qualquer ponto da tela ou aperte Espaço (também Enter e seta para baixo).
- **Pausar:** P, Esc ou o botão. Sair da aba, perder o foco da janela ou sair da tela cheia pausa sozinho, com o motivo escrito; ao continuar há contagem de 3 segundos.
- **Tela cheia:** botão ou F (desktop). **Som:** botão ou M.
- As linhas pontilhadas do alto mostram as bordas do andar de baixo ("prumo").

## Regras

| | Normal | Modo calmo |
|---|---|---|
| Velocidade do guindaste | 150 + 6,5 por andar, até 340 | 105 + 3,5 por andar, até 215 |
| Tolerância do "perfeito" | 5 unidades | 8 unidades |
| Largura recuperada no perfeito | +4, +6, +8, +10 (sequência) | +6, +8,5, +11, +13,5 |

Largura do térreo e teto de largura recuperada: 170 unidades; o canteiro tem 360. Cada andar vale 10 pontos; cada perfeito soma 25 vezes a sequência (até 5 vezes). Se o andar não encostar no de baixo ele cai inteiro e a obra termina. Se encostar, só a parte apoiada fica e a sobra cai girando. Como a largura mínima só encolhe quando você erra a borda, errar "por completo" só acontece depois que a torre já afinou.

## Telas e acessibilidade

- **Mobile em pé:** o toque vale em qualquer ponto da tela; no celular o palco vira a tela inteira (modo app) ao começar, com placar e botões dentro dela (alvos de 44 px ou mais), áreas seguras respeitadas, sem aviso de "vire o celular". Funciona também deitado e em 320 px de largura.
- **Tela cheia no desktop:** API de tela cheia do navegador, com o botão escondido onde não existe (iPhone).
- **Modo calmo:** guindaste mais lento, perfeito mais fácil e mais largura recuperada. **Efeitos reduzidos:** sem tremor de tela, sem peças girando, menos poeira, nuvens e pássaros parados, luz de aviso do telhado fixa, sem piscar. Os dois **ligam sozinhos** com `prefers-reduced-motion` e podem ser trocados nas opções.
- Jogo inteiro pelo teclado; região `aria-live` anuncia perfeitos (com a sequência), a cada 5 andares e o fim; foco visível; contraste conferido por conta (texto claro sobre roxo-escuro; botão principal creme sobre terracota `#a8411c`, razão de 5,8:1; texto da página 13:1 sobre a areia).
- Recorde salvo em `torre-alta:recorde`; o modo calmo, o som e os efeitos também ficam salvos.

## Arquivos

`index.html`, `style.css`, `script.js`, `README.md`, `preview.png` (1440×810) e `vitrine-raiz/` (cópia da vitrine da raiz com o Torre Alta como terceiro jogo; veja o README dela). `prints/` e `relatorio/` **não vão para o repositório**.

## Stack e skills

HTML5, CSS3, JavaScript puro, Canvas 2D, Web Audio. Fontes do sistema (serifa de livro para os títulos, sem fonte externa). **Nenhuma skill carregada** (`Impeccable`, `web-design-guidelines` e `webapp-testing` não existem neste ambiente): revisão por print em desktop, celular em pé, celular deitado e 320 px, e testes próprios com Playwright no Chrome do Mac.

## Ganchos de teste (não aparecem na interface)

`?seed=N` (nuvens e janelas), `?manual=1` (o relógio só avança por `advanceTime(ms)`), `?start=N` (começa com N andares perfeitos, para ver torre alta e velocidade), `window.render_game_to_text()`, `window.advanceTime(ms)` e `window.__torre` (`setX` põe o andar pendurado numa posição exata; `toClient` converte coordenadas). O jogo em si não sorteia nada (só o visual): com a mesma entrada o resultado é sempre o mesmo.

## Testado e não verificado

Veja o `RELATORIO.md` (em `relatorio/`). Resumo: 57 verificações automáticas passaram (regras, entradas por teclado, mouse e toque, recorde, pausa, calmo, movimento reduzido, torre de 45 andares, layout em 4 tamanhos, zero erro de console e zero 404). **Não foram verificados:** aparelho real, Safari, Firefox, leitor de tela, o som real (só a síntese), a tela cheia em aparelho real (o Chrome headless entrou em tela cheia, mas só conferi que entrou), e o jogo nas mãos de uma pessoa (o "fácil e viciante" é objetivo do pedido, não medido).
