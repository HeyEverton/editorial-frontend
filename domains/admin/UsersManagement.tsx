import React, { useState, useEffect } from 'react';
import { Search, Eye, UserPlus, Trash2 } from 'lucide-react';
import { UserModal } from './UserModal';
import api from '../auth/authService';
import IdeaSparkLoader from '../projects/IdeaSparkLoader';
import { RunaButton, RunaCountingNumber, RunaPagination } from '../../shared/ui';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';

interface UserListItem {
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
  projectCount: number;
  createdAt: string;
}

export const UsersManagement: React.FC = () => {
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [selectedUserId, setSelectedUserId] = useState<string | undefined>(undefined);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UserListItem | null>(null);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [usersRes, rolesRes, plansRes] = await Promise.all([
        api.get('/admin/users'),
        api.get('/admin/roles'),
        api.get('/admin/plans'),
      ]);

      setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
      setRoles(Array.isArray(rolesRes.data) ? rolesRes.data : []);
      setPlans(Array.isArray(plansRes.data) ? plansRes.data : []);
    } catch (err) {
      console.error('Erro ao carregar lista de usuários:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenUserModal = (userId?: string) => {
    setSelectedUserId(userId);
    setIsModalOpen(true);
  };

  const handleConfirmDeleteUser = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/users/${deleteTarget.id}`);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
    } catch (err: any) {
      alert(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          'Não foi possível excluir este usuário.'
      );
    } finally {
      setDeleteTarget(null);
    }
  };

  const filteredUsers = users.filter((u) => {
    const query = searchQuery.toLowerCase();
    return (
      u.name.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query) ||
      (u.phone && u.phone.toLowerCase().includes(query)) ||
      (u.cpf && u.cpf.toLowerCase().includes(query)) ||
      u.role.toLowerCase().includes(query) ||
      u.plan.toLowerCase().includes(query)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedUsers = filteredUsers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="min-h-full bg-paper dark:bg-charcoal-bg text-ink-primary dark:text-paper transition-colors duration-300 font-sans">
      <div className="p-6 sm:p-12 space-y-12 max-w-7xl mx-auto overflow-hidden page-unfold">
        {/* ── HEADER DA PÁGINA ── */}
        <header className="space-y-5">
          <div className="flex items-center gap-4">
            <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.28em] uppercase">
              GESTÃO DE ASSINANTES E CONTAS
            </span>
            <div className="h-[1.5px] w-16 bg-border-subtle dark:bg-charcoal-border" />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <h1 className="font-display text-4xl sm:text-6xl italic font-normal tracking-tight text-ink-primary dark:text-paper leading-tight">
                Gestão de Usuários
              </h1>
              <p className="text-xs font-medium text-ink-secondary dark:text-paper/65 leading-relaxed max-w-2xl">
                Pesquise, crie contas para testes, consulte fichas de assinantes, edite dados cadastrais, modifique planos e acompanhe o saldo de tokens.
              </p>
            </div>
            <RunaButton
              variant="primary"
              size="md"
              onClick={() => handleOpenUserModal(undefined)}
              className="uppercase tracking-[0.14em] text-[11px] shrink-0"
            >
              <UserPlus size={15} /> NOVO USUÁRIO
            </RunaButton>
          </div>
          <div className="h-[1.5px] w-32 bg-border-subtle dark:bg-charcoal-border mt-6" />
        </header>

        {/* ── SEÇÃO DE TABELA DE USUÁRIOS ── */}
        <div className="ui-card rounded-[14px] p-6 sm:p-8 space-y-6">
          {/* Search Bar */}
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="max-w-md w-full relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Pesquisar por nome, e-mail, telefone, CPF, cargo ou plano..."
                className="ui-input w-full pl-4 pr-11 py-2.5 text-xs placeholder:text-ink-muted dark:placeholder:text-paper/40"
              />
              <Search size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted dark:text-paper/45 pointer-events-none" />
            </div>
            <div className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/50 tracking-[0.18em] uppercase">
              TOTAL DE <RunaCountingNumber number={filteredUsers.length} /> USUÁRIOS ENCONTRADOS
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-[12px] border-[1.5px] border-border-subtle dark:border-charcoal-border">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-paper-subtle dark:bg-charcoal-hover border-b-[1.5px] border-border-subtle dark:border-charcoal-border font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-ink-secondary dark:text-paper/60">
                  <th className="py-3.5 px-4">NOME / E-MAIL</th>
                  <th className="py-3.5 px-4">CONTATO / CPF</th>
                  <th className="py-3.5 px-4">CARGO</th>
                  <th className="py-3.5 px-4">PLANO & CICLO</th>
                  <th className="py-3.5 px-4">TOKENS</th>
                  <th className="py-3.5 px-4 text-right">AÇÕES</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle/70 dark:divide-charcoal-border text-xs">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-ink-muted dark:text-paper/50">
                      <div className="flex flex-col items-center gap-3">
                        <IdeaSparkLoader compact size={40} />
                        <span className="font-mono text-[11px] uppercase tracking-[0.14em]">Carregando assinantes...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-ink-muted dark:text-paper/50 font-display italic text-base">
                      Nenhum usuário encontrado com os filtros selecionados.
                    </td>
                  </tr>
                ) : (
                  paginatedUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="hover:bg-paper-subtle/45 dark:hover:bg-charcoal-hover/45 transition-colors"
                    >
                      <td className="py-4 px-4 font-normal text-ink-primary dark:text-paper">
                        <div className="flex items-center gap-3.5">
                          <div className="w-9 h-9 rounded-[10px] border-[1.5px] border-border-subtle dark:border-charcoal-border font-display italic text-ink-primary dark:text-paper font-semibold flex items-center justify-center text-sm shrink-0 bg-paper-subtle dark:bg-charcoal-hover">
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-display text-base italic font-medium block leading-snug">
                              {user.name}
                            </span>
                            <span className="font-mono text-[11px] text-ink-secondary dark:text-paper/55">
                              {user.email}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-ink-secondary dark:text-paper/65">
                        <div className="space-y-0.5">
                          <span className="block text-xs font-mono">{user.phone || 'Sem telefone'}</span>
                          <span className="block text-[10px] text-ink-muted dark:text-paper/45 font-mono">
                            {user.cpf ? `CPF: ${user.cpf}` : 'Sem CPF'}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="px-3 py-1 rounded-full bg-paper dark:bg-charcoal-bg border border-border-subtle dark:border-charcoal-border font-mono text-[10px] font-semibold text-ink-primary dark:text-paper tracking-[0.12em] uppercase">
                          {user.role}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="space-y-1">
                          <span className="px-3 py-0.5 rounded-full bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary font-mono text-[10px] font-bold tracking-[0.12em] uppercase inline-block">
                            {user.plan}
                          </span>
                          <span className="block font-mono text-[10px] text-ink-muted dark:text-paper/50 uppercase tracking-wider">
                            {user.billingCycle}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-display italic font-semibold text-base text-ink-primary dark:text-paper">
                        {user.tokens}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <RunaButton
                            variant="secondary"
                            size="xs"
                            onClick={() => handleOpenUserModal(user.id)}
                            className="uppercase tracking-[0.12em]"
                          >
                            <Eye size={13} /> FICHA / EDITAR
                          </RunaButton>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(user)}
                            title={`Excluir ${user.name}`}
                            aria-label={`Excluir ${user.name}`}
                            className="p-2 rounded-[8px] border border-semantic-danger/35 bg-semantic-danger-bg/50 dark:bg-semantic-danger/15 text-semantic-danger hover:bg-semantic-danger hover:text-paper transition-colors cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <RunaPagination
              page={safePage}
              totalPages={totalPages}
              onPageChange={setPage}
              totalItems={filteredUsers.length}
              itemLabel="usuários"
            />
          </div>
        </div>

        {/* User Detail & Edit Modal */}
        <UserModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          userId={selectedUserId}
          onSaveSuccess={fetchData}
          availableRoles={roles}
          availablePlans={plans}
        />

        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          title="EXCLUIR USUÁRIO"
          confirmationQuestion={`Tem certeza que deseja excluir permanentemente "${deleteTarget?.name || ''}" (${deleteTarget?.email || ''})? Todos os projetos, clientes e briefings dessa conta serão removidos.`}
          confirmText="EXCLUIR USUÁRIO"
          confirmTitle="Usuário Excluído"
          confirmMsg="A conta foi removida permanentemente da plataforma."
          danger
          onConfirm={handleConfirmDeleteUser}
          onClose={() => setDeleteTarget(null)}
        />
      </div>
    </div>
  );
};
