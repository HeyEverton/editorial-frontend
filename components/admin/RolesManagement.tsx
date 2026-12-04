import React, { useState, useEffect } from 'react';
import { Search, Copy, Edit2 } from 'lucide-react';
import { RoleModal } from './RoleModal';
import { ConfirmDialog } from '../ConfirmDialog';
import api from '../../services/authService';
import IdeaSparkLoader from '../IdeaSparkLoader';

interface Role {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  userCount: number;
  permissions: any[];
}

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  roleId?: string;
  plan: string;
  planId?: string;
}

export const RolesManagement: React.FC = () => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [availablePermissions, setAvailablePermissions] = useState<any[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [roleToEdit, setRoleToEdit] = useState<Role | null>(null);
  const [roleToDelete, setRoleToDelete] = useState<Role | null>(null);

  // Edit User Role State
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [selectedUserRoleId, setSelectedUserRoleId] = useState('');

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [rolesRes, permsRes, usersRes] = await Promise.all([
        api.get('/admin/roles'),
        api.get('/admin/permissions'),
        api.get('/admin/users'),
      ]);

      setRoles(Array.isArray(rolesRes.data) ? rolesRes.data : []);
      setAvailablePermissions(Array.isArray(permsRes.data) ? permsRes.data : []);
      setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
    } catch (err) {
      console.error('Erro ao buscar dados administrativos:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSaveRole = async (roleData: {
    id?: string;
    name: string;
    description: string;
    permissions: { permissionId: string; actions: string[] }[];
  }) => {
    try {
      if (roleData.id) {
        await api.put(`/admin/roles/${roleData.id}`, roleData);
      } else {
        await api.post('/admin/roles', roleData);
      }
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error || err.response?.data?.message || 'Erro ao salvar perfil.');
    }
  };

  const handleDeleteRole = (role: Role) => {
    if (role.isSystem) {
      alert('Perfis do sistema não podem ser excluídos.');
      return;
    }
    setRoleToDelete(role);
  };

  const confirmDeleteRole = async () => {
    if (!roleToDelete) return;
    try {
      await api.delete(`/admin/roles/${roleToDelete.id}`);
      fetchData();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.error || err.response?.data?.message || 'Erro ao excluir perfil.');
    }
  };

  const handleSaveUserRole = async (userId: string, newRoleId: string) => {
    try {
      await api.put(`/admin/users/${userId}/role-plan`, { roleId: newRoleId });
      setEditingUser(null);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-full bg-paper dark:bg-charcoal-bg text-ink-primary dark:text-paper transition-colors duration-300 font-sans">
      <div className="p-6 sm:p-12 space-y-12 max-w-7xl mx-auto overflow-hidden page-unfold">
        {/* ── HEADER DA PÁGINA ── */}
        <header className="space-y-5">
          <div className="flex items-center gap-4">
            <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.28em] uppercase">
              GESTÃO DE ACESSO E GOVERNANÇA
            </span>
            <div className="h-[1.5px] w-16 bg-border-subtle dark:bg-charcoal-border" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-4xl sm:text-6xl italic font-normal tracking-tight text-ink-primary dark:text-paper leading-tight">
              Lista de perfis
            </h1>
          </div>
          <p className="text-xs font-medium text-ink-secondary dark:text-paper/65 leading-relaxed max-w-2xl">
            Um perfil dá acesso a menus e recursos pré-definidos, de modo que, dependendo do perfil atribuído, um administrador pode acessar o que precisa.
          </p>
          <div className="h-[1.5px] w-32 bg-border-subtle dark:bg-charcoal-border mt-6" />
        </header>

        {/* ── GRID DE CARDS DE PERFIS ── */}
        {isLoading && roles.length === 0 ? (
          <div className="py-12 flex flex-col items-center gap-3">
            <IdeaSparkLoader compact size={44} />
            <p className="font-mono text-xs text-ink-muted dark:text-paper/50 uppercase tracking-[0.16em]">
              Carregando perfis...
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
            {roles.map((role) => (
              <div
                key={role.id}
                className="ui-card ui-card-hover rounded-[14px] p-6 sm:p-7 flex flex-col justify-between group relative"
              >
                <div className="space-y-4">
                  <div className="flex justify-between items-start gap-2">
                    <p className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.18em] uppercase">
                      {role.isSystem ? 'PERFIL DE SISTEMA' : 'PERFIL PERSONALIZADO'}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(role.id)}
                      className="text-ink-muted hover:text-ink-primary dark:text-paper/45 dark:hover:text-paper transition-colors p-1 rounded-[6px] hover:bg-paper-subtle dark:hover:bg-charcoal-hover"
                      title="Copiar ID"
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                  <h3 className="font-display text-2xl lg:text-3xl italic font-semibold tracking-tight text-ink-primary dark:text-paper">
                    {role.name}
                  </h3>
                </div>

                <div className="pt-6 mt-6 border-t border-border-subtle dark:border-charcoal-border flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      setRoleToEdit(role);
                      setIsModalOpen(true);
                    }}
                    className="font-mono text-[10px] font-bold tracking-[0.16em] uppercase text-ink-primary dark:text-paper hover:opacity-65 transition-opacity"
                  >
                    EDITAR PERFIL
                  </button>

                  {!role.isSystem && (
                    <button
                      onClick={() => handleDeleteRole(role)}
                      className="font-mono text-[10px] font-bold tracking-[0.16em] uppercase text-semantic-danger dark:text-[#E88379] hover:opacity-70 transition-opacity"
                    >
                      EXCLUIR PERFIL
                    </button>
                  )}
                </div>
              </div>
            ))}

            {/* Card Criar Perfil */}
            <div className="ui-card ui-card-hover rounded-[14px] p-6 sm:p-7 flex flex-col justify-between border-dashed">
              <div className="flex justify-between items-start">
                <p className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.18em] uppercase">
                  NOVO ACESSO
                </p>
              </div>
              <div className="space-y-2 py-4">
                <h3 className="font-display text-xl italic font-normal text-ink-primary dark:text-paper">
                  Criar novo perfil de usuário
                </h3>
                <p className="text-xs text-ink-secondary dark:text-paper/60">
                  Crie um perfil personalizado caso não exista.
                </p>
              </div>
              <button
                onClick={() => {
                  setRoleToEdit(null);
                  setIsModalOpen(true);
                }}
                className="btn-runa-primary w-full py-3.5 text-[11px] font-semibold tracking-[0.16em] uppercase"
              >
                CRIAR PERFIL
              </button>
            </div>
          </div>
        )}

        {/* ── TABELA DE USUÁRIOS COM FUNÇÕES ── */}
        <div className="space-y-6 pt-4">
          <div className="flex justify-between items-end border-b-[1.5px] border-border-subtle dark:border-charcoal-border pb-5">
            <div className="space-y-1.5">
              <h3 className="font-display text-3xl italic font-normal text-ink-primary dark:text-paper">
                Total de usuários com suas funções
              </h3>
              <p className="text-xs text-ink-secondary dark:text-paper/65">
                Encontre todas as contas da plataforma e suas funções associadas.
              </p>
            </div>
          </div>

          <div className="ui-card rounded-[14px] p-6 sm:p-8 space-y-6">
            {/* Search Input */}
            <div className="max-w-md relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar por nome, e-mail ou cargo..."
                className="ui-input w-full pl-4 pr-11 py-2.5 text-xs placeholder:text-ink-muted dark:placeholder:text-paper/40"
              />
              <Search size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted dark:text-paper/45 pointer-events-none" />
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-[12px] border-[1.5px] border-border-subtle dark:border-charcoal-border">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-paper-subtle dark:bg-charcoal-hover border-b-[1.5px] border-border-subtle dark:border-charcoal-border font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-ink-secondary dark:text-paper/60">
                    <th className="py-3.5 px-4">NOME</th>
                    <th className="py-3.5 px-4">E-MAIL</th>
                    <th className="py-3.5 px-4">CARGO</th>
                    <th className="py-3.5 px-4 text-right">AÇÕES</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle/70 dark:divide-charcoal-border text-xs">
                  {filteredUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="hover:bg-paper-subtle/45 dark:hover:bg-charcoal-hover/45 transition-colors"
                    >
                      <td className="py-4 px-4 font-normal text-ink-primary dark:text-paper flex items-center gap-3.5">
                        <div className="w-8 h-8 rounded-[10px] border-[1.5px] border-border-subtle dark:border-charcoal-border font-display italic text-ink-primary dark:text-paper font-semibold flex items-center justify-center text-xs shrink-0 bg-paper-subtle dark:bg-charcoal-hover">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-display text-base italic font-medium">{user.name}</span>
                      </td>
                      <td className="py-4 px-4 font-mono text-[11px] text-ink-secondary dark:text-paper/60">
                        {user.email}
                      </td>
                      <td className="py-4 px-4">
                        {editingUser?.id === user.id ? (
                          <select
                            value={selectedUserRoleId}
                            onChange={(e) => {
                              setSelectedUserRoleId(e.target.value);
                              handleSaveUserRole(user.id, e.target.value);
                            }}
                            className="ui-select px-3 py-1.5 text-xs font-mono uppercase"
                          >
                            {roles.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="px-3 py-1 rounded-full bg-paper dark:bg-charcoal-bg border border-border-subtle dark:border-charcoal-border font-mono text-[10px] font-semibold text-ink-primary dark:text-paper tracking-[0.12em] uppercase">
                            {user.role}
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <button
                          onClick={() => {
                            setEditingUser(user);
                            setSelectedUserRoleId(user.roleId || '');
                          }}
                          className="p-2 rounded-[8px] text-ink-muted hover:text-ink-primary dark:text-paper/50 dark:hover:text-paper hover:bg-paper-subtle dark:hover:bg-charcoal-hover transition-colors"
                          title="Alterar Cargo"
                        >
                          <Edit2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Role Modal */}
        <RoleModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveRole}
          roleToEdit={roleToEdit}
          availablePermissions={availablePermissions}
        />

        {/* Delete Confirm Dialog */}
        <ConfirmDialog
          isOpen={!!roleToDelete}
          onClose={() => setRoleToDelete(null)}
          onConfirm={confirmDeleteRole}
          title="EXCLUIR PERFIL DE ACESSO"
          confirmationQuestion={`Tem certeza que deseja excluir o perfil "${roleToDelete?.name}"?`}
          confirmTitle="Perfil Excluído"
          confirmMsg="O perfil de acesso foi removido do sistema."
        />
      </div>
    </div>
  );
};
