# Mudou: QR Code dinâmico

[Ver ao vivo](https://hb05869-gif.github.io/portfolio-sites/qr-code-dinamico/)

![Prévia do site Mudou](preview.png)

> **Projeto de teste fictício**, feito para o portfólio. O link curto `qr.exemplo.com`, o redirecionamento, as estatísticas, os planos, os preços e os depoimentos são **simulados no navegador** e não representam um serviço real. O site não usa fotos.

## O que é

Uma landing page com um gerador de QR Code dinâmico. O conceito: o QR guarda um **link curto de redirecionamento**, e o destino desse link pode ser trocado depois, sem mudar o QR impresso. Aqui isso é simulado de forma clara: você cria o QR, edita o destino, vê o QR continuar igual e acompanha o histórico das edições, salvo no próprio navegador (localStorage).

## O que foi feito

**Landing page**
- Topo com título grande, formulário rápido ("Cole um link para começar") e uma demonstração: um QR real que **nunca muda**, enquanto o destino logo abaixo troca sozinho (e também pelo botão "Trocar o destino")
- Faixa de fatos, gerador, recursos em bento grid, como funciona em 3 passos, QR estático x dinâmico, depoimentos (marcados como exemplo fictício), planos, FAQ e CTA final

**Gerador**
1. **Gerar QR:** campo para link ou texto. Domínio sem protocolo (`exemplo.com.br`) recebe `https://`
2. **Editar destino (dinâmico):** mostra o link curto fictício e o destino atual. Cada troca entra no histórico com data, hora e destino anterior (até 50 itens). No tipo dinâmico o QR **não muda** ao editar
3. **Tipo estático:** guarda o destino direto no desenho. Editar o destino muda o QR, e a página avisa. É o tipo que dá para ler com o celular hoje
4. **Personalização:** cor do QR, cor de fundo, 4 combinações prontas, tamanho (160 a 640 px) e centro com marca ou texto de até 4 letras. Avisa quando o QR fica invertido ou com contraste baixo
5. **Download em PNG** no tamanho escolhido, com área de respiro de 4 módulos
6. **Estatísticas simuladas:** escaneamentos de exemplo por dia (gerados a partir do código do QR) e um botão "Simular um escaneamento". Há aviso fixo de que são dados simulados. O QR estático não conta escaneamentos, e o painel explica o porquê
7. **Exemplos prontos:** Site, WhatsApp e Cardápio preenchem e geram o QR. O Wi-Fi ficou de fora porque não é um link, então não faz sentido como QR dinâmico. A seção de explicação o cita como caso de QR estático
8. **Planos de exemplo:** Grátis, Pro e Empresarial, com tabela comparativa (QRs dinâmicos, edições, estatísticas e suporte). Os **valores foram deixados em aberto** ("Sem custo", "Valor a definir", "Sob consulta"), e os limites são fictícios

**Qualidade**
- Responsivo (testado de 390 px a 1440 px), HTML semântico, link "pular para o gerador", foco visível
- `aria-live` avisa quando o QR é gerado ou atualizado, quando um escaneamento é simulado e quando há erro
- `prefers-reduced-motion` desliga a troca automática do destino e as transições
- Conteúdo do usuário entra na página só com `textContent`, sem `innerHTML`

## Stack

HTML, CSS e JavaScript puros, sem framework e sem build.

- **QR:** [qrcode.js](https://github.com/davidshimjs/qrcodejs) 1.0.0 (David Shim, licença MIT), via CDN do cdnjs, com hash SRI e correção de erro **H**. O script usa a contagem de módulos da biblioteca para alinhar o desenho ao pixel
- **Fontes:** Unbounded, Instrument Sans e JetBrains Mono (Google Fonts)
- **Estado:** `localStorage`, na chave `mudou-qr:v1`

```
qr-code-dinamico/
├── index.html
├── style.css
├── script.js
├── img/
│   └── mark.svg
├── preview.png
└── README.md
```

## Como abrir

Dê dois cliques em `index.html` ou, na pasta:

```bash
open index.html
# ou, com servidor local
python3 -m http.server 8000
```

### E se estiver offline?

A biblioteca de QR e as fontes vêm da internet. **Sem conexão**, a página abre normalmente (com fontes do sistema), mas o QR não é desenhado: o gerador mostra um aviso ("A biblioteca de QR não carregou") e o resto da página continua legível. Para usar 100% offline, baixe o `qrcode.min.js` da versão 1.0.0, salve ao lado do `index.html` e troque o `src` do `<script>` da biblioteca (remova também `integrity` e `crossorigin`).

## Skills usadas

- **`frontend-design`:** plano de design (paleta, tipografia, layout e princípios) revisado antes de construir. Escolhas principais: fundo azul-noite com ciano em vez de verde-lima (que o Foto de Bolso já usa), Unbounded nos títulos e um único momento de destaque no topo, o QR que não muda.
- **`Impeccable` e `web-design-guidelines`:** a instrução pedia essas revisões "se estiverem disponíveis". **Não estavam**, então não foram usadas. Em vez disso, fiz uma revisão manual de captura de tela (desktop e celular), que encontrou e corrigiu: navegação desalinhada com o conteúdo, transbordamento horizontal no celular, linhas do CTA e do rodapé mais largas que o conteúdo, botões dos planos desalinhados e um estado vazio do QR pouco claro.

## O que foi testado

Em Chrome headless, com um roteiro automático (arquivos de teste não incluídos nesta pasta). Passaram:
- gerar a partir de um exemplo e erro com campo vazio
- link curto no formato esperado e QR guardando o link curto
- histórico com data, hora e destino anterior
- QR dinâmico **idêntico** (mesmos pixels) depois de editar o destino, e QR estático **diferente**
- painel de estatísticas (7 dias, simulação de escaneamento +1, bloqueado no estático)
- tamanho, centro (marca e texto), aviso de QR invertido, geração de PNG e gravação no localStorage

**Não verificado:** a leitura dos QRs por um decodificador. O `BarcodeDetector` do Chrome não respondeu no modo headless, e não havia leitor de QR instalado na máquina. Antes de imprimir, **escaneie com o celular** o QR do tipo estático, principalmente com centro de marca ou texto e em tamanhos pequenos.

## Limites conhecidos

- O link curto é fictício: um QR **dinâmico** gerado aqui não abre nada no celular
- O histórico e as estatísticas ficam só neste navegador e somem se os dados do site forem limpos
- Textos muito longos (acima de cerca de 1.200 bytes) não cabem em um QR e geram aviso
