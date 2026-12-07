"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

import { TituloComDestaque } from "./com-destaque";
import { CtaLink } from "./cta-link";
import { hero as heroPt, textos, type Textos } from "./site-config";
import { ABERTURA, TITULO_HERO } from "./tipografia";

/** Fator do parallax: quanto a imagem desloca em relação à rolagem. */
const PARALLAX = 0.18;

/**
 * Hero da home: fala da incorporadora, não de um empreendimento.
 *
 * A entrada é encenada — a foto assenta de 1.045 para 1 enquanto filete,
 * headline, texto e CTA sobem em cascata. Nada acontece em menos de 1s: a
 * sensação de calma vem da duração, não do movimento.
 *
 * A cascata é animação de CSS (`.cena` e `.cena-imagem`, em globals.css), e
 * não transição disparada por estado: ela começa na primeira pintura, sem
 * esperar o JavaScript da página baixar e hidratar. Antes o título ficava
 * invisível até a hidratação — no celular, segundos de hero vazio.
 */
export function Hero({
  conteudo: hero = heroPt,
  textos: t = textos,
}: {
  /** o texto do hero; o padrão é o português, e `/alemao` passa o seu */
  conteudo?: typeof heroPt;
  textos?: Textos;
} = {}) {
  const imagem = useRef<HTMLDivElement>(null);
  const indicador = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const node = imagem.current;
    if (!node) return;

    const reduzido = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduzido) return;

    let frame = 0;

    function aplicar() {
      frame = 0;
      if (!node) return;
      // só desloca enquanto o hero está em tela
      const y = Math.min(window.scrollY, window.innerHeight);
      node.style.transform = `translate3d(0, ${y * PARALLAX}px, 0)`;
      // o convite a rolar perde a razão de existir assim que o usuário rola
      if (indicador.current) {
        indicador.current.style.opacity = window.scrollY > 40 ? "0" : "1";
      }
    }

    function aoRolar() {
      if (!frame) frame = requestAnimationFrame(aplicar);
    }

    aplicar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => {
      window.removeEventListener("scroll", aoRolar);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section
      id="hero"
      // `svh`, não `vh`: no celular o `100vh` conta a tela sem a barra de
      // endereço, e o botão do hero caía para baixo dela
      className="relative h-svh w-full overflow-hidden rounded-b-4xl bg-azul-escuro"
    >
      <div ref={imagem} className="absolute inset-0 will-change-transform">
        {/* `relative`: a imagem com `fill` se posiciona por este bloco */}
        <div className="cena-imagem relative h-full w-full">
          <Image
            src={hero.image.src}
            alt={hero.image.alt}
            fill
            preload
            sizes="100vw"
            // a foto fica sob a sombra preta e o véu azul logo abaixo, que
            // escondem a compressão do 60 (qualidades em next.config.ts)
            quality={60}
            placeholder={hero.image.blur ? "blur" : "empty"}
            blurDataURL={hero.image.blur}
            className="object-cover"
            style={{ objectPosition: hero.image.position }}
          />
        </div>
      </div>

      {/* sombra preta sobre a foto inteira: baixa o brilho do pôr do sol e
          assenta a imagem antes de qualquer texto entrar */}
      <div className="absolute inset-0 bg-black/55" />

      {/* véu discreto: só o suficiente para o texto branco respirar */}
      <div className="absolute inset-0 bg-linear-to-t from-azul-escuro/80 via-azul-escuro/20 to-azul-escuro/35" />

      <div className="faixa relative z-10 flex h-full flex-col justify-end pb-[clamp(168px,24vh,240px)]">
        {/* o h1 maior pede uma coluna mais larga: em 640px ele quebrava em
            três linhas; em 46rem fecha em duas */}
        <div className="max-w-[46rem]">
          <h1
            className={`cena ${TITULO_HERO} text-white`}
            style={{ "--cena-delay": "220ms" } as React.CSSProperties}
          >
            <TituloComDestaque
              texto={hero.titulo}
              destaque={hero.tituloDestaque}
              fundo="escuro"
              brilho
            />
          </h1>

          <p
            className={`cena ${ABERTURA} mt-7 max-w-[34rem] text-white`}
            style={{ "--cena-delay": "480ms" } as React.CSSProperties}
          >
            {hero.texto}
          </p>

          <div
            className="cena mt-11"
            style={{ "--cena-delay": "720ms" } as React.CSSProperties}
          >
            <CtaLink href={hero.cta.href} tone="claro">
              {hero.cta.label}
            </CtaLink>
          </div>
        </div>
      </div>

      {/* filete vertical com um brilho que desce continuamente.
          Dois elementos de propósito: o de fora faz a entrada em cena, o de
          dentro some conforme a rolagem — se fosse um só, o opacity inline
          escrito pelo scroll atropelaria a transição de entrada. */}
      <div
        className="cena absolute bottom-0 left-1/2 z-10 -translate-x-1/2"
        style={{ "--cena-delay": "1100ms" } as React.CSSProperties}
      >
        <a
          ref={indicador}
          href={hero.cta.href}
          aria-label={t.irParaConteudo}
          className="group flex flex-col items-center pb-[52px] transition-opacity duration-700 ease-out"
        >
          <span className="filete-rolagem relative h-[64px] w-px overflow-hidden bg-white/20 text-white/90 transition-colors duration-500 group-hover:bg-white/35" />
        </a>
      </div>
    </section>
  );
}
