import React, { useState, useEffect } from 'react';
import { Bell, ShieldAlert, FileCheck } from 'lucide-react';

const Settings: React.FC = () => {
    // Preferências locais de interface armazenadas no navegador (localStorage)
    const [alertTokens, setAlertTokens] = useState<boolean>(() => {
        const saved = localStorage.getItem('setting_alertTokens');
        return saved === null ? true : saved === 'true';
    });

    const [alertExports, setAlertExports] = useState<boolean>(() => {
        const saved = localStorage.getItem('setting_alertExports');
        return saved === null ? true : saved === 'true';
    });

    useEffect(() => {
        localStorage.setItem('setting_alertTokens', String(alertTokens));
        localStorage.setItem('setting_alertExports', String(alertExports));
    }, [alertTokens, alertExports]);

    return (
        <div className="min-h-full bg-paper dark:bg-charcoal-bg text-ink-primary dark:text-paper transition-colors duration-300 font-sans">
            <div className="p-6 sm:p-12 space-y-12 max-w-7xl mx-auto overflow-hidden page-unfold">
                <header className="space-y-5">
                    <div className="flex items-center gap-4">
                        <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.28em] uppercase">
                            SISTEMA
                        </span>
                        <div className="h-[1.5px] w-16 bg-border-subtle dark:bg-charcoal-border" />
                    </div>
                    <h1 className="font-display text-4xl sm:text-6xl italic font-normal tracking-tight text-ink-primary dark:text-paper leading-tight">
                        Configurações Estúdio.
                    </h1>
                    <p className="text-xs font-medium text-ink-secondary dark:text-paper/65 tracking-[0.06em] max-w-2xl leading-relaxed">
                        Gerencie as preferências técnicas, alertas do sistema e ambiente de trabalho do seu ateliê editorial.
                    </p>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">
                    {/* ── CARD: DESIGN E INTERFACE ── */}
                    <div className="ui-card rounded-[14px] p-7 sm:p-10 space-y-8 unfold-stagger-1">
                        <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-primary dark:text-paper border-b-[1.5px] border-border-subtle dark:border-charcoal-border pb-4">
                            DESIGN E INTERFACE
                        </h3>
                        <div className="space-y-6">
                            <div className="flex justify-between items-center gap-4 pb-2">
                                <div className="space-y-1">
                                    <span className="block text-xs font-semibold text-ink-primary dark:text-paper uppercase tracking-[0.1em]">
                                        MODO AUTOMÁTICO DO SISTEMA
                                    </span>
                                    <span className="block text-xs font-normal text-ink-secondary dark:text-paper/60 leading-relaxed">
                                        O tema se adapta dinamicamente entre Papel Algodão e Caderno Carvão via seletor no cabeçalho.
                                    </span>
                                </div>
                                <span className="px-3.5 py-1 rounded-full bg-semantic-success-bg text-semantic-success border-[1.5px] border-semantic-success/35 dark:bg-semantic-success/20 dark:text-[#78CCA0] dark:border-semantic-success/40 font-mono text-[10px] font-bold tracking-[0.14em] uppercase shrink-0">
                                    ATIVO
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* ── CARD: PREFERÊNCIAS LOCAIS DO NAVEGADOR ── */}
                    <div className="p-7 sm:p-10 border-[1.5px] border-ink-primary dark:border-charcoal-border bg-ink-primary dark:bg-charcoal-surface text-paper rounded-[14px] shadow-ink-md dark:shadow-ink-md-dark space-y-8 unfold-stagger-2">
                        <div className="flex items-center justify-between border-b border-paper/15 pb-4">
                            <div className="space-y-1">
                                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-paper">
                                    PREFERÊNCIAS VISUAIS DO NAVEGADOR
                                </h3>
                                <p className="font-mono text-[10px] text-paper/55 tracking-wider">
                                    Salvas localmente neste dispositivo (localStorage)
                                </p>
                            </div>
                            <Bell size={17} className="text-paper/60 shrink-0" />
                        </div>

                        <div className="space-y-6">
                            {/* Alerta 1: Consumo de Tokens na tela */}
                            <div className="flex items-start justify-between gap-4 pb-5 border-b border-paper/15">
                                <div className="space-y-1.5">
                                    <div className="flex items-center gap-2">
                                        <ShieldAlert size={15} className="text-[#E5A95C] shrink-0" />
                                        <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-paper">
                                            AVISO VISUAL DE LIMITE DE TOKENS
                                        </p>
                                    </div>
                                    <p className="text-xs text-paper/65 leading-relaxed">
                                        Exibir alerta na interface quando o saldo de tokens estiver baixo neste navegador.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={alertTokens}
                                    aria-label="Alternar aviso visual de limite de tokens"
                                    onClick={() => setAlertTokens(!alertTokens)}
                                    className={`w-12 h-7 rounded-full border-[1.5px] transition-colors relative shrink-0 p-1 flex items-center ${
                                        alertTokens
                                            ? 'bg-ink-primary border-paper dark:bg-charcoal-bg dark:border-paper'
                                            : 'bg-paper-elevated border-ink-primary dark:border-paper/60'
                                    }`}
                                >
                                    <div
                                        className={`w-4 h-4 rounded-full transition-transform duration-200 ${
                                            alertTokens
                                                ? 'translate-x-5 bg-paper'
                                                : 'translate-x-0 bg-ink-primary'
                                        }`}
                                    />
                                </button>
                            </div>

                            {/* Alerta 2: Exportação de Manuscritos */}
                            <div className="flex items-start justify-between gap-4">
                                <div className="space-y-1.5">
                                    <div className="flex items-center gap-2">
                                        <FileCheck size={15} className="text-[#78CCA0] shrink-0" />
                                        <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-paper">
                                            CONFIRMAÇÃO DE MANUSCRITOS & PDF
                                        </p>
                                    </div>
                                    <p className="text-xs text-paper/65 leading-relaxed">
                                        Exibir confirmações visuais na tela ao concluir exportação de PDFs A3/A4 e salvamentos.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={alertExports}
                                    aria-label="Alternar confirmação de manuscritos e PDF"
                                    onClick={() => setAlertExports(!alertExports)}
                                    className={`w-12 h-7 rounded-full border-[1.5px] transition-colors relative shrink-0 p-1 flex items-center ${
                                        alertExports
                                            ? 'bg-ink-primary border-paper dark:bg-charcoal-bg dark:border-paper'
                                            : 'bg-paper-elevated border-ink-primary dark:border-paper/60'
                                    }`}
                                >
                                    <div
                                        className={`w-4 h-4 rounded-full transition-transform duration-200 ${
                                            alertExports
                                                ? 'translate-x-5 bg-paper'
                                                : 'translate-x-0 bg-ink-primary'
                                        }`}
                                    />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-8 rounded-[14px] border-[1.5px] border-dashed border-border-subtle dark:border-charcoal-border bg-paper-elevated/50 dark:bg-charcoal-surface/40 text-center unfold-stagger-3">
                    <p className="font-mono text-[10px] font-medium tracking-[0.26em] text-ink-muted dark:text-paper/45 uppercase">
                        AMBIENTE CONFIGURADO COM SUCESSO · ATELIÊ EDITORIAL RUNA 2.0
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Settings;
