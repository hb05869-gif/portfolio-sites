# Taproom Pedra Azul

[Ver ao vivo](https://hb05869-gif.github.io/portfolio-sites/taproom-pedra-azul/)

![Prévia do site Taproom Pedra Azul](preview.png)

> **Projeto fictício**, feito só para portfólio. A cervejaria, os rótulos, os preços e o contato não existem. Fotos do [Unsplash](https://unsplash.com): [Katja Rooke](https://unsplash.com/photos/a-group-of-people-sitting-at-a-table-with-glasses-of-beer-Yr0HeJa_7Y0) e [Dan Gold](https://unsplash.com/photos/beverage-filled-clear-pint-glass-on-top-of-brown-surface-W9WN_cIR9JM).

## O que é

Landing page de uma cervejaria artesanal de Cuiabá (MT), com o lema "Cerveja feita aqui, bebida aqui". O objetivo do site é mostrar o que está nas torneiras e levar a pessoa a reservar mesa pelo WhatsApp.

## O que foi implementado

**Páginas e seções**
- Topo em tela cheia com foto em duotone azul, título gigante e chamada para reserva
- Duas faixas animadas (marquee) com os nomes dos rótulos e o horário
- Lista "Nas torneiras" com 6 cervejas: número, estilo, ABV, IBU e preço do copo de 300 ml
- Seção "Sobre a casa" com foto e texto curto
- Bloco de horário e endereço, e rodapé com aviso de consumo responsável

**Funcionalidades**
- **Status "Aberta agora":** calcula pelo fuso de Cuiabá (`America/Cuiaba`) se a casa está aberta (terça a domingo, 17h às 23h) e atualiza a cada minuto
- **Filtro por estilo:** seletor (IPA, Stout, Lager, Ale, Witbier) que esconde as cervejas fora do filtro e atualiza o contador, anunciado a leitores de tela
- **Reserva por WhatsApp:** escolha de 1 a 12 pessoas que monta a mensagem pronta no link `wa.me`, no botão do topo e no botão fixo
- **Botão fixo de reserva** para telas pequenas
- **Entrada ao rolar** com atraso escalonado na lista; respeita `prefers-reduced-motion` e funciona sem JavaScript

**Qualidade**
- Layout responsivo, HTML semântico, link "pular para o conteúdo", `aria-live` nos avisos dinâmicos e fotos otimizadas (`width`/`height`, `loading="lazy"`)

## Stack e como abrir

HTML, CSS e JavaScript puros, sem build. Fontes Anton e Inter via Google Fonts (precisa de internet para carregar).

```
taproom-pedra-azul/
├── index.html
├── style.css
├── script.js
├── img/
└── preview.png
```

Para abrir, dê dois cliques em `index.html` ou rode, na pasta:

```bash
open index.html
# ou, com servidor local
python3 -m http.server 8000
```

O link do WhatsApp usa `wa.me` sem número; para uso real, inclua o número no formato `wa.me/55DDDNUMERO`.
