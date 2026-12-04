import React, { useEffect, useRef, useState } from 'react';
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
  const [speed, setSpeed] = useState(2); // 1 a 5
  const [fontSize, setFontSize] = useState(32);
  const [mirrored, setMirrored] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsPlaying(false);
      return;
    }
    setSelectedIdx(0);
  }, [isOpen]);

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

  return (
    <div className="fixed inset-0 z-50 bg-charcoal-bg/95 backdrop-blur-md flex flex-col text-paper">
      {/* Top Controls */}
      <div className="px-4 sm:px-8 py-4 border-b border-charcoal-border bg-charcoal-surface flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-[10px] bg-paper text-ink-primary flex items-center justify-center shrink-0">
            <Film size={16} />
          </div>
          <div className="min-w-0">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-paper/50 block">
              MODO TELEPROMPTER · FOLHA DE GRAVAÇÃO
            </span>
            <h2 className="font-display text-lg font-bold text-paper truncate">{doc.title}</h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="px-4 py-2 rounded-[10px] bg-paper text-ink-primary font-sans text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
            <span>{isPlaying ? 'Pausar' : 'Rolar'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetScroll}
            className="p-2 rounded-[10px] border border-charcoal-border text-paper/80 hover:text-paper hover:bg-charcoal-hover cursor-pointer"
            title="Voltar ao início"
          >
            <RotateCcw size={15} />
          </button>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-charcoal-border bg-charcoal-bg text-xs font-mono">
            <span className="text-paper/50 text-[10px]">VEL</span>
            <input
              type="range"
              min={1}
              max={6}
              step={0.5}
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="w-20 accent-paper cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-1 px-2 py-1 rounded-[10px] border border-charcoal-border bg-charcoal-bg">
            <button
              type="button"
              onClick={() => setFontSize((f) => Math.max(20, f - 4))}
              className="p-1 text-paper/75 hover:text-paper cursor-pointer"
              title="Diminuir fonte"
            >
              <Minus size={13} />
            </button>
            <span className="font-mono text-[11px] px-1">{fontSize}px</span>
            <button
              type="button"
              onClick={() => setFontSize((f) => Math.min(56, f + 4))}
              className="p-1 text-paper/75 hover:text-paper cursor-pointer"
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
                ? 'bg-paper text-ink-primary border-paper'
                : 'border-charcoal-border text-paper/75 hover:text-paper'
            }`}
            title="Espelhar texto (para teleprompter de vidro)"
          >
            <FlipHorizontal2 size={15} />
          </button>

          <button
            type="button"
            onClick={handlePrintSheet}
            className="px-3.5 py-2 rounded-[10px] border border-paper/40 text-paper text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 hover:bg-charcoal-hover cursor-pointer"
          >
            <Printer size={13} />
            <span>Baixar Folha PDF</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-[10px] border border-charcoal-border text-paper/80 hover:text-paper hover:bg-charcoal-hover cursor-pointer"
            title="Fechar Teleprompter"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Seletor de Sessões */}
      <div className="px-4 sm:px-8 py-3 border-b border-charcoal-border bg-charcoal-bg flex items-center gap-2 overflow-x-auto">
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
                ? 'bg-paper text-ink-primary border-paper'
                : 'bg-charcoal-surface text-paper/65 border-charcoal-border hover:text-paper'
            }`}
          >
            {s.session || `SESSÃO 0${idx + 1}`} · {s.format}
          </button>
        ))}
      </div>

      {/* Área de Leitura Teleprompter */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-6 sm:px-16 py-12"
      >
        <div
          className="max-w-3xl mx-auto space-y-10 pb-64 transition-transform"
          style={{
            fontSize: `${fontSize}px`,
            lineHeight: 1.45,
            transform: mirrored ? 'scaleX(-1)' : 'none',
          }}
        >
          {current ? (
            <>
              <div className="text-center space-y-2 pb-6 border-b border-charcoal-border">
                <span className="font-mono text-xs uppercase tracking-[0.25em] text-paper/50 block">
                  {current.session} · {current.theme}
                </span>
              </div>

              {current.reelsScript ? (
                <>
                  <div className="space-y-2">
                    <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#E5A758] block">
                      GANCHO (0-3s)
                    </span>
                    <p className="font-display font-bold text-paper">{current.reelsScript.hook}</p>
                  </div>

                  {(current.reelsScript.scenes || []).map((scene) => (
                    <div key={scene.sceneNumber} className="space-y-2">
                      <span className="font-mono text-xs uppercase tracking-[0.22em] text-paper/45 block">
                        CENA {scene.sceneNumber} — {scene.visualAction}
                      </span>
                      <p className="font-sans font-medium text-paper">{scene.audioSpeech}</p>
                    </div>
                  ))}

                  {current.reelsScript.cta && (
                    <div className="space-y-2 pt-6 border-t border-charcoal-border">
                      <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#6DBB90] block">
                        CHAMADA PARA AÇÃO (CTA)
                      </span>
                      <p className="font-display font-bold text-paper">{current.reelsScript.cta}</p>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-4">
                  <span className="font-mono text-xs uppercase tracking-[0.22em] text-paper/50 block">
                    TEXTO / LEGENDA DA PAUTA
                  </span>
                  <p className="font-sans text-paper whitespace-pre-wrap">{current.caption}</p>
                </div>
              )}
            </>
          ) : (
            <p className="text-center text-paper/60 text-base">Nenhum roteiro encontrado neste documento.</p>
          )}
        </div>
      </div>

      {/* Folha oculta para exportação limpa em PDF (todas as falas de Reels) */}
      <div className="hidden">
        <div id="teleprompter-print-sheet" style={{ padding: '24px', color: '#1A1817', background: '#FFFFFF', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '4px' }}>{doc.title}</h1>
          <p style={{ fontSize: '12px', color: '#57524C', marginBottom: '24px', textTransform: 'uppercase', letterSpacing: '0.12em' }}>
            Folha de Gravação · Roteiros de Reels
          </p>
          {allSpokenSessions.map((s, idx) => (
            <div key={idx} style={{ marginBottom: '24px', paddingBottom: '18px', borderBottom: '1px solid #DDD5C7', pageBreakInside: 'avoid' }}>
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
    </div>
  );
};

export default TeleprompterModal;
