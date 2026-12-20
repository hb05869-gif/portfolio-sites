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

  const RITMOS_CARROSSEL = {
    lambe: ["gema", "claro", "escuro", "papel", "gema", "azul"],
    editorial: ["claro", "papel", "gema", "claro", "escuro", "azul"],
    tinta: ["escuro", "gema", "escuro", "claro", "gema", "escuro"]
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
    ritmoCarrossel: "lambe",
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
    slideNota: document.getElementById("slide-nota"),
    slideChecagens: document.getElementById("slide-checagens"),
    btnResetCarrossel: document.getElementById("btn-reset-carrossel"),
    gradePopover: document.getElementById("grade-carrossel"),
    gradeSlides: document.getElementById("grade-slides"),
    btnGradeBaixar: document.getElementById("btn-grade-baixar"),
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

  /* ---------- 2. Gerador de Carrossel Prime (6 slides 4:5 com desenho próprio) ---------- */
  function temasDoRitmo() {
    return RITMOS_CARROSSEL[estado.ritmoCarrossel] || RITMOS_CARROSSEL.lambe;
  }

  function aplicarRitmoNosSlides() {
    const temas = temasDoRitmo();
    estado.slides.forEach((s, i) => {
      s.tema = temas[i] || "gema";
    });
  }

  function gerarSlides(p) {
    const detalhe = estado.detalhe.trim();
    const temas = temasDoRitmo();
    const ctaCurto = estado.ctaModo === "comentario"
      ? `COMENTA “${p.palavraChave}”`
      : estado.ctaModo === "link"
        ? "TESTA NO PORTFÓLIO"
        : `DIRECT: “${p.palavraChave}”`;

    const tituloCapa = estado.formula === "erros"
      ? `3 ERROS EM ${p.nome.toUpperCase()}`
      : estado.formula === "antes-depois"
        ? `${p.nome.toUpperCase()}: ANTES E DEPOIS`
        : p.nome.toUpperCase();

    const corpoErro = estado.formula === "erros"
      ? p.errosLista.map((item, i) => `${i + 1}. ${item}`).join("\n")
      : `1. ${p.erroComum}\n2. ${p.errosLista[1] || p.consequencia}\n3. ${p.errosLista[2] || "Perder tempo com improviso no dia a dia."}`;

    return [
      {
        papel: "capa",
        etiqueta: TIPO_ROTULO[p.tipo].toUpperCase(),
        titulo: tituloCapa,
        corpo: p.dor,
        nota: "100% no navegador · pronto para uso",
        tema: temas[0]
      },
      {
        papel: "dor",
        etiqueta: "A DOR REAL",
        titulo: "POR QUE ISSO TRAVA A ROTINA",
        corpo: p.consequencia,
        nota: `Para: ${p.publico}`,
        tema: temas[1]
      },
      {
        papel: "erro",
        etiqueta: "ERRO COMUM",
        titulo: "ONDE A MAIORIA TROPEÇA",
        corpo: corpoErro,
        nota: "Evite esses 3 pontos antes de fechar cliente",
        tema: temas[2]
      },
      {
        papel: "solucao",
        etiqueta: "NA PRÁTICA",
        titulo: `COMO O ${p.nome.toUpperCase()} RESOLVE`,
        corpo: detalhe || p.resumo,
        nota: p.stack.join(" · "),
        tema: temas[3]
      },
      {
        papel: "antes-depois",
        etiqueta: "ANTES × DEPOIS",
        titulo: "O QUE MUDA NA HORA DE ATENDER",
        corpo: `Antes: ${p.antes}\nDepois: ${p.depois}`,
        nota: "Menos improviso, mais clareza no celular",
        tema: temas[4]
      },
      {
        papel: "cta",
        etiqueta: "PRÓXIMO PASSO",
        titulo: "QUER ISSO NO SEU NEGÓCIO?",
        corpo: fraseOferta(p),
        nota: ctaCurto,
        tema: temas[5]
      }
    ];
  }

  function textoCarrosselCompleto() {
    const p = projetoAtual();
    const linhas = [`CARROSSEL — ${p.nome.toUpperCase()} (${estado.slides.length} slides · 1080×1350)`];
    estado.slides.forEach((s, i) => {
      const notaTxt = s.nota ? `\nDestaque: ${s.nota}` : "";
      linhas.push(`\n--- Slide ${i + 1} (${s.etiqueta}) ---\n${s.titulo}\n${s.corpo}${notaTxt}`);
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

  /* ---------- Renderização: Carrossel Prime ---------- */
  function parseAntesDepois(texto) {
    const m = String(texto).match(/Antes:\s*([\s\S]*?)(?:\n+\s*Depois:\s*([\s\S]*))?$/i);
    if (!m) return null;
    const antes = (m[1] || "").trim();
    const depois = (m[2] || "").trim();
    if (!antes && !depois) return null;
    return { antes, depois };
  }

  function parseItensNumerados(texto) {
    const linhas = String(texto)
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (linhas.length >= 2 && linhas.every((l) => /^\d+[\.\)]\s+/.test(l))) {
      return linhas.map((l) => l.replace(/^\d+[\.\)]\s+/, "").trim());
    }
    return null;
  }

  function montarPalcoSlide(alvo, s, idx, total, p) {
    const papel = s.papel || ["capa", "dor", "erro", "solucao", "antes-depois", "cta"][idx] || "capa";
    const numStr = `${String(idx + 1).padStart(2, "0")}/${String(total).padStart(2, "0")}`;
    const temaCls = `slide-palco--${s.tema || "gema"}`;
    const faixaCls = papel === "dor"
      ? (s.tema === "gema" ? " slide-palco--faixa-azul" : " slide-palco--faixa-gema")
      : "";

    alvo.className = `slide-palco ${temaCls}${faixaCls}`;
    alvo.textContent = "";
    alvo.setAttribute("aria-label", `Slide ${idx + 1} de ${total}: ${s.titulo}. ${s.corpo}`);

    // Numeral gigante de impressão
    const marcaNum = document.createElement("span");
    marcaNum.className = "slide-palco__marca-num";
    marcaNum.setAttribute("aria-hidden", "true");
    marcaNum.textContent = String(idx + 1).padStart(2, "0");
    alvo.appendChild(marcaNum);

    // Topo
    const topo = document.createElement("div");
    topo.className = "slide-palco__topo";

    const etiq = document.createElement("span");
    etiq.className = `slide-palco__etiqueta${papel === "erro" ? " slide-palco__etiqueta--erro" : ""}`;
    etiq.textContent = papel === "erro" ? `✕ ${s.etiqueta}` : s.etiqueta;

    const num = document.createElement("span");
    num.className = "slide-palco__num";
    num.textContent = numStr;

    topo.append(etiq, num);
    alvo.appendChild(topo);

    // Miolo por papel
    const miolo = document.createElement("div");
    miolo.className = "slide-palco__miolo";

    const tit = document.createElement("p");
    tit.className = `slide-palco__titulo${papel === "capa" ? " slide-palco__titulo--capa" : ""}`;
    tit.textContent = s.titulo;

    if (papel === "capa") {
      miolo.appendChild(tit);
      const caixa = document.createElement("div");
      caixa.className = `slide-palco__caixa${s.tema === "escuro" ? " slide-palco__caixa--escura" : ""}`;
      const corpo = document.createElement("p");
      corpo.className = "slide-palco__corpo";
      corpo.textContent = s.corpo;
      caixa.appendChild(corpo);
      miolo.appendChild(caixa);
      if (s.nota) {
        const nota = document.createElement("p");
        nota.className = "slide-palco__nota";
        nota.textContent = s.nota;
        miolo.appendChild(nota);
      }
    } else if (papel === "dor") {
      miolo.appendChild(tit);
      const caixa = document.createElement("div");
      caixa.className = `slide-palco__caixa${s.tema === "claro" ? " slide-palco__caixa--papel" : s.tema === "escuro" ? " slide-palco__caixa--escura" : ""}`;
      const corpo = document.createElement("p");
      corpo.className = "slide-palco__corpo";
      corpo.textContent = s.corpo;
      caixa.appendChild(corpo);
      miolo.appendChild(caixa);
      if (s.nota) {
        const nota = document.createElement("p");
        nota.className = "slide-palco__nota";
        nota.textContent = s.nota;
        miolo.appendChild(nota);
      }
    } else if (papel === "erro") {
      miolo.appendChild(tit);
      const itens = parseItensNumerados(s.corpo);
      if (itens) {
        const ul = document.createElement("ul");
        ul.className = "slide-palco__lista";
        itens.slice(0, 3).forEach((txt, i) => {
          const li = document.createElement("li");
          const badge = document.createElement("span");
          badge.className = "slide-palco__idx";
          badge.textContent = `0${i + 1}`;
          const spanTxt = document.createElement("span");
          spanTxt.textContent = txt;
          li.append(badge, spanTxt);
          ul.appendChild(li);
        });
        miolo.appendChild(ul);
      } else {
        const caixa = document.createElement("div");
        caixa.className = `slide-palco__caixa${s.tema === "escuro" ? " slide-palco__caixa--escura" : ""}`;
        const corpo = document.createElement("p");
        corpo.className = "slide-palco__corpo";
        corpo.textContent = s.corpo;
        caixa.appendChild(corpo);
        miolo.appendChild(caixa);
      }
      if (s.nota) {
        const nota = document.createElement("p");
        nota.className = "slide-palco__nota";
        nota.textContent = s.nota;
        miolo.appendChild(nota);
      }
    } else if (papel === "solucao") {
      const janela = document.createElement("div");
      janela.className = "slide-palco__janela";

      const barra = document.createElement("div");
      barra.className = "slide-palco__janela-barra";
      const barraNome = document.createElement("span");
      barraNome.textContent = p.nome;
      const barraTag = document.createElement("span");
      barraTag.textContent = "100% NO NAVEGADOR";
      barra.append(barraNome, barraTag);

      const jCorpo = document.createElement("div");
      jCorpo.className = "slide-palco__janela-corpo";
      jCorpo.appendChild(tit);

      const corpo = document.createElement("p");
      corpo.className = "slide-palco__corpo";
      corpo.textContent = s.corpo;
      jCorpo.appendChild(corpo);

      const stackTxt = s.nota || p.stack.join(" · ");
      const chipsWrap = document.createElement("div");
      chipsWrap.className = "slide-palco__chips";
      stackTxt.split(/\s*[·,]\s*/).filter(Boolean).slice(0, 5).forEach((item) => {
        const chip = document.createElement("span");
        chip.textContent = item;
        chipsWrap.appendChild(chip);
      });
      jCorpo.appendChild(chipsWrap);

      janela.append(barra, jCorpo);
      miolo.appendChild(janela);
    } else if (papel === "antes-depois") {
      miolo.appendChild(tit);
      const split = parseAntesDepois(s.corpo);
      if (split) {
        const wrap = document.createElement("div");
        wrap.className = "slide-palco__split";

        const bAntes = document.createElement("div");
        bAntes.className = "slide-palco__bloco slide-palco__bloco--antes";
        const sAntes = document.createElement("span");
        sAntes.className = "slide-palco__selo-split";
        sAntes.textContent = "ANTES";
        const tAntes = document.createElement("p");
        tAntes.className = "slide-palco__corpo";
        tAntes.textContent = split.antes;
        bAntes.append(sAntes, tAntes);

        const seta = document.createElement("span");
        seta.className = "slide-palco__seta-meio";
        seta.setAttribute("aria-hidden", "true");
        seta.textContent = "↓";

        const bDepois = document.createElement("div");
        bDepois.className = "slide-palco__bloco slide-palco__bloco--depois";
        const sDepois = document.createElement("span");
        sDepois.className = "slide-palco__selo-split";
        sDepois.textContent = "DEPOIS";
        const tDepois = document.createElement("p");
        tDepois.className = "slide-palco__corpo";
        tDepois.textContent = split.depois || s.nota || "";
        bDepois.append(sDepois, tDepois);

        wrap.append(bAntes, seta, bDepois);
        miolo.appendChild(wrap);
      } else {
        const caixa = document.createElement("div");
        caixa.className = "slide-palco__caixa";
        const corpo = document.createElement("p");
        corpo.className = "slide-palco__corpo";
        corpo.textContent = s.corpo;
        caixa.appendChild(corpo);
        miolo.appendChild(caixa);
      }
    } else {
      // cta
      miolo.appendChild(tit);
      const corpo = document.createElement("p");
      corpo.className = "slide-palco__corpo";
      corpo.textContent = s.corpo;
      miolo.appendChild(corpo);

      const ctaCard = document.createElement("div");
      ctaCard.className = "slide-palco__cta-card";
      const ctaRot = document.createElement("span");
      ctaRot.className = "slide-palco__cta-rotulo";
      ctaRot.textContent = "Faça agora";
      const ctaChave = document.createElement("span");
      ctaChave.className = "slide-palco__cta-chave";
      ctaChave.textContent = s.nota || `DIRECT: “${p.palavraChave}”`;
      ctaCard.append(ctaRot, ctaChave);
      miolo.appendChild(ctaCard);
    }

    alvo.appendChild(miolo);

    // Rodapé com barra de progresso de 6 traços
    const rodWrap = document.createElement("div");
    rodWrap.className = "slide-palco__rodape-wrap";

    const prog = document.createElement("div");
    prog.className = "slide-palco__progresso";
    prog.setAttribute("aria-hidden", "true");
    for (let i = 0; i < total; i += 1) {
      const traco = document.createElement("span");
      if (i <= idx) traco.className = "ativo";
      prog.appendChild(traco);
    }

    const rod = document.createElement("div");
    rod.className = "slide-palco__rodape";
    const autor = document.createElement("span");
    autor.textContent = `${p.nome} · Henrique Magalhães`;
    const acao = document.createElement("span");
    acao.className = "slide-palco__arrasta";
    acao.textContent = idx < total - 1 ? "ARRASTA →" : "SALVA ESSE POST";

    rod.append(autor, acao);
    rodWrap.append(prog, rod);
    alvo.appendChild(rodWrap);
  }

  function renderizarGradeSlides() {
    const p = projetoAtual();
    el.gradeSlides.textContent = "";
    estado.slides.forEach((sl, i) => {
      const item = document.createElement("div");
      item.className = "grade-item";

      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.className = "grade-item__btn";
      const palcoMini = document.createElement("div");
      montarPalcoSlide(palcoMini, sl, i, estado.slides.length, p);
      btnEditar.appendChild(palcoMini);
      btnEditar.addEventListener("click", () => {
        estado.slideIdx = i;
        renderizarCarrossel();
        if (el.gradePopover.matches(":popover-open")) el.gradePopover.hidePopover();
        el.slideTitulo.focus();
      });

      const rod = document.createElement("div");
      rod.className = "grade-item__rodape";
      const lbl = document.createElement("span");
      lbl.className = "slide-editor__cont";
      lbl.textContent = `Slide ${i + 1} · ${sl.etiqueta}`;
      const btnBaixar = document.createElement("button");
      btnBaixar.type = "button";
      btnBaixar.className = "btn btn--linha btn--p";
      btnBaixar.textContent = "Baixar PNG";
      btnBaixar.addEventListener("click", () => baixarSlidePNG(i));

      rod.append(lbl, btnBaixar);
      item.append(btnEditar, rod);
      el.gradeSlides.appendChild(item);
    });
  }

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

      const topo = document.createElement("span");
      topo.className = "slide-pill__topo";
      const num = document.createElement("span");
      num.textContent = `0${i + 1}`;
      const cor = document.createElement("span");
      cor.className = `slide-pill__cor slide-pill__cor--${sl.tema || "gema"}`;
      cor.setAttribute("aria-hidden", "true");
      topo.append(num, cor);

      const nome = document.createElement("span");
      nome.className = "slide-pill__nome";
      nome.textContent = sl.etiqueta;

      btn.append(topo, nome);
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
    if (el.slideNota.value !== (s.nota || "")) el.slideNota.value = s.nota || "";

    const totalChars = s.titulo.length + s.corpo.length;
    el.slideCont.textContent = `${fmtNum.format(totalChars)} caracteres`;

    el.slideChecagens.textContent = "";
    const checks = [
      s.titulo.length <= 44
        ? { tipo: "ok", texto: `Título ok (${s.titulo.length}/44)` }
        : { tipo: "aviso", texto: `Título longo (${s.titulo.length}/44)` },
      s.corpo.length <= 160
        ? { tipo: "ok", texto: `Leitura limpa no celular (${s.corpo.length}/160)` }
        : { tipo: "aviso", texto: `Texto denso pro slide (${s.corpo.length}/160)` }
    ];
    checks.forEach((c) => {
      const li = document.createElement("li");
      li.className = `checagem checagem--${c.tipo}`;
      li.textContent = c.texto;
      el.slideChecagens.appendChild(li);
    });

    montarPalcoSlide(el.slidePalco, s, idx, estado.slides.length, p);
    el.palcoPos.textContent = `${idx + 1} / ${estado.slides.length}`;
    renderizarGradeSlides();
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

  function roundRectFill(ctx, x, y, w, h, r, fill, stroke, lineW) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineW || 4;
      ctx.stroke();
    }
  }

  function desenharSlideCanvas(slide, idx, total, projeto) {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");

    const tema = slide.tema || "gema";
    const papel = slide.papel || ["capa", "dor", "erro", "solucao", "antes-depois", "cta"][idx] || "capa";

    const PAL = {
      gema: { bg: "#F2C12E", fg: "#141210", badgeBg: "#141210", badgeFg: "#F2C12E", boxBg: "#FFFFFF", boxFg: "#141210", boxBorder: "#141210" },
      claro: { bg: "#FFFFFF", fg: "#141210", badgeBg: "#141210", badgeFg: "#F2C12E", boxBg: "#EEF1F6", boxFg: "#141210", boxBorder: "#141210" },
      papel: { bg: "#EEF1F6", fg: "#141210", badgeBg: "#141210", badgeFg: "#F2C12E", boxBg: "#FFFFFF", boxFg: "#141210", boxBorder: "#141210" },
      escuro: { bg: "#141210", fg: "#FFFFFF", badgeBg: "#F2C12E", badgeFg: "#141210", boxBg: "rgba(255,255,255,0.08)", boxFg: "#FFFFFF", boxBorder: "#F2C12E" },
      azul: { bg: "#1842B8", fg: "#FFFFFF", badgeBg: "#F2C12E", badgeFg: "#141210", boxBg: "#FFFFFF", boxFg: "#141210", boxBorder: "#141210" }
    }[tema] || { bg: "#F2C12E", fg: "#141210", badgeBg: "#141210", badgeFg: "#F2C12E", boxBg: "#FFFFFF", boxFg: "#141210", boxBorder: "#141210" };

    // Fundo
    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Faixa lateral (lâmina 2)
    const ox = papel === "dor" ? 104 : 76;
    const larguraMiolo = 1080 - ox - 76;
    if (papel === "dor") {
      ctx.fillStyle = tema === "gema" ? "#1842B8" : "#F2C12E";
      ctx.fillRect(0, 0, 34, 1350);
      ctx.fillStyle = "#141210";
      ctx.fillRect(34, 0, 4, 1350);
    }

    // Cantoneiras tipográficas de gráfica
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = PAL.fg;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(28, 72); ctx.lineTo(28, 28); ctx.lineTo(72, 28);
    ctx.moveTo(1008, 1322); ctx.lineTo(1052, 1322); ctx.lineTo(1052, 1278);
    ctx.stroke();
    ctx.restore();

    // Numeral gigante marca d'água (abaixo do badge 01/06 para respirar limpo)
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = PAL.fg;
    ctx.font = '900 250px "Big Shoulders Display", "Arial Narrow", sans-serif';
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.fillText(String(idx + 1).padStart(2, "0"), 1004, 138);
    ctx.restore();

    // Topo: etiqueta + 01/06
    const etiqTxt = papel === "erro" ? `✕ ${slide.etiqueta}` : slide.etiqueta;
    ctx.font = '700 30px "Atkinson Hyperlegible Next", sans-serif';
    const ew = ctx.measureText(etiqTxt).width;
    const eBg = papel === "erro" ? "#FFFFFF" : PAL.badgeBg;
    const eFg = papel === "erro" ? "#B91C1C" : PAL.badgeFg;
    roundRectFill(ctx, ox, 76, ew + 44, 58, 4, eBg, papel === "erro" ? "#B91C1C" : null, 4);
    ctx.fillStyle = eFg;
    ctx.textBaseline = "middle";
    ctx.fillText(etiqTxt, ox + 22, 105);

    const numTxt = `${String(idx + 1).padStart(2, "0")}/${String(total).padStart(2, "0")}`;
    ctx.font = '800 40px "Big Shoulders Display", "Arial Narrow", sans-serif';
    const nw = ctx.measureText(numTxt).width;
    roundRectFill(ctx, 1080 - 76 - nw - 32, 78, nw + 32, 54, 4, null, PAL.fg, 3);
    ctx.fillStyle = PAL.fg;
    ctx.textAlign = "right";
    ctx.fillText(numTxt, 1080 - 76 - 16, 105);
    ctx.textAlign = "left";

    // Miolo por papel
    let y = 210;
    ctx.textBaseline = "top";

    if (papel === "capa") {
      ctx.fillStyle = PAL.fg;
      ctx.font = '900 120px "Big Shoulders Display", "Arial Narrow", sans-serif';
      const lTit = quebrarLinhas(ctx, slide.titulo.toUpperCase(), larguraMiolo).slice(0, 4);
      lTit.forEach((l) => {
        ctx.fillText(l, ox, y);
        y += 118;
      });
      y += 14;
      ctx.fillRect(ox, y, larguraMiolo, 8);
      y += 38;

      ctx.font = '400 38px "Atkinson Hyperlegible Next", sans-serif';
      const lCorpo = quebrarLinhas(ctx, slide.corpo, larguraMiolo - 64).slice(0, 5);
      const boxH = Math.max(160, lCorpo.length * 52 + 64);
      roundRectFill(ctx, ox, y, larguraMiolo, boxH, 8, PAL.boxBg, PAL.boxBorder, 4);
      ctx.fillStyle = PAL.boxFg;
      let yc = y + 32;
      lCorpo.forEach((l) => {
        if (l) ctx.fillText(l, ox + 32, yc);
        yc += 52;
      });
      y += boxH + 34;

      if (slide.nota && y < 1100) {
        ctx.fillStyle = PAL.fg;
        ctx.fillRect(ox, y, 8, 46);
        ctx.font = '700 32px "Atkinson Hyperlegible Next", sans-serif';
        ctx.fillText(slide.nota, ox + 26, y + 6);
      }
    } else if (papel === "dor") {
      ctx.fillStyle = PAL.fg;
      ctx.font = '900 104px "Big Shoulders Display", "Arial Narrow", sans-serif';
      quebrarLinhas(ctx, slide.titulo.toUpperCase(), larguraMiolo).slice(0, 3).forEach((l) => {
        ctx.fillText(l, ox, y);
        y += 102;
      });
      y += 28;

      ctx.font = '400 38px "Atkinson Hyperlegible Next", sans-serif';
      const lCorpo = quebrarLinhas(ctx, slide.corpo, larguraMiolo - 64).slice(0, 6);
      const boxH = Math.max(160, lCorpo.length * 54 + 64);
      roundRectFill(ctx, ox, y, larguraMiolo, boxH, 8, PAL.boxBg, PAL.boxBorder, 4);
      ctx.fillStyle = PAL.boxFg;
      let yc = y + 32;
      lCorpo.forEach((l) => {
        if (l) ctx.fillText(l, ox + 32, yc);
        yc += 54;
      });
      y += boxH + 34;

      if (slide.nota && y < 1120) {
        ctx.fillStyle = PAL.fg;
        ctx.fillRect(ox, y, 8, 76);
        ctx.font = '700 30px "Atkinson Hyperlegible Next", sans-serif';
        quebrarLinhas(ctx, slide.nota, larguraMiolo - 32).slice(0, 2).forEach((l, li) => {
          ctx.fillText(l, ox + 26, y + li * 40);
        });
      }
    } else if (papel === "erro") {
      ctx.fillStyle = PAL.fg;
      ctx.font = '900 100px "Big Shoulders Display", "Arial Narrow", sans-serif';
      quebrarLinhas(ctx, slide.titulo.toUpperCase(), larguraMiolo).slice(0, 3).forEach((l) => {
        ctx.fillText(l, ox, y);
        y += 98;
      });
      y += 28;

      const itens = parseItensNumerados(slide.corpo);
      if (itens) {
        itens.slice(0, 3).forEach((txt, i) => {
          ctx.font = '400 32px "Atkinson Hyperlegible Next", sans-serif';
          const linhasIt = quebrarLinhas(ctx, txt, larguraMiolo - 130).slice(0, 3);
          const itemH = Math.max(106, linhasIt.length * 44 + 42);
          roundRectFill(ctx, ox, y, larguraMiolo, itemH, 6, PAL.boxBg, PAL.boxBorder, 3);
          roundRectFill(ctx, ox + 22, y + 22, 54, 54, 4, "#F2C12E", null, 0);
          ctx.fillStyle = "#141210";
          ctx.font = '800 34px "Big Shoulders Display", "Arial Narrow", sans-serif';
          ctx.textAlign = "center";
          ctx.fillText(`0${i + 1}`, ox + 49, y + 32);
          ctx.textAlign = "left";

          ctx.fillStyle = PAL.fg;
          ctx.font = '400 32px "Atkinson Hyperlegible Next", sans-serif';
          linhasIt.forEach((l, li) => {
            ctx.fillText(l, ox + 96, y + 24 + li * 44);
          });
          y += itemH + 20;
        });
      } else {
        ctx.font = '400 38px "Atkinson Hyperlegible Next", sans-serif';
        const lCorpo = quebrarLinhas(ctx, slide.corpo, larguraMiolo - 64).slice(0, 6);
        const boxH = Math.max(180, lCorpo.length * 54 + 64);
        roundRectFill(ctx, ox, y, larguraMiolo, boxH, 8, PAL.boxBg, PAL.boxBorder, 4);
        ctx.fillStyle = PAL.boxFg;
        lCorpo.forEach((l, li) => {
          if (l) ctx.fillText(l, ox + 32, y + 32 + li * 54);
        });
        y += boxH + 28;
      }

      if (slide.nota && y < 1140) {
        ctx.fillStyle = PAL.fg;
        ctx.fillRect(ox, y + 4, 8, 42);
        ctx.font = '700 28px "Atkinson Hyperlegible Next", sans-serif';
        ctx.fillText(slide.nota, ox + 26, y + 8);
      }
    } else if (papel === "solucao") {
      const janY = 210;
      const janH = 880;
      roundRectFill(ctx, ox, janY, larguraMiolo, janH, 10, "#FFFFFF", "#141210", 5);
      // Barra azul da janela
      roundRectFill(ctx, ox, janY, larguraMiolo, 82, 10, "#1842B8", "#141210", 5);
      ctx.fillStyle = "#1842B8";
      ctx.fillRect(ox + 3, janY + 50, larguraMiolo - 6, 32);
      ctx.fillStyle = "#141210";
      ctx.fillRect(ox, janY + 80, larguraMiolo, 4);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = '700 30px "Atkinson Hyperlegible Next", sans-serif';
      ctx.textBaseline = "middle";
      ctx.fillText(projeto.nome, ox + 32, janY + 41);
      ctx.textAlign = "right";
      ctx.fillText("100% NO NAVEGADOR", ox + larguraMiolo - 32, janY + 41);
      ctx.textAlign = "left";
      ctx.textBaseline = "top";

      let jy = janY + 132;
      ctx.fillStyle = "#141210";
      ctx.font = '900 96px "Big Shoulders Display", "Arial Narrow", sans-serif';
      quebrarLinhas(ctx, slide.titulo.toUpperCase(), larguraMiolo - 72).slice(0, 3).forEach((l) => {
        ctx.fillText(l, ox + 36, jy);
        jy += 94;
      });
      jy += 26;

      ctx.font = '400 37px "Atkinson Hyperlegible Next", sans-serif';
      quebrarLinhas(ctx, slide.corpo, larguraMiolo - 72).slice(0, 6).forEach((l) => {
        if (l) ctx.fillText(l, ox + 36, jy);
        jy += 52;
      });

      // Chips da stack na base da janela
      const stackTxt = slide.nota || projeto.stack.join(" · ");
      const chips = stackTxt.split(/\s*[·,]\s*/).filter(Boolean).slice(0, 5);
      let cx = ox + 36;
      const cy = janY + janH - 94;
      ctx.font = '700 28px "Atkinson Hyperlegible Next", sans-serif';
      chips.forEach((chip) => {
        const cw = ctx.measureText(chip).width + 36;
        if (cx + cw < ox + larguraMiolo - 30) {
          roundRectFill(ctx, cx, cy, cw, 52, 4, "#141210", null, 0);
          ctx.fillStyle = "#F2C12E";
          ctx.textBaseline = "middle";
          ctx.fillText(chip, cx + 18, cy + 26);
          cx += cw + 14;
        }
      });
      ctx.textBaseline = "top";
    } else if (papel === "antes-depois") {
      ctx.fillStyle = PAL.fg;
      ctx.font = '900 96px "Big Shoulders Display", "Arial Narrow", sans-serif';
      quebrarLinhas(ctx, slide.titulo.toUpperCase(), larguraMiolo).slice(0, 3).forEach((l) => {
        ctx.fillText(l, ox, y);
        y += 94;
      });
      y += 28;

      const split = parseAntesDepois(slide.corpo);
      if (split) {
        const drawSplitBox = (rotulo, textoBox, bgBox, seloBg, seloFg, boxY) => {
          ctx.font = '400 34px "Atkinson Hyperlegible Next", sans-serif';
          const linhasB = quebrarLinhas(ctx, textoBox, larguraMiolo - 64).slice(0, 4);
          const hB = Math.max(190, linhasB.length * 48 + 108);
          roundRectFill(ctx, ox, boxY, larguraMiolo, hB, 8, bgBox, "#141210", 4);
          ctx.font = '700 26px "Atkinson Hyperlegible Next", sans-serif';
          const sw = ctx.measureText(rotulo).width + 34;
          roundRectFill(ctx, ox + 28, boxY + 24, sw, 46, 4, seloBg, null, 0);
          ctx.fillStyle = seloFg;
          ctx.textBaseline = "middle";
          ctx.fillText(rotulo, ox + 45, boxY + 47);
          ctx.textBaseline = "top";
          ctx.fillStyle = "#141210";
          ctx.font = '400 34px "Atkinson Hyperlegible Next", sans-serif';
          linhasB.forEach((l, li) => {
            ctx.fillText(l, ox + 28, boxY + 90 + li * 48);
          });
          return boxY + hB;
        };

        const fimAntes = drawSplitBox("ANTES", split.antes, "#EEF1F6", "#141210", "#FFFFFF", y);
        // Seta circular no centro
        ctx.beginPath();
        ctx.arc(540, fimAntes + 34, 30, 0, Math.PI * 2);
        ctx.fillStyle = "#141210";
        ctx.fill();
        ctx.fillStyle = "#F2C12E";
        ctx.font = '700 34px "Atkinson Hyperlegible Next", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("↓", 540, fimAntes + 34);
        ctx.textAlign = "left";
        ctx.textBaseline = "top";

        drawSplitBox("DEPOIS", split.depois || slide.nota || "", "#F2C12E", "#1842B8", "#FFFFFF", fimAntes + 68);
      } else {
        ctx.font = '400 38px "Atkinson Hyperlegible Next", sans-serif';
        const lCorpo = quebrarLinhas(ctx, slide.corpo, larguraMiolo - 64).slice(0, 6);
        const boxH = Math.max(180, lCorpo.length * 54 + 64);
        roundRectFill(ctx, ox, y, larguraMiolo, boxH, 8, PAL.boxBg, PAL.boxBorder, 4);
        ctx.fillStyle = PAL.boxFg;
        lCorpo.forEach((l, li) => {
          if (l) ctx.fillText(l, ox + 32, y + 32 + li * 54);
        });
      }
    } else {
      // cta
      ctx.fillStyle = PAL.fg;
      ctx.font = '900 110px "Big Shoulders Display", "Arial Narrow", sans-serif';
      quebrarLinhas(ctx, slide.titulo.toUpperCase(), larguraMiolo).slice(0, 3).forEach((l) => {
        ctx.fillText(l, ox, y);
        y += 108;
      });
      y += 28;

      ctx.font = '400 38px "Atkinson Hyperlegible Next", sans-serif';
      quebrarLinhas(ctx, slide.corpo, larguraMiolo).slice(0, 5).forEach((l) => {
        if (l) ctx.fillText(l, ox, y);
        y += 54;
      });

      const ctaY = Math.max(y + 40, 820);
      roundRectFill(ctx, ox, ctaY, larguraMiolo, 210, 8, "#F2C12E", "#141210", 5);
      ctx.fillStyle = "#141210";
      ctx.font = '700 28px "Atkinson Hyperlegible Next", sans-serif';
      ctx.fillText("FAÇA AGORA", ox + 36, ctaY + 32);
      ctx.font = '900 72px "Big Shoulders Display", "Arial Narrow", sans-serif';
      const ctaTxt = slide.nota || `DIRECT: “${projeto.palavraChave}”`;
      quebrarLinhas(ctx, ctaTxt.toUpperCase(), larguraMiolo - 72).slice(0, 2).forEach((l, li) => {
        ctx.fillText(l, ox + 36, ctaY + 78 + li * 66);
      });
    }

    // Rodapé com barra de progresso de 6 segmentos
    const progW = (larguraMiolo - 5 * 14) / 6;
    for (let i = 0; i < total; i += 1) {
      ctx.save();
      ctx.globalAlpha = i <= idx ? 1 : 0.24;
      ctx.fillStyle = PAL.fg;
      ctx.fillRect(ox + i * (progW + 14), 1192, progW, 10);
      ctx.restore();
    }

    ctx.fillStyle = PAL.fg;
    ctx.font = '700 30px "Atkinson Hyperlegible Next", sans-serif';
    ctx.textBaseline = "middle";
    ctx.fillText(`${projeto.nome} · Henrique Magalhães`, ox, 1252);

    const arrastaTxt = idx < total - 1 ? "ARRASTA →" : "SALVA ESSE POST";
    ctx.font = '700 28px "Atkinson Hyperlegible Next", sans-serif';
    const aw = ctx.measureText(arrastaTxt).width + 36;
    roundRectFill(ctx, 1080 - 76 - aw, 1226, aw, 52, 4, PAL.badgeBg, null, 0);
    ctx.fillStyle = PAL.badgeFg;
    ctx.textAlign = "right";
    ctx.fillText(arrastaTxt, 1080 - 76 - 18, 1252);

    return canvas;
  }

  async function baixarSlidePNG(idx) {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const p = projetoAtual();
    const s = estado.slides[idx];
    if (!s) return;
    const canvas = desenharSlideCanvas(s, idx, estado.slides.length, p);
    const a = document.createElement("a");
    a.download = `carrossel-${p.id}-slide-${idx + 1}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
    mostrarAviso(`Slide ${idx + 1} baixado em PNG (1080×1350).`);
  }

  async function baixarTodosSlides() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const p = projetoAtual();
    estado.slides.forEach((s, idx) => {
      setTimeout(() => {
        const canvas = desenharSlideCanvas(s, idx, estado.slides.length, p);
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
  document.querySelectorAll('input[name="ritmo-carrossel"]').forEach((r) => {
    r.addEventListener("change", () => {
      estado.ritmoCarrossel = r.value;
      aplicarRitmoNosSlides();
      renderizarCarrossel();
    });
  });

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

  el.slideNota.addEventListener("input", () => {
    const s = estado.slides[estado.slideIdx];
    if (!s) return;
    s.nota = el.slideNota.value;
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

  el.btnGradeBaixar.addEventListener("click", baixarTodosSlides);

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
