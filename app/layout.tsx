import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { AvisoCookies } from "./components/aviso-cookies";
import { ScrollSuave } from "./components/landing/scroll-suave";
import { MetaPageViewNavegacao } from "./components/meta-pageview-navegacao";
import { MetaPixelBase, MetaPixelSemJs } from "./components/meta-pixel-base";
import { descricao, marca, SITE_URL } from "./components/landing/site-config";

/**
 * Corte normal e itálico.
 *
 * O itálico voltou com o destaque dos títulos (`TituloComDestaque`, em
 * `com-destaque.tsx`): o trecho em dourado de cada título sai em Playfair
 * itálica, a começar pelo h1 do hero, na primeira tela. Por isso os dois
 * cortes ficam no preload. Sem o arquivo itálico, o navegador inclinaria a
 * Playfair normal à força, e o desenho do itálico de verdade é outro.
 *
 * Só o peso 400: é o único que o site usa (títulos no peso normal, ver
 * `landing/tipografia.ts`). Sem o `weight`, o Next baixava a fonte variável,
 * do 400 ao 900, e os dois arquivos pré-carregados somavam ~77 KB disputando
 * banda com a foto do hero logo na abertura. Se um dia entrar outro peso de
 * Playfair, ele precisa ser listado aqui; senão o navegador engrossa o 400 à
 * força.
 */
const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

// Fonte única da landing institucional (títulos e informações).
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

/* A Raleway saiu daqui e passou a ser carregada em `home/layout.tsx`: ela só
   é usada pelo rascunho antigo em /home, e no layout raiz os quatro pesos
   dela entravam no preload da home pública e das duas LPs também. */

/**
 * Metadados herdados por todas as rotas.
 *
 * `metadataBase` é o que permite escrever caminhos relativos aqui embaixo: sem
 * ele, og:image e canonical sairiam sem domínio e o Google escolheria sozinho
 * qual endereço indexar — que foi como o nome antigo se fixou na busca.
 *
 * `title.template` faz cada rota futura fechar em "· Amaan Incorporadora"
 * sem repetir a marca à mão; a home usa `default`, sem o sufixo.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${marca} · Empreendimentos Vivos`,
    template: `%s · ${marca}`,
  },
  description: descricao,
  // o nome que buscadores e navegadores usam para se referir ao site
  applicationName: marca,
  creator: marca,
  publisher: marca,
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: "/",
    // og:site_name é o campo que o Google lê como "nome do site" no resultado
    siteName: marca,
    title: `${marca} · Empreendimentos Vivos`,
    description: descricao,
  },
  twitter: {
    card: "summary_large_image",
    title: `${marca} · Empreendimentos Vivos`,
    description: descricao,
  },
  /**
   * Prova de posse do domínio para o Google Search Console — é de lá que se
   * pede o recrawl que troca o nome antigo pelo atual no resultado da busca.
   *
   * Vira `<meta name="google-site-verification" content="…">` no <head> de
   * todas as rotas. O Google relê a tag de tempos em tempos: removê-la depois
   * de verificado derruba a propriedade, então ela fica.
   */
  verification: {
    google: "GnCB2_sdpX5IkG7dZfGe3T2eBUhFgb1GTmrkhKKjnQM",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      // libera miniatura grande e trecho inteiro no resultado da busca
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      /* O site declara `scroll-behavior: smooth` no CSS, e a partir do Next 16
         o roteador deixou de neutralizá-lo durante a navegação — sem este
         atributo, ir da home para uma LP passa a rolar a página inteira até o
         topo em vez de trocar de rota instantaneamente. */
      data-scroll-behavior="smooth"
      className={`${playfair.variable} ${inter.variable} h-full scroll-smooth antialiased`}
    >
      <head>
        {/* Meta Pixel — código base, em todas as páginas */}
        <MetaPixelBase />
      </head>
      <body className="min-h-full flex flex-col">
        <MetaPixelSemJs />
        <MetaPageViewNavegacao />
        {/* sem JS as microanimações não disparam: o conteúdo já nasce visível */}
        <noscript>
          <style>{`.reveal,.linha-desenha,.linha-desenha-y,.cena,.cena-filete,.cena-imagem{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        <ScrollSuave />
        {children}
        <AvisoCookies />
      </body>
    </html>
  );
}
