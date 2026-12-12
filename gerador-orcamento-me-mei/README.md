# Orçamento Pronto — gerador de orçamento e proposta para ME e MEI

Ferramenta 100% no navegador (HTML, CSS e JavaScript puros): sem login, sem servidor, sem Python no código. Os dados ficam só no `localStorage` do aparelho.

**Problema:** ME e MEI mandam orçamento em texto solto no WhatsApp, sem prazo, validade nem condições, e perdem venda por falta de apresentação.

## O que faz

1. Dados de quem orça (nome/empresa, contato) e do cliente (nome), nº da proposta e data. Tudo editável; só os itens são necessários para ter total.
2. Itens com descrição, quantidade (aceita fração: `2,5`), valor unitário e subtotal por item; adicionar e remover (até 50). Enter no valor do último item adiciona outro.
3. Desconto opcional em % ou em R$, com total final. Desconto inválido (acima de 100% ou do subtotal) mostra o motivo e **não é aplicado**.
4. Prazo de entrega, validade da proposta e forma de pagamento em texto livre; observações livres. O que fica em branco não aparece.
5. Folha da proposta ao vivo, pronta para **imprimir ou salvar em PDF** pelo navegador (CSS de impressão: só a folha, A4, cabeçalho da tabela repete em várias páginas).
6. **Copiar texto resumido** para o WhatsApp (com caminho reserva se o navegador negar a cópia; o texto também pode ser lido em "Ver o texto do WhatsApp").
7. Salva o último orçamento só neste navegador; **Limpar tudo** com **Desfazer** (aviso e botão fixo no topo do formulário).
8. Aviso fixo no topo: é um gerador de proposta, não é nota fiscal, não é contrato e não substitui o contador.

## Contas

Dinheiro em centavos inteiros (BigInt); quantidade com até 3 casas, valor com até 2, desconto % com até 2. **Arredondamento: meio centavo sobe** (decisão minha, não regra fiscal): 2,5 × 33,33 = 83,325 → 83,33. O desconto % é calculado sobre o subtotal e arredondado uma vez. Limites: valor unitário até R$ 9.999.999,99, quantidade até 99.999,999.

## Não inventa nada

Nenhum preço, prazo, condição ou contato padrão. Os campos começam vazios. O botão **Carregar exemplo fictício** preenche nomes e valores inventados, marcados como exemplo; a folha (inclusive impressa) leva o selo "Exemplo fictício" **enquanto sobrar qualquer dado de exemplo** (nome, contato, cliente, prazo, validade, pagamento, observações), e o texto do WhatsApp leva o mesmo aviso. O e-mail do exemplo usa o domínio reservado `.invalid`.

Item com erro (quantidade ou valor inválido) fica fora da folha e do total; ao tocar em Imprimir ou Copiar, o primeiro toque avisa quantos itens ficam de fora e o segundo segue.

## Identidade visual própria

Framboesa `#A3114A` e tinta `#241A1F` sobre rosa-papel `#F6EEF0`, com blush `#FBE4EB` no total; erro em `#9A3412`. Schibsted Grotesk na interface; Source Serif 4 só na folha da proposta (é o documento). Distinta da vitrine (creme/marinho), do verde do Controle de Caixa e do índigo/açafrão da Precificação. Sem animação (só a troca instantânea de estados), sem neon, sem gradiente.

## Arquivos

`index.html`, `style.css`, `script.js`, `preview.png` (1440 px). Fontes pelo Google Fonts (não hospedadas aqui).

## Acessibilidade

Skip link; um `h1`, hierarquia sem saltos; `fieldset`/`legend` por item; todo campo com `label`; erros em região `aria-live` perto do campo (`aria-invalid` + `aria-describedby`); foco visível de 3 px; alvos de toque de 44 px; `prefers-reduced-motion`; texto 200% sem rolagem horizontal; larguras de 320 a 1920 px.

## Testado

Playwright (Chrome headless). 136 verificações de fluxo, 17 de totais (contas à mão + 200 casos aleatórios contra um oráculo `Decimal` independente, com controle que precisa divergir), 5 do PDF gerado (1 e 3 páginas A4). Detalhes, controles e o que **não** foi verificado: ver `RELATORIO.md` da entrega.

## Limites conhecidos

Um orçamento só (o novo apaga o anterior; Desfazer não sobrevive a recarregar a página). Sem impostos, CNPJ, assinatura nem logotipo. Não valida documento fiscal. Imprimir/PDF depende do diálogo do navegador. Não foi aberto em Safari, Firefox nem aparelho real.
