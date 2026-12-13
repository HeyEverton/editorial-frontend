import React, { useState, useEffect } from 'react';
import api from '../auth/authService';
import IdeaSparkLoader from '../projects/IdeaSparkLoader';
import { RunaButton, RunaCountingNumber, RunaDialog, RunaSelect } from '../../shared/ui';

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

  return (
    <RunaDialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      eyebrow="FICHA COMPLETA DO ASSINANTE"
      title={<span className="italic font-normal">{userData?.name || 'Detalhes do Usuário'}</span>}
      description="Visualize o histórico de acervo, limites do plano e edite as credenciais cadastrais."
      maxWidthClass="max-w-4xl"
    >
      {isLoading ? (
        <div className="py-16 text-center flex flex-col items-center gap-4">
          <IdeaSparkLoader compact size={44} />
          <p className="font-mono text-xs font-semibold text-ink-muted dark:text-paper/50 tracking-[0.16em] uppercase">
            Carregando perfil...
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Métricas Rápidas */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-[12px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg">
              <span className="font-mono text-[9px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase block mb-1">
                SALDO DE TOKENS
              </span>
              <span className="font-display text-2xl italic font-semibold text-ink-primary dark:text-paper">
                <RunaCountingNumber number={userData?.tokens || 0} />
              </span>
            </div>
            <div className="p-4 rounded-[12px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg">
              <span className="font-mono text-[9px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase block mb-1">
                GERAÇÕES NO MÊS
              </span>
              <span className="font-display text-2xl italic font-semibold text-ink-primary dark:text-paper">
                <RunaCountingNumber number={userData?.generationsThisMonth || 0} />
              </span>
            </div>
            <div className="p-4 rounded-[12px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg">
              <span className="font-mono text-[9px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase block mb-1">
                PROJETOS SALVOS
              </span>
              <span className="font-display text-2xl italic font-semibold text-ink-primary dark:text-paper">
                <RunaCountingNumber number={userData?.projects?.length || 0} />
              </span>
            </div>
            <div className="p-4 rounded-[12px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg">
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
              Plano, Cargo &amp; Limites
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                  CARGO / PERFIL
                </label>
                <RunaSelect
                  value={roleId}
                  onValueChange={setRoleId}
                  size="sm"
                  className="font-mono uppercase text-xs"
                  options={availableRoles.map((r) => ({ value: r.id, label: r.name }))}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                  PLANO
                </label>
                <RunaSelect
                  value={planId}
                  onValueChange={setPlanId}
                  size="sm"
                  className="font-mono uppercase text-xs"
                  options={availablePlans.map((p) => ({ value: p.id, label: p.name }))}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                  CICLO DE FATURAMENTO
                </label>
                <RunaSelect
                  value={billingCycle}
                  onValueChange={setBillingCycle}
                  size="sm"
                  className="font-mono uppercase text-xs"
                  options={[
                    { value: 'mensal', label: 'Mensal' },
                    { value: 'anual', label: 'Anual' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-1.5">
                  AJUSTE DE TOKENS
                </label>
                <input
                  type="number"
                  value={tokens}
                  onChange={(e) => setTokens(Number(e.target.value))}
                  className="ui-input w-full px-3.5 py-2 text-sm font-mono h-9"
                />
              </div>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex justify-end gap-3 pt-6 border-t border-border-subtle dark:border-charcoal-border">
            <RunaButton
              variant="secondary"
              size="md"
              onClick={onClose}
              className="uppercase tracking-[0.12em] text-[11px]"
            >
              CANCELAR
            </RunaButton>
            <RunaButton
              type="submit"
              variant="primary"
              size="md"
              disabled={isSaving}
              className="uppercase tracking-[0.12em] text-[11px] px-7"
            >
              {isSaving ? 'SALVANDO...' : 'SALVAR ALTERAÇÕES'}
            </RunaButton>
          </div>
        </form>
      )}
    </RunaDialog>
  );
};
