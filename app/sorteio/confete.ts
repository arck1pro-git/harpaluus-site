/**
 * Confete dourado num <canvas> que cobre a tela: uma explosão a partir do
 * centro da roleta e, logo depois, uma chuva caindo do alto. Fitas, pétalas
 * (o desenho das pétalas do símbolo da Amaan) e faíscas, todas na paleta de
 * dourados da marca.
 */

const CORES = ["#f0c991", "#caa063", "#af8951", "#f5e7d2", "#8d6936", "#fbe6c2", "#ffffff"];

type Particula = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  giro: number;
  vgiro: number;
  tam: number;
  cor: string;
  /** 0 fita, 1 pétala, 2 faísca */
  forma: 0 | 1 | 2;
  /** em quadros de 60fps; negativo = ainda não entrou */
  vida: number;
  fim: number;
  fase: number;
  balanco: number;
};

export type Confete = {
  /** `forca` multiplica a quantidade de papel */
  explodir: (x: number, y: number, forca?: number) => void;
  parar: () => void;
};

export function criarConfete(canvas: HTMLCanvasElement): Confete {
  const ctx = canvas.getContext("2d");
  let particulas: Particula[] = [];
  let quadro = 0;
  let ultimo = 0;
  let dpr = 1;

  const ajustar = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
  };

  const nova = (x: number, y: number, vx: number, vy: number, vida: number, fim: number): Particula => {
    const sorte = Math.random();
    return {
      x,
      y,
      vx,
      vy,
      giro: Math.random() * Math.PI * 2,
      vgiro: (Math.random() - 0.5) * 0.24,
      tam: (5 + Math.random() * 7) * dpr,
      cor: CORES[Math.floor(Math.random() * CORES.length)],
      forma: sorte < 0.45 ? 0 : sorte < 0.78 ? 1 : 2,
      vida,
      fim,
      fase: Math.random() * Math.PI * 2,
      balanco: (0.4 + Math.random() * 0.8) * dpr,
    };
  };

  const desenhar = (c: CanvasRenderingContext2D, p: Particula) => {
    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, (p.fim - p.vida) / 45));
    c.translate(p.x, p.y);
    c.rotate(p.giro);
    c.fillStyle = p.cor;
    // o cosseno faz o papel virar no ar, mostrando a borda e depois a face
    const vira = Math.cos(p.vida * 0.11 + p.fase);
    if (p.forma === 0) {
      c.scale(1, vira);
      c.fillRect(-p.tam / 2, -p.tam * 0.22, p.tam, p.tam * 0.44);
    } else if (p.forma === 1) {
      c.scale(vira, 1);
      const t = p.tam * 0.75;
      c.beginPath();
      c.moveTo(-t, 0);
      c.quadraticCurveTo(0, -t * 0.6, t, 0);
      c.quadraticCurveTo(0, t * 0.6, -t, 0);
      c.fill();
    } else {
      c.globalAlpha *= 0.55 + 0.45 * Math.abs(vira);
      c.beginPath();
      c.arc(0, 0, p.tam * 0.2, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  };

  const passo = (agora: number) => {
    if (!ctx) return;
    // passo em "quadros de 60fps": a física fica igual numa tela de 120Hz
    const dt = Math.min((agora - ultimo) / 16.667, 3);
    ultimo = agora;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const arrasto = Math.pow(0.978, dt);
    const gravidade = 0.16 * dpr * dt;
    particulas = particulas.filter((p) => p.vida < p.fim && p.y < canvas.height + 60 * dpr);

    for (const p of particulas) {
      p.vida += dt;
      if (p.vida < 0) continue;
      p.vx *= arrasto;
      p.vy = p.vy * arrasto + gravidade;
      // papel não despenca: cai devagar, balançando
      const terminal = (p.forma === 2 ? 3.4 : 2.5) * dpr;
      if (p.vy > terminal) p.vy = terminal;
      p.x += (p.vx + Math.sin(p.vida * 0.07 + p.fase) * p.balanco) * dt;
      p.y += p.vy * dt;
      p.giro += p.vgiro * dt;
      desenhar(ctx, p);
    }

    if (particulas.length) {
      quadro = requestAnimationFrame(passo);
    } else {
      quadro = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  return {
    explodir(x, y, forca = 1) {
      if (!ctx) return;
      ajustar();
      const cx = x * dpr;
      const cy = y * dpr;
      for (let i = 0; i < 150 * forca; i++) {
        const angulo = Math.random() * Math.PI * 2;
        const velocidade = (3 + Math.random() * 10 * Math.sqrt(forca)) * dpr;
        particulas.push(
          nova(cx, cy, Math.cos(angulo) * velocidade, Math.sin(angulo) * velocidade - 3 * dpr, 0, 160 + Math.random() * 110),
        );
      }
      // a chuva entra um quarto de segundo depois, espalhada pela largura
      for (let i = 0; i < 90 * forca; i++) {
        particulas.push(
          nova(
            Math.random() * canvas.width,
            -(20 + Math.random() * 140) * dpr,
            (Math.random() - 0.5) * 1.5 * dpr,
            (1 + Math.random() * 1.5) * dpr,
            -14 - Math.random() * 50,
            380 + Math.random() * 120,
          ),
        );
      }
      if (!quadro) {
        ultimo = performance.now();
        quadro = requestAnimationFrame(passo);
      }
    },

    parar() {
      cancelAnimationFrame(quadro);
      quadro = 0;
      particulas = [];
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}
