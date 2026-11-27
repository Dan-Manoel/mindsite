export type BlogParagraphLink = {
  before: string;
  label: string;
  href: string;
  after: string;
};

export type BlogListItem = {
  title?: string;
  text?: string;
  subItems?: string[];
};

export type BlogContentImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
  tag?: string;
};

export type BlogContentBlock =
  | {
      type: "excerpt";
      lead: string;
      highlight?: string;
    }
  | {
      type: "paragraph";
      text?: string;
      leadStrong?: string;
      link?: BlogParagraphLink;
    }
  | {
      type: "heading";
      level: 3 | 4;
      id?: string;
      text: string;
    }
  | {
      type: "quote";
      lead: string;
      highlight?: string;
      cite: string;
    }
  | {
      type: "list";
      ordered?: boolean;
      items: BlogListItem[];
    }
  | {
      type: "image";
      images: BlogContentImage[];
    };

export type BlogTableOfContentsItem = {
  id: string;
  label: string;
};

export interface BlogAuthor {
  name: string;
  role: string;
  avatar: string;
  bio?: string;
  linkedin?: string;
  website?: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  breadcrumbTitle?: string;
  excerpt: string;
  category: string;
  tags: string[];
  publishedAt: string;
  publishedIso: string;
  readTime: string;
  author: BlogAuthor;
  coverImage: string;
  featuredImage?: string;
  previewImage?: string;
  featured?: boolean;
  toc?: BlogTableOfContentsItem[];
  content: BlogContentBlock[];
}

const DANILO_AUTHOR: BlogAuthor = {
  name: "Danilo Oliveira",
  role: "CEO e Arquiteto de Software da MindSite",
  avatar: "/img/avatars/300x300_ava-06.jpeg",
  bio: "Com vasta experiência mesclando código sólido e arquitetura de sistemas, Danilo constrói ecossistemas digitais escaláveis que impulsionam negócios. Quando não está no terminal, ele pesquisa infraestruturas modernas e compartilha insights sobre desenvolvimento de alta performance.",
  linkedin: "https://www.linkedin.com/in/danilo-ms-oliveira/",
  website: "https://www.mindsite.com.br",
};

