import React, { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel, {
  CarouselCounter,
  CarouselDots,
} from '@animate-ui/react/primitives/carousel';
import { ChevronLeft, ChevronRight, Layers, Sparkles } from 'lucide-react';
import { CarouselSlide } from '../../types';
import { RunaIconButton } from './RunaButton';

export interface RunaCarouselPreviewProps {
  slides: CarouselSlide[];
  cardBg: string;
  cardText: string;
  slideBg: string;
  slideText: string;
  borderColor: string;
  headingClass: string;
  accentColor: string;
  brandLabel?: string;
}

export const RunaCarouselPreview: React.FC<RunaCarouselPreviewProps> = ({
  slides,
  cardBg,
  cardText,
  slideBg,
  slideText,
  borderColor,
  headingClass,
  accentColor,
  brandLabel = 'PRÉVIA DO CARROSSEL',
}) => {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'center',
    loop: false,
    containScroll: false,
    scale: 0.88,
  });

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(slides.length > 1);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
    setCanPrev(emblaApi.canScrollPrev());
    setCanNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
    };
  }, [emblaApi, onSelect]);

  if (!slides || slides.length === 0) return null;

  const activeSlide = slides[selectedIndex] || slides[0];

  return (
    <div
      data-slot="carousel"
      className="rounded-[16px] border p-5 sm:p-7 space-y-5"
      style={{
        backgroundColor: cardBg,
        borderColor,
        color: cardText,
      }}
    >
      {/* Top bar with counter & navigation */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b"
        style={{ borderColor }}
      >
        <div className="flex items-center gap-2">
          <Layers size={14} style={{ color: accentColor }} />
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] opacity-75">
            {brandLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <CarouselCounter
            className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] px-2.5 py-1 rounded-full border"
            style={{ borderColor, color: cardText }}
            format={(current, count) => (
              <span className="inline-flex items-center gap-1">
                <span>SLIDE</span>
                {current}
                <span className="opacity-50">/ {count}</span>
              </span>
            )}
          />
          <RunaIconButton
            size="xs"
            variant="default"
            disabled={!canPrev}
            onClick={() => emblaApi?.scrollPrev()}
            aria-label="Slide anterior"
          >
            <ChevronLeft size={14} />
          </RunaIconButton>
          <RunaIconButton
            size="xs"
            variant="default"
            disabled={!canNext}
            onClick={() => emblaApi?.scrollNext()}
            aria-label="Próximo slide"
          >
            <ChevronRight size={14} />
          </RunaIconButton>
        </div>
      </div>

      {/* Embla animated viewport */}
      <div ref={emblaRef} className="overflow-hidden cursor-grab active:cursor-grabbing py-2">
        <div className="flex -ml-4">
          {slides.map((slide, idx) => (
            <div
              key={slide.slideNumber ?? idx}
              className="pl-4 shrink-0 grow-0 basis-[88%] sm:basis-[72%] md:basis-[66%]"
            >
              <div
                onClick={() => emblaApi?.scrollTo(idx)}
                className="relative aspect-[4/5] rounded-[14px] p-7 sm:p-9 flex flex-col justify-between shadow-xl overflow-hidden border select-none"
                style={{
                  backgroundColor: slideBg,
                  color: slideText,
                  borderColor: 'rgba(255,255,255,0.14)',
                }}
              >
                <div className="flex items-center justify-between gap-2 opacity-70">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.25em]">
                    TELA {slide.slideNumber < 10 ? `0${slide.slideNumber}` : slide.slideNumber}
                  </span>
                  <span className="font-mono text-[9px] uppercase tracking-[0.2em]">
                    {idx === 0 ? 'CAPA' : idx === slides.length - 1 ? 'CTA FINAL' : 'CONTEÚDO'}
                  </span>
                </div>

                <div className="my-auto py-4 text-center">
                  <p
                    className={`${headingClass} text-lg sm:text-xl md:text-2xl italic leading-snug uppercase break-words`}
                    style={{ color: slideText }}
                  >
                    {slide.textOnCard}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-current/15 opacity-65">
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em] whitespace-nowrap">
                    4:5 FEED
                  </span>
                  <span className="font-mono text-[9px] font-bold whitespace-nowrap">
                    {idx + 1} / {slides.length}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Animated Dots */}
      <div className="flex justify-center pt-1" style={{ color: cardText }}>
        <CarouselDots className="flex items-center gap-2" />
      </div>

      {/* Designer Brief synchronized with active slide */}
      {activeSlide && (
        <div
          className="rounded-[12px] border p-4 sm:p-5 space-y-2"
          style={{
            borderColor,
            backgroundColor: 'rgba(128,128,128,0.06)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] opacity-70">
              <Sparkles size={12} style={{ color: accentColor }} />
              DESIGNER BRIEF · TELA{' '}
              {activeSlide.slideNumber < 10
                ? `0${activeSlide.slideNumber}`
                : activeSlide.slideNumber}
            </span>
            <span className="font-mono text-[9px] uppercase tracking-widest opacity-50">
              Arraste ou use as setas
            </span>
          </div>
          <p className="text-[13px] font-medium leading-relaxed break-words opacity-95">
            {activeSlide.visualDescription}
          </p>
        </div>
      )}
    </div>
  );
};
