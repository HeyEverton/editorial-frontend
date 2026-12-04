import { useState, useEffect, useRef } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import {
  ArrowRight, ChevronDown, Check, Quote,
  Layers, Award, Target, Users, Zap, Eye, PenTool,
  BarChart3, Film, Image, BookOpen, Share2, Shield,
  Star, Play, Download, Menu, X
} from "lucide-react";
import { RunaLogo } from "./RunaLogo";
import { PaperTexture, SketchDotGrid } from "./AtelierTextures";
import { PLANS as plans } from "../plans";

const FONT = {
  display: "'Fraunces', Georgia, serif",
  sans: "'Plus Jakarta Sans', system-ui, sans-serif",
  mono: "'JetBrains Mono', monospace",
};

const T = {
  paper: "#F5F0E6",
  elevated: "#FAF7F2",
  subtle: "#EBE4D7",
  ink: "#1A1817",
  inkHover: "#2D2926",
  secondary: "#57524C",
  muted: "#8C857D",
  border: "#DDD5C7",
  borderStrong: "#1A1817",
  darkBg: "#161413",
  darkSurface: "#1F1C1A",
  darkHover: "#2A2623",
  darkBorder: "#332E2B",
  success: "#2E6F4E",
  successLight: "#7CCBA2",
};

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

const useReveal = (threshold = 0.12) => {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVis(true); o.disconnect(); } }, { threshold });
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return [ref, vis];
};

const R = ({ children, delay = 0, y = 24, style = {} }) => {
  const [ref, vis] = useReveal();
  return (
    <div ref={ref} style={{
      opacity: vis ? 1 : 0,
      transform: vis ? "none" : `translateY(${y}px)`,
      transition: `opacity 0.75s ${EASE} ${delay}s, transform 0.75s ${EASE} ${delay}s`,
      ...style,
    }}>{children}</div>
  );
};

const Rule = ({ style = {}, invert = false }) => (
  <div style={{ width: 56, height: 1.5, background: invert ? "rgba(245,240,230,0.22)" : T.ink, margin: "0 auto", borderRadius: 9999, ...style }} />
);

const Label = ({ children, invert = false }) => (
  <div style={{
    display: "inline-flex", alignItems: "center", gap: 10,
    fontFamily: FONT.mono, fontSize: 10, fontWeight: 500,
    letterSpacing: "0.22em", textTransform: "uppercase",
    color: invert ? "rgba(245,240,230,0.58)" : T.secondary, marginBottom: 20,
  }}>
    <span style={{ display: "block", width: 20, height: 1.5, background: invert ? "rgba(245,240,230,0.25)" : T.border }} />
    {children}
    <span style={{ display: "block", width: 20, height: 1.5, background: invert ? "rgba(245,240,230,0.25)" : T.border }} />
  </div>
);

const CTABtn = ({ children = "Acessar o Estúdio Runa", invert = false, large = false }) => {
  const [h, sH] = useState(false);
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate('/elite')}
      onMouseEnter={() => sH(true)}
      onMouseLeave={() => sH(false)}
      style={{
        fontFamily: FONT.sans,
        fontWeight: 700,
        fontSize: large ? 12 : 11,
        letterSpacing: large ? "0.18em" : "0.16em",
        textTransform: "uppercase",
        background: invert ? (h ? T.elevated : T.paper) : (h ? T.inkHover : T.ink),
        color: invert ? T.ink : T.paper,
        border: `1.5px solid ${invert ? T.paper : T.ink}`,
        borderRadius: 10,
        padding: large ? "18px 48px" : "13px 30px",
        cursor: "pointer",
        display: "inline-flex",
        alignItems: "center",
        gap: 12,
        transition: `all 180ms ${EASE}`,
        transform: h ? "translate(-1px, -1px)" : "none",
        boxShadow: invert
          ? (h ? "4px 4px 0 #0A0908" : "3px 3px 0 rgba(10,9,8,0.55)")
          : (h ? "4px 4px 0 #1A1817" : "3px 3px 0 rgba(26,24,23,0.22)"),
      }}
    >
      {children}
      <ArrowRight size={14} style={{ transition: `transform 200ms ${EASE}`, transform: h ? "translateX(4px)" : "none" }} />
    </button>
  );
};

/* ── NAVBAR ── */
const NAV_LINKS = [
  { name: "Solução", id: "solucao" },
  { name: "Presets", id: "presets" },
  { name: "Planos", id: "planos" },
  { name: "Recursos", id: "recursos" },
  { name: "FAQ", id: "faq" }
];