export const blogPosts: BlogPost[] = [
  {
    slug: "do-inacessivel-ao-excesso-como-decidir-sobre-tecnologia",
    title:
      "Do inacessível ao excesso: como decidir sobre tecnologia na sua empresa sem cair em armadilhas",
    breadcrumbTitle: "Como decidir sobre tecnologia na sua empresa",
    excerpt:
      "Ter um site de alto nível, aplicativo ou sistema próprio deixou de ser privilégio de gigantes. O novo desafio do empreendedor não é o acesso — é saber decidir no meio do excesso sem investir errado nem ficar obsoleto.",
    category: "Estratégia Digital",
    tags: ["Tecnologia", "Gestão", "Decisão"],
    publishedAt: "26 de Novembro de 2026",
    publishedIso: "2026-11-26",
    readTime: "7 min",
    author: DANILO_AUTHOR,
    coverImage: "/img/services/pillar-03-saas.webp",
    featuredImage: "/img/services/pillar-03-saas.webp",
    previewImage: "/img/services/pillar-03-saas.webp",
    featured: true,
    toc: [
      { id: "chapter-01", label: "A Virada Silenciosa do Mercado" },
      { id: "chapter-02", label: "O Problema do Excesso e a Paralisia" },
      { id: "chapter-03", label: "O Medo Real de Errar e Ficar Obsoleto" },
      { id: "chapter-04", label: "Engenharia de Verdade vs. Improviso" },
      { id: "chapter-05", label: "Critérios Práticos para Decidir Bem" },
    ],
    content: [
      {
        type: "excerpt",
        lead: "Há poucos anos, ter um sistema sob medida, um aplicativo próprio ou um ecossistema web de altíssimo padrão era um jogo restrito a grandes bancos e multinacionais.",
        highlight:
          "Hoje, essa mesma tecnologia está ao alcance de pequenas empresas e até de empreendedores individuais — mas essa democratização trouxe um problema silencioso que tem travado negócios inteiros: o excesso.",
      },
      {
        type: "paragraph",
        text: "Quem empreende hoje vive sob um bombardeio diário. Toda semana surge uma nova sigla, uma ferramenta de inteligência artificial que promete revolucionar o mercado até sexta-feira e dezenas de ofertas prometendo sites, lojas e sistemas prontos em poucas horas. O resultado é paradoxal: nunca houve tanta tecnologia acessível, mas nunca foi tão difícil para o dono de uma empresa saber o que realmente vale o seu dinheiro.",
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-01",
        text: "A Virada Silenciosa do Mercado",
      },
      {
        type: "paragraph",
        text: "Para entender a pressão que o empreendedor sente hoje, basta olhar para trás. Antes da consolidação da computação em nuvem moderna e das stacks atuais de desenvolvimento, qualquer projeto digital personalizado exigia orçamentos milionários, servidores físicos complexos e anos de implementação. O pequeno e médio empresário simplesmente não entrava nessa mesa.",
      },
      {
        type: "paragraph",
        text: "Esse muro caiu. Hoje, uma operação enxuta consegue colocar no ar um site que carrega em menos de um segundo, uma loja virtual própria sem taxas abusivas por venda ou um software corporativo desenhado exatamente para a rotina da sua equipe — com um investimento viável até para quem está começando.",
      },
      {
        type: "quote",
        lead: "O gargalo das empresas deixou de ser o acesso à tecnologia.",
        highlight:
          "Hoje, o verdadeiro diferencial é ter discernimento para separar o que gera retorno real do que é apenas espuma de mercado.",
        cite: "/ Danilo Oliveira",
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-02",
        text: "O Problema do Excesso e a Paralisia",
      },
      {
        type: "paragraph",
        text: "A mudança aconteceu mais rápido do que a maioria dos gestores conseguiu absorver. Quando algo que sempre pareceu inalcançável de repente fica acessível — e cercado por centenas de opções concorrentes —, dois cenários extremos costumam acontecer dentro das empresas:",
      },
      {
        type: "list",
        ordered: true,
        items: [
          {
            title: "A paralisia por sobrecarga de informação",
            subItems: [
              "São tantas ferramentas, frameworks e promessas contraditórias que o empreendedor adia a decisão mês após mês.",
              "Enquanto isso, a operação continua presa em planilhas soltas, atendimento manual no WhatsApp e sites lentos que queimam verba de anúncio.",
            ],
          },
          {
            title: "A compra por impulso sem filtro técnico",
            subItems: [
              "Na pressa de não ficar para trás, o empresário contrata soluções feitas no improviso — atraído por preços irreais ou telas bonitas sem estrutura por trás.",
              "O custo aparece meses depois: o sistema não escala, trava quando o volume de clientes cresce ou exige ser refeito do zero.",
            ],
          },
        ],
      },
      {
        type: "image",
        images: [
          {
            src: "/img/services/pillar-01-sites.webp",
            alt: "Interface digital minimalista projetada para clareza e conversão",
            width: 1200,
            height: 980,
            tag: "Clareza de Arquitetura",
          },
        ],
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-03",
        text: "O Medo Real de Errar e Ficar Obsoleto",
      },
      {
        type: "paragraph",
        text: "Conversando diariamente com fundadores, diretores e pequenos empresários, percebo que o maior freio não é falta de vontade de inovar — é o medo legítimo de investir tempo e capital em uma tecnologia que fique ultrapassada em seis meses.",
      },
      {
        type: "paragraph",
        leadStrong: "A verdade sobre obsolescência.",
        text: "O que envelhece rápido são ferramentas da moda, gambiarras sem documentação e plataformas fechadas que prendem seus dados. Fundamentos sólidos — banco de dados bem modelado, código limpo, APIs padronizadas e boas práticas de segurança — atravessam anos e absorvem novas tecnologias (como IA e automações) sem precisar jogar o projeto no lixo.",
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-04",
        text: "Engenharia de Verdade vs. Improviso",
      },
      {
        type: "paragraph",
        text: "Quem já operou tanto em projetos de grandes corporações quanto na realidade enxuta de pequenas empresas sabe reconhecer rápido a diferença entre uma solução construída para durar e uma casca frágil. Tecnologia séria não se mede pela quantidade de siglas bonitas na proposta, mas por perguntas objetivas:",
      },
      {
        type: "list",
        ordered: false,
        items: [
          {
            title: "Segurança e controle de acesso:",
            text: "Os dados da sua empresa e dos seus clientes estão protegidos com permissões claras para cada perfil de usuário?",
          },
          {
            title: "Velocidade e experiência real:",
            text: "A solução funciona com fluidez no celular 4G do seu cliente ou só parece bonita no computador de quem vendeu?",
          },
          {
            title: "Capacidade de evolução:",
            text: "Se o seu faturamento dobrar no próximo ano, a base atual suporta novos módulos e integrações ou vai exigir começar tudo de novo?",
          },
          {
            title: "Autonomia operacional:",
            text: "A tecnologia realmente reduz retrabalho da sua equipe ou criou mais uma tarefa manual para gerenciar?",
          },
        ],
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-05",
        text: "Critérios Práticos para Decidir Bem",
      },
      {
        type: "paragraph",
        text: "Você não precisa virar programador para tomar boas decisões de tecnologia na sua empresa. Precisa apenas inverter a ordem: parar de escolher a ferramenta primeiro e começar pelo problema de negócio.",
      },
      {
        type: "list",
        ordered: true,
        items: [
          {
            title: "Mapeie o gargalo antes da ferramenta:",
            text: "Defina claramente se hoje você precisa gerar mais vendas (site/landing page), escalar pedidos (e-commerce) ou organizar a operação (sistema sob medida).",
          },
          {
            title: "Comece enxuto, mas sobre uma base sólida:",
            text: "É totalmente possível começar com um investimento controlado e evoluir por fases — desde que a fundação técnica seja profissional desde o primeiro dia.",
          },
          {
            title: "Fuja dos dois extremos do mercado:",
            text: "Desconfie tanto de quem promete sistemas empresariais completos por preço de lanche quanto de quem complica o simples para inflar orçamento.",
          },
          {
            title: "Busque parceria técnica, não só entrega de tela:",
            text: "Um bom parceiro de engenharia traduz tecnologia para a língua do seu negócio, diz 'não' para o que você não precisa agora e garante sustentação depois do lançamento.",
          },
        ],
      },
      {
        type: "paragraph",
        text: "A democratização da tecnologia é uma das maiores oportunidades da história para quem empreende. Quando você troca o ruído do excesso por decisões maduras e bem fundamentadas, a tecnologia deixa de ser fonte de ansiedade e passa a ser o ativo mais rentável da sua empresa.",
      },
    ],
  },
  {
    slug: "minha-jornada-arquitetura-software-era-ia",
    title: "Minha jornada na arquitetura de software na era da IA",
    breadcrumbTitle: "Minha jornada com IA no desenvolvimento",
    excerpt:
      "Como integrei a inteligência artificial à engenharia de software para acelerar ecossistemas web e SaaS de alta performance sem abrir mão de segurança e arquitetura sólida.",
    category: "Engenharia & IA",
    tags: ["Gemini", "IA", "Engenharia"],
    publishedAt: "06 de Janeiro de 2026",
    publishedIso: "2026-01-06",
    readTime: "5 min",
    author: DANILO_AUTHOR,
    coverImage: "/img/blog/article/1920x1200_ar-01.webp",
    featuredImage: "/img/blog/1400x900_pf-01.webp",
    previewImage: "/img/blog/300x300_rp-02.webp",
    featured: false,
    toc: [
      { id: "chapter-01", label: "O Experimento Começa" },
      { id: "chapter-02", label: "O que Aprendi" },
      { id: "chapter-03", label: "Como Usei a IA no Meu Fluxo de Trabalho" },
      { id: "chapter-04", label: "Os Desafios" },
      { id: "chapter-05", label: "Por que Continuarei Usando IA" },
      { id: "chapter-06", label: "Considerações Finais" },
    ],
    content: [
      {
        type: "excerpt",
        lead: "Como desenvolvedor e arquiteto de software, sempre fui fascinado pela interseção entre lógica estrutural e eficiência de código.",
        highlight:
          "Recentemente, decidi integrar a inteligência artificial (IA) na minha stack para ver como ela poderia otimizar a criação de ecossistemas web e SaaS de alta performance.",
      },
      {
        type: "paragraph",
        text: "A ideia de programar lado a lado com uma IA parecia promissora, mas gerava dúvidas. Será que um modelo de linguagem poderia realmente auxiliar na produção de arquiteturas complexas sem comprometer a segurança e as melhores práticas? Com pragmatismo, parti para explorar as capacidades dessas ferramentas no meu fluxo de CI/CD e estruturação de código.",
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-01",
        text: "O Experimento Começa",
      },
      {
        type: "paragraph",
        text: "A premissa era clara: ferramentas de IA como o Google Gemini poderiam se tornar engenheiros auxiliares valiosos no meu repositório? Queria testar se essa tecnologia poderia me ajudar a produzir lógicas de backend e componentes React com mais velocidade, mantendo a qualidade exigida em infraestruturas modernas.",
      },
      {
        type: "quote",
        lead: "A IA não substituiu minha lógica de programação.",
        highlight:
          "Ela a otimizou, eliminando horas de digitação e permitindo focar na arquitetura.",
        cite: "/ Danilo Oliveira",
      },
      {
        type: "paragraph",
        text: "No início, fazer engenharia de prompt foi como debugar uma nova linguagem. Experimentar contextos e restrições foi uma mistura de tentativa e erro. O que mais me surpreendeu foi como a IA conseguia complementar meu fluxo, transformando ideias abstratas de banco de dados em schemas estruturados em segundos.",
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-02",
        text: "O que Aprendi",
      },
      {
        type: "paragraph",
        text: "Aqui estão as três principais descobertas que fiz durante esse processo de desenvolvimento:",
      },
      {
        type: "list",
        ordered: true,
        items: [
          {
            title: "A IA refatora com velocidade",
            subItems: [
              "Ela converte códigos legados em sintaxe moderna quase instantaneamente.",
              "É uma ferramenta excelente para escrever testes unitários.",
            ],
          },
          {
            title: "Alucinações de Código acontecem",
            subItems: [
              "A IA pode inventar bibliotecas ou métodos que não existem.",
              "A revisão humana estrita (code review) é inegociável antes de qualquer deploy.",
            ],
          },
          {
            title: "Arquitetura ainda é humana",
            subItems: [
              "A IA escreve a função, mas quem decide onde ela roda (Edge, Server, Client) é você.",
              "Decisões de segurança de infraestrutura requerem discernimento humano.",
            ],
          },
        ],
      },
      {
        type: "image",
        images: [
          {
            src: "/img/blog/article/1920x1280_img-01.webp",
            alt: "Código assistido por IA em arquitetura de software",
            width: 1920,
            height: 1280,
            tag: "Código assistido por IA",
          },
        ],
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-03",
        text: "Como Usei a IA no Meu Fluxo de Trabalho",
      },
      {
        type: "paragraph",
        text: "A IA não assumiu a engenharia do projeto — ela se integrou ao meu terminal. Veja como:",
      },
      {
        type: "heading",
        level: 4,
        text: "Brainstorming de Estruturas",
      },
      {
        type: "paragraph",
        text: "Utilizo a IA para mapear relacionamentos em bancos de dados relacionais e modelar APIs RESTful ou GraphQL. Isso economiza horas de planejamento inicial no desenvolvimento de um SaaS.",
      },
      {
        type: "heading",
        level: 4,
        text: "Geração de Código Boilerplate",
      },
      {
        type: "paragraph",
        text: "A IA ajuda na criação de blocos de código repetitivos (como tipagens TypeScript extensas ou configurações de formulários) que levariam horas de digitação, deixando apenas as decisões de arquitetura e lógica de negócios para eu decidir.",
      },
      {
        type: "heading",
        level: 4,
        text: "Segurança e Infraestrutura",
      },
      {
        type: "paragraph",
        text: "Ao configurar integrações de autenticação e comunicação com servidores, uso a IA como um revisor secundário para identificar possíveis gargalos de vulnerabilidade antes de enviar o código para produção.",
      },
      {
        type: "image",
        images: [
          {
            src: "/img/blog/article/1200x1200_img-01.webp",
            alt: "Deploy estruturado de aplicações web",
            width: 1200,
            height: 1200,
            tag: "Deploy Estruturado",
          },
          {
            src: "/img/blog/article/1200x1200_img-02.webp",
            alt: "Lógica algorítmica e engenharia de software",
            width: 1200,
            height: 1200,
            tag: "Lógica Algorítmica",
          },
        ],
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-04",
        text: "Os Desafios",
      },
      {
        type: "paragraph",
        leadStrong: "Perda de Contexto.",
        text: "Em bases de código muito grandes, a IA pode perder o fio da meada e sugerir lógicas que quebram outros componentes do sistema.",
      },
      {
        type: "paragraph",
        leadStrong: "Dependências Obsoletas.",
        text: "Às vezes, a sugestão de código inclui pacotes npm descontinuados ou métodos desatualizados.",
      },
      {
        type: "paragraph",
        leadStrong: "Otimização Cega.",
        text: "A ferramenta prioriza o funcionamento em detrimento da performance de renderização se você não for perfeitamente claro no prompt.",
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-05",
        text: "Por que Continuarei Usando IA",
      },
      {
        type: "paragraph",
        link: {
          before: "Ferramentas como o ",
          label: "Google Gemini",
          href: "https://gemini.google.com/",
          after: " não substituem desenvolvedores seniores. Em vez disso, elas:",
        },
      },
      {
        type: "list",
        ordered: false,
        items: [
          {
            text: "Aceleram a resolução de bugs complexos fornecendo perspectivas diferentes;",
          },
          {
            text: "Ajudam a automatizar a escrita de documentação técnica;",
          },
          {
            text: "Permitem escalar o desenvolvimento de produtos, entregando mais valor em menos sprints.",
          },
        ],
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-06",
        text: "Considerações Finais",
      },
      {
        type: "paragraph",
        text: "A IA na engenharia de software não é o fim da programação — é a evolução das nossas ferramentas. Se você desenvolve e quer integrar IA na sua stack, aqui está meu conselho:",
      },
      {
        type: "list",
        ordered: false,
        items: [
          {
            title: "Seja Específico:",
            text: "Bons prompts geram bom código. Defina a stack (ex: Next.js App Router, Tailwind) na solicitação;",
          },
          {
            title: "Revise Tudo:",
            text: "Nunca faça commit de um código gerado por IA que você não entenda completamente;",
          },
          {
            title: "Foque na Arquitetura:",
            text: "Deixe a máquina digitar a sintaxe. Gaste seu tempo projetando sistemas robustos e seguros.",
          },
        ],
      },
    ],
  },
  {
    slug: "inovacoes-frontend-jornadas-usuario",
    title: "Inovações de frontend e jornadas de usuário",
    breadcrumbTitle: "Inovações de frontend e jornadas de usuário",
    excerpt:
      "Descubra como a arquitetura de renderização, React Server Components e o ecossistema Next.js estão redefinindo a verdadeira experiência do usuário na web moderna.",
    category: "Desenvolvimento",
    tags: ["UI/UX", "Desenvolvimento", "Next.js"],
    publishedAt: "02 de Fevereiro de 2026",
    publishedIso: "2026-02-02",
    readTime: "6 min",
    author: DANILO_AUTHOR,
    coverImage: "/img/blog/pr-01.webp",
    featuredImage: "/img/blog/pr-01.webp",
    previewImage: "/img/blog/preview/500x500_pr01.webp",
    featured: false,
    toc: [
      { id: "chapter-01", label: "A Arquitetura como Alicerce da Jornada" },
      { id: "chapter-02", label: "React Server Components (RSC)" },
      { id: "chapter-03", label: "Estado Global vs. Estado de URL" },
      { id: "chapter-04", label: "Animações e a Ilusão de Zero Latência" },
      { id: "chapter-05", label: "Engenharia a favor do Usuário" },
    ],
    content: [
      {
        type: "excerpt",
        lead: "A jornada do usuário em aplicações web modernas deixou de ser apenas um fluxo de telas desenhadas no Figma.",
        highlight:
          "Hoje, a verdadeira experiência do usuário é definida na arquitetura de renderização, na latência de rede e na eficiência do código servido no client-side.",
      },
      {
        type: "paragraph",
        text: "O design visual é apenas a camada externa de uma infraestrutura robusta. Como arquitetos de software, nosso papel é garantir que a transição entre estados, a hidratação do DOM e a comunicação com o banco de dados (como o Supabase) ocorram de forma invisível. Neste artigo, exploro como as inovações no ecossistema React e Next.js estão redefinindo o que chamamos de UI/UX.",
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-01",
        text: "A Arquitetura como Alicerce da Jornada",
      },
      {
        type: "paragraph",
        text: "Durante anos, Single Page Applications (SPAs) dominaram o mercado entregando navegação fluida ao custo de bundles JavaScript massivos, prejudicando o First Contentful Paint (FCP) e o SEO. Com a adoção do App Router no Next.js, deslocamos o peso da lógica para o servidor (Edge ou Node), garantindo que o navegador receba HTML pré-renderizado. Isso não é apenas uma melhoria de Core Web Vitals; é UX na sua forma mais técnica.",
      },
      {
        type: "quote",
        lead: "A melhor interface é aquela que o usuário não precisa esperar para usar.",
        highlight: "Performance técnica é a métrica definitiva de UI/UX.",
        cite: "/ Danilo Oliveira",
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-02",
        text: "React Server Components (RSC)",
      },
      {
        type: "paragraph",
        text: "A introdução dos RSCs mudou o paradigma de hidratação. Ao renderizar componentes estáticos exclusivamente no servidor, enviamos zero JavaScript para o cliente nessas seções.",
      },
      {
        type: "list",
        ordered: false,
        items: [
          {
            title: "Busca de Dados Nativa:",
            text: "Requisições ao Supabase ocorrem diretamente no backend, eliminando spinners de carregamento em cascata (waterfall requests).",
          },
          {
            title: "Segurança Embutida:",
            text: "Lógicas de negócios e chaves de API nunca tocam o navegador.",
          },
          {
            title: "Redução de Payload:",
            text: "Bibliotecas de formatação pesadas (como processamento de datas ou markdown) permanecem no servidor.",
          },
        ],
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-03",
        text: "Estado Global vs. Estado de URL",
      },
      {
        type: "paragraph",
        text: "Uma jornada de usuário fragmentada ocorre quando o estado da aplicação se perde ao recarregar a página ou compartilhar um link. A inovação atual reside em abandonar gerenciadores de estado globais pesados (como Redux) para dados transitórios, preferindo o Estado de URL via Search Parameters.",
      },
      {
        type: "paragraph",
        text: "Ao sincronizar filtros, modais e paginações diretamente na URL de forma assíncrona, não apenas permitimos o compartilhamento exato de telas, como preparamos a arquitetura para interceptações de rotas e Server Actions, mantendo o fluxo do usuário perfeitamente previsível.",
      },
      {
        type: "image",
        images: [
          {
            src: "/img/blog/1920x1200_pf-01.webp",
            alt: "Arquitetura de rotas modernas e fluxo de dados",
            width: 1920,
            height: 1200,
            tag: "Arquitetura de Rotas Modernas",
          },
        ],
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-04",
        text: "Animações e a Ilusão de Zero Latência",
      },
      {
        type: "paragraph",
        text: "Em ecossistemas digitais, milissegundos importam. O uso de bibliotecas de motion (como GSAP ou Framer Motion) deve ir além do apelo estético. Transições de página, carregamento otimista (Optimistic UI) em Server Actions e feedback visual imediato mascaram a latência de rede. O usuário percebe a aplicação como instantânea, mesmo enquanto o banco de dados valida operações no background.",
      },
      {
        type: "heading",
        level: 3,
        id: "chapter-05",
        text: "Engenharia a favor do Usuário",
      },
      {
        type: "paragraph",
        text: "A interface do usuário é o produto de decisões arquitetônicas. Para construir jornadas excepcionais, devemos parar de enxergar o frontend como apenas HTML/CSS e tratá-lo como engenharia de sistemas.",
      },
      {
        type: "list",
        ordered: true,
        items: [
          {
            text: "Privilegie renderização no servidor (SSR/RSC) sempre que possível.",
          },
          {
            text: "Trate a URL como a única fonte de verdade para o estado da navegação.",
          },
          {
            text: "Utilize UI otimista para interações de banco de dados, garantindo respostas instantâneas na tela.",
          },
        ],
      },
    ],
  },
];

export const PRIMARY_BLOG_SLUG = "minha-jornada-arquitetura-software-era-ia";

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return blogPosts.find((post) => post.slug === slug);
}

export function getFeaturedBlogPost(posts: BlogPost[] = blogPosts): BlogPost | undefined {
  return posts.find((post) => post.featured) ?? posts[0];
}

export function getRelatedBlogPosts(currentSlug: string, limit = 3): BlogPost[] {
  return blogPosts.filter((post) => post.slug !== currentSlug).slice(0, limit);
}

export function getAdjacentBlogPosts(currentSlug: string): {
  prev: BlogPost | null;
  next: BlogPost | null;
} {
  const index = blogPosts.findIndex((post) => post.slug === currentSlug);
  if (index === -1 || blogPosts.length <= 1) {
    return { prev: null, next: null };
  }
  return {
    prev: index > 0 ? blogPosts[index - 1] : null,
    next: index < blogPosts.length - 1 ? blogPosts[index + 1] : null,
  };
}

export function getBlogCategories(
  posts: BlogPost[] = blogPosts,
): Array<{ name: string; count: number }> {
  const counts = new Map<string, number>();
  for (const post of posts) {
    counts.set(post.category, (counts.get(post.category) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
}
