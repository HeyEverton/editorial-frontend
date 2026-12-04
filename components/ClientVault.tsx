import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Plus,
  Pencil,
  Trash2,
  Sparkles,
  Upload,
  X,
  FolderOpen,
  Check,
} from 'lucide-react';
import {
  ClientBrandKit,
  getClients,
  createClient,
  updateClient,
  deleteClient,
} from '../services/clientService';
import { ConfirmDialog } from './ConfirmDialog';
import RunaLogo from './RunaLogo';

const PRESET_DEFAULTS: Record<
  string,
  {
    label: string;
    colorBackground: string;
    colorTitle: string;
    colorText: string;
    colorCard: string;
    colorCardText: string;
    colorCardAccent: string;
    fontStyle: 'classic' | 'modern' | 'minimal';
    fontTitle: ClientBrandKit['fontTitle'];
    fontBody: ClientBrandKit['fontBody'];
    backgroundPattern: string;
  }
> = {
  classic_gold: {
    label: 'Classic Gold',
    colorBackground: '#fffaf0',
    colorTitle: '#8a6d3b',
    colorText: '#1a1a1a',
    colorCard: '#ffffff',
    colorCardText: '#1a1a1a',
    colorCardAccent: '#8a6d3b',
    fontStyle: 'classic',
    fontTitle: 'playfair',
    fontBody: 'inter',
    backgroundPattern: 'pontinhos',
  },
  dark_onyx: {
    label: 'Dark Onyx',
    colorBackground: '#0a0a0a',
    colorTitle: '#ffffff',
    colorText: '#e0e0e0',
    colorCard: '#1a1a1a',
    colorCardText: '#ffffff',
    colorCardAccent: '#3b82f6',
    fontStyle: 'modern',
    fontTitle: 'syne',
    fontBody: 'montserrat',
    backgroundPattern: 'grid',
  },
  luxury_cream: {
    label: 'Luxury Cream',
    colorBackground: '#fdfbf7',
    colorTitle: '#b8860b',
    colorText: '#2d2d2d',
    colorCard: '#ffffff',
    colorCardText: '#2d2d2d',
    colorCardAccent: '#b8860b',
    fontStyle: 'classic',
    fontTitle: 'cormorant',
    fontBody: 'montserrat',
    backgroundPattern: 'none',
  },
  minimal_sand: {
    label: 'Minimal Sand',
    colorBackground: '#f5f5dc',
    colorTitle: '#000000',
    colorText: '#2d2d2d',
    colorCard: '#ffffff',
    colorCardText: '#2d2d2d',
    colorCardAccent: '#2d2d2d',
    fontStyle: 'minimal',
    fontTitle: 'inter',
    fontBody: 'inter',
    backgroundPattern: 'none',
  },
  modern_obsidian: {
    label: 'Modern Obsidian',
    colorBackground: '#1c1c1c',
    colorTitle: '#ffffff',
    colorText: '#f3f4f6',
    colorCard: 'rgba(255,255,255,0.03)',
    colorCardText: '#ffffff',
    colorCardAccent: '#3b82f6',
    fontStyle: 'modern',
    fontTitle: 'syne',
    fontBody: 'inter',
    backgroundPattern: 'grid',
  },
  standard: {
    label: 'Standard Editorial',
    colorBackground: '#ffffff',
    colorTitle: '#000000',
    colorText: '#1a1a1a',
    colorCard: '#f9f9f9',
    colorCardText: '#1a1a1a',
    colorCardAccent: '#003366',
    fontStyle: 'classic',
    fontTitle: 'playfair',
    fontBody: 'inter',
    backgroundPattern: 'none',
  },
};

const EMPTY_CLIENT: Partial<ClientBrandKit> = {
  name: '',
  niche: '',
  targetAudience: '',
  pains: '',
  desires: '',
  toneOfVoice: '',
  differential: '',
  preset: 'classic_gold',
  ...PRESET_DEFAULTS.classic_gold,
  watermarkImage: '',
  watermarkOpacity: 0.12,
  watermarkGrayscale: true,
  socialMediaSignature: '',
  designerSignature: '',
  agencySignature: '',
  companyName: '',
  notes: '',
};

