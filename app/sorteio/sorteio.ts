/**
 * Regras do sorteio, sem nada de tela: o intervalo de números, o sorteio em si
 * e o roteiro de números que pisca na roleta até parar no resultado.
 */

export const MIN = 0;
export const MAX = 10;
export const TODOS: readonly number[] = Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i);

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
 * Os números que passam pelo visor, terminando no resultado.
 *
 * Nunca o mesmo duas vezes seguidas (a troca precisa aparecer), e o penúltimo
 * nunca é o resultado. A cauda lenta, quando dá para ler, só mostra números
 * que ainda podem sair: com "sem repetir" ligado, piscar um número que já foi
 * sorteado confundiria a plateia justamente no fim.
 */
export function sequencia(resultado: number, disponiveis: readonly number[], total: number): number[] {
  const seq: number[] = [];
  let anterior = -1;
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
