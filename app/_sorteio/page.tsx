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
 * FORA DO AR: a pasta se chama `_sorteio`, e pasta com sublinhado na frente
 * é privada no App Router — o Next não gera rota para ela, então /sorteio dá
 * 404. O código fica guardado para o próximo sorteio: para voltar a abrir, é
 * só renomear a pasta de volta para `sorteio`.
 */
export const metadata: Metadata = {
  title: "Sorteio",
  description: "Sorteio das pesquisas da Amaan Incorporadora.",
  robots: { index: false, follow: false },
};

export default function SorteioPage() {
  return <Roleta />;
}
