import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Search, Edit2, Trash2, X, AlertTriangle } from 'lucide-react';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import api from '../auth/authService';

interface PermissionItem {
  id: string;
  name: string;
  subject: string;
  availableActions: string[];
}

export const PermissionsManagement: React.FC = () => {
  const [permissions, setPermissions] = useState<PermissionItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [permToEdit, setPermToEdit] = useState<PermissionItem | null>(null);
  const [permToDelete, setPermToDelete] = useState<PermissionItem | null>(null);

  // Form State
  const [pageName, setPageName] = useState('');
  const [subject, setSubject] = useState('');
  const [selectedActions, setSelectedActions] = useState<string[]>([]);

  const actionOptions = [
    { key: 'read', label: 'Ler' },
    { key: 'create', label: 'Criar' },
    { key: 'delete', label: 'Excluir' },
    { key: 'list', label: 'Listar' },
    { key: 'edit', label: 'Editar' },
    { key: 'block', label: 'Bloquear' },
    { key: 'manage', label: 'Gerenciar' },
  ];

  const fetchPermissions = async () => {
    try {
      const res = await api.get('/admin/permissions');
      setPermissions(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPermissions();
  }, []);

  const handleOpenModal = (perm?: PermissionItem) => {
    if (perm) {
      setPermToEdit(perm);
      setPageName(perm.name || '');
      setSubject(perm.subject || '');
      setSelectedActions(Array.isArray(perm.availableActions) ? perm.availableActions : []);
    } else {
      setPermToEdit(null);
      setPageName('');
      setSubject('');
      setSelectedActions(['read', 'create', 'delete', 'list', 'edit']);
    }
    setIsModalOpen(true);
  };

  const handleToggleAction = (actionKey: string) => {
    setSelectedActions((prev) =>
      prev.includes(actionKey) ? prev.filter((a) => a !== actionKey) : [...prev, actionKey]
    );
  };

  const handleSelectAllActions = (checked: boolean) => {
    if (checked) {
      setSelectedActions(actionOptions.map((a) => a.key));
    } else {
      setSelectedActions([]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pageName.trim() || !subject.trim()) return;

    const payload = {
      name: pageName.trim(),
      subject: subject.trim().toLowerCase(),
      availableActions: selectedActions,
    };

    try {
      if (permToEdit) {
        await api.put(`/admin/permissions/${permToEdit.id}`, payload);
      } else {
        await api.post('/admin/permissions', payload);
      }
      setIsModalOpen(false);
      fetchPermissions();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.error || err.response?.data?.message || 'Erro ao salvar permissão.');
    }
  };

  const handleDelete = (perm: PermissionItem) => {
    setPermToDelete(perm);
  };

  const confirmDeletePermission = async () => {
    if (!permToDelete) return;
    try {
      await api.delete(`/admin/permissions/${permToDelete.id}`);
      fetchPermissions();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredPermissions = permissions.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-full bg-paper dark:bg-charcoal-bg text-ink-primary dark:text-paper transition-colors duration-300 font-sans">
      <div className="p-6 sm:p-12 space-y-12 max-w-7xl mx-auto overflow-hidden page-unfold">
        {/* ── HEADER DA PÁGINA ── */}
        <header className="space-y-5">
          <div className="flex items-center gap-4">
            <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.28em] uppercase">
              VISÃO GERAL DAS PERMISSÕES
            </span>
            <div className="h-[1.5px] w-16 bg-border-subtle dark:bg-charcoal-border" />
          </div>
          <div className="flex justify-between items-end gap-6 flex-wrap">
            <h1 className="font-display text-4xl sm:text-6xl italic font-normal tracking-tight text-ink-primary dark:text-paper leading-tight">
              Lista Permissões
            </h1>
            <button
              onClick={() => handleOpenModal()}
              className="btn-runa-primary px-6 py-3.5 text-[11px] font-semibold tracking-[0.14em] uppercase flex items-center gap-2"
            >
              <Plus size={15} /> CADASTRAR PERMISSÃO
            </button>
          </div>
          <p className="text-xs font-medium text-ink-secondary dark:text-paper/65 leading-relaxed max-w-2xl">
            Gerencie os assuntos (subjects) e as ações disponíveis para vincular aos perfis de usuários do sistema.
          </p>
          <div className="h-[1.5px] w-32 bg-border-subtle dark:bg-charcoal-border mt-6" />
        </header>

        {/* ── TABELA DE PERMISSÕES ── */}
        <div className="ui-card rounded-[14px] p-6 sm:p-8 space-y-6">
          {/* Search */}
          <div className="max-w-md relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Pesquisar por assunto ou nome..."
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
                  <th className="py-3.5 px-4">PERMISSÕES (AÇÕES DISPONÍVEIS)</th>
                  <th className="py-3.5 px-4 text-right">AÇÕES</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle/70 dark:divide-charcoal-border text-xs">
                {filteredPermissions.map((perm) => (
                  <tr
                    key={perm.id}
                    className="hover:bg-paper-subtle/45 dark:hover:bg-charcoal-hover/45 transition-colors"
                  >
                    <td className="py-4 px-4 font-normal text-ink-primary dark:text-paper">
                      <span className="font-display text-base italic font-medium">{perm.subject}</span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex flex-wrap gap-2">
                        {perm.availableActions.map((act) => (
                          <span
                            key={act}
                            className="px-3 py-1 rounded-full bg-paper dark:bg-charcoal-bg border border-border-subtle dark:border-charcoal-border font-mono text-[10px] font-semibold text-ink-secondary dark:text-paper/80 tracking-[0.12em] uppercase"
                          >
                            {act}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenModal(perm)}
                          className="p-2 rounded-[8px] text-ink-muted hover:text-ink-primary dark:text-paper/50 dark:hover:text-paper hover:bg-paper-subtle dark:hover:bg-charcoal-hover transition-colors"
                          title="Editar"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => handleDelete(perm)}
                          className="p-2 rounded-[8px] text-ink-muted hover:text-semantic-danger dark:text-paper/50 dark:hover:text-[#E88379] hover:bg-semantic-danger-bg/60 dark:hover:bg-semantic-danger/15 transition-colors"
                          title="Excluir"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Criar / Editar Permissão via Portal */}
        {isModalOpen &&
          createPortal(
            <div
              className="fixed inset-0 z-[9999] flex items-center justify-center bg-ink-primary/55 backdrop-blur-[4px] p-4 sm:p-6 font-sans animate-modal-overlay"
              onClick={(e) => {
                if (e.target === e.currentTarget) setIsModalOpen(false);
              }}
            >
              <div className="bg-paper dark:bg-charcoal-surface border-[1.5px] border-ink-primary dark:border-paper rounded-[20px] p-7 sm:p-8 shadow-ink-lg dark:shadow-ink-lg-dark max-w-xl w-full max-h-[90vh] overflow-y-auto relative space-y-6 animate-modal-content">
              <button
                onClick={() => setIsModalOpen(false)}
                className="ui-dialog-close-btn absolute top-6 right-6 p-2 text-ink-muted hover:text-ink-primary dark:text-paper/50 dark:hover:text-paper hover:bg-paper-subtle dark:hover:bg-charcoal-hover"
              >
                <X size={18} />
              </button>

              <div className="space-y-1.5 pr-10">
                <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.22em] uppercase">
                  CADASTRO DE RECURSOS
                </span>
                <h2 className="font-display text-3xl italic font-normal text-ink-primary dark:text-paper">
                  {permToEdit ? 'Editar Permissão' : 'Criar Permissão'}
                </h2>
                <p className="text-xs text-ink-secondary dark:text-paper/65">
                  Crie permissões conforme suas necessidades.
                </p>
              </div>

              {/* Warning Alert */}
              <div className="bg-semantic-warning-bg dark:bg-semantic-warning/15 border-[1.5px] border-semantic-warning/35 rounded-[10px] p-4 flex gap-3 text-xs text-semantic-warning dark:text-[#E5A95C]">
                <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                <div className="leading-relaxed text-xs">
                  <span className="font-semibold block mb-0.5 uppercase tracking-[0.1em] text-[11px]">
                    Aviso importante
                  </span>
                  Ao editar o nome da permissão, você pode comprometer a funcionalidade das permissões do sistema. Certifique-se antes de prosseguir.
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-2">
                    NOME DA PÁGINA
                  </label>
                  <input
                    type="text"
                    value={pageName}
                    onChange={(e) => setPageName(e.target.value)}
                    placeholder="Insira o nome da página"
                    required
                    className="ui-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-2">
                    NOME DO ASSUNTO (SUBJECT)
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Insira o nome do assunto (ex: auth, users, roles)"
                    required
                    className="ui-input w-full px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-3 gap-2 flex-wrap">
                    <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase">
                      AÇÕES DISPONÍVEIS
                    </label>
                    <label className="flex items-center gap-2 font-mono text-[10px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.14em] uppercase cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedActions.length === actionOptions.length}
                        onChange={(e) => handleSelectAllActions(e.target.checked)}
                        className="ui-checkbox"
                      />
                      <span>SELECIONAR TODOS</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 p-4 rounded-[12px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-bg">
                    {actionOptions.map((opt) => (
                      <label
                        key={opt.key}
                        className="flex items-center gap-2 text-xs text-ink-primary dark:text-paper cursor-pointer font-medium"
                      >
                        <input
                          type="checkbox"
                          checked={selectedActions.includes(opt.key)}
                          onChange={() => handleToggleAction(opt.key)}
                          className="ui-checkbox"
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3 pt-5 justify-end border-t border-border-subtle dark:border-charcoal-border">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="btn-runa-secondary px-5 py-2.5 text-[11px] font-semibold tracking-[0.12em] uppercase"
                  >
                    CANCELAR
                  </button>
                  <button
                    type="submit"
                    className="btn-runa-primary px-7 py-2.5 text-[11px] font-semibold tracking-[0.12em] uppercase"
                  >
                    SALVAR
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

        {/* Confirm Delete Dialog */}
        <ConfirmDialog
          isOpen={!!permToDelete}
          onClose={() => setPermToDelete(null)}
          onConfirm={confirmDeletePermission}
          title="EXCLUIR PERMISSÃO DO SISTEMA"
          confirmationQuestion={`Tem certeza que deseja excluir a permissão "${permToDelete?.name}"?`}
          confirmTitle="Permissão Excluída"
          confirmMsg="A permissão foi removida do sistema com sucesso."
        />
      </div>
    </div>
  );
};
