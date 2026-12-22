import { useState, useEffect, useRef } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import {
  ArrowRight, ChevronDown, Check,
  Layers, Award, Target, Users, Zap, Eye, PenTool,
  BarChart3, Film, Image, BookOpen, Share2,
  Play, Download, Menu, X, Maximize2
} from "lucide-react";
import { RunaLogo } from "../../shared/brand/RunaLogo";
import { PaperTexture, SketchDotGrid } from "../../shared/brand/AtelierTextures";
import { PLANS as plans } from "../../plans";
import { trackViewContent } from "../../utils/analytics";
import { RunaDisclosurePanel } from "../../shared/ui";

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

const useIsMobile = (breakpoint = 640) => {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.innerWidth < breakpoint
  );
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, [breakpoint]);
  return isMobile;
};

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

const CTABtn = ({ children = "Testar grátis", invert = false, large = false, to = "/elite/auth/login?mode=register" }) => {
  const [h, sH] = useState(false);
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate(to)}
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
  { name: "Como funciona", id: "solucao" },
  { name: "Presets", id: "presets" },
  { name: "Formatos", id: "recursos" },
  { name: "Planos", id: "planos" },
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
            subtitle="Planejamento Editorial"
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
            Entrar
          </button>
        </div>
      )}
    </>
  );
};

/* ── VIDEO MODAL ("Ver como funciona") ── */
const VideoModal = ({ open, onClose }) => {
  const videoRef = useRef(null);
  const isMobile = useIsMobile(640);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    videoRef.current?.play().catch(() => {});
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, onClose]);

  const handleFullscreen = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.requestFullscreen) {
      v.requestFullscreen().catch(() => {});
    } else if (v.webkitEnterFullscreen) {
      v.webkitEnterFullscreen();
    } else if (v.webkitRequestFullscreen) {
      v.webkitRequestFullscreen();
    }
  };

  if (!open) return null;
  return (
    <div onClick={onClose} role="dialog" aria-modal="true" aria-label="Como funciona a Runa" style={{
      position: "fixed", inset: 0, zIndex: 500, background: "rgba(14,12,11,0.94)", backdropFilter: "blur(8px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: isMobile ? 8 : 24,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: "100%", maxWidth: 1100, position: "relative",
        background: T.darkSurface, border: `1.5px solid ${T.darkBorder}`,
        borderRadius: isMobile ? 14 : 20, padding: isMobile ? 10 : 20, boxShadow: isMobile ? "0 12px 32px rgba(0,0,0,0.6)" : "6px 6px 0 #0A0908",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: isMobile ? 10 : 14 }}>
          <span style={{ fontFamily: FONT.mono, fontWeight: 500, fontSize: 10, letterSpacing: "0.18em", textTransform: "uppercase", color: "rgba(245,240,230,0.7)" }}>
            Como funciona · 50s
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Ver em tela cheia"
              style={{
                fontFamily: FONT.sans, fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase",
                background: T.paper, color: T.ink, border: `1.5px solid ${T.paper}`,
                borderRadius: 10, padding: isMobile ? "7px 12px" : "8px 14px", cursor: "pointer",
                display: "inline-flex", alignItems: "center", gap: 6,
              }}
            >
              <Maximize2 size={12} /> Tela cheia
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar vídeo"
              style={{
                fontFamily: FONT.sans, fontSize: 10, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase",
                background: T.darkHover, color: T.paper, border: `1.5px solid ${T.darkBorder}`,
                borderRadius: 10, padding: isMobile ? "7px 12px" : "8px 16px", cursor: "pointer",
                display: "inline-flex", alignItems: "center", gap: 6,
              }}
            >
              Fechar <X size={13} />
            </button>
          </div>
        </div>
        <video
          ref={videoRef}
          src="/videos/runa_como_funciona_16x9.mp4"
          poster="/videos/runa_como_funciona_poster.jpg"
          controls autoPlay playsInline
          style={{
            width: "100%", aspectRatio: "16 / 9", maxHeight: isMobile ? "68dvh" : "78dvh", display: "block",
            background: T.darkBg, borderRadius: isMobile ? 10 : 14, border: `1.5px solid ${T.darkBorder}`,
          }}
        />
        {isMobile && (
          <p style={{
            marginTop: 10, marginBottom: 2, textAlign: "center",
            fontFamily: FONT.mono, fontSize: 10, letterSpacing: "0.06em",
            color: "rgba(245,240,230,0.62)", lineHeight: 1.5,
          }}>
            Toque em <strong style={{ color: T.paper }}>Tela cheia</strong> ou gire o celular para ampliar os detalhes.
          </p>
        )}
      </div>
    </div>
  );
};

