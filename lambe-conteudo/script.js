/* Lambe · Gerador local de posts para LinkedIn e Instagram */
(function () {
  "use strict";

  const BASE_URL = "https://hb05869-gif.github.io/portfolio-sites/";
  const STORAGE_KEY = "lambe-rascunhos-v1";
  const MAX_RASCUNHOS = 20;

  const REDES = {
    linkedin: {
      nome: "LinkedIn",
      noTexto: "no LinkedIn",
      dobra: 210,
      max: 3000,
      rotuloBotao: "Copiar texto do LinkedIn"
    },
    instagram: {
      nome: "Instagram",
      noTexto: "no Instagram",
      dobra: 125,
      max: 2200,
      rotuloBotao: "Copiar legenda do Instagram"
    }
  };

  const TIPO_ROTULO = {
    ferramenta: "Ferramenta",
    jogo: "Mini game",
    site: "Site"
  };

  const PROJETOS = [
    {
      id: "gerador-orcamento-me-mei",
      nome: "Orçamento Pronto",
      tipo: "ferramenta",
      slug: "gerador-orcamento-me-mei/",
      resumo: "Orçamento e proposta para ME e MEI: itens, desconto, prazo e validade, prontos para imprimir em PDF ou copiar para o WhatsApp.",
      problema: "Quem presta serviço como ME ou MEI muitas vezes manda orçamento solto em mensagem ou monta tudo do zero no editor de texto.",
      destaque: "Gera a proposta pronta para imprimir em PDF e já monta o texto organizado para mandar no WhatsApp, salvando cópias no próprio aparelho.",
      stack: ["HTML", "CSS", "JavaScript"],
      tags: ["#DesenvolvimentoWeb", "#JavaScript", "#FrontEnd", "#MEI", "#PortfolioDev"]
    },
    {
      id: "precificacao-me-mei",
      nome: "Precificação",
      tipo: "ferramenta",
      slug: "precificacao-me-mei/",
      resumo: "Preço de venda para ME e MEI com taxa, comissão e frete, e o lucro que sobra em cada meio de pagamento.",
      problema: "Muita gente coloca margem em cima do custo e esquece taxa da maquininha, comissão de plataforma e frete — e só percebe no fechamento do mês.",
      destaque: "Mostra o preço sugerido e o quanto sobra de lucro em cada meio de pagamento, tudo calculado na hora no navegador.",
      stack: ["HTML", "CSS", "JavaScript"],
      tags: ["#DesenvolvimentoWeb", "#JavaScript", "#FrontEnd", "#MEI", "#PortfolioDev"]
    },
    {
      id: "controle-caixa-me-mei",
      nome: "Controle de Caixa",
      tipo: "ferramenta",
      slug: "controle-caixa-me-mei/",
      resumo: "Entradas, saídas, retirada do dono e sobra do mês para ME e MEI, salvos só neste aparelho.",
      problema: "Misturar o dinheiro do negócio com a retirada pessoal é uma das dores mais comuns de quem trabalha por conta própria.",
      destaque: "Separa entradas, saídas e retirada do dono na mesma tela e guarda os lançamentos localmente no navegador, sem cadastro.",
      stack: ["HTML", "CSS", "JavaScript"],
      tags: ["#DesenvolvimentoWeb", "#JavaScript", "#FrontEnd", "#MEI", "#PortfolioDev"]
    },
    {
      id: "pomodoro-foco",
      nome: "Pomo",
      tipo: "ferramenta",
      slug: "pomodoro-foco/",
      resumo: "Timer Pomodoro em português com ciclos de 25 minutos, pausas, lista de tarefas e histórico do dia.",
      problema: "Queria um timer de foco direto ao ponto, em português, sem precisar criar conta nem lidar com tela poluída.",
      destaque: "Combina contagem de ciclos, aviso sonoro em Web Audio, lista de tarefas e histórico do dia rodando 100% no navegador.",
      stack: ["HTML", "CSS", "JavaScript", "Web Audio"],
      tags: ["#DesenvolvimentoWeb", "#JavaScript", "#WebAudio", "#FrontEnd", "#PortfolioDev"]
    },
    {
      id: "calculadora-parcelamento",
      nome: "Quanto Sai",
      tipo: "ferramenta",
      slug: "calculadora-parcelamento/",
      resumo: "Calculadora de parcelamento com juros embutidos, tabela Price x SAC e gráfico de principal x juros.",
      problema: "Na hora de parcelar, o valor da parcela parece pequeno, mas nem sempre fica claro quanto está indo só de juros no total.",
      destaque: "Compara Price e SAC lado a lado e desenha em SVG a divisão entre valor principal e juros antes de decidir.",
      stack: ["HTML", "CSS", "JavaScript", "SVG"],
      tags: ["#DesenvolvimentoWeb", "#JavaScript", "#SVG", "#FrontEnd", "#PortfolioDev"]
    },
    {
      id: "qr-code-dinamico",
      nome: "Mudou",
      tipo: "ferramenta",
      slug: "qr-code-dinamico/",
      resumo: "Gerador de QR Code com download em PNG e modo dinâmico simulado no navegador.",
      problema: "Quem imprime um QR Code em cartão ou cardápio geralmente precisa gerar tudo de novo quando o link muda.",
      destaque: "Gera QR Code estático pronto para baixar em PNG e inclui uma simulação local de destino editável para demonstrar o fluxo.",
      stack: ["HTML", "CSS", "JavaScript", "Canvas", "qrcodejs"],
      tags: ["#DesenvolvimentoWeb", "#JavaScript", "#Canvas", "#FrontEnd", "#PortfolioDev"]
    },
    {
      id: "mini-game-torre-alta",
      nome: "Torre Alta",
      tipo: "jogo",
      slug: "mini-game-torre-alta/",
      resumo: "Mini game de empilhar andares pendurados num guindaste: solte na hora certa, o que sobra cai e a torre afina.",
      problema: "Queria praticar física simples, tempo de resposta e leitura visual em tela pequena sem depender de engine pesada.",
      destaque: "Feito em Canvas 2D e Web Audio, com bônus de alinhamento perfeito, janelas que acendem e recorde salvo no aparelho.",
      stack: ["HTML", "CSS", "JavaScript", "Canvas 2D", "Web Audio"],
      tags: ["#JavaScript", "#Canvas2D", "#GameDev", "#FrontEnd", "#PortfolioDev"]
    },
    {
      id: "mini-game-mira-defesa-da-cidade",
      nome: "Mira: Defesa da Cidade",
      tipo: "jogo",
      slug: "mini-game-mira-defesa-da-cidade/",
      resumo: "Mini game de tiro no navegador: mire e atire em drones que descem sobre a cidade, com combo de precisão, EMP e chefão a cada 5 ondas.",
      problema: "O desafio foi deixar a mira responsiva tanto no mouse quanto no toque, mantendo ritmo claro a cada onda.",
      destaque: "Tem combo de precisão, pulso EMP para limpar a tela, chefão a cada 5 ondas e som sintetizado em Web Audio.",
      stack: ["HTML", "CSS", "JavaScript", "Canvas 2D", "Web Audio"],
      tags: ["#JavaScript", "#Canvas2D", "#GameDev", "#FrontEnd", "#PortfolioDev"]
    },
    {
      id: "mini-game-corrida-neon",
      nome: "Corrida Futurista",
      tipo: "jogo",
      slug: "mini-game-corrida-neon/",
      resumo: "Corra em cinco faixas e desvie de tudo. Um portal troca o carro por barco e jato, e o mapa muda junto.",
      problema: "Queria levar um jogo de navegador além de uma pista fixa, mudando veículo, cenário e ritmo durante a mesma partida.",
      destaque: "Alterna entre cidade, baía e céu conforme você atravessa portais, com suporte a teclado, toque e modo treino.",
      stack: ["HTML", "CSS", "JavaScript", "Canvas 2D", "Web Audio"],
      tags: ["#JavaScript", "#Canvas2D", "#GameDev", "#FrontEnd", "#PortfolioDev"]
    },
    {
      id: "taproom-pedra-azul",
      nome: "Taproom Pedra Azul",
      tipo: "site",
      slug: "taproom-pedra-azul/",
      resumo: "Site fictício de cervejaria artesanal em Cuiabá, com cardápio filtrável e pedido de reserva copiado para o WhatsApp.",
      problema: "Queria montar uma página de casa local onde o visitante encontre as torneiras, horários e reserva sem ficar caçando informação.",
      destaque: "Traz cardápio com filtro por estilo e um pedido de reserva pronto para copiar (projeto fictício de portfólio).",
      stack: ["HTML", "CSS", "JavaScript"],
      tags: ["#DesenvolvimentoWeb", "#FrontEnd", "#WebDesign", "#HTML", "#PortfolioDev"]
    },
    {
      id: "foto-de-bolso",
      nome: "Foto de Bolso",
      tipo: "site",
      slug: "foto-de-bolso/",
      resumo: "Página fictícia de curso online de fotografia com celular, com quiz interativo e comparador antes/depois.",
      problema: "O objetivo foi estruturar uma página de curso com demonstração prática logo na navegação, sem depender de texto genérico.",
      destaque: "Inclui comparador interativo de antes e depois e quiz rápido de enquadramento (curso fictício de portfólio).",
      stack: ["HTML", "CSS", "JavaScript"],
      tags: ["#DesenvolvimentoWeb", "#FrontEnd", "#WebDesign", "#CSS", "#PortfolioDev"]
    }
  ];

  /* ---------- Estado ---------- */
  const estado = {
    filtro: "todos",
    projetoId: PROJETOS[0].id,
    rede: "linkedin",
    objetivo: "lancamento",
    tom: "direto",
    variacao: 0,
    detalhe: "",
    linkModo: { linkedin: "texto", instagram: "bio" },
    comStack: true,
    comHashtags: true,
    editado: { linkedin: false, instagram: false },
    textos: { linkedin: "", instagram: "" },
    expandido: { linkedin: false, instagram: false }
  };

  let ultimoExcluido = null;
  let timerAviso = null;

  /* ---------- Elementos ---------- */
  const el = {
    listaProjetos: document.getElementById("lista-projetos"),
    abas: Array.from(document.querySelectorAll(".aba")),
    painelRede: document.getElementById("painel-rede"),
    editorRede: document.getElementById("editor-rede"),
    previaRede: document.getElementById("previa-rede"),
    detalhe: document.getElementById("detalhe"),
    linkModo: document.getElementById("link-modo"),
    comStack: document.getElementById("com-stack"),
    comHashtags: document.getElementById("com-hashtags"),
    btnVersao: document.getElementById("btn-versao"),
    avisoEdicao: document.getElementById("aviso-edicao"),
    btnAplicar: document.getElementById("btn-aplicar"),
    texto: document.getElementById("texto"),
    regua: document.getElementById("regua"),
    reguaN: document.getElementById("regua-n"),
    reguaMax: document.getElementById("regua-max"),
    fillAntes: document.getElementById("fill-antes"),
    fillDepois: document.getElementById("fill-depois"),
    dobraRotulo: document.getElementById("dobra-rotulo"),
    reguaResumo: document.getElementById("regua-resumo"),
    mancheteTexto: document.getElementById("manchete-texto"),
    checagens: document.getElementById("checagens"),
    postLinkedin: document.getElementById("post-linkedin"),
    postInstagram: document.getElementById("post-instagram"),
    liTexto: document.getElementById("li-texto"),
    liMais: document.getElementById("li-mais"),
    igTexto: document.getElementById("ig-texto"),
    igMais: document.getElementById("ig-mais"),
    capa: document.getElementById("capa"),
    capaTipo: document.getElementById("capa-tipo"),
    capaNome: document.getElementById("capa-nome"),
    capaStack: document.getElementById("capa-stack"),
    btnCopiar: document.getElementById("btn-copiar"),
    btnCopiarRotulo: document.getElementById("btn-copiar-rotulo"),
    btnSalvar: document.getElementById("btn-salvar"),
    btnCapa: document.getElementById("btn-capa"),
    rascunhosPopover: document.getElementById("rascunhos"),
    rascunhosLista: document.getElementById("rascunhos-lista"),
    rascunhosVazio: document.getElementById("rascunhos-vazio"),
    rascunhosN: document.getElementById("rascunhos-n"),
    aviso: document.getElementById("aviso"),
    avisoTexto: document.getElementById("aviso-texto"),
    avisoDesfazer: document.getElementById("aviso-desfazer")
  };

  const fmtNum = new Intl.NumberFormat("pt-BR");
  const fmtData = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });

  function projetoAtual() {
    return PROJETOS.find((p) => p.id === estado.projetoId) || PROJETOS[0];
  }

  function urlProjeto(p) {
    return BASE_URL + p.slug;
  }

  /* ---------- Geração de texto (100% determinística, só fatos do projeto) ---------- */
  function montarPost(p, rede) {
    const url = urlProjeto(p);
    const linkModo = estado.linkModo[rede];
    const detalhe = estado.detalhe.trim();
    const stackTexto = p.stack.join(", ");
    const v = estado.variacao % 3;

    let abertura = "";
    if (estado.objetivo === "lancamento") {
      if (estado.tom === "direto") {
        const opcoes = [
          `Publiquei o ${p.nome} no meu portfólio.`,
          `Novo projeto no ar: ${p.nome}.`,
          `Coloquei no ar o ${p.nome}, rodando direto no navegador.`
        ];
        abertura = opcoes[v];
      } else if (estado.tom === "conversa") {
        const opcoes = [
          `Terminei o ${p.nome} e quis compartilhar aqui como ele ficou.`,
          `Mais um projeto saindo do forno: ${p.nome}.`,
          `Fechei mais uma entrega do portfólio: o ${p.nome}.`
        ];
        abertura = opcoes[v];
      } else {
        const opcoes = [
          `Construí o ${p.nome} com ${stackTexto}, sem backend.`,
          `${p.nome}: aplicação estática feita com ${stackTexto}.`,
          `Subi o ${p.nome} no portfólio, 100% client-side com ${stackTexto}.`
        ];
        abertura = opcoes[v];
      }
    } else if (estado.objetivo === "bastidores") {
      if (estado.tom === "direto") {
        const opcoes = [
          `Por trás do ${p.nome}: o problema que eu queria resolver.`,
          `O que guiou a construção do ${p.nome}.`,
          `Bastidores do ${p.nome}, um dos projetos do meu portfólio.`
        ];
        abertura = opcoes[v];
      } else if (estado.tom === "conversa") {
        const opcoes = [
          `Quando comecei o ${p.nome}, a ideia era resolver uma coisa bem específica.`,
          `Quis mostrar um pouco do raciocínio por trás do ${p.nome}.`,
          `Antes de abrir o editor pro ${p.nome}, parti de um incômodo real.`
        ];
        abertura = opcoes[v];
      } else {
        const opcoes = [
          `Decisões de implementação no ${p.nome} (${stackTexto}).`,
          `Como estruturei o ${p.nome} para rodar sem servidor.`,
          `Notas técnicas sobre a construção do ${p.nome}.`
        ];
        abertura = opcoes[v];
      }
    } else {
      // vaga
      if (estado.tom === "direto") {
        const opcoes = [
          `Estou buscando oportunidade como desenvolvedor júnior e trouxe um projeto prático: ${p.nome}.`,
          `Pra quem recruta dev júnior: este é o ${p.nome}, um dos 11 projetos do meu portfólio.`,
          `Mostrando código na prática: ${p.nome}, feito do layout à publicação.`
        ];
        abertura = opcoes[v];
      } else if (estado.tom === "conversa") {
        const opcoes = [
          `Tenho montado projetos reais no portfólio enquanto busco minha vaga como dev júnior. Um deles é o ${p.nome}.`,
          `A melhor forma que encontrei de mostrar meu trabalho pra times de tecnologia foi publicar projetos completos, como o ${p.nome}.`,
          `Busco espaço como desenvolvedor júnior (remoto ou em Cuiabá-MT) e quero mostrar o ${p.nome}.`
        ];
        abertura = opcoes[v];
      } else {
        const opcoes = [
          `Portfólio técnico para vaga de dev júnior: ${p.nome}, implementado com ${stackTexto}.`,
          `Projeto publicado para avaliação técnica: ${p.nome} (${stackTexto}).`,
          `Um recorte do meu portfólio como desenvolvedor júnior: ${p.nome}.`
        ];
        abertura = opcoes[v];
      }
    }

    const blocos = [abertura];

    if (rede === "linkedin") {
      if (estado.objetivo === "bastidores") {
        blocos.push(p.problema);
        blocos.push(p.destaque);
      } else {
        blocos.push(`${p.resumo}\n\n${p.destaque}`);
      }

      if (detalhe) {
        blocos.push(detalhe);
      }

      if (estado.comStack) {
        blocos.push(`Feito com: ${stackTexto}.`);
      }

      if (estado.objetivo === "vaga") {
        blocos.push("Sou estudante de Ciência da Computação em Cuiabá-MT e busco vaga como desenvolvedor júnior (remoto ou presencial). Se quiser testar ou trocar uma ideia, estou por aqui.");
      }

      if (linkModo === "texto") {
        blocos.push(`Testa direto no navegador:\n${url}`);
      } else if (linkModo === "bio") {
        blocos.push("O link do portfólio está no meu perfil.");
      }

      if (estado.comHashtags) {
        blocos.push(p.tags.slice(0, 4).join(" "));
      }
    } else {
      // instagram — mais enxuto, ritmo de legenda
      blocos.push(p.resumo);
      if (detalhe) {
        blocos.push(detalhe);
      } else if (estado.objetivo === "bastidores") {
        blocos.push(p.problema);
      } else {
        blocos.push(p.destaque);
      }

      if (estado.comStack) {
        blocos.push(`Stack: ${stackTexto}.`);
      }

      if (estado.objetivo === "vaga") {
        blocos.push("Buscando oportunidade como dev júnior (remoto ou Cuiabá-MT).");
      }

      if (linkModo === "bio") {
        blocos.push("Link do portfólio na bio pra testar no celular ou no computador.");
      } else if (linkModo === "texto") {
        blocos.push(`Portfólio: ${url}`);
      }

      if (estado.comHashtags) {
        blocos.push(p.tags.join(" "));
      }
    }

    return blocos.join("\n\n");
  }

  /* ---------- Renderização dos projetos ---------- */
  function renderizarContagensFiltro() {
    const mapa = {
      todos: PROJETOS.length,
      ferramenta: PROJETOS.filter((p) => p.tipo === "ferramenta").length,
      jogo: PROJETOS.filter((p) => p.tipo === "jogo").length,
      site: PROJETOS.filter((p) => p.tipo === "site").length
    };
    document.querySelectorAll(".chip__n").forEach((span) => {
      span.textContent = fmtNum.format(mapa[span.dataset.n] || 0);
    });
  }

  function renderizarProjetos() {
    const visiveis = estado.filtro === "todos"
      ? PROJETOS
      : PROJETOS.filter((p) => p.tipo === estado.filtro);

    el.listaProjetos.textContent = "";
    const frag = document.createDocumentFragment();

    visiveis.forEach((p) => {
      const label = document.createElement("label");
      label.className = "proj";

      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "projeto";
      radio.value = p.id;
      radio.checked = p.id === estado.projetoId;
      radio.addEventListener("change", () => selecionarProjeto(p.id));

      const linha = document.createElement("span");
      linha.className = "proj__linha";

      const nome = document.createElement("span");
      nome.className = "proj__nome";
      nome.textContent = p.nome;

      const tipo = document.createElement("span");
      tipo.className = "proj__tipo";
      tipo.textContent = TIPO_ROTULO[p.tipo];

      linha.append(nome, tipo);

      const desc = document.createElement("span");
      desc.className = "proj__desc";
      desc.textContent = p.resumo;

      label.append(radio, linha, desc);
      frag.appendChild(label);
    });

    el.listaProjetos.appendChild(frag);
  }

  /* ---------- Atualização de texto, régua e prévia ---------- */
  function regenerarSeNaoEditado(rede) {
    if (!estado.editado[rede]) {
      estado.textos[rede] = montarPost(projetoAtual(), rede);
    }
  }

  function atualizarTudo() {
    const rede = estado.rede;
    const cfg = REDES[rede];
    const p = projetoAtual();

    el.editorRede.textContent = cfg.nome;
    el.previaRede.textContent = cfg.noTexto;
    el.btnCopiarRotulo.textContent = cfg.rotuloBotao;
    el.painelRede.setAttribute("aria-labelledby", `aba-${rede}`);
    el.linkModo.value = estado.linkModo[rede];

    el.abas.forEach((aba) => {
      const ativa = aba.dataset.rede === rede;
      aba.setAttribute("aria-selected", String(ativa));
      aba.tabIndex = ativa ? 0 : -1;
    });

    el.postLinkedin.hidden = rede !== "linkedin";
    el.postInstagram.hidden = rede !== "instagram";
    el.btnCapa.hidden = rede !== "instagram";

    el.avisoEdicao.hidden = !estado.editado[rede];

    if (el.texto.value !== estado.textos[rede]) {
      el.texto.value = estado.textos[rede];
    }

    // Capa do Instagram
    el.capaTipo.textContent = TIPO_ROTULO[p.tipo];
    el.capaNome.textContent = p.nome;
    el.capaStack.textContent = p.stack.join(" · ");
    el.capa.setAttribute("aria-label", `Capa tipográfica do projeto ${p.nome}, ${TIPO_ROTULO[p.tipo]}, feito com ${p.stack.join(", ")}`);

    atualizarReguaEPrevia();
    atualizarURL();
  }

  function contarHashtags(txt) {
    const m = txt.match(/#[\p{L}\p{N}_]+/gu);
    return m ? m.length : 0;
  }

  function atualizarReguaEPrevia() {
    const rede = estado.rede;
    const cfg = REDES[rede];
    const texto = estado.textos[rede];
    const len = texto.length;
    const estouro = len > cfg.max;

    el.reguaN.textContent = fmtNum.format(len);
    el.reguaMax.textContent = fmtNum.format(cfg.max);
    el.dobraRotulo.textContent = `ver mais · ${fmtNum.format(cfg.dobra)}`;
    el.regua.classList.toggle("regua--estouro", estouro);

    const pctAntes = Math.min(100, (len / cfg.dobra) * 100);
    const pctDepois = len <= cfg.dobra
      ? 0
      : Math.min(100, ((len - cfg.dobra) / (cfg.max - cfg.dobra)) * 100);

    el.fillAntes.style.width = `${pctAntes.toFixed(1)}%`;
    el.fillDepois.style.width = `${pctDepois.toFixed(1)}%`;

    el.reguaResumo.textContent = estouro
      ? `${fmtNum.format(len)} de ${fmtNum.format(cfg.max)} caracteres no ${cfg.nome}. Passou ${fmtNum.format(len - cfg.max)} do limite.`
      : `${fmtNum.format(len)} de ${fmtNum.format(cfg.max)} caracteres no ${cfg.nome}. Corte do ver mais em ${fmtNum.format(cfg.dobra)}.`;

    // Manchete antes do corte
    const primeiraParte = texto.slice(0, cfg.dobra).trim();
    el.mancheteTexto.textContent = len === 0
      ? "Escreva ou refaça o texto para ver o que aparece antes do corte."
      : (len > cfg.dobra ? `${primeiraParte}…` : primeiraParte);

    // Checagens rápidas
    const itens = [];
    if (len === 0) {
      itens.push({ tipo: "erro", texto: "Texto vazio" });
    } else if (estouro) {
      itens.push({ tipo: "erro", texto: `Passou ${fmtNum.format(len - cfg.max)} caracteres do limite` });
    } else {
      itens.push({ tipo: "ok", texto: "Dentro do limite da rede" });
    }

    const hashtags = contarHashtags(texto);
    if (rede === "instagram" && hashtags > 30) {
      itens.push({ tipo: "erro", texto: `${hashtags} hashtags (máx. 30)` });
    } else if (hashtags > 0) {
      itens.push({ tipo: "ok", texto: `${hashtags} ${hashtags === 1 ? "hashtag" : "hashtags"}` });
    }

    if (rede === "instagram" && /https?:\/\//i.test(texto)) {
      itens.push({ tipo: "aviso", texto: "Link na legenda do Instagram não é clicável" });
    }

    el.checagens.textContent = "";
    itens.forEach((it) => {
      const li = document.createElement("li");
      li.className = `checagem checagem--${it.tipo}`;
      li.textContent = it.texto;
      el.checagens.appendChild(li);
    });

    // Prévia da rede ativa
    renderizarTextoPrevia(
      rede === "linkedin" ? el.liTexto : el.igTexto,
      rede === "linkedin" ? el.liMais : el.igMais,
      texto,
      cfg.dobra,
      estado.expandido[rede],
      rede === "linkedin" ? "…ver mais" : "mais"
    );
  }

  function renderizarTextoPrevia(alvo, botao, texto, dobra, expandido, rotuloAbrir) {
    alvo.textContent = "";
    if (!texto) {
      alvo.textContent = "Sem texto ainda.";
      botao.hidden = true;
      return;
    }

    const passaDobra = texto.length > dobra;
    if (!passaDobra) {
      alvo.textContent = texto;
      botao.hidden = true;
      return;
    }

    botao.hidden = false;
    botao.setAttribute("aria-expanded", String(expandido));
    botao.textContent = expandido ? "mostrar menos" : rotuloAbrir;

    const antes = texto.slice(0, dobra);
    const depois = texto.slice(dobra);

    if (!expandido) {
      alvo.textContent = `${antes}…`;
    } else {
      alvo.append(document.createTextNode(antes));
      const marca = document.createElement("span");
      marca.className = "corte-marca";
      marca.textContent = " ↓ depois do ver mais ";
      const resto = document.createElement("span");
      resto.className = "corte-escondido";
      resto.textContent = depois;
      alvo.append(document.createTextNode(" "), marca, document.createTextNode("\n"), resto);
    }
  }

  /* ---------- Ações ---------- */
  function selecionarProjeto(id) {
    estado.projetoId = id;
    estado.variacao = 0;
    estado.expandido.linkedin = false;
    estado.expandido.instagram = false;
    regenerarSeNaoEditado("linkedin");
    regenerarSeNaoEditado("instagram");
    atualizarTudo();
  }

  function trocarRede(rede) {
    if (estado.rede === rede) return;
    estado.rede = rede;
    atualizarTudo();
  }

  function aplicarOpcoes() {
    regenerarSeNaoEditado("linkedin");
    regenerarSeNaoEditado("instagram");
    atualizarTudo();
  }

  async function copiarTexto() {
    const rede = estado.rede;
    const texto = estado.textos[rede];
    if (!texto.trim()) {
      mostrarAviso("Não há texto para copiar. Escreva algo ou clique em Refazer.");
      return;
    }

    let ok = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(texto);
        ok = true;
      } catch (_) {
        ok = false;
      }
    }

    if (!ok) {
      el.texto.focus();
      el.texto.select();
      try {
        ok = document.execCommand("copy");
      } catch (_) {
        ok = false;
      }
    }

    if (ok) {
      mostrarAviso(`Texto do ${REDES[rede].nome} copiado.`);
    } else {
      mostrarAviso("Não consegui copiar automático. Selecione o texto e use Ctrl+C ou Cmd+C.");
    }
  }

  /* ---------- Baixar capa PNG (1080x1080 no navegador) ---------- */
  function quebrarLinhas(ctx, texto, maxLargura) {
    const palavras = texto.split(" ");
    const linhas = [];
    let atual = "";
    for (const palavra of palavras) {
      const teste = atual ? `${atual} ${palavra}` : palavra;
      if (ctx.measureText(teste).width > maxLargura && atual) {
        linhas.push(atual);
        atual = palavra;
      } else {
        atual = teste;
      }
    }
    if (atual) linhas.push(atual);
    return linhas;
  }

  function baixarCapaPNG() {
    const p = projetoAtual();
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");

    // Fundo tinta + moldura amarela
    ctx.fillStyle = "#141210";
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.strokeStyle = "#F2C12E";
    ctx.lineWidth = 20;
    ctx.strokeRect(36, 36, 1008, 1008);

    // Etiqueta do tipo
    const tipoTxt = TIPO_ROTULO[p.tipo].toUpperCase();
    ctx.font = '700 34px "Atkinson Hyperlegible Next", sans-serif';
    const tw = ctx.measureText(tipoTxt).width;
    ctx.fillStyle = "#F2C12E";
    ctx.fillRect(96, 108, tw + 48, 62);
    ctx.fillStyle = "#141210";
    ctx.textBaseline = "middle";
    ctx.fillText(tipoTxt, 120, 140);

    // Nome do projeto em display condensado
    ctx.fillStyle = "#FFFFFF";
    ctx.font = '900 132px "Big Shoulders Display", "Arial Narrow", sans-serif';
    ctx.textBaseline = "top";
    const linhas = quebrarLinhas(ctx, p.nome.toUpperCase(), 880);
    let y = 260;
    linhas.forEach((linha) => {
      ctx.fillText(linha, 96, y);
      y += 132;
    });

    // Resumo curto
    ctx.fillStyle = "#E2DDD0";
    ctx.font = '400 36px "Atkinson Hyperlegible Next", sans-serif';
    const linhasResumo = quebrarLinhas(ctx, p.resumo, 880).slice(0, 3);
    let yr = Math.max(y + 44, 560);
    linhasResumo.forEach((l) => {
      ctx.fillText(l, 96, yr);
      yr += 52;
    });

    // Stack
    ctx.fillStyle = "#F2C12E";
    ctx.font = '700 34px "Atkinson Hyperlegible Next", sans-serif';
    ctx.fillText(p.stack.join(" · "), 96, 860);

    // Filete + rodapé
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(96, 924, 888, 3);
    ctx.fillStyle = "#E2DDD0";
    ctx.font = '500 30px "Atkinson Hyperlegible Next", sans-serif';
    ctx.fillText("Henrique Magalhães · portfólio", 96, 954);

    const a = document.createElement("a");
    a.download = `capa-${p.id}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
    mostrarAviso(`Capa de ${p.nome} baixada em PNG (1080×1080).`);
  }

  /* ---------- Rascunhos locais (localStorage) ---------- */
  function lerRascunhos() {
    try {
      const bruto = localStorage.getItem(STORAGE_KEY);
      const arr = bruto ? JSON.parse(bruto) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function gravarRascunhos(lista) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lista.slice(0, MAX_RASCUNHOS)));
    } catch (_) {
      mostrarAviso("Não foi possível salvar no navegador (armazenamento cheio ou bloqueado).");
    }
    renderizarRascunhos();
  }

  function salvarRascunho() {
    const p = projetoAtual();
    const rede = estado.rede;
    const texto = estado.textos[rede].trim();
    if (!texto) {
      mostrarAviso("Escreva algum texto antes de salvar o rascunho.");
      return;
    }
    const lista = lerRascunhos();
    lista.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      projetoId: p.id,
      projetoNome: p.nome,
      rede,
      texto: estado.textos[rede],
      criadoEm: Date.now()
    });
    gravarRascunhos(lista);
    mostrarAviso(`Rascunho salvo (${p.nome} · ${REDES[rede].nome}).`);
  }

  function abrirRascunho(item) {
    estado.projetoId = PROJETOS.some((p) => p.id === item.projetoId) ? item.projetoId : PROJETOS[0].id;
    estado.rede = item.rede === "instagram" ? "instagram" : "linkedin";
    estado.textos[estado.rede] = item.texto;
    estado.editado[estado.rede] = true;
    estado.filtro = "todos";
    const radioTodos = document.querySelector('input[name="filtro"][value="todos"]');
    if (radioTodos) radioTodos.checked = true;
    renderizarProjetos();
    atualizarTudo();
    if (el.rascunhosPopover.matches(":popover-open")) {
      el.rascunhosPopover.hidePopover();
    }
    mostrarAviso(`Rascunho carregado: ${item.projetoNome}.`);
  }

  function excluirRascunho(id) {
    const lista = lerRascunhos();
    const idx = lista.findIndex((r) => r.id === id);
    if (idx === -1) return;
    ultimoExcluido = { item: lista[idx], idx };
    lista.splice(idx, 1);
    gravarRascunhos(lista);
    mostrarAviso("Rascunho excluído.", true);
  }

  function desfazerExclusao() {
    if (!ultimoExcluido) return;
    const lista = lerRascunhos();
    lista.splice(Math.min(ultimoExcluido.idx, lista.length), 0, ultimoExcluido.item);
    ultimoExcluido = null;
    gravarRascunhos(lista);
    mostrarAviso("Rascunho restaurado.");
  }

  function renderizarRascunhos() {
    const lista = lerRascunhos();
    el.rascunhosN.textContent = fmtNum.format(lista.length);
    el.rascunhosLista.textContent = "";
    el.rascunhosVazio.hidden = lista.length > 0;

    lista.forEach((item) => {
      const li = document.createElement("li");
      li.className = "rascunho";

      const meta = document.createElement("div");
      meta.className = "rascunho__meta";

      const titulo = document.createElement("p");
      titulo.className = "rascunho__titulo";
      titulo.textContent = `${item.projetoNome} · ${REDES[item.rede]?.nome || item.rede}`;

      const data = document.createElement("span");
      data.className = "rascunho__data";
      data.textContent = fmtData.format(new Date(item.criadoEm));

      meta.append(titulo, data);

      const trecho = document.createElement("p");
      trecho.className = "rascunho__trecho";
      trecho.textContent = item.texto;

      const acoes = document.createElement("div");
      acoes.className = "rascunho__acoes";

      const btnAbrir = document.createElement("button");
      btnAbrir.type = "button";
      btnAbrir.className = "btn btn--linha btn--p";
      btnAbrir.textContent = "Abrir";
      btnAbrir.addEventListener("click", () => abrirRascunho(item));

      const btnExcluir = document.createElement("button");
      btnExcluir.type = "button";
      btnExcluir.className = "btn btn--linha btn--p";
      btnExcluir.textContent = "Excluir";
      btnExcluir.addEventListener("click", () => excluirRascunho(item.id));

      acoes.append(btnAbrir, btnExcluir);
      li.append(meta, trecho, acoes);
      el.rascunhosLista.appendChild(li);
    });
  }

  /* ---------- Toast ---------- */
  function mostrarAviso(mensagem, comDesfazer = false) {
    clearTimeout(timerAviso);
    el.avisoTexto.textContent = mensagem;
    el.avisoDesfazer.hidden = !comDesfazer;
    el.aviso.hidden = false;
    timerAviso = setTimeout(() => {
      el.aviso.hidden = true;
      el.avisoDesfazer.hidden = true;
      ultimoExcluido = null;
    }, comDesfazer ? 7000 : 4500);
  }

  /* ---------- Sincronia com URL ---------- */
  function lerURL() {
    const params = new URLSearchParams(window.location.search);
    const proj = params.get("projeto");
    const rede = params.get("rede");
    if (proj && PROJETOS.some((p) => p.id === proj)) {
      estado.projetoId = proj;
    }
    if (rede === "linkedin" || rede === "instagram") {
      estado.rede = rede;
    }
  }

  function atualizarURL() {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("projeto", estado.projetoId);
      url.searchParams.set("rede", estado.rede);
      window.history.replaceState(null, "", url.toString());
    } catch (_) {
      // file:// pode bloquear replaceState em alguns navegadores
    }
  }

  /* ---------- Eventos ---------- */
  document.querySelectorAll('input[name="filtro"]').forEach((r) => {
    r.addEventListener("change", () => {
      estado.filtro = r.value;
      const visiveis = estado.filtro === "todos"
        ? PROJETOS
        : PROJETOS.filter((p) => p.tipo === estado.filtro);
      if (visiveis.length && !visiveis.some((p) => p.id === estado.projetoId)) {
        selecionarProjeto(visiveis[0].id);
      }
      renderizarProjetos();
    });
  });

  el.abas.forEach((aba, idx) => {
    aba.addEventListener("click", () => trocarRede(aba.dataset.rede));
    aba.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowRight" || ev.key === "ArrowLeft" || ev.key === "Home" || ev.key === "End") {
        ev.preventDefault();
        const prox = ev.key === "Home"
          ? 0
          : ev.key === "End"
            ? el.abas.length - 1
            : (idx + (ev.key === "ArrowRight" ? 1 : -1) + el.abas.length) % el.abas.length;
        el.abas[prox].focus();
        trocarRede(el.abas[prox].dataset.rede);
      }
    });
  });

  document.querySelectorAll('input[name="objetivo"]').forEach((r) => {
    r.addEventListener("change", () => {
      estado.objetivo = r.value;
      aplicarOpcoes();
    });
  });

  document.querySelectorAll('input[name="tom"]').forEach((r) => {
    r.addEventListener("change", () => {
      estado.tom = r.value;
      aplicarOpcoes();
    });
  });

  el.detalhe.addEventListener("input", () => {
    estado.detalhe = el.detalhe.value;
    aplicarOpcoes();
  });

  el.linkModo.addEventListener("change", () => {
    estado.linkModo[estado.rede] = el.linkModo.value;
    regenerarSeNaoEditado(estado.rede);
    atualizarTudo();
  });

  el.comStack.addEventListener("change", () => {
    estado.comStack = el.comStack.checked;
    aplicarOpcoes();
  });

  el.comHashtags.addEventListener("change", () => {
    estado.comHashtags = el.comHashtags.checked;
    aplicarOpcoes();
  });

  el.btnVersao.addEventListener("click", () => {
    estado.variacao = (estado.variacao + 1) % 3;
    estado.editado[estado.rede] = false;
    estado.textos[estado.rede] = montarPost(projetoAtual(), estado.rede);
    atualizarTudo();
  });

  el.btnAplicar.addEventListener("click", () => {
    estado.editado[estado.rede] = false;
    estado.textos[estado.rede] = montarPost(projetoAtual(), estado.rede);
    atualizarTudo();
    mostrarAviso("Texto refeito com as opções atuais.");
  });

  el.texto.addEventListener("input", () => {
    estado.textos[estado.rede] = el.texto.value;
    estado.editado[estado.rede] = true;
    el.avisoEdicao.hidden = false;
    atualizarReguaEPrevia();
  });

  el.liMais.addEventListener("click", () => {
    estado.expandido.linkedin = !estado.expandido.linkedin;
    atualizarReguaEPrevia();
  });

  el.igMais.addEventListener("click", () => {
    estado.expandido.instagram = !estado.expandido.instagram;
    atualizarReguaEPrevia();
  });

  el.btnCopiar.addEventListener("click", copiarTexto);
  el.btnSalvar.addEventListener("click", salvarRascunho);
  el.btnCapa.addEventListener("click", baixarCapaPNG);
  el.avisoDesfazer.addEventListener("click", desfazerExclusao);

  /* ---------- Inicialização ---------- */
  lerURL();
  renderizarContagensFiltro();
  renderizarProjetos();
  estado.textos.linkedin = montarPost(projetoAtual(), "linkedin");
  estado.textos.instagram = montarPost(projetoAtual(), "instagram");
  renderizarRascunhos();
  atualizarTudo();
})();
