import React, { useState } from 'react';
import { Menu } from 'lucide-react';
import Sidebar from './Sidebar';
import ThemeToggle, { ThemeMode } from './ThemeToggle';
import RunaLogo from '../brand/RunaLogo';
import { PaperTexture } from '../brand/AtelierTextures';

interface MainLayoutProps {
  children: React.ReactNode;
  activeScreen: string;
  setActiveScreen: (screen: string) => void;
  onLogout: () => void;
  userName?: string;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  isDarkMode: boolean;
}

const MainLayout: React.FC<MainLayoutProps> = ({
  children,
  activeScreen,
  setActiveScreen,
  onLogout,
  userName,
  themeMode,
  setThemeMode,
  isDarkMode,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div
      className={`flex h-[100dvh] w-full overflow-hidden relative transition-colors duration-200 ease-atelier ${
        isDarkMode
          ? 'bg-charcoal-bg text-paper dark'
          : 'bg-paper text-ink-primary'
      }`}
    >
      {/* Textura sutil de Papel Algodão (feTurbulence 4%) */}
      <PaperTexture />

      {/* Sidebar Desktop */}
      <div className="hidden md:flex h-full relative z-20">
        <Sidebar
          isCollapsed={isCollapsed}
          setIsCollapsed={setIsCollapsed}
          activeScreen={activeScreen}
          setActiveScreen={setActiveScreen}
          onLogout={onLogout}
          userName={userName}
        />
      </div>

      {/* Drawer Menu Mobile */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-ink-primary/45 backdrop-blur-[4px] transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          <div className="relative w-4/5 max-w-xs bg-paper-subtle dark:bg-charcoal-surface h-full shadow-ink-lg flex flex-col z-10 animate-in slide-in-from-left duration-200">
            <Sidebar
              isCollapsed={false}
              setIsCollapsed={() => {}}
              activeScreen={activeScreen}
              setActiveScreen={(screen) => {
                setActiveScreen(screen);
                setMobileMenuOpen(false);
              }}
              onLogout={() => {
                onLogout();
                setMobileMenuOpen(false);
              }}
              userName={userName}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      <main className="flex-1 min-w-0 flex flex-col overflow-hidden h-[100dvh] relative z-10">
        {/* Global Header */}
        <header
          className={`no-print h-16 border-b-[1.5px] flex items-center justify-between px-4 sm:px-8 z-40 transition-colors duration-200 ${
            isDarkMode
              ? 'bg-charcoal-surface/95 border-charcoal-border'
              : 'bg-paper-elevated/95 border-border-subtle'
          } backdrop-blur-sm`}
        >
          {/* Botão Hamburguer + Logo Horizontal no Mobile */}
          <div className="flex items-center gap-3 md:hidden">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-2 rounded-[10px] text-ink-primary dark:text-paper hover:bg-paper-subtle dark:hover:bg-charcoal-hover transition-colors"
              aria-label="Abrir menu"
            >
              <Menu size={20} strokeWidth={1.6} />
            </button>
            <RunaLogo variant="horizontal" size={24} />
          </div>

          <div className="ml-auto flex items-center gap-4">
            <ThemeToggle themeMode={themeMode} setThemeMode={setThemeMode} isDarkMode={isDarkMode} />
          </div>
        </header>

        <div className="flex-1 overflow-auto relative">{children}</div>
      </main>
    </div>
  );
};

export default MainLayout;
