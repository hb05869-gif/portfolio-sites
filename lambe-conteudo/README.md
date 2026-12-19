# Lambe · Ferramenta de conteúdo para LinkedIn e Instagram

Ferramenta 100% no navegador, sem backend, sem conta e sem servidor, feita para o Henrique criar posts prontos para colar sobre os projetos do portfólio (`https://hb05869-gif.github.io/portfolio-sites/`).

> **Aviso:** nada é publicado pela ferramenta nem enviado para fora do aparelho. O texto vai apenas para a área de transferência, e os rascunhos ficam salvos localmente no `localStorage`.

## O que a ferramenta faz

1. **Escolha do projeto (11 projetos reais da vitrine):** lista com filtro por categoria (`Todos 11`, `Ferramentas 6`, `Jogos 3`, `Sites 2`), usando os nomes, descrições, stacks e links ao vivo da vitrine publicada.
2. **Montagem do post para LinkedIn e Instagram:**
   - Abas **LinkedIn** e **Instagram** (com navegação por clique e teclado: setas, Home, End).
   - **Objetivo:** `Lançamento`, `Bastidores` ou `Busco vaga`.
   - **Tom:** `Direto`, `Conversa` ou `Técnico`.
   - **Outra abertura:** alterna entre 3 aberturas diferentes para cada combinação.
   - **Extras:** campo opcional `"Um detalhe seu"`, seletor de link (`No texto`, `"Link no perfil"`, `Sem link`), checkboxes `Stack` e `Hashtags`.
   - **Proteção de edição manual:** ao editar o texto diretamente, trocar filtros ou opções não sobrescreve suas alterações; o botão `"Refazer com as opções"` regenera sob demanda.
3. **Régua de corte e checagens em tempo real:**
   - Mostra contagem de caracteres (`tabular-nums`), limite da rede (3.000 no LinkedIn, 2.200 no Instagram) e a marca exata do corte de `"ver mais"` (210 no LinkedIn, 125 no Instagram).
   - Exibe exatamente o trecho que aparece antes do corte e avisos objetivos (limite excedido, contagem de hashtags, aviso de link não clicável na legenda do Instagram).
4. **Prévia da rede, cópia e capa PNG:**
   - Prévia visual no formato do LinkedIn e do Instagram, com botão `"…ver mais"` / `"mais"` que revela o restante destacando onde ocorreu a dobra.
   - Botão **Copiar texto** (Clipboard API com fallback) e confirmação em `aria-live="polite"`.
   - Na aba Instagram: prévia de capa tipográfica quadrada e botão **Baixar capa (PNG)** em `1080×1080` gerada no `<canvas>` do navegador.
   - **Rascunhos salvos:** salvar, abrir e excluir (com opção **Desfazer**) no `localStorage`.

## Stack e identidade visual

- **Stack:** HTML5 semântico, CSS3 moderno (Grid, `:has()`, `popover`), JavaScript vanilla sem dependências externas.
- **Identidade própria ("Lambe"):** inspirada em cartaz lambe-lambe de gráfica tipográfica, sem neon e distinta da vitrine e dos demais projetos.
  - Paleta: amarelo-gema `#F2C12E` (cabeçalho e régua), folha `#FFFFFF`, fundo gráfico frio `#EEF1F6`, tinta preta `#141210`, azul ultramar `#1842B8` (ações e seleção) e vermelho `#B91C1C` apenas em estouro de limite.
  - Tipografia auto-hospedada (`fonts/`): **Big Shoulders Display** (display condensado) e **Atkinson Hyperlegible Next** (corpo).

## Skills declaradas

- **Rodaram:** `impeccable` (contexto, `concept-seed` em modo degradado offline, `font-fetch` e detector `impeccable detect`), `web-design-guidelines` (checklist local `references/command.md`), `webapp-testing` (`scripts/with_server.py` + Playwright Python) e `gdrive` (busca inicial).
- **Faltaram / substituídas:** `frontend-design` (não instalada neste ambiente), `impeccable` online roll/challengers (sem acesso ao serviço de roll no sandbox) e Chrome DevTools MCP — substituídos por direção própria documentada, auditoria visual dos prints nas 5 larguras e suíte automatizada de 40 verificações em Playwright (`testes/testar_lambe.py`).

## Como abrir localmente

```bash
python3 -m http.server 8765
```

Depois abra `http://127.0.0.1:8765/` no navegador.

## Limites conhecidos

- A geração de texto é 100% determinística a partir dos fatos reais dos 11 projetos cadastrados (sem backend e sem inventar métricas, clientes ou depoimentos).
- Testado em Chromium headless (Playwright); não foi testado em Safari/Firefox, aparelho físico iOS/Android nem leitor de tela real (VoiceOver/NVDA).
- Rascunhos ficam apenas no `localStorage` do navegador onde foram salvos.
