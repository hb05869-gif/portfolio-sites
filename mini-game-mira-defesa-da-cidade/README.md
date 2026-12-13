# Mira: Defesa da Cidade

Mini game de tiro para navegador: ao entardecer, drones de metal invadem a cidade e você defende com um clique ou toque. HTML, CSS e JavaScript puros, sem build, sem imagens externas, sem biblioteca e sem fonte externa. Tudo é desenhado em canvas e o som é sintetizado (Web Audio).

> Projeto de portfólio. Nada é real: não há conta, servidor nem dados pessoais. O recorde fica só no `localStorage` do navegador.

## O que mudou nesta rodada (identidade visual)

- **Nome:** agora é "Mira: Defesa da Cidade", no título da aba, no `<h1>`, no card da vitrine, no README, nos rótulos de acessibilidade e nos textos do jogo.
- **Céu e cidade:** entardecer em degradê (índigo no alto, brasa no horizonte), sol baixo com halo suave, prédios em três camadas de grafite quente com janelas âmbar. O sol listrado e as bordas luminosas de prédio foram removidos.
- **Drones de metal:** casco com gradiente de aço, rotores translúcidos e luzes pequenas e pontuais (laranja, âmbar, vermelho); o blindado é cinza-chumbo com rebites e racha a cada tiro; o dourado vira latão. O chefão é um disco de metal com faixa de luzes.
- **Mira limpa:** cruz e círculo em marfim, sem brilho; âmbar na recarga.
- **Interface:** grafite quente e âmbar (botões, foco, barra da cidade); título em fonte condensada do sistema, sem sombra de brilho.
- **Sem fonte externa:** a Orbitron do Google Fonts saiu; o jogo agora não faz nenhuma requisição de rede além dos próprios arquivos.
- **Recorde:** a chave do `localStorage` mudou para `mira-defesa:*`, então o recorde da versão anterior não é lido (o recorde recomeça do zero).
- **Mecânica, ondas, chefão, combo, EMP, recorde, touch, "vire o celular" e tela cheia:** inalterados.

## O que tem

- **Mira e tiro:** a mira segue o mouse; clique ou toque atira (tiro instantâneo). No toque, toque direto no drone (tolerância de dedo de 14 px).
- **Quatro drones, distintos por forma e tamanho (não só por cor):** comum (quadricóptero com luz laranja), rápido (pequeno, em forma de seta, luz âmbar, zigue-zague), blindado (hexágono cinza-chumbo, 3 tiros) e dourado (latão, bônus, cruza a tela e não ataca). Drone que passa da linha de defesa tira vida da cidade: comum 10%, rápido 8%, blindado 20%.
- **Combo de precisão:** a cada 4 acertos seguidos o multiplicador sobe (x2 … x8). Errar zera.
- **Munição e EMP:** 12 tiros, recarga automática de 1 s (R ou botão recarrega antes, 0,8 s). O EMP enche com acertos; cheio, o jogador dispara (botão ou Espaço): destrói os drones da tela e tira 25% da vida do chefão.
- **Chefão a cada 5 ondas** com pontos fracos (5 de dano, contra 1 do casco).
- **Telas:** início, pausa (com contagem de 3 s), fim (pontos, recorde, precisão, onda, melhor combo, drones, chefões) e "Jogar de novo".
- **Mobile e tela cheia:** aviso "Vire o celular" no retrato (com "Jogar em pé mesmo assim"), modo app no celular deitado, botão de tela cheia, botões de recarga e EMP dentro da tela, alvos de toque de 44 px ou mais, pausa ao girar/trocar de aba/sair da tela cheia.
- **Acessibilidade:** modo calmo, efeitos reduzidos (ligam sozinhos com `prefers-reduced-motion`), jogo inteiro pelo teclado, região `aria-live`, foco visível.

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

`index.html`, `style.css`, `script.js`, `README.md`, `preview.png` (1440×810) e `vitrine-raiz/` (cópia da vitrine da raiz com o card atualizado; veja o README dela). `prints/` e `relatorio/` **não vão para o repositório**.

## Stack e skills

HTML5, CSS3, JavaScript puro, Canvas 2D, Web Audio. **Nenhuma skill carregada** nesta rodada (`Impeccable`, `web-design-guidelines` e `webapp-testing` não existem neste ambiente); revisão por print e testes próprios com Playwright no Chrome do Mac.

## Ganchos de teste (não aparecem na interface)

`?seed=N`, `?wave=N`, `?god=1` (cidade não perde vida), `?manual=1` (o relógio só avança por `advanceTime(ms)`), `window.render_game_to_text()` e `window.__mira`.

## Testado e não verificado

Veja o `RELATORIO.md` (em `relatorio/`). Não verificados: aparelho real, Safari, Firefox, leitor de tela, tela cheia de verdade (o Chrome headless não entra em tela cheia) e o som real.


## Ajustes do lote 3 (12/12/2026)

- Aviso "Vire o celular" na paleta grafite/âmbar e com saída "Voltar à vitrine".
- Topo das telas reservado para os botões de som e tela cheia (o título não fica mais coberto).
- Legenda ilustrada dos 4 drones, EMP explicado na tela inicial e dica baseada no seu desempenho no fim do jogo.
- Barra da cidade com estado crítico listrado (não depende só de cor); texto do placar a partir de 12 px.
- Rótulo curto no canvas com os controles em descrição separada; anúncios de leitor de tela menos frequentes.
- Ganchos de teste (`?wave=`, `?god=1`, `?manual=1`) não gravam mais recorde.
