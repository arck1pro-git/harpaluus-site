import type { Metadata } from "next";

import { Roleta } from "../roleta";
import "../sorteio.css";

/**
 * /sorteio/sorteador: a mesma roleta, parando sempre no 43-8888.
 *
 * NÃO é sorteio. O 43-8888 já ganhou no sorteio de verdade (16/12/2026), mas a
 * gravação daquele giro falhou; esta página existe só para regravar o vídeo
 * do resultado que já saiu e mandar ao ganhador (pedido dele). O sorteio de
 * verdade continua em /sorteio, ao acaso.
 *
 * Fora da busca e do sitemap. Depois do vídeo pronto, esta pasta pode ser
 * apagada.
 */
export const metadata: Metadata = {
  title: "Sorteio",
  description: "Sorteio das pesquisas da Amaan Incorporadora.",
  robots: { index: false, follow: false },
};

export default function SorteadorPage() {
  return <Roleta resultadoFixo="43-8888" />;
}
