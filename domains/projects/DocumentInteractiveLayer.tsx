import React, { useEffect, useState } from 'react';
import {
  Copy,
  Edit3,
  Layers,
  Loader2,
  MoreHorizontal,
  Sparkles,
  Trash2,
  Wand2,
  Files,
  Lock,
} from 'lucide-react';
import { EditorialDocument, SessionPlan } from '../../types';
import { refineEditorialBlockStream, RefineFieldType } from './geminiService';
import {
  RunaButton,
  RunaContextMenu,
  RunaContextMenuContent,
  RunaContextMenuItem,
  RunaContextMenuLabel,
  RunaContextMenuSeparator,
  RunaContextMenuSub,
  RunaContextMenuSubContent,
  RunaContextMenuSubTrigger,
  RunaContextMenuTrigger,
  RunaDrawer,
  RunaDropdownMenu,
  RunaDropdownMenuContent,
  RunaDropdownMenuItem,
  RunaDropdownMenuLabel,
  RunaDropdownMenuSeparator,
  RunaDropdownMenuSub,
  RunaDropdownMenuSubContent,
  RunaDropdownMenuSubTrigger,
  RunaDropdownMenuTrigger,
  RunaIconButton,
  RunaMorphingText,
  RunaRadioGroup,
} from '../../shared/ui';

function useIsMobileViewport(breakpoint = 768): boolean {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < breakpoint
  );
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, [breakpoint]);
  return isMobile;
}

export type EditableTarget =
  | { kind: 'cover' }
  | { kind: 'architecture' }
  | { kind: 'observation' }
  | {
      kind:
        | 'session-theme'
        | 'session-briefing'
        | 'session-stories'
        | 'session-hook'
        | 'session-headline'
        | 'session-caption'
        | 'session-format';
      sessionIndex: number;
    };

export const AI_REFINE_PRESETS = [
  {
    value: 'editorial',
    label: 'Editorial & Sofisticado',
    description: 'Linguagem de agência premium, menos clichê e mais autoridade.',
    instruction:
      'Reescreva com tom editorial sofisticado, ritmo limpo e autoridade de marca, mantendo concisão.',
  },
  {
    value: 'persuasive',
    label: 'Persuasivo & Conversão',
    description: 'Foco em desejo, clareza de benefício e chamada forte para ação.',
    instruction:
      'Torne mais persuasivo e orientado a conversão, destacando benefício claro sem soar vendedor genérico.',
  },
  {
    value: 'concise',
    label: 'Mais Curto & Direto',
    description: 'Corta excessos mantendo o impacto central em menos linhas.',
    instruction:
      'Deixe mais curto, direto e escaneável, preservando a ideia central e o impacto.',
  },
  {
    value: 'hook',
    label: 'Scroll-Stopper / Provocativo',
    description: 'Abertura magnética que quebra padrão nos primeiros segundos.',
    instruction:
      'Reescreva com abertura magnética e provocativa que prenda atenção imediata nos 3 primeiros segundos.',
  },
] as const;

export const SESSION_FORMAT_OPTIONS = [
  { value: 'REELS', label: 'REELS', description: 'Vídeo vertical com gancho e cenas' },
  { value: 'CARROSSEL', label: 'CARROSSEL', description: 'Sequência de telas para salvar' },
  { value: 'POST', label: 'POST', description: 'Arte estática de impacto' },
  { value: 'FOTO', label: 'FOTO', description: 'Fotografia editorial autoral' },
  { value: 'MEME', label: 'MEME', description: 'Identificação rápida e alcance' },
  { value: 'STORIES', label: 'STORIES', description: 'Sequência conversacional' },
];

