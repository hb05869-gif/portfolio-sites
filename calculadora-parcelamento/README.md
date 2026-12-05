# Quanto Sai: calculadora de parcelamento

[Ver ao vivo](https://hb05869-gif.github.io/portfolio-sites/calculadora-parcelamento/)

![Prévia do site Quanto Sai](preview.png)

> **Projeto de teste fictício**, feito para o portfólio. As taxas e os preços dos exemplos (R$ 1.000 em 12x, R$ 5.000 em 24x, celular em 10x) são **fictícios** e não são de nenhum banco ou loja. A conta **não inclui tarifas, seguros nem IOF** e **não é conselho de investimento**. O site não usa fotos.

## O que é

Uma calculadora de parcelamento em português que mostra na hora quanto sai cada parcela, o total pago e quanto vai de juros. Roda no navegador, sem cadastro e sem enviar nada a servidor.

O conceito visual é o **carnê**, aquele talão de parcelas destacáveis: o resultado é um cupom com picote, o fundo do cupom tem um padrão guilhochê (o desenho fino dos papéis de segurança), o verde é o principal e o **vermelho é só juros**.

## O que foi feito

**Calculadora (acima da dobra)**
1. **Entradas:** valor (R$), juros ao mês (%) e número de parcelas (1 a 48), cada uma com campo digitável **e** controle deslizante sincronizados. O campo aceita o formato brasileiro (`1.500,50`, `2,5`) e também `2.5` para a taxa
2. **Cálculo instantâneo, sem botão:** parcela mensal (Tabela Price), total pago e total de juros. Com taxa zero, a parcela é o valor dividido pelas parcelas
3. **Taxa ao ano equivalente:** `(1 + i)^12 − 1`
4. **Modo "Descobrir juros embutidos":** informe preço à vista, valor da parcela e número de parcelas. A calculadora acha a taxa escondida (bisseção) e os juros embutidos
5. **Price x SAC em abas**, com a frase comparando os dois (quanto a SAC paga a menos de juros e quanto a primeira parcela é maior) e a **tabela mês a mês recolhível** (parcela, juros, amortização e saldo devedor)
6. **Gráfico principal x juros** em rosca de SVG puro, com legenda em texto e percentual
7. **Exemplos prontos:** R$ 1.000 em 12x, R$ 5.000 em 24x, celular em 10x e "à vista ou 10x de R$ 110" (que abre o modo de juros embutidos)
8. **Copiar resultado** com um clique (com texto de aviso incluído) e **Limpar**
9. **Aviso claro** de que a conta não inclui tarifas, seguros nem IOF, junto ao resultado e no rodapé

**Landing**
- Hero com a calculadora funcionando, Price x SAC, "A parcela cabe no bolso. O total, nem sempre." (3 cenários da mesma compra com taxas de exemplo), como funciona em 3 passos, FAQ com 8 dúvidas reais e CTA final
- **Sem depoimentos:** a instrução os trata como opcionais, e preferi não inventar nenhum

**Qualidade**
- Mobile primeiro. No celular, uma barra fixa no rodapé mostra a parcela e o total enquanto o cupom está fora da tela
- HTML semântico, foco visível, link "pular para a calculadora", abas no padrão ARIA com setas, Home e End
- `aria-live` no resultado: o leitor de tela recebe só a frase final (a animação do número é ignorada)
- Validação em tempo real, com mensagem clara em cada campo (`aria-invalid` e `role="alert"`)
- `prefers-reduced-motion` desliga a animação do número, a rosca e as transições
- Contraste conferido: todos os pares de cor de texto ficam acima de 4,5:1 (o menor é 4,71:1, vermelho sobre rosa claro)

## Stack

HTML, CSS e JavaScript puros, sem framework, sem build e sem biblioteca. Fontes **Archivo** e **IBM Plex Mono** (Google Fonts, precisam de internet; sem elas a página usa fontes do sistema e continua funcionando).

```
calculadora-parcelamento/
├── index.html
├── style.css
├── script.js
├── img/
│   ├── marca.svg
│   └── guilhoche.svg
├── preview.png
└── README.md
```

### Como abrir

Dê dois cliques em `index.html` ou, na pasta:

```bash
open index.html
# ou, com servidor local
python3 -m http.server 8000
```

### A matemática

- **Price:** `P = PV × i ÷ (1 − (1 + i)^−n)`. Exemplo verificado da pesquisa: R$ 10.000 em 24x a 2% ao mês = **R$ 528,71** por parcela
- **SAC:** amortização fixa `PV ÷ n`, juros = saldo devedor × i, parcela decrescente
- **Juros embutidos:** acha `i` tal que a parcela Price de `PV` em `n` vezes seja igual à parcela informada. Exemplo da pesquisa: R$ 1.000 à vista ou 10 × R$ 110 = **1,77% ao mês**, R$ 100 de juros
- As funções puras ficam expostas em `window.Parcelamento` (usadas pelo teste)

## Skills usadas de fato

Combo do tipo "ferramenta" do manual (`frontend-design` → `web-design-guidelines` → `webapp-testing`):

| Etapa | Skill do manual | O que aconteceu |
|---|---|---|
| Construir | `frontend-design` | **Usada.** Plano de design (paleta, tipografia, layout, princípios) revisado antes de construir |
| Revisar | `web-design-guidelines` | **Não estava disponível**, então não foi usada. Fiz **revisão manual por print** (desktop 1440 px e celular 390 px) e conferência de contraste |
| Testar | `webapp-testing` | **Não estava disponível**, então não foi usada. Fiz um **roteiro de teste próprio no Chrome headless** (abaixo) |

`Impeccable` e as demais skills do catálogo não fazem parte do combo e não foram usadas.

**O que a revisão manual encontrou e corrigiu**
- Número da parcela capturado no meio da animação no primeiro carregamento (agora a primeira pintura não anima, e um timer garante o valor final mesmo em aba em segundo plano)
- Bug de arredondamento: com taxa zero, 12 × R$ 83,33 somava R$ 999,96 e mostraria "juros de −R$ 0,04" (agora o total é o valor e os juros nunca ficam negativos)
- Campos e painéis transbordando para a direita no celular (colunas de grid sem `minmax(0, 1fr)`)
- Linhas divisórias das seções mais largas que a coluna de conteúdo, e rodapé fora do alinhamento
- Texto explicativo dos cenários que não fazia sentido para parcelas fixas
- "1,77% ao mês" grande demais no modo de juros embutidos (agora o número grande é só `1,77%`, e a unidade vai no rótulo)
- No celular o resultado só aparecia depois de mais de 1.100 px de rolagem (agora há a barra fixa de resultado)

## O que foi testado

Roteiro automático em Chrome headless: **60 verificações, 60 passaram**. Os arquivos do teste não estão nesta pasta.

- **Matemática contra valores conhecidos:** Price R$ 10.000 / 24x / 2% = R$ 528,71, total R$ 12.689,04 e juros R$ 2.689,04; taxa ao ano 26,82%; taxa zero (parcela R$ 83,33, total R$ 1.000,00, juros zero); uma parcela só; SAC com primeira parcela R$ 616,67, última R$ 425,00 e juros de R$ 2.500; juros embutidos de 1,77% ao mês (e a parcela reconstruída com a taxa achada); parcelas somando menos que o à vista; saldo final zero; leitura de números no formato brasileiro e entradas inválidas
- **Tela:** valores iniciais, digitar, sliders sincronizados, `2.5` lido como 2,5%, validação (parcelas 60, taxa 45%, texto no valor) e recuperação do erro, abas e teclado (setas e End), os 4 exemplos, aba SAC e tabela, copiar (texto e confirmação), limpar, digitar do zero depois de limpar
- **Acessibilidade básica:** todos os campos têm rótulo, todos os botões têm nome, a frase de `aria-live` é preenchida, e não houve nenhum erro de JavaScript
- **Visual:** capturas em 1440 px e 390 px, incluindo o modo de juros embutidos e a aba SAC com a tabela aberta

## Limites conhecidos

- **Não testado** em Safari, Firefox ou em celular real (só Chrome headless; os controles deslizantes têm estilo próprio para os dois motores, mas só o do Chrome foi visto). **Não testado com leitor de tela real** nem com teclado físico (as teclas foram simuladas por eventos)
- Os testes de teclado e de copiar usam eventos simulados; o `navigator.clipboard` foi simulado, e o caminho alternativo de cópia (`execCommand`) não foi exercitado
- **Arredondamento:** valores ao centavo. No Price, o total é parcela arredondada × número de parcelas. Na prática, a última parcela costuma absorver os centavos, e a soma das colunas da tabela pode diferir em centavos do total (há aviso na página)
- Taxa de 0% a 30% ao mês, valor de R$ 1 a R$ 1.000.000 e de 1 a 48 parcelas. Os controles deslizantes vão só até R$ 50.000 (o campo aceita mais)
- A conta não inclui IOF, tarifas nem seguros, e **não substitui o custo efetivo total (CET)** do contrato. Datas, carência e outros encargos não são considerados
- Não há persistência: recarregar a página volta ao exemplo inicial (R$ 10.000 em 24x a 2% ao mês, um exemplo verificado na pesquisa)
- O trabalho foi feito numa pasta local e entregue pelo conector do Drive, porque este Mac não tem a pasta sincronizada do Drive (I-18)