/* ── HERO ── */
const Hero = () => {
  const [ready, setReady] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [secHover, setSecHover] = useState(false);
  const isMobile = useIsMobile(640);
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
      padding: isMobile ? "96px 16px 76px" : "120px 24px 100px", position: "relative", overflow: "hidden",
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
          Para social medias e designers
        </span>
        <span style={{ display: "block", width: 16, height: 1.5, background: T.border }} />
      </div>

      <h1 style={{ ...a(0.22), fontFamily: FONT.display, fontWeight: 700, fontSize: "clamp(42px,7.2vw,88px)", lineHeight: 1.0, color: T.ink, maxWidth: 960, marginBottom: 10, letterSpacing: "-0.03em", position: "relative", zIndex: 2 }}>
        Planejamento editorial pronto em minutos.
      </h1>
      <h1 style={{ ...a(0.32), fontFamily: FONT.display, fontWeight: 400, fontStyle: "italic", fontSize: "clamp(42px,7.2vw,88px)", lineHeight: 1.0, color: T.secondary, opacity: 0.78, maxWidth: 960, marginBottom: 36, letterSpacing: "-0.03em", position: "relative", zIndex: 2 }}>
        Com cara de agência.
      </h1>

      <p style={{ ...a(0.42), fontFamily: FONT.sans, fontWeight: 400, fontSize: 16, lineHeight: 1.85, color: T.secondary, maxWidth: 600, marginBottom: 42, position: "relative", zIndex: 2 }}>
        Responda <strong style={{ fontWeight: 700, color: T.ink }}>5 perguntas</strong> sobre o cliente. A <strong style={{ fontWeight: 700, color: T.ink }}>Runa</strong> monta o cronograma, as legendas e os roteiros, e organiza tudo no <strong style={{ fontWeight: 700, color: T.ink }}>Dossiê Runa</strong> — pronto para apresentar com seu layout e sua assinatura.
      </p>

      <div style={{ ...a(0.52), display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap", justifyContent: "center", marginBottom: 20, position: "relative", zIndex: 2 }}>
        <CTABtn large>Testar grátis</CTABtn>
        <button
          onClick={() => {
            trackViewContent("Video Como Funciona");
            setVideoOpen(true);
          }}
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

      <p style={{ ...a(0.58), fontFamily: FONT.mono, fontSize: 11, letterSpacing: "0.06em", color: T.muted, marginBottom: 64, position: "relative", zIndex: 2 }}>
        Sem cartão de crédito. 1 planejamento completo por nossa conta.
      </p>

      <div style={{ ...a(0.64), width: "100%", maxWidth: isMobile ? 360 : 860, position: "relative", zIndex: 2 }}>
        <div style={{
          background: T.darkBg,
          padding: isMobile ? "10px 10px 12px" : "14px 14px 14px",
          border: `2px solid ${T.ink}`,
          borderRadius: isMobile ? 22 : 20,
          boxShadow: "6px 6px 0 #1A1817",
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: isMobile ? 10 : 12, padding: "0 6px" }}>
            <div style={{ display: "flex", gap: 7 }}>
              {["#B8382C", "#B4690E", "#2E6F4E"].map(c => (
                <div key={c} style={{ width: 9, height: 9, borderRadius: "50%", background: c, opacity: 0.9 }} />
              ))}
            </div>
            <span style={{ fontFamily: FONT.mono, fontSize: 10, letterSpacing: "0.18em", color: "rgba(245,240,230,0.45)", textTransform: "uppercase" }}>
              useruna.com · prévia
            </span>
          </div>
          <div style={{ position: "relative" }}>
            <video
              key={isMobile ? "mobile-9x16" : "desktop-16x9"}
              // React não grava `muted` como atributo; sem isso o navegador bloqueia o autoplay
              ref={v => { if (v && !v.muted) { v.muted = true; v.play().catch(() => {}); } }}
              poster={isMobile ? "/videos/runa_anuncio_9x16_poster.jpg" : "/videos/runa_anuncio_16x9_poster.jpg"}
              autoPlay muted loop playsInline preload="metadata"
              aria-label="Demonstração da Runa"
              onClick={() => {
                trackViewContent("Video Como Funciona");
                setVideoOpen(true);
              }}
              style={{
                width: "100%",
                aspectRatio: isMobile ? "9 / 16" : "16 / 9",
                maxHeight: isMobile ? "72dvh" : undefined,
                objectFit: "cover",
                display: "block",
                background: T.darkBg,
                borderRadius: 12,
                cursor: "pointer",
              }}
            >
              {isMobile ? (
                <source src="/videos/runa_anuncio_9x16.mp4" type="video/mp4" />
              ) : (
                <>
                  <source src="/videos/runa_anuncio_16x9.webm" type="video/webm" />
                  <source src="/videos/runa_anuncio_16x9.mp4" type="video/mp4" />
                </>
              )}
            </video>
            <button
              type="button"
              onClick={() => {
                trackViewContent("Video Como Funciona");
                setVideoOpen(true);
              }}
              style={{
                position: "absolute",
                bottom: 12,
                right: 12,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 13px",
                borderRadius: 9999,
                background: "rgba(22, 20, 19, 0.86)",
                backdropFilter: "blur(6px)",
                border: "1px solid rgba(245, 240, 230, 0.25)",
                color: T.paper,
                fontFamily: FONT.mono,
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              <Play size={11} fill={T.paper} /> Ver completo (50s)
            </button>
          </div>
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
  { icon: Target, num: "01", name: "Nicho", desc: "Em que mercado seu cliente atua?" },
  { icon: Users, num: "02", name: "Público", desc: "Quem ele quer atingir? O que essa pessoa deseja e teme?" },
  { icon: Zap, num: "03", name: "Dores", desc: "Qual problema o conteúdo precisa resolver?" },
  { icon: BarChart3, num: "04", name: "Objetivo", desc: "Alcance, autoridade ou venda? O que vamos medir?" },
  { icon: PenTool, num: "05", name: "Tom de voz", desc: "Como a marca fala?" },
];

const Formula = () => (
  <section id="solucao" style={{ background: T.subtle, padding: "120px 24px", textAlign: "center", position: "relative", overflow: "hidden", borderTop: `1.5px solid ${T.border}`, borderBottom: `1.5px solid ${T.border}` }}>
    <SketchDotGrid opacity={0.06} className="!text-ink-primary" />
    <R style={{ marginBottom: 72, position: "relative", zIndex: 2 }}>
      <Label>Como funciona</Label>
      <Rule style={{ marginBottom: 36 }} />
      <h2 style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: "clamp(34px,5vw,60px)", color: T.ink, maxWidth: 680, margin: "0 auto 20px", lineHeight: 1.08, letterSpacing: "-0.02em" }}>
        Você responde.<br /><em style={{ fontStyle: "italic", color: T.secondary, fontWeight: 400 }}>A Runa planeja.</em>
      </h2>
      <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 15, color: T.secondary, maxWidth: 480, margin: "0 auto", lineHeight: 1.8 }}>
        Sem escrever prompt. Sem começar do zero.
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
      <Label invert>Os dois especialistas</Label>
      <Rule invert style={{ marginBottom: 36 }} />
      <h2 style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: "clamp(34px,5vw,60px)", color: T.paper, maxWidth: 700, margin: "0 auto 20px", lineHeight: 1.08, letterSpacing: "-0.02em" }}>
        Dois especialistas<br /><em style={{ fontStyle: "italic", color: "rgba(245,240,230,0.55)", fontWeight: 400 }}>no seu planejamento.</em>
      </h2>
      <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 15, color: "rgba(245,240,230,0.58)", maxWidth: 500, margin: "0 auto", lineHeight: 1.8 }}>
        Um cuida do impacto criativo e da direção de arte; o outro garante ordem, coerência e sequência editorial.
      </p>
    </R>
    <div style={{ display: "flex", gap: 22, justifyContent: "center", flexWrap: "wrap", maxWidth: 920, margin: "0 auto", position: "relative", zIndex: 2 }}>
      {[
        { icon: Eye, name: "Diretor Criativo", sub: "Cuida do impacto", items: ["Ganchos que seguram o scroll", "Legendas que vendem sem parecer venda", "Direção de arte para cada peça", "CTA certo para cada etapa do funil"] },
        { icon: Layers, name: "Arquiteto Editorial", sub: "Cuida da organização", items: ["Ordem e hierarquia do conteúdo", "Sequência clara de publicações", "Coerência entre formatos e plataformas", "Jornada que constrói autoridade"] },
      ].map((b, i) => (
        <R key={i} delay={i * 0.14} style={{ flex: "1 1 280px", maxWidth: 440, width: "100%", display: "flex" }}>
          <div
            style={{
              width: "100%",
              background: T.darkSurface,
              border: `1.5px solid ${T.darkBorder}`,
              borderRadius: 14,
              boxShadow: "0 2px 0 #0A0908",
              padding: "clamp(26px, 5vw, 44px) clamp(22px, 5vw, 38px)",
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
    styleLabel: "Estilo Clássico",
    bg: "#FFFAF0",
    cardBg: "#FFFFFF",
    fg: "#1A1817",
    accent: "#8A6D3B",
    border: "rgba(138,109,59,0.28)",
    titleFont: "'Playfair Display', Georgia, serif",
    bodyFont: "'Inter', sans-serif",
    fontLabel: "Serifa clássica e leitura leve",
    layoutMode: "classic",
    pattern: "radial-gradient(circle, rgba(138,109,59,0.16) 1px, transparent 1px)",
    patternSize: "20px 20px",
    sampleTitle: "Autoridade silenciosa em estética natural",
    sampleTag: "REELS · SESSÃO 01",
    desc: "Serifa clássica, espaços amplos e detalhes em dourado antigo. Para marcas que prezam tradição e autoridade.",
  },
  {
    name: "Dark Onyx",
    styleLabel: "Estilo Moderno",
    bg: "#0A0A0A",
    cardBg: "#161616",
    fg: "#FFFFFF",
    accent: "#3B82F6",
    border: "rgba(255,255,255,0.14)",
    titleFont: "'Syne', sans-serif",
    bodyFont: "'Montserrat', sans-serif",
    fontLabel: "Títulos geométricos de alto contraste",
    layoutMode: "modern",
    pattern: "linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)",
    patternSize: "28px 28px",
    sampleTitle: "PRESENÇA DIGITAL DE ALTO IMPACTO",
    sampleTag: "CARROSSEL · SESSÃO 02",
    desc: "Fundo escuro com grade técnica e acento cobalto. Para marcas com posicionamento contemporâneo e direto.",
  },
  {
    name: "Modern Obsidian",
    styleLabel: "Estilo Moderno",
    bg: "#1C1C1C",
    cardBg: "#262626",
    fg: "#F3F4F6",
    accent: "#D4D4D8",
    border: "rgba(255,255,255,0.12)",
    titleFont: "'Syne', sans-serif",
    bodyFont: "'Inter', sans-serif",
    fontLabel: "Tipografia arquitetônica sem excessos",
    layoutMode: "modern",
    pattern: "linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)",
    patternSize: "24px 24px",
    sampleTitle: "SOFISTICAÇÃO SEM OSTENTAÇÃO",
    sampleTag: "ESTRATÉGIA · SESSÃO 03",
    desc: "Cinza grafite sóbrio e contraste equilibrado. Para estúdios e agências que preferem rigor visual discreto.",
  },
  {
    name: "Luxury Cream",
    styleLabel: "Estilo Clássico",
    bg: "#FDFBF7",
    cardBg: "#F7F1E5",
    fg: "#2D2A26",
    accent: "#B8860B",
    border: "rgba(184,134,11,0.25)",
    titleFont: "'Cormorant Garamond', Georgia, serif",
    bodyFont: "'Montserrat', sans-serif",
    fontLabel: "Serifa editorial com ouro fosco",
    layoutMode: "classic",
    pattern: "none",
    patternSize: "auto",
    sampleTitle: "Curadoria de Moda, Beleza & Lifestyle",
    sampleTag: "EDITORIAL · SESSÃO 04",
    desc: "Fundo creme suave com serifa de alto contraste e detalhes em ouro fosco. Para moda, beleza e lifestyle.",
  },
  {
    name: "Minimal Sand",
    styleLabel: "Estilo Minimalista",
    bg: "#EDE4D3",
    cardBg: "#FAF6EE",
    fg: "#2C241E",
    accent: "#6B543E",
    border: "rgba(107,84,62,0.26)",
    titleFont: "'Plus Jakarta Sans', sans-serif",
    bodyFont: "'JetBrains Mono', monospace",
    fontLabel: "Tipografia limpa e bem espaçada",
    layoutMode: "minimal",
    pattern: "radial-gradient(circle, rgba(107,84,62,0.14) 1px, transparent 1px)",
    patternSize: "18px 18px",
    sampleTitle: "ARQUITETURA · BEM-ESTAR · ESSÊNCIA",
    sampleTag: "MINIMAL · SESSÃO 05",
    desc: "Tons terrosos e tipografia limpa. Para marcas de bem-estar, arquitetura e design sustentável.",
  },
];

const PresetsSection = () => {
  const [active, setActive] = useState(4);
  const p = presets[active];
  const isClassic = p.layoutMode === "classic";
  const isModern = p.layoutMode === "modern";
  const isMinimal = p.layoutMode === "minimal";

  return (
    <section id="presets" style={{ background: T.paper, padding: "124px 24px", position: "relative", overflow: "hidden" }}>
      <SketchDotGrid opacity={0.07} className="!text-ink-primary" />
      <R style={{ textAlign: "center", marginBottom: 56, position: "relative", zIndex: 2 }}>
        <Label>Identidade Visual em 1 Clique</Label>
        <Rule style={{ marginBottom: 36 }} />
        <h2 style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: "clamp(34px,5vw,60px)", color: T.ink, maxWidth: 660, margin: "0 auto 20px", lineHeight: 1.08, letterSpacing: "-0.02em" }}>
          Um clique,<br /><em style={{ fontStyle: "italic", color: T.secondary, fontWeight: 400 }}>outra identidade.</em>
        </h2>
        <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 15, color: T.secondary, maxWidth: 520, margin: "0 auto", lineHeight: 1.8 }}>
          Troque o preset e fonte, cores e layout mudam juntos. Sem refazer nada. Veja 5 dos 12+ presets disponíveis na plataforma.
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
            padding: "clamp(26px, 5vw, 48px) clamp(20px, 5vw, 50px)",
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
                {p.styleLabel}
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
              {p.styleLabel}
            </span>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[p.fontLabel, p.styleLabel, "Paleta pronta para o cliente"].map(tag => (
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
  { icon: Film, name: "Reels", tag: "Vídeo", desc: "Gancho de 3 segundos, cenas numeradas, CTA e sugestão de áudio.", chips: ["Gancho 3s", "Cenas", "CTA", "Áudio"] },
  { icon: Layers, name: "Carrossel", tag: "Carrossel", desc: "Briefing tela a tela, com texto, direção de arte e hierarquia.", chips: ["Tela a tela", "Texto", "Direção de arte", "Hierarquia"] },
  { icon: Image, name: "Posts e memes", tag: "Post", desc: "Composição, copy e paleta prontos para a criação.", chips: ["Composição", "Copy", "Paleta", "Formato"] },
  { icon: BookOpen, name: "Stories", tag: "Stories", desc: "Sequências de 3 a 5, com narrativa, CTA e horário sugerido.", chips: ["3 a 5 stories", "Narrativa", "CTA", "Horário"] },
];

const MultiFormat = () => (
  <section id="recursos" style={{ background: T.elevated, padding: "124px 24px", borderTop: `1.5px solid ${T.border}` }}>
    <R style={{ textAlign: "center", marginBottom: 72 }}>
      <Label>Formatos</Label>
      <Rule style={{ marginBottom: 36 }} />
      <h2 style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: "clamp(34px,5vw,60px)", color: T.ink, maxWidth: 720, margin: "0 auto 20px", lineHeight: 1.08, letterSpacing: "-0.02em" }}>
        Reels, carrossel, post e stories.<br /><em style={{ fontStyle: "italic", color: T.secondary, fontWeight: 400 }}>Tudo na mesma linha.</em>
      </h2>
      <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 15, color: T.secondary, maxWidth: 480, margin: "0 auto", lineHeight: 1.8 }}>
        Cada peça sai alinhada à mesma estratégia e pronta para passar direto para o design ou gravação.
      </p>
    </R>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%, 250px),1fr))", gap: 20, maxWidth: 1120, margin: "0 auto" }}>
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

