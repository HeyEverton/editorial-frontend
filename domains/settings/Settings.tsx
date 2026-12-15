import React, { useState, useEffect } from 'react';
import { toSafeHttpUrl } from '../../utils/safeUrl';
import {
    Bell,
    ShieldAlert,
    FileCheck,
    MessageCircle,
    Eye,
    EyeOff,
    Save,
    Send,
    CheckCircle2,
    AlertCircle,
    ExternalLink,
    Loader2,
    Info,
} from 'lucide-react';
import {
    getCurrentUser,
    updateUserProfile,
    sendWhatsAppManual,
    User,
} from '../auth/authService';

interface WhatsAppFeedback {
    type: 'success' | 'warning' | 'error';
    message: string;
    fallbackLink?: string;
}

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

    // Automação via WhatsApp (Evolution API / Webhook)
    const [loadingWhatsApp, setLoadingWhatsApp] = useState<boolean>(true);
    const [whatsappApiUrl, setWhatsappApiUrl] = useState<string>('');
    const [whatsappApiKey, setWhatsappApiKey] = useState<string>('');
    const [whatsappApiKeyMasked, setWhatsappApiKeyMasked] = useState<string>('');
    const [hasWhatsappApiKey, setHasWhatsappApiKey] = useState<boolean>(false);
    const [clearApiKeyRequested, setClearApiKeyRequested] = useState<boolean>(false);
    const [showApiKey, setShowApiKey] = useState<boolean>(false);
    const [whatsappInstance, setWhatsappInstance] = useState<string>('');
    const [whatsappNotifyPhone, setWhatsappNotifyPhone] = useState<string>('');
    const [savingWhatsApp, setSavingWhatsApp] = useState<boolean>(false);
    const [testingWhatsApp, setTestingWhatsApp] = useState<boolean>(false);
    const [whatsappFeedback, setWhatsappFeedback] = useState<WhatsAppFeedback | null>(null);

    useEffect(() => {
        localStorage.setItem('setting_alertTokens', String(alertTokens));
        localStorage.setItem('setting_alertExports', String(alertExports));
    }, [alertTokens, alertExports]);

    const applyUserWhatsAppState = (user: User | null) => {
        if (!user) return;
        setWhatsappApiUrl(user.whatsappApiUrl || '');
        setWhatsappInstance(user.whatsappInstance || '');
        setWhatsappNotifyPhone(user.whatsappNotifyPhone || '');
        const masked = user.whatsappApiKeyMasked || user.whatsappApiKey || '';
        setWhatsappApiKeyMasked(masked);
        setHasWhatsappApiKey(Boolean(user.hasWhatsappApiKey || masked));
        setWhatsappApiKey('');
        setClearApiKeyRequested(false);
    };

    useEffect(() => {
        let active = true;
        (async () => {
            try {
                setLoadingWhatsApp(true);
                const user = await getCurrentUser();
                if (active) {
                    applyUserWhatsAppState(user);
                }
            } finally {
                if (active) {
                    setLoadingWhatsApp(false);
                }
            }
        })();
        return () => {
            active = false;
        };
    }, []);

    const isEvolutionConfigured = Boolean(
        whatsappApiUrl.trim() &&
            whatsappInstance.trim() &&
            ((hasWhatsappApiKey && !clearApiKeyRequested) || whatsappApiKey.trim())
    );

    const handleSaveWhatsApp = async (e: React.FormEvent) => {
        e.preventDefault();
        setWhatsappFeedback(null);

        try {
            setSavingWhatsApp(true);
            const payload: {
                whatsappApiUrl: string | null;
                whatsappInstance: string | null;
                whatsappNotifyPhone: string | null;
                whatsappApiKey?: string | null;
            } = {
                whatsappApiUrl: whatsappApiUrl.trim() || null,
                whatsappInstance: whatsappInstance.trim() || null,
                whatsappNotifyPhone: whatsappNotifyPhone.trim() || null,
            };

            if (clearApiKeyRequested) {
                payload.whatsappApiKey = '';
            } else if (whatsappApiKey.trim()) {
                payload.whatsappApiKey = whatsappApiKey.trim();
            }

            const result = await updateUserProfile(payload);
            applyUserWhatsAppState(result.user);
            setWhatsappFeedback({
                type: 'success',
                message: 'Configurações de integração WhatsApp salvas com sucesso.',
            });
        } catch (err: any) {
            setWhatsappFeedback({
                type: 'error',
                message: err?.message || err?.error || 'Não foi possível salvar a integração WhatsApp.',
            });
        } finally {
            setSavingWhatsApp(false);
        }
    };

    const handleTestWhatsApp = async () => {
        setWhatsappFeedback(null);
        const targetPhone = whatsappNotifyPhone.trim();

        if (!targetPhone) {
            setWhatsappFeedback({
                type: 'error',
                message: 'Informe o WhatsApp da Agência para Alertas antes de testar o envio.',
            });
            return;
        }

        try {
            setTestingWhatsApp(true);
            const testMessage =
                'Teste de integração RUNA: sua conexão de alertas via WhatsApp está ativa e operando normalmente.';
            const res = await sendWhatsAppManual(targetPhone, testMessage);

            if (res.sent && res.provider === 'evolution') {
                setWhatsappFeedback({
                    type: 'success',
                    message: `Mensagem de teste disparada via Evolution API para ${targetPhone}.`,
                });
            } else {
                setWhatsappFeedback({
                    type: 'warning',
                    message: res.error
                        ? `Evolution API indisponível (${res.error}). O fallback de link wa.me continua ativo.`
                        : 'Evolution API ainda não está completa ou salva. O modo fallback wa.me está operando normalmente.',
                    fallbackLink: res.link,
                });
            }
        } catch (err: any) {
            setWhatsappFeedback({
                type: 'error',
                message: err?.message || err?.error || 'Erro ao executar o teste de envio via WhatsApp.',
            });
        } finally {
            setTestingWhatsApp(false);
        }
    };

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
                        Gerencie as preferências técnicas, alertas do sistema, integrações de WhatsApp e ambiente de trabalho do seu ateliê editorial.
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
                                    Salvas localmente neste dispositivo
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

                {/* ── CARD: AUTOMAÇÃO VIA WHATSAPP (EVOLUTION API / WEBHOOK) ── */}
                <form
                    onSubmit={handleSaveWhatsApp}
                    className="ui-card rounded-[14px] p-7 sm:p-10 space-y-7 unfold-stagger-3"
                >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b-[1.5px] border-border-subtle dark:border-charcoal-border pb-5">
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2.5">
                                <MessageCircle size={16} className="text-ink-primary dark:text-paper shrink-0" />
                                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-primary dark:text-paper">
                                    AUTOMAÇÃO VIA WHATSAPP (EVOLUTION API / WEBHOOK)
                                </h3>
                            </div>
                            <p className="text-xs text-ink-secondary dark:text-paper/65 max-w-2xl leading-relaxed">
                                Conecte sua instância da Evolution API para disparar briefings, aprovações e alertas da agência automaticamente sem abrir novas abas.
                            </p>
                        </div>

                        <span
                            className={`px-3.5 py-1 rounded-full border-[1.5px] font-mono text-[10px] font-bold tracking-[0.14em] uppercase shrink-0 ${
                                isEvolutionConfigured
                                    ? 'bg-semantic-success-bg text-semantic-success border-semantic-success/35 dark:bg-semantic-success/20 dark:text-[#78CCA0] dark:border-semantic-success/40'
                                    : 'bg-paper-subtle text-ink-secondary border-border-subtle dark:bg-charcoal-hover dark:text-paper/75 dark:border-charcoal-border'
                            }`}
                        >
                            {isEvolutionConfigured ? 'EVOLUTION CONFIGURADA' : 'MODO LINK WA.ME'}
                        </span>
                    </div>

                    {loadingWhatsApp ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {[1, 2, 3, 4].map((n) => (
                                <div
                                    key={n}
                                    className="h-14 rounded-[10px] bg-paper-subtle/70 dark:bg-charcoal-hover animate-pulse"
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-1.5">
                                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                                    URL da API Evolution
                                </label>
                                <input
                                    type="url"
                                    value={whatsappApiUrl}
                                    onChange={(e) => setWhatsappApiUrl(e.target.value)}
                                    placeholder="https://evolution.suaagencia.com.br"
                                    className="ui-input w-full px-3.5 py-2.5 text-xs font-mono"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                                        API Key
                                    </label>
                                    {hasWhatsappApiKey && !clearApiKeyRequested && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setClearApiKeyRequested(true);
                                                setWhatsappApiKey('');
                                            }}
                                            className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-semantic-danger hover:underline cursor-pointer"
                                        >
                                            Remover chave salva
                                        </button>
                                    )}
                                </div>
                                <div className="relative">
                                    <input
                                        type={showApiKey ? 'text' : 'password'}
                                        value={whatsappApiKey}
                                        onChange={(e) => {
                                            setWhatsappApiKey(e.target.value);
                                            if (clearApiKeyRequested) setClearApiKeyRequested(false);
                                        }}
                                        placeholder={
                                            hasWhatsappApiKey && !clearApiKeyRequested
                                                ? `Configurada (${whatsappApiKeyMasked || '****'}) — deixe vazio para manter`
                                                : 'Cole sua API Key da Evolution API'
                                        }
                                        autoComplete="new-password"
                                        className="ui-input w-full pl-3.5 pr-10 py-2.5 text-xs font-mono"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowApiKey((prev) => !prev)}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink-primary dark:text-paper/55 dark:hover:text-paper cursor-pointer"
                                        aria-label={showApiKey ? 'Ocultar API Key' : 'Mostrar API Key'}
                                    >
                                        {showApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                                    Nome da Instância
                                </label>
                                <input
                                    type="text"
                                    value={whatsappInstance}
                                    onChange={(e) => setWhatsappInstance(e.target.value)}
                                    placeholder="Ex: agencia-runa"
                                    className="ui-input w-full px-3.5 py-2.5 text-xs font-mono"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                                    WhatsApp da Agência para Alertas
                                </label>
                                <input
                                    type="tel"
                                    value={whatsappNotifyPhone}
                                    onChange={(e) => setWhatsappNotifyPhone(e.target.value)}
                                    placeholder="Ex: 11999998888"
                                    className="ui-input w-full px-3.5 py-2.5 text-xs font-mono"
                                />
                            </div>
                        </div>
                    )}

                    {/* Info box: fallback wa.me sempre ativo */}
                    <div className="p-4 rounded-[12px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-subtle/70 dark:bg-charcoal-bg/70 flex items-start gap-3">
                        <Info size={16} className="text-ink-secondary dark:text-paper/70 shrink-0 mt-0.5" />
                        <p className="text-xs text-ink-secondary dark:text-paper/70 leading-relaxed">
                            Mesmo sem configurar a Evolution API, os links de disparo em 1 clique (<span className="font-mono text-[11px]">wa.me</span>) já funcionam normalmente em Aprovações, Propostas Comerciais, Briefings e Modo Produção.
                        </p>
                    </div>

                    {/* Feedback inline */}
                    {whatsappFeedback && (
                        <div
                            className={`p-4 rounded-[12px] border-[1.5px] flex flex-wrap items-center justify-between gap-3 text-xs font-medium ${
                                whatsappFeedback.type === 'success'
                                    ? 'bg-semantic-success-bg/80 text-semantic-success border-semantic-success/40 dark:bg-semantic-success/15 dark:text-[#78CCA0]'
                                    : whatsappFeedback.type === 'warning'
                                    ? 'bg-semantic-warning-bg/80 text-semantic-warning border-semantic-warning/40 dark:bg-semantic-warning/15 dark:text-[#E5A758]'
                                    : 'bg-semantic-danger-bg/80 text-semantic-danger border-semantic-danger/40 dark:bg-semantic-danger/15'
                            }`}
                        >
                            <div className="flex items-start gap-2.5">
                                {whatsappFeedback.type === 'success' ? (
                                    <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                                ) : (
                                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                                )}
                                <span>{whatsappFeedback.message}</span>
                            </div>

                            {toSafeHttpUrl(whatsappFeedback.fallbackLink) && (
                                <a
                                    href={toSafeHttpUrl(whatsappFeedback.fallbackLink) as string}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] underline shrink-0"
                                >
                                    <span>Abrir wa.me</span>
                                    <ExternalLink size={12} />
                                </a>
                            )}
                        </div>
                    )}

                    {/* Botões de ação */}
                    <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                        <button
                            type="button"
                            disabled={loadingWhatsApp || testingWhatsApp || savingWhatsApp}
                            onClick={handleTestWhatsApp}
                            className="btn-runa-secondary px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                        >
                            {testingWhatsApp ? (
                                <Loader2 size={14} className="animate-spin" />
                            ) : (
                                <Send size={14} />
                            )}
                            <span>{testingWhatsApp ? 'Testando...' : 'Testar Envio'}</span>
                        </button>

                        <button
                            type="submit"
                            disabled={loadingWhatsApp || savingWhatsApp}
                            className="btn-runa-primary px-6 py-2.5 text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                        >
                            {savingWhatsApp ? (
                                <Loader2 size={14} className="animate-spin" />
                            ) : (
                                <Save size={14} />
                            )}
                            <span>{savingWhatsApp ? 'Salvando...' : 'Salvar Integração'}</span>
                        </button>
                    </div>
                </form>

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
