# Precificação para ME e MEI

Calculadora de preço de venda que roda 100% no navegador (HTML, CSS e JavaScript puros, sem login, sem servidor, sem biblioteca). Feita por Henrique Magalhães, Desenvolvedor de Software, Cuiabá-MT.

**Para quem:** ME e MEI que vendem na loja, no Instagram, no Mercado Livre ou na Shopee e precificam no chute, deixando a taxa do cartão, a comissão do marketplace e o frete comerem a margem.

## O que faz

1. Entradas: custo do produto ou serviço, custo fixo por venda, margem desejada, frete e onde vende (venda direta ou marketplace).
2. Taxas editáveis por meio de pagamento (Pix, débito, crédito à vista e crédito parcelado) e comissão do marketplace.
3. Preço sugerido = (custo + custo fixo + frete) ÷ (1 − taxa − comissão − margem), arredondado **para cima** ao centavo.
4. Lucro por venda e margem real depois de taxa, comissão e frete. Campo opcional "Preço que você cobra hoje" mostra o lucro e a margem real nesse preço (negativo = prejuízo, com alerta).
5. Tabela do mesmo produto no Pix, débito, crédito à vista, crédito parcelado e marketplace: o preço para manter a margem e o lucro se você cobrar em todos o mesmo preço do Pix.
6. Salva o último cálculo só no navegador (`localStorage`). "Limpar cálculo" apaga e oferece "Desfazer" por 12 segundos.

Contas em centavos inteiros e taxas em pontos-base (1% = 100), sem erro de ponto flutuante.

## Avisos importantes

- **As taxas e comissões já preenchidas são exemplos fictícios, não taxas oficiais.** Edite com os valores da sua operadora e do seu marketplace.
- Na linha Marketplace conta só a comissão informada (sem taxa de pagamento à parte). Se o marketplace cobra uma taxa separada, some na comissão.
- No crédito parcelado vale uma taxa só, qualquer que seja o número de parcelas.
- O lucro é **antes de impostos**: a ferramenta não calcula imposto, DAS, nem informa valor oficial.
- Não garante preço de mercado, venda nem lucro.
- Os dados nunca saem do aparelho.

## Identidade

Identidade própria, distinta da vitrine e do Controle de Caixa: o mundo é a etiqueta de preço da lojinha. Índigo `#1E1B5C`, açafrão `#FFC21A` (etiqueta e alertas de destaque), lavanda-gelo `#F1F0FA`, vermelho `#B3261E` só para erro e prejuízo. Fontes: Bricolage Grotesque (títulos e preço) e Figtree (texto), via Google Fonts.

## Arquivos

`index.html`, `style.css`, `script.js`, `preview.png` (1440 px).
