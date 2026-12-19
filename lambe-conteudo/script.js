/* Lambe · Sistema completo de conteúdo no navegador para captação de clientes */
(function () {
  "use strict";

  const BASE_URL = "https://hb05869-gif.github.io/portfolio-sites/";
  const STORAGE_RASCUNHOS = "lambe-v2-rascunhos";
  const STORAGE_CHECKS = "lambe-v2-checks";
  const MAX_RASCUNHOS = 25;

  const REDES = {
    linkedin: { nome: "LinkedIn", sub: "no LinkedIn", dobra: 210, max: 3000, ctaBtn: "Copiar texto do LinkedIn" },
    instagram: { nome: "Instagram", sub: "no Instagram", dobra: 125, max: 2200, ctaBtn: "Copiar legenda do Instagram" }
  };

  const TIPO_ROTULO = { ferramenta: "Ferramenta", jogo: "Mini game", site: "Site" };

  const FORMULAS = {
    pas: {
      nome: "PAS · Dor → Consequência → Solução",
      quando: "Melhor para atrair ME, MEI e pequenos negócios que sofrem com um problema todo dia.",
      passos: ["1. Gancho na dor", "2. Consequência prática", "3. Solução no projeto", "4. Oferta", "5. Chamada"]
    },
    "antes-depois": {
      nome: "Antes / Depois / Ponte",
      quando: "Mostra o contraste entre improvisar na mão e usar uma ferramenta ou site bem estruturado.",
      passos: ["1. Como é antes", "2. Como fica depois", "3. A ponte (projeto)", "4. Oferta", "5. Chamada"]
    },
    caso: {
      nome: "Estudo de caso enxuto",
      quando: "Passa autoridade técnica para quem quer contratar desenvolvimento sob medida ou avaliar portfólio.",
      passos: ["1. Contexto", "2. Problema resolvido", "3. O que foi construído", "4. Stack", "5. Chamada"]
    },
    erros: {
      nome: "3 erros comuns + demonstração",
      quando: "Ótimo para carrossel e vídeo curto: prende quem se identifica com pelo menos um erro.",
      passos: ["1. Abertura direta", "2. 3 erros frequentes", "3. Como o projeto evita", "4. Oferta", "5. Chamada"]
    },
    aida: {
      nome: "AIDA · Atenção → Interesse → Desejo → Ação",
      quando: "Estrutura clássica para apresentar um projeto novo e levar direto para conversa no direct.",
      passos: ["1. Atenção", "2. Interesse", "3. Benefício real", "4. Ação única"]
    }
  };

  const CHECKLIST_ITENS = [
    "O gancho principal cabe antes do “ver mais” (sem cortar no meio da ideia).",
    "A capa ou o primeiro slide está legível no celular sem precisar dar zoom.",
    "Existe apenas 1 chamada para ação clara (DM, comentário ou link).",
    "O link do portfólio foi aberto e conferido no celular.",
    "Reservei 15 minutos após publicar para responder comentários e DMs."
  ];

  const PROJETOS = [
    {
      id: "gerador-orcamento-me-mei",
      nome: "Orçamento Pronto",
      tipo: "ferramenta",
      slug: "gerador-orcamento-me-mei/",
      publico: "ME, MEI e prestadores de serviço (design, manutenção, reformas, freelancers)",
      palavraChave: "ORÇAMENTO",
      resumo: "Orçamento e proposta para ME e MEI: itens, desconto, prazo e validade, prontos para imprimir em PDF ou copiar para o WhatsApp.",
      dor: "Mandar orçamento solto em mensagem de texto ou perder tempo refazendo documento do zero toda vez que um cliente pede preço.",
      consequencia: "O cliente demora para entender o que está incluso, compara só pelo valor final e o fechamento esfria.",
      erroComum: "Enviar preço sem validade, sem prazo de entrega e sem discriminar cada item.",
      errosLista: [
        "Mandar só o valor solto no WhatsApp sem explicar o que está incluso.",
        "Esquecer prazo de entrega e validade da proposta.",
        "Refazer documento do zero a cada pedido e demorar para responder."
      ],
      antes: "Copiar mensagem antiga, trocar números na pressa e torcer para não errar a soma.",
      depois: "Preencher itens, desconto e validade em uma tela e sair com PDF limpo e texto pronto pro WhatsApp.",
      destaque: "Roda direto no navegador, salva cópias no aparelho e gera PDF + mensagem estruturada em segundos.",
      oferta: "Desenvolvo ferramentas web sob medida e sites completos para pequenos negócios organizarem atendimento e vendas.",
      stack: ["HTML", "CSS", "JavaScript"],
      tags: ["#MEI", "#PequenosNegocios", "#DesenvolvimentoWeb", "#FrontEnd", "#Orcamento"]
    },
    {
      id: "precificacao-me-mei",
      nome: "Precificação",
      tipo: "ferramenta",
      slug: "precificacao-me-mei/",
      publico: "Lojistas, MEIs e quem vende no Pix, cartão ou marketplace",
      palavraChave: "PREÇO",
      resumo: "Calculadora de preço de venda para ME e MEI com taxa, comissão e frete, e o lucro que sobra em cada meio de pagamento.",
      dor: "Colocar margem em cima do custo e descobrir no fim do mês que a taxa da maquininha, a comissão e o frete comeram o lucro.",
      consequencia: "Você vende bastante, trabalha dobrado e continua sem ver dinheiro sobrar no caixa.",
      erroComum: "Somar porcentagem de taxa direto no custo em vez de calcular sobre o preço final de venda.",
      errosLista: [
        "Cobrar o mesmo preço no Pix e no cartão parcelado sem contar a taxa.",
        "Ignorar comissão de marketplace e embalagem na conta.",
        "Chutar preço olhando só o concorrente sem saber o próprio custo."
      ],
      antes: "Fazer conta de cabeça na hora da venda e descobrir o prejuízo só quando a fatura chega.",
      depois: "Ver na hora o preço sugerido e quanto realmente sobra em cada forma de pagamento.",
      destaque: "Compara Pix, débito, crédito e marketplace lado a lado, tudo calculado localmente sem cadastro.",
      oferta: "Crio calculadoras web, páginas de venda e sistemas leves sob medida para negócios locais e MEIs.",
      stack: ["HTML", "CSS", "JavaScript"],
      tags: ["#Precificacao", "#MEI", "#Empreendedorismo", "#DesenvolvimentoWeb", "#FrontEnd"]
    },
    {
      id: "controle-caixa-me-mei",
      nome: "Controle de Caixa",
      tipo: "ferramenta",
      slug: "controle-caixa-me-mei/",
      publico: "Autônomos, MEIs e donos de pequenos negócios",
      palavraChave: "CAIXA",
      resumo: "Entradas, saídas, retirada do dono e sobra do mês para ME e MEI, salvos só neste aparelho.",
      dor: "Misturar o dinheiro da empresa com as contas pessoais e nunca saber quanto realmente sobrou no mês.",
      consequencia: "Falta clareza para investir, pagar fornecedor em dia ou definir a própria retirada com segurança.",
      erroComum: "Anotar vendas num caderno e despesas em outro lugar, sem separar retirada do dono.",
      errosLista: [
        "Olhar o saldo da conta bancária achando que tudo aquilo é lucro.",
        "Não registrar pequenas saídas do dia a dia.",
        "Deixar de separar a retirada pessoal do caixa da empresa."
      ],
      antes: "Planilha abandonada na segunda semana ou anotações soltas que nunca batem.",
      depois: "Entradas, saídas, retirada do dono e sobra do mês numa tela simples que abre em qualquer celular.",
      destaque: "Funciona offline depois de aberto e mantém os lançamentos salvos apenas no navegador do dono.",
      oferta: "Construo ferramentas práticas e sites rápidos para quem precisa resolver operação real sem sistema pesado.",
      stack: ["HTML", "CSS", "JavaScript"],
      tags: ["#ControleDeCaixa", "#MEI", "#GestaoSimples", "#DesenvolvimentoWeb", "#FrontEnd"]
    },
    {
      id: "pomodoro-foco",
      nome: "Pomo",
      tipo: "ferramenta",
      slug: "pomodoro-foco/",
      publico: "Profissionais remotos, estudantes e times que trabalham por blocos",
      palavraChave: "FOCO",
      resumo: "Timer Pomodoro em português com ciclos de 25 minutos, pausas, lista de tarefas e histórico do dia.",
      dor: "Abrir o navegador para trabalhar e se perder em abas, notificações e tarefas sem fim.",
      consequencia: "O dia termina cansativo com a sensação de que as entregas principais ficaram pela metade.",
      erroComum: "Tentar usar aplicativos cheios de login e configurações só para cronometrar um bloco de foco.",
      errosLista: [
        "Trabalhar horas seguidas sem pausa programada.",
        "Começar o bloco sem escolher qual tarefa precisa sair pronta.",
        "Depender de ferramenta pesada cheia de distrações."
      ],
      antes: "Alternar entre várias tarefas ao mesmo tempo e perder o ritmo do dia.",
      depois: "Um ciclo claro de 25 minutos, aviso sonoro leve em Web Audio e histórico do que foi concluído.",
      destaque: "Sem cadastro, em português, com lista de tarefas e som gerado direto no navegador.",
      oferta: "Desenvolvo interfaces limpas e aplicações web leves focadas em uso real no dia a dia.",
      stack: ["HTML", "CSS", "JavaScript", "Web Audio"],
      tags: ["#Produtividade", "#FrontEnd", "#JavaScript", "#WebAudio", "#DesenvolvimentoWeb"]
    },
    {
      id: "calculadora-parcelamento",
      nome: "Quanto Sai",
      tipo: "ferramenta",
      slug: "calculadora-parcelamento/",
      publico: "Consumidores, vendedores e negócios que oferecem parcelamento",
      palavraChave: "PARCELA",
      resumo: "Calculadora de parcelamento com juros embutidos, tabela Price x SAC e gráfico de principal x juros.",
      dor: "Olhar apenas o valor da parcela mensal e não enxergar quanto vai embora só em juros no total.",
      consequencia: "Decisões de compra ou venda parcelada feitas no escuro, sem comparar as condições reais.",
      erroComum: "Comparar ofertas olhando só a parcela menor sem somar o custo total do prazo.",
      errosLista: [
        "Acreditar que parcela baixa sempre significa negócio melhor.",
        "Não comparar tabela Price e SAC antes de fechar.",
        "Ignorar os juros embutidos quando existe desconto à vista."
      ],
      antes: "Fazer conta solta na calculadora comum sem enxergar o peso real dos juros.",
      depois: "Comparar Price x SAC na hora e ver no gráfico SVG quanto é produto e quanto é juro.",
      destaque: "Mostra parcela, total pago, juros embutidos e gráfico instantâneo sem precisar de cadastro.",
      oferta: "Crio simuladores e calculadoras interativas que ajudam negócios a explicar preço e fechar mais vendas.",
      stack: ["HTML", "CSS", "JavaScript", "SVG"],
      tags: ["#EducacaoFinanceira", "#JavaScript", "#SVG", "#DesenvolvimentoWeb", "#FrontEnd"]
    },
    {
      id: "qr-code-dinamico",
      nome: "Mudou",
      tipo: "ferramenta",
      slug: "qr-code-dinamico/",
      publico: "Restaurantes, eventos, lojas físicas e quem imprime material gráfico",
      palavraChave: "QRCODE",
      resumo: "Gerador de QR Code com download em PNG e modo dinâmico simulado no navegador.",
      dor: "Imprimir cardápio, placa ou cartão com QR Code e precisar jogar tudo fora quando o link muda.",
      consequencia: "Gasto repetido com gráfica ou cliente escaneando um código que cai em página quebrada.",
      erroComum: "Gerar QR Code em site cheio de anúncio que expira depois de poucos dias.",
      errosLista: [
        "Usar gerador que trava o link depois do período de teste.",
        "Baixar imagem em baixa resolução que falha na impressão.",
        "Não testar o código no celular antes de mandar pra gráfica."
      ],
      antes: "Depender de geradores cheios de pop-up ou perder material impresso por link desatualizado.",
      depois: "Gerar QR Code limpo em PNG na hora e entender na prática como funciona o destino editável.",
      destaque: "Gera QR estático funcional para baixar em PNG e inclui simulação local do fluxo dinâmico.",
      oferta: "Desenvolvo páginas e ferramentas web para negócios locais integrarem material impresso e digital.",
      stack: ["HTML", "CSS", "JavaScript", "Canvas", "qrcodejs"],
      tags: ["#QRCode", "#ComercioLocal", "#DesenvolvimentoWeb", "#JavaScript", "#FrontEnd"]
    },
    {
      id: "taproom-pedra-azul",
      nome: "Taproom Pedra Azul",
      tipo: "site",
      slug: "taproom-pedra-azul/",
      publico: "Bares, cervejarias, restaurantes e negócios locais",
      palavraChave: "SITE",
      resumo: "Site fictício de cervejaria artesanal em Cuiabá, com cardápio filtrável e pedido de reserva copiado para o WhatsApp.",
      dor: "Negócio local depender só de rede social onde o cliente não acha horário, endereço nem cardápio atualizado.",
      consequencia: "O cliente desiste antes de sair de casa ou manda dez perguntas repetidas no WhatsApp.",
      erroComum: "Ter um site lento ou genérico que esconde o cardápio e dificulta a reserva no celular.",
      errosLista: [
        "Deixar o cardápio preso em PDF pesado que ninguém consegue ler no celular.",
        "Esconder horário de funcionamento e endereço no rodapé.",
        "Fazer o cliente preencher formulário longo em vez de facilitar o WhatsApp."
      ],
      antes: "Cliente procurando informação em destaque antigo de rede social e desistindo de ir.",
      depois: "Site rápido com identidade própria, cardápio filtrável e pedido de reserva pronto pro WhatsApp.",
      destaque: "Projeto de portfólio (casa fictícia) feito do design ao código para mostrar como um site local deve funcionar.",
      oferta: "Faço o combo completo para negócios locais: identidade visual da página, interface e site publicado.",
      stack: ["HTML", "CSS", "JavaScript"],
      tags: ["#SiteProfissional", "#NegocioLocal", "#WebDesign", "#FrontEnd", "#Cuiaba"]
    },
    {
      id: "foto-de-bolso",
      nome: "Foto de Bolso",
      tipo: "site",
      slug: "foto-de-bolso/",
      publico: "Infoprodutores, professores, consultores e especialistas",
      palavraChave: "LANDING",
      resumo: "Página fictícia de curso online de fotografia com celular, com quiz interativo e comparador antes/depois.",
      dor: "Ter uma página de vendas igual a todo mundo, cheia de texto longo que o visitante fecha em cinco segundos.",
      consequencia: "Você investe tempo ou anúncio para trazer visitas e a página não convence ninguém a clicar.",
      erroComum: "Falar só de promessa abstrata sem deixar o visitante experimentar o método na própria página.",
      errosLista: [
        "Começar a página com título vago que não diz o que a pessoa aprende.",
        "Empilhar blocos de texto sem demonstração visual real.",
        "Esquecer que a maioria das visitas chega pelo celular."
      ],
      antes: "Landing page genérica que parece cópia de modelo pronto.",
      depois: "Página autoral com comparador interativo antes/depois e quiz rápido que engaja logo na leitura.",
      destaque: "Projeto fictício de portfólio para demonstrar estrutura de landing page focada em clareza e ação.",
      oferta: "Construo landing pages autorais (design + código) pensadas para apresentar sua oferta com clareza.",
      stack: ["HTML", "CSS", "JavaScript"],
      tags: ["#LandingPage", "#WebDesign", "#FrontEnd", "#DesenvolvimentoWeb", "#Conversao"]
    },
    {
      id: "mini-game-torre-alta",
      nome: "Torre Alta",
      tipo: "jogo",
      slug: "mini-game-torre-alta/",
      publico: "Marcas que querem ações interativas, recrutadores e devs",
      palavraChave: "JOGO",
      resumo: "Mini game de empilhar andares pendurados num guindaste: solte na hora certa, o que sobra cai e a torre afina.",
      dor: "Mostrar que você domina JavaScript, física de movimento e responsividade vai além de listar tecnologias no currículo.",
      consequencia: "Um portfólio só com telas estáticas raramente prende a atenção de quem avalia seu trabalho.",
      erroComum: "Usar bibliotecas gigantes para algo que roda muito mais leve em Canvas 2D puro.",
      errosLista: [
        "Ignorar o toque no celular e testar apenas no mouse.",
        "Deixar o jogo sem feedback visual e sonoro claro a cada acerto.",
        "Carregar arquivos pesados que travam em aparelhos simples."
      ],
      antes: "Dizer no texto que sabe JavaScript e interface interativa.",
      depois: "Um mini game jogável no celular e no computador, com física de corte, som em Web Audio e recorde salvo.",
      destaque: "Feito em HTML, CSS, JavaScript puro, Canvas 2D e Web Audio, sem engine externa.",
      oferta: "Desenvolvo interfaces interativas, páginas sob medida e experiências leves direto no navegador.",
      stack: ["HTML", "CSS", "JavaScript", "Canvas 2D", "Web Audio"],
      tags: ["#JavaScript", "#Canvas2D", "#FrontEnd", "#GameDev", "#PortfolioDev"]
    },
    {
      id: "mini-game-mira-defesa-da-cidade",
      nome: "Mira: Defesa da Cidade",
      tipo: "jogo",
      slug: "mini-game-mira-defesa-da-cidade/",
      publico: "Recrutadores de front-end, devs e marcas interessadas em interatividade",
      palavraChave: "MIRA",
      resumo: "Mini game de tiro no navegador: mire e atire em drones que descem sobre a cidade, com combo de precisão, EMP e chefão a cada 5 ondas.",
      dor: "Criar uma interação precisa tanto no mouse quanto no toque exige cuidado real com tempo de resposta e leitura de tela.",
      consequencia: "Qualquer atraso ou alvo pequeno demais frustra quem está jogando no celular.",
      erroComum: "Aumentar a dificuldade jogando elementos aleatórios sem ritmo claro de ondas.",
      errosLista: [
        "Fazer área de toque pequena demais para o polegar.",
        "Não dar retorno claro quando o jogador acerta combos.",
        "Deixar o HUD ilegível em telas menores."
      ],
      antes: "Protótipo travado que só funciona bem em tela grande.",
      depois: "Jogo fluido com ondas progressivas, pulso EMP, chefão a cada 5 ondas e som sintetizado em Web Audio.",
      destaque: "Demonstra controle de loop de animação, colisões, estado de jogo e áudio no navegador.",
      oferta: "Construo produtos web interativos, sites completos e ferramentas focadas em desempenho real.",
      stack: ["HTML", "CSS", "JavaScript", "Canvas 2D", "Web Audio"],
      tags: ["#JavaScript", "#Canvas2D", "#FrontEnd", "#GameDev", "#PortfolioDev"]
    },
    {
      id: "mini-game-corrida-neon",
      nome: "Corrida Futurista",
      tipo: "jogo",
      slug: "mini-game-corrida-neon/",
      publico: "Recrutadores de front-end, devs e público de projetos interativos",
      palavraChave: "CORRIDA",
      resumo: "Corra em cinco faixas e desvie de tudo. Um portal troca o carro por barco e jato, e o mapa muda junto.",
      dor: "Manter variedade e fluidez num jogo 100% em navegador sem instalar nada nem usar engine pesada.",
      consequencia: "Jogos simples de pista única costumam ficar repetitivos nos primeiros segundos.",
      erroComum: "Colocar controles confusos ou telas cheias de botão em cima da pista no celular.",
      errosLista: [
        "Poluir a tela inicial com opções demais antes do jogador começar.",
        "Forçar tela cheia sem o clique da pessoa.",
        "Esquecer um modo de treino para quem está aprendendo os comandos."
      ],
      antes: "Uma pista reta igual do início ao fim.",
      depois: "Cinco faixas com portais que trocam carro por barco e jato, mudando o cenário entre cidade, baía e céu.",
      destaque: "Inclui suporte a teclado, toque, áudio em Web Audio e modo treino para praticar sem pressão.",
      oferta: "Desenvolvo projetos web completos — de ferramentas de negócio a experiências interativas no navegador.",
      stack: ["HTML", "CSS", "JavaScript", "Canvas 2D", "Web Audio"],
      tags: ["#JavaScript", "#Canvas2D", "#FrontEnd", "#GameDev", "#PortfolioDev"]
    }
  ];

  /* ---------- Estado ---------- */
  const estado = {
    filtro: "todos",
    projetoId: PROJETOS[0].id,
    modo: "linkedin", // linkedin | instagram | carrossel | video | conversao
    objetivo: "cliente", // cliente | venda | bastidores | vaga
    formula: "pas",
    ctaModo: "dm", // dm | comentario | link
    tom: "direto",
    variacao: 0,
    detalhe: "",
    linkModo: { linkedin: "texto", instagram: "bio" },
    comStack: true,
    comHashtags: true,
    editado: { linkedin: false, instagram: false, carrossel: false, video: false },
    textos: { linkedin: "", instagram: "" },
    expandido: { linkedin: false, instagram: false },
    slides: [],
    slideIdx: 0,
    duracao: "30",
    cenas: [],
    cenaIdx: 0,
    respostasDM: []
  };

  let ultimoExcluido = null;
  let timerAviso = null;

  /* ---------- Elementos ---------- */
  const el = {
    listaProjetos: document.getElementById("lista-projetos"),
    abas: Array.from(document.querySelectorAll(".aba")),
    painelTexto: document.getElementById("painel-texto"),
    painelCarrossel: document.getElementById("painel-carrossel"),
    painelVideo: document.getElementById("painel-video"),
    painelConversao: document.getElementById("painel-conversao"),
    formula: document.getElementById("formula"),
    ctaModo: document.getElementById("cta-modo"),
    tom: document.getElementById("tom"),
    detalhe: document.getElementById("detalhe"),
    linkModo: document.getElementById("link-modo"),
    comStack: document.getElementById("com-stack"),
    comHashtags: document.getElementById("com-hashtags"),
    editorRede: document.getElementById("editor-rede"),
    anatomia: document.getElementById("anatomia"),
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
    // Carrossel
    slidesNav: document.getElementById("slides-nav"),
    slidePos: document.getElementById("slide-pos"),
    slideCont: document.getElementById("slide-cont"),
    slideEtiqueta: document.getElementById("slide-etiqueta"),
    slideTitulo: document.getElementById("slide-titulo"),
    slideCorpo: document.getElementById("slide-corpo"),
    slideChecagens: document.getElementById("slide-checagens"),
    btnResetCarrossel: document.getElementById("btn-reset-carrossel"),
    // Vídeo
    cenasLista: document.getElementById("cenas-lista"),
    videoTempo: document.getElementById("video-tempo"),
    btnResetVideo: document.getElementById("btn-reset-video"),
    // Conversão
    convGrade: document.getElementById("conv-grade"),
    convRespostas: document.getElementById("conv-respostas"),
    convSemana: document.getElementById("conv-semana"),
    convChecklist: document.getElementById("conv-checklist"),
    convProgresso: document.getElementById("conv-progresso"),
    // Prévias
    previaSub: document.getElementById("previa-sub"),
    previaLinkedin: document.getElementById("previa-linkedin"),
    previaInstagram: document.getElementById("previa-instagram"),
    previaCarrossel: document.getElementById("previa-carrossel"),
    previaVideo: document.getElementById("previa-video"),
    previaConversao: document.getElementById("previa-conversao"),
    liTexto: document.getElementById("li-texto"),
    liMais: document.getElementById("li-mais"),
    igTexto: document.getElementById("ig-texto"),
    igMais: document.getElementById("ig-mais"),
    capa: document.getElementById("capa"),
    capaTipo: document.getElementById("capa-tipo"),
    capaNome: document.getElementById("capa-nome"),
    capaStack: document.getElementById("capa-stack"),
    slidePalco: document.getElementById("slide-palco"),
    palcoEtiqueta: document.getElementById("palco-etiqueta"),
    palcoNum: document.getElementById("palco-num"),
    palcoTitulo: document.getElementById("palco-titulo"),
    palcoCorpo: document.getElementById("palco-corpo"),
    palcoProjeto: document.getElementById("palco-projeto"),
    palcoPos: document.getElementById("palco-pos"),
    btnSlideAnt: document.getElementById("btn-slide-ant"),
    btnSlideProx: document.getElementById("btn-slide-prox"),
    pvTempo: document.getElementById("pv-tempo"),
    pvParte: document.getElementById("pv-parte"),
    pvTextoTela: document.getElementById("pv-texto-tela"),
    pvCena: document.getElementById("pv-cena"),
    pvFala: document.getElementById("pv-fala"),
    pvPos: document.getElementById("pv-pos"),
    btnCenaAnt: document.getElementById("btn-cena-ant"),
    btnCenaProx: document.getElementById("btn-cena-prox"),
    pcTitulo: document.getElementById("pc-titulo"),
    pcLista: document.getElementById("pc-lista"),
    // Ações
    btnPrincipal: document.getElementById("btn-principal"),
    btnPrincipalRotulo: document.getElementById("btn-principal-rotulo"),
    btnSalvar: document.getElementById("btn-salvar"),
    btnBaixarCapa: document.getElementById("btn-baixar-capa"),
    btnBaixarSlide: document.getElementById("btn-baixar-slide"),
    btnBaixarTodos: document.getElementById("btn-baixar-todos"),
    btnCopiarTudo: document.getElementById("btn-copiar-tudo"),
    btnPacote: document.getElementById("btn-pacote"),
    // Modais e toast
    guiaPopover: document.getElementById("guia-ref"),
    guiaLista: document.getElementById("guia-lista"),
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

  function textoCTA(p, rede) {
    if (estado.objetivo === "vaga") {
      return estado.ctaModo === "link"
        ? "Se você recruta ou conhece um time buscando dev júnior (remoto ou Cuiabá-MT), vale testar o projeto e me chamar."
        : "Estou buscando oportunidade como desenvolvedor júnior (remoto ou Cuiabá-MT). Se quiser trocar uma ideia, me chama por mensagem.";
    }
    if (estado.ctaModo === "dm") {
      return rede === "instagram"
        ? `Quer um site ou uma ferramenta sob medida pro seu negócio? Me chama no direct com “${p.palavraChave}” que eu te mostro como podemos montar.`
        : `Se o seu negócio precisa de um site ou ferramenta prática como essa, me chama aqui por mensagem para conversarmos sobre o escopo.`;
    }
    if (estado.ctaModo === "comentario") {
      return `Comenta “${p.palavraChave}” aqui embaixo que eu te mando o link para testar e conversamos sobre como adaptar pro seu negócio.`;
    }
    return rede === "instagram"
      ? "O link do portfólio está na bio para testar no celular. Se quiser algo sob medida pro seu negócio, me chama no direct."
      : "Testa no navegador e me chama por mensagem se quiser montar algo sob medida pro seu negócio.";
  }

  function fraseOferta(p) {
    if (estado.objetivo === "venda") {
      return "Faço sites e landing pages completos — do design ao código — prontos para abrir rápido no celular e levar o cliente até o seu WhatsApp.";
    }
    if (estado.objetivo === "vaga") {
      return "Sou estudante de Ciência da Computação em Cuiabá-MT e mantenho 11 projetos publicados do layout ao código.";
    }
    if (estado.objetivo === "bastidores") {
      return "Cada projeto do portfólio nasce de um problema real de uso, priorizando leveza, leitura clara no celular e manutenção simples.";
    }
    return p.oferta;
  }

  /* ---------- 1. Gerador de Post Padronizado (LinkedIn e Instagram) ---------- */
  function montarPost(p, rede) {
    const url = urlProjeto(p);
    const linkModo = estado.linkModo[rede];
    const detalhe = estado.detalhe.trim();
    const stackTexto = p.stack.join(", ");
    const v = estado.variacao % 3;
    const blocos = [];

    // Gancho por fórmula + variação
    if (estado.formula === "pas") {
      const ganchos = [
        p.dor,
        `Um problema que trava muita gente em ${p.publico.toLowerCase()}: ${p.dor.charAt(0).toLowerCase() + p.dor.slice(1)}`,
        `Se você passa por isso todo dia, vale olhar: ${p.dor.charAt(0).toLowerCase() + p.dor.slice(1)}`
      ];
      blocos.push(ganchos[v]);
      blocos.push(p.consequencia);
      blocos.push(`Foi pensando nisso que construí o ${p.nome}.\n${p.resumo}\n${p.destaque}`);
    } else if (estado.formula === "antes-depois") {
      const ganchos = [
        `Antes: ${p.antes}\nDepois: ${p.depois}`,
        `A diferença entre improvisar na correria e ter uma tela feita pro seu fluxo (${p.nome}).`,
        `Trocar improviso por processo simples muda a rotina: veja o ${p.nome}.`
      ];
      blocos.push(ganchos[v]);
      if (v !== 0) {
        blocos.push(`Antes: ${p.antes}\nDepois: ${p.depois}`);
      }
      blocos.push(`Na prática, o ${p.nome} faz o seguinte: ${p.destaque}`);
    } else if (estado.formula === "caso") {
      const ganchos = [
        `Projeto na prática: ${p.nome}, pensado para ${p.publico.toLowerCase()}.`,
        `Como resolvi uma dor real de ${p.publico.toLowerCase()} com o ${p.nome}.`,
        `Recorte do meu portfólio: ${p.nome} (${TIPO_ROTULO[p.tipo].toLowerCase()} 100% no navegador).`
      ];
      blocos.push(ganchos[v]);
      blocos.push(`Problema: ${p.dor}\nSolução: ${p.resumo}`);
      blocos.push(`Destaque técnico: ${p.destaque}`);
    } else if (estado.formula === "erros") {
      const ganchos = [
        `3 erros comuns que vejo em ${p.publico.toLowerCase()}:`,
        `Antes de fechar o próximo cliente, confere se você não cai em um desses 3 pontos:`,
        `Três detalhes simples que fazem diferença no dia a dia (${p.nome}):`
      ];
      blocos.push(ganchos[v]);
      blocos.push(p.errosLista.map((item, i) => `${i + 1}. ${item}`).join("\n"));
      blocos.push(`Montei o ${p.nome} justamente para evitar isso na prática: ${p.depois}`);
    } else {
      // aida
      const ganchos = [
        `${p.nome}: ${p.depois}`,
        `Olha como uma ferramenta simples no navegador resolve um problema diário: ${p.nome}.`,
        `Para ${p.publico.toLowerCase()}: conheça o ${p.nome}.`
      ];
      blocos.push(ganchos[v]);
      blocos.push(p.resumo);
      blocos.push(p.destaque);
    }

    if (detalhe) {
      blocos.push(estado.tom === "tecnico" ? `Nota de construção: ${detalhe}` : detalhe);
    }

    if (estado.tom === "tecnico" && estado.comStack) {
      blocos.push(`Implementado sem backend com ${stackTexto}, rodando direto no navegador.`);
    } else if (estado.comStack) {
      blocos.push(`Feito com: ${stackTexto}.`);
    }

    blocos.push(fraseOferta(p));
    blocos.push(textoCTA(p, rede));

    if (linkModo === "texto") {
      blocos.push(rede === "linkedin" ? `Testa direto no navegador:\n${url}` : `Portfólio: ${url}`);
    } else if (linkModo === "bio" && estado.ctaModo !== "link") {
      blocos.push(rede === "linkedin" ? "Link do portfólio no meu perfil." : "Link do portfólio na bio.");
    }

    if (estado.comHashtags) {
      blocos.push((rede === "linkedin" ? p.tags.slice(0, 4) : p.tags).join(" "));
    }

    return blocos.join("\n\n");
  }

  /* ---------- 2. Gerador de Carrossel (6 slides 4:5) ---------- */
  function gerarSlides(p) {
    const detalhe = estado.detalhe.trim();
    const ctaCurto = estado.ctaModo === "comentario"
      ? `Comenta “${p.palavraChave}” que eu te mando o link e conversamos sobre o seu negócio.`
      : `Me chama no direct com “${p.palavraChave}” para montarmos o seu site ou ferramenta.`;

    return [
      {
        etiqueta: TIPO_ROTULO[p.tipo].toUpperCase(),
        titulo: estado.formula === "erros" ? `3 ERROS QUE TRAVAM ${p.nome.toUpperCase()}` : p.nome.toUpperCase(),
        corpo: p.dor,
        tema: "gema"
      },
      {
        etiqueta: "A DOR REAL",
        titulo: "POR QUE ISSO CUSTA CARO",
        corpo: `${p.consequencia}\n\nPúblico: ${p.publico}.`,
        tema: "claro"
      },
      {
        etiqueta: "O ERRO COMUM",
        titulo: "ONDE A MAIORIA TROPEÇA",
        corpo: p.erroComum,
        tema: "escuro"
      },
      {
        etiqueta: "NA PRÁTICA",
        titulo: `COMO O ${p.nome.toUpperCase()} RESOLVE`,
        corpo: detalhe || p.resumo,
        tema: "claro"
      },
      {
        etiqueta: "ANTES × DEPOIS",
        titulo: "O QUE MUDA NA ROTINA",
        corpo: `Antes: ${p.antes}\n\nDepois: ${p.depois}`,
        tema: "gema"
      },
      {
        etiqueta: "PRÓXIMO PASSO",
        titulo: "QUER ISSO NO SEU NEGÓCIO?",
        corpo: `${fraseOferta(p)}\n\n${ctaCurto}`,
        tema: "escuro"
      }
    ];
  }

  function textoCarrosselCompleto() {
    const p = projetoAtual();
    const linhas = [`CARROSSEL — ${p.nome.toUpperCase()} (${estado.slides.length} slides · 1080×1350)`];
    estado.slides.forEach((s, i) => {
      linhas.push(`\n--- Slide ${i + 1} (${s.etiqueta}) ---\n${s.titulo}\n${s.corpo}`);
    });
    return linhas.join("\n");
  }

  /* ---------- 3. Gerador de Roteiro de Vídeo (30s / 60s) ---------- */
  function gerarCenas(p) {
    const detalhe = estado.detalhe.trim();
    const longa = estado.duracao === "60";
    const ctaFala = estado.ctaModo === "comentario"
      ? `Comenta ${p.palavraChave} aqui embaixo que eu te mando o link e te explico como adaptar pro seu negócio.`
      : `Me chama no direct com a palavra ${p.palavraChave} se quiser um site ou ferramenta sob medida pro seu negócio.`;

    if (!longa) {
      return [
        {
          tempo: "0–4 s",
          parte: "Gancho",
          textoTela: p.nome.toUpperCase(),
          cena: "Câmera falando direto + tela do celular já aberta no projeto.",
          fala: p.dor
        },
        {
          tempo: "4–14 s",
          parte: "Demonstração",
          textoTela: "RODA DIRETO NO NAVEGADOR",
          cena: "Gravação de tela mostrando o preenchimento real do projeto em movimento.",
          fala: `Por isso eu fiz o ${p.nome}. ${p.depois}`
        },
        {
          tempo: "14–23 s",
          parte: "Diferencial",
          textoTela: "SEM CADASTRO · LEVE NO CELULAR",
          cena: "Zoom no resultado final gerado na tela (PDF, cálculo ou resposta).",
          fala: detalhe || p.destaque
        },
        {
          tempo: "23–30 s",
          parte: "Chamada",
          textoTela: estado.ctaModo === "comentario" ? `COMENTA “${p.palavraChave}”` : `DIRECT: “${p.palavraChave}”`,
          cena: "Volta pra câmera com expressão firme e link do portfólio na legenda.",
          fala: ctaFala
        }
      ];
    }

    return [
      {
        tempo: "0–4 s",
        parte: "Gancho",
        textoTela: "VOCÊ AINDA FAZ ASSIM?",
        cena: "Close falando pra câmera, ritmo firme, sem introdução longa.",
        fala: p.dor
      },
      {
        tempo: "4–14 s",
        parte: "Consequência",
        textoTela: "O QUE ISSO CAUSA NO CAIXA",
        cena: "Corte rápido mostrando anotação improvisada ou mensagem bagunçada.",
        fala: `${p.consequencia} ${p.erroComum}`
      },
      {
        tempo: "14–34 s",
        parte: "Tela do projeto",
        textoTela: `${p.nome.toUpperCase()} NA PRÁTICA`,
        cena: "Gravação de tela passo a passo usando o projeto no navegador.",
        fala: `Para resolver isso eu construí o ${p.nome}. ${p.resumo} ${p.depois}`
      },
      {
        tempo: "34–48 s",
        parte: "Bastidor e prova",
        textoTela: p.stack.join(" · "),
        cena: "Mostra o projeto funcionando no celular e no computador.",
        fala: `${detalhe || p.destaque} ${fraseOferta(p)}`
      },
      {
        tempo: "48–60 s",
        parte: "Chamada",
        textoTela: estado.ctaModo === "comentario" ? `COMENTA “${p.palavraChave}”` : `CHAMA NO DIRECT`,
        cena: "Câmera + texto grande na tela com a palavra-chave.",
        fala: ctaFala
      }
    ];
  }

  function textoRoteiroCompleto() {
    const p = projetoAtual();
    const linhas = [`ROTEIRO DE VÍDEO (${estado.duracao}s) — ${p.nome.toUpperCase()}`];
    estado.cenas.forEach((c, i) => {
      linhas.push(`\n[${i + 1}] ${c.tempo} · ${c.parte}\nTexto na tela: ${c.textoTela}\nNa tela: ${c.cena}\nFala: ${c.fala}`);
    });
    return linhas.join("\n");
  }

  /* ---------- 4. Estratégia de Conversão ---------- */
  function gerarRespostasDM(p) {
    const url = urlProjeto(p);
    return [
      {
        titulo: "1. Quando alguém comenta ou manda a palavra-chave",
        texto: `Oi! Obrigado por comentar. Aqui está o link do ${p.nome} pra você testar direto no navegador: ${url}\n\nVocê trabalha com qual área hoje? Se quiser, me conta o que mais toma seu tempo no atendimento ou nas vendas pra eu ver o que faz sentido montar.`
      },
      {
        titulo: "2. Quando a pessoa pergunta “quanto custa?”",
        texto: `O valor depende do que o seu negócio precisa — se é uma página direta pro WhatsApp, um site completo ou uma ferramenta sob medida como o ${p.nome}.\n\nSe você me disser em duas linhas o que quer resolver e se já tem marca/texto prontos, eu monto uma proposta clara com prazo e etapas pra você avaliar sem compromisso.`
      },
      {
        titulo: "3. Quando pede para ver outros trabalhos",
        texto: `Claro! Reuni 11 projetos publicados no meu portfólio — entre ferramentas para ME/MEI, sites e projetos interativos:\n${BASE_URL}\n\nSe algum deles chegar perto do que você imagina pro seu negócio, me fala qual é que a gente parte dele.`
      }
    ];
  }

  function textoPlanoConversao() {
    const p = projetoAtual();
    const f = FORMULAS[estado.formula];
    const linhas = [
      `PLANO DE CONVERSÃO — ${p.nome.toUpperCase()}`,
      `Público ideal: ${p.publico}`,
      `Fórmula escolhida: ${f.nome}`,
      `Oferta: ${fraseOferta(p)}`,
      `Chamada principal: ${textoCTA(p, "instagram")}`,
      "\nRESPOSTAS PRONTAS PARA DM / COMENTÁRIO:"
    ];
    estado.respostasDM.forEach((r) => {
      linhas.push(`\n${r.titulo}\n${r.texto}`);
    });
    linhas.push(
      "\nSEQUÊNCIA DA SEMANA:",
      `Dia 1 (Terça): Carrossel de 6 slides do ${p.nome} no Instagram.`,
      `Dia 2 (Quarta): Vídeo curto (${estado.duracao}s) gravando a tela do ${p.nome}.`,
      `Dia 3 (Quinta): Post padronizado no LinkedIn com link direto para testar.`,
      `Dia 4 (Sábado): Bastidor curto nos Stories/Feed convidando para DM com “${p.palavraChave}”.`
    );
    return linhas.join("\n");
  }

  function textoPacoteCompleto() {
    const p = projetoAtual();
    return [
      `========================================`,
      `PACOTE COMPLETO — ${p.nome.toUpperCase()}`,
      `Link: ${urlProjeto(p)}`,
      `========================================`,
      `\n[1] POST LINKEDIN\n${estado.textos.linkedin}`,
      `\n[2] LEGENDA INSTAGRAM\n${estado.textos.instagram}`,
      `\n[3] ${textoCarrosselCompleto()}`,
      `\n[4] ${textoRoteiroCompleto()}`,
      `\n[5] ${textoPlanoConversao()}`
    ].join("\n");
  }

  /* ---------- Renderização: Guia, Projetos, Abas ---------- */
  function renderizarGuiaReferencias() {
    el.guiaLista.textContent = "";
    Object.entries(FORMULAS).forEach(([id, f]) => {
      const li = document.createElement("li");
      li.className = "guia-item";

      const topo = document.createElement("div");
      topo.className = "guia-item__topo";

      const nome = document.createElement("p");
      nome.className = "guia-item__nome";
      nome.textContent = f.nome;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn--linha btn--p";
      btn.textContent = "Aplicar fórmula";
      btn.addEventListener("click", () => {
        estado.formula = id;
        el.formula.value = id;
        aplicarOpcoes();
        if (el.guiaPopover.matches(":popover-open")) el.guiaPopover.hidePopover();
        mostrarAviso(`Fórmula aplicada: ${f.nome}.`);
      });

      topo.append(nome, btn);

      const desc = document.createElement("p");
      desc.className = "guia-item__desc";
      desc.textContent = f.quando;

      const passos = document.createElement("p");
      passos.className = "guia-item__passos";
      passos.textContent = f.passos.join(" → ");

      li.append(topo, desc, passos);
      el.guiaLista.appendChild(li);
    });
  }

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

  /* ---------- Renderização dos painéis ---------- */
  function regenerarTodos() {
    const p = projetoAtual();
    if (!estado.editado.linkedin) estado.textos.linkedin = montarPost(p, "linkedin");
    if (!estado.editado.instagram) estado.textos.instagram = montarPost(p, "instagram");
    if (!estado.editado.carrossel) {
      estado.slides = gerarSlides(p);
      estado.slideIdx = Math.min(estado.slideIdx, estado.slides.length - 1);
    }
    if (!estado.editado.video) {
      estado.cenas = gerarCenas(p);
      estado.cenaIdx = Math.min(estado.cenaIdx, estado.cenas.length - 1);
    }
    estado.respostasDM = gerarRespostasDM(p);
  }

  function atualizarTudo() {
    const modo = estado.modo;
    const p = projetoAtual();

    el.abas.forEach((aba) => {
      const ativa = aba.dataset.modo === modo;
      aba.setAttribute("aria-selected", String(ativa));
      aba.tabIndex = ativa ? 0 : -1;
    });

    const ehTexto = modo === "linkedin" || modo === "instagram";
    el.painelTexto.hidden = !ehTexto;
    el.painelCarrossel.hidden = modo !== "carrossel";
    el.painelVideo.hidden = modo !== "video";
    el.painelConversao.hidden = modo !== "conversao";

    el.previaLinkedin.hidden = modo !== "linkedin";
    el.previaInstagram.hidden = modo !== "instagram";
    el.previaCarrossel.hidden = modo !== "carrossel";
    el.previaVideo.hidden = modo !== "video";
    el.previaConversao.hidden = modo !== "conversao";

    el.btnBaixarCapa.hidden = modo !== "instagram";
    el.btnBaixarSlide.hidden = modo !== "carrossel";
    el.btnBaixarTodos.hidden = modo !== "carrossel";
    el.btnCopiarTudo.hidden = modo !== "conversao";

    if (ehTexto) {
      const cfg = REDES[modo];
      el.editorRede.textContent = cfg.nome;
      el.previaSub.textContent = cfg.sub;
      el.btnPrincipalRotulo.textContent = cfg.ctaBtn;
      el.painelTexto.setAttribute("aria-labelledby", `aba-${modo}`);
      el.linkModo.value = estado.linkModo[modo];
      el.avisoEdicao.hidden = !estado.editado[modo];
      if (el.texto.value !== estado.textos[modo]) el.texto.value = estado.textos[modo];

      // Anatomia da fórmula
      el.anatomia.textContent = "";
      FORMULAS[estado.formula].passos.forEach((passo) => {
        const li = document.createElement("li");
        li.textContent = passo;
        el.anatomia.appendChild(li);
      });

      // Capa do Instagram
      el.capaTipo.textContent = TIPO_ROTULO[p.tipo];
      el.capaNome.textContent = p.nome;
      el.capaStack.textContent = p.stack.join(" · ");
      el.capa.setAttribute("aria-label", `Capa tipográfica de ${p.nome}, ${TIPO_ROTULO[p.tipo]}, feito com ${p.stack.join(", ")}`);

      atualizarReguaEPrevia(modo);
    } else if (modo === "carrossel") {
      el.previaSub.textContent = "do carrossel (4:5)";
      el.btnPrincipalRotulo.textContent = "Copiar texto dos 6 slides";
      renderizarCarrossel();
    } else if (modo === "video") {
      el.previaSub.textContent = `do roteiro (${estado.duracao}s)`;
      el.btnPrincipalRotulo.textContent = "Copiar roteiro completo";
      renderizarVideo();
    } else {
      el.previaSub.textContent = "da estratégia";
      el.btnPrincipalRotulo.textContent = "Copiar plano de conversão";
      renderizarConversao();
    }

    atualizarURL();
  }

  function contarHashtags(txt) {
    const m = txt.match(/#[\p{L}\p{N}_]+/gu);
    return m ? m.length : 0;
  }

  function atualizarReguaEPrevia(rede) {
    const cfg = REDES[rede];
    const texto = estado.textos[rede];
    const len = texto.length;
    const estouro = len > cfg.max;

    el.reguaN.textContent = fmtNum.format(len);
    el.reguaMax.textContent = fmtNum.format(cfg.max);
    el.dobraRotulo.textContent = `ver mais · ${fmtNum.format(cfg.dobra)}`;
    el.regua.classList.toggle("regua--estouro", estouro);

    const pctAntes = Math.min(100, (len / cfg.dobra) * 100);
    const pctDepois = len <= cfg.dobra ? 0 : Math.min(100, ((len - cfg.dobra) / (cfg.max - cfg.dobra)) * 100);
    el.fillAntes.style.width = `${pctAntes.toFixed(1)}%`;
    el.fillDepois.style.width = `${pctDepois.toFixed(1)}%`;

    el.reguaResumo.textContent = estouro
      ? `${fmtNum.format(len)} de ${fmtNum.format(cfg.max)} caracteres no ${cfg.nome}. Passou ${fmtNum.format(len - cfg.max)} do limite.`
      : `${fmtNum.format(len)} de ${fmtNum.format(cfg.max)} caracteres no ${cfg.nome}. Corte do ver mais em ${fmtNum.format(cfg.dobra)}.`;

    const primeira = texto.slice(0, cfg.dobra).trim();
    el.mancheteTexto.textContent = len === 0
      ? "Escreva ou refaça o texto para ver o que aparece antes do corte."
      : (len > cfg.dobra ? `${primeira}…` : primeira);

    const itens = [];
    if (len === 0) itens.push({ tipo: "erro", texto: "Texto vazio" });
    else if (estouro) itens.push({ tipo: "erro", texto: `Passou ${fmtNum.format(len - cfg.max)} do limite` });
    else itens.push({ tipo: "ok", texto: "Dentro do limite da rede" });

    const hashtags = contarHashtags(texto);
    if (rede === "instagram" && hashtags > 30) itens.push({ tipo: "erro", texto: `${hashtags} hashtags (máx. 30)` });
    else if (hashtags > 0) itens.push({ tipo: "ok", texto: `${hashtags} ${hashtags === 1 ? "hashtag" : "hashtags"}` });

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
    if (texto.length <= dobra) {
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

  /* ---------- Renderização: Carrossel ---------- */
  function renderizarCarrossel() {
    const p = projetoAtual();
    const idx = estado.slideIdx;
    const s = estado.slides[idx];
    if (!s) return;

    el.slidesNav.textContent = "";
    estado.slides.forEach((sl, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "slide-pill";
      btn.setAttribute("aria-pressed", String(i === idx));
      btn.textContent = `${i + 1}. ${sl.etiqueta.slice(0, 14)}`;
      btn.addEventListener("click", () => {
        estado.slideIdx = i;
        renderizarCarrossel();
      });
      el.slidesNav.appendChild(btn);
    });

    el.slidePos.textContent = `Slide ${idx + 1} de ${estado.slides.length}`;
    if (el.slideEtiqueta.value !== s.etiqueta) el.slideEtiqueta.value = s.etiqueta;
    if (el.slideTitulo.value !== s.titulo) el.slideTitulo.value = s.titulo;
    if (el.slideCorpo.value !== s.corpo) el.slideCorpo.value = s.corpo;

    const totalChars = s.titulo.length + s.corpo.length;
    el.slideCont.textContent = `${fmtNum.format(totalChars)} caracteres`;

    el.slideChecagens.textContent = "";
    const checks = [
      s.titulo.length <= 48
        ? { tipo: "ok", texto: `Título ok (${s.titulo.length}/48)` }
        : { tipo: "aviso", texto: `Título longo (${s.titulo.length}/48)` },
      s.corpo.length <= 165
        ? { tipo: "ok", texto: `Texto legível no celular (${s.corpo.length}/165)` }
        : { tipo: "aviso", texto: `Texto denso pro slide (${s.corpo.length}/165)` }
    ];
    checks.forEach((c) => {
      const li = document.createElement("li");
      li.className = `checagem checagem--${c.tipo}`;
      li.textContent = c.texto;
      el.slideChecagens.appendChild(li);
    });

    // Palco 4:5
    el.slidePalco.className = `slide-palco${s.tema === "escuro" ? " slide-palco--escuro" : s.tema === "claro" ? " slide-palco--claro" : ""}`;
    el.palcoEtiqueta.textContent = s.etiqueta;
    el.palcoNum.textContent = `${String(idx + 1).padStart(2, "0")}/${String(estado.slides.length).padStart(2, "0")}`;
    el.palcoTitulo.textContent = s.titulo;
    el.palcoCorpo.textContent = s.corpo;
    el.palcoProjeto.textContent = p.nome;
    el.palcoPos.textContent = `${idx + 1} / ${estado.slides.length}`;
    el.slidePalco.setAttribute("aria-label", `Slide ${idx + 1} de ${estado.slides.length}: ${s.titulo}. ${s.corpo}`);
  }

  /* ---------- Renderização: Vídeo ---------- */
  function contarPalavras(txt) {
    const m = txt.trim().match(/\S+/g);
    return m ? m.length : 0;
  }

  function atualizarPreviaVideo() {
    const c = estado.cenas[estado.cenaIdx];
    if (!c) return;
    const totalPalavras = estado.cenas.reduce((acc, item) => acc + contarPalavras(item.fala), 0);
    const segEst = Math.max(5, Math.round((totalPalavras / 130) * 60));
    el.videoTempo.textContent = `~${segEst} s · ${fmtNum.format(totalPalavras)} palavras`;

    el.pvTempo.textContent = c.tempo;
    el.pvParte.textContent = c.parte;
    el.pvTextoTela.textContent = c.textoTela;
    el.pvCena.textContent = c.cena;
    el.pvFala.textContent = c.fala;
    el.pvPos.textContent = `${estado.cenaIdx + 1} / ${estado.cenas.length}`;
  }

  function renderizarVideo() {
    el.cenasLista.textContent = "";
    estado.cenas.forEach((c, i) => {
      const card = document.createElement("div");
      card.className = `cena${i === estado.cenaIdx ? " cena--ativa" : ""}`;

      const topo = document.createElement("div");
      topo.className = "cena__topo";

      const badge = document.createElement("span");
      badge.className = "cena__tempo";
      badge.textContent = `${c.tempo} · ${c.parte}`;

      const btnVer = document.createElement("button");
      btnVer.type = "button";
      btnVer.className = "btn btn--linha btn--p";
      btnVer.textContent = i === estado.cenaIdx ? "Na prévia" : "Ver na prévia";
      btnVer.addEventListener("click", () => {
        estado.cenaIdx = i;
        renderizarVideo();
      });

      topo.append(badge, btnVer);

      const grade = document.createElement("div");
      grade.className = "cena__grade";

      const lTela = document.createElement("label");
      lTela.className = "campo";
      lTela.innerHTML = `<span class="campo__rotulo">Texto na tela</span>`;
      const inTela = document.createElement("input");
      inTela.type = "text";
      inTela.value = c.textoTela;
      inTela.addEventListener("input", () => {
        c.textoTela = inTela.value;
        estado.editado.video = true;
        estado.cenaIdx = i;
        atualizarPreviaVideo();
      });
      lTela.appendChild(inTela);

      const lCena = document.createElement("label");
      lCena.className = "campo";
      lCena.innerHTML = `<span class="campo__rotulo">O que mostrar</span>`;
      const inCena = document.createElement("input");
      inCena.type = "text";
      inCena.value = c.cena;
      inCena.addEventListener("input", () => {
        c.cena = inCena.value;
        estado.editado.video = true;
        estado.cenaIdx = i;
        atualizarPreviaVideo();
      });
      lCena.appendChild(inCena);

      grade.append(lTela, lCena);

      const lFala = document.createElement("label");
      lFala.className = "campo";
      lFala.innerHTML = `<span class="campo__rotulo">Fala</span>`;
      const taFala = document.createElement("textarea");
      taFala.rows = 2;
      taFala.value = c.fala;
      taFala.addEventListener("input", () => {
        c.fala = taFala.value;
        estado.editado.video = true;
        estado.cenaIdx = i;
        atualizarPreviaVideo();
      });
      lFala.appendChild(taFala);

      card.append(topo, grade, lFala);
      el.cenasLista.appendChild(card);
    });

    atualizarPreviaVideo();
  }

  /* ---------- Renderização: Conversão ---------- */
  function lerChecksSalvos() {
    try {
      const bruto = localStorage.getItem(STORAGE_CHECKS);
      return bruto ? JSON.parse(bruto) : {};
    } catch (_) {
      return {};
    }
  }

  function gravarChecksSalvos(mapa) {
    try {
      localStorage.setItem(STORAGE_CHECKS, JSON.stringify(mapa));
    } catch (_) {
      // ignora se storage bloqueado
    }
  }

  function renderizarConversao() {
    const p = projetoAtual();
    const f = FORMULAS[estado.formula];

    // Grade comercial
    el.convGrade.textContent = "";
    const pares = [
      ["Público ideal", p.publico],
      ["Dor que faz responder", p.dor],
      ["Oferta clara", fraseOferta(p)],
      ["Palavra-chave e CTA", `“${p.palavraChave}” · ${textoCTA(p, "instagram")}`]
    ];
    pares.forEach(([dtTxt, ddTxt]) => {
      const div = document.createElement("div");
      div.className = "conv-item";
      const dt = document.createElement("dt");
      dt.textContent = dtTxt;
      const dd = document.createElement("dd");
      dd.textContent = ddTxt;
      div.append(dt, dd);
      el.convGrade.appendChild(div);
    });

    // 3 respostas DM
    el.convRespostas.textContent = "";
    estado.respostasDM.forEach((r) => {
      const card = document.createElement("div");
      card.className = "resp-card";

      const topo = document.createElement("div");
      topo.className = "resp-card__topo";

      const tit = document.createElement("span");
      tit.className = "resp-card__titulo";
      tit.textContent = r.titulo;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn--linha btn--p";
      btn.textContent = "Copiar resposta";
      btn.addEventListener("click", () => copiarString(r.texto, "Resposta copiada."));

      topo.append(tit, btn);

      const ta = document.createElement("textarea");
      ta.rows = 3;
      ta.value = r.texto;
      ta.setAttribute("aria-label", r.titulo);
      ta.addEventListener("input", () => {
        r.texto = ta.value;
      });

      card.append(topo, ta);
      el.convRespostas.appendChild(card);
    });

    // Semana
    el.convSemana.textContent = "";
    [
      `Dia 1 (Terça) — Publicar o carrossel de 6 slides do ${p.nome} no Instagram.`,
      `Dia 2 (Quarta) — Gravar e publicar o vídeo curto (${estado.duracao}s) mostrando a tela do projeto.`,
      `Dia 3 (Quinta) — Publicar o post padronizado no LinkedIn com o link direto para testar.`,
      `Dia 4 (Sábado) — Bastidor curto nos Stories reforçando a chamada “${p.palavraChave}”.`
    ].forEach((txt) => {
      const li = document.createElement("li");
      li.textContent = txt;
      el.convSemana.appendChild(li);
    });

    // Checklist persistido por projeto
    const mapa = lerChecksSalvos();
    const marcados = Array.isArray(mapa[p.id]) ? mapa[p.id] : [];
    el.convChecklist.textContent = "";

    const atualizarProgresso = () => {
      const qtd = marcados.filter(Boolean).length;
      el.convProgresso.textContent = `${qtd}/${CHECKLIST_ITENS.length}`;
      el.pcTitulo.textContent = p.nome;
      el.pcLista.textContent = "";
      [
        `Fórmula: ${f.nome}`,
        `Público: ${p.publico}`,
        `Palavra-chave: ${p.palavraChave}`,
        `Peças prontas: LinkedIn, Instagram, 6 slides e vídeo ${estado.duracao}s`,
        `Checklist: ${qtd} de ${CHECKLIST_ITENS.length} itens marcados`
      ].forEach((l) => {
        const li = document.createElement("li");
        li.textContent = l;
        el.pcLista.appendChild(li);
      });
    };

    CHECKLIST_ITENS.forEach((item, idx) => {
      const label = document.createElement("label");
      label.className = "check-item";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = Boolean(marcados[idx]);
      cb.addEventListener("change", () => {
        marcados[idx] = cb.checked;
        mapa[p.id] = marcados;
        gravarChecksSalvos(mapa);
        atualizarProgresso();
      });
      const span = document.createElement("span");
      span.textContent = item;
      label.append(cb, span);
      el.convChecklist.appendChild(label);
    });

    atualizarProgresso();
  }

  /* ---------- Downloads em PNG (Canvas local) ---------- */
  function quebrarLinhas(ctx, texto, maxLargura) {
    const paragrafos = String(texto).split("\n");
    const linhas = [];
    for (const par of paragrafos) {
      if (!par.trim()) {
        linhas.push("");
        continue;
      }
      const palavras = par.split(" ");
      let atual = "";
      for (const pal of palavras) {
        const teste = atual ? `${atual} ${pal}` : pal;
        if (ctx.measureText(teste).width > maxLargura && atual) {
          linhas.push(atual);
          atual = pal;
        } else {
          atual = teste;
        }
      }
      if (atual) linhas.push(atual);
    }
    return linhas;
  }

  function baixarCapaPNG() {
    const p = projetoAtual();
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#141210";
    ctx.fillRect(0, 0, 1080, 1080);
    ctx.strokeStyle = "#F2C12E";
    ctx.lineWidth = 20;
    ctx.strokeRect(36, 36, 1008, 1008);

    const tipoTxt = TIPO_ROTULO[p.tipo].toUpperCase();
    ctx.font = '700 34px "Atkinson Hyperlegible Next", sans-serif';
    const tw = ctx.measureText(tipoTxt).width;
    ctx.fillStyle = "#F2C12E";
    ctx.fillRect(96, 108, tw + 48, 62);
    ctx.fillStyle = "#141210";
    ctx.textBaseline = "middle";
    ctx.fillText(tipoTxt, 120, 140);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = '900 132px "Big Shoulders Display", "Arial Narrow", sans-serif';
    ctx.textBaseline = "top";
    const linhas = quebrarLinhas(ctx, p.nome.toUpperCase(), 880);
    let y = 250;
    linhas.forEach((l) => {
      ctx.fillText(l, 96, y);
      y += 132;
    });

    ctx.fillStyle = "#E2DDD0";
    ctx.font = '400 36px "Atkinson Hyperlegible Next", sans-serif';
    let yr = Math.max(y + 40, 560);
    quebrarLinhas(ctx, p.resumo, 880).slice(0, 3).forEach((l) => {
      ctx.fillText(l, 96, yr);
      yr += 52;
    });

    ctx.fillStyle = "#F2C12E";
    ctx.font = '700 34px "Atkinson Hyperlegible Next", sans-serif';
    ctx.fillText(p.stack.join(" · "), 96, 860);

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

  function desenharSlideCanvas(slide, idx, total, projetoNome) {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");

    const bg = slide.tema === "escuro" ? "#141210" : slide.tema === "claro" ? "#FFFFFF" : "#F2C12E";
    const fg = slide.tema === "escuro" ? "#FFFFFF" : "#141210";
    const badgeBg = slide.tema === "escuro" ? "#F2C12E" : "#141210";
    const badgeFg = slide.tema === "escuro" ? "#141210" : "#F2C12E";

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);
    ctx.strokeStyle = slide.tema === "escuro" ? "#F2C12E" : "#141210";
    ctx.lineWidth = 18;
    ctx.strokeRect(36, 36, 1008, 1278);

    // Topo
    ctx.font = '700 32px "Atkinson Hyperlegible Next", sans-serif';
    const ew = ctx.measureText(slide.etiqueta).width;
    ctx.fillStyle = badgeBg;
    ctx.fillRect(96, 104, ew + 48, 60);
    ctx.fillStyle = badgeFg;
    ctx.textBaseline = "middle";
    ctx.fillText(slide.etiqueta, 120, 134);

    ctx.fillStyle = fg;
    ctx.font = '800 48px "Big Shoulders Display", "Arial Narrow", sans-serif';
    ctx.textAlign = "right";
    ctx.fillText(`${String(idx + 1).padStart(2, "0")}/${String(total).padStart(2, "0")}`, 984, 134);
    ctx.textAlign = "left";

    // Título
    ctx.fillStyle = fg;
    ctx.font = '900 112px "Big Shoulders Display", "Arial Narrow", sans-serif';
    ctx.textBaseline = "top";
    let y = 270;
    quebrarLinhas(ctx, slide.titulo.toUpperCase(), 888).slice(0, 4).forEach((l) => {
      ctx.fillText(l, 96, y);
      y += 112;
    });

    // Corpo
    ctx.font = '400 42px "Atkinson Hyperlegible Next", sans-serif';
    let yc = Math.max(y + 48, 680);
    quebrarLinhas(ctx, slide.corpo, 888).slice(0, 7).forEach((l) => {
      if (l) ctx.fillText(l, 96, yc);
      yc += 58;
    });

    // Rodapé
    ctx.fillStyle = fg;
    ctx.fillRect(96, 1188, 888, 4);
    ctx.font = '700 32px "Atkinson Hyperlegible Next", sans-serif';
    ctx.fillText(projetoNome, 96, 1220);
    ctx.textAlign = "right";
    ctx.fillText("Henrique Magalhães", 984, 1220);

    return canvas;
  }

  function baixarSlidePNG(idx) {
    const p = projetoAtual();
    const s = estado.slides[idx];
    if (!s) return;
    const canvas = desenharSlideCanvas(s, idx, estado.slides.length, p.nome);
    const a = document.createElement("a");
    a.download = `carrossel-${p.id}-slide-${idx + 1}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
    mostrarAviso(`Slide ${idx + 1} baixado em PNG (1080×1350).`);
  }

  function baixarTodosSlides() {
    const p = projetoAtual();
    estado.slides.forEach((s, idx) => {
      setTimeout(() => {
        const canvas = desenharSlideCanvas(s, idx, estado.slides.length, p.nome);
        const a = document.createElement("a");
        a.download = `carrossel-${p.id}-slide-${idx + 1}.png`;
        a.href = canvas.toDataURL("image/png");
        a.click();
      }, idx * 140);
    });
    mostrarAviso(`Baixando os ${estado.slides.length} slides de ${p.nome} (1080×1350).`);
  }

  /* ---------- Copiar ---------- */
  async function copiarString(texto, msgSucesso) {
    if (!texto || !texto.trim()) {
      mostrarAviso("Não há conteúdo para copiar.");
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
      const tmp = document.createElement("textarea");
      tmp.value = texto;
      tmp.setAttribute("readonly", "");
      tmp.style.position = "fixed";
      tmp.style.opacity = "0";
      document.body.appendChild(tmp);
      tmp.select();
      try {
        ok = document.execCommand("copy");
      } catch (_) {
        ok = false;
      }
      tmp.remove();
    }
    mostrarAviso(ok ? msgSucesso : "Não consegui copiar automático. Selecione o texto e use Ctrl+C ou Cmd+C.");
  }

  function acaoPrincipal() {
    if (estado.modo === "linkedin") {
      copiarString(estado.textos.linkedin, "Texto do LinkedIn copiado.");
    } else if (estado.modo === "instagram") {
      copiarString(estado.textos.instagram, "Legenda do Instagram copiada.");
    } else if (estado.modo === "carrossel") {
      copiarString(textoCarrosselCompleto(), "Texto dos 6 slides copiado.");
    } else if (estado.modo === "video") {
      copiarString(textoRoteiroCompleto(), "Roteiro de vídeo copiado.");
    } else {
      copiarString(textoPlanoConversao(), "Plano de conversão copiado.");
    }
  }

  /* ---------- Rascunhos (localStorage) ---------- */
  function lerRascunhos() {
    try {
      const bruto = localStorage.getItem(STORAGE_RASCUNHOS);
      const arr = bruto ? JSON.parse(bruto) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function gravarRascunhos(lista) {
    try {
      localStorage.setItem(STORAGE_RASCUNHOS, JSON.stringify(lista.slice(0, MAX_RASCUNHOS)));
    } catch (_) {
      mostrarAviso("Não foi possível salvar no navegador.");
    }
    renderizarRascunhos();
  }

  function rotuloModo(m) {
    return { linkedin: "LinkedIn", instagram: "Instagram", carrossel: "Carrossel", video: "Vídeo", conversao: "Conversão" }[m] || m;
  }

  function salvarRascunho() {
    const p = projetoAtual();
    const conteudo = estado.modo === "linkedin" || estado.modo === "instagram"
      ? estado.textos[estado.modo]
      : estado.modo === "carrossel"
        ? textoCarrosselCompleto()
        : estado.modo === "video"
          ? textoRoteiroCompleto()
          : textoPlanoConversao();

    const lista = lerRascunhos();
    lista.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      projetoId: p.id,
      projetoNome: p.nome,
      modo: estado.modo,
      texto: conteudo,
      slides: estado.modo === "carrossel" ? JSON.parse(JSON.stringify(estado.slides)) : null,
      cenas: estado.modo === "video" ? JSON.parse(JSON.stringify(estado.cenas)) : null,
      criadoEm: Date.now()
    });
    gravarRascunhos(lista);
    mostrarAviso(`Rascunho salvo (${p.nome} · ${rotuloModo(estado.modo)}).`);
  }

  function abrirRascunho(item) {
    estado.projetoId = PROJETOS.some((p) => p.id === item.projetoId) ? item.projetoId : PROJETOS[0].id;
    estado.modo = item.modo || "linkedin";
    estado.filtro = "todos";
    const rTodos = document.querySelector('input[name="filtro"][value="todos"]');
    if (rTodos) rTodos.checked = true;

    regenerarTodos();
    if (item.modo === "linkedin" || item.modo === "instagram") {
      estado.textos[item.modo] = item.texto;
      estado.editado[item.modo] = true;
    } else if (item.modo === "carrossel" && Array.isArray(item.slides)) {
      estado.slides = item.slides;
      estado.slideIdx = 0;
      estado.editado.carrossel = true;
    } else if (item.modo === "video" && Array.isArray(item.cenas)) {
      estado.cenas = item.cenas;
      estado.cenaIdx = 0;
      estado.editado.video = true;
    }

    renderizarProjetos();
    atualizarTudo();
    if (el.rascunhosPopover.matches(":popover-open")) el.rascunhosPopover.hidePopover();
    mostrarAviso(`Rascunho aberto: ${item.projetoNome} (${rotuloModo(estado.modo)}).`);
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

      const tit = document.createElement("p");
      tit.className = "rascunho__titulo";
      tit.textContent = `${item.projetoNome} · ${rotuloModo(item.modo)}`;

      const data = document.createElement("span");
      data.className = "rascunho__data";
      data.textContent = fmtData.format(new Date(item.criadoEm));

      meta.append(tit, data);

      const trecho = document.createElement("p");
      trecho.className = "rascunho__trecho";
      trecho.textContent = item.texto;

      const acoes = document.createElement("div");
      acoes.className = "rascunho__acoes";

      const bAbrir = document.createElement("button");
      bAbrir.type = "button";
      bAbrir.className = "btn btn--linha btn--p";
      bAbrir.textContent = "Abrir";
      bAbrir.addEventListener("click", () => abrirRascunho(item));

      const bExcluir = document.createElement("button");
      bExcluir.type = "button";
      bExcluir.className = "btn btn--linha btn--p";
      bExcluir.textContent = "Excluir";
      bExcluir.addEventListener("click", () => excluirRascunho(item.id));

      acoes.append(bAbrir, bExcluir);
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

  /* ---------- URL ---------- */
  function lerURL() {
    const params = new URLSearchParams(window.location.search);
    const proj = params.get("projeto");
    const modo = params.get("modo");
    if (proj && PROJETOS.some((p) => p.id === proj)) estado.projetoId = proj;
    if (["linkedin", "instagram", "carrossel", "video", "conversao"].includes(modo)) estado.modo = modo;
  }

  function atualizarURL() {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("projeto", estado.projetoId);
      url.searchParams.set("modo", estado.modo);
      window.history.replaceState(null, "", url.toString());
    } catch (_) {
      // ignora em file://
    }
  }

  /* ---------- Eventos ---------- */
  function selecionarProjeto(id) {
    estado.projetoId = id;
    estado.variacao = 0;
    estado.slideIdx = 0;
    estado.cenaIdx = 0;
    estado.expandido.linkedin = false;
    estado.expandido.instagram = false;
    estado.editado = { linkedin: false, instagram: false, carrossel: false, video: false };
    regenerarTodos();
    atualizarTudo();
  }

  function aplicarOpcoes() {
    regenerarTodos();
    atualizarTudo();
  }

  document.querySelectorAll('input[name="filtro"]').forEach((r) => {
    r.addEventListener("change", () => {
      estado.filtro = r.value;
      const visiveis = estado.filtro === "todos" ? PROJETOS : PROJETOS.filter((p) => p.tipo === estado.filtro);
      if (visiveis.length && !visiveis.some((p) => p.id === estado.projetoId)) {
        selecionarProjeto(visiveis[0].id);
      }
      renderizarProjetos();
    });
  });

  el.abas.forEach((aba, idx) => {
    aba.addEventListener("click", () => {
      estado.modo = aba.dataset.modo;
      atualizarTudo();
    });
    aba.addEventListener("keydown", (ev) => {
      if (["ArrowRight", "ArrowLeft", "Home", "End"].includes(ev.key)) {
        ev.preventDefault();
        const prox = ev.key === "Home"
          ? 0
          : ev.key === "End"
            ? el.abas.length - 1
            : (idx + (ev.key === "ArrowRight" ? 1 : -1) + el.abas.length) % el.abas.length;
        el.abas[prox].focus();
        estado.modo = el.abas[prox].dataset.modo;
        atualizarTudo();
      }
    });
  });

  document.querySelectorAll('input[name="objetivo"]').forEach((r) => {
    r.addEventListener("change", () => {
      estado.objetivo = r.value;
      aplicarOpcoes();
    });
  });

  el.formula.addEventListener("change", () => {
    estado.formula = el.formula.value;
    aplicarOpcoes();
  });

  el.ctaModo.addEventListener("change", () => {
    estado.ctaModo = el.ctaModo.value;
    aplicarOpcoes();
  });

  el.tom.addEventListener("change", () => {
    estado.tom = el.tom.value;
    aplicarOpcoes();
  });

  el.detalhe.addEventListener("input", () => {
    estado.detalhe = el.detalhe.value;
    aplicarOpcoes();
  });

  el.linkModo.addEventListener("change", () => {
    if (estado.modo === "linkedin" || estado.modo === "instagram") {
      estado.linkModo[estado.modo] = el.linkModo.value;
      aplicarOpcoes();
    }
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
    if (estado.modo !== "linkedin" && estado.modo !== "instagram") return;
    estado.variacao = (estado.variacao + 1) % 3;
    estado.editado[estado.modo] = false;
    estado.textos[estado.modo] = montarPost(projetoAtual(), estado.modo);
    atualizarTudo();
  });

  el.btnAplicar.addEventListener("click", () => {
    if (estado.modo !== "linkedin" && estado.modo !== "instagram") return;
    estado.editado[estado.modo] = false;
    estado.textos[estado.modo] = montarPost(projetoAtual(), estado.modo);
    atualizarTudo();
    mostrarAviso("Texto refeito com as opções atuais.");
  });

  el.texto.addEventListener("input", () => {
    if (estado.modo !== "linkedin" && estado.modo !== "instagram") return;
    estado.textos[estado.modo] = el.texto.value;
    estado.editado[estado.modo] = true;
    el.avisoEdicao.hidden = false;
    atualizarReguaEPrevia(estado.modo);
  });

  el.liMais.addEventListener("click", () => {
    estado.expandido.linkedin = !estado.expandido.linkedin;
    atualizarReguaEPrevia("linkedin");
  });

  el.igMais.addEventListener("click", () => {
    estado.expandido.instagram = !estado.expandido.instagram;
    atualizarReguaEPrevia("instagram");
  });

  // Eventos Carrossel
  el.slideEtiqueta.addEventListener("input", () => {
    const s = estado.slides[estado.slideIdx];
    if (!s) return;
    s.etiqueta = el.slideEtiqueta.value;
    estado.editado.carrossel = true;
    renderizarCarrossel();
  });

  el.slideTitulo.addEventListener("input", () => {
    const s = estado.slides[estado.slideIdx];
    if (!s) return;
    s.titulo = el.slideTitulo.value;
    estado.editado.carrossel = true;
    renderizarCarrossel();
  });

  el.slideCorpo.addEventListener("input", () => {
    const s = estado.slides[estado.slideIdx];
    if (!s) return;
    s.corpo = el.slideCorpo.value;
    estado.editado.carrossel = true;
    renderizarCarrossel();
  });

  el.btnSlideAnt.addEventListener("click", () => {
    estado.slideIdx = (estado.slideIdx - 1 + estado.slides.length) % estado.slides.length;
    renderizarCarrossel();
  });

  el.btnSlideProx.addEventListener("click", () => {
    estado.slideIdx = (estado.slideIdx + 1) % estado.slides.length;
    renderizarCarrossel();
  });

  el.btnResetCarrossel.addEventListener("click", () => {
    estado.editado.carrossel = false;
    estado.slides = gerarSlides(projetoAtual());
    estado.slideIdx = 0;
    renderizarCarrossel();
    mostrarAviso("Slides refeitos com as opções atuais.");
  });

  // Eventos Vídeo
  document.querySelectorAll('input[name="duracao"]').forEach((r) => {
    r.addEventListener("change", () => {
      estado.duracao = r.value;
      estado.editado.video = false;
      estado.cenas = gerarCenas(projetoAtual());
      estado.cenaIdx = 0;
      atualizarTudo();
    });
  });

  el.btnCenaAnt.addEventListener("click", () => {
    estado.cenaIdx = (estado.cenaIdx - 1 + estado.cenas.length) % estado.cenas.length;
    renderizarVideo();
  });

  el.btnCenaProx.addEventListener("click", () => {
    estado.cenaIdx = (estado.cenaIdx + 1) % estado.cenas.length;
    renderizarVideo();
  });

  el.btnResetVideo.addEventListener("click", () => {
    estado.editado.video = false;
    estado.cenas = gerarCenas(projetoAtual());
    estado.cenaIdx = 0;
    renderizarVideo();
    mostrarAviso("Roteiro refeito com as opções atuais.");
  });

  // Ações
  el.btnPrincipal.addEventListener("click", acaoPrincipal);
  el.btnSalvar.addEventListener("click", salvarRascunho);
  el.btnBaixarCapa.addEventListener("click", baixarCapaPNG);
  el.btnBaixarSlide.addEventListener("click", () => baixarSlidePNG(estado.slideIdx));
  el.btnBaixarTodos.addEventListener("click", baixarTodosSlides);
  el.btnCopiarTudo.addEventListener("click", () => copiarString(textoPacoteCompleto(), "Pacote completo copiado (posts, carrossel, vídeo e conversão)."));
  el.btnPacote.addEventListener("click", () => copiarString(textoPacoteCompleto(), "Pacote completo copiado (posts, carrossel, vídeo e conversão)."));
  el.avisoDesfazer.addEventListener("click", desfazerExclusao);

  /* ---------- Inicialização ---------- */
  lerURL();
  renderizarGuiaReferencias();
  renderizarContagensFiltro();
  renderizarProjetos();
  regenerarTodos();
  renderizarRascunhos();
  atualizarTudo();
})();
