# Lambe · Carrossel Prime (20/12/2026)

Evolução da ferramenta **Lambe**, 100% no navegador e sem backend, elevando os **6 slides do carrossel (4:5 · 1080×1350)** ao nível editorial **Prime**, mantendo a identidade lambe-lambe, legibilidade no celular, exportação em PNG e cópia de texto.

> **Aviso:** nada é publicado pela ferramenta nem enviado para servidor. Tudo roda localmente no navegador, os PNGs são gerados no `<canvas>` com fontes auto-hospedadas (`fonts/`) e os rascunhos/checklists ficam apenas no `localStorage`.

## O que mudou no Carrossel Prime

1. **6 composições distintas dentro do mesmo sistema gráfico lambe-lambe** (espelhadas 1:1 na prévia HTML e no PNG `1080×1350`):
   - **Slide 1 (Capa):** fundo amarelo-gema, título monumental com filete de base, cartão branco emoldurado com a dor real, destaque de rodapé, cantoneiras de gráfica e barra de progresso de 6 segmentos.
   - **Slide 2 (A Dor Real):** fundo branco com faixa lateral gráfica de 12 px (34 px no PNG), consequência em bloco de papel frio `#EEF1F6` e indicação do público-alvo.
   - **Slide 3 (O Erro Comum):** fundo tinta `#141210` com selo de alerta legível (`✕`), e conversão automática de linhas numeradas (`1.`, `2.`, `3.`) em cartões com crachás `01`, `02`, `03`.
   - **Slide 4 (Na Prática):** moldura de janela do navegador com barra azul ultramar `#1842B8`, descrição da solução e pílulas da stack (`HTML`, `CSS`, `JavaScript`…).
   - **Slide 5 (Antes × Depois):** split empilhado com divisor circular `↓`, bloco superior `ANTES` (papel `#EEF1F6`) e bloco inferior `DEPOIS` (amarelo-gema `#F2C12E` com selo azul ultramar).
   - **Slide 6 (Próximo Passo):** fechamento em azul ultramar `#1842B8` com cartão de CTA em amarelo-gema destacando a palavra-chave / ação única e rodapé `SALVA ESSE POST`.
2. **Controles novos na oficina:**
   - **3 ritmos visuais:** `Ritmo Lambe`, `Papel Editorial` e `Tinta & Gema`.
   - **Seletor visual dos 6 slides** com indicador de cor e etiqueta.
   - **Campo opcional `"Destaque do rodapé / bloco extra"`** por slide, além de etiqueta, título e texto de apoio com checagem de legibilidade no celular (`<= 44` chars no título, `<= 160` chars no corpo).
   - **Modal `"Ver os 6 juntos"`:** visão panorâmica dos 6 slides lado a lado para conferir o ritmo antes de baixar os PNGs (clique em qualquer slide para editar ou baixe todos os 6 PNGs de lá).
3. **Mantido tudo da Lambe Completa:** posts padronizados (LinkedIn e Instagram) com régua de corte, modal Referências (5 fórmulas), roteiro de vídeo (30s/60s), estratégia de conversão (respostas DM, sequência da semana, checklist), rascunhos locais e `Copiar pacote`.

## Como testar localmente

```bash
python3 -m http.server 8780
```

Abra `http://127.0.0.1:8780/` no navegador.

## Skills declaradas

- **Rodaram:** `impeccable` (`detect --json` zerado com 0 avisos, referências `typeset.md`/`layout.md`, fontes via `font-fetch`), `web-design-guidelines` (checklist `references/command.md`), `webapp-testing` (`scripts/with_server.py` + Playwright Python).
- **Faltaram / substituídas:** `frontend-design` (não instalada neste ambiente) e Chrome DevTools MCP — substituídos pela continuidade do sistema lambe-lambe, auditoria visual dos prints dos 6 palcos e dos 6 PNGs exportados + suíte de 35 verificações em Playwright (`testes/testar_lambe_prime.py`).
