import React, { useEffect, useState } from 'react';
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
  Copy,
  ExternalLink,
  MessageCircle,
  FileText,
  CalendarClock,
  Loader2,
  ArrowRight,
  Mic,
  Link2,
  Send,
} from 'lucide-react';
import {
  ClientBrandKit,
  getClients,
  createClient,
  updateClient,
  deleteClient,
  extractBrandVoiceDna,
} from './clientService';
import {
  ClientBriefing,
  BriefingType,
  listBriefings,
  createBriefingLink,
  convertBriefing,
  deleteBriefing,
} from '../briefings/briefingService';
import { sendWhatsAppManual } from '../auth/authService';
import { buildBriefingWhatsAppMessage, buildWhatsAppUrl } from '../../utils/whatsappLinks';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import RunaLogo from '../../shared/brand/RunaLogo';
import {
  RunaAvatarGroup,
  RunaButton,
  RunaCopyButton,
  RunaDialog,
  RunaToast,
} from '../../shared/ui';
import { RunaTour, RunaTourTrigger, RunaTourStep } from '../../shared/components/RunaTour';

const CLIENTS_TOUR_STEPS: RunaTourStep[] = [
  {
    target: '[data-tour="clients-new"]',
    eyebrow: 'COFRE DE CLIENTES',
    title: 'Cadastre cada marca uma única vez',
    description:
      'Crie o Brand Kit com nicho, cores, tipografia e DNA de voz. Depois basta selecionar o cliente no Estúdio para carregar tudo automaticamente.',
  },
  {
    target: '[data-tour="clients-grid"]',
    eyebrow: 'SEUS CLIENTES',
    title: 'Ações rápidas por marca',
    description:
      'Gere novos planejamentos já no tom de voz do cliente, envie links de briefing por WhatsApp ou edite o Brand Kit quando precisar.',
  },
  {
    target: '[data-tour="clients-briefings"]',
    eyebrow: 'PORTAL DE BRIEFINGS',
    title: 'Receba respostas e áudios do cliente',
    description:
      'Envie um link público de onboarding ou check-in mensal. Áudios são transcritos por IA e você converte o briefing em projeto com 1 clique.',
  },
];

const CLIENT_MODAL_TOUR_STEPS: RunaTourStep[] = [
  {
    target: '[data-tour="client-modal-dna"]',
    eyebrow: 'PASSO 01 · ESTRATÉGIA',
    title: 'DNA Estratégico da Marca',
    description:
      'Preencha nicho, público, dores e diferencial. A IA consulta esses campos em toda geração para criar pautas sob medida.',
  },
  {
    target: '[data-tour="client-modal-brand"]',
    eyebrow: 'PASSO 02 · IDENTIDADE VISUAL',
    title: 'Cores, fontes e assinaturas',
    description:
      'Defina a paleta e a marca d’água do cliente para que todos os dossiês e PDFs já nasçam com o visual da marca.',
  },
  {
    target: '[data-tour="client-modal-voice"]',
    eyebrow: 'PASSO 03 · BRAND VOICE',
    title: 'Escrita natural sem “cheiro de IA”',
    description:
      'Cole 2 ou 3 textos reais da marca e liste termos proibidos. A IA extrai o DNA de Voz para emular o ritmo autêntico do cliente.',
  },
];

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
  whatsapp: '',
  brandVoiceSamples: '',
  brandVoiceForbidden: '',
  brandVoiceDna: '',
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

interface BriefingLinkModalState {
  briefing: ClientBriefing;
  client: ClientBrandKit;
  url: string;
}

