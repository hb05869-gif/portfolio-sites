# Controle de Caixa para ME e MEI

Caderno de caixa do mês no navegador: lance entradas e saídas, veja o total de cada uma e a sobra, com a retirada do dono (pró-labore) separada das despesas da empresa. HTML, CSS e JavaScript puros, sem login, sem servidor, sem biblioteca.

> **Não é contabilidade nem DRE formal e não substitui contador.** Não calcula imposto, não gera guia e não informa valor oficial de DAS. Os exemplos que a ferramenta carrega são fictícios e marcados como tal.

**Para quem:** MEI e ME pequena que misturam a conta pessoal com a da empresa e não sabem se sobrou dinheiro no mês.

## O que faz

- Adiciona **entrada** e **saída** com data, descrição, valor, categoria e tipo.
- Categorias de entrada: Vendas, Serviços, Outros. Categorias de saída: Fornecedor, Aluguel, DAS, Pró-labore, Outros.
- **Edita** e **exclui** lançamentos (a exclusão pede confirmação).
- **Filtra por mês**: seletor, mais botões de mês anterior e próximo.
- Mostra **entradas**, **saídas** e **sobra do mês** (entradas menos saídas). Em saídas, separa "empresa" de "retirada do dono".
- A retirada do dono (Pró-labore) aparece marcada na lista ("Retirada do dono") e com barra listrada no gráfico.
- **Gráfico por categoria** em HTML e CSS, com o valor escrito ao lado de cada barra.
- **Exporta CSV do mês filtrado**: separador `;`, vírgula decimal, UTF-8 com marca BOM, linhas CRLF. Colunas: Data, Descrição, Tipo, Categoria, Grupo, Valor. Texto que começa com `=`, `+`, `-` ou `@` ganha um apóstrofo para a planilha não tratar como fórmula.
- **Salva só neste navegador** (`localStorage`, chave `controle-caixa-me-mei:v1`). Botão **Apagar todos os dados** com confirmação. Se o navegador não deixar salvar, a página avisa e continua funcionando em memória.

## Como funciona por dentro

- Valores guardados em **centavos inteiros**; a conta nunca usa número decimal. O campo de valor aceita `1.234,56`, `1234,56`, `1234.56`, `12,5` e `R$ 75`; recusa zero, negativo, letras e mais de 2 casas.
- Teto por lançamento: R$ 999.999.999,99. Descrição até 80 caracteres.
- Dados salvos com defeito (JSON inválido, categoria que não existe, valor negativo) são descartados com aviso, sem quebrar a página.
- Texto digitado é sempre inserido como texto, nunca como HTML.

## Arquivos

`index.html`, `style.css`, `script.js` e `preview.png` (1440 px, com dados de exemplo fictícios). Fontes via Google Fonts (Instrument Serif, Figtree, IBM Plex Mono).

## Limites conhecidos

- Os dados ficam em um só aparelho e um só navegador: não há sincronização nem cópia de segurança. Exporte o CSV para guardar.
- Não importa CSV de volta.
- Um mês por vez; não há relatório do ano.
- Limpar os dados do navegador apaga os lançamentos.
- No celular, a tabela vira lista de cartões.
- Testado no Chrome. Não testado em Safari, Firefox, aparelho real nem com leitor de tela.
