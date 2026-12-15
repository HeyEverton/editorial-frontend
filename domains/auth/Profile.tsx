import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { getCurrentUser, updateUserProfile, User } from './authService';
import { toSafeHttpUrl } from '../../utils/safeUrl';
import {
    getSubscriptionStatus,
    cancelSubscription,
    SubscriptionStatusResponse,
    SubscriptionInvoiceItem,
} from '../payments/paymentService';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { X, Check, Edit3, CreditCard, ExternalLink, ArrowUpRight, AlertCircle } from 'lucide-react';

const STATUS_BADGE_MAP: Record<string, { label: string; className: string }> = {
    ACTIVE: {
        label: 'ATIVA',
        className:
            'bg-semantic-success-bg text-semantic-success border-semantic-success/35 dark:bg-semantic-success/20 dark:text-[#78CCA0] dark:border-semantic-success/40',
    },
    PENDING: {
        label: 'PENDENTE',
        className:
            'bg-semantic-warning-bg text-semantic-warning border-semantic-warning/35 dark:bg-semantic-warning/20 dark:text-[#E5A95C] dark:border-semantic-warning/40',
    },
    OVERDUE: {
        label: 'EM ATRASO',
        className:
            'bg-semantic-danger-bg text-semantic-danger border-semantic-danger/35 dark:bg-semantic-danger/20 dark:text-[#E88379] dark:border-semantic-danger/40',
    },
    CANCELED: {
        label: 'CANCELADA',
        className:
            'bg-paper-subtle text-ink-secondary border-border-subtle dark:bg-charcoal-hover dark:text-paper/65 dark:border-charcoal-border',
    },
    INACTIVE: {
        label: 'INATIVA',
        className:
            'bg-paper-subtle text-ink-secondary border-border-subtle dark:bg-charcoal-hover dark:text-paper/65 dark:border-charcoal-border',
    },
};

const PAYMENT_STATUS_LABEL: Record<string, string> = {
    CONFIRMED: 'Confirmado',
    RECEIVED: 'Pago',
    PENDING: 'Pendente',
    OVERDUE: 'Vencido',
    REFUNDED: 'Estornado',
    CANCELED: 'Cancelado',
};