/* ── DOSSIÊ RUNA SHOWCASE ── */
const A3Showcase = () => (
  <section style={{ background: T.darkBg, padding: "136px 24px", textAlign: "center", position: "relative", overflow: "hidden" }}>
    <SketchDotGrid opacity={0.07} className="!text-paper" />
    <R style={{ marginBottom: 72, position: "relative", zIndex: 2 }}>
      <Label invert>Dossiê Runa</Label>
      <Rule invert style={{ marginBottom: 40 }} />
      <h2 style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: "clamp(38px,6vw,72px)", color: T.paper, maxWidth: 820, margin: "0 auto 24px", lineHeight: 1.05, letterSpacing: "-0.025em" }}>
        Chega de lista de ideias.<br /><em style={{ fontStyle: "italic", color: "rgba(245,240,230,0.58)", fontWeight: 400 }}>Entregue um Dossiê Runa.</em>
      </h2>
      <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 15, color: "rgba(245,240,230,0.64)", maxWidth: 560, margin: "0 auto 20px", lineHeight: 1.8 }}>
        Estratégia, cronograma, roteiros e direção de arte organizados em um único documento estruturado. Com layout de agência, a sua marca e a sua assinatura. O cliente entende, aprova e percebe o valor do seu trabalho.
      </p>
      <p style={{ fontFamily: FONT.mono, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(245,240,230,0.82)", margin: "0 auto 48px" }}>
        Seu layout, sua assinatura, sua marca no documento — para social medias e designers.
      </p>
    </R>
    <R delay={0.14} style={{ maxWidth: 740, margin: "0 auto 72px", position: "relative", zIndex: 2 }}>
      <div style={{
        background: T.elevated,
        padding: "clamp(24px, 5vw, 44px) clamp(18px, 5vw, 52px)",
        position: "relative",
        overflow: "hidden",
        borderRadius: 20,
        boxShadow: "6px 6px 0 #0A0908",
        border: `2px solid ${T.paper}`,
      }}>
        <SketchDotGrid opacity={0.05} className="!text-ink-primary" />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 4, background: T.ink }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14, marginBottom: "clamp(20px, 4vw, 30px)", position: "relative" }}>
          <div style={{ textAlign: "left", flex: "1 1 200px", minWidth: 0 }}>
            <div style={{ fontFamily: FONT.mono, fontSize: 9, letterSpacing: "0.22em", textTransform: "uppercase", color: T.muted, marginBottom: 8 }}>
              Dossiê Runa · Planejamento Editorial
            </div>
            <h3 style={{ fontFamily: FONT.display, fontSize: "clamp(21px, 4.5vw, 28px)", fontWeight: 700, color: T.ink, lineHeight: 1.12 }}>Planejamento Estratégico</h3>
          </div>
          <div style={{ fontFamily: FONT.mono, fontSize: 9, letterSpacing: "0.14em", color: T.muted, textAlign: "right", lineHeight: 1.7, flexShrink: 0 }}>
            <div>Layout editorial</div>
            <div>PDF alta resolução</div>
            <div style={{ color: T.ink, marginTop: 2, fontWeight: 700 }}>Sua marca</div>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginBottom: 12, position: "relative" }}>
          {[...Array(6)].map((_, i) => (
            <div key={i} style={{
              height: i < 3 ? 52 : 36,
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
            <div key={i} style={{ flex: w, height: 64, background: T.paper, border: `1.5px solid ${T.border}`, borderRadius: 8 }} />
          ))}
        </div>
        <div style={{ marginTop: 26, display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: "12px 22px", alignItems: "center", position: "relative" }}>
          {["Designer", "Social Media", "Agência"].map(r => (
            <div key={r} style={{ textAlign: "center" }}>
              <div style={{ width: 44, height: 1.5, background: T.border, margin: "0 auto 5px" }} />
              <span style={{ fontFamily: FONT.mono, fontSize: 8, letterSpacing: "0.14em", textTransform: "uppercase", color: T.muted }}>{r}</span>
            </div>
          ))}
        </div>
      </div>
    </R>
    <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap", maxWidth: 1060, margin: "0 auto", position: "relative", zIndex: 2 }}>
      {[
        { icon: Award, text: "Layout profissional, no preset de cada cliente" },
        { icon: Layers, text: "Tudo no mesmo lugar: estratégia, calendário e peças" },
        { icon: Share2, text: "Sua marca d'água e assinaturas de Designer, Social Media e Agência" },
        { icon: Download, text: "Exportação em alta resolução" },
      ].map((b, i) => {
        const Icon = b.icon;
        return (
          <R key={i} delay={i * 0.07} style={{ maxWidth: "100%" }}>
            <div
              style={{
                background: T.darkSurface,
                border: `1.5px solid ${T.darkBorder}`,
                borderRadius: 14,
                padding: "16px 20px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                textAlign: "left",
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

/* ── BEFORE vs AFTER (Quem usa, entrega diferente) ── */
const comparison = {
  before: [
    "Lista de ideias soltas em documento de texto ou planilha sem contexto",
    "Horas perdidas escrevendo prompts técnicos e ajustando copy manualmente",
    "Briefing confuso para o designer, sem direção de arte nem hierarquia clara",
    "Aprovação arrastada no WhatsApp, com o cliente questionando o valor do serviço",
    "Identidade visual improvisada a cada cliente novo",
  ],
  after: [
    "Dossiê Runa completo: estratégia, cronograma, roteiros, legendas e direção de arte",
    "5 respostas objetivas sobre o cliente e o planejamento inteiro pronto em minutos",
    "Briefing tela a tela para carrossel, cenas numeradas de Reels e paleta definida para o designer",
    "Apresentação clara que o cliente entende, aprova com 1 clique e valoriza",
    "Preset visual salvo por cliente, com sua própria marca d'água e assinaturas",
  ],
};

const Social = () => (
  <section style={{ background: T.subtle, padding: "120px 24px", borderTop: `1.5px solid ${T.border}`, borderBottom: `1.5px solid ${T.border}` }}>
    <R style={{ textAlign: "center", marginBottom: 64 }}>
      <Label>Antes e Depois</Label>
      <Rule style={{ marginBottom: 36 }} />
      <h2 style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: "clamp(30px,4.5vw,52px)", color: T.ink, maxWidth: 620, margin: "0 auto 18px", letterSpacing: "-0.02em", lineHeight: 1.08 }}>
        Quem usa,<br /><em style={{ fontStyle: "italic", color: T.secondary, fontWeight: 400 }}>entrega diferente.</em>
      </h2>
      <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 15, color: T.secondary, maxWidth: 500, margin: "0 auto", lineHeight: 1.8 }}>
        A diferença entre enviar uma lista de pautas e apresentar um Dossiê Runa com cara de agência.
      </p>
    </R>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))", gap: 22, maxWidth: 980, margin: "0 auto" }}>
      <R delay={0.05} style={{ display: "flex" }}>
        <div style={{
          width: "100%",
          background: T.elevated,
          border: `1.5px solid ${T.border}`,
          borderRadius: 14,
          boxShadow: "0 2px 0 #DDD5C7",
          padding: "clamp(24px, 5vw, 38px) clamp(20px, 5vw, 34px)",
          textAlign: "left",
        }}>
          <div style={{ fontFamily: FONT.mono, fontSize: 10, fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", color: T.muted, marginBottom: 10 }}>
            Antes
          </div>
          <h3 style={{ fontFamily: FONT.display, fontSize: 24, fontWeight: 600, color: T.ink, marginBottom: 24 }}>
            Entrega comum
          </h3>
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 15, padding: 0, margin: 0 }}>
            {comparison.before.map((item, idx) => (
              <li key={idx} style={{ display: "flex", alignItems: "flex-start", gap: 12, fontFamily: FONT.sans, fontSize: 14, color: T.secondary, lineHeight: 1.65 }}>
                <X size={15} color={T.muted} style={{ flexShrink: 0, marginTop: 4 }} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </R>

      <R delay={0.14} style={{ display: "flex" }}>
        <div style={{
          width: "100%",
          background: T.darkBg,
          border: `2px solid ${T.borderStrong}`,
          borderRadius: 14,
          boxShadow: "4px 4px 0 #1A1817",
          padding: "clamp(24px, 5vw, 38px) clamp(20px, 5vw, 34px)",
          textAlign: "left",
          position: "relative",
          overflow: "hidden",
        }}>
          <SketchDotGrid opacity={0.07} className="!text-paper" />
          <div style={{ position: "relative", zIndex: 2 }}>
            <div style={{ fontFamily: FONT.mono, fontSize: 10, fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", color: T.successLight, marginBottom: 10 }}>
              Depois
            </div>
            <h3 style={{ fontFamily: FONT.display, fontSize: 24, fontWeight: 600, color: T.paper, marginBottom: 24 }}>
              Com o Dossiê Runa
            </h3>
            <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 15, padding: 0, margin: 0 }}>
              {comparison.after.map((item, idx) => (
                <li key={idx} style={{ display: "flex", alignItems: "flex-start", gap: 12, fontFamily: FONT.sans, fontSize: 14, color: "rgba(245,240,230,0.84)", lineHeight: 1.65 }}>
                  <Check size={15} color={T.successLight} style={{ flexShrink: 0, marginTop: 4 }} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </R>
    </div>
  </section>
);

/* ── FAQ ── */
const faqs = [
  { q: "Preciso saber usar IA?", a: "Não. Você responde 5 perguntas objetivas sobre o cliente e a Runa faz o resto." },
  { q: "Meus dados e os dos meus clientes estão seguros?", a: "Sim. Toda comunicação é criptografada (HTTPS/TLS), seus projetos ficam isolados na sua conta e os briefings são processados por motores de inteligência artificial próprios da Runa em ambiente corporativo isolado apenas para gerar seu Dossiê Runa — sem usar seus dados para treinar modelos públicos. Você pode editar ou excluir tudo quando quiser." },
  { q: "Posso colocar minha marca no documento?", a: "Sim. Nos planos Estrategista e Agência você usa sua própria marca d'água e suas assinaturas de Designer, Social Media e Agência. No Agência, o Dossiê Runa e o link de aprovação ficam 100% white-label." },
  { q: "Qual a diferença para geradores de post?", a: "Geradores entregam peças soltas. A Runa entrega um planejamento completo: estratégia, cronograma, formatos e o Dossiê Runa pronto para apresentar." },
  { q: "Funciona para qualquer nicho?", a: "Sim. O briefing se adapta ao mercado do seu cliente — de saúde, beleza e gastronomia a arquitetura, moda, serviços e negócios locais." },
  { q: "Posso trocar o preset depois?", a: "Sim. Fonte, cores e layout mudam com um clique, sem refazer o planejamento." },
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
        <RunaDisclosurePanel open={open}>
          <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 14, color: T.secondary, lineHeight: 1.82, paddingBottom: 24 }}>{faq.a}</p>
        </RunaDisclosurePanel>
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
      <Label invert>Comece hoje</Label>
      <Rule invert style={{ marginBottom: 44 }} />
      <h2 style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: "clamp(42px,6.8vw,84px)", color: T.paper, maxWidth: 820, margin: "0 auto 24px", lineHeight: 1.03, letterSpacing: "-0.03em" }}>
        Pare de entregar lista.<br /><em style={{ fontStyle: "italic", color: "rgba(245,240,230,0.58)", fontWeight: 400 }}>Entregue estratégia.</em>
      </h2>
      <p style={{ fontFamily: FONT.sans, fontWeight: 400, fontSize: 15, color: "rgba(245,240,230,0.62)", maxWidth: 460, margin: "0 auto 52px", lineHeight: 1.85 }}>
        Seu próximo planejamento pode mudar como o cliente enxerga o seu trabalho.
      </p>
      <CTABtn large invert>Testar grátis</CTABtn>
      <div style={{ marginTop: 36, display: "flex", justifyContent: "center", gap: 32, flexWrap: "wrap" }}>
        {["Sem cartão de crédito", "1 planejamento completo", "Dossiê Runa incluso"].map((b, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: FONT.mono, fontSize: 11, color: "rgba(245,240,230,0.6)" }}>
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
    <R delay={index * 0.1} style={{ flex: "1 1 280px", maxWidth: 360, width: "100%", display: "flex" }}>
      <div
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        style={{
          width: "100%",
          background: f ? T.darkBg : T.elevated,
          border: f ? `2px solid ${T.borderStrong}` : `1.5px solid ${hov ? T.borderStrong : T.border}`,
          borderRadius: 14,
          padding: "clamp(32px, 5vw, 46px) clamp(22px, 5vw, 34px) 36px",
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
        <Label>Planos</Label>
        <Rule style={{ marginBottom: 36 }} />
        <h2 style={{
          fontFamily: FONT.display, fontWeight: 500,
          fontSize: "clamp(34px,5vw,60px)", color: T.ink,
          maxWidth: 680, margin: "0 auto 20px", lineHeight: 1.08, letterSpacing: "-0.02em",
        }}>
          Escolha o plano<br />
          <em style={{ fontStyle: "italic", color: T.secondary, fontWeight: 400 }}>do seu tamanho.</em>
        </h2>
        <p style={{
          fontFamily: FONT.sans, fontWeight: 400,
          fontSize: 15, color: T.secondary, maxWidth: 500,
          margin: "0 auto", lineHeight: 1.8,
        }}>
          Para social medias, designers e agências. Alterne entre mensal e anual para ver os valores com parcelamento em até 12x.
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
            Mensal
          </button>
          <button
            onClick={() => setCycle('anual')}
            style={{
              fontFamily: FONT.sans, fontWeight: 700, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase",
              padding: "10px 20px", borderRadius: 9999, border: "none", cursor: "pointer",
              transition: `all 200ms ${EASE}`,
              display: "flex", alignItems: "center", gap: 8,
              background: cycle === 'anual' ? T.ink : "transparent",
              color: cycle === 'anual' ? T.paper : T.secondary,
            }}
          >
            <span>Anual</span>
            <span style={{
              fontFamily: FONT.mono, fontSize: 9, fontWeight: 600, letterSpacing: "0.08em",
              padding: "3px 7px", borderRadius: 9999,
              background: cycle === 'anual' ? T.successLight : T.subtle,
              color: cycle === 'anual' ? T.ink : T.success,
            }}>
              -19%
            </span>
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

      {/* Teste Grátis (R$ 0 — Entrada sem atrito) */}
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
                TESTE GRÁTIS · R$ 0
              </span>
              <span style={{ fontFamily: FONT.mono, fontSize: 10, color: T.muted, letterSpacing: "0.14em", textTransform: "uppercase" }}>
                SEM CARTÃO DE CRÉDITO
              </span>
            </div>
            <h3 style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 22, color: T.ink, margin: "0 0 6px" }}>
              Quer testar antes?
            </h3>
            <p style={{ fontFamily: FONT.sans, fontSize: 13.5, color: T.secondary, margin: 0, lineHeight: 1.65 }}>
              Crie sua conta grátis e gere <strong>1 planejamento completo no Dossiê Runa</strong>, com 1 cliente salvo e exportação em PDF (com selo discreto "Produzido com Runa"). Sem cartão.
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
            Testar grátis →
          </Link>
        </div>
      </R>

      {/* bottom note */}
      <R style={{ textAlign: "center", position: "relative", zIndex: 2 }}>
        <p style={{
          fontFamily: FONT.mono, fontWeight: 400,
          fontSize: 11, color: T.muted, letterSpacing: "0.04em", lineHeight: 1.7,
        }}>
          Anual: Essencial R$ 468/ano (12x de R$ 39) · Estrategista R$ 948/ano (12x de R$ 79) · Agência R$ 1.908/ano (12x de R$ 159).<br />
          7 dias de garantia. Cancele quando quiser.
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
