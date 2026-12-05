# Pomo: timer Pomodoro de foco

[Ver ao vivo](https://hb05869-gif.github.io/portfolio-sites/pomodoro-foco/)

![Prévia do site Pomo](preview.png)

> **Sobre o `preview.png`:** mostra o app **depois de um uso simulado** (3 ciclos, tarefas e histórico criados por um script de teste, com relógio falso). Não são dados reais de ninguém. Ao abrir o site pela primeira vez, tudo começa zerado.

## O que é

Um timer Pomodoro em português para focar em estudo e trabalho, com ciclos, pausas, lista de tarefas e histórico do dia. Roda inteiro no navegador, sem cadastro, e nada é enviado a servidor algum. O método foi criado por Francesco Cirillo.

O conceito visual é o **timer de cozinha em formato de tomate** que deu nome à técnica: um mostrador com 60 marcas de minuto, o arco de progresso esvaziando em vermelho-tomate e o tempo gigante no centro, em serifa leve.

## O que foi feito

**Timer (acima da dobra no desktop e no celular)**
1. **3 modos com tempo editável:** Foco 25 min, Pausa curta 5 min e Pausa longa 15 min. Os três tempos mudam em "Ajustar tempos" (foco de 1 a 120, curta de 1 a 60, longa de 1 a 90), com validação e mensagem clara. As escolhas ficam salvas
2. **Progresso circular, tempo gigante, Iniciar/Pausar/Continuar e Reiniciar.** O anel esvazia conforme o tempo passa; cada dígito tem largura fixa, então o número não "treme" a cada segundo
3. **Troca automática de modo ao fim do tempo**, com **som suave** (três notas de seno, volume baixo), **aviso visual** e botão **Som ligado/desligado**. A pausa longa vem depois de cada 4 ciclos de foco do dia. Opcionalmente, o próximo modo começa sozinho (desligado por padrão)
4. **Contador de ciclos completos do dia e lista de tarefas:** adicionar, marcar como feita, remover e escolher "Focar nesta". **Ao fim de um ciclo, se há uma tarefa em foco, o aviso pergunta se ela foi concluída**, com "Marcar como feita" ou "Ainda não". Cada tarefa conta quantos ciclos recebeu
5. **Histórico salvo no navegador (localStorage):** minutos focados e ciclos de hoje, o log do dia (hora, tipo, minutos e tarefa), os últimos dias e um botão "Apagar histórico"
6. **Landing:** como funciona em 3 passos, por que focar em ciclos funciona, FAQ com 7 dúvidas reais e CTA final. **Sem depoimentos** (a instrução manda não inventar)

**Decisões que tomei onde a instrução não definia** (o Spider pode discordar):
- **Só conta ciclo de foco que chegou ao fim.** O tempo parcial (reiniciar no meio) não entra nos "minutos focados", e a página diz isso
- **Se o tempo acabar com a página fechada**, o ciclo **não é contado** (não há como saber se houve foco), e o timer avisa. Se ainda houver tempo, ele continua de onde estava
- **O próximo modo não começa sozinho por padrão:** a troca é automática, mas você decide quando iniciar. Dá para mudar em "Ajustar tempos"
- **Os minutos contados são a duração que de fato rodou**, mesmo que você edite o tempo de foco no meio do ciclo
- **Trocar de modo no meio de um ciclo pede confirmação** (`window.confirm`), porque o tempo atual se perde

**Qualidade**
- **Tempo real:** o timer calcula pelo horário (`Date.now`), não por contagem de ticks, então não atrasa com a aba em segundo plano. O título da aba mostra o tempo que falta
- **Acessibilidade:** HTML semântico, link "pular para o timer", foco visível de 3 px em tudo, `role="timer"` com texto para leitor de tela que anuncia **a cada minuto** (e não a cada segundo), região `aria-live` para os eventos (iniciado, pausado, concluído) e para o aviso, controles nativos com rótulo, `aria-pressed` nos modos e no som
- `prefers-reduced-motion` desliga as transições, a pulsação do anel e a rolagem suave
- **Tema claro e escuro** (`prefers-color-scheme`), com contraste conferido. O tom do fundo muda de leve nas pausas, sem segunda cor
- No celular, uma pílula com o tempo aparece quando o timer sai da tela e leva de volta a ele

## Paleta e fontes

**Uma cor só de destaque: vermelho-tomate** (`#bf3a22` no claro, `#ff7d63` no escuro), usado só no anel, no botão principal, na marca de seleção e no foco. O resto é neutro (cinza frio).

| Token | Claro | Escuro |
|---|---|---|
| Fundo (foco) | `#eceff1` | `#161b1f` |
| Fundo (pausa curta / longa) | `#e3e8eb` / `#d9dfe3` | `#12161a` / `#0e1215` |
| Superfície | `#f8f9fa` | `#1e2429` |
| Texto / secundário | `#1c2226` / `#515d66` | `#eef1f3` / `#a9b5bd` |
| Destaque | `#bf3a22` | `#ff7d63` |

**Contraste (WCAG):** texto acima de 4,5:1 em todos os fundos dos dois temas (o menor é 5,02:1, texto secundário sobre o fundo da pausa longa, claro). Botão principal 5,46:1 (claro) e 6,91:1 (escuro). O anel, que é elemento não textual, fica acima de 3:1.

**Fontes** (Google Fonts, precisam de internet; sem elas a página usa Georgia e a fonte do sistema): **Newsreader** (títulos e números) e **Hanken Grotesk** (interface). Nenhuma das duas foi usada nos outros sites da série.

## Stack

HTML, CSS e JavaScript puros, sem framework, sem build e sem biblioteca. O som usa a Web Audio API (osciladores), sem arquivo de áudio.

```
pomodoro-foco/
├── index.html
├── style.css
├── script.js
├── img/
│   └── marca.svg
├── preview.png
└── README.md
```

Para abrir, dê dois cliques em `index.html` ou rode `python3 -m http.server` na pasta. Não precisa de servidor.

**Ponto de injeção para testes:** `script.js` aceita um relógio falso em `window.__pomodoroClock` e expõe `window.__pomodoroTick`. Sem eles, usa `Date.now()` normalmente. Existem só para os testes automáticos conseguirem avançar 25 minutos de forma determinística.

## Skills usadas de fato

Combo do tipo "ferramenta" do manual (`frontend-design` → `web-design-guidelines` → `webapp-testing`):

| Etapa | Skill do manual | O que aconteceu |
|---|---|---|
| Construir | `frontend-design` | **Usada.** Plano de design (paleta, tipografia, layout e princípios) revisado antes de construir, para não cair no creme com terracota nem no preto com acento ácido |
| Revisar | `web-design-guidelines` | **Não estava disponível**, então não foi usada. Fiz **revisão manual por print** (desktop 1440 px e celular 390 px, claro e escuro) e conferência de contraste |
| Testar | `webapp-testing` | **Não estava disponível**, então não foi usada. Fiz um **roteiro de teste próprio no Chrome headless** (abaixo) |

As referências novas de `06-referencias` (Ponytail, Claude Code Setup, config de modelos etc.) não estavam instaladas aqui e não foram usadas.

**O que a revisão encontrou e eu corrigi**
- Checkboxes saindo como quadrados escuros no tema claro: o `color-scheme` só estava na meta tag. Agora está no CSS, junto com as cores de cada tema
- Aviso duplicado ao iniciar (o leitor de tela falaria duas vezes) e `aria-live` que não funcionava dentro de `role="timer"`
- Bug de contagem: mudar o tempo de foco no meio de um ciclo faria o ciclo contar o valor novo e não o que rodou
- Tempo pequeno demais para um "timer gigante" (agora ocupa o mostrador)
- Sem valor de reserva para `cqw` em navegadores sem container queries

## O que foi testado

Roteiro automático em Chrome headless, com **relógio falso** para avançar o tempo e **AudioContext falso** para provar o som. **56 verificações no roteiro, 56 passaram**, mais um teste de relógio real (abaixo), que também passou. Os arquivos de teste não estão nesta pasta.

- **Timer:** estado inicial, iniciar, passar 1 s (24:59 e título da aba), anel esvaziando, anúncio por minuto, pausar (o tempo **não anda** pausado), continuar, reiniciar
- **Modos:** troca, tom de fundo, confirmação ao trocar no meio de um ciclo
- **Tempos editáveis:** valores válidos, "0", texto e 200 inválidos, com erro claro e `aria-invalid`
- **Tarefas:** vazia (erro), adicionar, focar, marcar feita, remover
- **Ciclos:** fim do foco (ciclo, minutos, troca para pausa curta, aviso, pergunta da tarefa, histórico, "Marcar como feita"), fim da pausa, **pausa longa só no 4º ciclo**, 100 minutos em 4 ciclos
- **Som:** nenhum áudio criado antes de interação; 3 notas ao fim do ciclo com som ligado; **zero notas com som desligado**
- **Opção "começar sozinho"**, persistência no localStorage, apagar histórico (mantém as tarefas)
- **Recarregar a página (2 cenários):** voltar com o timer ainda rodando (continua) e voltar depois que o tempo acabou (avisa, não conta o ciclo)
- **Relógio real:** um foco de 1 minuto terminou sozinho e foi contado
- **Acessibilidade e layout:** sem transbordo horizontal em 390 e 1440 px, botão Iniciar acima da dobra nos dois tamanhos, contorno de foco de 3 px em todos os controles, campos e botões com nome, nenhum erro de JavaScript

## Limites conhecidos e pontos fracos que eu mesmo vejo

- **Som nunca foi ouvido por mim.** Testei que as notas são criadas e que o mudo as impede, mas não o timbre nem o volume em alto-falante real
- **Só Chrome headless.** Não testei em Safari, Firefox nem celular real. `color-mix` e container queries (`cqw`) pedem navegadores recentes; o tamanho do tempo tem valor de reserva, o `color-mix` (fundo do campo inválido e do botão do modo) não
- **Leitor de tela real não testado.** O anúncio por minuto e os avisos foram conferidos só pelo DOM
- **Aba escondida:** o timer não atrasa, mas o aviso e o som podem ser adiados pelo navegador. Não usei a Notification API (pediria permissão), então só o título da aba avisa
- **Estado de hover** e a **pulsação do anel** no fim do ciclo não foram vistos em captura
- **Tarefas:** não dá para renomear nem reordenar; o limite é de 100
- **O contraste entre os modos é sutil de propósito** (um tom de fundo, sem segunda cor). Quem quiser um sinal mais forte de "estou na pausa" encontra só o rótulo e o fundo
- **Confirmações com `window.confirm`** (trocar de modo no meio e apagar histórico) são funcionais, mas não são o desenho mais bonito
- A seção "Por que focar em ciclos funciona" explica o método com raciocínio simples e avisa que não é promessa de resultado nem recomendação de saúde. **Não cita estudos**, porque a pesquisa em `05-pesquisas` só traz a técnica e o autor
- O histórico guarda no máximo 30 dias e 200 registros por dia; limpar os dados do site apaga tudo
- O trabalho foi feito numa pasta local e entregue pelo conector do Drive, porque este Mac não tem a pasta sincronizada do Drive (I-18)
