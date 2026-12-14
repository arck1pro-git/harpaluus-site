/**
 * Poeira dourada subindo devagar no fundo da página, cintilando. Quando a
 * roleta gira, a poeira acelera junto (`intensidade`), como se o giro
 * levantasse o ar da sala.
 *
 * Cada grão é a mesma pequena imagem de brilho, desenhada uma vez num canvas
 * à parte e só carimbada a cada quadro: bem mais barato que `shadowBlur`.
 */

export type Poeira = {
  intensidade: (n: number) => void;
  parar: () => void;
};

type Grao = {
  x: number;
  y: number;
  r: number;
  vy: number;
  fase: number;
  brilho: number;
  balanco: number;
};

export function criarPoeira(canvas: HTMLCanvasElement, parada: boolean): Poeira {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { intensidade() {}, parar() {} };

  const brilho = document.createElement("canvas");
  brilho.width = brilho.height = 64;
  const b = brilho.getContext("2d");
  if (b) {
    const g = b.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255, 242, 220, 1)");
    g.addColorStop(0.22, "rgba(240, 201, 145, 0.55)");
    g.addColorStop(1, "rgba(240, 201, 145, 0)");
    b.fillStyle = g;
    b.fillRect(0, 0, 64, 64);
  }

  let graos: Grao[] = [];
  let largura = 0;
  let altura = 0;
  let dpr = 1;
  let alvo = 1;
  let velocidade = 1;
  let quadro = 0;
  let ultimo = performance.now();

  const novo = (emQualquerAltura: boolean): Grao => ({
    x: Math.random() * largura,
    y: emQualquerAltura ? Math.random() * altura : altura + 12 * dpr,
    r: (0.7 + Math.random() ** 2 * 2.4) * dpr,
    vy: (0.12 + Math.random() * 0.32) * dpr,
    fase: Math.random() * Math.PI * 2,
    brilho: 0.25 + Math.random() * 0.55,
    balanco: (0.1 + Math.random() * 0.3) * dpr,
  });

  const ajustar = () => {
    const caixa = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    largura = canvas.width = Math.round(caixa.width * dpr);
    altura = canvas.height = Math.round(caixa.height * dpr);
    const quantos = Math.round(Math.min(110, (caixa.width * caixa.height) / 16000));
    graos = Array.from({ length: quantos }, () => novo(true));
  };

  const desenhar = (agora: number) => {
    ctx.clearRect(0, 0, largura, altura);
    ctx.globalCompositeOperation = "lighter";
    for (const g of graos) {
      ctx.globalAlpha = g.brilho * (0.5 + 0.5 * Math.sin(agora * 0.0016 + g.fase * 3));
      const d = g.r * 6;
      ctx.drawImage(brilho, g.x - d / 2, g.y - d / 2, d, d);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  };

  const passo = (agora: number) => {
    const dt = Math.min((agora - ultimo) / 16.667, 3);
    ultimo = agora;
    velocidade += (alvo - velocidade) * Math.min(1, 0.05 * dt);
    for (const g of graos) {
      g.y -= g.vy * velocidade * dt;
      g.x += Math.sin(agora * 0.0006 + g.fase) * g.balanco * dt;
      if (g.y < -12 * dpr) Object.assign(g, novo(false));
    }
    desenhar(agora);
    quadro = requestAnimationFrame(passo);
  };

  const aoRedimensionar = () => {
    ajustar();
    if (parada) desenhar(0);
  };

  ajustar();
  window.addEventListener("resize", aoRedimensionar);
  if (parada) desenhar(0);
  else quadro = requestAnimationFrame(passo);

  return {
    intensidade(n) {
      alvo = n;
    },
    parar() {
      cancelAnimationFrame(quadro);
      window.removeEventListener("resize", aoRedimensionar);
    },
  };
}
