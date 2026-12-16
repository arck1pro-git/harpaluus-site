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
 *
 * Para tirar do ar de novo sem perder o código: renomear a pasta para
 * `_sorteio` (pasta com sublinhado é privada no App Router e não vira rota).
 */
export const metadata: Metadata = {
  title: "Sorteio",
  description: "Sorteio das pesquisas da Amaan Incorporadora.",
  robots: { index: false, follow: false },
};

export default function SorteioPage() {
  return <Roleta />;
}
