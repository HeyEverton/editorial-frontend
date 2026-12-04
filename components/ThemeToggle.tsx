import React, { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Monitor, Check } from 'lucide-react';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeToggleProps {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  isDarkMode: boolean;
}

const ThemeToggle: React.FC<ThemeToggleProps> = ({ themeMode, setThemeMode, isDarkMode }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const options: { mode: ThemeMode; label: string; icon: (active: boolean) => React.ReactNode }[] = [
    {
      mode: 'light',
      label: 'Papel',
      icon: (active: boolean) => (
        <Sun
          size={15}
          strokeWidth={1.6}
          className={active ? 'text-paper dark:text-ink-primary' : 'text-ink-muted dark:text-paper/50'}
        />
      ),
    },
    {
      mode: 'dark',
      label: 'Carvão',
      icon: (active: boolean) => (
        <Moon
          size={15}
          strokeWidth={1.6}
          className={active ? 'text-paper dark:text-ink-primary' : 'text-ink-muted dark:text-paper/50'}
        />
      ),
    },
    {
      mode: 'system',
      label: 'Sistema',
      icon: (active: boolean) => (
        <Monitor
          size={15}
          strokeWidth={1.6}
          className={active ? 'text-paper dark:text-ink-primary' : 'text-ink-muted dark:text-paper/50'}
        />
      ),
    },
  ];

  const getTriggerIcon = () => {
    if (themeMode === 'system') {
      return <Monitor size={17} strokeWidth={1.6} className="text-ink-primary dark:text-paper" />;
    }
    if (isDarkMode) {
      return <Moon size={17} strokeWidth={1.6} className="text-paper" />;
    }
    return <Sun size={17} strokeWidth={1.6} className="text-ink-primary" />;
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-10 h-10 rounded-[10px] bg-paper-elevated hover:bg-paper-subtle dark:bg-charcoal-bg dark:hover:bg-charcoal-hover border-[1.5px] border-border-subtle hover:border-ink-primary dark:border-charcoal-border dark:hover:border-paper flex items-center justify-center transition-all duration-200 ease-atelier focus:outline-none hover:shadow-ink-sm dark:hover:shadow-ink-sm-dark"
        aria-label="Selecionar Tema"
        title="Alternar Tema (Papel / Carvão / Sistema)"
      >
        {getTriggerIcon()}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-44 rounded-[12px] bg-paper-elevated dark:bg-charcoal-surface border-[1.5px] border-ink-primary dark:border-paper shadow-ink-md dark:shadow-ink-md-dark p-1.5 z-50 animate-modal-content">
          <div className="space-y-1">
            {options.map((option) => {
              const isActive = themeMode === option.mode;
              return (
                <button
                  key={option.mode}
                  onClick={() => {
                    setThemeMode(option.mode);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-[8px] text-[11px] tracking-[0.1em] uppercase transition-all duration-150 ${
                    isActive
                      ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary font-semibold'
                      : 'text-ink-secondary dark:text-paper/70 hover:bg-paper-subtle dark:hover:bg-charcoal-hover font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {option.icon(isActive)}
                    <span>{option.label}</span>
                  </div>
                  {isActive && <Check size={13} strokeWidth={2} />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ThemeToggle;
