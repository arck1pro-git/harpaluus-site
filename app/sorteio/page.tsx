import type { Metadata } from "next";

import { Roleta } from "./roleta";
import "./sorteio.css";

/**
 * /sorteio: roleta para sortear um número de 0 a 10 ao vivo, pensada para
 * passar num telão (tem tela cheia e funciona na barra de espaço).
 *
 * É ferramenta de evento, não página de marketing: fica fora da busca e do
 * sitemap.
 */
export const metadata: Metadata = {
  title: "Sorteio",
  description: "Sorteio de números de 0 a 10 da Amaan Incorporadora.",
  robots: { index: false, follow: false },
};

export default function SorteioPage() {
  return <Roleta />;
}
