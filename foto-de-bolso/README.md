# Foto de Bolso

![Prévia do site Foto de Bolso](preview.png)

> **Projeto fictício**, feito só para portfólio. O curso, a instrutora "Marina Alves", os depoimentos, os preços e o link de checkout não existem. Fotos do [Unsplash](https://unsplash.com): [celular na rua](https://unsplash.com/photos/LJzZMm7zUYE), [retrato](https://unsplash.com/photos/Imlqq97CvzQ), [Sibel Kusdemir](https://unsplash.com/photos/a-young-woman-with-blonde-hair-smiles-outdoors-nkRvJgdnc5c), [Jimmy Woo](https://unsplash.com/photos/a-charming-street-scene-with-colorful-buildings-and-people-iCrWdQLc0Dk) e [Simone Hutsch](https://unsplash.com/photos/a-very-tall-building-with-a-blue-sky-in-the-background-duxeKbu9FDE).

## O que é

Página de venda de um curso online de fotografia com celular: 6 módulos, 2h56 de aulas e nenhum equipamento extra. O site explica a proposta, ajuda a pessoa a escolher por onde começar e leva até a oferta.

## O que foi implementado

**Páginas e seções**
- Topo com título grande em cobalto e lima, e três fotos em formato de contact sheet
- Faixa de resumo (aulas, duração, equipamento) e manifesto
- "Para quem é e para quem não é"
- Lista dos 6 módulos com resumo e duração
- Antes e depois, sobre a instrutora, depoimentos (marcados como exemplos fictícios), oferta com preço, FAQ e CTA final

**Funcionalidades**
- **Quiz "Por onde começar?":** três perguntas que recomendam um módulo; o módulo sugerido é destacado na lista e o resultado recebe o foco, com mensagem de erro se faltar resposta
- **Comparação antes/depois:** controle deslizante (`input[type=range]`) que revela as duas versões da foto, com `aria-valuetext` descritivo
- **Barra de progresso de rolagem** no topo da página
- **Botão fixo "Quero entrar"** que aparece depois do topo e some quando a oferta está na tela
- **FAQ** em `<details>`, sem JavaScript
- **Entrada ao rolar** que respeita `prefers-reduced-motion`

**Qualidade**
- Layout responsivo, HTML semântico, link "pular para os módulos", foco e leitura por leitores de tela cuidados no quiz e no controle, e avisos claros de conteúdo fictício

## Stack e como abrir

HTML, CSS e JavaScript puros, sem build. Fontes Bricolage Grotesque e Inter hospedadas na pasta `fonts/` (licença SIL OFL 1.1; sem requisição externa).

```
foto-de-bolso/
├── index.html
├── style.css
├── script.js
├── fonts/
├── img/
└── preview.png
```

Para abrir, dê dois cliques em `index.html` ou rode, na pasta:

```bash
open index.html
# ou, com servidor local
python3 -m http.server 8000
```

O botão de compra não sai da página: leva ao aviso "Página de demonstração" ao lado do preço (o curso e o checkout não existem).

**Sem JavaScript:** o conteúdo continua visível (a classe que esconde os blocos para a animação de entrada só é ligada pelo `script.js`).
