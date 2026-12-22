
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { EditorialDocument, LayoutSettings } from '../../types';
import { RunaLogo } from '../../shared/brand/RunaLogo';
import { RunaEditedSeal } from '../../shared/brand/RunaEditedSeal';
import { RunaCarouselPreview } from '../../shared/ui/RunaCarouselPreview';
import { RunaCanvasCursor } from '../../shared/ui/RunaCanvasCursor';
import { RunaSectionHoverCard } from '../../shared/ui/RunaHoverCard';
import { RunaAiMorphText } from '../../shared/ui/RunaAnimatedText';
import {
  DocumentCanvasActions,
  DocumentEditDrawer,
  EditableTarget,
  InteractiveBlock,
  SessionActionsDropdown,
} from './DocumentInteractiveLayer';
import { refineEditorialBlockStream, RefineFieldType } from './geminiService';
import { LayoutList, GalleryHorizontalEnd } from 'lucide-react';

interface DocumentPreviewProps extends DocumentCanvasActions {
  doc: EditorialDocument;
  settings: LayoutSettings;
  exportMode?: 'a3' | 'mobile' | null;
  interactiveCanvas?: boolean;
  isEdited?: boolean;
  editedAt?: string | null;
}

const DocumentPreview: React.FC<DocumentPreviewProps> = ({
  doc,
  settings: rawSettings,
  exportMode = null,
  interactiveCanvas = false,
  isEdited = false,
  editedAt = null,
  onUpdateDoc,
  onUpdateSession,
  onDuplicateSession,
  onRemoveSession,
  onNotify,
  canUsePro = true,
  clientId = null,
  toneOfVoice,
}) => {
  const isInteractive = Boolean(interactiveCanvas && !exportMode && (onUpdateDoc || onUpdateSession));

  // Interactive Carousel mode per session index (ignored automatically when exportMode is active for PDF)
  const [carouselViewMode, setCarouselViewMode] = useState<Record<number, 'carousel' | 'list'>>({});

  // Custom Cursor floating section badge state
  const [cursorBadge, setCursorBadge] = useState<{ label: string; sublabel: string }>({
    label: 'Dossiê Runa',
    sublabel: 'Passe o mouse nas seções · Botão direito para IA',
  });

  // Quick-Edit Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTarget, setDrawerTarget] = useState<EditableTarget | null>(null);
  const [drawerFocusAi, setDrawerFocusAi] = useState(false);

  // Active AI refining key (for inline shimmer feedback on the exact block)
  const [refiningKey, setRefiningKey] = useState<string | null>(null);

  const handleHoverSection = useCallback((label: string, sublabel: string) => {
    setCursorBadge((prev) => (prev.label === label && prev.sublabel === sublabel ? prev : { label, sublabel }));
  }, []);

  const handleOpenDrawer = useCallback((target: EditableTarget, focusAi = false) => {
    setDrawerTarget(target);
    setDrawerFocusAi(focusAi);
    setDrawerOpen(true);
  }, []);

  const handleCopyText = useCallback(
    async (text: string) => {
      try {
        await navigator.clipboard.writeText(text);
        onNotify?.('Texto copiado para a área de transferência.', 'success');
      } catch {
        onNotify?.('Não foi possível copiar o texto.', 'error');
      }
    },
    [onNotify]
  );

  const [morphState, setMorphState] = useState<{
    key: string;
    previousText: string;
    newText: string;
  } | null>(null);
  const morphTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (morphTimerRef.current) window.clearTimeout(morphTimerRef.current);
    };
  }, []);

  const triggerMorph = useCallback((key: string, previousText: string, newText: string) => {
    if (!previousText || !newText || previousText === newText) return;
    if (morphTimerRef.current) window.clearTimeout(morphTimerRef.current);
    setMorphState({ key, previousText, newText });
    morphTimerRef.current = window.setTimeout(() => {
      setMorphState((curr) => (curr?.key === key ? null : curr));
    }, 2600);
  }, []);

  const getTargetKey = (t: EditableTarget) =>
    'sessionIndex' in t ? `${t.kind}-${t.sessionIndex}` : t.kind;

  const handleQuickAiRefine = useCallback(
    async (target: EditableTarget, fieldType: RefineFieldType, instruction: string) => {
      if (!canUsePro) {
        onNotify?.('Melhoria com IA por bloco disponível nos planos Estrategista e Agência.', 'error');
        return;
      }

      const session = 'sessionIndex' in target ? doc.sessions[target.sessionIndex] : undefined;
      let currentText = '';
      if (target.kind === 'observation') currentText = doc.observation || '';
      else if (session) {
        if (target.kind === 'session-theme') currentText = session.theme || '';
        else if (target.kind === 'session-briefing') currentText = session.creativeDirection || '';
        else if (target.kind === 'session-stories') currentText = (session.storySuggestions || []).join('\n');
        else if (target.kind === 'session-hook') currentText = session.reelsScript?.hook || '';
        else if (target.kind === 'session-headline') currentText = session.staticPostInfo?.headlineOnCard || '';
        else if (target.kind === 'session-caption') currentText = session.caption || '';
      }

      if (!currentText.trim()) {
        onNotify?.('Este bloco está vazio. Adicione um texto antes de melhorar com IA.', 'error');
        return;
      }

      const key = getTargetKey(target);
      try {
        setRefiningKey(key);
        const applyText = (value: string) => {
          if (target.kind === 'observation') {
            onUpdateDoc?.('observation', value);
          } else if (session && 'sessionIndex' in target) {
            const idx = target.sessionIndex;
            if (target.kind === 'session-theme') onUpdateSession?.(idx, 'theme', value);
            else if (target.kind === 'session-briefing') onUpdateSession?.(idx, 'creativeDirection', value);
            else if (target.kind === 'session-stories') {
              onUpdateSession?.(
                idx,
                'storySuggestions',
                value
                  .split('\n')
                  .map((l) => l.replace(/^[-•*\d.)\s]+/, '').trim())
                  .filter(Boolean)
              );
            } else if (target.kind === 'session-hook' && session.reelsScript) {
              onUpdateSession?.(idx, 'reelsScript', { ...session.reelsScript, hook: value });
            } else if (target.kind === 'session-headline' && session.staticPostInfo) {
              onUpdateSession?.(idx, 'staticPostInfo', { ...session.staticPostInfo, headlineOnCard: value });
            } else if (target.kind === 'session-caption') {
              onUpdateSession?.(idx, 'caption', value);
            }
          }
        };

        const refined = await refineEditorialBlockStream(
          {
            fieldType,
            currentText,
            instruction,
            clientId,
            context: {
              projectTitle: doc.title,
              format: session?.format,
              theme: session?.theme,
              toneOfVoice,
            },
          }
        );

        applyText(refined);
        triggerMorph(key, currentText, refined);
        onNotify?.('Texto melhorado com IA.', 'success');
      } catch (err: any) {
        onNotify?.(err?.message || 'Erro ao melhorar texto com IA.', 'error');
      } finally {
        setRefiningKey(null);
      }
    },
    [canUsePro, clientId, doc, onNotify, onUpdateDoc, onUpdateSession, toneOfVoice]
  );
  // Check background lightness for border contrast
  const isDarkColor = (color: string) => {
    if (!color) return false;
    const hex = color.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16) || 0;
    const g = parseInt(hex.substr(2, 2), 16) || 0;
    const b = parseInt(hex.substr(4, 2), 16) || 0;
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return yiq < 128;
  };

  const getLuminance = (colorStr: string, underlyingColor?: string) => {
    if (!colorStr) return 0;
    
    let r, g, b;

    if (colorStr.startsWith('rgba')) {
      const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (match) {
        const ar = parseInt(match[1]);
        const ag = parseInt(match[2]);
        const ab = parseInt(match[3]);
        const alpha = match[4] ? parseFloat(match[4]) : 1;
        
        if (alpha < 1 && underlyingColor) {
          // Blend with underlying color
          const bgHex = underlyingColor.replace('#', '');
          const br = parseInt(bgHex.substr(0, 2), 16) || 0;
          const bg = parseInt(bgHex.substr(2, 2), 16) || 0;
          const bb = parseInt(bgHex.substr(4, 2), 16) || 0;
          
          r = (ar * alpha + br * (1 - alpha)) / 255;
          g = (ag * alpha + bg * (1 - alpha)) / 255;
          b = (ab * alpha + bb * (1 - alpha)) / 255;
        } else {
          r = ar / 255; g = ag / 255; b = ab / 255;
        }
      } else {
        return 0;
      }
    } else {
      let hex = colorStr.replace('#', '');
      if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
      r = (parseInt(hex.substr(0, 2), 16) || 0) / 255;
      g = (parseInt(hex.substr(2, 2), 16) || 0) / 255;
      b = (parseInt(hex.substr(4, 2), 16) || 0) / 255;
    }

    const [rr, gg, bb] = [r, g, b].map(c => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    return 0.2126 * rr + 0.7152 * gg + 0.0722 * bb;
  };

  const getSafeColor = (bgHex: string, textHex: string, underlyingDocBg?: string, minRatio = 4.5) => {
    const bgLum = underlyingDocBg ? getLuminance(bgHex, underlyingDocBg) : getLuminance(bgHex);
    const textLum = getLuminance(textHex);
    const lighter = Math.max(bgLum, textLum);
    const darker = Math.min(bgLum, textLum);
    const ratio = (lighter + 0.05) / (darker + 0.05);
    if (ratio < minRatio) return bgLum > 0.5 ? '#1a1a1a' : '#fcfcfc';
    return textHex;
  };

  const getSafeImageUrl = (url?: string): string | null => {
    if (!url || typeof url !== 'string') return null;
    const trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed) || /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,/i.test(trimmed)) {
      return trimmed;
    }
    return null;
  };

  const safeWatermark = getSafeImageUrl(rawSettings.watermarkImage);

  const settings = {
    ...rawSettings,
    watermarkImage: safeWatermark || undefined,
    colorText: getSafeColor(rawSettings.colorBackground, rawSettings.colorText, undefined, 4.5),
    colorTitle: getSafeColor(rawSettings.colorBackground, rawSettings.colorTitle, undefined, 2.8),
    colorCardText: getSafeColor(rawSettings.colorCard, rawSettings.colorCardText, rawSettings.colorBackground, 4.5),
    colorCardAccent: getSafeColor(rawSettings.colorCard, rawSettings.colorCardAccent, rawSettings.colorBackground, 2.8),
  };
  
  const isBgDark = isDarkColor(settings.colorBackground);
  // Bordas mais expressivas para garantir delineamento das formas mesmo se fundo e card forem iguais
  const cardBorderColor = isDarkColor(settings.colorCard) ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)';
  const docBorderColor = isBgDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';

  const densityClasses = {
    compact: 'py-8 space-y-16',
    elegant: 'py-16 space-y-24',
    spacious: 'py-24 space-y-40'
  };

  const fontStackMap: Record<string, string> = {
    playfair: "'Playfair Display', Georgia, serif",
    syne: "'Syne', sans-serif",
    inter: "'Inter', sans-serif",
    montserrat: "'Montserrat', sans-serif",
    caveat: "'Caveat', cursive",
    cormorant: "'Cormorant Garamond', Georgia, serif",
    jetbrains: "'JetBrains Mono', monospace",
  };

  const resolvedTitleFont = fontStackMap[settings.fontTitle] || fontStackMap.playfair;
  const resolvedBodyFont = fontStackMap[settings.fontBody] || fontStackMap.inter;

  const styleSettings = {
    classic: {
      heading: `doc-heading font-bold uppercase tracking-tight`,
      border: `border-l-4 pl-12`,
      decoration: true,
      cardPadding: 'p-8'
    },
    modern: {
      heading: `doc-heading font-bold uppercase tracking-tighter scale-y-105`,
      border: `border-t-4 pt-12`,
      decoration: true,
      cardPadding: 'p-10'
    },
    minimal: {
      heading: `doc-heading font-light uppercase tracking-[0.4em]`,
      border: `pl-6 border-l`,
      decoration: false,
      cardPadding: 'p-6'
    }
  };

  const currentStyle = styleSettings[settings.fontStyle] || styleSettings.classic;

  const getBackgroundPattern = () => {
    const shapeColor = isBgDark ? '%23ffffff' : '%23000000';
    const opacity = isBgDark ? '0.09' : '0.06';
    
    switch (settings.backgroundPattern) {
      case 'morangos':
      case 'linhas':
        return `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 40L40 0H20L0 20M40 40V20L20 40' fill='${shapeColor}' fill-opacity='${opacity}' fill-rule='evenodd'/%3E%3C/svg%3E")`;
      case 'nuvens':
      case 'ondas':
        return `url("data:image/svg+xml,%3Csvg width='100' height='20' viewBox='0 0 100 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M21.184 20c.392-5.33 4.254-9.236 9.58-9.95C36.032 9.33 39.992 5.1 40 0v20zM0 0v20h21.184c-.392-5.33-4.254-9.236-9.58-9.95C6.336 9.33 2.376 5.1 2 0z' fill='${shapeColor}' fill-opacity='${opacity}' fill-rule='evenodd'/%3E%3C/svg%3E")`;
      case 'pontinhos':
        return `url("data:image/svg+xml,%3Csvg width='24' height='24' viewBox='0 0 24 24' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='1' cy='1' r='0.5' fill='${shapeColor}' fill-opacity='${opacity}'/%3E%3C/svg%3E")`;
      case 'grid':
        return `url("data:image/svg+xml,%3Csvg width='30' height='30' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M 30 0 L 0 0 0 30' fill='none' stroke='${shapeColor}' stroke-width='0.5' stroke-opacity='${opacity}'/%3E%3C/svg%3E")`;
      default:
        return 'none';
    }
  };

  const globalScale = (settings.baseFontSize || 16) / 16;

  const exportClasses =
    exportMode === 'a3'
      ? 'pdf-export-mode pdf-mode-a3'
      : exportMode === 'mobile'
      ? 'pdf-export-mode pdf-mode-mobile'
      : '';

  return (
    <RunaCanvasCursor
      enabled={isInteractive}
      activeLabel={cursorBadge.label}
      activeSublabel={cursorBadge.sublabel}
    >
      <div 
        id="editorial-doc" 
        className={`shadow-2xl min-h-screen max-w-5xl mx-auto border transition-colors duration-300 overflow-hidden relative ${densityClasses[settings.contentDensity] || densityClasses.elegant} ${exportClasses}`}
        style={{ 
          padding: exportMode === 'mobile' ? '10mm' : exportMode === 'a3' ? '18mm' : 'clamp(14px, 4.5vw, 75px)', 
          backgroundColor: settings.colorBackground,
          color: settings.colorText,
          fontFamily: resolvedBodyFont,
          backgroundImage: getBackgroundPattern(),
          borderColor: isBgDark ? '#333' : '#eee'
        }}
      >
      <style>{`
        #editorial-doc {
          --doc-scale: ${globalScale};
          font-family: ${resolvedBodyFont};
        }
        #editorial-doc .doc-heading {
          font-family: ${resolvedTitleFont} !important;
        }
        #editorial-doc .text-xs { font-size: calc(0.75rem * var(--doc-scale)); line-height: calc(1rem * var(--doc-scale)); }
        #editorial-doc .text-sm { font-size: calc(0.875rem * var(--doc-scale)); line-height: calc(1.25rem * var(--doc-scale)); }
        #editorial-doc .text-base, #editorial-doc p { font-size: calc(1rem * var(--doc-scale)); line-height: calc(1.5rem * var(--doc-scale)); }
        #editorial-doc .text-lg { font-size: calc(1.125rem * var(--doc-scale)); line-height: calc(1.75rem * var(--doc-scale)); }
        #editorial-doc .text-xl { font-size: calc(1.25rem * var(--doc-scale)); line-height: calc(1.75rem * var(--doc-scale)); }
        #editorial-doc .text-2xl { font-size: calc(1.5rem * var(--doc-scale)); line-height: calc(2rem * var(--doc-scale)); }
        #editorial-doc .text-3xl { font-size: calc(1.875rem * var(--doc-scale)); line-height: calc(2.25rem * var(--doc-scale)); }
        #editorial-doc .text-4xl { font-size: calc(2.25rem * var(--doc-scale)); line-height: calc(2.5rem * var(--doc-scale)); }
        #editorial-doc .text-5xl { font-size: calc(3rem * var(--doc-scale)); line-height: 1; }
        #editorial-doc .text-7xl { font-size: calc(4.5rem * var(--doc-scale)); line-height: 1; }
      `}</style>
      {/* 1. CAPA DO PLANEJAMENTO */}
      {settings.showCover && (
        <div data-pdf-section="cover">
        <InteractiveBlock
          interactive={isInteractive}
          label="Capa do Dossiê"
          sublabel="Título, subtítulo e posicionamento · Duplo clique ou botão direito"
          target={{ kind: 'cover' }}
          textForCopy={`${doc.title}\n${doc.subtitle || ''}\n${doc.positionPhrase || ''}`.trim()}
          onHoverChange={handleHoverSection}
          onOpenDrawer={handleOpenDrawer}
          onCopyText={handleCopyText}
        >
          <header className={`mb-24 page-break-avoid relative z-10 ${currentStyle.border}`} style={{ borderColor: settings.colorTitle }}>
            {settings.watermarkImage && (
              <img 
                src={settings.watermarkImage} 
                alt="Brand Header"
                className="absolute top-0 right-0 w-40 object-contain"
                style={{ 
                  opacity: settings.watermarkOpacity || 0.12,
                  filter: settings.watermarkGrayscale === false ? 'none' : 'grayscale(100%)'
                }}
              />
            )}
            <h1 className={`${currentStyle.heading} text-3xl md:text-5xl lg:text-6xl mb-4 leading-tight font-bold break-words max-w-full`} style={{ color: settings.colorTitle }}>
              {doc.title}
            </h1>
            <p className={`text-lg md:text-xl font-light mb-12 tracking-wide uppercase italic opacity-80 break-words max-w-full`} style={{ color: settings.colorText }}>
              {doc.subtitle}
            </p>
            {currentStyle.decoration && <div className="h-px w-24 mb-6" style={{ backgroundColor: settings.colorTitle }}></div>}
            <p className={`text-xs md:text-sm tracking-[0.3em] font-bold uppercase break-words max-w-full`} style={{ color: settings.colorTitle }}>
              {doc.positionPhrase}
            </p>
          </header>
        </InteractiveBlock>
        </div>
      )}
      {/* 2. ARQUITETURA ESTRATÉGICA */}
      {settings.showArchitecture && (
        <div data-pdf-section="architecture">
        <InteractiveBlock
          interactive={isInteractive}
          label="Estratégia Base"
          sublabel="Atmosfera, Foco de Dor e Autoridade da marca"
          target={{ kind: 'architecture' }}
          textForCopy={`Atmosfera: ${doc.architecture.feeling}\nFoco de Dor: ${doc.architecture.pain}\nAutoridade: ${doc.architecture.authority}`}
          onHoverChange={handleHoverSection}
          onOpenDrawer={handleOpenDrawer}
          onCopyText={handleCopyText}
        >
          <section className="mb-24 page-break-avoid">
            <h2 className={`text-[10px] font-bold tracking-[0.4em] uppercase mb-8 flex items-center gap-4`} style={{ color: settings.colorTitle }}>
              <RunaSectionHoverCard
                disabled={!isInteractive}
                eyebrow="SEÇÃO 02 · FUNDAÇÃO"
                title="Estratégia Base"
                description="Resume os 3 pilares que guiam toda a linha editorial: a sensação da marca, a dor principal do público e a prova de autoridade."
              >
                <span className={isInteractive ? 'underline decoration-dotted underline-offset-4 cursor-help' : ''}>
                  ESTRATÉGIA BASE
                </span>
              </RunaSectionHoverCard>
              <span className={`h-px flex-1`} style={{ backgroundColor: docBorderColor }}></span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {['Atmosfera', 'Foco de Dor', 'Autoridade'].map((key, i) => (
                <div key={i} className={`${currentStyle.cardPadding} border break-words overflow-hidden`} style={{ backgroundColor: settings.colorCard, borderColor: cardBorderColor, color: settings.colorCardText }}>
                  <span className={`text-[9px] uppercase tracking-widest block mb-3 font-bold`} style={{ color: settings.colorTitle }}>{key}</span>
                  <p className="text-base font-medium leading-relaxed break-words">
                    {i === 0 ? doc.architecture.feeling : i === 1 ? doc.architecture.pain : doc.architecture.authority}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </InteractiveBlock>
        </div>
      )}

      {/* 3. CALENDÁRIO DIÁRIO */}
      {settings.showDays && (
        <section className="space-y-20 mb-24 relative z-10">
          {doc.sessions.map((sessionPlan, idx) => (
            <div key={idx} data-pdf-section="session" className={`relative overflow-hidden`}>
              {idx === 0 && (
                <h2 className={`text-[10px] font-bold tracking-[0.4em] uppercase mb-10 flex items-center gap-4`} style={{ color: settings.colorTitle }}>
                  PLANO DE EXECUÇÃO <span className={`h-px flex-1`} style={{ backgroundColor: docBorderColor }}></span>
                </h2>
              )}
              <div className={`border-t pt-12 relative`} style={{ borderColor: docBorderColor }}>
              
              {settings.watermarkImage && (
                <img 
                  src={settings.watermarkImage} 
                  alt="Brand Header"
                  className="absolute top-8 right-0 w-32 object-contain pointer-events-none z-0"
                  style={{ 
                    opacity: settings.watermarkOpacity || 0.12,
                    filter: settings.watermarkGrayscale === false ? 'none' : 'grayscale(100%)'
                  }}
                />
              )}

              <div className="flex flex-col md:flex-row justify-between items-baseline mb-12 gap-4 relative z-10">
                <h3 className={`${currentStyle.heading} text-3xl md:text-5xl font-bold break-words`} style={{ color: settings.colorTitle }}>
                  {settings.sessionLabelType.toUpperCase()} {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                </h3>
                <div className="flex gap-2.5 items-center">
                  <RunaSectionHoverCard
                    disabled={!isInteractive}
                    eyebrow="FORMATO DA PEÇA"
                    title={sessionPlan.format}
                    description="Define a estrutura visual e narrativa desta publicação. Você pode alternar entre Reels, Carrossel, Post, Foto, Meme ou Stories a qualquer momento."
                    tip="Use o menu ⋯ ao lado para trocar o formato ou duplicar esta sessão."
                    align="end"
                  >
                    <span
                      className="px-5 py-2 text-[10px] font-bold uppercase tracking-[0.3em]"
                      style={{
                        backgroundColor: settings.colorCardAccent,
                        color: getSafeColor(settings.colorCardAccent, '#ffffff'),
                      }}
                    >
                      {sessionPlan.format}
                    </span>
                  </RunaSectionHoverCard>

                  {isInteractive && (
                    <SessionActionsDropdown
                      sessionIndex={idx}
                      session={sessionPlan}
                      canRemove={doc.sessions.length > 1}
                      canUsePro={canUsePro}
                      onOpenDrawer={handleOpenDrawer}
                      onQuickAiRefine={handleQuickAiRefine}
                      onDuplicateSession={onDuplicateSession}
                      onRemoveSession={onRemoveSession}
                      onCopyText={handleCopyText}
                    />
                  )}
                </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* LADO ESQUERDO: ESTRATÉGIA */}
                <div className="lg:col-span-4 space-y-10">
                  <div className="space-y-8">
                    <InteractiveBlock
                      interactive={isInteractive}
                      label={`Tema Principal · Sessão 0${idx + 1}`}
                      sublabel="Ideia central da peça · Botão direito para melhorar com IA"
                      target={{ kind: 'session-theme', sessionIndex: idx }}
                      aiFieldType="theme"
                      sessionIndex={idx}
                      textForCopy={sessionPlan.theme}
                      canUsePro={canUsePro}
                      isRefining={refiningKey === `session-theme-${idx}`}
                      onHoverChange={handleHoverSection}
                      onOpenDrawer={handleOpenDrawer}
                      onQuickAiRefine={handleQuickAiRefine}
                      onDuplicateSession={onDuplicateSession}
                      onCopyText={handleCopyText}
                    >
                      <div>
                        <p className={`text-[10px] font-bold uppercase tracking-widest mb-2`} style={{ color: settings.colorTitle }}>Tema Principal</p>
                        <p className="text-sm font-bold leading-relaxed break-words">
                          <RunaAiMorphText
                            text={sessionPlan.theme}
                            previousText={morphState?.key === `session-theme-${idx}` ? morphState.previousText : null}
                            active={morphState?.key === `session-theme-${idx}`}
                          />
                        </p>
                      </div>
                    </InteractiveBlock>

                    <InteractiveBlock
                      interactive={isInteractive}
                      label={`Briefing Criativo · Sessão 0${idx + 1}`}
                      sublabel="Direção de arte para o designer · Botão direito: IA"
                      target={{ kind: 'session-briefing', sessionIndex: idx }}
                      aiFieldType="creativeDirection"
                      sessionIndex={idx}
                      textForCopy={sessionPlan.creativeDirection}
                      canUsePro={canUsePro}
                      isRefining={refiningKey === `session-briefing-${idx}`}
                      onHoverChange={handleHoverSection}
                      onOpenDrawer={handleOpenDrawer}
                      onQuickAiRefine={handleQuickAiRefine}
                      onDuplicateSession={onDuplicateSession}
                      onCopyText={handleCopyText}
                    >
                      <div data-pdf-atomic="true" className={`p-6 border-l-4 break-words`} style={{ backgroundColor: settings.colorCard, color: settings.colorCardText, borderColor: settings.colorCardAccent }}>
                        <RunaSectionHoverCard
                          disabled={!isInteractive}
                          eyebrow="DIREÇÃO DE ARTE"
                          title="Briefing Criativo"
                          description="Orienta o designer ou fotógrafo sobre iluminação, enquadramento, paleta e atmosfera visual antes de produzir a peça."
                        >
                          <p className={`text-[9px] font-bold uppercase tracking-widest mb-2 inline-block ${isInteractive ? 'underline decoration-dotted underline-offset-4 cursor-help' : ''}`} style={{ color: settings.colorTitle }}>
                            Briefing Criativo
                          </p>
                        </RunaSectionHoverCard>
                        <p className={`text-[11px] font-medium leading-relaxed opacity-80 break-words`}>
                          <RunaAiMorphText
                            text={sessionPlan.creativeDirection}
                            previousText={morphState?.key === `session-briefing-${idx}` ? morphState.previousText : null}
                            active={morphState?.key === `session-briefing-${idx}`}
                          />
                        </p>
                      </div>
                    </InteractiveBlock>
                  </div>

                  <InteractiveBlock
                    interactive={isInteractive}
                    label={`Stories Sugeridos · Sessão 0${idx + 1}`}
                    sublabel="Sequência complementar de Stories · Botão direito: IA"
                    target={{ kind: 'session-stories', sessionIndex: idx }}
                    aiFieldType="story"
                    sessionIndex={idx}
                    textForCopy={(sessionPlan.storySuggestions || []).join('\n')}
                    canUsePro={canUsePro}
                    isRefining={refiningKey === `session-stories-${idx}`}
                    onHoverChange={handleHoverSection}
                    onOpenDrawer={handleOpenDrawer}
                    onQuickAiRefine={handleQuickAiRefine}
                    onDuplicateSession={onDuplicateSession}
                    onCopyText={handleCopyText}
                  >
                    <div data-pdf-atomic="true" className={`p-8 shadow-2xl break-words page-break-avoid`} style={{ backgroundColor: settings.colorTitle, color: settings.colorBackground }}>
                      <p className={`text-[9px] font-bold uppercase tracking-[0.4em] mb-6 border-b pb-2`} style={{ borderColor: settings.colorBackground }}>
                        STORIES SUGERIDOS
                      </p>
                      <ul className="space-y-5 list-none p-0 m-0">
                        {sessionPlan.storySuggestions.map((story, sIdx) => (
                          <li key={sIdx} className={`text-[11px] leading-relaxed relative pl-4 border-l break-words`} style={{ borderColor: settings.colorBackground }}>
                            {story}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </InteractiveBlock>
                </div>

                {/* LADO DIREITO: DESIGN E CONTEÚDO */}
                <div className="lg:col-span-8 space-y-12">
                  
                  {sessionPlan.reelsScript ? (
                    <div className={`p-8 border-b-8 shadow-2xl break-words`} style={{ backgroundColor: settings.colorCard, color: settings.colorCardText, borderColor: settings.colorTitle }}>
                      <div className="flex justify-between items-center mb-10 border-b pb-4" style={{ borderColor: docBorderColor }}>
                        <p className="text-[10px] font-bold uppercase tracking-[0.4em]" style={{ color: settings.colorTitle }}>REELS SCRIPT</p>
                        <span className="text-[9px] font-mono opacity-50">ID: {idx+1}</span>
                      </div>
                      
                      <InteractiveBlock
                        interactive={isInteractive}
                        label={`Gancho de Reels · Sessão 0${idx + 1}`}
                        sublabel="Primeiros 3 segundos que retêm o scroll · Botão direito: IA"
                        target={{ kind: 'session-hook', sessionIndex: idx }}
                        aiFieldType="hook"
                        sessionIndex={idx}
                        textForCopy={sessionPlan.reelsScript.hook}
                        canUsePro={canUsePro}
                        isRefining={refiningKey === `session-hook-${idx}`}
                        onHoverChange={handleHoverSection}
                        onOpenDrawer={handleOpenDrawer}
                        onQuickAiRefine={handleQuickAiRefine}
                        onDuplicateSession={onDuplicateSession}
                        onCopyText={handleCopyText}
                      >
                        <div data-pdf-atomic="true" className="mb-10 p-6 border-l-4 break-words" style={{ backgroundColor: settings.colorBackground, borderColor: settings.colorTitle }}>
                          <p className="text-[9px] uppercase font-bold mb-2 tracking-[0.2em] opacity-60">GANCHO (0-3s)</p>
                          <p className={`doc-heading text-xl md:text-2xl italic tracking-tight break-words`}>
                            "
                            <RunaAiMorphText
                              text={sessionPlan.reelsScript.hook}
                              previousText={morphState?.key === `session-hook-${idx}` ? morphState.previousText : null}
                              active={morphState?.key === `session-hook-${idx}`}
                            />
                            "
                          </p>
                        </div>
                      </InteractiveBlock>
                      
                      <div className="space-y-10">
                        {sessionPlan.reelsScript.scenes.map((scene) => (
                          <div key={scene.sceneNumber} data-pdf-atomic="true" className="relative pl-12 border-l page-break-avoid" style={{ borderColor: docBorderColor }}>
                            <span className="absolute -left-3 top-0 text-[36px] font-bold leading-none opacity-20" style={{ color: settings.colorTitle }}>
                              {scene.sceneNumber}
                            </span>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                              <div className="space-y-4">
                                <p className="text-[8px] uppercase font-bold opacity-60">AÇÃO VISUAL</p>
                                <p className="text-[12px] leading-relaxed opacity-90 break-words">{scene.visualAction}</p>
                              </div>
                              <div className="space-y-4">
                                <p className="text-[8px] uppercase font-bold opacity-60">LOCUÇÃO</p>
                                <p className="text-[12px] leading-relaxed italic font-semibold p-4 border break-words" style={{ backgroundColor: settings.colorBackground, borderColor: docBorderColor, color: settings.colorText }}>
                                  {scene.audioSpeech}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-12 pt-8 border-t" style={{ borderColor: docBorderColor }}>
                         <p className="text-lg md:text-xl font-bold uppercase tracking-tight break-words" style={{ color: settings.colorTitle }}>{sessionPlan.reelsScript.cta}</p>
                      </div>
                    </div>
                  ) : sessionPlan.carouselSlides && sessionPlan.carouselSlides.length > 0 ? (
                    <div className="space-y-8 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 min-w-0">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <p className={`text-[10px] font-bold uppercase tracking-[0.28em] opacity-60 truncate`}>
                            TELA DO CARROSSEL ({sessionPlan.carouselSlides.length})
                          </p>
                          <div className={`h-px flex-1 min-w-[20px] ${isBgDark ? 'bg-white/10' : 'bg-black/10'}`}></div>
                        </div>

                        {!exportMode && (
                          <div
                            className="inline-flex items-center p-0.5 rounded-[10px] border text-[10px] font-mono uppercase tracking-[0.14em]"
                            style={{ borderColor: docBorderColor, backgroundColor: settings.colorCard }}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setCarouselViewMode((prev) => ({ ...prev, [idx]: 'carousel' }))
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] font-semibold cursor-pointer transition-colors"
                              style={
                                (carouselViewMode[idx] ?? 'carousel') === 'carousel'
                                  ? {
                                      backgroundColor: settings.colorTitle,
                                      color: settings.colorBackground,
                                    }
                                  : { color: settings.colorCardText, opacity: 0.7 }
                              }
                            >
                              <GalleryHorizontalEnd size={12} />
                              <span>Carrossel</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setCarouselViewMode((prev) => ({ ...prev, [idx]: 'list' }))
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] font-semibold cursor-pointer transition-colors"
                              style={
                                (carouselViewMode[idx] ?? 'carousel') === 'list'
                                  ? {
                                      backgroundColor: settings.colorTitle,
                                      color: settings.colorBackground,
                                    }
                                  : { color: settings.colorCardText, opacity: 0.7 }
                              }
                            >
                              <LayoutList size={12} />
                              <span>Lista</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {!exportMode && (carouselViewMode[idx] ?? 'carousel') === 'carousel' ? (
                        <RunaCarouselPreview
                          slides={sessionPlan.carouselSlides}
                          cardBg={settings.colorCard}
                          cardText={settings.colorCardText}
                          slideBg={settings.colorTitle}
                          slideText={settings.colorBackground}
                          borderColor={docBorderColor}
                          headingClass={currentStyle.heading}
                          accentColor={settings.colorCardAccent}
                          brandLabel={`${settings.sessionLabelType.toUpperCase()} ${idx + 1 < 10 ? `0${idx + 1}` : idx + 1} · PRÉVIA INTERATIVA`}
                        />
                      ) : (
                        <div className="space-y-10">
                          {sessionPlan.carouselSlides.map((slide) => (
                            <div key={slide.slideNumber} data-pdf-atomic="true" className={`border shadow-sm hover:shadow-2xl transition-shadow page-break-avoid overflow-hidden`} style={{ backgroundColor: settings.colorCard, borderColor: docBorderColor, color: settings.colorCardText }}>
                              <div className="flex justify-between items-center p-5 opacity-90 border-b" style={{ backgroundColor: settings.colorBackground, color: settings.colorTitle }}>
                                <span className="text-[10px] font-bold">TELA {slide.slideNumber < 10 ? `0${slide.slideNumber}` : slide.slideNumber}</span>
                              </div>
                              <div className="p-4 sm:p-8 md:p-10 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-10 items-stretch">
                                <div className="space-y-4 flex flex-col justify-center">
                                  <p className={`text-[10px] uppercase font-bold opacity-50`}>DESIGNER BRIEF</p>
                                  <p className="text-[13px] font-bold leading-relaxed break-words">{slide.visualDescription}</p>
                                </div>
                                <div className="flex flex-col">
                                  <div className="flex-1 flex flex-col items-center justify-center p-5 sm:p-8 text-center text-white shadow-2xl min-h-[160px] sm:min-h-[200px] overflow-hidden break-words max-w-full" style={{ backgroundColor: settings.colorTitle, color: settings.colorBackground }}>
                                      <p className={`${currentStyle.heading} text-lg md:text-xl lg:text-2xl italic leading-snug z-10 drop-shadow-xl break-words max-w-full uppercase`}>
                                           {slide.textOnCard}
                                      </p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : sessionPlan.staticPostInfo ? (
                    <InteractiveBlock
                      interactive={isInteractive}
                      label={`Conceito Visual & Headline · Sessão 0${idx + 1}`}
                      sublabel="Arte principal do post estático · Botão direito: IA"
                      target={{ kind: 'session-headline', sessionIndex: idx }}
                      aiFieldType="headline"
                      sessionIndex={idx}
                      textForCopy={sessionPlan.staticPostInfo.headlineOnCard}
                      canUsePro={canUsePro}
                      isRefining={refiningKey === `session-headline-${idx}`}
                      onHoverChange={handleHoverSection}
                      onOpenDrawer={handleOpenDrawer}
                      onQuickAiRefine={handleQuickAiRefine}
                      onDuplicateSession={onDuplicateSession}
                      onCopyText={handleCopyText}
                    >
                      <div data-pdf-atomic="true" className={`border shadow-2xl page-break-avoid overflow-hidden border-t-8`} style={{ backgroundColor: settings.colorCard, borderColor: settings.colorTitle, color: settings.colorCardText }}>
                        <div className="p-4 sm:p-8 md:p-10 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-8 items-stretch">
                          <div className="md:col-span-5 space-y-6 flex flex-col justify-center">
                             <p className={`text-[10px] uppercase font-bold opacity-50`}>VISUAL CONCEPT</p>
                             <p className="text-[13px] md:text-[14px] font-bold leading-snug break-words">{sessionPlan.staticPostInfo.visualComposition}</p>
                          </div>
                          <div className="md:col-span-7 overflow-hidden">
                            <div className="flex-1 p-5 sm:p-8 md:p-12 flex flex-col items-center justify-center text-center shadow-2xl text-white relative min-h-[190px] sm:min-h-[260px] overflow-hidden break-words max-w-full" style={{ backgroundColor: settings.colorTitle, color: settings.colorBackground }}>
                                <p className={`${currentStyle.heading} text-xl md:text-2xl lg:text-3xl italic leading-snug z-10 drop-shadow-2xl break-words max-w-full uppercase`}>
                                  <RunaAiMorphText
                                    text={sessionPlan.staticPostInfo.headlineOnCard}
                                    previousText={morphState?.key === `session-headline-${idx}` ? morphState.previousText : null}
                                    active={morphState?.key === `session-headline-${idx}`}
                                  />
                                </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </InteractiveBlock>
                  ) : null}

                  {/* LEGENDA */}
                  <div data-pdf-atomic="true">
                  <InteractiveBlock
                    interactive={isInteractive}
                    label={`Legenda Final · Sessão 0${idx + 1}`}
                    sublabel="Copy pronta para publicar · Botão direito: Melhorar com IA"
                    target={{ kind: 'session-caption', sessionIndex: idx }}
                    aiFieldType="caption"
                    sessionIndex={idx}
                    textForCopy={sessionPlan.caption}
                    canUsePro={canUsePro}
                    isRefining={refiningKey === `session-caption-${idx}`}
                    onHoverChange={handleHoverSection}
                    onOpenDrawer={handleOpenDrawer}
                    onQuickAiRefine={handleQuickAiRefine}
                    onDuplicateSession={onDuplicateSession}
                    onCopyText={handleCopyText}
                  >
                    <div className="page-break-avoid pt-12 border-t mt-12 border-gray-100">
                      <RunaSectionHoverCard
                        disabled={!isInteractive}
                        eyebrow="COPY DA PUBLICAÇÃO"
                        title="Legenda Final"
                        description="Texto completo para acompanhar o post no feed, estruturado com gancho, desenvolvimento e CTA."
                      >
                        <p className={`text-[10px] font-bold uppercase tracking-widest mb-6 inline-block ${isInteractive ? 'underline decoration-dotted underline-offset-4 cursor-help' : ''}`} style={{ color: settings.colorTitle }}>
                          LEGENDA FINAL
                        </p>
                      </RunaSectionHoverCard>
                      <div className={`border p-10 text-[16px] font-light leading-relaxed whitespace-pre-wrap italic`} style={{ backgroundColor: settings.colorBackground, borderColor: docBorderColor, color: settings.colorText }}>
                        <RunaAiMorphText
                          text={sessionPlan.caption}
                          previousText={morphState?.key === `session-caption-${idx}` ? morphState.previousText : null}
                          active={morphState?.key === `session-caption-${idx}`}
                        />
                      </div>
                    </div>
                  </InteractiveBlock>
                  </div>
                </div>
              </div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* 5. VEREDITO */}
      {settings.showFooter && (
        <div data-pdf-section="footer">
        <InteractiveBlock
          interactive={isInteractive}
          label="Veredito & Assinaturas"
          sublabel="Nota editorial final e assinaturas · Botão direito: IA"
          target={{ kind: 'observation' }}
          aiFieldType="observation"
          textForCopy={doc.observation || ''}
          canUsePro={canUsePro}
          isRefining={refiningKey === 'observation'}
          onHoverChange={handleHoverSection}
          onOpenDrawer={handleOpenDrawer}
          onQuickAiRefine={handleQuickAiRefine}
          onCopyText={handleCopyText}
        >
          <footer className={`mt-40 pt-12 border-t page-break-avoid relative z-10`} style={{ borderColor: docBorderColor, color: settings.colorText }}>
            <div className="flex flex-col md:flex-row gap-8 items-end justify-between">
                {doc.observation && settings.showObservation && (
                  <p className={`${currentStyle.heading} text-2xl leading-snug flex-1 italic font-medium tracking-tight opacity-80`}>
                    "
                    <RunaAiMorphText
                      text={doc.observation}
                      previousText={morphState?.key === 'observation' ? morphState.previousText : null}
                      active={morphState?.key === 'observation'}
                    />
                    "
                  </p>
                )}
                
                <div className="flex flex-row flex-wrap gap-8 md:gap-12 items-end">
                  {settings.socialMediaSignature && (
                    <div className="flex flex-col items-end">
                       <span className={`text-[7px] uppercase tracking-[0.4em] opacity-50 mb-1 block`}>SOCIAL MEDIA</span>
                       <span className={`doc-heading text-lg italic tracking-tighter block mb-2 text-right`}>{settings.socialMediaSignature}</span>
                       <div className={`w-16 h-px ${isBgDark ? 'bg-white/20' : 'bg-black/20'}`}></div>
                    </div>
                  )}
                  
                  {settings.designerSignature && (
                    <div className="flex flex-col items-end">
                       <span className={`text-[7px] uppercase tracking-[0.4em] opacity-50 mb-1 block`}>DESIGNER</span>
                       <span className={`doc-heading text-lg italic tracking-tighter block mb-2 text-right`}>{settings.designerSignature}</span>
                       <div className={`w-16 h-px ${isBgDark ? 'bg-white/20' : 'bg-black/20'}`}></div>
                    </div>
                  )}

                  {settings.agencySignature && (
                    <div className="flex flex-col items-end">
                       <span className={`text-[7px] uppercase tracking-[0.4em] opacity-50 mb-1 block`}>AGÊNCIA</span>
                       <span className={`doc-heading text-lg italic tracking-tighter block mb-2 text-right font-bold`}>{settings.agencySignature}</span>
                       <div className={`w-16 h-px ${isBgDark ? 'bg-white/20' : 'bg-black/20'}`}></div>
                    </div>
                  )}

                  <div
                    className="flex flex-row items-end gap-4 pl-8 border-l shrink-0"
                    style={{ borderColor: docBorderColor, color: settings.colorText }}
                  >
                    {isEdited && (
                      <RunaEditedSeal
                        size={28}
                        color={settings.colorText}
                        editedAt={editedAt}
                        className="opacity-80 pb-0.5"
                      />
                    )}
                    {!settings.companyName || settings.companyName.trim().toUpperCase() === 'RUNA' ? (
                      <div className="opacity-90">
                        <RunaLogo variant="stacked" size={48} color={settings.colorText} />
                      </div>
                    ) : (
                      <div className="text-[9px] font-bold uppercase tracking-[0.5em] opacity-85 mb-2">
                        {settings.companyName}
                      </div>
                    )}
                  </div>
                </div>
            </div>
          </footer>
        </InteractiveBlock>
        </div>
      )}
      </div>

      {isInteractive && (
        <DocumentEditDrawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          target={drawerTarget}
          focusAi={drawerFocusAi}
          doc={doc}
          actions={{
            onUpdateDoc,
            onUpdateSession,
            onDuplicateSession,
            onRemoveSession,
            onNotify,
            onBlockAiRefined: (t, prev, next) => triggerMorph(getTargetKey(t), prev, next),
            canUsePro,
            clientId,
            toneOfVoice,
          }}
        />
      )}
    </RunaCanvasCursor>
  );
};

export default DocumentPreview;