const ClientVault: React.FC = () => {
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientBrandKit[]>([]);
  const [limits, setLimits] = useState<{ maxClients: number; currentCount: number; planName: string }>({
    maxClients: 1,
    currentCount: 0,
    planName: 'Degustação',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<ClientBrandKit>>(EMPTY_CLIENT);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClientBrandKit | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchClients = async () => {
    try {
      setLoading(true);
      const data = await getClients();
      setClients(data.clients || []);
      if (data.limits) setLimits(data.limits);
    } catch (err: any) {
      showToast(err?.message || 'Erro ao carregar clientes', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_CLIENT });
    setModalOpen(true);
  };

  const openEditModal = (client: ClientBrandKit) => {
    setEditingId(client.id);
    setForm({ ...client });
    setModalOpen(true);
  };

  const applyPresetToForm = (presetKey: string) => {
    const preset = PRESET_DEFAULTS[presetKey];
    if (!preset) return;
    setForm((prev) => ({
      ...prev,
      preset: presetKey,
      colorBackground: preset.colorBackground,
      colorTitle: preset.colorTitle,
      colorText: preset.colorText,
      colorCard: preset.colorCard,
      colorCardText: preset.colorCardText,
      colorCardAccent: preset.colorCardAccent,
      fontStyle: preset.fontStyle,
      fontTitle: preset.fontTitle,
      fontBody: preset.fontBody,
      backgroundPattern: preset.backgroundPattern,
    }));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      showToast('A imagem deve ter no máximo 1.5 MB.', 'error');
      return;
    }
    if (!file.type.startsWith('image/')) {
      showToast('Selecione uma imagem válida (PNG, JPG, WebP ou SVG).', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, watermarkImage: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name?.trim()) {
      showToast('Informe o nome do cliente.', 'error');
      return;
    }

    try {
      setSaving(true);
      if (editingId) {
        await updateClient(editingId, form);
        showToast('Brand Kit atualizado com sucesso.');
      } else {
        await createClient(form);
        showToast('Cliente salvo no Cofre com sucesso.');
      }
      setModalOpen(false);
      await fetchClients();
    } catch (err: any) {
      showToast(err?.message || 'Erro ao salvar cliente.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteClient(deleteTarget.id);
      setDeleteTarget(null);
      showToast('Cliente removido do Cofre.');
      await fetchClients();
    } catch (err: any) {
      showToast(err?.message || 'Erro ao remover cliente.', 'error');
    }
  };

  const limitReached = limits.maxClients !== -1 && limits.currentCount >= limits.maxClients;

  return (
    <div className="p-6 sm:p-10 max-w-6xl mx-auto space-y-8 page-unfold">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-[10px] border-[1.5px] font-sans text-xs font-semibold shadow-ink-md flex items-center gap-2.5 ${
            toast.type === 'error'
              ? 'bg-semantic-danger-bg text-semantic-danger border-semantic-danger'
              : 'bg-ink-primary text-paper border-ink-primary dark:bg-paper dark:text-ink-primary dark:border-paper'
          }`}
        >
          <Check size={14} />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b-[1.5px] border-border-subtle dark:border-charcoal-border pb-7">
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-ink-muted dark:text-paper/50">
            <Briefcase size={13} />
            <span>COFRE DE CLIENTES · BRAND KITS PERSISTENTES</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink-primary dark:text-paper tracking-tight">
            Identidade pronta em um clique.
          </h1>
          <p className="font-sans text-sm text-ink-secondary dark:text-paper/65 max-w-2xl leading-relaxed">
            Salve o DNA estratégico, paleta, tipografia, marca d'água e assinaturas de cada cliente para gerar novos meses de planejamento sem recomeçar do zero.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-[10px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-subtle/70 dark:bg-charcoal-surface font-mono text-[11px] text-ink-secondary dark:text-paper/75">
            {limits.maxClients === -1
              ? `${limits.currentCount} clientes · Ilimitado (${limits.planName})`
              : `${limits.currentCount} / ${limits.maxClients} clientes (${limits.planName})`}
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="btn-runa-primary px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus size={15} />
            <span>Novo Cliente</span>
          </button>
        </div>
      </div>

      {limitReached && (
        <div className="p-4 rounded-[12px] border-[1.5px] border-semantic-warning/50 bg-semantic-warning-bg/70 dark:bg-semantic-warning/15 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium text-semantic-warning dark:text-[#E5A758]">
            Você atingiu o limite de {limits.maxClients} cliente(s) do plano <strong>{limits.planName}</strong>. Faça upgrade para o plano Estrategista (15 clientes) ou Boutique (ilimitado).
          </p>
          <button
            type="button"
            onClick={() => navigate('/#planos')}
            className="btn-runa-secondary px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.14em] cursor-pointer"
          >
            Ver Planos
          </button>
        </div>
      )}

      {/* Grid de Clientes */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-56 rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated/60 dark:bg-charcoal-surface animate-pulse"
            />
          ))}
        </div>
      ) : clients.length === 0 ? (
        <div className="rounded-[16px] border-[1.5px] border-dashed border-border-input dark:border-charcoal-border bg-paper-elevated/70 dark:bg-charcoal-surface/60 p-12 text-center space-y-5 relative overflow-hidden">
          <div className="mx-auto w-14 h-14 rounded-[12px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg flex items-center justify-center opacity-80">
            <RunaLogo variant="icon" size={28} />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="font-display text-2xl font-semibold text-ink-primary dark:text-paper">
              Seu Cofre ainda está vazio
            </h2>
            <p className="text-sm text-ink-secondary dark:text-paper/65">
              Cadastre seu primeiro cliente com nicho, tom de voz, paleta e assinaturas para carregar tudo no Estúdio em um clique.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="btn-runa-primary px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus size={15} />
            <span>Cadastrar Primeiro Cliente</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {clients.map((client) => (
            <div
              key={client.id}
              className="rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface p-6 flex flex-col justify-between gap-5 shadow-card dark:shadow-none ui-card-hover"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted dark:text-paper/50 block truncate">
                      {client.niche || 'Nicho não informado'}
                    </span>
                    <h3 className="font-display text-xl font-bold text-ink-primary dark:text-paper truncate mt-0.5">
                      {client.name}
                    </h3>
                  </div>

                  {/* Swatches de paleta do cliente */}
                  <div className="flex items-center gap-1 shrink-0">
                    {[client.colorBackground, client.colorTitle, client.colorCardAccent].map(
                      (color, idx) => (
                        <span
                          key={idx}
                          className="w-5 h-5 rounded-[6px] border border-black/15"
                          style={{ backgroundColor: color }}
                          title={color}
                        />
                      )
                    )}
                  </div>
                </div>

                {client.toneOfVoice && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-paper-subtle dark:bg-charcoal-hover font-mono text-[10px] text-ink-secondary dark:text-paper/75">
                    <span>Tom: {client.toneOfVoice}</span>
                  </div>
                )}

                {client.targetAudience && (
                  <p className="text-xs text-ink-secondary dark:text-paper/65 line-clamp-2 leading-relaxed">
                    {client.targetAudience}
                  </p>
                )}

                <div className="flex items-center justify-between text-[11px] font-mono text-ink-muted dark:text-paper/50 pt-2 border-t border-border-subtle/70 dark:border-charcoal-border">
                  <span className="inline-flex items-center gap-1.5">
                    <FolderOpen size={12} />
                    {client._count?.projects ?? 0} projeto(s)
                  </span>
                  <span className="uppercase">{client.preset.replace('_', ' ')}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => navigate(`/elite/criar?clientId=${client.id}`)}
                  className="btn-runa-primary flex-1 py-2.5 px-3 text-[10px] font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles size={13} />
                  <span>Usar no Estúdio</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(client)}
                  className="p-2.5 rounded-[10px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg text-ink-primary dark:text-paper hover:border-ink-primary dark:hover:border-paper transition-colors cursor-pointer"
                  title="Editar Brand Kit"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(client)}
                  className="p-2.5 rounded-[10px] border-[1.5px] border-semantic-danger/35 text-semantic-danger bg-semantic-danger-bg/50 dark:bg-semantic-danger/15 hover:bg-semantic-danger hover:text-paper transition-colors cursor-pointer"
                  title="Excluir Cliente"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Criar / Editar Brand Kit via Portal (acima de Sidebar e transformações) */}
      {modalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] bg-[#1A1817]/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setModalOpen(false);
            }}
          >
            <form
              onSubmit={handleSave}
              className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-[16px] border-[1.5px] border-ink-primary dark:border-paper bg-paper-elevated dark:bg-charcoal-surface shadow-ink-lg overflow-hidden"
            >
              {/* Cabeçalho Fixo */}
              <div className="shrink-0 px-6 sm:px-8 py-5 border-b-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-subtle/50 dark:bg-charcoal-bg/70 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted dark:text-paper/50 block">
                    BRAND KIT DO CLIENTE
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-primary dark:text-paper leading-tight mt-0.5 truncate">
                    {editingId ? 'Editar Cliente no Cofre' : 'Novo Cliente no Cofre'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-2.5 rounded-[10px] border border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface text-ink-secondary dark:text-paper/75 hover:border-ink-primary dark:hover:border-paper hover:text-ink-primary dark:hover:text-paper transition-colors cursor-pointer shrink-0"
                  aria-label="Fechar modal"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Corpo Rolável */}
              <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-7">
                {/* Bloco 1: DNA Estratégico */}
                <div className="p-5 sm:p-6 rounded-[14px] bg-paper/80 dark:bg-charcoal-bg/60 border-[1.5px] border-border-subtle dark:border-charcoal-border space-y-4">
                  <div className="flex items-center justify-between border-b border-border-subtle/80 dark:border-charcoal-border pb-2.5">
                    <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-primary dark:text-paper">
                      01 · DNA ESTRATÉGICO
                    </h3>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-ink-muted dark:text-paper/45">
                      Preenchido 1 vez · Reutilizado todo mês
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                        Nome do Cliente / Marca *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.name || ''}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Ex: Clínica Aurum Dermatologia"
                        className="ui-input w-full px-3.5 py-2.5 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                        Nicho de Atuação
                      </label>
                      <input
                        type="text"
                        value={form.niche || ''}
                        onChange={(e) => setForm({ ...form, niche: e.target.value })}
                        placeholder="Ex: Harmonização facial natural"
                        className="ui-input w-full px-3.5 py-2.5 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                        Público-Alvo
                      </label>
                      <input
                        type="text"
                        value={form.targetAudience || ''}
                        onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                        placeholder="Ex: Mulheres 30-55 anos, classes A/B"
                        className="ui-input w-full px-3.5 py-2.5 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                        Tom de Voz & Estética
                      </label>
                      <input
                        type="text"
                        value={form.toneOfVoice || ''}
                        onChange={(e) => setForm({ ...form, toneOfVoice: e.target.value })}
                        placeholder="Ex: Sofisticado, sereno e científico"
                        className="ui-input w-full px-3.5 py-2.5 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                        Principais Dores do Público
                      </label>
                      <textarea
                        rows={2}
                        value={form.pains || ''}
                        onChange={(e) => setForm({ ...form, pains: e.target.value })}
                        placeholder="Ex: Medo de resultados artificiais..."
                        className="ui-input w-full px-3.5 py-2.5 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                        Desejos & Aspirações
                      </label>
                      <textarea
                        rows={2}
                        value={form.desires || ''}
                        onChange={(e) => setForm({ ...form, desires: e.target.value })}
                        placeholder="Ex: Rejuvenescimento discreto e elegância..."
                        className="ui-input w-full px-3.5 py-2.5 text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                      Diferencial / Oferta Carro-Chefe
                    </label>
                    <input
                      type="text"
                      value={form.differential || ''}
                      onChange={(e) => setForm({ ...form, differential: e.target.value })}
                      placeholder="Ex: Protocolo exclusivo de bioestimuladores"
                      className="ui-input w-full px-3.5 py-2.5 text-xs"
                    />
                  </div>
                </div>

                {/* Bloco 2: Identidade Visual Padrão */}
                <div className="p-5 sm:p-6 rounded-[14px] bg-paper/80 dark:bg-charcoal-bg/60 border-[1.5px] border-border-subtle dark:border-charcoal-border space-y-5">
                  <div className="flex items-center justify-between border-b border-border-subtle/80 dark:border-charcoal-border pb-2.5">
                    <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-primary dark:text-paper">
                      02 · IDENTIDADE VISUAL & BRANDING DO DOCUMENTO
                    </h3>
                    <div className="flex items-center gap-1.5">
                      {[form.colorBackground, form.colorTitle, form.colorCardAccent].map((c, idx) => (
                        <span
                          key={idx}
                          className="w-4 h-4 rounded-[5px] border border-black/20"
                          style={{ backgroundColor: c || '#ffffff' }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                      Preset Base do Cliente
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {Object.entries(PRESET_DEFAULTS).map(([key, preset]) => {
                        const active = form.preset === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => applyPresetToForm(key)}
                            className={`px-3 py-2.5 rounded-[10px] border-[1.5px] text-left text-[11px] font-bold uppercase tracking-[0.08em] flex items-center gap-2 transition-all cursor-pointer ${
                              active
                                ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary border-ink-primary dark:border-paper shadow-ink-sm'
                                : 'bg-paper-elevated dark:bg-charcoal-surface border-border-subtle dark:border-charcoal-border text-ink-primary dark:text-paper hover:border-ink-primary dark:hover:border-paper'
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0 flex items-center justify-center"
                              style={{ backgroundColor: preset.colorBackground }}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: preset.colorTitle }}
                              />
                            </span>
                            <span className="truncate">{preset.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Logo / Marca d'água */}
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] border-[1.5px] border-dashed border-border-input dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface text-xs font-semibold text-ink-primary dark:text-paper hover:border-ink-primary dark:hover:border-paper transition-colors">
                      <Upload size={14} />
                      <span>{form.watermarkImage ? 'Trocar Logo / Marca d’água' : 'Subir Logo / Marca d’água'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </label>
                    {form.watermarkImage && (
                      <>
                        <img
                          src={form.watermarkImage}
                          alt="Logo do cliente"
                          className="h-10 w-auto object-contain rounded-[8px] border border-border-subtle p-1.5 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, watermarkImage: '' })}
                          className="text-xs font-semibold text-semantic-danger hover:underline cursor-pointer"
                        >
                          Remover
                        </button>
                      </>
                    )}
                  </div>

                  {/* Assinatura Tripla */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                        Social Media
                      </label>
                      <input
                        type="text"
                        value={form.socialMediaSignature || ''}
                        onChange={(e) => setForm({ ...form, socialMediaSignature: e.target.value })}
                        placeholder="Nome do estrategista"
                        className="ui-input w-full px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                        Designer
                      </label>
                      <input
                        type="text"
                        value={form.designerSignature || ''}
                        onChange={(e) => setForm({ ...form, designerSignature: e.target.value })}
                        placeholder="Nome do designer"
                        className="ui-input w-full px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                        Agência / Marca
                      </label>
                      <input
                        type="text"
                        value={form.agencySignature || ''}
                        onChange={(e) => setForm({ ...form, agencySignature: e.target.value })}
                        placeholder="Nome da agência"
                        className="ui-input w-full px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Rodapé Fixo (sempre visível) */}
              <div className="shrink-0 px-6 sm:px-8 py-4 border-t-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-subtle/60 dark:bg-charcoal-bg/80 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-runa-secondary px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-runa-primary px-6 py-2.5 text-xs font-bold uppercase tracking-[0.14em] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Salvando...' : editingId ? 'Salvar Alterações' : 'Salvar no Cofre'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="REMOVER CLIENTE DO COFRE"
        confirmationQuestion={`Remover o Brand Kit de "${deleteTarget?.name || ''}"? Os projetos já criados continuarão salvos normalmente.`}
        confirmText="REMOVER CLIENTE"
        confirmTitle="Cliente Removido"
        confirmMsg="O Brand Kit foi removido do seu Cofre de Clientes."
        danger
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default ClientVault;
