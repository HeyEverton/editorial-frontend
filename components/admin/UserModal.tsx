import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import api from '../../services/authService';
import IdeaSparkLoader from '../IdeaSparkLoader';

interface Role {
  id: string;
  name: string;
}

interface Plan {
  id: string;
  name: string;
}

interface UserDetail {
  id: string;
  name: string;
  email: string;
  phone?: string;
  cpf?: string;
  role: string;
  roleId?: string;
  plan: string;
  planId?: string;
  tokens: number;
  generationsThisMonth: number;
  billingCycle: string;
  createdAt: string;
  updatedAt: string;
  projects?: any[];
  tokenTransactions?: any[];
}

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId?: string;
  onSaveSuccess: () => void;
  availableRoles: Role[];
  availablePlans: Plan[];
}

export const UserModal: React.FC<UserModalProps> = ({
  isOpen,
  onClose,
  userId,
  onSaveSuccess,
  availableRoles,
  availablePlans,
}) => {
  const [userData, setUserData] = useState<UserDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [cpf, setCpf] = useState('');
  const [roleId, setRoleId] = useState('');
  const [planId, setPlanId] = useState('');
  const [tokens, setTokens] = useState<number>(40);
  const [billingCycle, setBillingCycle] = useState('mensal');

  useEffect(() => {
    if (isOpen && userId) {
      setIsLoading(true);
      api
        .get(`/admin/users/${userId}`)
        .then((res) => {
          const data = res.data;
          setUserData(data);
          setName(data.name || '');
          setEmail(data.email || '');
          setPhone(data.phone || '');
          setCpf(data.cpf || '');
          setRoleId(data.roleId || '');
          setPlanId(data.planId || '');
          setTokens(data.tokens || 0);
          setBillingCycle(data.billingCycle || 'mensal');
        })
        .catch((err) => console.error('Erro ao buscar perfil do usuário:', err))
        .finally(() => setIsLoading(false));
    }
  }, [isOpen, userId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    setIsSaving(true);
    try {
      await api.put(`/admin/users/${userId}`, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        cpf: cpf.trim(),
        roleId,
        planId,
        tokens: Number(tokens),
        billingCycle,
      });

      onSaveSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.error || err.response?.data?.message || 'Erro ao atualizar dados do usuário.');
    } finally {
      setIsSaving(false);
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-ink-primary/55 backdrop-blur-[4px] p-4 sm:p-6 font-sans animate-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-paper dark:bg-charcoal-surface border-[1.5px] border-ink-primary dark:border-paper rounded-[20px] p-7 sm:p-8 shadow-ink-lg dark:shadow-ink-lg-dark max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden relative animate-modal-content">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="ui-dialog-close-btn absolute top-6 right-6 p-2 text-ink-muted hover:text-ink-primary dark:text-paper/50 dark:hover:text-paper hover:bg-paper-subtle dark:hover:bg-charcoal-hover"
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div className="space-y-1.5 pb-6 border-b-[1.5px] border-border-subtle dark:border-charcoal-border pr-10">
          <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.22em] uppercase">
            FICHA COMPLETA DO ASSINANTE
          </span>
          <h2 className="font-display text-3xl italic font-normal text-ink-primary dark:text-paper">
            {userData?.name || 'Detalhes do Usuário'}
          </h2>
          <p className="text-xs text-ink-secondary dark:text-paper/65">
            Visualize o histórico de acervo, limites do plano e edite as credenciais cadastrais.
          </p>
        </div>

        {isLoading ? (
          <div className="py-16 text-center flex flex-col items-center gap-4">
            <IdeaSparkLoader compact size={44} />
            <p className="font-mono text-xs font-semibold text-ink-muted dark:text-paper/50 tracking-[0.16em] uppercase">
              Carregando perfil...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="py-6 overflow-y-auto flex-1 space-y-8">
            {/* Metricas Rápidas */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-[12px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-bg">
                <span className="font-mono text-[9px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase block mb-1">
                  SALDO DE TOKENS
                </span>
                <span className="font-display text-2xl italic font-semibold text-ink-primary dark:text-paper">
                  {userData?.tokens || 0}
                </span>
              </div>
              <div className="p-4 rounded-[12px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-bg">
                <span className="font-mono text-[9px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase block mb-1">
                  GERAÇÕES NO MÊS
                </span>
                <span className="font-display text-2xl italic font-semibold text-ink-primary dark:text-paper">
                  {userData?.generationsThisMonth || 0}
                </span>
              </div>
              <div className="p-4 rounded-[12px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-bg">
                <span className="font-mono text-[9px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase block mb-1">
                  PROJETOS SALVOS
                </span>
                <span className="font-display text-2xl italic font-semibold text-ink-primary dark:text-paper">
                  {userData?.projects?.length || 0}
                </span>
              </div>
              <div className="p-4 rounded-[12px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-bg">
                <span className="font-mono text-[9px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase block mb-1">
                  MEMBRO DESDE
                </span>
                <span className="font-mono text-xs font-semibold text-ink-primary dark:text-paper block mt-1.5">
                  {formatDate(userData?.createdAt)}
                </span>
              </div>
            </div>

            {/* Formulário de Edição */}
            <div className="space-y-4">
              <h3 className="font-display text-xl italic text-ink-primary dark:text-paper border-b border-border-subtle dark:border-charcoal-border pb-2">
                Dados Cadastrais e de Contato
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                    NOME COMPLETO
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="ui-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                    E-MAIL
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="ui-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                    TELEFONE / WHATSAPP (OPCIONAL)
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
                    CPF (OPCIONAL)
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
            </div>

            {/* Configurações de Assinatura & Tokens */}
            <div className="space-y-4">
              <h3 className="font-display text-xl italic text-ink-primary dark:text-paper border-b border-border-subtle dark:border-charcoal-border pb-2">
                Plano, Cargo & Limites
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                    CARGO / PERFIL
                  </label>
                  <select
                    value={roleId}
                    onChange={(e) => setRoleId(e.target.value)}
                    className="ui-select w-full px-3.5 py-2.5 text-xs font-mono uppercase"
                  >
                    {availableRoles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                    PLANO
                  </label>
                  <select
                    value={planId}
                    onChange={(e) => setPlanId(e.target.value)}
                    className="ui-select w-full px-3.5 py-2.5 text-xs font-mono uppercase"
                  >
                    {availablePlans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                    CICLO DE FATURAMENTO
                  </label>
                  <select
                    value={billingCycle}
                    onChange={(e) => setBillingCycle(e.target.value)}
                    className="ui-select w-full px-3.5 py-2.5 text-xs font-mono uppercase"
                  >
                    <option value="mensal">Mensal</option>
                    <option value="anual">Anual</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                    AJUSTE DE TOKENS
                  </label>
                  <input
                    type="number"
                    value={tokens}
                    onChange={(e) => setTokens(Number(e.target.value))}
                    className="ui-input w-full px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex justify-end gap-3 pt-6 border-t border-border-subtle dark:border-charcoal-border">
              <button
                type="button"
                onClick={onClose}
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
        )}
      </div>
    </div>,
    document.body
  );
};
