import React, { useState } from 'react';
import { Sparkles, Loader2, X, Lock } from 'lucide-react';
import { refineEditorialBlockStream, RefineFieldType } from './geminiService';
import { RunaMorphingText } from '../../shared/ui/RunaAnimatedText';

const QUICK_INSTRUCTIONS = [
  'Mais provocativo e magnético',
  'Mais curto e direto',
  'Tom mais sofisticado e editorial',
  'Mais foco em conversão e autoridade',
];

interface BlockRefinePopoverProps {
  fieldType: RefineFieldType;
  currentText: string;
  canUsePro: boolean;
  context?: {
    projectTitle?: string;
    format?: string;
    theme?: string;
    toneOfVoice?: string;
  };
  onRefined: (newText: string) => void;
  onError?: (message: string) => void;
}

const BlockRefinePopover: React.FC<BlockRefinePopoverProps> = ({
  fieldType,
  currentText,
  canUsePro,
  context,
  onRefined,
  onError,
}) => {
  const [open, setOpen] = useState(false);
  const [customInstruction, setCustomInstruction] = useState('');
  const [loading, setLoading] = useState(false);

  if (!canUsePro) {
    return null;
  }

  const runRefine = async (instruction: string) => {
    if (!canUsePro) {
      onError?.('Edição Cirúrgica com IA disponível nos planos Estrategista e Agência.');
      return;
    }
    if (!currentText.trim()) {
      onError?.('Escreva ou gere um texto neste campo antes de refinar.');
      return;
    }
    if (!instruction.trim()) return;

    try {
      setLoading(true);
      const refined = await refineEditorialBlockStream(
        {
          fieldType,
          currentText,
          instruction,
          context,
        },
        (partialText) => {
          onRefined(partialText);
        }
      );
      onRefined(refined);
      setCustomInstruction('');
      setOpen(false);
    } catch (err: any) {
      onError?.(err?.message || 'Erro ao refinar bloco com IA.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => {
          if (!canUsePro) {
            onError?.('Edição Cirúrgica com IA disponível nos planos Estrategista e Agência.');
            return;
          }
          setOpen((v) => !v);
        }}
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] border font-mono text-[9px] font-semibold uppercase tracking-[0.12em] transition-all cursor-pointer ${
          canUsePro
            ? 'bg-paper-subtle dark:bg-charcoal-hover border-border-subtle dark:border-charcoal-border text-ink-primary dark:text-paper hover:border-ink-primary dark:hover:border-paper'
            : 'bg-paper/60 dark:bg-charcoal-bg border-border-subtle/70 text-ink-muted dark:text-paper/40'
        }`}
        title={canUsePro ? 'Refinar apenas este bloco com IA' : 'Disponível nos planos Estrategista e Boutique'}
      >
        {loading ? (
          <Loader2 size={10} className="animate-spin" />
        ) : canUsePro ? (
          <Sparkles size={10} />
        ) : (
          <Lock size={9} />
        )}
        {loading ? (
          <RunaMorphingText
            text={['Refinando...', 'Polindo copy...']}
            loop
            holdDelay={850}
          />
        ) : (
          <span>Refinar IA</span>
        )}
      </button>

      {open && (
        <div className="mt-2 p-3.5 rounded-[12px] border-[1.5px] border-ink-primary dark:border-paper bg-paper-elevated dark:bg-charcoal-surface shadow-ink-md space-y-2.5 w-full min-w-[260px] z-20">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-ink-muted dark:text-paper/55">
              EDIÇÃO CIRÚRGICA COM IA
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-ink-muted hover:text-ink-primary dark:hover:text-paper cursor-pointer"
            >
              <X size={12} />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_INSTRUCTIONS.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={loading}
                onClick={() => runRefine(preset)}
                className="px-2 py-1 rounded-[6px] border border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg text-[10px] font-medium text-ink-primary dark:text-paper hover:border-ink-primary dark:hover:border-paper transition-colors disabled:opacity-40 cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={customInstruction}
              onChange={(e) => setCustomInstruction(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  runRefine(customInstruction);
                }
              }}
              placeholder="Ou digite um ajuste específico..."
              className="ui-input flex-1 px-2.5 py-1.5 text-[11px]"
              disabled={loading}
            />
            <button
              type="button"
              disabled={loading || !customInstruction.trim()}
              onClick={() => runRefine(customInstruction)}
              className="btn-runa-primary px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] disabled:opacity-40 cursor-pointer shrink-0"
            >
              {loading ? '...' : 'Aplicar'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BlockRefinePopover;
