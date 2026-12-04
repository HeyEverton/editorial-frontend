import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Printer,
  Film,
  FlipHorizontal2,
  Minus,
  Plus,
} from 'lucide-react';
import { EditorialDocument } from '../types';

interface TeleprompterModalProps {
  isOpen: boolean;
  onClose: () => void;
  doc: EditorialDocument;
}

const TeleprompterModal: React.FC<TeleprompterModalProps> = ({ isOpen, onClose, doc }) => {
  const reelsSessions = (doc.sessions || []).filter(
    (s) => s.reelsScript && (s.reelsScript.hook || (s.reelsScript.scenes && s.reelsScript.scenes.length > 0))
  );
  const allSpokenSessions = reelsSessions.length > 0 ? reelsSessions : (doc.sessions || []);

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(2); // 1 a 6
  const [fontSize, setFontSize] = useState(32);
  const [mirrored, setMirrored] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsPlaying(false);
      return;
    }
    setSelectedIdx(0);
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.code === 'Space' && (e.target as HTMLElement)?.tagName !== 'INPUT') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop += speed * 1.1;
      }
    }, 30);
    return () => clearInterval(interval);
  }, [isPlaying, speed]);

  if (!isOpen) return null;

  const current = allSpokenSessions[selectedIdx] || allSpokenSessions[0];

  const handleResetScroll = () => {
    setIsPlaying(false);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  };

  const handlePrintSheet = () => {
    const html2pdf = (window as any).html2pdf;
    const sheet = document.getElementById('teleprompter-print-sheet');
    if (html2pdf && sheet) {
      html2pdf()
        .set({
          margin: 12,
          filename: `RUNA-Teleprompter-${(doc.title || 'roteiros').toLowerCase().replace(/[^a-z0-9]/g, '-')}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        })
        .from(sheet)
        .save();
    } else {
      window.print();
    }
  };

  const hasTextContent = Boolean(
    current &&
      (current.reelsScript?.hook ||
        (current.reelsScript?.scenes && current.reelsScript.scenes.length > 0) ||
        (current.carouselSlides && current.carouselSlides.length > 0) ||
        current.staticPostInfo?.headlineOnCard ||
        current.caption?.trim() ||
        current.theme?.trim())
  );

  const scriptTextStyle: React.CSSProperties = {
    fontSize: `${fontSize}px`,
    lineHeight: 1.42,
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-[#161413] flex flex-col text-[#F5F0E6]">
      {/* Top Controls */}
      <div className="shrink-0 px-4 sm:px-8 py-4 border-b border-[#332E2B] bg-[#1F1C1A] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-[10px] bg-[#F5F0E6] text-[#1A1817] flex items-center justify-center shrink-0">
            <Film size={16} />
          </div>
          <div className="min-w-0">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#F5F0E6]/50 block">
              MODO TELEPROMPTER · FOLHA DE GRAVAÇÃO
            </span>
            <h2 className="font-display text-lg font-bold text-[#F5F0E6] truncate">
              {doc.title}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="px-4 py-2 rounded-[10px] bg-[#F5F0E6] text-[#1A1817] font-sans text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
            <span>{isPlaying ? 'Pausar' : 'Rolar'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetScroll}
            className="p-2 rounded-[10px] border border-[#332E2B] text-[#F5F0E6]/80 hover:text-[#F5F0E6] hover:bg-[#2A2623] cursor-pointer"
            title="Voltar ao início"
          >
            <RotateCcw size={15} />
          </button>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#332E2B] bg-[#161413] text-xs font-mono">
            <span className="text-[#F5F0E6]/55 text-[10px]">VEL</span>
            <input
              type="range"
              min={1}
              max={6}
              step={0.5}
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="w-20 accent-[#F5F0E6] cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-1 px-2 py-1 rounded-[10px] border border-[#332E2B] bg-[#161413]">
            <button
              type="button"
              onClick={() => setFontSize((f) => Math.max(16, f - 4))}
              className="p-1.5 rounded text-[#F5F0E6]/80 hover:text-[#F5F0E6] hover:bg-[#2A2623] cursor-pointer"
              title="Diminuir fonte"
            >
              <Minus size={13} />
            </button>
            <span className="font-mono text-[11px] px-1.5 min-w-[44px] text-center">
              {fontSize}px
            </span>
            <button
              type="button"
              onClick={() => setFontSize((f) => Math.min(64, f + 4))}
              className="p-1.5 rounded text-[#F5F0E6]/80 hover:text-[#F5F0E6] hover:bg-[#2A2623] cursor-pointer"
              title="Aumentar fonte"
            >
              <Plus size={13} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMirrored((m) => !m)}
            className={`p-2 rounded-[10px] border transition-colors cursor-pointer ${
              mirrored
                ? 'bg-[#F5F0E6] text-[#1A1817] border-[#F5F0E6]'
                : 'border-[#332E2B] text-[#F5F0E6]/80 hover:text-[#F5F0E6] hover:bg-[#2A2623]'
            }`}
            title="Espelhar texto (para teleprompter de vidro)"
          >
            <FlipHorizontal2 size={15} />
          </button>

          <button
            type="button"
            onClick={handlePrintSheet}
            className="px-3.5 py-2 rounded-[10px] border border-[#F5F0E6]/40 text-[#F5F0E6] text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 hover:bg-[#2A2623] cursor-pointer"
          >
            <Printer size={13} />
            <span>Baixar Folha PDF</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-[10px] border border-[#332E2B] text-[#F5F0E6]/80 hover:text-[#F5F0E6] hover:bg-[#2A2623] cursor-pointer"
            title="Fechar Teleprompter (ESC)"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Seletor de Sessões */}
      <div className="shrink-0 px-4 sm:px-8 py-3 border-b border-[#332E2B] bg-[#161413] flex items-center gap-2 overflow-x-auto">
        {allSpokenSessions.map((s, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setSelectedIdx(idx);
              handleResetScroll();
            }}
            className={`px-3.5 py-1.5 rounded-[8px] font-mono text-[10px] font-semibold uppercase tracking-[0.14em] shrink-0 border transition-colors cursor-pointer ${
              selectedIdx === idx
                ? 'bg-[#F5F0E6] text-[#1A1817] border-[#F5F0E6]'
                : 'bg-[#1F1C1A] text-[#F5F0E6]/65 border-[#332E2B] hover:text-[#F5F0E6]'
            }`}
          >
            {s.session || `SESSÃO 0${idx + 1}`} · {s.format}
          </button>
        ))}
        <span className="ml-auto hidden lg:inline font-mono text-[10px] uppercase tracking-[0.16em] text-[#F5F0E6]/40 shrink-0">
          ESPAÇO = PLAY/PAUSE · ESC = SAIR
        </span>
      </div>

      {/* Área de Leitura Teleprompter */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 sm:px-16 py-12">
        <div
          className="max-w-4xl mx-auto space-y-10 pb-64 transition-transform"
          style={{ transform: mirrored ? 'scaleX(-1)' : 'none' }}
        >
          {current && hasTextContent ? (
            <>
              <div className="text-center space-y-2 pb-6 border-b border-[#332E2B]">
                <span className="font-mono text-xs uppercase tracking-[0.25em] text-[#F5F0E6]/50 block">
                  {current.session} · {current.format}
                </span>
                {current.theme && (
                  <h3 className="font-display font-bold text-[#F5F0E6]" style={scriptTextStyle}>
                    {current.theme}
                  </h3>
                )}
              </div>

              {current.reelsScript ? (
                <>
                  {current.reelsScript.hook && (
                    <div className="space-y-2">
                      <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#E5A758] block">
                        GANCHO (0-3s)
                      </span>
                      <p className="font-display font-bold text-[#F5F0E6]" style={scriptTextStyle}>
                        {current.reelsScript.hook}
                      </p>
                    </div>
                  )}

                  {(current.reelsScript.scenes || []).map((scene) => (
                    <div key={scene.sceneNumber} className="space-y-2">
                      <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#F5F0E6]/45 block">
                        CENA {scene.sceneNumber} — {scene.visualAction}
                      </span>
                      <p className="font-sans font-medium text-[#F5F0E6]" style={scriptTextStyle}>
                        {scene.audioSpeech}
                      </p>
                    </div>
                  ))}

                  {current.reelsScript.cta && (
                    <div className="space-y-2 pt-6 border-t border-[#332E2B]">
                      <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#6DBB90] block">
                        CHAMADA PARA AÇÃO (CTA)
                      </span>
                      <p className="font-display font-bold text-[#F5F0E6]" style={scriptTextStyle}>
                        {current.reelsScript.cta}
                      </p>
                    </div>
                  )}
                </>
              ) : current.carouselSlides && current.carouselSlides.length > 0 ? (
                <div className="space-y-8">
                  {current.carouselSlides.map((slide) => (
                    <div key={slide.slideNumber} className="space-y-2">
                      <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#E5A758] block">
                        SLIDE 0{slide.slideNumber}
                      </span>
                      <p className="font-sans font-medium text-[#F5F0E6]" style={scriptTextStyle}>
                        {slide.textOnCard}
                      </p>
                    </div>
                  ))}
                </div>
              ) : current.staticPostInfo?.headlineOnCard ? (
                <div className="space-y-4">
                  <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#E5A758] block">
                    HEADLINE PRINCIPAL
                  </span>
                  <p className="font-display font-bold text-[#F5F0E6]" style={scriptTextStyle}>
                    {current.staticPostInfo.headlineOnCard}
                  </p>
                  {current.caption && (
                    <p
                      className="font-sans text-[#F5F0E6]/90 whitespace-pre-wrap pt-4"
                      style={scriptTextStyle}
                    >
                      {current.caption}
                    </p>
                  )}
                </div>
              ) : current.caption?.trim() ? (
                <div className="space-y-4">
                  <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#F5F0E6]/50 block">
                    TEXTO / LEGENDA DA PAUTA
                  </span>
                  <p
                    className="font-sans text-[#F5F0E6] whitespace-pre-wrap"
                    style={scriptTextStyle}
                  >
                    {current.caption}
                  </p>
                </div>
              ) : null}
            </>
          ) : (
            <div className="max-w-xl mx-auto text-center py-20 space-y-4 border border-dashed border-[#332E2B] rounded-[16px] px-8">
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#E5A758] block">
                ROTEIRO AINDA VAZIO
              </span>
              <p className="font-display text-2xl text-[#F5F0E6]">
                Esta sessão ainda não tem texto de roteiro ou legenda.
              </p>
              <p className="font-sans text-sm text-[#F5F0E6]/60 leading-relaxed">
                Gere o planejamento com IA ou preencha o tema e a legenda na aba <strong>1. Conteúdo</strong> para ler e gravar no Teleprompter.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Folha oculta para exportação limpa em PDF (todas as falas de Reels) */}
      <div className="hidden">
        <div
          id="teleprompter-print-sheet"
          style={{
            padding: '24px',
            color: '#1A1817',
            background: '#FFFFFF',
            fontFamily: 'Plus Jakarta Sans, sans-serif',
          }}
        >
          <h1 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '4px' }}>{doc.title}</h1>
          <p
            style={{
              fontSize: '12px',
              color: '#57524C',
              marginBottom: '24px',
              textTransform: 'uppercase',
              letterSpacing: '0.12em',
            }}
          >
            Folha de Gravação · Roteiros de Reels
          </p>
          {allSpokenSessions.map((s, idx) => (
            <div
              key={idx}
              style={{
                marginBottom: '24px',
                paddingBottom: '18px',
                borderBottom: '1px solid #DDD5C7',
                pageBreakInside: 'avoid',
              }}
            >
              <h2 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '8px' }}>
                {s.session} ({s.format}) — {s.theme}
              </h2>
              {s.reelsScript ? (
                <>
                  <p style={{ fontSize: '14px', fontWeight: 700, marginBottom: '10px' }}>
                    GANCHO: "{s.reelsScript.hook}"
                  </p>
                  {(s.reelsScript.scenes || []).map((sc) => (
                    <p key={sc.sceneNumber} style={{ fontSize: '13px', lineHeight: 1.6, marginBottom: '6px' }}>
                      <strong>Cena {sc.sceneNumber}:</strong> {sc.audioSpeech}{' '}
                      <span style={{ color: '#666', fontSize: '11px' }}>({sc.visualAction})</span>
                    </p>
                  ))}
                  {s.reelsScript.cta && (
                    <p style={{ fontSize: '13px', fontWeight: 700, marginTop: '8px' }}>
                      CTA: {s.reelsScript.cta}
                    </p>
                  )}
                </>
              ) : (
                <p style={{ fontSize: '13px', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{s.caption}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default TeleprompterModal;
