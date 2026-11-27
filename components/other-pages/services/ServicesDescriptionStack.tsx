"use client";

import Image from "next/image";
import TextScramble from "@/components/animations/TextScramble";
import CommonServicesStack, {
  ServicesStackSlot,
} from "@/components/animations/CommonServicesStack";

const IMG_W = 1200;
const IMG_H = 1300;

type ServiceStackCardItem = {
  subtitle: string;
  title: string;
  tagCols: [string[], string[]];
  image: string;
  imageAlt: string;
  paragraphs: [string, string];
};

const MINDSITE_SERVICE_CARDS: ServiceStackCardItem[] = [
  {
    subtitle: "01 / PRESENÇA & TRÁFEGO",
    title: "Sites & Landing Pages",
    tagCols: [
      [
        "SITES INSTITUCIONAIS",
        "LANDING PAGES GOOGLE ADS",
        "NEXT.JS & VERCEL EDGE",
        "SEO TÉCNICO AVANÇADO",
      ],
      [
        "CARREGAMENTO SUB-1S",
        "DESIGN MOBILE-FIRST",
        "CONVERSÃO WHATSAPP",
        "MODELOS OU SOB MEDIDA",
      ],
    ],
    image: "/img/services/pillar-01-sites.webp",
    imageAlt: "MindSite - Sites e Landing Pages de Alta Conversão",
    paragraphs: [
      "Construímos sites institucionais e landing pages de alta conversão projetados para transformar visitantes em clientes reais. Em vez de plataformas lentas e cheias de plugins pesados, desenvolvemos com Next.js e hospedagem em rede global Vercel — na prática, seu site abre em menos de 1 segundo no celular, melhora sua nota de qualidade no Google Ads (barateando o custo por clique) e rankeia melhor nas buscas orgânicas.",
      "Você escolhe o melhor caminho para o seu momento: adaptar um modelo validado da nossa vitrine para ir ao ar mais rápido, ou criar uma estrutura 100% exclusiva alinhada à identidade da sua marca.",
    ],
  },
  {
    subtitle: "02 / VENDAS ONLINE",
    title: "Lojas Virtuais (E-commerce)",
    tagCols: [
      [
        "E-COMMERCE SOB MEDIDA",
        "CHECKOUT PIX & CARTÃO",
        "CÁLCULO DE FRETE",
        "INFINITEPAY & STRIPE",
      ],
      [
        "PAINEL DE PEDIDOS",
        "CATÁLOGO DINÂMICO",
        "ZERO TAXA POR VENDA",
        "SEO PARA PRODUTOS",
      ],
    ],
    image: "/img/services/pillar-02-ecommerce.webp",
    imageAlt: "MindSite - Lojas Virtuais e E-commerce Sob Medida",
    paragraphs: [
      "Criamos lojas virtuais próprias onde você tem controle total sobre o visual da sua marca, a experiência de compra e a sua margem de lucro — sem pagar comissões abusivas sobre cada venda. Implementamos checkout transparente com Pix instantâneo e cartão de crédito, cálculo automático de frete, catálogo inteligente com filtros e gestão simplificada de produtos e pedidos.",
      "Toda a jornada é pensada para o comprador no smartphone, reduzindo o abandono de carrinho e preparando sua operação para receber campanhas de tráfego pago com rastreamento completo de conversões.",
    ],
  },
  {
    subtitle: "03 / OPERAÇÃO & ESCALA",
    title: "Sistemas Web & SaaS",
    tagCols: [
      [
        "SISTEMAS SOB MEDIDA",
        "PORTAIS DE CLIENTES",
        "DASHBOARDS FINANCEIROS",
        "BANCO SUPABASE / POSTGRESQL",
      ],
      [
        "ÁREA LOGADA & PERMISSÕES",
        "FATURAMENTO AUTOMÁTICO",
        "CHAMADOS & SLA",
        "SEGURANÇA & LGPD",
      ],
    ],
    image: "/img/services/pillar-03-saas.webp",
    imageAlt: "MindSite - Sistemas Web, Portais de Clientes e SaaS",
    paragraphs: [
      "Substitua planilhas espalhadas, controles manuais e softwares engessados por um sistema web construído exatamente para a rotina da sua empresa. Utilizamos banco de dados PostgreSQL no Supabase, TypeScript e arquitetura em nuvem para entregar portais de clientes, painéis administrativos, dashboards financeiros, emissão automatizada de faturas e fluxos de aprovação sob medida.",
      "O resultado é uma operação centralizada, segura, adequada às boas práticas de privacidade (LGPD) e pronta para crescer junto com a sua carteira de clientes sem travar.",
    ],
  },
  {
    subtitle: "04 / CONEXÃO & CONTINUIDADE",
    title: "Aplicativos, Integrações & Sustentação",
    tagCols: [
      [
        "AUTOMAÇÃO WHATSAPP",
        "APIS & WEBHOOKS",
        "CRMS & ERPS",
        "ASSINATURA DIGITAL",
      ],
      [
        "AUTOMAÇÕES N8N & IA",
        "E-MAILS CORPORATIVOS",
        "PORTAL EXCLUSIVO",
        "PLANOS DE SUSTENTAÇÃO",
      ],
    ],
    image: "/img/services/pillar-04-integracoes.webp",
    imageAlt: "MindSite - Aplicativos, Integrações, Automações IA e Sustentação",
    paragraphs: [
      "Conectamos seu site ou sistema às ferramentas que fazem o seu negócio girar: WhatsApp, CRMs, ERPs, gateways de pagamento, e-mails transacionais, assinatura digital de contratos e automações inteligentes com N8N e Inteligência Artificial — eliminando retrabalho da sua equipe.",
      "E você não fica sozinho depois do lançamento: nossos planos de sustentação mensal (a partir de R$ 100/mês) garantem hospedagem de alta disponibilidade, e-mails profissionais no seu domínio e acesso ao Portal do Cliente MindSite para abrir chamados com prazo claro e acompanhar tudo em um só lugar.",
    ],
  },
];

