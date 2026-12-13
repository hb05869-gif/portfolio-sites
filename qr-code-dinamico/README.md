# Mudou: QR Code dinâmico

![Prévia do site Mudou](preview.png)

> **Projeto de teste fictício**, feito para o portfólio. O link curto `qr.exemplo.com`, o redirecionamento, as estatísticas do modo dinâmico são **simuladas no navegador** e não representam um serviço real. O site não usa fotos.

## O que é

Uma página com um gerador de QR Code. O tipo **estático** funciona de verdade e abre em qualquer celular; o tipo **dinâmico** é uma simulação. O conceito: o QR guarda um **link curto de redirecionamento**, e o destino desse link pode ser trocado depois, sem mudar o QR impresso. Aqui isso é simulado de forma clara: você cria o QR, edita o destino, vê o QR continuar igual e acompanha o histórico das edições, salvo no próprio navegador (localStorage).

## O que foi feito

**Página**
- Topo com título, **um único formulário** ("Gerar QR") e uma demonstração: um QR de exemplo que não muda, enquanto o destino ao lado troca sozinho (ou pelo botão "Mostrar outro destino")
- Depois: o QR gerado com estilo e download, "Como funciona" em 3 passos e "QR estático ou dinâmico?".

**Gerador**
1. **Gerar QR:** um só botão, "Gerar QR". Campo para link ou texto; domínio sem protocolo (`exemplo.com.br`) recebe `https://`. Os exemplos (Site, WhatsApp, Cardápio) só **preenchem o campo**
2. **Tipo estático (padrão):** guarda o destino no desenho e abre em qualquer celular. Aceita link, texto, Wi-Fi, `mailto:` e afins. `javascript:`, `data:` e similares são recusados
3. **Tipo dinâmico (simulado):** o QR guarda um link curto fictício; o destino é editável e cada troca entra no histórico (até 50 itens). Só aceita endereço de site. O link curto não abre nada fora da página, e a tela avisa isso na escolha do tipo, e ao lado do download
4. **Cores:** dois seletores livres (QR e fundo), sem combinações prontas. Avisa quando o QR fica invertido ou com contraste baixo. Tamanho de 160 a 640 px e centro com marca ou texto de até 4 letras
5. **Download em PNG** com área de respiro de 4 módulos
6. **Estatísticas simuladas:** aparecem só com um QR dinâmico, com aviso fixo de que são dados simulados e um botão "Simular um escaneamento"
7. **Começar de novo:** pede um segundo clique no próprio botão (Esc cancela), sem janela do navegador

**Qualidade**
- Responsivo (testado de 320 px a 2560 px, sem rolagem horizontal), HTML semântico, link "pular para o gerador", foco visível
- `aria-live` avisa quando o QR é gerado ou atualizado, quando um escaneamento é simulado e quando há erro
- `prefers-reduced-motion` desliga a troca automática do destino e as transições
- Conteúdo do usuário entra na página só com `textContent`, sem `innerHTML`

## Stack

HTML, CSS e JavaScript puros, sem framework e sem build.

- **QR:** [qrcode.js](https://github.com/davidshimjs/qrcodejs) 1.0.0 (David Shim, licença MIT), em cópia local (`vendor/qrcode.min.js`) com 4 correções de UTF-8 (acentos, emoji, sem BOM) e correção de erro **H**. O script usa a contagem de módulos da biblioteca para alinhar o desenho ao pixel
- **Fontes:** Unbounded, Instrument Sans e JetBrains Mono (Google Fonts)
- **Estado:** `localStorage`, na chave `mudou-qr:v1`

```
qr-code-dinamico/
├── index.html
├── style.css
├── script.js
├── img/
│   └── mark.svg
├── vendor/
│   └── qrcode.min.js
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

A biblioteca de QR vem junto (`vendor/qrcode.min.js`), então o gerador funciona **sem conexão**. Só as fontes vêm do Google Fonts: sem internet a página usa fontes do sistema. Se o arquivo `vendor/` faltar, o gerador mostra "A biblioteca de QR não carregou" e o resto da página continua legível.

## O que foi testado

Em Chrome headless, com roteiro automático. Passaram:
- estático com acento (`Promoção café São João açaí`) decodificado de volta pelo `BarcodeDetector` do Chrome, e URL estática decodificada igual ao destino
- `javascript:` e endereço quebrado recusados ao gerar e ao editar o destino
- tipo dinâmico: painel de estatísticas com 7 barras, simulação de escaneamento, aviso no download
- um único botão "Gerar QR"; exemplos só preenchem; "Começar de novo" em dois cliques
- 13 larguras de 320 a 2560 px sem rolagem horizontal; Tab por 45 paradas sem perder o anel de foco; `prefers-reduced-motion`

**Não verificado:** leitura por celular de verdade e Safari/Firefox. Antes de imprimir, **escaneie com o celular** o QR estático, principalmente com centro de marca ou texto e em tamanhos pequenos.

## Limites conhecidos

- O link curto é fictício: um QR **dinâmico** gerado aqui não abre nada no celular
- O histórico e as estatísticas ficam só neste navegador e somem se os dados do site forem limpos
- Textos muito longos (acima de cerca de 1.200 bytes) não cabem em um QR e geram aviso
