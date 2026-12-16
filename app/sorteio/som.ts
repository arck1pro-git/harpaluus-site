/**
 * Sons da roleta, sintetizados na hora pelo Web Audio: nenhum arquivo para
 * baixar. O contexto de áudio só nasce no primeiro clique em "Sortear",
 * porque o navegador não deixa tocar nada antes de um gesto da pessoa.
 */

export type Som = {
  acordar: () => void;
  /** o arranque do giro: um sopro que sobe e some */
  lancar: () => void;
  /** a catraca a cada troca de número; `peso` de 0 (rápido) a 1 (último) */
  tique: (peso: number) => void;
  /** o número pousou no visor: um golpe grave, seco */
  pousar: () => void;
  /** a revelação em tela cheia: acorde que cresce, sino e brilho */
  celebrar: () => void;
};

type ComWebkit = typeof window & { webkitAudioContext?: typeof AudioContext };

export function criarSom(): Som {
  let ctx: AudioContext | null = null;
  let saida: GainNode | null = null;

  const pegar = () => {
    if (!ctx || !saida) {
      const Contexto = window.AudioContext ?? (window as ComWebkit).webkitAudioContext;
      ctx = new Contexto();
      // o compressor segura o arpejo e o grave juntos sem estourar
      const compressor = ctx.createDynamicsCompressor();
      saida = ctx.createGain();
      saida.gain.value = 0.85;
      saida.connect(compressor).connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume();
    return { ctx, saida };
  };

  const envelope = (g: GainNode, t: number, pico: number, ataque: number, queda: number) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pico, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + queda);
  };

  const ruido = (ctx: AudioContext, segundos: number) => {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * segundos), ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
    const fonte = ctx.createBufferSource();
    fonte.buffer = buffer;
    return fonte;
  };

  return {
    acordar() {
      pegar();
    },

    lancar() {
      const { ctx, saida } = pegar();
      const t = ctx.currentTime;
      const duracao = 0.95;
      const fonte = ruido(ctx, duracao);
      const filtro = ctx.createBiquadFilter();
      filtro.type = "bandpass";
      filtro.Q.value = 0.9;
      filtro.frequency.setValueAtTime(300, t);
      filtro.frequency.exponentialRampToValueAtTime(2400, t + 0.36);
      filtro.frequency.exponentialRampToValueAtTime(650, t + duracao);
      const g = ctx.createGain();
      envelope(g, t, 0.16, 0.3, duracao - 0.3);
      fonte.connect(filtro).connect(g).connect(saida);
      fonte.start(t);
      fonte.stop(t + duracao);
    },

    tique(peso) {
      const { ctx, saida } = pegar();
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filtro = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = "triangle";
      // os últimos tiques são mais graves e mais fortes: a catraca "pesa"
      osc.frequency.setValueAtTime(2600 - peso * 1300, t);
      osc.frequency.exponentialRampToValueAtTime(900 - peso * 320, t + 0.03);
      filtro.type = "highpass";
      filtro.frequency.value = 480;
      envelope(g, t, 0.1 + peso * 0.2, 0.003, 0.045 + peso * 0.06);
      osc.connect(filtro).connect(g).connect(saida);
      osc.start(t);
      osc.stop(t + 0.15);
    },

    pousar() {
      const { ctx, saida } = pegar();
      const t0 = ctx.currentTime + 0.005;
      const grave = ctx.createOscillator();
      const gGrave = ctx.createGain();
      grave.type = "sine";
      grave.frequency.setValueAtTime(150, t0);
      grave.frequency.exponentialRampToValueAtTime(48, t0 + 0.5);
      envelope(gGrave, t0, 0.45, 0.006, 0.7);
      grave.connect(gGrave).connect(saida);
      grave.start(t0);
      grave.stop(t0 + 0.85);
    },

    celebrar() {
      const { ctx, saida } = pegar();
      const t0 = ctx.currentTime + 0.01;

      // acorde quente que cresce por baixo do sino: o "tcharam"
      const filtroAcorde = ctx.createBiquadFilter();
      filtroAcorde.type = "lowpass";
      filtroAcorde.frequency.setValueAtTime(500, t0);
      filtroAcorde.frequency.exponentialRampToValueAtTime(2600, t0 + 0.5);
      filtroAcorde.frequency.exponentialRampToValueAtTime(900, t0 + 2.8);
      const gAcorde = ctx.createGain();
      gAcorde.gain.setValueAtTime(0.0001, t0);
      gAcorde.gain.exponentialRampToValueAtTime(0.07, t0 + 0.25);
      gAcorde.gain.exponentialRampToValueAtTime(0.0001, t0 + 3);
      filtroAcorde.connect(gAcorde).connect(saida);
      for (const hz of [130.81, 196, 261.63, 329.63, 392]) {
        for (const desvio of [-6, 6]) {
          const osc = ctx.createOscillator();
          osc.type = "sawtooth";
          osc.frequency.value = hz;
          osc.detune.value = desvio;
          osc.connect(filtroAcorde);
          osc.start(t0);
          osc.stop(t0 + 3.1);
        }
      }

      // brilho: um sopro agudo que acompanha o confete
      const brilho = ruido(ctx, 1.4);
      const passaAlta = ctx.createBiquadFilter();
      passaAlta.type = "highpass";
      passaAlta.frequency.value = 6500;
      const gBrilho = ctx.createGain();
      envelope(gBrilho, t0, 0.05, 0.02, 1.3);
      brilho.connect(passaAlta).connect(gBrilho).connect(saida);
      brilho.start(t0);
      brilho.stop(t0 + 1.4);

      // arpejo de sino em dó maior; cada nota leva dois parciais inarmônicos
      const notas = [523.25, 659.25, 783.99, 1046.5, 1567.98];
      const parciais: [number, number, number][] = [
        [1, 0.15, 2.6],
        [2.76, 0.035, 1.1],
        [5.4, 0.012, 0.6],
      ];
      notas.forEach((hz, i) => {
        const t = t0 + 0.05 + i * 0.075;
        for (const [multiplo, volume, queda] of parciais) {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = hz * multiplo;
          envelope(g, t, volume, 0.008, queda);
          osc.connect(g).connect(saida);
          osc.start(t);
          osc.stop(t + queda + 0.1);
        }
      });
    },
  };
}
