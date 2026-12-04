import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface PermissionItem {
  id: string;
  name: string;
  subject: string;
  availableActions: string[];
}

interface RoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (roleData: { id?: string; name: string; description: string; permissions: { permissionId: string; actions: string[] }[] }) => Promise<void>;
  roleToEdit?: any;
  availablePermissions: PermissionItem[];
}

export const RoleModal: React.FC<RoleModalProps> = ({
  isOpen,
  onClose,
  onSave,
  roleToEdit,
  availablePermissions,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<Record<string, string[]>>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (roleToEdit) {
      setName(roleToEdit.name || '');
      setDescription(roleToEdit.description || '');

      const initialMap: Record<string, string[]> = {};
      if (Array.isArray(roleToEdit.permissions)) {
        roleToEdit.permissions.forEach((p: any) => {
          initialMap[p.permissionId] = Array.isArray(p.actions) ? p.actions : [];
        });
      }
      setSelectedPermissions(initialMap);
    } else {
      setName('');
      setDescription('');
      setSelectedPermissions({});
    }
  }, [roleToEdit, isOpen]);

  if (!isOpen) return null;

  const toggleAction = (permissionId: string, action: string) => {
    setSelectedPermissions((prev) => {
      const currentActions = prev[permissionId] || [];
      const updated = currentActions.includes(action)
        ? currentActions.filter((a) => a !== action)
        : [...currentActions, action];

      return {
        ...prev,
        [permissionId]: updated,
      };
    });
  };

  const isActionSelected = (permissionId: string, action: string) => {
    return (selectedPermissions[permissionId] || []).includes(action);
  };

  const handleSelectAll = (checked: boolean) => {
    if (!checked) {
      setSelectedPermissions({});
      return;
    }

    const allMap: Record<string, string[]> = {};
    availablePermissions.forEach((p) => {
      allMap[p.id] = [...(p.availableActions || ['read', 'list', 'create', 'edit', 'delete'])];
    });
    setSelectedPermissions(allMap);
  };

  const isAllSelected = () => {
    if (availablePermissions.length === 0) return false;
    return availablePermissions.every((p) => {
      const current = selectedPermissions[p.id] || [];
      return (p.availableActions || []).every((act) => current.includes(act));
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSaving(true);
    try {
      const permissionsArray = Object.entries(selectedPermissions)
        .filter(([_, actions]) => actions.length > 0)
        .map(([permissionId, actions]) => ({ permissionId, actions }));

      await onSave({
        id: roleToEdit?.id,
        name: name.trim(),
        description: description.trim(),
        permissions: permissionsArray,
      });
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-ink-primary/55 backdrop-blur-[4px] p-4 sm:p-6 font-sans animate-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-paper dark:bg-charcoal-surface border-[1.5px] border-ink-primary dark:border-paper rounded-[20px] p-7 sm:p-8 shadow-ink-lg dark:shadow-ink-lg-dark max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden relative animate-modal-content">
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
            CONFIGURAÇÃO DE ACESSO
          </span>
          <h2 className="font-display text-3xl italic font-normal text-ink-primary dark:text-paper">
            {roleToEdit ? 'Editar Perfil' : 'Criar Perfil'}
          </h2>
          <p className="text-xs text-ink-secondary dark:text-paper/65">
            Escolha as permissões associadas a este perfil.
          </p>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="py-6 overflow-y-auto flex-1 space-y-6">
          <div>
            <label className="block text-[11px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.12em] uppercase mb-2">
              NOME DO PERFIL
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Insira o nome do Perfil (ex: Gestor de Conteúdo)"
              required
              className="ui-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-4 gap-3 flex-wrap">
              <h3 className="font-display text-xl italic text-ink-primary dark:text-paper">
                Permissões do Perfil
              </h3>
              <label className="flex items-center gap-2.5 cursor-pointer font-mono text-[10px] font-semibold text-ink-secondary dark:text-paper/70 tracking-[0.14em] uppercase">
                <input
                  type="checkbox"
                  checked={isAllSelected()}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="ui-checkbox"
                />
                <span>SELECIONAR TUDO</span>
              </label>
            </div>

            {/* Matrix Table */}
            <div className="divide-y divide-border-subtle dark:divide-charcoal-border border-[1.5px] border-border-subtle dark:border-charcoal-border rounded-[12px] bg-paper-elevated dark:bg-charcoal-bg overflow-hidden">
              {availablePermissions.map((perm) => (
                <div
                  key={perm.id}
                  className="p-4 hover:bg-paper-subtle/50 dark:hover:bg-charcoal-hover/50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <span className="font-display text-base italic font-medium text-ink-primary dark:text-paper w-44 shrink-0">
                    {perm.subject}
                  </span>
                  <div className="flex flex-wrap items-center gap-4">
                    {perm.availableActions.map((action) => {
                      const selected = isActionSelected(perm.id, action);
                      return (
                        <label
                          key={action}
                          className="flex items-center gap-2 cursor-pointer text-xs text-ink-secondary dark:text-paper/75 hover:text-ink-primary dark:hover:text-paper font-medium"
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleAction(perm.id, action)}
                            className="ui-checkbox"
                          />
                          <span className="capitalize">{action}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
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
              {isSaving ? 'SALVANDO...' : 'SALVAR'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
