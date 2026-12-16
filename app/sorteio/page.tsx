import type { Metadata } from "next";

import { Roleta } from "./roleta";
import "./sorteio.css";

/**
 * /sorteio: roleta para sortear ao vivo os códigos (DDD + 4 últimos do
 * WhatsApp) de quem respondeu as pesquisas da Amaan, pensada para passar num
 * telão (tem tela cheia e funciona na barra de espaço).
 *
 * É ferramenta de evento, não página de marketing: fica fora da busca e do
 * sitemap.
 */
export const metadata: Metadata = {
  title: "Sorteio",
  description: "Sorteio das pesquisas da Amaan Incorporadora.",
  robots: { index: false, follow: false },
};

export default function SorteioPage() {
  return <Roleta />;
}
