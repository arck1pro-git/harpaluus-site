/**
 * As peças desenhadas da roleta, em SVG, todas no mesmo viewBox de 220
 * unidades centrado em (0, 0). As camadas se empilham em `roleta.tsx`; aqui
 * só há desenho, sem estado.
 *
 * Raios: aro fixo de 86 a 100 (com a canaleta da bola em 91), disco giratório
 * de 58 a 86 e, dentro dele, o símbolo da Amaan com o medalhão do número.
 * Nenhuma fatia tem número: a roleta gira, e só o visor mostra o sorteado.
 */

import type { CSSProperties } from "react";

const VIEWBOX = "-110 -110 220 220";
const SEGMENTOS = 24;
const PASSO = 360 / SEGMENTOS;

const r3 = (n: number) => Math.round(n * 1000) / 1000;

function ponto(raio: number, graus: number) {
  const a = (graus * Math.PI) / 180;
  return `${r3(raio * Math.sin(a))} ${r3(-raio * Math.cos(a))}`;
}

/** Fatia de anel entre os raios r1 e r2, de a0 a a1 graus (0 = topo). */
function fatia(r1: number, r2: number, a0: number, a1: number) {
  return `M${ponto(r2, a0)} A${r2} ${r2} 0 0 1 ${ponto(r2, a1)} L${ponto(r1, a1)} A${r1} ${r1} 0 0 0 ${ponto(r1, a0)}Z`;
}

const FATIAS = Array.from({ length: SEGMENTOS }, (_, i) => ({
  d: fatia(58, 86, i * PASSO - PASSO / 2, i * PASSO + PASSO / 2),
  par: i % 2 === 0,
  angulo: i * PASSO,
}));

/**
 * 36 lâmpadas no aro, a cada 10°, deslocadas 5° para nenhuma ficar debaixo
 * do ponteiro. O atraso de cada uma monta a corrida de luz em repouso: três
 * "cabeças" dando a volta, a cada 12 lâmpadas.
 */
const TOTAL_LUZES = 36;
const LUZES = Array.from({ length: TOTAL_LUZES }, (_, i) => ({
  i,
  angulo: i * 10 + 5,
  atraso: r3(((i % 12) / 12) * 2.4 - 2.4),
}));

function Ouro({ id }: { id: string }) {
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="-90" y1="-90" x2="90" y2="90">
      <stop offset="0" stopColor="#f7dcae" />
      <stop offset="0.45" stopColor="#caa063" />
      <stop offset="0.75" stopColor="#8d6936" />
      <stop offset="1" stopColor="#f0c991" />
    </linearGradient>
  );
}

/** Aro fixo: borda, canaleta da bola e os soquetes das lâmpadas. */
export function Aro() {
  return (
    <svg viewBox={VIEWBOX} className="roleta-camada" aria-hidden>
      <defs>
        <Ouro id="sorteio-ouro-aro" />
        <radialGradient id="sorteio-aro" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="100">
          <stop offset="0.86" stopColor="#0b1020" />
          <stop offset="0.9" stopColor="#1b2643" />
          <stop offset="0.965" stopColor="#121a31" />
          <stop offset="1" stopColor="#070b16" />
        </radialGradient>
      </defs>
      <circle r="100" fill="url(#sorteio-aro)" />
      <circle r="91" fill="none" stroke="#000" strokeOpacity="0.38" strokeWidth="6.6" />
      <circle r="94.5" fill="none" stroke="#f0c991" strokeOpacity="0.14" strokeWidth="0.35" />
      <circle r="87.5" fill="none" stroke="#f0c991" strokeOpacity="0.14" strokeWidth="0.35" />
      {LUZES.map(({ i, angulo }) => (
        <circle
          key={i}
          cy="-97"
          r="1.55"
          fill="#0a0f1d"
          stroke="#caa063"
          strokeOpacity="0.4"
          strokeWidth="0.3"
          transform={`rotate(${angulo})`}
        />
      ))}
      <circle r="99.4" fill="none" stroke="url(#sorteio-ouro-aro)" strokeWidth="1.2" />
      <circle r="86.4" fill="none" stroke="url(#sorteio-ouro-aro)" strokeWidth="0.7" strokeOpacity="0.7" />
    </svg>
  );
}