const Navbar = () => {
  const [sc, setSc] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [ctaHover, setCtaHover] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const h = () => setSc(window.scrollY > 40);
    window.addEventListener("scroll", h);
    return () => window.removeEventListener("scroll", h);
  }, []);

  const handleScrollTo = (id) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      <nav className="runa-nav" style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 200,
        height: 72, padding: "0 24px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: sc || menuOpen ? "rgba(250,247,242,0.95)" : "transparent",
        backdropFilter: sc || menuOpen ? "blur(16px)" : "none",
        borderBottom: sc || menuOpen ? `1.5px solid ${T.border}` : "1.5px solid transparent",
        transition: `all 300ms ${EASE}`,
      }}>
        <div
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          style={{ display: "flex", alignItems: "center", cursor: "pointer" }}
        >
          <RunaLogo
            variant="horizontal"
            size={28}
            showSubtitle
            subtitle="Arquitetura Editorial"
            className="!text-ink-primary"
          />
        </div>

        {/* Links Desktop */}
        <div className="runa-nav-links" style={{ gap: 36 }}>
          {NAV_LINKS.map(l => (
            <a
              key={l.id}
              href={`#${l.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleScrollTo(l.id);
              }}
              style={{
                fontFamily: FONT.sans,
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                textDecoration: "none",
                color: T.secondary,
                transition: `color 180ms ${EASE}`,
              }}
              onMouseEnter={e => e.currentTarget.style.color = T.ink}
              onMouseLeave={e => e.currentTarget.style.color = T.secondary}
            >
              {l.name}
            </a>
          ))}
        </div>

        {/* Botão Desktop */}
        <div className="runa-nav-cta">
          <button
            onClick={() => navigate('/elite')}
            onMouseEnter={() => setCtaHover(true)}
            onMouseLeave={() => setCtaHover(false)}
            style={{
              fontFamily: FONT.sans,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              background: ctaHover ? T.ink : T.elevated,
              color: ctaHover ? T.paper : T.ink,
              border: `1.5px solid ${T.ink}`,
              borderRadius: 10,
              padding: "9px 22px",
              cursor: "pointer",
              transition: `all 180ms ${EASE}`,
              transform: ctaHover ? "translate(-1px, -1px)" : "none",
              boxShadow: ctaHover ? "3px 3px 0 #1A1817" : "none",
            }}
          >
            Entrar
          </button>
        </div>

        {/* Botão Hamburguer Mobile */}
        <button
          type="button"
          className="runa-nav-mobile-btn"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
          style={{
            background: T.elevated,
            border: `1.5px solid ${T.ink}`,
            borderRadius: 10,
            color: T.ink,
            width: 40,
            height: 40,
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </nav>

      {/* Menu Mobile Suspenso */}
      {menuOpen && (
        <div
          className="runa-mobile-drawer"
          style={{
            position: "fixed",
            top: 72,
            left: 0,
            right: 0,
            zIndex: 199,
            background: "rgba(250,247,242,0.98)",
            backdropFilter: "blur(18px)",
            borderBottom: `1.5px solid ${T.borderStrong}`,
            padding: "24px",
            display: "flex",
            flexDirection: "column",
            gap: 16,
            boxShadow: "0 12px 32px rgba(26,24,23,0.12)",
          }}
        >
          {NAV_LINKS.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleScrollTo(l.id);
              }}
              style={{
                fontFamily: FONT.sans,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                textDecoration: "none",
                color: T.ink,
                padding: "10px 0",
                borderBottom: `1.5px solid ${T.border}`,
              }}
            >
              {l.name}
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              navigate('/elite');
            }}
            style={{
              marginTop: 8,
              fontFamily: FONT.sans,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              background: T.ink,
              color: T.paper,
              border: `1.5px solid ${T.ink}`,
              borderRadius: 10,
              boxShadow: "3px 3px 0 rgba(26,24,23,0.22)",
              padding: "14px 20px",
              cursor: "pointer",
              width: "100%",
            }}
          >
            Entrar no Estúdio
          </button>
        </div>
      )}
    </>
  );
};

/* ── VIDEO MODAL ("Ver como funciona") ── */
const VideoModal = ({ open, onClose }) => {
  const videoRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    videoRef.current?.play().catch(() => {});
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div onClick={onClose} role="dialog" aria-modal="true" aria-label="Como funciona o Estúdio Runa" style={{
      position: "fixed", inset: 0, zIndex: 500, background: "rgba(22,20,19,0.88)", backdropFilter: "blur(8px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: "100%", maxWidth: 1100, position: "relative",
        background: T.darkSurface, border: `1.5px solid ${T.darkBorder}`,
        borderRadius: 20, padding: 20, boxShadow: "6px 6px 0 #0A0908",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <span style={{ fontFamily: FONT.mono, fontWeight: 500, fontSize: 10, letterSpacing: "0.22em", textTransform: "uppercase", color: "rgba(245,240,230,0.65)" }}>
            Como funciona · 50s
          </span>
          <button
            onClick={onClose}
            aria-label="Fechar vídeo"
            style={{
              fontFamily: FONT.sans, fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase",
              background: T.darkHover, color: T.paper, border: `1.5px solid ${T.darkBorder}`,
              borderRadius: 10, padding: "8px 16px", cursor: "pointer",
              display: "inline-flex", alignItems: "center", gap: 6,
            }}
          >
            Fechar <X size={13} />
          </button>
        </div>
        <video
          ref={videoRef}
          src="/videos/runa_como_funciona_16x9.mp4"
          poster="/videos/runa_como_funciona_poster.jpg"
          controls autoPlay playsInline
          style={{
            width: "100%", aspectRatio: "16 / 9", display: "block",
            background: T.darkBg, borderRadius: 14, border: `1.5px solid ${T.darkBorder}`,
          }}
        />
      </div>
    </div>
  );
};

/* ── HERO ── */
const Hero = () => {
  const [ready, setReady] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [secHover, setSecHover] = useState(false);
  useEffect(() => { setTimeout(() => setReady(true), 80); }, []);
  const a = (d) => ({
    opacity: ready ? 1 : 0,
    transform: ready ? "none" : "translateY(22px)",
    transition: `opacity 0.85s ${EASE} ${d}s, transform 0.85s ${EASE} ${d}s`,
  });

  return (
    <section style={{
      minHeight: "100vh", background: T.paper, display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center", textAlign: "center",
      padding: "120px 24px 100px", position: "relative", overflow: "hidden",
    }}>
      <SketchDotGrid opacity={0.07} className="!text-ink-primary" />
      <div style={{ position: "absolute", top: "16%", left: "6%", width: 1.5, height: 90, background: "linear-gradient(180deg,transparent,rgba(26,24,23,0.16),transparent)" }} />
      <div style={{ position: "absolute", top: "22%", right: "6%", width: 1.5, height: 60, background: "linear-gradient(180deg,transparent,rgba(26,24,23,0.12),transparent)" }} />

      <div style={{ ...a(0.05), marginBottom: 24, position: "relative", zIndex: 2 }}>
        <RunaLogo variant="stacked" size={64} className="!text-ink-primary" />
      </div>

      <div style={{ ...a(0.12), display: "inline-flex", alignItems: "center", gap: 12, marginBottom: 34, padding: "7px 16px", background: T.elevated, border: `1.5px solid ${T.border}`, borderRadius: 9999, position: "relative", zIndex: 2 }}>
        <span style={{ display: "block", width: 16, height: 1.5, background: T.border }} />
        <span style={{ fontFamily: FONT.mono, fontWeight: 500, fontSize: 10, letterSpacing: "0.22em", textTransform: "uppercase", color: T.secondary }}>
          Runa Studio — Arquitetura Editorial de Elite
        </span>
        <span style={{ display: "block", width: 16, height: 1.5, background: T.border }} />
      </div>

      <h1 style={{ ...a(0.22), fontFamily: FONT.display, fontWeight: 700, fontSize: "clamp(48px,8vw,100px)", lineHeight: 0.98, color: T.ink, maxWidth: 1000, marginBottom: 10, letterSpacing: "-0.03em", position: "relative", zIndex: 2 }}>
        Transforme estratégia
      </h1>
      <h1 style={{ ...a(0.32), fontFamily: FONT.display, fontWeight: 400, fontStyle: "italic", fontSize: "clamp(48px,8vw,100px)", lineHeight: 0.98, color: T.secondary, opacity: 0.72, maxWidth: 1000, marginBottom: 40, letterSpacing: "-0.03em", position: "relative", zIndex: 2 }}>
        bruta em design irrefutável.
      </h1>

      <p style={{ ...a(0.42), fontFamily: FONT.sans, fontWeight: 400, fontSize: 16, lineHeight: 1.85, color: T.secondary, maxWidth: 560, marginBottom: 52, position: "relative", zIndex: 2 }}>
        A <strong style={{ fontWeight: 700, color: T.ink }}>Runa</strong> é a plataforma de Arquitetura Editorial e Direção Criativa com IA para estrategistas que não aceitam o básico. Da <strong style={{ fontWeight: 700, color: T.ink }}>engenharia de prompt</strong> à <strong style={{ fontWeight: 700, color: T.ink }}>exportação A3</strong> em minutos.
      </p>

      <div style={{ ...a(0.52), display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap", justifyContent: "center", marginBottom: 78, position: "relative", zIndex: 2 }}>
        <CTABtn large />
        <button
          onClick={() => setVideoOpen(true)}
          onMouseEnter={() => setSecHover(true)}
          onMouseLeave={() => setSecHover(false)}
          style={{
            fontFamily: FONT.sans, fontSize: 12, fontWeight: 600,
            color: T.ink, background: secHover ? T.subtle : T.elevated,
            border: `1.5px solid ${T.ink}`, borderRadius: 10,
            padding: "17px 26px", cursor: "pointer",
            display: "inline-flex", alignItems: "center", gap: 8,
            transition: `all 180ms ${EASE}`,
            boxShadow: secHover ? "2px 2px 0 #1A1817" : "none",
          }}
        >
          <Play size={12} fill={T.ink} /> Ver como funciona
        </button>
      </div>

      <div style={{ ...a(0.64), width: "100%", maxWidth: 860, position: "relative", zIndex: 2 }}>
        <div style={{
          background: T.darkBg,
          padding: "14px 14px 14px",
          border: `2px solid ${T.ink}`,
          borderRadius: 20,
          boxShadow: "6px 6px 0 #1A1817",
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, padding: "0 6px" }}>
            <div style={{ display: "flex", gap: 7 }}>
              {["#B8382C", "#B4690E", "#2E6F4E"].map(c => (
                <div key={c} style={{ width: 10, height: 10, borderRadius: "50%", background: c, opacity: 0.9 }} />
              ))}
            </div>
            <span style={{ fontFamily: FONT.mono, fontSize: 10, letterSpacing: "0.18em", color: "rgba(245,240,230,0.45)", textTransform: "uppercase" }}>
              runa.studio · preview
            </span>
          </div>
          <video
            // React não grava `muted` como atributo; sem isso o navegador bloqueia o autoplay
            ref={v => { if (v && !v.muted) { v.muted = true; v.play().catch(() => {}); } }}
            poster="/videos/runa_anuncio_16x9_poster.jpg"
            autoPlay muted loop playsInline preload="metadata"
            aria-label="Filme do Estúdio Runa"
            style={{ width: "100%", aspectRatio: "16 / 9", display: "block", background: T.darkBg, borderRadius: 12 }}
          >
            <source src="/videos/runa_anuncio_16x9.webm" type="video/webm" />
            <source src="/videos/runa_anuncio_16x9.mp4" type="video/mp4" />
          </video>
        </div>
      </div>
      <VideoModal open={videoOpen} onClose={() => setVideoOpen(false)} />

      <div style={{ position: "absolute", bottom: 32, left: "50%", transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, opacity: 0.4, color: T.ink }}>
        <span style={{ fontFamily: FONT.mono, fontSize: 9, letterSpacing: "0.24em", textTransform: "uppercase" }}>Scroll</span>
        <ChevronDown size={13} />
      </div>
    </section>
  );
};

/* ── FORMULA ── */
const pillars = [
  { icon: Target, num: "01", name: "Nicho", desc: "Defina o território onde sua marca opera com precisão cirúrgica." },
  { icon: Users, num: "02", name: "Público", desc: "Mapeie a audiência: comportamentos, desejos e gatilhos." },
  { icon: Zap, num: "03", name: "Dores", desc: "Identifique as fricções que sua estratégia irá dissolver." },
  { icon: BarChart3, num: "04", name: "Objetivo", desc: "KPIs reais: alcance, autoridade ou conversão direta." },
  { icon: PenTool, num: "05", name: "Tom de Voz", desc: "A personalidade editorial que ressoa com sua audiência." },
];

const Formula = () => (
  <section id="solucao" style={{ background: T.subtle, padding: "120px 24px", textAlign: "center", position: "relative", overflow: "hidden", borderTop: `1.5px solid ${T.border}`, borderBottom: `1.5px solid ${T.border}` }}>
    <SketchDotGrid opacity={0.06} className="!text-ink-primary" />
    <R style={{ marginBottom: 72, position: "relative", zIndex: 2 }}>
      <Label>Engenharia de Prompt Invisível</Label>
      <Rule style={{ marginBottom: 36 }} />
      <h2 style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: "clamp(34px,5vw,60px)", color: T.ink, maxWidth: 680, margin: "0 auto 20px", lineHeight: 1.08, letterSpacing: "-0.02em" }}>
        Briefing estratégico guiado.<br /><em style={{ fontStyle: "italic", color: T.secondary, fontWeight: 400 }}>Uma arquitetura completa.</em>
      </h2>
      <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 15, color: T.secondary, maxWidth: 480, margin: "0 auto", lineHeight: 1.8 }}>
        Sem prompts técnicos. O formulário extrai os pilares estratégicos e a IA gera o cronograma editorial.
      </p>
    </R>
    <div style={{ display: "flex", justifyContent: "center", gap: 18, flexWrap: "wrap", maxWidth: 1160, margin: "0 auto", position: "relative", zIndex: 2 }}>
      {pillars.map((p, i) => {
        const Icon = p.icon;
        return (
          <R key={i} delay={i * 0.08} style={{ flex: "1 1 190px", maxWidth: 216, zIndex: 1, display: "flex", flexDirection: "column" }}>
            <div
              style={{
                background: T.elevated,
                border: `1.5px solid ${T.border}`,
                borderRadius: 14,
                boxShadow: "0 2px 0 #DDD5C7",
                padding: "36px 22px 30px",
                textAlign: "center",
                transition: `transform 200ms ${EASE}, box-shadow 200ms ${EASE}, border-color 200ms ${EASE}`,
                flex: 1,
                display: "flex",
                flexDirection: "column",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.boxShadow = "4px 4px 0 #1A1817";
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.borderColor = T.borderStrong;
              }}
              onMouseLeave={e => {
                e.currentTarget.style.boxShadow = "0 2px 0 #DDD5C7";
                e.currentTarget.style.transform = "none";
                e.currentTarget.style.borderColor = T.border;
              }}
            >
              <div style={{
                width: 46, height: 46, border: `1.5px solid ${T.borderStrong}`, borderRadius: 10,
                background: T.paper, display: "flex", alignItems: "center", justifyContent: "center",
                margin: "0 auto 18px", flexShrink: 0,
              }}>
                <Icon size={18} color={T.ink} />
              </div>
              <div style={{ fontFamily: FONT.mono, fontWeight: 600, fontSize: 11, letterSpacing: "0.2em", color: T.muted, marginBottom: 8 }}>
                {p.num}
              </div>
              <h3 style={{ fontFamily: FONT.display, fontSize: 21, fontWeight: 600, color: T.ink, marginBottom: 10 }}>
                {p.name}
              </h3>
              <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 13, color: T.secondary, lineHeight: 1.68, marginTop: 0 }}>
                {p.desc}
              </p>
            </div>
          </R>
        );
      })}
    </div>
  </section>
);

/* ── DUAL BRAIN ── */
const DualBrain = () => (
  <section style={{ background: T.darkBg, padding: "124px 24px", position: "relative", overflow: "hidden" }}>
    <SketchDotGrid opacity={0.07} className="!text-paper" />
    <R style={{ textAlign: "center", marginBottom: 72, position: "relative", zIndex: 2 }}>
      <Label invert>O Cérebro Digital Duplo</Label>
      <Rule invert style={{ marginBottom: 36 }} />
      <h2 style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: "clamp(34px,5vw,60px)", color: T.paper, maxWidth: 660, margin: "0 auto 20px", lineHeight: 1.08, letterSpacing: "-0.02em" }}>
        Não é IA genérica.<br /><em style={{ fontStyle: "italic", color: "rgba(245,240,230,0.55)", fontWeight: 400 }}>É inteligência especializada.</em>
      </h2>
      <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 15, color: "rgba(245,240,230,0.58)", maxWidth: 460, margin: "0 auto", lineHeight: 1.8 }}>
        Dois perfis especializados. Juntos, formam o braço estratégico que você nunca teve.
      </p>
    </R>
    <div style={{ display: "flex", gap: 22, justifyContent: "center", flexWrap: "wrap", maxWidth: 920, margin: "0 auto", position: "relative", zIndex: 2 }}>
      {[
        { icon: Eye, name: "O Diretor Criativo", sub: "Impacto emocional e conversão", items: ["Ganchos magnéticos que param o scroll", "Legendas que vendem sem parecer venda", "Direções de arte de alto impacto", "CTAs calibrados por etapa do funil"] },
        { icon: Layers, name: "O Arquiteto Editorial", sub: "Hierarquia, fluxo e clareza estratégica", items: ["Hierarquia visual de conteúdo", "Organização e sequência editorial", "Coerência entre formatos e plataformas", "Mapeamento de jornada de autoridade"] },
      ].map((b, i) => (
        <R key={i} delay={i * 0.14} style={{ flex: "1 1 380px", maxWidth: 440, display: "flex" }}>
          <div
            style={{
              width: "100%",
              background: T.darkSurface,
              border: `1.5px solid ${T.darkBorder}`,
              borderRadius: 14,
              boxShadow: "0 2px 0 #0A0908",
              padding: "44px 38px",
              transition: `transform 200ms ${EASE}, box-shadow 200ms ${EASE}, border-color 200ms ${EASE}, background 200ms ${EASE}`,
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = T.darkHover;
              e.currentTarget.style.borderColor = T.paper;
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "4px 4px 0 #0A0908";
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = T.darkSurface;
              e.currentTarget.style.borderColor = T.darkBorder;
              e.currentTarget.style.transform = "none";
              e.currentTarget.style.boxShadow = "0 2px 0 #0A0908";
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 20 }}>
              <div style={{ width: 44, height: 44, border: `1.5px solid ${T.darkBorder}`, borderRadius: 10, background: T.darkBg, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <b.icon size={18} color={T.paper} />
              </div>
              <div>
                <h3 style={{ fontFamily: FONT.display, fontSize: 22, fontWeight: 600, color: T.paper }}>{b.name}</h3>
                <p style={{ fontFamily: FONT.mono, fontSize: 10, letterSpacing: "0.14em", color: "rgba(245,240,230,0.48)", textTransform: "uppercase", marginTop: 4 }}>{b.sub}</p>
              </div>
            </div>
            <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 13, marginTop: 28, padding: 0 }}>
              {b.items.map((item, j) => (
                <li key={j} style={{ display: "flex", alignItems: "flex-start", gap: 12, fontFamily: FONT.sans, fontSize: 14, color: "rgba(245,240,230,0.72)", fontWeight: 400, lineHeight: 1.6 }}>
                  <Check size={14} color={T.paper} style={{ marginTop: 4, flexShrink: 0, opacity: 0.7 }} />{item}
                </li>
              ))}
            </ul>
          </div>
        </R>
      ))}
    </div>
  </section>
);

/* ── PRESETS ── */
const presets = [
  {
    name: "Classic Gold",
    sub: "Dourado Atemporal",
    bg: "#FFFAF0",
    cardBg: "#FFFFFF",
    fg: "#1A1817",
    accent: "#8A6D3B",
    border: "rgba(138,109,59,0.28)",
    titleFont: "'Playfair Display', Georgia, serif",
    bodyFont: "'Inter', sans-serif",
    fontLabel: "Playfair + Inter",
    layoutMode: "classic",
    pattern: "radial-gradient(circle, rgba(138,109,59,0.16) 1px, transparent 1px)",
    patternSize: "20px 20px",
    sampleTitle: "Autoridade silenciosa em estética natural",
    sampleTag: "REELS · SESSÃO 01",
    desc: "Serifa clássica, espaços amplos e detalhes em dourado antigo. Para marcas que prezam tradição e autoridade.",
  },
  {
    name: "Dark Onyx",
    sub: "Onyx Premium",
    bg: "#0A0A0A",
    cardBg: "#161616",
    fg: "#FFFFFF",
    accent: "#3B82F6",
    border: "rgba(255,255,255,0.14)",
    titleFont: "'Syne', sans-serif",
    bodyFont: "'Montserrat', sans-serif",
    fontLabel: "Syne + Montserrat",
    layoutMode: "modern",
    pattern: "linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)",
    patternSize: "28px 28px",
    sampleTitle: "PRESENÇA MAGNÉTICA DE ALTO IMPACTO",
    sampleTag: "CARROSSEL · SESSÃO 02",
    desc: "Fundo absoluto com grade técnica e acento cobalto. Para marcas que dominam o digital com presença magnética.",
  },
  {
    name: "Modern Obsidian",
    sub: "Obsidiana Moderna",
    bg: "#1C1C1C",
    cardBg: "#262626",
    fg: "#F3F4F6",
    accent: "#D4D4D8",
    border: "rgba(255,255,255,0.12)",
    titleFont: "'Syne', sans-serif",
    bodyFont: "'Inter', sans-serif",
    fontLabel: "Syne + Inter",
    layoutMode: "modern",
    pattern: "linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)",
    patternSize: "24px 24px",
    sampleTitle: "SOFISTICAÇÃO SEM OSTENTAÇÃO",
    sampleTag: "ESTRATÉGIA · SESSÃO 03",
    desc: "Cinza obsidiana arquitetônico. Para agências que entregam rigor estratégico sem ostentação.",
  },
  {
    name: "Luxury Cream",
    sub: "Creme de Luxo",
    bg: "#FDFBF7",
    cardBg: "#F7F1E5",
    fg: "#2D2A26",
    accent: "#B8860B",
    border: "rgba(184,134,11,0.25)",
    titleFont: "'Cormorant Garamond', Georgia, serif",
    bodyFont: "'Montserrat', sans-serif",
    fontLabel: "Cormorant + Montserrat",
    layoutMode: "classic",
    pattern: "none",
    patternSize: "auto",
    sampleTitle: "Curadoria de Moda, Beleza & Lifestyle",
    sampleTag: "EDITORIAL · SESSÃO 04",
    desc: "Creme suave com serifa de alto contraste e ouro fosco. Para estrategistas de moda, beleza e lifestyle premium.",
  },
  {
    name: "Minimal Sand",
    sub: "Areia Minimal",
    bg: "#EDE4D3",
    cardBg: "#FAF6EE",
    fg: "#2C241E",
    accent: "#6B543E",
    border: "rgba(107,84,62,0.26)",
    titleFont: "'Plus Jakarta Sans', sans-serif",
    bodyFont: "'JetBrains Mono', monospace",
    fontLabel: "Jakarta + Mono",
    layoutMode: "minimal",
    pattern: "radial-gradient(circle, rgba(107,84,62,0.14) 1px, transparent 1px)",
    patternSize: "18px 18px",
    sampleTitle: "ARQUITETURA · BEM-ESTAR · ESSÊNCIA",
    sampleTag: "MINIMAL · SESSÃO 05",
    desc: "Tons terrosos orgânicos com tipografia limpa e espaçada. Para marcas de bem-estar, arquitetura e design sustentável.",
  },
];

const PresetsSection = () => {
  const [active, setActive] = useState(1);
  const p = presets[active];
  const isClassic = p.layoutMode === "classic";
  const isModern = p.layoutMode === "modern";
  const isMinimal = p.layoutMode === "minimal";

  return (
    <section id="presets" style={{ background: T.paper, padding: "124px 24px", position: "relative", overflow: "hidden" }}>
      <SketchDotGrid opacity={0.07} className="!text-ink-primary" />
      <R style={{ textAlign: "center", marginBottom: 56, position: "relative", zIndex: 2 }}>
        <Label>Estúdio de Edição em Tempo Real</Label>
        <Rule style={{ marginBottom: 36 }} />
        <h2 style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: "clamp(34px,5vw,60px)", color: T.ink, maxWidth: 660, margin: "0 auto 20px", lineHeight: 1.08, letterSpacing: "-0.02em" }}>
          Troque o preset.<br /><em style={{ fontStyle: "italic", color: T.secondary, fontWeight: 400 }}>Transforme a identidade.</em>
        </h2>
        <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 15, color: T.secondary, maxWidth: 460, margin: "0 auto", lineHeight: 1.8 }}>
          5 presets pré-calibrados. Um clique muda fonte, paleta e layout simultaneamente.
        </p>
      </R>
      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginBottom: 36, position: "relative", zIndex: 2 }}>
        {presets.map((pr, i) => (
          <button
            key={pr.name}
            type="button"
            onClick={() => setActive(i)}
            style={{
              fontFamily: FONT.sans,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              padding: "10px 20px",
              borderRadius: 10,
              border: "1.5px solid",
              borderColor: i === active ? T.ink : T.border,
              background: i === active ? T.ink : T.elevated,
              color: i === active ? T.paper : T.secondary,
              boxShadow: i === active ? "3px 3px 0 rgba(26,24,23,0.22)" : "none",
              cursor: "pointer",
              transition: `all 180ms ${EASE}`,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span style={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              background: pr.bg,
              border: `1.5px solid ${i === active ? T.paper : pr.accent}`,
              display: "inline-block",
              flexShrink: 0,
            }} />
            {pr.name}
          </button>
        ))}
      </div>
      <div style={{ maxWidth: 780, margin: "0 auto", position: "relative", zIndex: 2 }}>
        <div
          key={p.name}
          style={{
            backgroundColor: p.bg,
            backgroundImage: p.pattern,
            backgroundSize: p.patternSize,
            border: `2px solid ${T.ink}`,
            borderRadius: 14,
            padding: "48px 50px",
            position: "relative",
            overflow: "hidden",
            boxShadow: "4px 4px 0 #1A1817",
            transition: `all 260ms ${EASE}`,
          }}
        >
          {/* Barra superior de acento */}
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: isModern ? 5 : 3, background: p.accent }} />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: 24,
              flexWrap: "wrap",
              gap: 16,
              borderLeft: isClassic ? `4px solid ${p.accent}` : isMinimal ? `1px solid ${p.accent}` : "none",
              paddingLeft: isClassic ? 20 : isMinimal ? 14 : 0,
              borderTop: isModern ? `1px solid ${p.border}` : "none",
              paddingTop: isModern ? 18 : 0,
            }}
          >
            <div>
              <div style={{
                fontFamily: FONT.mono,
                fontWeight: 600,
                fontSize: 10,
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: p.accent,
                marginBottom: 8,
              }}>
                {p.sub} · {p.fontLabel}
              </div>
              <h3 style={{
                fontFamily: p.titleFont,
                fontSize: isMinimal ? 24 : 34,
                fontWeight: isMinimal ? 400 : 700,
                fontStyle: isClassic ? "italic" : "normal",
                letterSpacing: isMinimal ? "0.22em" : isModern ? "-0.03em" : "-0.01em",
                textTransform: isMinimal || isModern ? "uppercase" : "none",
                color: isClassic ? p.accent : p.fg,
                lineHeight: 1.1,
              }}>
                {p.name}
              </h3>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {[p.bg, p.cardBg, p.accent, p.fg].map((swatch, idx) => (
                <div
                  key={idx}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 6,
                    background: swatch,
                    border: `1.5px solid ${p.border}`,
                  }}
                />
              ))}
            </div>
          </div>

          <p style={{
            fontFamily: p.bodyFont,
            fontWeight: 400,
            fontSize: 14,
            color: p.fg,
            opacity: 0.78,
            lineHeight: 1.75,
            maxWidth: 520,
            marginBottom: 24,
          }}>
            {p.desc}
          </p>

          {/* Mini-amostra viva do layout do documento */}
          <div style={{
            background: p.cardBg,
            border: `1px solid ${p.border}`,
            borderLeft: `3px solid ${p.accent}`,
            borderRadius: 10,
            padding: "18px 20px",
            marginBottom: 24,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}>
            <div>
              <div style={{ fontFamily: FONT.mono, fontSize: 9, letterSpacing: "0.2em", color: p.accent, marginBottom: 4, textTransform: "uppercase" }}>
                {p.sampleTag}
              </div>
              <div style={{
                fontFamily: p.titleFont,
                fontSize: isMinimal ? 14 : 18,
                fontWeight: 600,
                fontStyle: isClassic ? "italic" : "normal",
                letterSpacing: isMinimal ? "0.14em" : "0em",
                color: p.fg,
              }}>
                {p.sampleTitle}
              </div>
            </div>
            <span style={{
              fontFamily: FONT.mono,
              fontSize: 9,
              fontWeight: 600,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              padding: "6px 12px",
              borderRadius: 6,
              background: p.accent,
              color: p.bg,
            }}>
              {p.layoutMode}
            </span>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[p.fontLabel, `Layout ${p.layoutMode}`, "Paleta exclusiva"].map(tag => (
              <span key={tag} style={{
                fontFamily: FONT.mono, fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase",
                padding: "6px 12px", borderRadius: 6, border: `1px solid ${p.border}`, color: p.fg, opacity: 0.78,
              }}>
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

/* ── MULTI FORMAT ── */
const formats = [
  { icon: Film, name: "Scripts de Reels", tag: "Vídeo", desc: "Ganchos de abertura, cenas numeradas, transições e sugestão de áudio — prontos para execução.", chips: ["Gancho 3s", "Cenas", "CTA", "Áudio"] },
  { icon: Layers, name: "Design de Carrosséis", tag: "Carrossel", desc: "Briefing visual tela a tela. Cada slide com texto, direção de arte e hierarquia tipográfica.", chips: ["Slide a slide", "Gancho visual", "Hierarquia", "Copy"] },
  { icon: Image, name: "Posts & Memes Estáticos", tag: "Post", desc: "Composições visuais prontas com paleta, fonte e copy definidos por objetivo de engajamento.", chips: ["Composição", "Copy", "Paleta", "Formato"] },
  { icon: BookOpen, name: "Stories Estratégicos", tag: "Stories", desc: "Sequências de 3 a 5 stories com fluxo narrativo, calls-to-action e timing de publicação.", chips: ["3-5 stories", "Narrativa", "CTA", "Timing"] },
];

const MultiFormat = () => (
  <section id="recursos" style={{ background: T.elevated, padding: "124px 24px", borderTop: `1.5px solid ${T.border}` }}>
    <R style={{ textAlign: "center", marginBottom: 72 }}>
      <Label>Arquitetura Multi-Formato</Label>
      <Rule style={{ marginBottom: 36 }} />
      <h2 style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: "clamp(34px,5vw,60px)", color: T.ink, maxWidth: 640, margin: "0 auto 20px", lineHeight: 1.08, letterSpacing: "-0.02em" }}>
        Uma estratégia.<br /><em style={{ fontStyle: "italic", color: T.secondary, fontWeight: 400 }}>Todos os formatos.</em>
      </h2>
      <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 15, color: T.secondary, maxWidth: 460, margin: "0 auto", lineHeight: 1.8 }}>
        Reels, Carrosséis, Posts e Stories gerados de forma coerente — alinhados à mesma arquitetura.
      </p>
    </R>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(250px,1fr))", gap: 20, maxWidth: 1120, margin: "0 auto" }}>
      {formats.map((f, i) => {
        const Icon = f.icon;
        return (
          <R key={i} delay={i * 0.08} style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                background: T.paper,
                border: `1.5px solid ${T.border}`,
                borderRadius: 14,
                boxShadow: "0 2px 0 #DDD5C7",
                padding: "36px 28px",
                transition: `transform 200ms ${EASE}, box-shadow 200ms ${EASE}, border-color 200ms ${EASE}, background 200ms ${EASE}`,
                flex: 1,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = T.elevated;
                e.currentTarget.style.boxShadow = "4px 4px 0 #1A1817";
                e.currentTarget.style.borderColor = T.borderStrong;
                e.currentTarget.style.transform = "translateY(-2px)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = T.paper;
                e.currentTarget.style.boxShadow = "0 2px 0 #DDD5C7";
                e.currentTarget.style.borderColor = T.border;
                e.currentTarget.style.transform = "none";
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 22 }}>
                  <div style={{ width: 42, height: 42, border: `1.5px solid ${T.borderStrong}`, borderRadius: 10, background: T.elevated, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Icon size={17} color={T.ink} />
                  </div>
                  <span style={{ fontFamily: FONT.mono, fontSize: 10, fontWeight: 500, letterSpacing: "0.14em", textTransform: "uppercase", color: T.secondary, background: T.subtle, border: `1px solid ${T.border}`, borderRadius: 6, padding: "4px 10px" }}>
                    {f.tag}
                  </span>
                </div>
                <h3 style={{ fontFamily: FONT.display, fontSize: 22, fontWeight: 600, color: T.ink, marginBottom: 10 }}>{f.name}</h3>
                <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 13, color: T.secondary, lineHeight: 1.72, marginBottom: 22 }}>{f.desc}</p>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: "auto" }}>
                {f.chips.map(c => (
                  <span key={c} style={{ fontFamily: FONT.mono, fontSize: 9, letterSpacing: "0.12em", textTransform: "uppercase", padding: "4px 9px", borderRadius: 6, border: `1px solid ${T.border}`, background: T.elevated, color: T.secondary }}>
                    {c}
                  </span>
                ))}
              </div>
            </div>
          </R>
        );
      })}
    </div>
  </section>
);

/* ── A3 SHOWCASE ── */
const A3Showcase = () => (
  <section style={{ background: T.darkBg, padding: "136px 24px", textAlign: "center", position: "relative", overflow: "hidden" }}>
    <SketchDotGrid opacity={0.07} className="!text-paper" />
    <R style={{ marginBottom: 72, position: "relative", zIndex: 2 }}>
      <Label invert>O Troféu de Entrega</Label>
      <Rule invert style={{ marginBottom: 40 }} />
      <h2 style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: "clamp(38px,6vw,76px)", color: T.paper, maxWidth: 800, margin: "0 auto 24px", lineHeight: 1.05, letterSpacing: "-0.025em" }}>
        O PDF A3<br /><em style={{ fontStyle: "italic", color: "rgba(245,240,230,0.55)", fontWeight: 400 }}>que encanta qualquer cliente.</em>
      </h2>
      <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 15, color: "rgba(245,240,230,0.58)", maxWidth: 480, margin: "0 auto 56px", lineHeight: 1.8 }}>
        Não é uma lista. É um documento de agência elite em A3 — o padrão de consultorias que cobram cinco dígitos por um planejamento.
      </p>
    </R>
    <R delay={0.14} style={{ maxWidth: 740, margin: "0 auto 72px", position: "relative", zIndex: 2 }}>
      <div style={{
        background: T.elevated,
        aspectRatio: "1.41 / 1",
        padding: "44px 52px",
        position: "relative",
        overflow: "hidden",
        borderRadius: 20,
        boxShadow: "6px 6px 0 #0A0908",
        border: `2px solid ${T.paper}`,
      }}>
        <SketchDotGrid opacity={0.05} className="!text-ink-primary" />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 4, background: T.ink }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 30, position: "relative" }}>
          <div style={{ textAlign: "left" }}>
            <div style={{ fontFamily: FONT.mono, fontSize: 9, letterSpacing: "0.24em", textTransform: "uppercase", color: T.muted, marginBottom: 8 }}>
              Runa · Documento Estratégico
            </div>
            <h3 style={{ fontFamily: FONT.display, fontSize: 28, fontWeight: 700, color: T.ink }}>Planejamento Estratégico</h3>
          </div>
          <div style={{ fontFamily: FONT.mono, fontSize: 9, letterSpacing: "0.14em", color: T.muted, textAlign: "right", lineHeight: 1.7 }}>
            <div>Versão 2.0</div>
            <div>Formato A3</div>
            <div style={{ color: T.ink, marginTop: 2, fontWeight: 700 }}>Runa Studio</div>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 12, position: "relative" }}>
          {[...Array(6)].map((_, i) => (
            <div key={i} style={{
              height: i < 3 ? 56 : 38,
              background: i === 0 ? T.subtle : T.paper,
              border: `1.5px solid ${i === 0 ? T.ink : T.border}`,
              borderRadius: 8,
              overflow: "hidden",
            }}>
              <div style={{ height: 3, background: i === 0 ? T.ink : "transparent" }} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 10, position: "relative" }}>
          {[70, 30].map((w, i) => (
            <div key={i} style={{ flex: w, height: 68, background: T.paper, border: `1.5px solid ${T.border}`, borderRadius: 8 }} />
          ))}
        </div>
        <div style={{ position: "absolute", bottom: 24, right: 48, display: "flex", gap: 22, alignItems: "center" }}>
          {["Designer", "Social Media", "Agência"].map(r => (
            <div key={r} style={{ textAlign: "center" }}>
              <div style={{ width: 44, height: 1.5, background: T.border, marginBottom: 5 }} />
              <span style={{ fontFamily: FONT.mono, fontSize: 8, letterSpacing: "0.14em", textTransform: "uppercase", color: T.muted }}>{r}</span>
            </div>
          ))}
        </div>
      </div>
    </R>
    <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap", maxWidth: 980, margin: "0 auto", position: "relative", zIndex: 2 }}>
      {[{ icon: Award, text: "Layout de agência de alto padrão" }, { icon: Share2, text: "Assinatura tripla: Designer, SM, Agência" }, { icon: Download, text: "Exportação em alta resolução" }, { icon: Shield, text: "Marca d'água personalizada" }].map((b, i) => {
        const Icon = b.icon;
        return (
          <R key={i} delay={i * 0.07}>
            <div
              style={{
                background: T.darkSurface,
                border: `1.5px solid ${T.darkBorder}`,
                borderRadius: 14,
                padding: "20px 24px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                minWidth: 220,
                transition: `all 200ms ${EASE}`,
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = T.darkHover;
                e.currentTarget.style.borderColor = T.paper;
                e.currentTarget.style.transform = "translateY(-2px)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = T.darkSurface;
                e.currentTarget.style.borderColor = T.darkBorder;
                e.currentTarget.style.transform = "none";
              }}
            >
              <Icon size={16} color={T.paper} style={{ opacity: 0.72 }} />
              <span style={{ fontFamily: FONT.sans, fontWeight: 500, fontSize: 13, color: "rgba(245,240,230,0.78)" }}>{b.text}</span>
            </div>
          </R>
        );
      })}
    </div>
  </section>
);

/* ── SOCIAL PROOF ── */
const testimonials = [
  { quote: "Desde que comecei a entregar o A3, ninguém mais questiona o valor do meu serviço. O formato fala por si.", name: "Camila Rodrigues", role: "Estrategista de Conteúdo · SP" },
  { quote: "A pergunta sobre Objetivo me fez perceber que eu nunca havia definido um KPI real para nenhum cliente. Mudou minha abordagem.", name: "Rafael Mendes", role: "Head de Conteúdo · Agência NORD" },
  { quote: "O preset Dark Onyx é o layout mais elegante que já vi em um planejamento editorial. Clientes ficam impressionados.", name: "Beatriz Alves", role: "Diretora Criativa · Studio Forma" },
];

const Social = () => (
  <section style={{ background: T.subtle, padding: "120px 24px", borderTop: `1.5px solid ${T.border}`, borderBottom: `1.5px solid ${T.border}` }}>
    <R style={{ textAlign: "center", marginBottom: 64 }}>
      <Label>Prova Social</Label>
      <Rule style={{ marginBottom: 36 }} />
      <h2 style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: "clamp(30px,4.5vw,52px)", color: T.ink, maxWidth: 560, margin: "0 auto", letterSpacing: "-0.02em" }}>
        Estrategistas que cobram pelo que entregam.
      </h2>
    </R>
    <R style={{ marginBottom: 64 }}>
      <div style={{ display: "flex", gap: 32, justifyContent: "center", alignItems: "center", flexWrap: "wrap", opacity: 0.55 }}>
        {["ESTRATÉGIA", "DIREÇÃO DE ARTE", "SOCIAL MEDIA", "AGÊNCIAS BOUTIQUE", "CONSULTORIA EDITORIAL"].map(l => (
          <span key={l} style={{ fontFamily: FONT.mono, fontWeight: 500, fontSize: 10, letterSpacing: "0.24em", color: T.secondary, textTransform: "uppercase" }}>
            {l}
          </span>
        ))}
      </div>
    </R>
    <div style={{ display: "flex", gap: 20, justifyContent: "center", flexWrap: "wrap", maxWidth: 1060, margin: "0 auto" }}>
      {testimonials.map((t, i) => (
        <R key={i} delay={i * 0.1} style={{ flex: "1 1 280px", maxWidth: 336, display: "flex", flexDirection: "column" }}>
          <div
            style={{
              background: T.elevated,
              border: `1.5px solid ${T.border}`,
              borderRadius: 14,
              boxShadow: "0 2px 0 #DDD5C7",
              padding: "36px 32px",
              textAlign: "left",
              transition: `transform 200ms ${EASE}, box-shadow 200ms ${EASE}, border-color 200ms ${EASE}`,
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
            onMouseEnter={e => {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "4px 4px 0 #1A1817";
              e.currentTarget.style.borderColor = T.borderStrong;
            }}
            onMouseLeave={e => {
              e.currentTarget.style.transform = "none";
              e.currentTarget.style.boxShadow = "0 2px 0 #DDD5C7";
              e.currentTarget.style.borderColor = T.border;
            }}
          >
            <div>
              <Quote size={18} color={T.ink} style={{ marginBottom: 16, opacity: 0.2 }} />
              <p style={{ fontFamily: FONT.display, fontStyle: "italic", fontSize: 17, fontWeight: 400, color: T.ink, lineHeight: 1.72, marginBottom: 24 }}>
                "{t.quote}"
              </p>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: "auto", paddingTop: 16, borderTop: `1px solid ${T.border}` }}>
              <div style={{ width: 32, height: 32, border: `1.5px solid ${T.borderStrong}`, borderRadius: 8, background: T.paper, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Star size={12} color={T.ink} fill={T.ink} />
              </div>
              <div>
                <div style={{ fontFamily: FONT.sans, fontSize: 12, fontWeight: 700, color: T.ink }}>{t.name}</div>
                <div style={{ fontFamily: FONT.mono, fontSize: 10, color: T.muted, marginTop: 2 }}>{t.role}</div>
              </div>
            </div>
          </div>
        </R>
      ))}
    </div>
  </section>
);

/* ── FAQ ── */
const faqs = [
  { q: "Preciso saber usar IA para aproveitar a ferramenta?", a: "Não. O formulário foi projetado para estrategistas que dominam marketing, não tecnologia. Você preenche o briefing estratégico guiado e a Runa executa a engenharia de prompt de forma completamente invisível." },
  { q: "Meus dados e os dos meus clientes são seguros?", a: "Sim. Toda comunicação é criptografada em trânsito (HTTPS/TLS). Seus projetos ficam armazenados com isolamento na sua conta no banco de dados da Runa para você editar e exportar quando quiser, e os briefings são processados pela API do Google Gemini apenas para estruturar o seu documento. Você tem controle total para editar ou excluir seus projetos a qualquer momento." },
  { q: "O PDF A3 pode ser personalizado com minha marca?", a: "Sim. Nos planos Estrategista e Boutique você pode adicionar logotipo, marca d'água e a assinatura tripla (Designer, Social Media, Agência) antes de exportar. No plano Boutique você também ativa o modo White-Label total no PDF e no Link Interativo de Aprovação." },
  { q: "Qual a diferença para geradores de posts genéricos?", a: "Geradores criam conteúdo avulso. A Runa gera uma estratégia integrada — pilares, formatos, cronograma, scripts e layout visual — com um documento de agência para apresentar ao cliente." },
  { q: "Funciona para qualquer nicho de mercado?", a: "Sim. O briefing estratégico guiado funciona em dezenas de nichos. Quanto mais específico você for nas respostas dos pilares estratégicos, mais precisa e personalizada será a arquitetura gerada." },
  { q: "Posso trocar o preset depois de gerar a arquitetura?", a: "Sim. O Estúdio de Edição em Tempo Real permite trocar o preset a qualquer momento — fonte, cor e layout se atualizam instantaneamente sem perder o conteúdo gerado." },
];

const FAQItem = ({ faq, i }) => {
  const [open, setOpen] = useState(false);
  return (
    <R delay={i * 0.04}>
      <div style={{ borderBottom: `1.5px solid ${T.border}` }}>
        <button onClick={() => setOpen(!open)} style={{ width: "100%", background: "none", border: "none", cursor: "pointer", padding: "24px 0", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 24 }}>
          <span style={{ fontFamily: FONT.display, fontSize: 19, fontWeight: 500, color: T.ink, textAlign: "left", lineHeight: 1.35 }}>{faq.q}</span>
          <ChevronDown size={16} color={T.ink} style={{ flexShrink: 0, opacity: 0.55, transition: `transform 260ms ${EASE}`, transform: open ? "rotate(180deg)" : "none" }} />
        </button>
        <div style={{ overflow: "hidden", maxHeight: open ? 260 : 0, transition: `max-height 360ms ${EASE}` }}>
          <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 14, color: T.secondary, lineHeight: 1.82, paddingBottom: 24 }}>{faq.a}</p>
        </div>
      </div>
    </R>
  );
};

const FAQ = () => (
  <section id="faq" style={{ background: T.paper, padding: "120px 24px" }}>
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <R style={{ textAlign: "center", marginBottom: 56 }}>
        <Label>Dúvidas Frequentes</Label>
        <Rule style={{ marginBottom: 36 }} />
        <h2 style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: "clamp(30px,4.5vw,52px)", color: T.ink, letterSpacing: "-0.02em" }}>
          Perguntas que importam.
        </h2>
      </R>
      {faqs.map((f, i) => <FAQItem key={i} faq={f} i={i} />)}
    </div>
  </section>
);

/* ── FINAL CTA ── */
const FinalCTA = () => (
  <section style={{ background: T.darkBg, padding: "148px 24px", textAlign: "center", position: "relative", overflow: "hidden" }}>
    <SketchDotGrid opacity={0.07} className="!text-paper" />
    <R style={{ position: "relative", zIndex: 2 }}>
      <Label invert>Acesso Antecipado</Label>
      <Rule invert style={{ marginBottom: 44 }} />
      <h2 style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: "clamp(44px,7vw,92px)", color: T.paper, maxWidth: 780, margin: "0 auto 24px", lineHeight: 1.02, letterSpacing: "-0.03em" }}>
        Entre para o<br /><em style={{ fontStyle: "italic", color: "rgba(245,240,230,0.55)", fontWeight: 400 }}>Estúdio Runa.</em>
      </h2>
      <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 15, color: "rgba(245,240,230,0.58)", maxWidth: 440, margin: "0 auto 52px", lineHeight: 1.85 }}>
        Estrategistas premium não entregam listas. Entregam arquitetura. Sua próxima entrega pode mudar a percepção do seu trabalho para sempre.
      </p>
      <CTABtn large invert />
      <div style={{ marginTop: 36, display: "flex", justifyContent: "center", gap: 32, flexWrap: "wrap" }}>
        {["Sem cartão de crédito", "Exportação A3 inclusa", "Suporte prioritário"].map((b, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: FONT.mono, fontSize: 11, color: "rgba(245,240,230,0.55)" }}>
            <Check size={13} color={T.paper} style={{ opacity: 0.7 }} /> {b}
          </div>
        ))}
      </div>
    </R>
  </section>
);

/* ── FOOTER ── */
const Footer = () => (
  <footer style={{ background: T.darkBg, padding: "48px 24px", borderTop: `1.5px solid ${T.darkBorder}` }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 24, maxWidth: 1200, margin: "0 auto" }}>
      <RunaLogo variant="horizontal" size={28} className="text-paper !text-paper" />
      <div style={{ display: "flex", gap: 28, flexWrap: "wrap" }}>
        <Link
          to="/privacidade"
          style={{ fontFamily: FONT.sans, fontSize: 11, fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", textDecoration: "none", color: "rgba(245,240,230,0.58)", transition: `color 180ms ${EASE}` }}
          onMouseEnter={e => e.currentTarget.style.color = T.paper}
          onMouseLeave={e => e.currentTarget.style.color = "rgba(245,240,230,0.58)"}
        >
          Privacidade
        </Link>
        <Link
          to="/termos"
          style={{ fontFamily: FONT.sans, fontSize: 11, fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", textDecoration: "none", color: "rgba(245,240,230,0.58)", transition: `color 180ms ${EASE}` }}
          onMouseEnter={e => e.currentTarget.style.color = T.paper}
          onMouseLeave={e => e.currentTarget.style.color = "rgba(245,240,230,0.58)"}
        >
          Termos de Uso
        </Link>
        <a
          href="mailto:contato@useruna.com"
          style={{ fontFamily: FONT.sans, fontSize: 11, fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", textDecoration: "none", color: "rgba(245,240,230,0.58)", transition: `color 180ms ${EASE}` }}
          onMouseEnter={e => e.currentTarget.style.color = T.paper}
          onMouseLeave={e => e.currentTarget.style.color = "rgba(245,240,230,0.58)"}
        >
          Contato
        </a>
      </div>
      <span style={{ fontFamily: FONT.mono, fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(245,240,230,0.38)" }}>
        © 2026 RUNA. TODOS OS DIREITOS RESERVADOS.
      </span>
    </div>
  </footer>
);

/* ════════════════════════════
   PRICING
════════════════════════════ */
const PricingCard = ({ plan, index, cycle }) => {
  const [hov, setHov] = useState(false);
  const f = plan.featured;
  const isAnual = cycle === 'anual';
  const price = isAnual ? plan.priceAnual : plan.priceMensal;
  const period = isAnual ? plan.periodAnual : plan.periodMensal;

  return (
    <R delay={index * 0.1} style={{ flex: "1 1 290px", maxWidth: 360, display: "flex" }}>
      <div
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        style={{
          width: "100%",
          background: f ? T.darkBg : T.elevated,
          border: f ? `2px solid ${T.borderStrong}` : `1.5px solid ${hov ? T.borderStrong : T.border}`,
          borderRadius: 14,
          padding: "46px 34px 38px",
          display: "flex",
          flexDirection: "column",
          position: "relative",
          overflow: "hidden",
          transform: hov ? "translateY(-2px)" : "none",
          boxShadow: f
            ? (hov ? "6px 6px 0 #1A1817" : "4px 4px 0 #1A1817")
            : (hov ? "4px 4px 0 #1A1817" : "0 2px 0 #DDD5C7"),
          transition: `transform 200ms ${EASE}, box-shadow 200ms ${EASE}, border-color 200ms ${EASE}`,
          zIndex: f ? 2 : 1,
        }}
      >
        {f && <SketchDotGrid opacity={0.07} className="!text-paper" />}

        {/* tag */}
        {plan.tag && (
          <div style={{
            position: "absolute", top: 20, right: 20,
            fontFamily: FONT.mono, fontWeight: 600,
            fontSize: 9, letterSpacing: "0.18em", textTransform: "uppercase",
            color: f ? T.ink : T.paper,
            background: f ? T.paper : T.ink,
            borderRadius: 6,
            padding: "5px 10px",
            zIndex: 2,
          }}>{plan.tag}</div>
        )}

        {/* header */}
        <div style={{ marginBottom: 28, position: "relative", zIndex: 2 }}>
          <div style={{
            fontFamily: FONT.mono, fontWeight: 500,
            fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase",
            color: f ? "rgba(245,240,230,0.52)" : T.muted, marginBottom: 8,
          }}>{plan.sub}</div>
          <h3 style={{
            fontFamily: FONT.display, fontWeight: 700,
            fontSize: 28, color: f ? T.paper : T.ink, marginBottom: 8,
          }}>{plan.name}</h3>
          <p style={{
            fontFamily: FONT.sans, fontWeight: 400,
            fontSize: 13, color: f ? "rgba(245,240,230,0.62)" : T.secondary,
            lineHeight: 1.6,
          }}>{plan.audience}</p>
        </div>

        {/* price */}
        <div style={{ marginBottom: 30, display: "flex", flexDirection: "column", gap: 4, position: "relative", zIndex: 2 }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 5 }}>
            <span style={{
              fontFamily: FONT.display, fontStyle: "italic",
              fontSize: 14, fontWeight: 400,
              color: f ? "rgba(245,240,230,0.6)" : T.secondary,
              marginBottom: 10,
            }}>R$</span>
            <span style={{
              fontFamily: FONT.display, fontWeight: 700,
              fontSize: 54, lineHeight: 1, letterSpacing: "-0.03em",
              color: f ? T.paper : T.ink,
            }}>{price}</span>
            <span style={{
              fontFamily: FONT.mono, fontSize: 11,
              color: f ? "rgba(245,240,230,0.5)" : T.muted,
              marginBottom: 10, letterSpacing: "0.08em",
            }}>{period}</span>
          </div>
          {isAnual && plan.equivalentMensalAnual && (
            <span style={{
              fontFamily: FONT.mono, fontSize: 11, fontWeight: 500,
              color: f ? T.successLight : T.success, marginTop: 2,
            }}>
              {plan.equivalentMensalAnual}
            </span>
          )}
        </div>

        {/* divider */}
        <div style={{ height: 1.5, background: f ? T.darkBorder : T.border, marginBottom: 28, position: "relative", zIndex: 2 }} />

        {/* features */}
        <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 13, flex: 1, marginBottom: 36, padding: 0, position: "relative", zIndex: 2 }}>
          {plan.items.map((item, i) => (
            <li key={i} style={{ display: "flex", alignItems: "flex-start", gap: 11 }}>
              <Check
                size={14}
                color={f ? T.paper : T.ink}
                style={{ flexShrink: 0, marginTop: 3, opacity: f ? 0.8 : 0.9 }}
              />
              <span style={{
                fontFamily: FONT.sans, fontWeight: 400,
                fontSize: 13, lineHeight: 1.58,
                color: f ? "rgba(245,240,230,0.74)" : T.secondary,
              }}>{item}</span>
            </li>
          ))}
        </ul>

        {/* CTA */}
        <div style={{ position: "relative", zIndex: 2 }}>
          <PricingCTA plan={plan} cycle={cycle} />
        </div>
      </div>
    </R>
  );
};

const PricingCTA = ({ plan, cycle }) => {
  const [h, sH] = useState(false);
  const f = plan.featured;
  const navigate = useNavigate();

  const handleSelectPlan = () => {
    sessionStorage.setItem('selected_plan_id', plan.id);
    sessionStorage.setItem('selected_billing_cycle', cycle);
    navigate(`/checkout?plan=${plan.id}&cycle=${cycle}`);
  };

  return (
    <button
      onClick={handleSelectPlan}
      onMouseEnter={() => sH(true)}
      onMouseLeave={() => sH(false)}
      style={{
        fontFamily: FONT.sans,
        fontWeight: 700,
        fontSize: 11,
        letterSpacing: "0.16em",
        textTransform: "uppercase",
        width: "100%",
        padding: "15px 22px",
        borderRadius: 10,
        background: f ? (h ? T.elevated : T.paper) : (h ? T.ink : T.elevated),
        color: f ? T.ink : (h ? T.paper : T.ink),
        border: `1.5px solid ${f ? T.paper : T.ink}`,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        transition: `all 180ms ${EASE}`,
        transform: h ? "translate(-1px, -1px)" : "none",
        boxShadow: f
          ? (h ? "4px 4px 0 #0A0908" : "3px 3px 0 rgba(10,9,8,0.55)")
          : (h ? "4px 4px 0 #1A1817" : "none"),
      }}
    >
      {plan.cta}
      <ArrowRight size={13} style={{ transition: `transform 200ms ${EASE}`, transform: h ? "translateX(4px)" : "none" }} />
    </button>
  );
};

const Pricing = () => {
  const [cycle, setCycle] = useState('mensal');

  return (
    <section id="planos" style={{ background: T.paper, padding: "128px 24px", position: "relative", overflow: "hidden", borderTop: `1.5px solid ${T.border}` }}>
      <SketchDotGrid opacity={0.07} className="!text-ink-primary" />

      <R style={{ textAlign: "center", marginBottom: 52, position: "relative", zIndex: 2 }}>
        <Label>Planos & Preços</Label>
        <Rule style={{ marginBottom: 36 }} />
        <h2 style={{
          fontFamily: FONT.display, fontWeight: 500,
          fontSize: "clamp(34px,5vw,60px)", color: T.ink,
          maxWidth: 680, margin: "0 auto 20px", lineHeight: 1.08, letterSpacing: "-0.02em",
        }}>
          Escolha o nível<br />
          <em style={{ fontStyle: "italic", color: T.secondary, fontWeight: 400 }}>da sua arquitetura.</em>
        </h2>
        <p style={{
          fontFamily: FONT.sans, fontWeight: 400,
          fontSize: 15, color: T.secondary, maxWidth: 480,
          margin: "0 auto", lineHeight: 1.8,
        }}>
          De criadores solo a agências de alta performance — cada plano foi calibrado para elevar sua entrega ao próximo nível.
        </p>

        {/* Switch Faturamento Mensal / Anual */}
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          background: T.elevated, border: `1.5px solid ${T.borderStrong}`,
          padding: "5px 6px", borderRadius: 9999, marginTop: 32,
          boxShadow: "3px 3px 0 rgba(26,24,23,0.16)",
        }}>
          <button
            onClick={() => setCycle('mensal')}
            style={{
              fontFamily: FONT.sans, fontWeight: 700, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase",
              padding: "10px 22px", borderRadius: 9999, border: "none", cursor: "pointer",
              transition: `all 200ms ${EASE}`,
              background: cycle === 'mensal' ? T.ink : "transparent",
              color: cycle === 'mensal' ? T.paper : T.secondary,
            }}
          >
            Plano Mensal
          </button>
          <button
            onClick={() => setCycle('anual')}
            style={{
              fontFamily: FONT.sans, fontWeight: 700, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase",
              padding: "10px 22px", borderRadius: 9999, border: "none", cursor: "pointer",
              transition: `all 200ms ${EASE}`,
              display: "flex", alignItems: "center", gap: 8,
              background: cycle === 'anual' ? T.ink : "transparent",
              color: cycle === 'anual' ? T.paper : T.secondary,
            }}
          >
            <span>Plano Anual</span>
          </button>
        </div>
      </R>

      <div style={{
        display: "flex", gap: 22, justifyContent: "center",
        alignItems: "stretch", flexWrap: "wrap",
        maxWidth: 1120, margin: "0 auto 36px",
        position: "relative", zIndex: 2,
      }}>
        {plans.map((plan, i) => <PricingCard key={plan.id} plan={plan} index={i} cycle={cycle} />)}
      </div>

      {/* Degustação Gratuita (R$ 0 — Entrada sem atrito) */}
      <R style={{ maxWidth: 1120, margin: "0 auto 44px", position: "relative", zIndex: 2 }}>
        <div style={{
          background: T.elevated,
          border: `1.5px solid ${T.borderStrong}`,
          borderRadius: 14,
          padding: "26px 32px",
          boxShadow: "3px 3px 0 #1A1817",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 20,
        }}>
          <div style={{ maxWidth: 680 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <span style={{
                fontFamily: FONT.mono, fontSize: 10, fontWeight: 600, letterSpacing: "0.18em",
                textTransform: "uppercase", background: T.subtle, color: T.ink,
                border: `1px solid ${T.border}`, borderRadius: 6, padding: "4px 10px",
              }}>
                DEGUSTAÇÃO GRATUITA · R$ 0
              </span>
              <span style={{ fontFamily: FONT.mono, fontSize: 10, color: T.muted, letterSpacing: "0.14em", textTransform: "uppercase" }}>
                SEM CARTÃO DE CRÉDITO
              </span>
            </div>
            <h3 style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 22, color: T.ink, margin: "0 0 6px" }}>
              Prefere sentir o Estúdio Runa antes de assinar?
            </h3>
            <p style={{ fontFamily: FONT.sans, fontSize: 13.5, color: T.secondary, margin: 0, lineHeight: 1.65 }}>
              Crie sua conta gratuita e gere <strong>1 arquitetura editorial completa</strong> com 1 cliente no Cofre e exportação em PDF A4 (com selo discreto "Produzido com Runa").
            </p>
          </div>
          <Link
            to="/elite/auth/login?mode=register"
            style={{
              fontFamily: FONT.sans,
              fontWeight: 700,
              fontSize: 11,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              textDecoration: "none",
              padding: "14px 26px",
              borderRadius: 10,
              border: `1.5px solid ${T.borderStrong}`,
              background: T.ink,
              color: T.paper,
              boxShadow: "3px 3px 0 rgba(26,24,23,0.22)",
              whiteSpace: "nowrap",
            }}
          >
            Testar Grátis Agora →
          </Link>
        </div>
      </R>

      {/* bottom note */}
      <R style={{ textAlign: "center", position: "relative", zIndex: 2 }}>
        <p style={{
          fontFamily: FONT.mono, fontWeight: 400,
          fontSize: 11, color: T.muted, letterSpacing: "0.04em",
        }}>
          Todos os planos incluem 7 dias de garantia incondicional e parcelamento real em até 12x no plano anual. Cancele quando quiser.
        </p>
      </R>
    </section>
  );
};

/* ── ROOT ── */
export default function ArquiteturaEditorialV16() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace("#", "");
      setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  }, [location.hash]);

  return (
    <div style={{ background: T.paper, color: T.ink, overflowX: "hidden", position: "relative" }}>
      <PaperTexture />
      <style>{`
        html { scroll-behavior: smooth; }
        body { -webkit-font-smoothing: antialiased; }
        .runa-nav-links { display: flex; }
        .runa-nav-cta { display: block; }
        .runa-nav-mobile-btn { display: none; }
        @media (min-width: 769px) {
          .runa-nav { padding: 0 56px !important; }
          .runa-mobile-drawer { display: none !important; }
        }
        @media (max-width: 768px) {
          .runa-nav-links { display: none !important; }
          .runa-nav-cta { display: none !important; }
          .runa-nav-mobile-btn { display: flex !important; }
        }
      `}</style>
      <Navbar />
      <Hero />
      <Formula />
      <DualBrain />
      <PresetsSection />
      <MultiFormat />
      <Pricing />
      <A3Showcase />
      <Social />
      <FAQ />
      <FinalCTA />
      <Footer />
    </div>
  );
}
