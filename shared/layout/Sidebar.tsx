import React from 'react';
import {
  Home,
  Plus,
  Briefcase,
  BarChart3,
  Users,
  Shield,
  KeyRound,
  Activity,
  Settings,
  LogOut,
  ChevronsLeft,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAbility } from '../../domains/auth/AbilityContext';
import RunaLogo from '../brand/RunaLogo';

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  activeScreen: string;
  setActiveScreen: (screen: string) => void;
  onLogout: () => void;
  userName?: string;
  onCloseMobile?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  setIsCollapsed,
  activeScreen,
  setActiveScreen,
  onLogout,
  userName = 'CURADOR DIGITAL',
  onCloseMobile,
}) => {
  const ability = useAbility();

  const menuItems = [
    { id: 'home', label: 'HOME', icon: <Home size={18} strokeWidth={1.6} /> },
    { id: 'criar', label: 'CRIAR', icon: <Plus size={18} strokeWidth={1.6} /> },
    { id: 'clientes', label: 'CLIENTES', icon: <Briefcase size={18} strokeWidth={1.6} /> },
    { id: 'analytics', label: 'ANALYTICS', icon: <BarChart3 size={18} strokeWidth={1.6} /> },
  ];

  if (ability.can('list', 'users') || ability.can('read', 'users') || ability.can('manage', 'all')) {
    menuItems.push({
      id: 'usuarios',
      label: 'USUÁRIOS',
      icon: <Users size={18} strokeWidth={1.6} />,
    });
  }

  if (ability.can('list', 'roles') || ability.can('manage', 'all')) {
    menuItems.push({
      id: 'perfis',
      label: 'PERFIS',
      icon: <KeyRound size={18} strokeWidth={1.6} />,
    });
  }

  if (ability.can('list', 'permission') || ability.can('manage', 'all')) {
    menuItems.push({
      id: 'permissoes',
      label: 'PERMISSÕES',
      icon: <Shield size={18} strokeWidth={1.6} />,
    });
  }

  if (ability.can('manage', 'all') || ability.can('list', 'roles')) {
    menuItems.push({
      id: 'telescope',
      label: 'TELESCOPE',
      icon: <Activity size={18} strokeWidth={1.6} />,
    });
  }

  const bottomItems = [
    { id: 'configuracoes', label: 'CONFIGURAÇÕES', icon: <Settings size={18} strokeWidth={1.6} /> },
    { id: 'sair', label: 'SAIR', icon: <LogOut size={18} strokeWidth={1.6} /> },
  ];

  return (
    <div
      className={`no-print h-screen border-r-[1.5px] flex flex-col transition-all duration-200 ease-atelier bg-paper-subtle dark:bg-charcoal-surface border-border-subtle dark:border-charcoal-border ${
        isCollapsed ? 'w-20' : 'w-full md:w-72'
      }`}
    >
      {/* Header / Logo RUNA 2.0 */}
      <div className="p-6 pb-8 flex items-center justify-between overflow-hidden">
        {!isCollapsed ? (
          <div className="page-unfold">
            <RunaLogo variant="horizontal" size={28} />
          </div>
        ) : (
          <div className="flex justify-center w-full page-unfold">
            <RunaLogo variant="icon" size={28} />
          </div>
        )}
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="p-2 rounded-[10px] text-ink-primary dark:text-paper hover:bg-paper dark:hover:bg-charcoal-hover transition-colors"
            title="Fechar menu"
          >
            <X size={18} strokeWidth={1.6} />
          </button>
        )}
      </div>

      {/* Main Navigation — Ativo em #1A1817 com texto #F5F0E6 */}
      <div className="flex-1 px-3.5 space-y-1.5">
        {menuItems.map((item) => {
          const isActive = activeScreen === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveScreen(item.id)}
              title={isCollapsed ? item.label : undefined}
              className={`w-full flex items-center ${isCollapsed ? 'justify-center px-2' : 'gap-3.5 px-4'} py-3 rounded-[10px] transition-all duration-200 ease-atelier group relative border-[1.5px] ${
                isActive
                  ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary border-ink-primary dark:border-paper shadow-ink-sm dark:shadow-ink-sm-dark'
                  : 'border-transparent text-ink-secondary dark:text-paper/65 hover:bg-paper-elevated dark:hover:bg-charcoal-hover hover:text-ink-primary dark:hover:text-paper hover:border-border-subtle dark:hover:border-charcoal-border'
              }`}
            >
              <div className="transition-transform duration-150 group-hover:scale-105 shrink-0">
                {item.icon}
              </div>
              {!isCollapsed && (
                <span className="text-[11px] font-semibold tracking-[0.12em] uppercase">
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer Navigation */}
      <div className="p-3.5 border-t-[1.5px] border-border-subtle dark:border-charcoal-border space-y-1.5">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`w-full flex items-center ${isCollapsed ? 'justify-center px-2' : 'gap-3.5 px-4'} py-2.5 rounded-[10px] text-ink-muted dark:text-paper/50 hover:text-ink-primary dark:hover:text-paper hover:bg-paper-elevated dark:hover:bg-charcoal-hover transition-all duration-200 group`}
          title={isCollapsed ? 'Expandir' : 'Recolher'}
        >
          <div
            className="transition-transform duration-200 ease-atelier shrink-0"
            style={{ transform: isCollapsed ? 'rotate(180deg)' : 'rotate(0deg)' }}
          >
            <ChevronsLeft size={18} strokeWidth={1.6} />
          </div>
          {!isCollapsed && (
            <span className="text-[11px] font-semibold tracking-[0.12em] uppercase">
              RECOLHER
            </span>
          )}
        </button>

        <div className="h-[1.5px] bg-border-subtle/70 dark:bg-charcoal-border my-1.5" />

        {bottomItems.map((item) => {
          const isActive = activeScreen === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                if (item.id === 'sair') onLogout();
                else setActiveScreen(item.id);
              }}
              title={isCollapsed ? item.label : undefined}
              className={`w-full flex items-center ${isCollapsed ? 'justify-center px-2' : 'gap-3.5 px-4'} py-2.5 rounded-[10px] transition-all duration-200 group border-[1.5px] ${
                isActive
                  ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary border-ink-primary dark:border-paper shadow-ink-sm'
                  : 'border-transparent text-ink-secondary dark:text-paper/65 hover:bg-paper-elevated dark:hover:bg-charcoal-hover hover:text-ink-primary dark:hover:text-paper'
              }`}
            >
              <div className="shrink-0">{item.icon}</div>
              {!isCollapsed && (
                <span className="text-[11px] font-semibold tracking-[0.12em] uppercase">
                  {item.label}
                </span>
              )}
            </button>
          );
        })}

        {/* User Profile Card */}
        <button
          onClick={() => setActiveScreen('perfil')}
          className={`w-full mt-2 flex items-center ${isCollapsed ? 'justify-center p-2' : 'gap-3 p-2.5'} rounded-[12px] border-[1.5px] transition-all duration-200 ${
            activeScreen === 'perfil'
              ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary border-ink-primary dark:border-paper shadow-ink-sm'
              : 'bg-paper-elevated dark:bg-charcoal-bg border-border-subtle dark:border-charcoal-border hover:border-ink-primary dark:hover:border-paper'
          }`}
        >
          <div
            className={`w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 border-[1.5px] ${
              activeScreen === 'perfil'
                ? 'bg-paper/15 border-paper/30 text-paper dark:bg-ink-primary/15 dark:border-ink-primary/30 dark:text-ink-primary'
                : 'bg-paper-subtle dark:bg-charcoal-hover border-border-subtle dark:border-charcoal-border text-ink-secondary dark:text-paper/70'
            }`}
          >
            <UserIcon size={15} strokeWidth={1.6} />
          </div>
          {!isCollapsed && (
            <div className="text-left overflow-hidden min-w-0">
              <p className="text-[11px] font-semibold truncate">{userName}</p>
              <p
                className={`font-mono text-[10px] tracking-[0.08em] uppercase ${
                  activeScreen === 'perfil'
                    ? 'text-paper/70 dark:text-ink-primary/70'
                    : 'text-ink-muted dark:text-paper/45'
                }`}
              >
                RUNA LABS · v2.0
              </p>
            </div>
          )}
        </button>

        {isCollapsed && (
          <p className="font-mono text-[9px] text-center text-ink-muted dark:text-paper/40 pt-1">
            v2.0
          </p>
        )}
      </div>
    </div>
  );
};

export default Sidebar;
