# Lambe Completa · Sistema de conteúdo no navegador para atrair clientes

Evolução da ferramenta **Lambe**, 100% no navegador e sem backend, pensada para o Henrique transformar qualquer um dos **11 projetos publicados no portfólio** (`https://hb05869-gif.github.io/portfolio-sites/`) em uma campanha completa de captação de clientes: **post padronizado (LinkedIn e Instagram)**, **referências editoriais aplicáveis**, **carrossel em PNG**, **roteiro de vídeo** e **estratégia de conversão**.

> **Aviso:** nada é publicado pela ferramenta nem enviado a servidor. Os textos vão apenas para a área de transferência, os PNGs são gerados no `<canvas>` do navegador e os rascunhos/checklists ficam apenas no `localStorage`.

## O que mudou nesta evolução

1. **Post completo e padronizado para clientes:**
   - Objetivos: `Atrair cliente`, `Vender site`, `Bastidores` e `Busco vaga`.
   - Barra de **anatomia do post** mostrando cada bloco da estrutura ativa (`Gancho`, `Dor`, `Solução`, `Oferta`, `Chamada`), além de **Outra abertura** (3 variações), **Um detalhe seu**, **Chamada (CTA)** (`Pedir DM`, `Palavra no comentário`, `Link no portfólio`), **Stack**, **Hashtags** e **Régua de corte** do `"ver mais"` (210 no LinkedIn; 125 no Instagram).
2. **Referências editoriais aplicáveis em 1 clique:**
   - Botão **Referências** no topo (e seletor na oficina) com 5 fórmulas reais de copy e conteúdo: **PAS (Dor → Consequência → Solução)**, **Antes / Depois / Ponte**, **Estudo de caso enxuto**, **3 erros comuns + demonstração** e **AIDA direto**.
3. **Carrossel (6 slides · 4:5 · 1080×1350):**
   - Gera 6 slides padronizados (`Capa`, `A dor real`, `O erro comum`, `Na prática`, `Antes × Depois`, `Próximo passo`), todos editáveis com checagem de legibilidade para celular, prévia 4:5 ao vivo, **Copiar texto dos 6 slides**, **Baixar slide (PNG)** e **Baixar 6 slides**.
4. **Roteiro de vídeo (Reels / TikTok / Shorts · 30s ou 60s):**
   - Alterna entre roteiro rápido (`30s`, 4 cenas) e completo (`60s`, 5 cenas) com `Tempo`, `Texto na tela`, `O que mostrar` e `Fala`, cálculo automático de tempo estimado (~130 palavras/min) e prévia 9:16 em formato teleprompter.
5. **Estratégia de conversão + Pacote completo:**
   - **Direção comercial** (público ideal, dor que faz responder, oferta real sem inventar preço, palavra-chave e CTA).
   - **3 respostas prontas para DM e comentário** (editáveis, com botão individual `Copiar resposta`).
   - **Sequência sugerida da semana** (4 dias) e **Checklist antes de publicar** (5 itens salvos por projeto no `localStorage`).
   - Botão **Copiar pacote** no topo exporta todas as peças do projeto de uma vez.

## Identidade visual e stack

- **Identidade lambe-lambe mantida (sem neon):** amarelo-gema `#F2C12E`, papel gráfico frio `#EEF1F6`, folha `#FFFFFF`, tinta `#141210`, azul ultramar `#1842B8`, vermelho `#B91C1C` apenas em estouro de limite; fontes auto-hospedadas `Big Shoulders Display` e `Atkinson Hyperlegible Next` em `fonts/`.
- **Stack:** HTML5 semântico, CSS3, JavaScript vanilla, Canvas 2D (`1080×1080` e `1080×1350`) e `localStorage`.

## Como testar localmente

```bash
python3 -m http.server 8779
```

Abra `http://127.0.0.1:8779/` no navegador.

## Skills declaradas

- **Rodaram:** `impeccable` (detector `impeccable detect --json` zerado, além das diretrizes de Operate/craft-floor e fontes baixadas via `font-fetch`), `web-design-guidelines` (checklist `references/command.md`), `webapp-testing` (`scripts/with_server.py` + Playwright Python).
- **Faltaram / substituídas:** `frontend-design` (não instalada) e Chrome DevTools MCP — substituídos por auditoria visual direta dos prints nas 5 larguras e nos 5 formatos + suíte automatizada de 39 verificações em Playwright (`testes/testar_lambe_completa.py`).