function getBriefingPreview(briefing: ClientBriefing): string {
  const transcript = (briefing.audioTranscript || '').trim();
  if (transcript) {
    return transcript;
  }
  if (briefing.responses && typeof briefing.responses === 'object') {
    const firstNonEmpty = Object.values(briefing.responses).find(
      (value) => typeof value === 'string' && value.trim().length > 0
    );
    if (firstNonEmpty) return firstNonEmpty.trim();
  }
  return '';
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  });
}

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
  const [extractingVoice, setExtractingVoice] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<ClientBrandKit>>(EMPTY_CLIENT);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClientBrandKit | null>(null);

  // Briefings & Check-ins state
  const [briefings, setBriefings] = useState<ClientBriefing[]>([]);
  const [briefingsLoading, setBriefingsLoading] = useState(true);
  const [creatingBriefingKey, setCreatingBriefingKey] = useState<string | null>(null);
  const [briefingLinkModal, setBriefingLinkModal] = useState<BriefingLinkModalState | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [convertingBriefingId, setConvertingBriefingId] = useState<string | null>(null);
  const [deleteBriefingTarget, setDeleteBriefingTarget] = useState<ClientBriefing | null>(null);
  const [clientsTourOpen, setClientsTourOpen] = useState(false);
  const [modalTourOpen, setModalTourOpen] = useState(false);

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

  const fetchBriefings = async () => {
    try {
      setBriefingsLoading(true);
      const list = await listBriefings();
      setBriefings(list || []);
    } catch (err: any) {
      showToast(err?.message || 'Erro ao carregar briefings recebidos', 'error');
    } finally {
      setBriefingsLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
    fetchBriefings();
  }, []);

  useEffect(() => {
    const anyModalOpen = modalOpen || Boolean(briefingLinkModal);
    if (!anyModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (briefingLinkModal) {
          setBriefingLinkModal(null);
        } else if (modalOpen) {
          setModalOpen(false);
        }
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen, briefingLinkModal]);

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

  const handleExtractVoiceDna = async () => {
    if (!editingId) return;
    const samplesText = (form.brandVoiceSamples || '').trim();
    const toneText = (form.toneOfVoice || '').trim();
    if (!samplesText && !toneText) {
      showToast('Informe exemplos reais de voz ou o tom de voz antes de extrair.', 'error');
      return;
    }

    try {
      setExtractingVoice(true);
      const result = await extractBrandVoiceDna(editingId, {
        brandVoiceSamples: samplesText || undefined,
        brandVoiceForbidden: (form.brandVoiceForbidden || '').trim(),
        toneOfVoice: toneText || undefined,
      });

      const extractedDna = result.brandVoiceDna || result.client?.brandVoiceDna || '';
      setForm((prev) => ({
        ...prev,
        brandVoiceDna: extractedDna,
      }));
      if (result.client) {
        setClients((prev) =>
          prev.map((c) => (c.id === result.client.id ? { ...c, ...result.client } : c))
        );
      }
      showToast('DNA de Voz extraído e salvo com sucesso.');
    } catch (err: any) {
      showToast(err?.message || err?.error || 'Não foi possível extrair o DNA de Voz.', 'error');
    } finally {
      setExtractingVoice(false);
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

  const buildPublicBriefingUrl = (token: string) => {
    return `${window.location.origin}/briefing/${token}`;
  };

  const handleCreateBriefingLink = async (client: ClientBrandKit, type: BriefingType) => {
    const key = `${client.id}:${type}`;
    try {
      setCreatingBriefingKey(key);
      const title =
        type === 'MONTHLY_CHECKIN'
          ? `Check-in Mês 2 — ${client.name}`
          : `Onboarding — ${client.name}`;
      const briefing = await createBriefingLink({
        clientId: client.id,
        type,
        title,
      });
      await fetchBriefings();
      const url = buildPublicBriefingUrl(briefing.token);
      setBriefingLinkModal({ briefing, client, url });
    } catch (err: any) {
      showToast(err?.message || 'Erro ao gerar link de briefing.', 'error');
    } finally {
      setCreatingBriefingKey(null);
    }
  };

  const handleCopyText = async (text: string, idKey: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLinkId(idKey);
      showToast('Link copiado para a área de transferência.');
      setTimeout(() => {
        setCopiedLinkId((prev) => (prev === idKey ? null : prev));
      }, 2200);
    } catch {
      showToast('Não foi possível copiar o link automaticamente.', 'error');
    }
  };

  const handleSendBriefingWhatsApp = async (
    client: Pick<ClientBrandKit, 'name' | 'whatsapp'> | null | undefined,
    type: BriefingType,
    url: string
  ) => {
    const msg = buildBriefingWhatsAppMessage({
      clientName: client?.name || null,
      type,
      url,
    });
    const phone = (client?.whatsapp || '').trim();

    if (!phone) {
      window.open(buildWhatsAppUrl('', msg), '_blank', 'noopener,noreferrer');
      showToast('WhatsApp aberto com a mensagem pronta para escolher o contato.');
      return;
    }

    try {
      setSendingWhatsApp(true);
      const res = await sendWhatsAppManual(phone, msg);
      if (res.sent && res.provider === 'evolution') {
        showToast(`Link enviado no WhatsApp para ${client?.name || phone}.`);
        return;
      }

      const fallbackUrl = res.link || buildWhatsAppUrl(phone, msg);
      window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
      showToast('WhatsApp aberto com a mensagem pronta para disparo em 1 clique.');
    } catch {
      window.open(buildWhatsAppUrl(phone, msg), '_blank', 'noopener,noreferrer');
      showToast('WhatsApp aberto com a mensagem pronta para disparo em 1 clique.');
    } finally {
      setSendingWhatsApp(false);
    }
  };

  const handleConvertBriefing = async (briefing: ClientBriefing) => {
    try {
      setConvertingBriefingId(briefing.id);
      const result = await convertBriefing(briefing.id, briefing.type === 'ONBOARDING');
      const payloadToStore = {
        ...briefing,
        ...(result?.briefing || {}),
        ...(result?.strategicContext ? { strategicContext: result.strategicContext } : {}),
      };
      sessionStorage.setItem('runa_pending_briefing', JSON.stringify(payloadToStore));
      const targetQuery = briefing.clientId ? `?clientId=${briefing.clientId}` : '';
      navigate(`/elite/criar${targetQuery}`);
    } catch (err: any) {
      showToast(err?.message || 'Erro ao converter briefing em arquitetura.', 'error');
    } finally {
      setConvertingBriefingId(null);
    }
  };

  const handleConfirmDeleteBriefing = async () => {
    if (!deleteBriefingTarget) return;
    try {
      await deleteBriefing(deleteBriefingTarget.id);
      setDeleteBriefingTarget(null);
      showToast('Briefing removido com sucesso.');
      await fetchBriefings();
    } catch (err: any) {
      showToast(err?.message || 'Erro ao remover briefing.', 'error');
    }
  };

  const limitReached = limits.maxClients !== -1 && limits.currentCount >= limits.maxClients;
  const canExtractVoice = Boolean(
    editingId && ((form.brandVoiceSamples || '').trim() || (form.toneOfVoice || '').trim())
  );

  const submittedCount = briefings.filter((b) => b.status === 'SUBMITTED').length;
  const pendingCount = briefings.filter((b) => b.status === 'PENDING').length;

  return (
    <div className="p-6 sm:p-10 max-w-6xl mx-auto space-y-10 page-unfold">
      {/* Toast */}
      <RunaToast
        toast={toast ? { id: `${toast.type}-${toast.message}`, message: toast.message, tone: toast.type } : null}
        onClose={() => setToast(null)}
        position="bottom-right"
      />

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
            Salve o DNA estratégico, banco de voz, paleta, tipografia, marca d'água e assinaturas de cada cliente para gerar novos meses de planejamento sem recomeçar do zero.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {clients.length > 0 && (
            <RunaAvatarGroup
              size="sm"
              maxVisible={5}
              items={clients.map((c) => ({
                id: c.id,
                name: c.name,
                subtitle: c.niche || 'Brand Kit',
                imageUrl: c.watermarkImage || null,
                color: c.colorTitle || c.colorBackground || '#1A1817',
                onClick: () => openEditModal(c),
              }))}
            />
          )}
          <div className="px-3.5 py-2 rounded-[10px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-subtle/70 dark:bg-charcoal-surface font-mono text-[11px] text-ink-secondary dark:text-paper/75">
            {limits.maxClients === -1
              ? `${limits.currentCount} clientes · Ilimitado (${limits.planName})`
              : `${limits.currentCount} / ${limits.maxClients} clientes (${limits.planName})`}
          </div>
          <RunaTourTrigger onClick={() => setClientsTourOpen(true)} />
          <div data-tour="clients-new">
            <RunaButton
              variant="primary"
              size="md"
              onClick={openCreateModal}
              className="uppercase tracking-[0.14em]"
            >
              <Plus size={15} />
              <span>Novo Cliente</span>
            </RunaButton>
          </div>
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
      <div data-tour="clients-grid">
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated/60 dark:bg-charcoal-surface animate-pulse"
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
          {clients.map((client) => {
            const creatingOnboarding = creatingBriefingKey === `${client.id}:ONBOARDING`;
            const creatingCheckin = creatingBriefingKey === `${client.id}:MONTHLY_CHECKIN`;

            return (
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

                  {/* Compact mono badges */}
                  {(client.toneOfVoice || client.brandVoiceDna || client.whatsapp) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {client.toneOfVoice && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-paper-subtle dark:bg-charcoal-hover font-mono text-[10px] text-ink-secondary dark:text-paper/75 max-w-full truncate">
                          Tom: {client.toneOfVoice}
                        </span>
                      )}
                      {client.brandVoiceDna && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] border border-ink-primary/25 dark:border-paper/25 bg-paper dark:bg-charcoal-bg font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-ink-primary dark:text-paper">
                          <Mic size={10} />
                          <span>DNA DE VOZ</span>
                        </span>
                      )}
                      {client.whatsapp && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] border border-semantic-success/35 bg-semantic-success-bg/70 dark:bg-semantic-success/15 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-semantic-success dark:text-[#78CCA0]">
                          <MessageCircle size={10} />
                          <span>WHATSAPP</span>
                        </span>
                      )}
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
                    <span className="uppercase">{(client.preset || 'classic_gold').replace('_', ' ')}</span>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-2">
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

                  {/* Ações de Briefing e Check-in */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={Boolean(creatingBriefingKey)}
                      onClick={() => handleCreateBriefingLink(client, 'ONBOARDING')}
                      className="px-2.5 py-2 rounded-[9px] border border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg text-ink-secondary dark:text-paper/80 hover:border-ink-primary dark:hover:border-paper hover:text-ink-primary dark:hover:text-paper transition-colors font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {creatingOnboarding ? (
                        <Loader2 size={11} className="animate-spin" />
                      ) : (
                        <FileText size={11} />
                      )}
                      <span>Link Onboarding</span>
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(creatingBriefingKey)}
                      onClick={() => handleCreateBriefingLink(client, 'MONTHLY_CHECKIN')}
                      className="px-2.5 py-2 rounded-[9px] border border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg text-ink-secondary dark:text-paper/80 hover:border-ink-primary dark:hover:border-paper hover:text-ink-primary dark:hover:text-paper transition-colors font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {creatingCheckin ? (
                        <Loader2 size={11} className="animate-spin" />
                      ) : (
                        <CalendarClock size={11} />
                      )}
                      <span>Check-in Mês 2</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>

      {/* Seção: Briefings & Check-ins Recebidos */}
      <section data-tour="clients-briefings" className="pt-4 border-t-[1.5px] border-border-subtle dark:border-charcoal-border space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-ink-muted dark:text-paper/50">
              <Link2 size={12} />
              <span>PORTAL DE BRIEFING INTELIGENTE</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink-primary dark:text-paper tracking-tight">
              Briefings & Check-ins Recebidos
            </h2>
            <p className="text-xs text-ink-secondary dark:text-paper/65 max-w-2xl leading-relaxed">
              Acompanhe os links enviados aos clientes e converta respostas e transcrições de áudio diretamente em novos planejamentos no Estúdio.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 font-mono text-[10px]">
            <span className="px-3 py-1.5 rounded-[8px] border border-border-subtle dark:border-charcoal-border bg-paper-subtle/70 dark:bg-charcoal-surface text-ink-secondary dark:text-paper/75">
              {submittedCount} respondido(s)
            </span>
            <span className="px-3 py-1.5 rounded-[8px] border border-border-subtle dark:border-charcoal-border bg-paper-subtle/70 dark:bg-charcoal-surface text-ink-muted dark:text-paper/55">
              {pendingCount} aguardando
            </span>
          </div>
        </div>

        {briefingsLoading ? (
          <div className="space-y-3">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-24 rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated/60 dark:bg-charcoal-surface animate-pulse"
              />
            ))}
          </div>
        ) : briefings.length === 0 ? (
          <div className="rounded-[14px] border-[1.5px] border-dashed border-border-subtle dark:border-charcoal-border bg-paper-elevated/50 dark:bg-charcoal-surface/40 p-8 text-center space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted dark:text-paper/50">
              NENHUM BRIEFING ENVIADO AINDA
            </p>
            <p className="text-xs text-ink-secondary dark:text-paper/65 max-w-md mx-auto">
              Gere um link de Onboarding ou Check-in Mês 2 em qualquer card de cliente acima para coletar respostas por texto ou áudio.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {briefings.map((briefing) => {
              const publicUrl = buildPublicBriefingUrl(briefing.token);
              const previewText = getBriefingPreview(briefing);
              const linkedClient =
                clients.find((c) => c.id === briefing.clientId) || null;
              const displayClientName =
                briefing.client?.name || linkedClient?.name || briefing.title || 'Cliente';

              const statusMeta =
                briefing.status === 'SUBMITTED'
                  ? {
                      label: 'RESPONDIDO',
                      className:
                        'bg-semantic-success-bg text-semantic-success border-semantic-success/35 dark:bg-semantic-success/20 dark:text-[#78CCA0] dark:border-semantic-success/40',
                    }
                  : briefing.status === 'CONVERTED'
                  ? {
                      label: 'CONVERTIDO',
                      className:
                        'bg-paper-subtle text-ink-primary border-ink-primary/25 dark:bg-charcoal-hover dark:text-paper dark:border-paper/25',
                    }
                  : {
                      label: 'AGUARDANDO CLIENTE',
                      className:
                        'bg-semantic-warning-bg/80 text-semantic-warning border-semantic-warning/35 dark:bg-semantic-warning/15 dark:text-[#E5A758] dark:border-semantic-warning/40',
                    };

              const typeLabel =
                briefing.type === 'MONTHLY_CHECKIN' ? 'CHECK-IN MÊS 2' : 'ONBOARDING';

              const isCopied = copiedLinkId === briefing.id;
              const isConverting = convertingBriefingId === briefing.id;

              return (
                <div
                  key={briefing.id}
                  className="rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-card dark:shadow-none"
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-[6px] border font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-[6px] border border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ink-secondary dark:text-paper/75">
                        {typeLabel}
                      </span>
                      <span className="font-mono text-[10px] text-ink-muted dark:text-paper/45">
                        {formatShortDate(briefing.submittedAt || briefing.createdAt)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="font-display text-lg font-bold text-ink-primary dark:text-paper truncate">
                        {displayClientName}
                      </h3>
                      {briefing.submittedByName && (
                        <span className="font-mono text-[10px] text-ink-muted dark:text-paper/55">
                          Enviado por {briefing.submittedByName}
                        </span>
                      )}
                    </div>

                    {previewText ? (
                      <p className="text-xs text-ink-secondary dark:text-paper/70 line-clamp-2 leading-relaxed">
                        {briefing.audioTranscript ? 'Transcrição: ' : ''}
                        {previewText}
                      </p>
                    ) : (
                      <p className="text-xs text-ink-muted dark:text-paper/45 italic">
                        Link ativo aguardando preenchimento do cliente.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {briefing.status === 'SUBMITTED' && (
                      <button
                        type="button"
                        disabled={isConverting}
                        onClick={() => handleConvertBriefing(briefing)}
                        className="btn-runa-primary px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        {isConverting ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <ArrowRight size={13} />
                        )}
                        <span>{isConverting ? 'Convertendo...' : 'Transformar em Arquitetura'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCopyText(publicUrl, briefing.id)}
                      className="btn-runa-secondary px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {isCopied ? <Check size={12} /> : <Copy size={12} />}
                      <span>{isCopied ? 'Copiado' : 'Copiar Link'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteBriefingTarget(briefing)}
                      className="p-2.5 rounded-[10px] border-[1.5px] border-semantic-danger/35 text-semantic-danger bg-semantic-danger-bg/50 dark:bg-semantic-danger/15 hover:bg-semantic-danger hover:text-paper transition-colors cursor-pointer"
                      title="Excluir Briefing"
                      aria-label="Excluir Briefing"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal Criar / Editar Brand Kit via RunaDialog (Animate UI + Radix Portal) */}
      <RunaDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        eyebrow="BRAND KIT DO CLIENTE"
        title={editingId ? 'Editar Cliente no Cofre' : 'Novo Cliente no Cofre'}
        maxWidthClass="max-w-3xl"
        bodyClassName="p-0"
      >
        <form onSubmit={handleSave} className="flex flex-col">
          {/* Corpo */}
          <div className="px-6 sm:px-8 py-6 space-y-7">
                {/* Bloco 1: DNA Estratégico */}
                <div data-tour="client-modal-dna" className="p-5 sm:p-6 rounded-[14px] bg-paper/80 dark:bg-charcoal-bg/60 border-[1.5px] border-border-subtle dark:border-charcoal-border space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-border-subtle/80 dark:border-charcoal-border pb-2.5">
                    <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-primary dark:text-paper">
                      01 · DNA ESTRATÉGICO
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[9px] uppercase tracking-wider text-ink-muted dark:text-paper/45 hidden sm:inline">
                        Preenchido 1 vez · Reutilizado todo mês
                      </span>
                      <RunaTourTrigger onClick={() => setModalTourOpen(true)} label="Guia" />
                    </div>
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                        WhatsApp do Cliente
                      </label>
                      <input
                        type="tel"
                        value={form.whatsapp || ''}
                        onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                        placeholder="Ex: 11999998888"
                        className="ui-input w-full px-3.5 py-2.5 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Bloco 2: Identidade Visual Padrão */}
                <div data-tour="client-modal-brand" className="p-5 sm:p-6 rounded-[14px] bg-paper/80 dark:bg-charcoal-bg/60 border-[1.5px] border-border-subtle dark:border-charcoal-border space-y-5">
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

                {/* Bloco 3: Banco de Voz Real da Marca (Brand Voice RAG) */}
                <div data-tour="client-modal-voice" className="p-5 sm:p-6 rounded-[14px] bg-paper/80 dark:bg-charcoal-bg/60 border-[1.5px] border-border-subtle dark:border-charcoal-border space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle/80 dark:border-charcoal-border pb-2.5">
                    <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-primary dark:text-paper">
                      03 · BANCO DE VOZ REAL DA MARCA (BRAND VOICE RAG)
                    </h3>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-ink-muted dark:text-paper/45">
                      Zero cheiro de IA
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                      Exemplos reais de voz (cole 3 legendas campeãs, trechos do site ou transcrições de entrevista)
                    </label>
                    <textarea
                      rows={4}
                      value={form.brandVoiceSamples || ''}
                      onChange={(e) => setForm({ ...form, brandVoiceSamples: e.target.value })}
                      placeholder="Cole aqui textos reais escritos pela marca ou pelo fundador para a IA mapear cadência, vocabulário e ritmo..."
                      className="ui-input w-full px-3.5 py-2.5 text-xs leading-relaxed"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                      Palavras e clichês proibidos (ex: arrasta pra cima, no mundo atual, transforme sua vida)
                    </label>
                    <input
                      type="text"
                      value={form.brandVoiceForbidden || ''}
                      onChange={(e) => setForm({ ...form, brandVoiceForbidden: e.target.value })}
                      placeholder="Ex: arrasta pra cima, no mundo atual, transforme sua vida, segredo revelado"
                      className="ui-input w-full px-3.5 py-2.5 text-xs"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {editingId ? (
                      <button
                        type="button"
                        disabled={!canExtractVoice || extractingVoice}
                        onClick={handleExtractVoiceDna}
                        className="btn-runa-primary px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                      >
                        {extractingVoice ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Sparkles size={13} />
                        )}
                        <span>
                          {extractingVoice ? 'Extraindo DNA de Voz...' : 'Extrair DNA de Voz com IA'}
                        </span>
                      </button>
                    ) : (
                      <p className="text-xs text-ink-muted dark:text-paper/55 italic">
                        Salve o cliente primeiro para extrair o DNA automaticamente com IA.
                      </p>
                    )}

                    {form.brandVoiceDna && (
                      <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-semantic-success dark:text-[#78CCA0]">
                        DNA ATIVO NAS GERAÇÕES
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70">
                      DNA de Linguagem extraído (injetado automaticamente em todas as gerações)
                    </label>
                    <textarea
                      rows={5}
                      value={form.brandVoiceDna || ''}
                      onChange={(e) => setForm({ ...form, brandVoiceDna: e.target.value })}
                      placeholder="Após extrair com IA (ou escrever manualmente), este guia linguístico será injetado automaticamente em todo planejamento gerado para este cliente."
                      className="ui-input w-full px-3.5 py-2.5 text-xs font-mono leading-relaxed"
                    />
                  </div>
                </div>
              </div>

              {/* Rodapé */}
              <div className="sticky bottom-0 px-6 sm:px-8 py-4 border-t-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg/95 backdrop-blur-sm flex items-center justify-end gap-3">
                <RunaButton
                  variant="secondary"
                  size="md"
                  onClick={() => setModalOpen(false)}
                  className="uppercase tracking-[0.12em]"
                >
                  Cancelar
                </RunaButton>
                <RunaButton
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={saving}
                  className="uppercase tracking-[0.14em]"
                >
                  {saving ? 'Salvando...' : editingId ? 'Salvar Alterações' : 'Salvar no Cofre'}
                </RunaButton>
              </div>
            </form>
      </RunaDialog>

      {/* Modal de Link de Briefing / Check-in Gerado via RunaDialog */}
      <RunaDialog
        open={Boolean(briefingLinkModal)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setBriefingLinkModal(null);
        }}
        eyebrow={
          briefingLinkModal?.briefing.type === 'MONTHLY_CHECKIN'
            ? 'CHECK-IN MÊS 2 · LINK PRONTO'
            : 'ONBOARDING · LINK PRONTO'
        }
        title={briefingLinkModal?.client.name || ''}
        maxWidthClass="max-w-lg"
      >
        {briefingLinkModal && (
              <div className="space-y-5">
                <p className="text-xs text-ink-secondary dark:text-paper/70 leading-relaxed">
                  Envie este link exclusivo para o cliente responder por texto ou gravar um áudio direto no navegador, sem precisar criar conta.
                </p>

                <div className="space-y-1.5">
                  <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted dark:text-paper/50">
                    URL DO PORTAL DE BRIEFING
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={briefingLinkModal.url}
                    onFocus={(e) => e.currentTarget.select()}
                    className="ui-input w-full px-3.5 py-2.5 text-xs font-mono"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <RunaCopyButton
                    content={briefingLinkModal.url}
                    label="Copiar Link"
                    copiedLabel="Link Copiado"
                    variant="secondary"
                    size="sm"
                    onCopiedChange={(copied) => {
                      if (copied) {
                        setCopiedLinkId('modal-link');
                        showToast('Link copiado para a área de transferência.');
                      }
                    }}
                    className="uppercase tracking-[0.14em] text-[10px]"
                  />

                  <a
                    href={briefingLinkModal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-runa-secondary py-2 px-4 text-[10px] font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 rounded-[10px]"
                  >
                    <ExternalLink size={13} />
                    <span>Abrir Link</span>
                  </a>
                </div>

                <RunaButton
                  variant="primary"
                  size="md"
                  disabled={sendingWhatsApp}
                  onClick={() =>
                    handleSendBriefingWhatsApp(
                      briefingLinkModal.client,
                      briefingLinkModal.briefing.type,
                      briefingLinkModal.url
                    )
                  }
                  className="w-full uppercase tracking-[0.14em] text-[11px]"
                >
                  {sendingWhatsApp ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Send size={14} />
                  )}
                  <span>
                    {sendingWhatsApp
                      ? 'Enviando no WhatsApp...'
                      : briefingLinkModal.client.whatsapp
                      ? 'Enviar no WhatsApp'
                      : 'Enviar no WhatsApp (selecionar contato)'}
                  </span>
                </RunaButton>
              </div>
        )}
      </RunaDialog>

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

      <ConfirmDialog
        isOpen={Boolean(deleteBriefingTarget)}
        title="EXCLUIR BRIEFING"
        confirmationQuestion={`Excluir permanentemente o link e respostas de "${deleteBriefingTarget?.client?.name || deleteBriefingTarget?.title || 'este briefing'}"?`}
        confirmText="EXCLUIR BRIEFING"
        confirmTitle="Briefing Excluído"
        confirmMsg="O registro de briefing foi removido com sucesso."
        danger
        onConfirm={handleConfirmDeleteBriefing}
        onClose={() => setDeleteBriefingTarget(null)}
      />
      <RunaTour
        tourId="clients"
        steps={CLIENTS_TOUR_STEPS}
        ready={!loading && !modalOpen}
        open={clientsTourOpen}
        onOpenChange={setClientsTourOpen}
      />

      <RunaTour
        tourId="client-modal"
        steps={CLIENT_MODAL_TOUR_STEPS}
        ready={modalOpen}
        open={modalTourOpen}
        onOpenChange={setModalTourOpen}
      />
    </div>
  );
};

export default ClientVault;
