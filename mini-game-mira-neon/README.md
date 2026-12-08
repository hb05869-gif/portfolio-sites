# Mira Neon

Mini game de tiro para navegador: drones neon invadem a cidade à noite e você defende com um clique ou toque. HTML, CSS e JavaScript puros, sem build, sem imagens externas, sem biblioteca. Tudo é desenhado em canvas e o som é sintetizado (Web Audio).

> Projeto de portfólio. Nada é real: não há conta, servidor nem dados pessoais. O recorde fica só no `localStorage` do navegador.

## O que tem

- **Mira e tiro:** a mira segue o mouse; clique ou toque atira (tiro instantâneo). No toque, toque direto no drone (tolerância de dedo de 14 px). Impacto com partículas neon, tremida leve e som opcional.
- **Quatro drones, distintos por forma e tamanho (não só por cor):** comum (magenta), rápido pequeno (laranja, zigue-zague), blindado (hexágono azul, 3 tiros, o escudo racha) e dourado (bônus, cruza a tela e não ataca). Drone que passa da linha de defesa tira vida da cidade: comum 10%, rápido 8%, blindado 20%.
- **Combo de precisão:** a cada 4 acertos seguidos o multiplicador sobe (x2 … x8). Errar zera. A precisão (acertos/tiros) aparece no fim.
- **Munição e EMP:** 12 tiros, recarga automática de 1 s (R ou botão recarrega antes, 0,8 s). O EMP enche com acertos; cheio, o jogador dispara (botão ou Espaço): destrói todos os drones da tela e tira 25% da vida do chefão.
- **Chefão a cada 5 ondas:** nave grande com barra de vida e pontos fracos brilhantes (5 de dano, contra 1 do casco). Solta drones e desce; se chegar à linha, a cidade perde 40%. Ao cair, conserta 25% da cidade.
- **Telas:** início, pausa (com motivo e contagem de 3 s), fim (pontos, recorde, precisão, onda, melhor combo, drones, chefões) e "Jogar de novo".
- **Dificuldade por onda, com teto:** mais drones (até 40 por onda), mais rápidos (até 2,3x), intervalo menor (até 0,4 s), mais rápidos e blindados na mistura.
- **Mobile e tela cheia, no padrão do Corrida Neon rodada 3:** aviso "Vire o celular" no retrato (com "Jogar em pé mesmo assim"), modo app no celular deitado, botão de tela cheia, botões de recarga e EMP dentro da tela, alvos de toque de 44 px ou mais, pausa ao girar/trocar de aba/sair da tela cheia.
- **Acessibilidade:** modo calmo (drones 25% mais lentos, menos drones), efeitos reduzidos, os dois já ligam sozinhos com `prefers-reduced-motion`; jogo inteiro pelo teclado; região `aria-live` para ondas, combo, EMP e fim; foco visível; contraste AA (conferido por conta).

## Controles

| | Mouse / toque | Teclado |
| --- | --- | --- |
| Mirar | mover o mouse | setas ou W A S D (Shift = mira lenta) |
| Atirar | clique / toque no drone | Z, J, K ou Enter |
| EMP | botão EMP | Espaço ou E |
| Recarregar | botão (toque) | R |
| Pausar | botão | P ou Esc |
| Tela cheia / som | botões | F / M |

## Arquivos

`index.html`, `style.css`, `script.js`, `README.md`, `preview.png` (1440×810) e `vitrine-raiz/` (cópia da vitrine da raiz com o Mira no lugar da Arena, ver o README dela). `prints/` e `relatorio/` **não vão para o repositório**.

## Stack e skills

HTML5, CSS3, JavaScript puro, Canvas 2D, Web Audio. Fonte Orbitron (Google Fonts, com reserva do sistema). **Nenhuma skill carregada** nesta rodada (`frontend-design` estava na lista, mas não a invoquei; `Impeccable`, `web-design-guidelines` e `webapp-testing` não existem aqui). Revisão por print e testes próprios com Playwright no Chrome do Mac.

## Ganchos de teste (não aparecem na interface)

`?seed=N` (sorteio fixo), `?wave=N` (começa na onda N), `?god=1` (cidade não perde vida), `?manual=1` (o relógio só avança por `advanceTime(ms)`), `window.render_game_to_text()` e `window.__mira`.

## Testado e não verificado

Veja o `RELATORIO.md` (na pasta `relatorio/`). Resumo: 143 verificações automáticas passaram; não foram verificados aparelho real, Safari, Firefox, leitor de tela, tela cheia de verdade e o som real.