function Tag({ children }: { children: string }) {
  return (
    <TextScramble className="tag tag-s-mobile mxd-scramble">
      {children}
    </TextScramble>
  );
}

function ServiceCard({
  card,
  index,
}: {
  card: ServiceStackCardItem;
  index: number;
}) {
  const [colA, colB] = card.tagCols;

  return (
    <ServicesStackSlot part="card" index={index}>
      <div className="mxd-stack-services__card">
        <ServicesStackSlot part="wrapper" index={index}>
          <div className="services-card__wrapper">
            <div className="services-card__content">
              <div className="services-card__info">
                <div className="services-card__subtitle">
                  <Tag>{card.subtitle}</Tag>
                </div>
                <div className="services-card__title">
                  <ServicesStackSlot part="title" index={index}>
                    <h2 className="services-card__title-text">{card.title}</h2>
                  </ServicesStackSlot>
                </div>
                <ServicesStackSlot part="tags" index={index}>
                  <div className="services-card__tags">
                    <div className="tags-column">
                      {colA.map((t) => (
                        <Tag key={t}>{t}</Tag>
                      ))}
                    </div>
                    <div className="tags-column">
                      {colB.map((t) => (
                        <Tag key={t}>{t}</Tag>
                      ))}
                    </div>
                  </div>
                </ServicesStackSlot>
              </div>
              <ServicesStackSlot part="descr" index={index}>
                <div className="services-card__descr mxd-services-card__descr">
                  <p>{card.paragraphs[0]}</p>
                  <p>{card.paragraphs[1]}</p>
                </div>
              </ServicesStackSlot>
            </div>
            <ServicesStackSlot part="image" index={index}>
              <div className="services-card__image">
                <Image
                  src={card.image}
                  width={IMG_W}
                  height={IMG_H}
                  alt={card.imageAlt}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: "center",
                  }}
                />
                <div className="services-card__cover" />
              </div>
            </ServicesStackSlot>
          </div>
        </ServicesStackSlot>
      </div>
    </ServicesStackSlot>
  );
}

export default function ServicesDescriptionStack() {
  return (
    <div id="services" className="mxd-section mxd-services-page-stack">
      <div className="mxd-container fullwidth-container">
        <div className="mxd-block">
          <CommonServicesStack className="mxd-stack-services">
            {MINDSITE_SERVICE_CARDS.map((card, index) => (
              <ServiceCard key={card.subtitle} card={card} index={index} />
            ))}
          </CommonServicesStack>
        </div>
      </div>
    </div>
  );
}