/** Disco giratório: 24 fatias em dois azuis da marca, filetes e losangos dourados. */
export function Disco() {
  return (
    <svg viewBox={VIEWBOX} className="roleta-camada" aria-hidden>
      <defs>
        <Ouro id="sorteio-ouro-disco" />
        <radialGradient id="sorteio-cubo" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="58">
          <stop offset="0" stopColor="#22325a" />
          <stop offset="1" stopColor="#0d1428" />
        </radialGradient>
        <radialGradient id="sorteio-profundidade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="86">
          <stop offset="0.675" stopColor="#000" stopOpacity="0.3" />
          <stop offset="0.75" stopColor="#000" stopOpacity="0" />
          <stop offset="0.9" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.38" />
        </radialGradient>
      </defs>
      <circle r="58" fill="url(#sorteio-cubo)" />
      {FATIAS.map(({ d, par, angulo }) => (
        <path key={angulo} d={d} fill={par ? "#1e2c4d" : "#111930"} />
      ))}
      <circle r="72" fill="none" stroke="url(#sorteio-profundidade)" strokeWidth="28" />
      {FATIAS.map(({ angulo, par }) => (
        <g key={angulo} transform={`rotate(${angulo})`}>
          <line x1="0" y1="-58" x2="0" y2="-86" stroke="#caa063" strokeOpacity="0.5" strokeWidth="0.45" transform={`rotate(${PASSO / 2})`} />
          <path d="M0 -82 L1.15 -79 L0 -76 L-1.15 -79Z" fill="#f0c991" fillOpacity={par ? 0.95 : 0.4} />
        </g>
      ))}
      <circle r="84" fill="none" stroke="#f0c991" strokeOpacity="0.18" strokeWidth="0.4" />
      <circle r="60.2" fill="none" stroke="#f0c991" strokeOpacity="0.18" strokeWidth="0.4" />
      <circle r="86" fill="none" stroke="url(#sorteio-ouro-disco)" strokeWidth="0.9" />
      <circle r="58" fill="none" stroke="url(#sorteio-ouro-disco)" strokeWidth="0.9" />
    </svg>
  );
}

/**
 * O disco borrado. Em alta velocidade as 24 fatias fariam o efeito de roda de
 * carroça (parecem girar ao contrário, aos trancos). Esta camada é o que o
 * olho veria de um disco rápido: um anel liso, com os losangos virando um
 * círculo dourado. A opacidade acompanha a velocidade, quadro a quadro.
 */
export function Borrao() {
  return (
    <svg viewBox={VIEWBOX} className="roleta-camada" aria-hidden>
      <circle r="72" fill="none" stroke="#17213d" strokeWidth="27.4" />
      <circle r="72" fill="none" stroke="#caa063" strokeOpacity="0.06" strokeWidth="27.4" />
      <circle r="79" fill="none" stroke="#f0c991" strokeOpacity="0.5" strokeWidth="1.6" />
      <circle r="79" fill="none" stroke="#f0c991" strokeOpacity="0.12" strokeWidth="5" />
    </svg>
  );
}

/**
 * As lâmpadas acesas. Em repouso a corrida de luz é CSS (o atraso de cada
 * uma vem em `--atraso`); durante o giro, o laço de `roleta.tsx` assume e
 * acende cada lâmpada conforme o ângulo do disco, então a luz corre na mesma
 * velocidade da roleta.
 */
export function Luzes() {
  return (
    <svg viewBox={VIEWBOX} className="roleta-camada roleta-luzes" aria-hidden>
      <defs>
        <radialGradient id="sorteio-luz">
          <stop offset="0" stopColor="#fff3dd" stopOpacity="1" />
          <stop offset="0.32" stopColor="#f0c991" stopOpacity="0.6" />
          <stop offset="1" stopColor="#f0c991" stopOpacity="0" />
        </radialGradient>
      </defs>
      {LUZES.map(({ i, angulo, atraso }) => (
        <g
          key={i}
          className="luz"
          transform={`rotate(${angulo})`}
          style={{ "--atraso": `${atraso}s` } as CSSProperties}
        >
          <circle cy="-97" r="3.6" fill="url(#sorteio-luz)" />
          <circle cy="-97" r="1" fill="#fff6e6" />
        </g>
      ))}
    </svg>
  );
}

/** Ponteiro em gota no topo, apontando para onde a bola descansa. */
export function Ponteiro() {
  return (
    <svg viewBox={VIEWBOX} className="roleta-camada roleta-ponteiro" aria-hidden>
      <defs>
        <linearGradient id="sorteio-ponteiro" gradientUnits="userSpaceOnUse" x1="-5" y1="-110" x2="5" y2="-95">
          <stop offset="0" stopColor="#fbe6c2" />
          <stop offset="0.5" stopColor="#caa063" />
          <stop offset="1" stopColor="#8d6936" />
        </linearGradient>
      </defs>
      <path
        d="M0 -95.4 C-1.6 -98.4 -4.6 -101.2 -4.6 -104 A4.6 4.6 0 1 1 4.6 -104 C4.6 -101.2 1.6 -98.4 0 -95.4Z"
        fill="url(#sorteio-ponteiro)"
        stroke="#6e5029"
        strokeWidth="0.4"
      />
      <circle cy="-104" r="1.5" fill="#111729" stroke="#f0c991" strokeWidth="0.4" />
    </svg>
  );
}
