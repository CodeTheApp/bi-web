"use client";
import { ArrowRight } from "@/shared/ui/icons/lucide";

import { useEffect, useRef, useState } from "react";
import type { Section } from "@/entities/site-content";
import { gsap, onReady, prefersReduced } from "@/shared/ui/motion/engine";
import type { CobogoStage } from "./hero3d";

export type HeroSlide = { src: string; alt: string; credit: { title: string; place: string; href: string } | null };

/** Tempo de cada foto. Longo de propósito: a troca deve ser percebida, não notada. */
const DUR = 8000;

/**
 * As peças do cobogó viram com o cursor e a rolagem, revelando as fotos dos projetos.
 * A foto e o conteúdo editorial também funcionam sem WebGL.
 */
export function Hero({ section, slides }: { section: Section; slides: HeroSlide[] }) {
  const root = useRef<HTMLElement>(null);
  const cobogoLayer = useRef<HTMLDivElement>(null);
  const stage = useRef<CobogoStage | null>(null);
  const photo = useRef<string | undefined>(undefined);
  const [lit, setLit] = useState(false);
  const [i, setI] = useState(0);
  const [clock, setClock] = useState(0);
  const visible = useRef(true);
  const n = slides.length;
  const cur = slides[i] ?? slides[0];
  const src = cur?.src;

  useEffect(() => {
    photo.current = src;
    stage.current?.setPhoto(src);
  }, [src]);

  // a luz acende quando a página está pronta
  useEffect(() => onReady(() => requestAnimationFrame(() => setLit(true))), []);

  // troca de foto: só com o hero na tela e a aba visível; nada com movimento reduzido
  useEffect(() => {
    if (n < 2 || prefersReduced()) return;
    const t = window.setTimeout(() => {
      if (prefersReduced()) return;
      if (visible.current && !document.hidden) setI((x) => (x + 1) % n);
      else setClock((c) => c + 1); // fora da tela: espera mais uma rodada sem trocar
    }, DUR);
    return () => window.clearTimeout(t);
  }, [i, n, clock]);

  useEffect(() => {
    const el = root.current;
    const layer = cobogoLayer.current;
    if (!el || !layer) return;
    const io = new IntersectionObserver(([e]) => void (visible.current = e.isIntersecting));
    io.observe(el);
    const media = gsap.matchMedia(el);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      let active = true;
      let progress = 0;
      import("./hero3d").then(({ cobogo }) => {
        if (!active) return;
        const scene = cobogo(layer, el);
        stage.current = scene;
        scene.progress = progress;
        scene.setPhoto(photo.current);
      }).catch(() => {
        // A foto de fundo cobre a área quando o navegador não consegue renderizar WebGL.
      });
      gsap.to(".hero-stage", {
        yPercent: 8,
        ease: "none",
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom top",
          scrub: true,
          onUpdate: (trigger) => {
            progress = trigger.progress;
            if (stage.current) stage.current.progress = progress;
          },
        },
      });
      gsap.fromTo(".hero-copy, .hero-foot", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -24, ease: "none", immediateRender: false, scrollTrigger: { trigger: el, start: "top top", end: "60% top", scrub: true } });
      return () => {
        active = false;
        stage.current?.destroy();
        stage.current = null;
      };
    });
    return () => {
      io.disconnect();
      media.revert();
    };
  }, []);

  return (
    <section className={`hero${lit ? " lit" : ""}`} id="inicio" data-nav="dark" ref={root} aria-roledescription="destaque">
      <div className="hero-stage">
        {slides.map((s, k) => (
          <div key={s.src} className={`hero-slide${k === i ? " on" : ""}`} aria-hidden={k !== i}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.src} alt={k === i ? s.alt : ""} fetchPriority={k === 0 ? "high" : "low"} loading={k === 0 ? "eager" : "lazy"} />
          </div>
        ))}
        <div className="hero-cobogo" ref={cobogoLayer} aria-hidden="true" />
      </div>
      <div className="hero-veil" />
      <div className="hero-glow" />
      <div className="hero-dim" />

      <div className="wrap hero-copy">
        <span className="hero-kicker rise d1">
          <i />
          {section.label}
        </span>
        <h1 className="hero-title">
          <span className="ln rise d2">{section.title}</span>
          {section.title2 && <span className="ln soft rise d3">{section.title2}</span>}
        </h1>
        <p className="hero-sub rise d4">{section.text}</p>
        <div className="hero-acts rise d4">
          <a className="btn-line" href="#contato">
            {section.cta || "Agende uma conversa"}
          </a>
          <a className="ulink" href="#portfolio">
            Ver projetos <ArrowRight className="ar" size={18} strokeWidth={1.5} aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="wrap hero-foot">
        <div className="hero-index rise d5" aria-hidden={n < 2}>
          {n > 1 && (
            <>
              <span>{String(i + 1).padStart(2, "0")}</span>
              <span className="bar">
                <i key={i} className={lit ? "run" : undefined} style={{ ["--dur" as string]: `${DUR}ms` }} />
              </span>
              <span className="of">{String(n).padStart(2, "0")}</span>
            </>
          )}
        </div>
        {cur?.credit ? (
          <a key={cur.credit.href} className="hero-credit rise d5" href={cur.credit.href} aria-live="polite">
            <span className="k">{cur.credit.place}</span>
            <span className="t">{cur.credit.title}</span>
          </a>
        ) : (
          <span />
        )}
        <span className="hero-scroll rise d5" aria-hidden="true">
          Role
          <i />
        </span>
      </div>
    </section>
  );
}