const Profile: React.FC = () => {
    const [user, setUser] = useState<User | null>(null);
    const [subscription, setSubscription] = useState<SubscriptionStatusResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
    const [subFeedback, setSubFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

    // Form State para Edição
    const [nome, setNome] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [cpf, setCpf] = useState('');
    const [senha, setSenha] = useState('');

    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

    const loadProfile = async () => {
        setLoading(true);
        try {
            const [currentUser, subData] = await Promise.all([
                getCurrentUser(),
                getSubscriptionStatus().catch(() => null),
            ]);
            setUser(currentUser);
            setSubscription(subData);
            if (currentUser) {
                setNome(currentUser.nome || '');
                setEmail(currentUser.email || '');
                setPhone(currentUser.phone || '');
                setCpf(currentUser.cpf || '');
            }
        } catch (err) {
            console.error('Erro ao carregar perfil:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProfile();
    }, []);

    const handleOpenEditModal = () => {
        if (user) {
            setNome(user.nome || '');
            setEmail(user.email || '');
            setPhone(user.phone || '');
            setCpf(user.cpf || '');
            setSenha('');
        }
        setMessage(null);
        setIsEditModalOpen(true);
    };

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setMessage(null);

        try {
            const payload: any = {
                nome: nome.trim(),
                email: email.trim(),
                phone: phone.trim(),
                cpf: cpf.trim(),
            };

            if (senha.trim()) {
                payload.senha = senha.trim();
            }

            const response = await updateUserProfile(payload);
            setUser(response.user);
            setMessage({ text: 'Perfil atualizado com sucesso!', type: 'success' });
            setTimeout(() => {
                setIsEditModalOpen(false);
                setMessage(null);
            }, 1200);
        } catch (err: any) {
            setMessage({
                text: err.message || 'Erro ao atualizar perfil. Tente novamente.',
                type: 'error',
            });
        } finally {
            setIsSaving(false);
        }
    };

    const handleConfirmCancelSubscription = async () => {
        setSubFeedback(null);
        try {
            const res = await cancelSubscription();
            setSubFeedback({
                text: res.message || 'Assinatura cancelada com sucesso.',
                type: 'success',
            });
            await loadProfile();
        } catch (err: any) {
            setSubFeedback({
                text: err.message || err.error || 'Não foi possível cancelar a assinatura.',
                type: 'error',
            });
            throw err;
        }
    };

    const formatDate = (dateStr?: string | null) => {
        if (!dateStr) return '—';
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return '—';
        return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
    };

    const rawSubStatus = (
        subscription?.subscriptionStatus ||
        user?.subscriptionStatus ||
        (user?.plan?.isActive ? 'ACTIVE' : 'INACTIVE')
    ).toUpperCase();
    const statusBadge = STATUS_BADGE_MAP[rawSubStatus] || STATUS_BADGE_MAP.INACTIVE;
    const planName = subscription?.plan?.name || user?.plan?.name || 'Modo Degustação';
    const billingCycle = subscription?.billingCycle || user?.billingCycle;
    const renewalDate = subscription?.subscriptionDueDate || user?.subscriptionDueDate;
    const canCancel = rawSubStatus === 'ACTIVE' || rawSubStatus === 'PENDING' || rawSubStatus === 'OVERDUE';

    const invoices: SubscriptionInvoiceItem[] =
        subscription?.payments ||
        subscription?.recentPayments ||
        subscription?.invoices ||
        [];

    return (
        <div className="min-h-full bg-paper dark:bg-charcoal-bg text-ink-primary dark:text-paper transition-colors duration-300 font-sans">
            <div className="p-6 sm:p-12 space-y-12 sm:space-y-14 max-w-7xl mx-auto overflow-hidden page-unfold">
                <header className="space-y-5">
                    <div className="flex items-center gap-4">
                        <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.28em] uppercase">
                            USUÁRIO & CONTA
                        </span>
                        <div className="h-[1.5px] w-16 bg-border-subtle dark:bg-charcoal-border" />
                    </div>
                    <h1 className="font-display text-4xl sm:text-6xl italic font-normal tracking-tight text-ink-primary dark:text-paper leading-tight">
                        Perfil de Usuário.
                    </h1>
                    <p className="text-xs font-medium text-ink-secondary dark:text-paper/65 tracking-[0.06em] max-w-2xl leading-relaxed">
                        Suas informações de acesso, dados cadastrais e gestão da assinatura na plataforma Runa.
                    </p>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
                    {/* ── CARD ESQUERDO: DADOS PESSOAIS ── */}
                    <div className="ui-card rounded-[14px] p-7 sm:p-10 space-y-10 unfold-stagger-1">
                        <div className="flex items-center gap-6 sm:gap-7">
                            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[14px] bg-paper-subtle dark:bg-charcoal-hover border-[1.5px] border-border-subtle dark:border-charcoal-border flex items-center justify-center p-2 relative overflow-hidden group shrink-0">
                                <span className="font-display text-3xl font-bold italic text-ink-primary dark:text-paper">
                                    {user?.nome ? user.nome.charAt(0).toUpperCase() : 'U'}
                                </span>
                                <div
                                    onClick={handleOpenEditModal}
                                    className="absolute inset-0 bg-ink-primary/80 text-paper opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                                >
                                    <span className="font-mono text-[10px] font-semibold tracking-[0.16em] uppercase">EDITAR</span>
                                </div>
                            </div>
                            <div className="space-y-1.5 min-w-0 flex-1">
                                <h2 className="font-display text-2xl sm:text-3xl italic font-semibold tracking-tight text-ink-primary dark:text-paper truncate">
                                    {loading ? 'Carregando...' : user?.nome || 'USUÁRIO'}
                                </h2>
                                <p className="font-mono text-xs text-ink-secondary dark:text-paper/60 truncate">
                                    {user?.email || 'N/A'}
                                </p>
                            </div>
                        </div>

                        <div className="space-y-5">
                            <div className="space-y-1.5 border-b border-border-subtle dark:border-charcoal-border pb-4">
                                <p className="text-[11px] font-semibold tracking-[0.12em] text-ink-muted dark:text-paper/45 uppercase">
                                    IDENTIFICADOR DE CONTA
                                </p>
                                <p className="text-xs font-mono text-ink-primary dark:text-paper tracking-wider">
                                    {user?.id ? `USR-${String(user.id).toUpperCase()}` : 'N/A'}
                                </p>
                            </div>

                            <div className="space-y-1.5 border-b border-border-subtle dark:border-charcoal-border pb-4">
                                <p className="text-[11px] font-semibold tracking-[0.12em] text-ink-muted dark:text-paper/45 uppercase">
                                    TELEFONE DE CONTATO
                                </p>
                                <p className="text-xs font-mono text-ink-primary dark:text-paper tracking-wider">
                                    {user?.phone || 'Não informado'}
                                </p>
                            </div>

                            <div className="space-y-1.5 border-b border-border-subtle dark:border-charcoal-border pb-4">
                                <p className="text-[11px] font-semibold tracking-[0.12em] text-ink-muted dark:text-paper/45 uppercase">
                                    DOCUMENTO CPF
                                </p>
                                <p className="text-xs font-mono text-ink-primary dark:text-paper tracking-wider">
                                    {user?.cpf || 'Não informado'}
                                </p>
                            </div>

                            <div className="space-y-1.5 pb-1">
                                <p className="text-[11px] font-semibold tracking-[0.12em] text-ink-muted dark:text-paper/45 uppercase">
                                    NÍVEL DE ACESSO & CARGO
                                </p>
                                <p className="text-xs font-semibold text-ink-primary dark:text-paper uppercase tracking-[0.1em]">
                                    {user?.role || 'USUÁRIO'}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* ── CARD DIREITO: RESUMO DA CONTA E ASSINATURA ── */}
                    <div className="p-7 sm:p-10 bg-ink-primary dark:bg-charcoal-surface text-paper border-[1.5px] border-ink-primary dark:border-charcoal-border rounded-[14px] shadow-ink-md dark:shadow-ink-md-dark space-y-10 flex flex-col justify-between unfold-stagger-2">
                        <div className="space-y-8">
                            <header className="space-y-3">
                                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-paper/55">
                                    RESUMO DA CONTA E ASSINATURA
                                </h3>
                                <div className="h-px bg-paper/15" />
                            </header>

                            <div className="space-y-7">
                                {[
                                    { label: 'PROJETOS CRIADOS NO ACERVO', value: loading ? '...' : String(user?.totalProjects ?? 0) },
                                    { label: 'SALDO DE TOKENS DISPONÍVEIS', value: loading ? '...' : String(user?.tokens ?? 0) },
                                    { label: 'PLANO ATUAL', value: loading ? '...' : planName.toUpperCase() },
                                ].map((item, i) => (
                                    <div key={i} className="flex justify-between items-end gap-6 border-b border-paper/10 pb-4 last:border-b-0 last:pb-0">
                                        <p className="font-mono text-[10px] font-medium text-paper/60 uppercase tracking-[0.14em] pb-1">
                                            {item.label}
                                        </p>
                                        <span className="font-display text-3xl sm:text-4xl italic font-semibold tracking-tight text-right text-paper">
                                            {item.value}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <button
                            onClick={handleOpenEditModal}
                            className="w-full py-4 rounded-[10px] border-[1.5px] border-paper/35 hover:border-paper bg-transparent hover:bg-paper text-paper hover:text-ink-primary transition-all text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-2"
                        >
                            <Edit3 size={14} /> EDITAR PERFIL
                        </button>
                    </div>
                </div>

                {/* ── SEÇÃO: MINHA ASSINATURA ── */}
                <section className="ui-card rounded-[14px] p-7 sm:p-10 space-y-8 unfold-stagger-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-[1.5px] border-border-subtle dark:border-charcoal-border pb-6">
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-ink-muted dark:text-paper/50">
                                <CreditCard size={14} />
                                <span className="font-mono text-[10px] font-semibold tracking-[0.22em] uppercase">
                                    GESTÃO FINANCEIRA
                                </span>
                            </div>
                            <h2 className="font-display text-3xl italic font-normal text-ink-primary dark:text-paper">
                                Minha Assinatura
                            </h2>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <Link
                                to="/#planos"
                                className="btn-runa-primary px-6 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase inline-flex items-center gap-1.5"
                            >
                                FAZER UPGRADE <ArrowUpRight size={14} />
                            </Link>
                            {canCancel && (
                                <button
                                    type="button"
                                    onClick={() => setIsCancelDialogOpen(true)}
                                    className="px-5 py-3 rounded-[10px] border-[1.5px] border-semantic-danger/45 bg-semantic-danger-bg/60 dark:bg-semantic-danger/15 text-semantic-danger dark:text-[#E88379] text-[11px] font-semibold tracking-[0.12em] uppercase hover:bg-semantic-danger hover:text-paper transition-all"
                                >
                                    CANCELAR ASSINATURA
                                </button>
                            )}
                        </div>
                    </div>

                    {subFeedback && (
                        <div
                            className={`p-4 text-xs flex items-center gap-2.5 border-[1.5px] rounded-[10px] font-medium ${
                                subFeedback.type === 'success'
                                    ? 'bg-semantic-success-bg text-semantic-success border-semantic-success/35 dark:bg-semantic-success/15 dark:text-[#78CCA0] dark:border-semantic-success/40'
                                    : 'bg-semantic-danger-bg text-semantic-danger border-semantic-danger/35 dark:bg-semantic-danger/15 dark:text-[#E88379] dark:border-semantic-danger/40'
                            }`}
                        >
                            {subFeedback.type === 'success' ? <Check size={15} /> : <AlertCircle size={15} />}
                            <span>{subFeedback.text}</span>
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                        <div className="p-5 rounded-[12px] bg-paper dark:bg-charcoal-bg border-[1.5px] border-border-subtle dark:border-charcoal-border space-y-2">
                            <p className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase">
                                PLANO ATUAL
                            </p>
                            <p className="font-display text-2xl italic font-semibold text-ink-primary dark:text-paper">
                                {planName}
                            </p>
                            <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-secondary dark:text-paper/60">
                                {billingCycle ? `Ciclo ${billingCycle}` : 'Sem ciclo recorrente'}
                            </p>
                        </div>

                        <div className="p-5 rounded-[12px] bg-paper dark:bg-charcoal-bg border-[1.5px] border-border-subtle dark:border-charcoal-border space-y-2.5">
                            <p className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase">
                                STATUS
                            </p>
                            <div>
                                <span
                                    className={`inline-block px-3.5 py-1 rounded-full border-[1.5px] font-mono text-[10px] font-bold tracking-[0.16em] uppercase ${statusBadge.className}`}
                                >
                                    {statusBadge.label}
                                </span>
                            </div>
                            <p className="text-xs text-ink-secondary dark:text-paper/60 leading-relaxed">
                                {rawSubStatus === 'ACTIVE'
                                    ? 'Recursos do plano liberados.'
                                    : rawSubStatus === 'PENDING'
                                    ? 'Aguardando confirmação de pagamento.'
                                    : 'Assine um plano para liberar todos os recursos.'}
                            </p>
                        </div>

                        <div className="p-5 rounded-[12px] bg-paper dark:bg-charcoal-bg border-[1.5px] border-border-subtle dark:border-charcoal-border space-y-2">
                            <p className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase">
                                PRÓXIMA RENOVAÇÃO
                            </p>
                            <p className="font-display text-2xl italic font-semibold text-ink-primary dark:text-paper">
                                {formatDate(renewalDate)}
                            </p>
                            <p className="text-xs text-ink-secondary dark:text-paper/60">
                                {renewalDate ? 'Renovação automática via Asaas' : 'Nenhuma cobrança agendada'}
                            </p>
                        </div>
                    </div>

                    {/* Histórico Recente de Faturas */}
                    <div className="space-y-4 pt-2">
                        <h3 className="font-mono text-[10px] font-semibold tracking-[0.2em] uppercase text-ink-muted dark:text-paper/45">
                            HISTÓRICO RECENTE DE FATURAS
                        </h3>

                        {invoices.length > 0 ? (
                            <div className="overflow-x-auto rounded-[12px] border-[1.5px] border-border-subtle dark:border-charcoal-border">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-paper-subtle dark:bg-charcoal-hover border-b-[1.5px] border-border-subtle dark:border-charcoal-border font-mono text-[10px] font-semibold tracking-[0.14em] uppercase text-ink-secondary dark:text-paper/60">
                                            <th className="py-3.5 px-4">DATA</th>
                                            <th className="py-3.5 px-4">MÉTODO</th>
                                            <th className="py-3.5 px-4">VALOR</th>
                                            <th className="py-3.5 px-4">STATUS</th>
                                            <th className="py-3.5 px-4 text-right">COMPROVANTE</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border-subtle/70 dark:divide-charcoal-border">
                                        {invoices.map((inv) => {
                                            const val = inv.value ?? inv.amount ?? 0;
                                            return (
                                                <tr
                                                    key={inv.id}
                                                    className="hover:bg-paper-subtle/50 dark:hover:bg-charcoal-hover/50 transition-colors"
                                                >
                                                    <td className="py-3.5 px-4 font-mono text-[11px] text-ink-secondary dark:text-paper/75">
                                                        {formatDate(inv.paymentDate || inv.dueDate || inv.createdAt)}
                                                    </td>
                                                    <td className="py-3.5 px-4 uppercase font-mono text-[10px] font-semibold tracking-wider text-ink-secondary dark:text-paper/65">
                                                        {inv.billingType || '—'}
                                                    </td>
                                                    <td className="py-3.5 px-4 font-mono font-semibold text-ink-primary dark:text-paper">
                                                        R$ {Number(val).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </td>
                                                    <td className="py-3.5 px-4">
                                                        <span className="px-2.5 py-0.5 rounded-full border border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-primary dark:text-paper">
                                                            {PAYMENT_STATUS_LABEL[inv.status] || inv.status}
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 px-4 text-right">
                                                        {toSafeHttpUrl(inv.invoiceUrl) ? (
                                                            <a
                                                                href={toSafeHttpUrl(inv.invoiceUrl) as string}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-ink-primary dark:text-paper hover:underline"
                                                            >
                                                                Ver fatura <ExternalLink size={12} />
                                                            </a>
                                                        ) : (
                                                            <span className="text-ink-muted dark:text-paper/40">—</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="p-6 rounded-[12px] border-[1.5px] border-dashed border-border-subtle dark:border-charcoal-border bg-paper/60 dark:bg-charcoal-bg/40 text-center text-xs text-ink-muted dark:text-paper/50">
                                Nenhuma fatura registrada até o momento.
                            </div>
                        )}
                    </div>
                </section>

                {/* ── DIALOG DE CANCELAMENTO DE ASSINATURA ── */}
                <ConfirmDialog
                    isOpen={isCancelDialogOpen}
                    onClose={() => setIsCancelDialogOpen(false)}
                    onConfirm={handleConfirmCancelSubscription}
                    title="CANCELAR ASSINATURA"
                    confirmationQuestion={`Deseja realmente cancelar sua assinatura do plano ${planName}?`}
                    confirmText="CONFIRMAR CANCELAMENTO"
                    cancelText="MANTER ASSINATURA"
                    confirmTitle="Assinatura Cancelada"
                    confirmMsg="Sua assinatura recorrente foi cancelada. Você pode reativar a qualquer momento."
                    cancelTitle="Assinatura Mantida"
                    cancelMsg="Nenhuma alteração foi feita no seu plano."
                    danger
                />

                {/* ── MODAL DE EDIÇÃO DE PERFIL via Portal ── */}
                {isEditModalOpen &&
                    createPortal(
                        <div
                            className="fixed inset-0 z-[9999] flex items-center justify-center bg-ink-primary/55 backdrop-blur-[4px] p-4 sm:p-6 animate-modal-overlay font-sans"
                            onClick={(e) => {
                                if (e.target === e.currentTarget) setIsEditModalOpen(false);
                            }}
                        >
                            <div className="bg-paper dark:bg-charcoal-surface border-[1.5px] border-ink-primary dark:border-paper rounded-[20px] p-7 sm:p-8 shadow-ink-lg dark:shadow-ink-lg-dark max-w-lg w-full max-h-[90vh] overflow-y-auto relative space-y-6 animate-modal-content">
                            <button
                                onClick={() => setIsEditModalOpen(false)}
                                className="ui-dialog-close-btn absolute top-6 right-6 p-2 text-ink-muted hover:text-ink-primary dark:text-paper/50 dark:hover:text-paper hover:bg-paper-subtle dark:hover:bg-charcoal-hover"
                            >
                                <X size={18} />
                            </button>

                            <div className="space-y-1.5 pr-8">
                                <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.22em] uppercase">
                                    ATUALIZAÇÃO CADASTRAL
                                </span>
                                <h2 className="font-display text-3xl italic font-normal text-ink-primary dark:text-paper">
                                    Editar Próprio Perfil
                                </h2>
                                <p className="text-xs text-ink-secondary dark:text-paper/65">
                                    Modifique seus dados pessoais no banco de dados.
                                </p>
                            </div>

                            {message && (
                                <div
                                    className={`p-3.5 text-xs font-semibold rounded-[10px] border-[1.5px] flex items-center gap-2 ${
                                        message.type === 'success'
                                            ? 'bg-semantic-success-bg text-semantic-success border-semantic-success/35 dark:bg-semantic-success/15 dark:text-[#78CCA0] dark:border-semantic-success/40'
                                            : 'bg-semantic-danger-bg text-semantic-danger border-semantic-danger/35 dark:bg-semantic-danger/15 dark:text-[#E88379] dark:border-semantic-danger/40'
                                    }`}
                                >
                                    {message.type === 'success' ? <Check size={16} /> : <X size={16} />}
                                    <span>{message.text}</span>
                                </div>
                            )}

                            <form onSubmit={handleSaveProfile} className="space-y-4 pt-1">
                                <div>
                                    <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                                        NOME COMPLETO
                                    </label>
                                    <input
                                        type="text"
                                        value={nome}
                                        onChange={(e) => setNome(e.target.value)}
                                        placeholder="Seu nome completo"
                                        required
                                        className="ui-input w-full px-3.5 py-2.5 text-sm"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                                        ENDEREÇO DE E-MAIL
                                    </label>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="seu.email@exemplo.com"
                                        required
                                        className="ui-input w-full px-3.5 py-2.5 text-sm"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                                            TELEFONE
                                        </label>
                                        <input
                                            type="text"
                                            value={phone}
                                            onChange={(e) => setPhone(e.target.value)}
                                            placeholder="(11) 99999-9999"
                                            className="ui-input w-full px-3.5 py-2.5 text-sm font-mono"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                                            DOCUMENTO CPF
                                        </label>
                                        <input
                                            type="text"
                                            value={cpf}
                                            onChange={(e) => setCpf(e.target.value)}
                                            placeholder="000.000.000-00"
                                            className="ui-input w-full px-3.5 py-2.5 text-sm font-mono"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                                        NOVA SENHA (OPCIONAL)
                                    </label>
                                    <input
                                        type="password"
                                        value={senha}
                                        onChange={(e) => setSenha(e.target.value)}
                                        placeholder="Deixe em branco para manter a senha atual"
                                        className="ui-input w-full px-3.5 py-2.5 text-sm"
                                    />
                                </div>

                                <div className="flex gap-3 pt-5 justify-end border-t border-border-subtle dark:border-charcoal-border">
                                    <button
                                        type="button"
                                        onClick={() => setIsEditModalOpen(false)}
                                        className="btn-runa-secondary px-5 py-2.5 text-[11px] font-semibold tracking-[0.12em] uppercase"
                                    >
                                        CANCELAR
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSaving}
                                        className="btn-runa-primary px-7 py-2.5 text-[11px] font-semibold tracking-[0.12em] uppercase disabled:opacity-50"
                                    >
                                        {isSaving ? 'SALVANDO...' : 'SALVAR ALTERAÇÕES'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>,
                    document.body
                )}
            </div>
        </div>
    );
};

export default Profile;
