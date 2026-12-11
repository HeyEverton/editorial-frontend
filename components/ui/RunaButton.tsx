import React from 'react';
import { Button as AnimateButton, type ButtonProps as AnimateButtonProps } from '@animate-ui/react/primitives/buttons/button';
import {
  IconButton as AnimateIconButton,
  IconButtonParticles,
  type IconButtonProps as AnimateIconButtonProps,
} from '@animate-ui/react/primitives/buttons/icon';
import {
  CopyButton as AnimateCopyButton,
  CopyButtonIcon,
  type CopyButtonProps as AnimateCopyButtonProps,
} from '@animate-ui/react/primitives/buttons/copy';
import { Check, Copy } from 'lucide-react';
import { scale } from '@animate-ui/react/utils/motion';

export type RunaButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark-surface';
export type RunaButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface RunaButtonProps extends Omit<AnimateButtonProps, 'asChild'> {
  variant?: RunaButtonVariant;
  size?: RunaButtonSize;
}

const variantClasses: Record<RunaButtonVariant, string> = {
  primary:
    'bg-ink-primary text-paper border-[1.5px] border-ink-primary shadow-ink-btn hover:bg-ink-hover dark:bg-paper dark:text-ink-primary dark:border-paper dark:hover:bg-paper-elevated',
  secondary:
    'bg-paper-elevated text-ink-primary border-[1.5px] border-border-subtle hover:border-ink-primary hover:bg-paper dark:bg-charcoal-surface dark:text-paper dark:border-charcoal-border dark:hover:border-paper/60 dark:hover:bg-charcoal-hover',
  ghost:
    'bg-transparent text-ink-secondary border border-transparent hover:bg-paper-subtle hover:text-ink-primary dark:text-paper/70 dark:hover:bg-charcoal-hover dark:hover:text-paper',
  danger:
    'bg-semantic-danger text-paper border-[1.5px] border-ink-primary shadow-ink-sm hover:brightness-95 dark:border-paper/30',
  'dark-surface':
    'bg-[#1F1C1A] text-[#F5F0E6] border border-[#332E2B] hover:bg-[#2A2623] hover:border-[#F5F0E6]/40',
};

const sizeClasses: Record<RunaButtonSize, string> = {
  xs: 'px-2.5 py-1.5 text-[10px] rounded-[8px] gap-1.5',
  sm: 'px-3.5 py-2 text-[11px] rounded-[10px] gap-1.5',
  md: 'px-5 py-2.5 text-xs rounded-[10px] gap-2',
  lg: 'px-7 py-3.5 text-xs rounded-[12px] gap-2',
};

export const RunaButton = React.forwardRef<HTMLButtonElement, RunaButtonProps>(
  ({ variant = 'primary', size = 'md', className = '', type = 'button', tapScale = scale.press, hoverScale = 1, ...props }, ref) => {
    return (
      <AnimateButton
        ref={ref}
        type={type}
        hoverScale={hoverScale}
        tapScale={tapScale}
        className={`inline-flex items-center justify-center font-sans font-semibold tracking-[0.06em] cursor-pointer select-none transition-[background-color,border-color,color,box-shadow,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary/40 dark:focus-visible:ring-paper/40 disabled:opacity-50 disabled:pointer-events-none ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
        {...props}
      />
    );
  }
);
RunaButton.displayName = 'RunaButton';

export interface RunaIconButtonProps extends Omit<AnimateIconButtonProps, 'asChild' | 'children'> {
  variant?: 'default' | 'subtle' | 'danger' | 'dark-surface' | 'active';
  size?: 'xs' | 'sm' | 'md';
  showParticles?: boolean;
  children?: React.ReactNode;
}

const iconVariantClasses: Record<NonNullable<RunaIconButtonProps['variant']>, string> = {
  default:
    'bg-paper-elevated text-ink-secondary border-[1.5px] border-border-subtle hover:border-ink-primary hover:text-ink-primary dark:bg-charcoal-surface dark:text-paper/75 dark:border-charcoal-border dark:hover:border-paper/60 dark:hover:text-paper',
  subtle:
    'bg-transparent text-ink-muted border border-transparent hover:bg-paper-subtle hover:text-ink-primary dark:text-paper/55 dark:hover:bg-charcoal-hover dark:hover:text-paper',
  danger:
    'bg-transparent text-ink-muted border border-transparent hover:bg-semantic-danger-bg hover:text-semantic-danger dark:text-paper/55 dark:hover:bg-semantic-danger/15 dark:hover:text-[#F08C82]',
  'dark-surface':
    'bg-[#161413] text-[#F5F0E6]/80 border border-[#332E2B] hover:text-[#F5F0E6] hover:bg-[#2A2623]',
  active:
    'bg-ink-primary text-paper border-[1.5px] border-ink-primary dark:bg-paper dark:text-ink-primary dark:border-paper',
};

const iconSizeClasses: Record<NonNullable<RunaIconButtonProps['size']>, string> = {
  xs: 'w-7 h-7 rounded-[7px]',
  sm: 'w-8 h-8 rounded-[8px]',
  md: 'w-9 h-9 rounded-[10px]',
};

export const RunaIconButton = React.forwardRef<HTMLButtonElement, RunaIconButtonProps>(
  (
    {
      variant = 'default',
      size = 'sm',
      showParticles = false,
      className = '',
      type = 'button',
      tapScale = scale.press,
      hoverScale = 1,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <AnimateIconButton
        ref={ref}
        type={type}
        hoverScale={hoverScale}
        tapScale={tapScale}
        className={`relative inline-flex items-center justify-center shrink-0 cursor-pointer select-none transition-[background-color,border-color,color,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary/40 dark:focus-visible:ring-paper/40 disabled:opacity-40 disabled:pointer-events-none ${iconVariantClasses[variant]} ${iconSizeClasses[size]} ${className}`}
        {...props}
      >
        {children}
        {showParticles && <IconButtonParticles className="text-ink-primary dark:text-paper" />}
      </AnimateIconButton>
    );
  }
);
RunaIconButton.displayName = 'RunaIconButton';

export interface RunaCopyButtonProps extends Omit<AnimateCopyButtonProps, 'asChild' | 'children'> {
  label?: string;
  copiedLabel?: string;
  size?: 'xs' | 'sm' | 'md';
  variant?: 'secondary' | 'ghost' | 'primary';
}

export const RunaCopyButton: React.FC<RunaCopyButtonProps> = ({
  content,
  label,
  copiedLabel = 'Copiado',
  size = 'sm',
  variant = 'secondary',
  className = '',
  delay = 2000,
  onCopiedChange,
  ...props
}) => {
  const [copied, setCopied] = React.useState(false);

  return (
    <AnimateCopyButton
      content={content}
      delay={delay}
      hoverScale={1}
      tapScale={scale.press}
      onCopiedChange={(val, c) => {
        setCopied(val);
        onCopiedChange?.(val, c);
      }}
      className={`inline-flex items-center justify-center font-sans font-semibold tracking-[0.06em] cursor-pointer select-none transition-[background-color,border-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary/40 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      <CopyButtonIcon
        className="inline-flex items-center justify-center"
        icon={<Copy size={13} strokeWidth={1.8} />}
        copiedIcon={<Check size={13} strokeWidth={2.2} className="text-semantic-success" />}
      />
      {label && <span>{copied ? copiedLabel : label}</span>}
    </AnimateCopyButton>
  );
};