export interface DocumentCanvasActions {
  onUpdateDoc?: (key: keyof EditorialDocument, value: any) => void;
  onUpdateSession?: (idx: number, key: keyof SessionPlan, value: any) => void;
  onDuplicateSession?: (idx: number) => void;
  onRemoveSession?: (idx: number) => void;
  onNotify?: (message: string, type?: 'success' | 'error') => void;
  onBlockAiRefined?: (target: EditableTarget, previousText: string, newText: string) => void;
  canUsePro?: boolean;
  clientId?: string | null;
  toneOfVoice?: string;
}

interface InteractiveBlockProps {
  interactive: boolean;
  label: string;
  sublabel: string;
  target: EditableTarget;
  textForCopy?: string;
  aiFieldType?: RefineFieldType;
  sessionIndex?: number;
  canUsePro?: boolean;
  isRefining?: boolean;
  onHoverChange: (label: string, sublabel: string) => void;
  onOpenDrawer: (target: EditableTarget, focusAi?: boolean) => void;
  onQuickAiRefine?: (target: EditableTarget, fieldType: RefineFieldType, instruction: string) => void;
  onDuplicateSession?: (idx: number) => void;
  onCopyText?: (text: string) => void;
  children: React.ReactNode;
  className?: string;
}

export const InteractiveBlock: React.FC<InteractiveBlockProps> = ({
  interactive,
  label,
  sublabel,
  target,
  textForCopy,
  aiFieldType,
  sessionIndex,
  canUsePro = true,
  isRefining = false,
  onHoverChange,
  onOpenDrawer,
  onQuickAiRefine,
  onDuplicateSession,
  onCopyText,
  children,
  className = '',
}) => {
  const isMobile = useIsMobileViewport(768);

  if (!interactive) {
    return <div className={className}>{children}</div>;
  }

  return (
    <RunaContextMenu>
      <RunaContextMenuTrigger asChild>
        <div
          onMouseEnter={() => onHoverChange(label, sublabel)}
          onDoubleClick={(e) => {
            e.stopPropagation();
            onOpenDrawer(target, false);
          }}
          className={`relative rounded-[8px] transition-[outline-color,opacity] duration-150 hover:outline hover:outline-1 hover:outline-dashed hover:outline-current/35 hover:outline-offset-4 ${
            isRefining ? 'opacity-60 pointer-events-none' : ''
          } ${className}`}
        >
          {/* Botão discreto de edição direta no mobile (evita depender de clique direito / seleção de texto) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDrawer(target, false);
            }}
            aria-label={`Editar ${label}`}
            title={`Editar ${label}`}
            className="no-print md:hidden absolute top-1.5 right-1.5 z-20 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-ink-primary/85 text-paper dark:bg-paper/90 dark:text-ink-primary font-mono text-[9px] font-semibold uppercase tracking-[0.12em] shadow-sm active:scale-95 transition-transform"
          >
            <Edit3 size={10} />
            <span>Editar</span>
          </button>

          {isRefining && (
            <div className="absolute inset-0 z-30 flex items-center justify-center rounded-[8px] bg-ink-primary/15 backdrop-blur-[1px]">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-ink-primary text-paper font-mono text-[10px] font-bold uppercase tracking-[0.16em] shadow-ink-sm">
                <Loader2 size={12} className="animate-spin" />
                Melhorando com IA...
              </span>
            </div>
          )}
          {children}
        </div>
      </RunaContextMenuTrigger>

      <RunaContextMenuContent>
        <RunaContextMenuLabel>{label}</RunaContextMenuLabel>

        <RunaContextMenuItem onSelect={() => onOpenDrawer(target, false)}>
          <Edit3 size={13} className="shrink-0" />
          <span>Editar este bloco</span>
        </RunaContextMenuItem>

        {aiFieldType && onQuickAiRefine && canUsePro && (
          isMobile ? (
            <RunaContextMenuItem onSelect={() => onOpenDrawer(target, true)}>
              <Sparkles size={13} className="shrink-0" />
              <span>Melhorar texto com IA</span>
            </RunaContextMenuItem>
          ) : (
            <RunaContextMenuSub>
              <RunaContextMenuSubTrigger>
                <Sparkles size={13} className="shrink-0" />
                <span>Melhorar texto com IA</span>
              </RunaContextMenuSubTrigger>
              <RunaContextMenuSubContent>
                <RunaContextMenuLabel>ESCOLHA A DIREÇÃO</RunaContextMenuLabel>
                {AI_REFINE_PRESETS.map((preset) => (
                  <RunaContextMenuItem
                    key={preset.value}
                    onSelect={() => onQuickAiRefine(target, aiFieldType, preset.instruction)}
                  >
                    <Wand2 size={12} className="shrink-0 opacity-75" />
                    <span>{preset.label}</span>
                  </RunaContextMenuItem>
                ))}
                <RunaContextMenuSeparator />
                <RunaContextMenuItem tone="accent" onSelect={() => onOpenDrawer(target, true)}>
                  <Sparkles size={12} className="shrink-0" />
                  <span>Instrução personalizada...</span>
                </RunaContextMenuItem>
              </RunaContextMenuSubContent>
            </RunaContextMenuSub>
          )
        )}

        {textForCopy && onCopyText && (
          <RunaContextMenuItem onSelect={() => onCopyText(textForCopy)}>
            <Copy size={13} className="shrink-0" />
            <span>Copiar texto</span>
          </RunaContextMenuItem>
        )}

        {typeof sessionIndex === 'number' && (
          <>
            <RunaContextMenuSeparator />
            <RunaContextMenuItem
              onSelect={() => onOpenDrawer({ kind: 'session-format', sessionIndex }, false)}
            >
              <Layers size={13} className="shrink-0" />
              <span>Alterar formato da sessão</span>
            </RunaContextMenuItem>
            {onDuplicateSession && (
              <RunaContextMenuItem onSelect={() => onDuplicateSession(sessionIndex)}>
                <Files size={13} className="shrink-0" />
                <span>Duplicar sessão</span>
              </RunaContextMenuItem>
            )}
          </>
        )}
      </RunaContextMenuContent>
    </RunaContextMenu>
  );
};

interface SessionActionsDropdownProps {
  sessionIndex: number;
  session: SessionPlan;
  canRemove: boolean;
  canUsePro?: boolean;
  onOpenDrawer: (target: EditableTarget, focusAi?: boolean) => void;
  onQuickAiRefine: (target: EditableTarget, fieldType: RefineFieldType, instruction: string) => void;
  onDuplicateSession?: (idx: number) => void;
  onRemoveSession?: (idx: number) => void;
  onCopyText: (text: string) => void;
}

export const SessionActionsDropdown: React.FC<SessionActionsDropdownProps> = ({
  sessionIndex,
  session,
  canRemove,
  canUsePro = true,
  onOpenDrawer,
  onQuickAiRefine,
  onDuplicateSession,
  onRemoveSession,
  onCopyText,
}) => {
  const isMobile = useIsMobileViewport(768);

  return (
    <RunaDropdownMenu>
      <RunaDropdownMenuTrigger asChild>
        <RunaIconButton
          variant="default"
          size="xs"
          aria-label="Ações da sessão"
          title="Ações da sessão"
        >
          <MoreHorizontal size={14} />
        </RunaIconButton>
      </RunaDropdownMenuTrigger>
      <RunaDropdownMenuContent align="end">
        <RunaDropdownMenuLabel>
          SESSÃO {sessionIndex + 1 < 10 ? `0${sessionIndex + 1}` : sessionIndex + 1} · {session.format}
        </RunaDropdownMenuLabel>
        <RunaDropdownMenuItem
          onSelect={() => onOpenDrawer({ kind: 'session-theme', sessionIndex }, false)}
        >
          <Edit3 size={13} />
          <span>Editar tema e conteúdo</span>
        </RunaDropdownMenuItem>
        <RunaDropdownMenuItem
          onSelect={() => onOpenDrawer({ kind: 'session-format', sessionIndex }, false)}
        >
          <Layers size={13} />
          <span>Trocar formato da sessão</span>
        </RunaDropdownMenuItem>

        {canUsePro && (
          <>
            <RunaDropdownMenuSeparator />

            {isMobile ? (
              <RunaDropdownMenuItem
                onSelect={() => onOpenDrawer({ kind: 'session-caption', sessionIndex }, true)}
              >
                <Sparkles size={13} />
                <span>Melhorar legenda com IA</span>
              </RunaDropdownMenuItem>
            ) : (
              <RunaDropdownMenuSub>
                <RunaDropdownMenuSubTrigger>
                  <Sparkles size={13} />
                  <span>Melhorar legenda com IA</span>
                </RunaDropdownMenuSubTrigger>
                <RunaDropdownMenuSubContent>
                  {AI_REFINE_PRESETS.map((preset) => (
                    <RunaDropdownMenuItem
                      key={preset.value}
                      onSelect={() =>
                        onQuickAiRefine(
                          { kind: 'session-caption', sessionIndex },
                          'caption',
                          preset.instruction
                        )
                      }
                    >
                      <Wand2 size={12} />
                      <span>{preset.label}</span>
                    </RunaDropdownMenuItem>
                  ))}
                </RunaDropdownMenuSubContent>
              </RunaDropdownMenuSub>
            )}

            <RunaDropdownMenuItem
              onSelect={() => onOpenDrawer({ kind: 'session-briefing', sessionIndex }, true)}
            >
              <Sparkles size={13} />
              <span>Refinar briefing criativo com IA</span>
            </RunaDropdownMenuItem>
          </>
        )}

        <RunaDropdownMenuSeparator />

        {session.caption && (
          <RunaDropdownMenuItem onSelect={() => onCopyText(session.caption)}>
            <Copy size={13} />
            <span>Copiar legenda final</span>
          </RunaDropdownMenuItem>
        )}

        {onDuplicateSession && (
          <RunaDropdownMenuItem onSelect={() => onDuplicateSession(sessionIndex)}>
            <Files size={13} />
            <span>Duplicar sessão</span>
          </RunaDropdownMenuItem>
        )}

        {canRemove && onRemoveSession && (
          <>
            <RunaDropdownMenuSeparator />
            <RunaDropdownMenuItem tone="danger" onSelect={() => onRemoveSession(sessionIndex)}>
              <Trash2 size={13} />
              <span>Excluir sessão</span>
            </RunaDropdownMenuItem>
          </>
        )}
      </RunaDropdownMenuContent>
    </RunaDropdownMenu>
  );
};

interface DocumentEditDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: EditableTarget | null;
  focusAi?: boolean;
  doc: EditorialDocument;
  actions: DocumentCanvasActions;
}

function getTargetMeta(target: EditableTarget | null, doc: EditorialDocument) {
  if (!target) return { eyebrow: 'EDITOR', title: 'Editar bloco', aiFieldType: null as RefineFieldType | null };
  switch (target.kind) {
    case 'cover':
      return { eyebrow: 'CAPA DO DOSSIÊ', title: 'Capa & Posicionamento', aiFieldType: null };
    case 'architecture':
      return { eyebrow: 'ESTRATÉGIA BASE', title: 'Pilares Estratégicos', aiFieldType: null };
    case 'observation':
      return { eyebrow: 'VEREDITO EDITORIAL', title: 'Observações Finais', aiFieldType: 'observation' as RefineFieldType };
    case 'session-theme':
      return {
        eyebrow: `SESSÃO 0${target.sessionIndex + 1}`,
        title: 'Tema Principal',
        aiFieldType: 'theme' as RefineFieldType,
      };
    case 'session-briefing':
      return {
        eyebrow: `SESSÃO 0${target.sessionIndex + 1}`,
        title: 'Briefing Criativo',
        aiFieldType: 'creativeDirection' as RefineFieldType,
      };
    case 'session-stories':
      return {
        eyebrow: `SESSÃO 0${target.sessionIndex + 1}`,
        title: 'Stories Sugeridos',
        aiFieldType: 'story' as RefineFieldType,
      };
    case 'session-hook':
      return {
        eyebrow: `SESSÃO 0${target.sessionIndex + 1} · REELS`,
        title: 'Gancho (0–3s)',
        aiFieldType: 'hook' as RefineFieldType,
      };
    case 'session-headline':
      return {
        eyebrow: `SESSÃO 0${target.sessionIndex + 1} · POST`,
        title: 'Conceito Visual & Headline',
        aiFieldType: 'headline' as RefineFieldType,
      };
    case 'session-caption':
      return {
        eyebrow: `SESSÃO 0${target.sessionIndex + 1}`,
        title: 'Legenda Final',
        aiFieldType: 'caption' as RefineFieldType,
      };
    case 'session-format':
      return {
        eyebrow: `SESSÃO 0${target.sessionIndex + 1} · ${doc.sessions[target.sessionIndex]?.format || ''}`,
        title: 'Formato da Sessão',
        aiFieldType: null,
      };
  }
}

export const DocumentEditDrawer: React.FC<DocumentEditDrawerProps> = ({
  open,
  onOpenChange,
  target,
  focusAi = false,
  doc,
  actions,
}) => {
  const isMobile = useIsMobileViewport(768);
  const [aiTone, setAiTone] = useState<string>('editorial');
  const [customInstruction, setCustomInstruction] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setCustomInstruction('');
    }
  }, [open, target]);

  const meta = getTargetMeta(target, doc);
  const session =
    target && 'sessionIndex' in target ? doc.sessions[target.sessionIndex] : undefined;

  const getCurrentBlockText = (): string => {
    if (!target) return '';
    if (target.kind === 'observation') return doc.observation || '';
    if (!session) return '';
    switch (target.kind) {
      case 'session-theme':
        return session.theme || '';
      case 'session-briefing':
        return session.creativeDirection || '';
      case 'session-stories':
        return (session.storySuggestions || []).join('\n');
      case 'session-hook':
        return session.reelsScript?.hook || '';
      case 'session-headline':
        return session.staticPostInfo?.headlineOnCard || '';
      case 'session-caption':
        return session.caption || '';
      default:
        return '';
    }
  };

  const applyRefinedText = (refined: string) => {
    if (!target) return;
    if (target.kind === 'observation') {
      actions.onUpdateDoc?.('observation', refined);
      return;
    }
    if (!session || !('sessionIndex' in target)) return;
    const idx = target.sessionIndex;
    switch (target.kind) {
      case 'session-theme':
        actions.onUpdateSession?.(idx, 'theme', refined);
        break;
      case 'session-briefing':
        actions.onUpdateSession?.(idx, 'creativeDirection', refined);
        break;
      case 'session-stories':
        actions.onUpdateSession?.(
          idx,
          'storySuggestions',
          refined
            .split('\n')
            .map((l) => l.replace(/^[-•*\d.)\s]+/, '').trim())
            .filter(Boolean)
        );
        break;
      case 'session-hook':
        if (session.reelsScript) {
          actions.onUpdateSession?.(idx, 'reelsScript', { ...session.reelsScript, hook: refined });
        }
        break;
      case 'session-headline':
        if (session.staticPostInfo) {
          actions.onUpdateSession?.(idx, 'staticPostInfo', {
            ...session.staticPostInfo,
            headlineOnCard: refined,
          });
        }
        break;
      case 'session-caption':
        actions.onUpdateSession?.(idx, 'caption', refined);
        break;
    }
  };

  const handleRunAiRefine = async () => {
    if (!meta.aiFieldType) return;
    if (actions.canUsePro === false) {
      actions.onNotify?.(
        'Melhoria com IA por bloco disponível nos planos Estrategista e Agência.',
        'error'
      );
      return;
    }
    const currentText = getCurrentBlockText().trim();
    if (!currentText) {
      actions.onNotify?.('Escreva algum texto neste bloco antes de melhorar com IA.', 'error');
      return;
    }

    const chosenPreset = AI_REFINE_PRESETS.find((p) => p.value === aiTone);
    const instruction = customInstruction.trim()
      ? `${chosenPreset ? `${chosenPreset.instruction} ` : ''}Ajuste adicional: ${customInstruction.trim()}`
      : chosenPreset?.instruction || 'Melhore a clareza, ritmo e impacto editorial deste texto.';

    try {
      setAiLoading(true);
      const refined = await refineEditorialBlockStream(
        {
          fieldType: meta.aiFieldType,
          currentText,
          instruction,
          clientId: actions.clientId,
          context: {
            projectTitle: doc.title,
            format: session?.format,
            theme: session?.theme,
            toneOfVoice: actions.toneOfVoice,
          },
        },
        (partialText) => {
          applyRefinedText(partialText);
        }
      );
      applyRefinedText(refined);
      if (target) {
        actions.onBlockAiRefined?.(target, currentText, refined);
      }
      setCustomInstruction('');
      actions.onNotify?.('Bloco melhorado com IA com sucesso.', 'success');
    } catch (err: any) {
      actions.onNotify?.(err?.message || 'Erro ao melhorar texto com IA.', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <RunaDrawer
      open={open}
      onOpenChange={onOpenChange}
      eyebrow={meta.eyebrow}
      title={meta.title}
      description={isMobile ? 'As alterações são aplicadas em tempo real no dossiê.' : 'As alterações aparecem em tempo real no dossiê ao lado.'}
      direction={isMobile ? 'bottom' : 'right'}
      footer={
        <RunaButton variant="primary" size="sm" onClick={() => onOpenChange(false)}>
          Concluir edição
        </RunaButton>
      }
    >
      {target?.kind === 'cover' && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
              TÍTULO PRINCIPAL
            </label>
            <input
              type="text"
              value={doc.title}
              onChange={(e) => actions.onUpdateDoc?.('title', e.target.value)}
              className="ui-input w-full px-3.5 py-2.5 text-sm font-bold"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
              SUBTÍTULO DE IMPACTO
            </label>
            <input
              type="text"
              value={doc.subtitle || ''}
              onChange={(e) => actions.onUpdateDoc?.('subtitle', e.target.value)}
              className="ui-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
              FRASE DE POSICIONAMENTO
            </label>
            <input
              type="text"
              value={doc.positionPhrase || ''}
              onChange={(e) => actions.onUpdateDoc?.('positionPhrase', e.target.value)}
              className="ui-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
      )}

      {target?.kind === 'architecture' && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
              ATMOSFERA (FEELING)
            </label>
            <textarea
              rows={2}
              value={doc.architecture.feeling || ''}
              onChange={(e) =>
                actions.onUpdateDoc?.('architecture', {
                  ...doc.architecture,
                  feeling: e.target.value,
                })
              }
              className="ui-input w-full px-3.5 py-2.5 text-xs leading-relaxed"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
              FOCO DE DOR (PAIN)
            </label>
            <textarea
              rows={2}
              value={doc.architecture.pain || ''}
              onChange={(e) =>
                actions.onUpdateDoc?.('architecture', {
                  ...doc.architecture,
                  pain: e.target.value,
                })
              }
              className="ui-input w-full px-3.5 py-2.5 text-xs leading-relaxed"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
              AUTORIDADE (AUTHORITY)
            </label>
            <textarea
              rows={2}
              value={doc.architecture.authority || ''}
              onChange={(e) =>
                actions.onUpdateDoc?.('architecture', {
                  ...doc.architecture,
                  authority: e.target.value,
                })
              }
              className="ui-input w-full px-3.5 py-2.5 text-xs leading-relaxed"
            />
          </div>
        </div>
      )}

      {target?.kind === 'observation' && (
        <div className="space-y-2">
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
            VEREDITO / NOTA EDITORIAL
          </label>
          <textarea
            rows={4}
            value={doc.observation || ''}
            onChange={(e) => actions.onUpdateDoc?.('observation', e.target.value)}
            className="ui-input w-full px-3.5 py-2.5 text-sm leading-relaxed"
          />
        </div>
      )}

      {target?.kind === 'session-format' && session && (
        <div className="space-y-3">
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
            ESCOLHA O FORMATO DA SESSÃO
          </label>
          <RunaRadioGroup
            value={session.format}
            onValueChange={(val) => actions.onUpdateSession?.(target.sessionIndex, 'format', val)}
            columns={2}
            options={SESSION_FORMAT_OPTIONS}
            aria-label="Formato da sessão"
          />
        </div>
      )}

      {target?.kind === 'session-theme' && session && (
        <div className="space-y-2">
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
            TEMA PRINCIPAL DA SESSÃO
          </label>
          <textarea
            rows={3}
            value={session.theme || ''}
            onChange={(e) => actions.onUpdateSession?.(target.sessionIndex, 'theme', e.target.value)}
            className="ui-input w-full px-3.5 py-2.5 text-sm leading-relaxed"
          />
        </div>
      )}

      {target?.kind === 'session-briefing' && session && (
        <div className="space-y-2">
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
            BRIEFING CRIATIVO (DIREÇÃO DE ARTE)
          </label>
          <textarea
            rows={5}
            value={session.creativeDirection || ''}
            onChange={(e) =>
              actions.onUpdateSession?.(target.sessionIndex, 'creativeDirection', e.target.value)
            }
            className="ui-input w-full px-3.5 py-2.5 text-sm leading-relaxed"
          />
        </div>
      )}

      {target?.kind === 'session-stories' && session && (
        <div className="space-y-2">
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
            STORIES SUGERIDOS (UM POR LINHA)
          </label>
          <textarea
            rows={6}
            value={(session.storySuggestions || []).join('\n')}
            onChange={(e) =>
              actions.onUpdateSession?.(
                target.sessionIndex,
                'storySuggestions',
                e.target.value.split('\n')
              )
            }
            className="ui-input w-full px-3.5 py-2.5 text-xs font-mono leading-relaxed"
          />
        </div>
      )}

      {target?.kind === 'session-hook' && session?.reelsScript && (
        <div className="space-y-2">
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
            GANCHO DE REELS (0–3 SEGUNDOS)
          </label>
          <textarea
            rows={4}
            value={session.reelsScript.hook || ''}
            onChange={(e) =>
              actions.onUpdateSession?.(target.sessionIndex, 'reelsScript', {
                ...session.reelsScript,
                hook: e.target.value,
              })
            }
            className="ui-input w-full px-3.5 py-2.5 text-sm leading-relaxed"
          />
        </div>
      )}

      {target?.kind === 'session-headline' && session?.staticPostInfo && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
              HEADLINE NO CARD
            </label>
            <textarea
              rows={3}
              value={session.staticPostInfo.headlineOnCard || ''}
              onChange={(e) =>
                actions.onUpdateSession?.(target.sessionIndex, 'staticPostInfo', {
                  ...session.staticPostInfo,
                  headlineOnCard: e.target.value,
                })
              }
              className="ui-input w-full px-3.5 py-2.5 text-sm font-semibold leading-relaxed"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
              COMPOSIÇÃO VISUAL (VISUAL CONCEPT)
            </label>
            <textarea
              rows={4}
              value={session.staticPostInfo.visualComposition || ''}
              onChange={(e) =>
                actions.onUpdateSession?.(target.sessionIndex, 'staticPostInfo', {
                  ...session.staticPostInfo,
                  visualComposition: e.target.value,
                })
              }
              className="ui-input w-full px-3.5 py-2.5 text-xs leading-relaxed"
            />
          </div>
        </div>
      )}

      {target?.kind === 'session-caption' && session && (
        <div className="space-y-2">
          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
            LEGENDA FINAL
          </label>
          <textarea
            rows={8}
            value={session.caption || ''}
            onChange={(e) =>
              actions.onUpdateSession?.(target.sessionIndex, 'caption', e.target.value)
            }
            className="ui-input w-full px-3.5 py-2.5 text-sm leading-relaxed"
          />
        </div>
      )}

      {/* Bloco de Melhoria com IA (contexto enxuto para economizar tokens) */}
      {meta.aiFieldType && (
        actions.canUsePro === false ? (
          <div className="p-4 rounded-[14px] border-[1.5px] border-dashed border-border-subtle dark:border-charcoal-border bg-paper/60 dark:bg-charcoal-bg/50 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lock size={13} className="text-ink-muted dark:text-paper/55" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-secondary dark:text-paper/75">
                  EDIÇÃO CIRÚRGICA COM IA
                </span>
              </div>
              <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] px-2 py-0.5 rounded-full bg-ink-primary/10 dark:bg-paper/10 text-ink-secondary dark:text-paper/70">
                Estrategista+
              </span>
            </div>
            <p className="text-xs text-ink-secondary dark:text-paper/65 leading-relaxed">
              Você pode editar o texto livremente acima. A reescrita automática por bloco com IA está disponível nos planos <strong>Estrategista</strong> e <strong>Agência</strong>.
            </p>
            <a
              href="/#planos"
              className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-primary dark:text-paper underline underline-offset-4 hover:opacity-75 transition-opacity"
            >
              Conhecer planos →
            </a>
          </div>
        ) : (
        <div
          className={`p-4 rounded-[14px] border-[1.5px] space-y-4 ${
            focusAi
              ? 'border-ink-primary dark:border-paper bg-paper dark:bg-charcoal-bg shadow-ink-sm'
              : 'border-border-subtle dark:border-charcoal-border bg-paper/70 dark:bg-charcoal-bg/60'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-ink-primary dark:text-paper" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-ink-primary dark:text-paper">
                MELHORAR TEXTO COM IA
              </span>
            </div>
            <span className="font-mono text-[9px] uppercase tracking-wider text-ink-muted dark:text-paper/45">
              Contexto enxuto
            </span>
          </div>

          <RunaRadioGroup
            value={aiTone}
            onValueChange={setAiTone}
            columns={1}
            options={AI_REFINE_PRESETS.map((p) => ({
              value: p.value,
              label: p.label,
              description: p.description,
            }))}
            aria-label="Direção da melhoria com IA"
          />

          <div className="space-y-1.5">
            <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted dark:text-paper/50">
              INSTRUÇÃO EXTRA (OPCIONAL)
            </label>
            <input
              type="text"
              value={customInstruction}
              onChange={(e) => setCustomInstruction(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleRunAiRefine();
                }
              }}
              placeholder="Ex: inclua um CTA para agendar diagnóstico no direct..."
              className="ui-input w-full px-3 py-2 text-xs"
              disabled={aiLoading}
            />
          </div>

          <RunaButton
            variant="primary"
            size="md"
            disabled={aiLoading}
            onClick={handleRunAiRefine}
            className="w-full uppercase tracking-[0.14em] text-[11px]"
          >
            {aiLoading ? (
              <>
                <Loader2 size={14} className="animate-spin shrink-0" />
                <RunaMorphingText
                  text={['Analisando contexto...', 'Reescrevendo com IA...', 'Polindo ritmo...']}
                  loop
                  holdDelay={900}
                />
              </>
            ) : (
              <>
                <Sparkles size={14} />
                <span>Aplicar melhoria com IA</span>
              </>
            )}
          </RunaButton>
        </div>
        )
      )}
    </RunaDrawer>
  );
};
