/**
 * Regras do sorteio, sem nada de tela: quem concorre, quantos saem, o sorteio
 * em si e o roteiro de códigos que pisca na roleta até parar no resultado.
 *
 * 2026-12-16: deixou de ser número de 0 a 10 e passou a sortear os códigos das
 * pesquisas (`participantes.ts`), 2 ganhadores, sem repetir e sem mostrar
 * quantos participam (pedido dele).
 */
import { PARTICIPANTES } from "./participantes";

export const TODOS: readonly string[] = PARTICIPANTES;

/** Quantos códigos o sorteio tira. Depois disso a roleta para. */
export const VAGAS = 2;

/** Recuo da roleta antes de soltar o giro, em ms. */
export const ESPERA = 380;

/**
 * Inteiro uniforme em [0, n), tirado do `crypto` do navegador.
 *
 * O `Math.random` serviria para a animação, mas não para o resultado de um
 * sorteio: aqui cada número tem exatamente a mesma chance. A rejeição das
 * amostras acima de `limite` é o que evita o viés do `%` quando 2³² não é
 * múltiplo de n.
 */
export function aleatorio(n: number): number {
  const limite = Math.floor(0x1_0000_0000 / n) * n;
  const amostra = new Uint32Array(1);
  do {
    crypto.getRandomValues(amostra);
  } while (amostra[0] >= limite);
  return amostra[0] % n;
}

export function escolher<T>(lista: readonly T[]): T {
  return lista[aleatorio(lista.length)];
}

/** Quantas vezes o número troca no visor durante um giro, contando o final. */
const TROCAS = 27;

/**
 * Em que momento (ms, a partir da soltura) cada troca de número acontece.
 *
 * Os intervalos crescem ao cubo: começam em 28ms, um borrão de números, e
 * terminam perto de 0,9s, quando dá para ler cada um e a plateia já torce. A
 * última troca cai no instante exato em que a roleta para.
 */
export function cronograma(reduzido: boolean): number[] {
  const intervalos = reduzido
    ? [70, 90, 120, 170, 240]
    : Array.from({ length: TROCAS - 1 }, (_, k) => 28 + 880 * (k / (TROCAS - 2)) ** 3);
  const momentos = [0];
  for (const intervalo of intervalos) momentos.push(momentos[momentos.length - 1] + intervalo);
  return momentos;
}

/**
 * Os códigos que passam pelo visor, terminando no resultado.
 *
 * Nunca o mesmo duas vezes seguidas (a troca precisa aparecer), e o penúltimo
 * nunca é o resultado. A cauda lenta, quando dá para ler, só mostra códigos
 * que ainda podem sair: piscar um código que já foi sorteado confundiria a
 * plateia justamente no fim.
 */
export function sequencia(resultado: string, disponiveis: readonly string[], total: number): string[] {
  const seq: string[] = [];
  let anterior: string | null = null;
  for (let k = 0; k < total - 1; k++) {
    const cauda = k >= total - 6 && disponiveis.length > 2;
    const penultimo = k === total - 2;
    let opcoes = (cauda ? disponiveis : TODOS).filter(
      (n) => n !== anterior && !(penultimo && n === resultado),
    );
    if (opcoes.length === 0) opcoes = TODOS.filter((n) => n !== anterior && n !== resultado);
    anterior = escolher(opcoes);
    seq.push(anterior);
  }
  seq.push(resultado);
  return seq;
}
