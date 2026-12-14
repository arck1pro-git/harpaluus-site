"use client";

import Image from "next/image";
import { Maximize2, Minimize2, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { Fragment, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import logo from "../../public/logo-amaan-name-01.png";
import simbolo from "../../public/logo-amaan-simbolo-marca-dagua.webp";
import { TRACO } from "../components/landing/icones";
import { criarConfete, type Confete } from "./confete";
import { criarPoeira, type Poeira } from "./poeira";
import { Aro, Borrao, Disco, Luzes, Ponteiro } from "./roda";
import { criarSom, type Som } from "./som";
import { aleatorio, cronograma, escolher, ESPERA, MAX, MIN, sequencia, TODOS } from "./sorteio";

type Fase = "pronto" | "girando" | "revelado";
type Revelacao = "fechada" | "aberta" | "fechando";

/** Quanto cada peça volta antes de soltar o giro, em graus. */
const RECUO = { disco: 12, simbolo: -6, bola: -10 };
const SEM_RECUO = { disco: 0, simbolo: 0, bola: 0 };

/** Pausa entre o número pousar no visor e a revelação tomar a tela. */
const ATE_REVELAR = 750;
const SAIDA_REVELACAO = 450;

const limitar = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const normalizar = (graus: number) => ((graus % 360) + 360) % 360;

const assinarTelaCheia = (aviso: () => void) => {
  document.addEventListener("fullscreenchange", aviso);
  return () => document.removeEventListener("fullscreenchange", aviso);
};
const semAssinatura = () => () => {};

/** setTimeout que o desmontar da página consegue cancelar */
function agendar(m: { timers: number[] }, ms: number, fn: () => void) {
  m.timers.push(window.setTimeout(fn, ms));
}

/**
 * A roleta do sorteio.
 *
 * O giro roda fora do React: um laço de `requestAnimationFrame` escreve
 * direto no `transform` de cada camada, nas lâmpadas e no texto do visor, e o
 * React só fica sabendo do começo e do fim (a fase e o histórico). Assim nada
 * re-renderiza a 60 quadros por segundo.
 *
 * O roteiro de um sorteio: recuo → giro com a luz correndo no aro → o número
 * freia e pousa no visor → a tela escurece e o número sobe gigante, com
 * raios, confete e sino → um toque (ou espaço) volta para a roleta.
 */
export function Roleta() {
  const [historico, setHistorico] = useState<number[]>([]);
  const [fase, setFase] = useState<Fase>("pronto");
  const [revelacao, setRevelacao] = useState<Revelacao>("fechada");
  const [semRepetir, setSemRepetir] = useState(true);
  const [somLigado, setSomLigado] = useState(true);

  const telaCheia = useSyncExternalStore(
    assinarTelaCheia,
    () => document.fullscreenElement !== null,
    () => false,
  );
  const podeTelaCheia = useSyncExternalStore(
    semAssinatura,
    () => document.fullscreenEnabled === true,
    () => false,
  );

  const roletaRef = useRef<HTMLDivElement>(null);
  const discoRef = useRef<HTMLDivElement>(null);
  const borraoRef = useRef<HTMLDivElement>(null);
  const simboloRef = useRef<HTMLDivElement>(null);
  const trilhoRef = useRef<HTMLDivElement>(null);
  const medalhaoRef = useRef<HTMLDivElement>(null);
  const numeroRef = useRef<HTMLSpanElement>(null);
  const confeteRef = useRef<HTMLCanvasElement>(null);
  const poeiraRef = useRef<HTMLCanvasElement>(null);
  const botaoRef = useRef<HTMLButtonElement>(null);
  const continuarRef = useRef<HTMLButtonElement>(null);

  /* tudo o que o laço de animação mexe, num objeto só e estável */
  const motor = useRef({
    ocupado: false,
    quadro: 0,
    timers: [] as number[],
    angulos: { disco: 0, simbolo: 0, bola: 0 },
    som: null as Som | null,
    confete: null as Confete | null,
    poeira: null as Poeira | null,
    troca: null as Animation | null,
  });

  const disponiveis = semRepetir ? TODOS.filter((n) => !historico.includes(n)) : TODOS;
  const esgotado = disponiveis.length === 0;
  const ultimo = historico.at(-1);
  const girando = fase === "girando";

  const sortear = useCallback(() => {
    const m = motor.current;
    if (m.ocupado || revelacao !== "fechada") return;
    const pool = semRepetir ? TODOS.filter((n) => !historico.includes(n)) : TODOS;
    if (pool.length === 0) return;
    m.ocupado = true;

    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const resultado = escolher(pool);
    const momentos = cronograma(reduzido);
    const seq = sequencia(resultado, pool, momentos.length);
    const duracao = momentos[momentos.length - 1];
    const espera = reduzido ? 0 : ESPERA;
    const recuo = reduzido ? SEM_RECUO : RECUO;
    const giro = reduzido
      ? SEM_RECUO
      : { disco: 360 * 5 + aleatorio(360), simbolo: -(360 * 2 + aleatorio(360)), bola: -360 * 9 };
    const de = { ...m.angulos };

    const som = somLigado ? (m.som ??= criarSom()) : null;
    som?.acordar();
    if (!reduzido) som?.lancar();
    m.confete?.parar();
    setFase("girando");

    const disco = discoRef.current;
    const borrao = borraoRef.current;
    const simb = simboloRef.current;
    const trilho = trilhoRef.current;
    const numero = numeroRef.current;
    const medalhao = medalhaoRef.current;
    const luzes = roletaRef.current ? Array.from(roletaRef.current.querySelectorAll<SVGGElement>(".luz")) : [];

    const acender = (anguloDisco: number) => {
      // três cabeças de luz, a cada 12 lâmpadas, correndo com o disco
      const cabeca = anguloDisco / 10;
      for (let i = 0; i < luzes.length; i++) {
        const atras = (((cabeca - i) % 12) + 12) % 12;
        luzes[i].style.opacity = String(0.13 + 0.87 * Math.exp(-atras * 1.05));
      }
    };

    const aplicar = (d: number, s: number, b: number, vDisco: number, vBola: number) => {
      if (disco) disco.style.transform = `rotate(${d}deg)`;
      if (simb) simb.style.transform = `rotate(${s}deg)`;
      if (trilho) {
        trilho.style.transform = `rotate(${b}deg)`;
        trilho.style.setProperty("--rastro", `${limitar(vBola * 0.055, 0, 140)}deg`);
      }
      if (borrao) borrao.style.opacity = String(limitar((vDisco - 140) / 420, 0, 0.92));
      acender(d);
      m.poeira?.intensidade(1 + vDisco / 80);
    };

    const trocar = (n: number, ate: number) => {
      if (!numero) return;
      numero.textContent = String(n);
      m.troca?.cancel();
      m.troca = numero.animate(
        [
          { transform: "translateY(-42%) scale(0.92)", opacity: 0.15, filter: "blur(6px)" },
          { transform: "none", opacity: 1, filter: "blur(0)" },
        ],
        { duration: limitar(ate * 0.9, 45, 420), easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" },
      );
      // nos últimos números, cada troca é uma batida: o visor pulsa junto
      if (ate > 380) {
        medalhao?.animate([{ transform: "scale(1)" }, { transform: "scale(1.035)" }, { transform: "scale(1)" }], {
          duration: 300,
          easing: "cubic-bezier(0.2, 0.7, 0.2, 1)",
        });
      }
    };

    const pousar = (n: number) => {
      if (numero) {
        numero.textContent = String(n);
        m.troca?.cancel();
        m.troca = numero.animate(
          [
            { transform: "translateY(-30%) scale(0.9)", opacity: 0, filter: "blur(8px)" },
            { transform: "scale(1.22)", opacity: 1, filter: "blur(0)", offset: 0.5 },
            { transform: "none", opacity: 1, filter: "blur(0)" },
          ],
          { duration: 900, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
        );
      }
      medalhao?.animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.08)", offset: 0.3 }, { transform: "scale(1)" }],
        { duration: 900, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
      );
      som?.pousar();
    };

    const finalizar = () => {
      const final = {
        disco: normalizar(de.disco + giro.disco),
        simbolo: normalizar(de.simbolo + giro.simbolo),
        bola: 0,
      };
      m.angulos = final;
      aplicar(final.disco, final.simbolo, final.bola, 0, 0);
      // devolve as lâmpadas ao CSS, que entra com o pisca-pisca da festa
      for (const luz of luzes) luz.style.opacity = "";
      m.poeira?.intensidade(1);
      setHistorico((h) => [...h, resultado]);
      setFase("revelado");

      agendar(m, reduzido ? 0 : ATE_REVELAR, () => {
        m.ocupado = false;
        setRevelacao("aberta");
        som?.celebrar();
        const canvas = confeteRef.current;
        if (!reduzido && canvas) {
          m.confete ??= criarConfete(canvas);
          m.confete.explodir(window.innerWidth / 2, window.innerHeight * 0.46, 1.5);
        }
      });
    };

    const t0 = performance.now();
    let k = 0;
    const passo = (agora: number) => {
      const t = agora - t0;

      if (t < espera) {
        const e = (1 - Math.cos((t / espera) * Math.PI)) / 2;
        aplicar(de.disco - recuo.disco * e, de.simbolo - recuo.simbolo * e, de.bola - recuo.bola * e, 0, 0);
        m.quadro = requestAnimationFrame(passo);
        return;
      }

      const tt = t - espera;
      const p = duracao > 0 ? Math.min(tt / duracao, 1) : 1;
      const q = 1 - p;
      // cada peça freia numa curva própria: a bola se acomoda antes do disco
      aplicar(
        de.disco - recuo.disco + (giro.disco + recuo.disco) * (1 - q * q),
        de.simbolo - recuo.simbolo + (giro.simbolo + recuo.simbolo) * (1 - q ** 2.4),
        de.bola - recuo.bola + (giro.bola + recuo.bola) * (1 - q ** 3),
        duracao ? ((Math.abs(giro.disco) * 2 * q) / duracao) * 1000 : 0,
        duracao ? ((Math.abs(giro.bola) * 3 * q * q) / duracao) * 1000 : 0,
      );

      let troca = -1;
      while (k < momentos.length && tt >= momentos[k]) troca = k++;
      if (troca >= 0) {
        if (troca === momentos.length - 1) {
          pousar(seq[troca]);
        } else {
          trocar(seq[troca], momentos[troca + 1] - momentos[troca]);
          som?.tique((troca / (momentos.length - 1)) ** 2);
        }
      }

      if (p < 1 || k < momentos.length) {
        m.quadro = requestAnimationFrame(passo);
      } else {
        finalizar();
      }
    };
    m.quadro = requestAnimationFrame(passo);
  }, [historico, semRepetir, somLigado, revelacao]);

  const fecharRevelacao = useCallback(() => {
    if (revelacao !== "aberta") return;
    setRevelacao("fechando");
    agendar(motor.current, SAIDA_REVELACAO, () => {
      setRevelacao("fechada");
      botaoRef.current?.focus({ preventScroll: true });
    });
  }, [revelacao]);

  const reiniciar = () => {
    const m = motor.current;
    if (m.ocupado) return;
    setHistorico([]);
    setFase("pronto");
    m.troca?.cancel();
    if (numeroRef.current) numeroRef.current.textContent = "?";
    m.confete?.parar();
  };

  const alternarTelaCheia = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => {});
  };

  // espaço ou Enter sorteiam; com a revelação aberta, eles (e o Esc) fecham
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const aciona = e.code === "Space" || e.key === "Enter";
      if (revelacao === "aberta" && (aciona || e.key === "Escape")) {
        e.preventDefault();
        fecharRevelacao();
        return;
      }
      if (!aciona) return;
      const alvo = e.target as HTMLElement | null;
      if (alvo?.closest("button, a, input, select, textarea")) return;
      e.preventDefault();
      sortear();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [sortear, fecharRevelacao, revelacao]);

  useEffect(() => {
    if (revelacao === "aberta") continuarRef.current?.focus({ preventScroll: true });
  }, [revelacao]);

  useEffect(() => {
    const m = motor.current;
    const canvas = poeiraRef.current;
    if (canvas) {
      m.poeira = criarPoeira(canvas, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }
    return () => {
      cancelAnimationFrame(m.quadro);
      for (const id of m.timers) window.clearTimeout(id);
      m.confete?.parar();
      m.poeira?.parar();
    };
  }, []);

  const rotuloBotao = girando
    ? "Sorteando"
    : esgotado
      ? "Todos sorteados"
      : historico.length
        ? "Sortear de novo"
        : "Sortear";
  const anuncio = girando ? "Sorteando…" : fase === "revelado" && ultimo !== undefined ? `Número sorteado: ${ultimo}` : "";

  const visiveis = historico.slice(-12);
  const deslocamento = historico.length - visiveis.length;

  return (
    <main className="sorteio" data-fase={fase}>
      <h1 className="sr-only">
        Sorteio de números de {MIN} a {MAX} · Amaan Incorporadora
      </h1>
      <canvas ref={poeiraRef} className="sorteio-poeira" aria-hidden />

      <header className="sorteio-topo entra-topo">
        <Image src={logo} alt="Amaan Incorporadora" className="sorteio-logo" sizes="200px" loading="eager" />
        <div className="sorteio-titulo">
          <p className="sorteio-rotulo">Sorteio</p>
          <p className="sorteio-faixa">
            Números de {MIN} a {MAX}
          </p>
        </div>
      </header>

      <section className="sorteio-palco" aria-label="Roleta do sorteio">
        <div ref={roletaRef} className="roleta entra-roleta" aria-hidden>
          <div className="roleta-foco" />
          <div className="roleta-aneis" />
          <div className="roleta-halo" />
          <div className="roleta-sombra" />
          <Aro />
          <Luzes />
          <div ref={discoRef} className="roleta-camada roleta-disco">
            <Disco />
          </div>
          <div ref={borraoRef} className="roleta-camada roleta-borrao">
            <Borrao />
          </div>
          <div ref={simboloRef} className="roleta-simbolo">
            <div className="roleta-simbolo-giro">
              <Image
                src={simbolo}
                alt=""
                className="roleta-simbolo-img"
                sizes="(min-width: 900px) 640px, 70vw"
                loading="eager"
              />
            </div>
          </div>
          <div ref={trilhoRef} className="roleta-camada roleta-trilho">
            <div className="roleta-rastro" />
            <div className="roleta-bola" />
          </div>
          {fase === "revelado" && (
            <Fragment key={historico.length}>
              <span className="roleta-onda" />
              <span className="roleta-onda roleta-onda-2" />
            </Fragment>
          )}
          <div ref={medalhaoRef} className="roleta-medalhao">
            <span className="roleta-numero-caixa">
              <span
                ref={numeroRef}
                className="roleta-numero"
                data-vazio={fase === "pronto" && historico.length === 0}
              >
                ?
              </span>
            </span>
          </div>
          <div className="roleta-brilho" />
          <Ponteiro />
        </div>

        <div className="sorteio-acoes entra-acoes">
          <button
            ref={botaoRef}
            type="button"
            className="botao-sortear"
            onClick={sortear}
            disabled={girando || esgotado}
            data-girando={girando}
          >
            <span>{rotuloBotao}</span>
          </button>
        </div>
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {anuncio}
        </p>
      </section>

      <footer className="sorteio-base entra-base">
        <p className="historico-cabeca">
          <span>Sorteados</span>
          {semRepetir && (
            <span className="historico-conta">
              {historico.length}/{TODOS.length}
            </span>
          )}
        </p>
        {historico.length ? (
          <ol className="historico">
            {visiveis.map((n, i) => {
              const ordem = deslocamento + i + 1;
              return (
                <li key={ordem} className="historico-item" data-ultimo={ordem === historico.length}>
                  <span className="historico-ordem">{ordem}º</span>
                  <span className="historico-numero">{n}</span>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="historico-vazio">Os números sorteados aparecem aqui</p>
        )}
        {esgotado && !girando && (
          <p className="historico-aviso">Todos os números já saíram. Reinicie para começar de novo.</p>
        )}
      </footer>

      <div className="sorteio-controles entra-topo">
        <button
          type="button"
          role="switch"
          aria-checked={semRepetir}
          className="chave"
          onClick={() => setSemRepetir((v) => !v)}
          disabled={girando}
        >
          <span className="chave-trilho" aria-hidden />
          Sem repetir
        </button>
        <button
          type="button"
          className="controle"
          onClick={() => setSomLigado((v) => !v)}
          aria-label={somLigado ? "Desligar som" : "Ligar som"}
          title={somLigado ? "Desligar som" : "Ligar som"}
        >
          {somLigado ? <Volume2 size={17} strokeWidth={TRACO} /> : <VolumeX size={17} strokeWidth={TRACO} />}
        </button>
        {podeTelaCheia && (
          <button
            type="button"
            className="controle"
            onClick={alternarTelaCheia}
            aria-label={telaCheia ? "Sair da tela cheia" : "Tela cheia"}
            title={telaCheia ? "Sair da tela cheia" : "Tela cheia"}
          >
            {telaCheia ? <Minimize2 size={17} strokeWidth={TRACO} /> : <Maximize2 size={17} strokeWidth={TRACO} />}
          </button>
        )}
        <button
          type="button"
          className="controle"
          onClick={reiniciar}
          disabled={girando || historico.length === 0}
          aria-label="Reiniciar sorteio"
          title="Reiniciar sorteio"
        >
          <RotateCcw size={17} strokeWidth={TRACO} />
        </button>
      </div>

      <p className="sorteio-dica entra-base" aria-hidden>
        <kbd>espaço</kbd> sorteia
      </p>

      {revelacao !== "fechada" && ultimo !== undefined && (
        <div
          className="revelacao"
          data-estado={revelacao}
          role="dialog"
          aria-modal="true"
          aria-label={`Número sorteado: ${ultimo}`}
          onClick={fecharRevelacao}
        >
          <div className="revelacao-raios" aria-hidden />
          <div className="revelacao-simbolo" aria-hidden>
            <Image src={simbolo} alt="" sizes="100vmin" />
          </div>
          <div className="revelacao-conteudo">
            <p className="revelacao-rotulo">Número sorteado</p>
            <p className="revelacao-numero-caixa">
              <span className="revelacao-numero">{ultimo}</span>
            </p>
            <p className="revelacao-ordem">
              {historico.length}º sorteado
              {semRepetir && disponiveis.length > 0 && (
                <>
                  <span aria-hidden> · </span>
                  {disponiveis.length === 1 ? "resta 1 número" : `restam ${disponiveis.length} números`}
                </>
              )}
            </p>
          </div>
          {/* o clique sobe até o fundo, que já fecha */}
          <button ref={continuarRef} type="button" className="revelacao-continuar">
            Toque ou aperte espaço para continuar
          </button>
        </div>
      )}

      <canvas ref={confeteRef} className="sorteio-confete" aria-hidden />
    </main>
  );
}
