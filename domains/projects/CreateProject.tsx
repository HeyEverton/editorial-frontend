import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams, Link } from 'react-router-dom';
import { EditorialDocument, LayoutSettings, SessionPlan } from '../../types';
import { structureContentStream, AIWorkflowMode, AIGenerationProgress } from './geminiService';
import { 
  getProjects, 
  createProject, 
  updateProject, 
  deleteProject, 
  toggleProjectShare,
  Project as BackendProject,
  getProjectById,
  ApprovalStatus,
  SessionFeedback
} from './projectService';
import { getClients, ClientBrandKit } from '../clients/clientService';
import api, { getCurrentUser, User } from '../auth/authService';
import {
  configureProjectProposal,
  convertProposalToClient,
  ProposalPackage,
} from '../proposals/proposalService';
import { configureProjectProduction } from '../production/productionService';
import {
  BRAZILIAN_SEASONAL_DATES,
  MONTH_NAMES_PT,
  getSeasonalDatesForMonthAndNiche,
  exportEditorialToCsv,
} from '../../utils/brazilianSeasonality';
import { exportEditorialToPdf } from '../../utils/pdfExport';
import { trackStartTrial } from '../../utils/analytics';
import {
  buildWhatsAppUrl,
  buildApprovalWhatsAppMessage,
  buildReminderWhatsAppMessage,
  buildRecordingDayWhatsAppMessage,
  buildProposalWhatsAppMessage,
  buildProductionWhatsAppMessage,
} from '../../utils/whatsappLinks';
import DocumentPreview from './DocumentPreview';
import { RunaLogo } from '../../shared/brand/RunaLogo';
import { IdeaSparkLoader } from './IdeaSparkLoader';
import { SketchDotGrid } from '../../shared/brand/AtelierTextures';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import {
  RunaSelect,
  RunaCombobox,
  RunaSlider,
  RunaToast,
  RunaDisclosurePanel,
  RunaSlidingNumber,
  RunaDropdownMenu,
  RunaDropdownMenuTrigger,
  RunaDropdownMenuContent,
  RunaDropdownMenuItem,
  RunaDropdownMenuLabel,
  RunaDropdownMenuSeparator,
} from '../../shared/ui';
import BlockRefinePopover from './BlockRefinePopover';
import { RunaTour, RunaTourTrigger, RunaTourStep } from '../../shared/components/RunaTour';

const NEW_PROJECT_TOUR_STEPS: RunaTourStep[] = [
  {
    target: '[data-tour="create-flows"]',
    eyebrow: 'NOVO PROJETO',
    title: 'Escolha como prefere criar',
    description:
      'Use o Formulário Estratégico para um briefing guiado ou Texto Livre para colar uma ideia solta e deixar a IA estruturar o plano em segundos.',
  },
  {
    target: '[data-tour="create-diagnostico"]',
    eyebrow: 'FECHAR CONTRATOS',
    title: 'Diagnóstico Pré-Venda',
    description:
      'Gere um mini-dossiê executivo com 3 pautas demonstrativas para impressionar novos clientes na reunião comercial.',
  },
  {
    target: '[data-tour="create-manual"]',
    eyebrow: 'CONTROLE TOTAL',
    title: 'Criar do Zero',
    description:
      'Se preferir escrever manualmente desde o início, abra o editor direto mantendo toda a diagramação profissional do Runa.',
  },
];

const PROJECT_STUDIO_TOUR_STEPS: RunaTourStep[] = [
  {
    target: '[data-tour="studio-tabs"]',
    eyebrow: 'ESTÚDIO EDITORIAL',
    title: 'Edite conteúdo e identidade visual',
    description:
      'Alterne entre Conteúdo (títulos, sessões, roteiros e legendas) e Estilo (paleta, tipografia e presets visuais).',
  },
  {
    target: '[data-tour="studio-actions"]',
    eyebrow: 'ENTREGA AO CLIENTE',
    title: 'Aprove, apresente e produza',
    description:
      'Abra o Teleprompter, envie link de Aprovação, gere Proposta Comercial, compartilhe o Modo Produção ou exporte em PDF.',
  },
  {
    target: '[data-tour="studio-preview"]',
    eyebrow: 'EDIÇÃO CIRÚRGICA COM IA',
    title: 'Melhore qualquer bloco em segundos',
    description:
      'Clique ou use o botão direito em qualquer bloco do dossiê ao lado para reescrever só aquele trecho com IA sem perder o resto do documento.',
  },
];
import TeleprompterModal from './TeleprompterModal';
import {
  PanelLeftClose,
  PanelLeftOpen,
  Lock,
  Upload,
  Trash2,
  X,
  Briefcase,
  Share2,
  Copy,
  Film,
  Smartphone,
  Target,
  CheckCircle2,
  MessageSquareWarning,
  ExternalLink,
  RefreshCw,
  Calendar,
  Sparkles,
  Send,
  Eye,
  Clock,
  Award,
  UserPlus,
  Layers,
  Download,
  Plus,
  MessageCircle,
  MoreHorizontal,
  Save,
  Compass,
  FilePlus2,
  Loader2,
} from 'lucide-react';

const BASIC_PRESETS = new Set(['standard', 'minimal_sand', 'minimal_gray', 'classic_gold', 'luxury_cream']);

const DEFAULT_PROPOSAL_PACKAGES: ProposalPackage[] = [
  {
    name: 'Essencial',
    price: 'R$ 2.500',
    period: '/mês',
    description: 'Planejamento editorial mensal com direção estratégica, roteiros e aprovação interativa.',
    features: [
      '12 pautas estratégicas mensais (Reels, Carrosséis e Posts)',
      'Legendas persuasivas e sugestões de Stories',
      'Portal de aprovação em 1 clique sem login',
      'Alinhamento mensal de posicionamento',
    ],
    recommended: false,
  },
  {
    name: 'Full Estratégia',
    price: 'R$ 4.200',
    period: '/mês',
    description: 'Gestão editorial completa com direção criativa aprofundada, teleprompter e handoff de produção.',
    features: [
      '20 pautas estratégicas mensais sob medida',
      'Roteiros de Reels prontos para Teleprompter',
      'Sequências completas de Stories orientadas à venda',
      'Link dedicado de Modo Produção para Designer e Editor',
      'Reunião mensal de diagnóstico e otimização',
    ],
    recommended: true,
  },
];

function formatReadingSeconds(totalSeconds?: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

const html2pdf = (window as any).html2pdf;

type WorkflowStep = 'inicio' | 'entrada-guiada' | 'entrada-livre' | 'entrada-texto' | 'entrada-diagnostico' | 'studio';
type StudioTab = 'conteudo' | 'estilo';

const ELITE_COLORS = [
  { name: 'Branco Purista', hex: '#FFFFFF', dark: false },
  { name: 'Preto Absoluto', hex: '#000000', dark: true },
  { name: 'Areia do Deserto', hex: '#F5F5DC', dark: false },
  { name: 'Rosa Minimal', hex: '#FDF2F8', dark: false },
  { name: 'Verde Sereno', hex: '#E8F3E8', dark: false },
  { name: 'Azul Glacial', hex: '#E8F1F5', dark: false },
  { name: 'Cinza Executivo', hex: '#1A1A1A', dark: true },
];

const LAYOUT_PRESETS = {
  'standard': {
    colorBackground: '#ffffff',
    colorText: '#1a1a1a',
    colorTitle: '#000000',
    colorCard: '#f9f9f9',
    colorCardText: '#1a1a1a',
    colorCardAccent: '#003366',
    fontStyle: 'classic',
    fontTitle: 'playfair',
    fontBody: 'inter',
    backgroundPattern: 'none'
  },
  'classic_gold': {
    colorBackground: '#fffaf0',
    colorText: '#1a1a1a',
    colorTitle: '#8a6d3b',
    colorCard: '#ffffff',
    colorCardText: '#1a1a1a',
    colorCardAccent: '#8a6d3b',
    fontStyle: 'classic',
    fontTitle: 'playfair',
    fontBody: 'inter',
    backgroundPattern: 'pontinhos'
  },
  'dark_onyx': {
    colorBackground: '#0a0a0a',
    colorText: '#e0e0e0',
    colorTitle: '#ffffff',
    colorCard: '#1a1a1a',
    colorCardText: '#ffffff',
    colorCardAccent: '#3b82f6',
    fontStyle: 'modern',
    fontTitle: 'syne',
    fontBody: 'montserrat',
    backgroundPattern: 'grid'
  },
  'minimal_sand': {
    colorBackground: '#f5f5dc',
    colorText: '#2d2d2d',
    colorTitle: '#000000',
    colorCard: '#ffffff',
    colorCardText: '#2d2d2d',
    colorCardAccent: '#2d2d2d',
    fontStyle: 'minimal',
    fontTitle: 'inter',
    fontBody: 'inter',
    backgroundPattern: 'none'
  },
  'soft_rose': {
    colorBackground: '#fdf2f8',
    colorText: '#1f1f1f',
    colorTitle: '#9d174d',
    colorCard: '#ffffff',
    colorCardText: '#1f1f1f',
    colorCardAccent: '#9d174d',
    fontStyle: 'modern',
    fontTitle: 'playfair',
    fontBody: 'montserrat',
    backgroundPattern: 'morangos'
  },
  'deep_ocean': {
    colorBackground: '#001b3a',
    colorText: '#e8f1f5',
    colorTitle: '#ffd700',
    colorCard: 'rgba(255,255,255,0.05)',
    colorCardText: '#e8f1f5',
    colorCardAccent: '#ffd700',
    fontStyle: 'modern',
    fontTitle: 'syne',
    fontBody: 'inter',
    backgroundPattern: 'ondas'
  },
  'forest_luxury': {
    colorBackground: '#0b1d12',
    colorText: '#f5f5dc',
    colorTitle: '#ffffff',
    colorCard: 'rgba(255,255,255,0.05)',
    colorCardText: '#f5f5dc',
    colorCardAccent: '#ffffff',
    fontStyle: 'classic',
    fontTitle: 'playfair',
    fontBody: 'inter',
    backgroundPattern: 'pontinhos'
  },
  'minimal_gray': {
    colorBackground: '#f3f4f6',
    colorText: '#111827',
    colorTitle: '#000000',
    colorCard: '#ffffff',
    colorCardText: '#111827',
    colorCardAccent: '#3b82f6',
    fontStyle: 'minimal',
    fontTitle: 'inter',
    fontBody: 'inter',
    backgroundPattern: 'grid'
  },
  'peach_sunset': {
    colorBackground: '#fff1e6',
    colorText: '#432818',
    colorTitle: '#bb4d00',
    colorCard: '#ffffff',
    colorCardText: '#432818',
    colorCardAccent: '#bb4d00',
    fontStyle: 'modern',
    fontTitle: 'syne',
    fontBody: 'montserrat',
    backgroundPattern: 'morangos'
  },
  'modern_obsidian': {
    colorBackground: '#1c1c1c',
    colorText: '#f3f4f6',
    colorTitle: '#ffffff',
    colorCard: 'rgba(255,255,255,0.03)',
    colorCardText: '#ffffff',
    colorCardAccent: '#3b82f6',
    fontStyle: 'modern',
    fontTitle: 'syne',
    fontBody: 'inter',
    backgroundPattern: 'grid'
  },
  'cyber_neo': {
    colorBackground: '#000000',
    colorText: '#00ff41',
    colorTitle: '#00ff41',
    colorCard: 'rgba(0,255,65,0.05)',
    colorCardText: '#00ff41',
    colorCardAccent: '#00ff41',
    fontStyle: 'minimal',
    fontTitle: 'jetbrains',
    fontBody: 'jetbrains',
    backgroundPattern: 'grid'
  },
  'luxury_cream': {
    colorBackground: '#fdfbf7',
    colorText: '#2d2d2d',
    colorTitle: '#b8860b',
    colorCard: '#ffffff',
    colorCardText: '#2d2d2d',
    colorCardAccent: '#b8860b',
    fontStyle: 'classic',
    fontTitle: 'cormorant',
    fontBody: 'montserrat',
    backgroundPattern: 'none'
  }
};

const CreateProject: React.FC = () => {
  const [step, setStep] = useState<WorkflowStep>('inicio');
  const [studioTab, setStudioTab] = useState<StudioTab>('conteudo');
  const [input, setInput] = useState('');
  const [reference, setReference] = useState('');
  const [doc, setDoc] = useState<EditorialDocument | null>(null);
  const [loading, setLoading] = useState(false);
  const [generationProgress, setGenerationProgress] = useState<AIGenerationProgress | null>(null);
  const [newProjectTourOpen, setNewProjectTourOpen] = useState(false);
  const [studioTourOpen, setStudioTourOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingSessionIdx, setEditingSessionIdx] = useState<number | null>(null);
  const [history, setHistory] = useState<BackendProject[]>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [isDocEdited, setIsDocEdited] = useState<boolean>(false);
  const [docEditedAt, setDocEditedAt] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [pdfFormat, setPdfFormat] = useState<'a3' | 'mobile'>('a3');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Fase 1: Cofre de Clientes, Aprovação Pública, Teleprompter e Diagnóstico Pré-Venda
  const [clients, setClients] = useState<ClientBrandKit[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [teleprompterOpen, setTeleprompterOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareInfo, setShareInfo] = useState<{
    shareToken?: string | null;
    shareEnabled: boolean;
    approvalStatus: ApprovalStatus;
    sessionFeedbacks: SessionFeedback[];
  }>({
    shareToken: null,
    shareEnabled: false,
    approvalStatus: 'DRAFT',
    sessionFeedbacks: [],
  });
  const [diagnosticForm, setDiagnosticForm] = useState({
    cliente: '',
    nicho: '',
    perfilAtual: '',
    objetivoComercial: '',
    diferenciais: '',
  });

  // Fase 2: Mês 2 Inteligente, Radar Sazonal BR, Proposta Comercial, Modo Produção & WhatsApp 1-Clique
  const [previousThemes, setPreviousThemes] = useState<string[]>([]);
  const [avoidPreviousThemes, setAvoidPreviousThemes] = useState<boolean>(true);
  const [loadingPreviousThemes, setLoadingPreviousThemes] = useState<boolean>(false);

  const [seasonalMonth, setSeasonalMonth] = useState<number>(() => new Date().getMonth() + 1);
  const [selectedSeasonalIds, setSelectedSeasonalIds] = useState<string[]>([]);

  const [proposalModalOpen, setProposalModalOpen] = useState(false);
  const [proposalLoading, setProposalLoading] = useState(false);
  const [convertingClient, setConvertingClient] = useState(false);
  const [proposalInfo, setProposalInfo] = useState<{
    proposalToken?: string | null;
    proposalEnabled: boolean;
    proposalStatus: string;
    proposalPackages: ProposalPackage[];
    proposalAcceptedPackage?: string | null;
    proposalAcceptedBy?: string | null;
    proposalAcceptedAt?: string | null;
    proposalViewsCount: number;
    proposalTotalSeconds: number;
    proposalLastViewedAt?: string | null;
  }>({
    proposalToken: null,
    proposalEnabled: false,
    proposalStatus: 'DRAFT',
    proposalPackages: DEFAULT_PROPOSAL_PACKAGES,
    proposalAcceptedPackage: null,
    proposalAcceptedBy: null,
    proposalAcceptedAt: null,
    proposalViewsCount: 0,
    proposalTotalSeconds: 0,
    proposalLastViewedAt: null,
  });
  const [proposalPackagesDraft, setProposalPackagesDraft] = useState<ProposalPackage[]>(
    DEFAULT_PROPOSAL_PACKAGES
  );

  const [productionModalOpen, setProductionModalOpen] = useState(false);
  const [productionLoading, setProductionLoading] = useState(false);
  const [productionInfo, setProductionInfo] = useState<{
    productionToken?: string | null;
    productionEnabled: boolean;
  }>({
    productionToken: null,
    productionEnabled: false,
  });

  const [sendingWhatsAppKey, setSendingWhatsAppKey] = useState<string | null>(null);
  const [loadedProjectClientWhatsapp, setLoadedProjectClientWhatsapp] = useState<string | null>(null);

  // Capacidades do plano atual
  const isAdmin = Boolean(
    currentUser?.isSystemAdmin || (currentUser?.role || '').toLowerCase().includes('admin')
  );
  const planSlug = (currentUser?.plan?.slug || '').toLowerCase();
  const hasActivePlan = Boolean(
    isAdmin ||
      currentUser?.subscriptionStatus === 'ACTIVE' ||
      currentUser?.plan?.isActive
  );
  const hasA3Export = Boolean(
    isAdmin ||
      (hasActivePlan &&
        (currentUser?.plan?.hasA3Export ||
          planSlug.includes('essencial') ||
          planSlug.includes('elite') ||
          planSlug.includes('estrategista') ||
          planSlug.includes('master') ||
          planSlug.includes('agencia') ||
          planSlug.includes('boutique')))
  );
  const hasWhiteLabel = Boolean(
    isAdmin ||
      (hasActivePlan &&
        (currentUser?.plan?.hasWhiteLabel ||
          planSlug.includes('master') ||
          planSlug.includes('agencia') ||
          planSlug.includes('boutique')))
  );
  const canUseBranding = Boolean(
    isAdmin ||
      (hasActivePlan &&
        (planSlug.includes('elite') ||
          planSlug.includes('estrategista') ||
          planSlug.includes('master') ||
          planSlug.includes('agencia') ||
          planSlug.includes('boutique')))
  );
  const canUseProFeatures = canUseBranding;

  // Estados de Redimensionamento e Ocultação do Painel do Formulário/Studio
  const [panelWidth, setPanelWidth] = useState<number>(480);
  const [isPanelCollapsed, setIsPanelCollapsed] = useState<boolean>(false);
  const [isResizing, setIsResizing] = useState<boolean>(false);

  const handleMouseDownResize = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);

    const startX = e.clientX;
    const startWidth = panelWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const newWidth = Math.min(Math.max(startWidth + deltaX, 280), 680);
      setPanelWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };
  const [guidedForm, setGuidedForm] = useState({
    nicho: '',
    publico: '',
    objetivo: '',
    dores: '',
    desejos: '',
    tomVoz: '',
    diferencial: ''
  });

  const [layoutSettings, setLayoutSettings] = useState<LayoutSettings>({
    colorBackground: '#ffffff',
    colorText: '#1a1a1a',
    colorTitle: '#000000',
    colorCard: '#f9f9f9',
    colorCardText: '#1a1a1a',
    colorCardAccent: '#000000',
    fontStyle: 'classic',
    fontTitle: 'playfair',
    fontBody: 'inter',
    baseFontSize: 16,
    showCover: true,
    showArchitecture: true,
    showDays: true,
    showFooter: true,
    backgroundPattern: 'none',
    contentDensity: 'elegant',
    companyName: 'RUNA',
    designerSignature: '',
    socialMediaSignature: '',
    agencySignature: '',
    watermarkOpacity: 0.1,
    watermarkGrayscale: true,
    sessionLabelType: 'sessao',
    showObservation: true
  });

  const [searchParams] = useSearchParams();

  useEffect(() => {
    getCurrentUser()
      .then((user) => {
        setCurrentUser(user);
        if (user) {
          const admin = Boolean(
            user.isSystemAdmin || (user.role || '').toLowerCase().includes('admin')
          );
          const slug = (user.plan?.slug || '').toLowerCase();
          const active = Boolean(
            admin || user.subscriptionStatus === 'ACTIVE' || user.plan?.isActive
          );
          const canA3 = Boolean(
            admin || (active && (user.plan?.hasA3Export || slug.includes('elite') || slug.includes('master')))
          );
          if (canA3) {
            setPdfFormat('a3');
          }
        }
      })
      .catch(() => {});
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const activeClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || null,
    [clients, selectedClientId]
  );

  const activeClientWhatsapp = useMemo(
    () => ((activeClient as any)?.whatsapp as string | null | undefined) || loadedProjectClientWhatsapp || null,
    [activeClient, loadedProjectClientWhatsapp]
  );

  const activeClientHasVoiceDna = Boolean(
    (activeClient as any)?.brandVoiceDna && String((activeClient as any).brandVoiceDna).trim()
  );

  const seasonalNicheHint = guidedForm.nicho || activeClient?.niche || '';

  const seasonalDatesForMonth = useMemo(
    () => getSeasonalDatesForMonthAndNiche(seasonalMonth, seasonalNicheHint),
    [seasonalMonth, seasonalNicheHint]
  );

  const selectedSeasonalLabels = useMemo(() => {
    if (selectedSeasonalIds.length === 0) return [];
    return selectedSeasonalIds
      .map((id) => BRAZILIAN_SEASONAL_DATES.find((item) => item.id === id))
      .filter((item): item is (typeof BRAZILIAN_SEASONAL_DATES)[number] => Boolean(item))
      .map(
        (item) =>
          `${item.day} de ${MONTH_NAMES_PT[item.month - 1]} — ${item.title}: ${item.editorialAngle}`
      );
  }, [selectedSeasonalIds]);

  const toggleSeasonalDate = useCallback((id: string) => {
    setSelectedSeasonalIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  // Mês 2 Inteligente: carregar temas dos projetos anteriores do cliente selecionado
  useEffect(() => {
    if (!selectedClientId) {
      setPreviousThemes([]);
      return;
    }
    let cancelled = false;
    setLoadingPreviousThemes(true);
    api
      .get<{ themes?: string[] }>(`/clients/${encodeURIComponent(selectedClientId)}/previous-themes`)
      .then((res) => {
        if (!cancelled) {
          const list = Array.isArray(res.data?.themes) ? res.data.themes : [];
          setPreviousThemes(list);
        }
      })
      .catch(() => {
        if (!cancelled) setPreviousThemes([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingPreviousThemes(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedClientId]);

  const applyClientBrandKit = useCallback(
    (client: ClientBrandKit, options?: { silent?: boolean }) => {
      setSelectedClientId(client.id);
      setGuidedForm({
        nicho: client.niche || '',
        publico: client.targetAudience || '',
        objetivo: '',
        dores: client.pains || '',
        desejos: client.desires || '',
        tomVoz: client.toneOfVoice || '',
        diferencial: client.differential || '',
      });
      setDiagnosticForm((prev) => ({
        ...prev,
        cliente: client.name || prev.cliente,
        nicho: client.niche || prev.nicho,
        diferenciais: client.differential || prev.diferenciais,
      }));
      setLayoutSettings((prev) => ({
        ...prev,
        preset: client.preset || prev.preset,
        colorBackground: client.colorBackground || prev.colorBackground,
        colorTitle: client.colorTitle || prev.colorTitle,
        colorText: client.colorText || prev.colorText,
        colorCard: client.colorCard || prev.colorCard,
        colorCardText: client.colorCardText || prev.colorCardText,
        colorCardAccent: client.colorCardAccent || prev.colorCardAccent,
        fontStyle: client.fontStyle || prev.fontStyle,
        fontTitle: client.fontTitle || prev.fontTitle,
        fontBody: client.fontBody || prev.fontBody,
        backgroundPattern: client.backgroundPattern || prev.backgroundPattern,
        watermarkImage: client.watermarkImage || prev.watermarkImage,
        watermarkOpacity: client.watermarkOpacity ?? prev.watermarkOpacity,
        watermarkGrayscale: client.watermarkGrayscale ?? prev.watermarkGrayscale,
        socialMediaSignature: client.socialMediaSignature || prev.socialMediaSignature,
        designerSignature: client.designerSignature || prev.designerSignature,
        agencySignature: client.agencySignature || prev.agencySignature,
        companyName: client.companyName || prev.companyName,
      }));
      if (!options?.silent) {
        showToast(`Brand Kit "${client.name}" carregado.`);
      }
    },
    [showToast]
  );

  useEffect(() => {
    const fetchHistoryAndQueryProject = async () => {
      try {
        const [projects, clientsData] = await Promise.all([
          getProjects(),
          getClients().catch(() => ({ clients: [], limits: { maxClients: 1, currentCount: 0, planName: '' } })),
        ]);
        const loadedClients = clientsData.clients || [];
        setHistory(projects);
        setClients(loadedClients);

        const projectIdParam = searchParams.get('id');
        const clientIdParam = searchParams.get('clientId');

        if (projectIdParam) {
          const found = projects.find(p => String(p.id) === projectIdParam);
          if (found) {
            loadFromHistory(found);
          } else {
            const fetched = await getProjectById(projectIdParam);
            if (fetched) {
              loadFromHistory(fetched);
            }
          }
          return;
        }

        // Auto-carregar briefing pendente enviado pelo Cofre de Clientes
        const rawPendingBriefing = sessionStorage.getItem('runa_pending_briefing');
        if (rawPendingBriefing) {
          sessionStorage.removeItem('runa_pending_briefing');
          try {
            const parsed = JSON.parse(rawPendingBriefing);
            const briefing = parsed?.briefing || parsed || {};
            const targetClientId =
              parsed?.clientId || briefing?.clientId || clientIdParam || null;
            const matchedClient = targetClientId
              ? loadedClients.find((c) => c.id === targetClientId) || null
              : null;

            if (matchedClient) {
              applyClientBrandKit(matchedClient, { silent: true });
            } else if (targetClientId) {
              setSelectedClientId(targetClientId);
            }

            const responses: Record<string, string> =
              briefing?.responses || parsed?.responses || {};
            const audioTranscript: string = String(
              briefing?.audioTranscript || parsed?.audioTranscript || ''
            ).trim();
            const strategicContext = parsed?.strategicContext || {};
            const briefingType: string =
              briefing?.type || parsed?.type || 'ONBOARDING';

            if (briefingType === 'MONTHLY_CHECKIN') {
              const checkinLines = [
                'CHECK-IN MÊS 2 + TRANSCRIÇÃO DE ÁUDIO',
                responses.focusProduct
                  ? `FOCO COMERCIAL / PRODUTO DO MÊS: ${responses.focusProduct}`
                  : '',
                responses.eventsOrPromos
                  ? `EVENTOS, DATAS OU AÇÕES COMERCIAIS: ${responses.eventsOrPromos}`
                  : '',
                responses.newObjections
                  ? `NOVAS OBJEÇÕES E DÚVIDAS DO PÚBLICO: ${responses.newObjections}`
                  : '',
                responses.extraNotes
                  ? `OBSERVAÇÕES EXTRAS DO CLIENTE: ${responses.extraNotes}`
                  : '',
                audioTranscript
                  ? `TRANSCRIÇÃO DE ÁUDIO DO CLIENTE:\n${audioTranscript}`
                  : '',
              ].filter(Boolean);

              const checkinBlock = checkinLines.join('\n\n');
              const clientHeader = matchedClient
                ? [
                    `CLIENTE: ${matchedClient.name}`,
                    matchedClient.niche ? `NICHO: ${matchedClient.niche}` : '',
                    matchedClient.targetAudience
                      ? `PÚBLICO-ALVO: ${matchedClient.targetAudience}`
                      : '',
                    matchedClient.toneOfVoice
                      ? `TOM DE VOZ: ${matchedClient.toneOfVoice}`
                      : '',
                  ]
                    .filter(Boolean)
                    .join('\n')
                : '';

              setGuidedForm((prev) => ({
                ...prev,
                nicho: prev.nicho || matchedClient?.niche || '',
                publico: prev.publico || matchedClient?.targetAudience || '',
                objetivo: [prev.objetivo, checkinBlock].filter(Boolean).join('\n\n'),
              }));

              setInput(
                [clientHeader, checkinBlock].filter(Boolean).join('\n\n---\n\n')
              );
              setStep('entrada-livre');
            } else {
              const extraObjetivoParts = [
                responses.goals || responses.objetivo || strategicContext.monthlyFocus || '',
                responses.focusProduct ? `Foco principal: ${responses.focusProduct}` : '',
                audioTranscript
                  ? `CHECK-IN / TRANSCRIÇÃO DE ÁUDIO:\n${audioTranscript}`
                  : '',
              ].filter(Boolean);

              setGuidedForm({
                nicho:
                  responses.niche ||
                  responses.nicho ||
                  strategicContext.niche ||
                  matchedClient?.niche ||
                  '',
                publico:
                  responses.targetAudience ||
                  responses.publicoAlvo ||
                  strategicContext.targetAudience ||
                  matchedClient?.targetAudience ||
                  '',
                objetivo: extraObjetivoParts.join('\n\n'),
                dores:
                  responses.pains ||
                  responses.dores ||
                  strategicContext.pains ||
                  matchedClient?.pains ||
                  '',
                desejos:
                  responses.desires ||
                  responses.desejos ||
                  strategicContext.desires ||
                  matchedClient?.desires ||
                  '',
                tomVoz:
                  responses.toneOfVoice ||
                  responses.tomDeVoz ||
                  strategicContext.toneOfVoice ||
                  matchedClient?.toneOfVoice ||
                  '',
                diferencial:
                  responses.differential ||
                  responses.diferencial ||
                  strategicContext.differential ||
                  matchedClient?.differential ||
                  '',
              });

              if (responses.references) {
                setReference(responses.references);
              }
              if (audioTranscript) {
                setInput(
                  `CHECK-IN MÊS 2 + TRANSCRIÇÃO DE ÁUDIO\n\n${audioTranscript}`
                );
              }
              setStep('entrada-guiada');
            }

            showToast('Briefing do cliente carregado no Estúdio!');
            return;
          } catch (parseErr) {
            console.error('Erro ao ler briefing pendente do sessionStorage:', parseErr);
          }
        }

        if (clientIdParam) {
          const foundClient = loadedClients.find((c) => c.id === clientIdParam);
          if (foundClient) {
            applyClientBrandKit(foundClient);
            setStep('entrada-guiada');
          }
        }
      } catch (e) {
        console.error("Erro ao carregar histórico do backend", e);
      }
    };
    fetchHistoryAndQueryProject();
  }, [searchParams, applyClientBrandKit, showToast]);

  const saveToBackend = useCallback(async (
    newDoc: EditorialDocument,
    settings: LayoutSettings,
    projectIdOverride?: string | null,
    isEditedOverride?: boolean
  ) => {
    const targetId = projectIdOverride !== undefined ? projectIdOverride : currentProjectId;
    const effectiveIsEdited = isEditedOverride !== undefined ? isEditedOverride : isDocEdited;
    try {
      let savedProject: BackendProject;
      if (targetId) {
        savedProject = await updateProject(targetId, newDoc.title, newDoc, settings, selectedClientId, true);
        showToast('Projeto atualizado com sucesso');
      } else {
        savedProject = await createProject(newDoc.title, newDoc, settings, selectedClientId, effectiveIsEdited);
        setCurrentProjectId(String(savedProject.id));
        showToast('Projeto salvo com sucesso');
      }
      setIsDocEdited(Boolean(savedProject.isEdited));
      setDocEditedAt(savedProject.editedAt || null);
      setLoadedProjectClientWhatsapp(savedProject.client?.whatsapp || null);
      setShareInfo({
        shareToken: savedProject.shareToken || null,
        shareEnabled: Boolean(savedProject.shareEnabled),
        approvalStatus: savedProject.approvalStatus || 'DRAFT',
        sessionFeedbacks: savedProject.sessionFeedbacks || [],
      });
      setProposalInfo({
        proposalToken: savedProject.proposalToken || null,
        proposalEnabled: Boolean(savedProject.proposalEnabled),
        proposalStatus: savedProject.proposalStatus || 'DRAFT',
        proposalPackages:
          Array.isArray(savedProject.proposalPackages) && savedProject.proposalPackages.length > 0
            ? savedProject.proposalPackages
            : DEFAULT_PROPOSAL_PACKAGES,
        proposalAcceptedPackage: savedProject.proposalAcceptedPackage || null,
        proposalAcceptedBy: savedProject.proposalAcceptedBy || null,
        proposalAcceptedAt: savedProject.proposalAcceptedAt || null,
        proposalViewsCount: savedProject.proposalViewsCount || 0,
        proposalTotalSeconds: savedProject.proposalTotalSeconds || 0,
        proposalLastViewedAt: savedProject.proposalLastViewedAt || null,
      });
      setProductionInfo({
        productionToken: savedProject.productionToken || null,
        productionEnabled: Boolean(savedProject.productionEnabled),
      });
      
      // Refresh history
      const updatedHistory = await getProjects();
      setHistory(updatedHistory);
    } catch (e: any) {
      setError(`Erro ao salvar no backend: ${e.message}`);
    }
  }, [currentProjectId, selectedClientId, showToast, isDocEdited]);

  const [deleteConfirmState, setDeleteConfirmState] = useState<{
    isOpen: boolean;
    projectId: string | null;
    projectName: string;
  }>({ isOpen: false, projectId: null, projectName: '' });

  const handleOpenDeleteDialog = (e: React.MouseEvent, project: BackendProject) => {
    e.stopPropagation();
    setDeleteConfirmState({
      isOpen: true,
      projectId: String(project.id),
      projectName: project.name,
    });
  };

  const handleConfirmDeleteProject = async () => {
    if (!deleteConfirmState.projectId) return;
    const id = deleteConfirmState.projectId;
    try {
      await deleteProject(id);
      setHistory(prev => prev.filter(p => String(p.id) !== id));
      if (currentProjectId === id) {
        resetAll();
      }
      showToast('Projeto excluído com sucesso');
    } catch (e: any) {
      setError(`Erro ao excluir: ${e.message}`);
    }
  };

  const loadFromHistory = (project: BackendProject) => {
    setDoc(project.content.doc);
    setLayoutSettings(prev => ({
      ...prev,
      ...(project.content.settings || {}),
    }));
    setCurrentProjectId(String(project.id));
    setIsDocEdited(Boolean(project.isEdited));
    setDocEditedAt(project.editedAt || null);
    setSelectedClientId(project.clientId || null);
    setLoadedProjectClientWhatsapp(project.client?.whatsapp || null);
    setShareInfo({
      shareToken: project.shareToken || null,
      shareEnabled: Boolean(project.shareEnabled),
      approvalStatus: project.approvalStatus || 'DRAFT',
      sessionFeedbacks: project.sessionFeedbacks || [],
    });
    const loadedPackages =
      Array.isArray(project.proposalPackages) && project.proposalPackages.length > 0
        ? (project.proposalPackages as ProposalPackage[])
        : DEFAULT_PROPOSAL_PACKAGES;
    setProposalInfo({
      proposalToken: project.proposalToken || null,
      proposalEnabled: Boolean(project.proposalEnabled),
      proposalStatus: project.proposalStatus || 'DRAFT',
      proposalPackages: loadedPackages,
      proposalAcceptedPackage: project.proposalAcceptedPackage || null,
      proposalAcceptedBy: project.proposalAcceptedBy || null,
      proposalAcceptedAt: project.proposalAcceptedAt || null,
      proposalViewsCount: project.proposalViewsCount || 0,
      proposalTotalSeconds: project.proposalTotalSeconds || 0,
      proposalLastViewedAt: project.proposalLastViewedAt || null,
    });
    setProposalPackagesDraft(loadedPackages);
    setProductionInfo({
      productionToken: project.productionToken || null,
      productionEnabled: Boolean(project.productionEnabled),
    });
    setStep('studio');
  };

  const handleGenerate = useCallback(async (mode: AIWorkflowMode, customInput?: string) => {
    const textToProcess = customInput || input;
    if (!textToProcess.trim()) return;
    setLoading(true);
    setGenerationProgress({
      stage: 'starting',
      message: 'CONECTANDO AO ATELIÊ DE IA...',
      percent: 6,
    });
    setError(null);
    try {
      const structuredDoc = await structureContentStream(
        textToProcess,
        reference,
        mode,
        {
          clientId: selectedClientId,
          avoidThemes: avoidPreviousThemes ? previousThemes : [],
          seasonalDates: selectedSeasonalLabels,
        },
        (progress) => setGenerationProgress(progress)
      );
      setDoc(structuredDoc);
      setIsDocEdited(false);
      setDocEditedAt(null);
      trackStartTrial(mode);
      // Abre o estúdio imediatamente e persiste no backend em segundo plano
      setStep('studio');
      setLoading(false);
      setGenerationProgress(null);
      void saveToBackend(structuredDoc, layoutSettings, null, false);
    } catch (err: any) {
      setError(`Erro no processamento: ${err.message}`);
      setLoading(false);
      setGenerationProgress(null);
    }
  }, [
    input,
    reference,
    layoutSettings,
    currentProjectId,
    saveToBackend,
    selectedClientId,
    avoidPreviousThemes,
    previousThemes,
    selectedSeasonalLabels,
  ]);

  const updateLayout = (key: keyof LayoutSettings, value: any) => {
    setLayoutSettings(prev => ({ ...prev, [key]: value }));
  };

  const applyPreset = (presetKey: string) => {
    if (!canUseBranding && !BASIC_PRESETS.has(presetKey)) {
      showToast('Preset exclusivo dos planos Estrategista e Agência.', 'error');
      return;
    }
    const preset = (LAYOUT_PRESETS as any)[presetKey];
    if (preset) {
      setLayoutSettings(prev => ({ ...prev, ...preset, preset: presetKey }));
    }
  };

  const handleWatermarkUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!canUseBranding) {
      showToast('Marca d\'água disponível nos planos Estrategista e Agência.', 'error');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      showToast('A imagem deve ter no máximo 1.5 MB.', 'error');
      return;
    }
    if (!file.type.startsWith('image/')) {
      showToast('Selecione um arquivo de imagem válido (PNG, JPG, WebP ou SVG).', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateLayout('watermarkImage', reader.result);
        showToast('Marca d\'água carregada com sucesso');
      }
    };
    reader.readAsDataURL(file);
  };

  const updateDoc = (key: keyof EditorialDocument, value: any) => {
    if (!doc) return;
    setDoc(prev => prev ? ({ ...prev, [key]: value }) : null);
    setIsDocEdited(true);
    setDocEditedAt(new Date().toISOString());
  };

  const updateSession = (idx: number, key: keyof SessionPlan, value: any) => {
    if (!doc) return;
    const newSessions = [...doc.sessions];
    newSessions[idx] = { ...newSessions[idx], [key]: value };
    setDoc({ ...doc, sessions: newSessions });
    setIsDocEdited(true);
    setDocEditedAt(new Date().toISOString());
  };

  const addSession = () => {
    if (!doc || doc.sessions.length >= 20) return;
    const newSession: SessionPlan = {
      session: `SESSÃO 0${doc.sessions.length + 1}`,
      format: 'REELS',
      theme: '',
      strategicIntent: '',
      creativeDirection: '',
      caption: '',
      viewerPsychology: '',
      approachStrategy: '',
      storySuggestions: ['Story 01', 'Story 02', 'Story 03'],
      visualElements: {}
    };
    setDoc({ ...doc, sessions: [...doc.sessions, newSession] });
    setIsDocEdited(true);
    setDocEditedAt(new Date().toISOString());
  };

  const removeSession = (idx: number) => {
    if (!doc || doc.sessions.length <= 1) return;
    const newSessions = doc.sessions.filter((_, i) => i !== idx);
    setDoc({ ...doc, sessions: newSessions });
    if (editingSessionIdx === idx) setEditingSessionIdx(null);
    setIsDocEdited(true);
    setDocEditedAt(new Date().toISOString());
  };

  const exportAsPDF = async () => {
    if (!doc) return;
    const activeFormat: 'a3' | 'mobile' = pdfFormat === 'mobile' ? 'mobile' : 'a3';

    setExporting(true);
    try {
      // Aguarda React aplicar exportMode (desativa modo interativo e alterna carrossel para lista completa) + reflow A3/Mobile
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            window.setTimeout(resolve, 350);
          })
        )
      );

      // Reconsulta #editorial-doc APÓS o re-render em exportMode para nunca capturar um nó desmontado
      const element = document.getElementById('editorial-doc');
      if (!element) {
        throw new Error('Documento não encontrado para exportação.');
      }

      await exportEditorialToPdf({
        element,
        doc,
        format: activeFormat,
        backgroundColor: layoutSettings.colorBackground,
      });
      showToast(`PDF ${activeFormat === 'mobile' ? 'Mobile (WhatsApp)' : 'A3'} exportado com sucesso`);
    } catch (err: any) {
      console.error('[PDF Export Error]', err);
      setError(err?.message || 'Erro ao exportar PDF.');
    } finally {
      setExporting(false);
    }
  };

  const ensureSavedProjectId = async (): Promise<string | null> => {
    if (!doc) return null;
    if (currentProjectId) return currentProjectId;
    const created = await createProject(doc.title, doc, layoutSettings, selectedClientId);
    const id = String(created.id);
    setCurrentProjectId(id);
    const updatedHistory = await getProjects().catch(() => null);
    if (updatedHistory) setHistory(updatedHistory);
    return id;
  };

  const handleToggleShare = async (enabled: boolean, regenerate = false) => {
    if (!doc) return;
    if (!canUseProFeatures) {
      showToast('Link Interativo de Aprovação disponível nos planos Estrategista e Agência.', 'error');
      return;
    }

    try {
      setShareLoading(true);
      const projectId = await ensureSavedProjectId();
      if (!projectId) return;
      const res = await toggleProjectShare(projectId, { enabled, regenerate });
      setShareInfo({
        shareToken: res.shareToken,
        shareEnabled: res.shareEnabled,
        approvalStatus: res.approvalStatus,
        sessionFeedbacks: res.sessionFeedbacks || [],
      });
      showToast(res.message || (enabled ? 'Link de aprovação ativo!' : 'Link desativado.'));
    } catch (err: any) {
      showToast(err?.message || 'Erro ao configurar link de aprovação.', 'error');
    } finally {
      setShareLoading(false);
    }
  };

  const handleSendWhatsApp = async (
    key: string,
    toPhone: string | null | undefined,
    text: string
  ) => {
    setSendingWhatsAppKey(key);
    try {
      const cleanPhone = (toPhone || '').trim();
      if (cleanPhone) {
        const res = await api
          .post<{ sent?: boolean; link?: string }>('/whatsapp/send', {
            toPhone: cleanPhone,
            text,
          })
          .catch(() => null);
        if (res?.data?.sent === true) {
          showToast('Mensagem enviada via WhatsApp API!');
          return;
        }
      }
      const fallbackUrl = buildWhatsAppUrl(cleanPhone || null, text);
      window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
      showToast('Abrindo WhatsApp com mensagem pronta.');
    } catch {
      const fallbackUrl = buildWhatsAppUrl(toPhone || null, text);
      window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
      showToast('Abrindo WhatsApp com mensagem pronta.');
    } finally {
      setSendingWhatsAppKey(null);
    }
  };

  const handleConfigureProposal = async (enabled: boolean, regenerate = false) => {
    if (!doc) return;
    if (!canUseProFeatures) {
      showToast('Proposta Comercial Interativa disponível nos planos Estrategista e Agência.', 'error');
      return;
    }
    const cleanPackages = proposalPackagesDraft
      .map((pkg) => ({
        ...pkg,
        name: pkg.name.trim(),
        price: pkg.price.trim(),
        period: pkg.period.trim() || '/mês',
        description: pkg.description.trim(),
        features: (pkg.features || []).map((f) => f.trim()).filter(Boolean),
      }))
      .filter((pkg) => pkg.name.length > 0);

    if (enabled && cleanPackages.length === 0) {
      showToast('Adicione pelo menos um pacote de investimento com nome.', 'error');
      return;
    }

    try {
      setProposalLoading(true);
      const projectId = await ensureSavedProjectId();
      if (!projectId) return;
      const res = await configureProjectProposal(projectId, {
        enabled,
        packages: cleanPackages,
        regenerate,
      });
      const updatedPackages =
        Array.isArray(res.proposalPackages) && res.proposalPackages.length > 0
          ? res.proposalPackages
          : cleanPackages;
      setProposalInfo((prev) => ({
        ...prev,
        proposalToken: res.proposalToken || prev.proposalToken,
        proposalEnabled: Boolean(res.proposalEnabled),
        proposalStatus: res.proposalStatus || (enabled ? 'SENT' : prev.proposalStatus),
        proposalPackages: updatedPackages,
        proposalViewsCount: res.proposalViewsCount ?? prev.proposalViewsCount,
        proposalTotalSeconds: res.proposalTotalSeconds ?? prev.proposalTotalSeconds,
        proposalLastViewedAt: res.proposalLastViewedAt ?? prev.proposalLastViewedAt,
        proposalAcceptedAt: res.proposalAcceptedAt ?? (regenerate ? null : prev.proposalAcceptedAt),
        proposalAcceptedPackage:
          res.proposalAcceptedPackage ?? (regenerate ? null : prev.proposalAcceptedPackage),
        proposalAcceptedBy: res.proposalAcceptedBy ?? (regenerate ? null : prev.proposalAcceptedBy),
      }));
      setProposalPackagesDraft(updatedPackages);
      showToast(
        res.message ||
          (enabled ? 'Link da proposta comercial ativado!' : 'Link da proposta desativado.')
      );
    } catch (err: any) {
      showToast(err?.message || 'Erro ao configurar proposta comercial.', 'error');
    } finally {
      setProposalLoading(false);
    }
  };

  const handleConvertProposalToClient = async () => {
    if (!doc) return;
    try {
      setConvertingClient(true);
      const projectId = await ensureSavedProjectId();
      if (!projectId) return;
      const res = await convertProposalToClient(projectId);
      const clientsData = await getClients().catch(() => null);
      if (clientsData?.clients) {
        setClients(clientsData.clients);
      }
      if (res.client?.id) {
        setSelectedClientId(res.client.id);
      }
      showToast(res.message || 'Prospecto convertido em cliente no Cofre!');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao converter prospecto em cliente.', 'error');
    } finally {
      setConvertingClient(false);
    }
  };

  const updateProposalPackage = (idx: number, patch: Partial<ProposalPackage>) => {
    setProposalPackagesDraft((prev) =>
      prev.map((pkg, i) => {
        if (patch.recommended === true) {
          return i === idx ? { ...pkg, ...patch, recommended: true } : { ...pkg, recommended: false };
        }
        return i === idx ? { ...pkg, ...patch } : pkg;
      })
    );
  };

  const addProposalPackage = () => {
    if (proposalPackagesDraft.length >= 4) return;
    setProposalPackagesDraft((prev) => [
      ...prev,
      {
        name: `Pacote 0${prev.length + 1}`,
        price: 'R$ 5.800',
        period: '/mês',
        description: 'Escopo personalizado com acompanhamento estratégico dedicado.',
        features: ['Estratégia editorial completa', 'Direção criativa e roteiros'],
        recommended: false,
      },
    ]);
  };

  const removeProposalPackage = (idx: number) => {
    if (proposalPackagesDraft.length <= 1) return;
    setProposalPackagesDraft((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleToggleProduction = async (enabled: boolean, regenerate = false) => {
    if (!doc) return;
    if (!canUseProFeatures) {
      showToast('Modo Produção disponível nos planos Estrategista e Agência.', 'error');
      return;
    }
    try {
      setProductionLoading(true);
      const projectId = await ensureSavedProjectId();
      if (!projectId) return;
      const res = await configureProjectProduction(projectId, { enabled, regenerate });
      setProductionInfo({
        productionToken: res.productionToken,
        productionEnabled: Boolean(res.productionEnabled),
      });
      showToast(
        res.message || (enabled ? 'Link do Modo Produção ativado!' : 'Link de produção desativado.')
      );
    } catch (err: any) {
      showToast(err?.message || 'Erro ao configurar link de produção.', 'error');
    } finally {
      setProductionLoading(false);
    }
  };

  const productionSummary = useMemo(() => {
    const total = doc?.sessions?.length || 0;
    let ready = 0;
    let inProgress = 0;
    for (let i = 0; i < total; i++) {
      const fb = shareInfo.sessionFeedbacks.find((f) => f.sessionIndex === i);
      if (fb?.productionStatus === 'READY') ready += 1;
      else if (fb?.productionStatus === 'IN_PROGRESS') inProgress += 1;
    }
    const todo = Math.max(0, total - ready - inProgress);
    return { total, todo, inProgress, ready };
  }, [doc, shareInfo.sessionFeedbacks]);

  const handleGenerateDiagnostic = () => {
    if (!canUseProFeatures) {
      showToast('Modo Diagnóstico Pré-Venda disponível nos planos Estrategista e Agência.', 'error');
      return;
    }
    const prompt = `
      DIAGNÓSTICO PRÉ-VENDA PARA REUNIÃO COMERCIAL:
      CLIENTE / PROSPECTO: ${diagnosticForm.cliente || 'Não especificado'}
      NICHO / MERCADO: ${diagnosticForm.nicho || 'Não especificado'}
      SITUAÇÃO ATUAL DO PERFIL / GARGALOS OBSERVADOS: ${diagnosticForm.perfilAtual || 'Não especificado'}
      OBJETIVO COMERCIAL DO CONTRATO: ${diagnosticForm.objetivoComercial || 'Não especificado'}
      DIFERENCIAIS E OPORTUNIDADES IDENTIFICADAS: ${diagnosticForm.diferenciais || 'Não especificado'}
    `;
    handleGenerate('diagnostic', prompt);
  };

  const resetAll = () => {
    setDoc(null);
    setCurrentProjectId(null);
    setIsDocEdited(false);
    setDocEditedAt(null);
    setSelectedClientId(null);
    setLoadedProjectClientWhatsapp(null);
    setSelectedSeasonalIds([]);
    setShareInfo({
      shareToken: null,
      shareEnabled: false,
      approvalStatus: 'DRAFT',
      sessionFeedbacks: [],
    });
    setProposalInfo({
      proposalToken: null,
      proposalEnabled: false,
      proposalStatus: 'DRAFT',
      proposalPackages: DEFAULT_PROPOSAL_PACKAGES,
      proposalAcceptedPackage: null,
      proposalAcceptedBy: null,
      proposalAcceptedAt: null,
      proposalViewsCount: 0,
      proposalTotalSeconds: 0,
      proposalLastViewedAt: null,
    });
    setProposalPackagesDraft(DEFAULT_PROPOSAL_PACKAGES);
    setProductionInfo({
      productionToken: null,
      productionEnabled: false,
    });
    setStep('inicio');
    setInput('');
    setError(null);
  };

  const handleStartManual = () => {
    const emptyDoc: EditorialDocument = {
      title: 'NOVO DOCUMENTO ESTRATÉGICO',
      subtitle: 'SUBTÍTULO DE IMPACTO',
      positionPhrase: 'FRASE DE POSICIONAMENTO AQUI',
      architecture: {
        feeling: '',
        pain: '',
        authority: ''
      },
      sessions: [{
        session: 'SESSÃO 01',
        format: 'REELS',
        theme: '',
        strategicIntent: '',
        creativeDirection: '',
        caption: '',
        viewerPsychology: '',
        approachStrategy: '',
        storySuggestions: ['Story 01', 'Story 02', 'Story 03'],
        visualElements: {}
      }],
      observation: ''
    };
    setDoc(emptyDoc);
    setStep('studio');
  };

  const handleGenerateGuided = () => {
    const prompt = `
      NICHO DE ATUAÇÃO: ${guidedForm.nicho || 'Não especificado'}
      PÚBLICO-ALVO: ${guidedForm.publico || 'Não especificado'}
      OBJETIVO ESTRATÉGICO DA SEMANA: ${guidedForm.objetivo || 'Não especificado'}
      DORES PRINCIPAIS DO PÚBLICO: ${guidedForm.dores || 'Não especificado'}
      DESEJOS INCONSCIENTES & ASPIRAÇÕES: ${guidedForm.desejos || 'Não especificado'}
      TOM DE VOZ & ESTÉTICA DA MARCA: ${guidedForm.tomVoz || 'Não especificado'}
      DIFERENCIAL OU PRODUTO EM DESTAQUE: ${guidedForm.diferencial || 'Nenhum'}
    `;
    handleGenerate('generative', prompt);
  };

  const refreshActiveProjectMeta = useCallback(async () => {
    if (!currentProjectId) return;
    try {
      const latest = await getProjectById(currentProjectId);
      setLoadedProjectClientWhatsapp(latest.client?.whatsapp || null);
      setShareInfo({
        shareToken: latest.shareToken || null,
        shareEnabled: Boolean(latest.shareEnabled),
        approvalStatus: latest.approvalStatus || 'DRAFT',
        sessionFeedbacks: latest.sessionFeedbacks || [],
      });
      const latestPackages =
        Array.isArray(latest.proposalPackages) && latest.proposalPackages.length > 0
          ? (latest.proposalPackages as ProposalPackage[])
          : proposalPackagesDraft;
      setProposalInfo({
        proposalToken: latest.proposalToken || null,
        proposalEnabled: Boolean(latest.proposalEnabled),
        proposalStatus: latest.proposalStatus || 'DRAFT',
        proposalPackages: latestPackages,
        proposalAcceptedPackage: latest.proposalAcceptedPackage || null,
        proposalAcceptedBy: latest.proposalAcceptedBy || null,
        proposalAcceptedAt: latest.proposalAcceptedAt || null,
        proposalViewsCount: latest.proposalViewsCount || 0,
        proposalTotalSeconds: latest.proposalTotalSeconds || 0,
        proposalLastViewedAt: latest.proposalLastViewedAt || null,
      });
      if (Array.isArray(latest.proposalPackages) && latest.proposalPackages.length > 0) {
        setProposalPackagesDraft(latest.proposalPackages as ProposalPackage[]);
      }
      setProductionInfo({
        productionToken: latest.productionToken || null,
        productionEnabled: Boolean(latest.productionEnabled),
      });
    } catch {
      // Silencioso para não interromper abertura do modal
    }
  }, [currentProjectId, proposalPackagesDraft]);

  const renderClientIntelligenceStrip = () => {
    if (!selectedClientId || !activeClient) return null;
    return (
      <div className="p-4 rounded-[12px] border-[1.5px] border-ink-primary/25 dark:border-paper/25 bg-paper dark:bg-charcoal-bg/80 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Briefcase size={13} className="text-ink-primary dark:text-paper shrink-0" />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-primary dark:text-paper truncate">
              {activeClient.name}
            </span>
          </div>
          <span
            className={`font-mono text-[9px] font-semibold uppercase tracking-[0.14em] px-2 py-0.5 rounded-[6px] border inline-flex items-center gap-1 ${
              activeClientHasVoiceDna
                ? 'bg-semantic-success-bg text-semantic-success border-semantic-success/40 dark:bg-semantic-success/20 dark:text-[#7CCBA2] dark:border-semantic-success/40'
                : 'bg-paper-subtle dark:bg-charcoal-hover text-ink-secondary dark:text-paper/70 border-border-subtle dark:border-charcoal-border'
            }`}
          >
            <Sparkles size={10} />
            {activeClientHasVoiceDna ? 'BRAND VOICE DNA ATIVO' : 'BRAND KIT ATIVO'}
          </span>
        </div>

        {loadingPreviousThemes ? (
          <p className="font-mono text-[10px] text-ink-muted dark:text-paper/45">
            Verificando histórico editorial do cliente...
          </p>
        ) : previousThemes.length > 0 ? (
          <label className="flex items-start gap-2.5 cursor-pointer pt-1 border-t border-border-subtle/70 dark:border-charcoal-border/70">
            <input
              type="checkbox"
              checked={avoidPreviousThemes}
              onChange={(e) => setAvoidPreviousThemes(e.target.checked)}
              className="ui-checkbox mt-0.5 shrink-0"
            />
            <span className="font-sans text-[11px] font-semibold text-ink-primary dark:text-paper leading-snug">
              Mês 2 Inteligente: evitar {previousThemes.length} tema(s) do mês anterior
            </span>
          </label>
        ) : (
          <p className="font-sans text-[11px] text-ink-secondary dark:text-paper/55">
            Primeiro ciclo editorial deste cliente no Cofre.
          </p>
        )}
      </div>
    );
  };

  const renderSeasonalRadarWidget = () => (
    <div className="p-4 rounded-[12px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-subtle/50 dark:bg-charcoal-bg/60 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Calendar size={13} className="text-ink-primary dark:text-paper shrink-0" />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-primary dark:text-paper">
            RADAR SAZONAL BR
          </span>
          {selectedSeasonalIds.length > 0 && (
            <span className="font-mono text-[9px] font-semibold px-1.5 py-0.5 rounded-[5px] bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary">
              {selectedSeasonalIds.length}
            </span>
          )}
        </div>
        <RunaSelect
          value={String(seasonalMonth)}
          onValueChange={(v) => setSeasonalMonth(Number(v))}
          aria-label="Mês do Radar Sazonal"
          size="xs"
          className="w-36 font-mono uppercase tracking-wider text-[10px]"
          options={MONTH_NAMES_PT.map((monthName, idx) => ({
            value: String(idx + 1),
            label: monthName,
          }))}
        />
      </div>

      <p className="font-sans text-[11px] text-ink-secondary dark:text-paper/60 leading-relaxed">
        Clique nas datas estratégicas para injetar ângulos anti-clichê automaticamente na pauta.
      </p>

      <div className="flex flex-wrap gap-1.5">
        {seasonalDatesForMonth.map((item) => {
          const isSelected = selectedSeasonalIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleSeasonalDate(item.id)}
              title={item.editorialAngle}
              className={`rounded-[6px] border-[1.5px] px-2.5 py-1.5 text-left transition-all cursor-pointer ${
                isSelected
                  ? 'bg-ink-primary text-paper border-ink-primary shadow-ink-sm dark:bg-paper dark:text-ink-primary dark:border-paper dark:shadow-ink-sm-dark'
                  : 'bg-paper-elevated dark:bg-charcoal-surface text-ink-primary dark:text-paper border-border-subtle dark:border-charcoal-border hover:border-ink-primary dark:hover:border-paper'
              }`}
            >
              <span className="font-mono text-[9px] uppercase tracking-[0.12em] opacity-75 mr-1.5">
                {item.day}
              </span>
              <span className="font-sans text-[11px] font-semibold">{item.title}</span>
            </button>
          );
        })}
      </div>

      {selectedSeasonalIds.length > 0 && (
        <div className="pt-2 border-t border-border-subtle/70 dark:border-charcoal-border/70 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted dark:text-paper/50">
              ÂNGULOS INJETADOS NA IA
            </span>
            <button
              type="button"
              onClick={() => setSelectedSeasonalIds([])}
              className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/60 hover:text-ink-primary dark:hover:text-paper underline cursor-pointer"
            >
              Limpar
            </button>
          </div>
          {selectedSeasonalIds.map((id) => {
            const found = BRAZILIAN_SEASONAL_DATES.find((d) => d.id === id);
            if (!found) return null;
            return (
              <p key={id} className="font-sans text-[11px] text-ink-secondary dark:text-paper/70 leading-snug">
                <strong className="text-ink-primary dark:text-paper">{found.title}:</strong>{' '}
                {found.editorialAngle}
              </p>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderColorPicker = (label: string, key: keyof LayoutSettings) => (
    <div className="space-y-3">
      <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
        {label}
      </label>
      <div className="flex flex-wrap gap-2.5">
        {ELITE_COLORS.map(color => (
          <button
            key={color.hex}
            onClick={() => {
              updateLayout(key, color.hex);
              if (key === 'colorBackground') {
                const isDark = color.dark;
                setLayoutSettings(prev => ({
                  ...prev,
                  colorBackground: color.hex,
                  colorText: isDark ? '#FFFFFF' : '#1A1A1A',
                  colorTitle: isDark ? '#FFFFFF' : '#000000',
                  colorCard: isDark ? 'rgba(255,255,255,0.05)' : '#F9F9F9',
                  colorCardText: isDark ? '#FFFFFF' : '#1A1A1A',
                  colorCardAccent: isDark ? '#FFFFFF' : '#000000'
                }));
              }
            }}
            className={`w-8 h-8 rounded-full border-[1.5px] transition-all cursor-pointer ${
              layoutSettings[key] === color.hex
                ? 'border-ink-primary dark:border-paper ring-2 ring-ink-primary dark:ring-paper ring-offset-2 ring-offset-paper-elevated dark:ring-offset-charcoal-surface scale-110'
                : 'border-border-subtle dark:border-charcoal-border hover:scale-105'
            }`}
            style={{ backgroundColor: color.hex }}
            title={color.name}
          />
        ))}
      </div>
    </div>
  );

  const renderFontSelector = (label: string, key: keyof LayoutSettings) => (
    <div className="space-y-2.5">
      <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
        {label}
      </label>
      <RunaSelect
        value={layoutSettings[key] as string}
        onValueChange={(val) => updateLayout(key, val)}
        size="sm"
        className="font-semibold uppercase tracking-wider text-xs"
        options={[
          { value: 'playfair', label: 'Playfair Display (Serif)' },
          { value: 'syne', label: 'Syne (Modern)' },
          { value: 'inter', label: 'Inter (Sans)' },
          { value: 'montserrat', label: 'Montserrat' },
          { value: 'caveat', label: 'Caveat (Handwriting)' },
          { value: 'cormorant', label: 'Cormorant Garamond' },
          { value: 'jetbrains', label: 'JetBrains Mono' },
        ]}
      />
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-paper dark:bg-charcoal-bg transition-colors duration-300 overflow-hidden relative">
      <main className="flex flex-col md:flex-row flex-1 overflow-hidden h-full relative">
        {loading && (
          <div className="absolute inset-0 z-40 bg-paper/85 dark:bg-charcoal-bg/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center page-unfold">
            <IdeaSparkLoader
              messages={[
                'ESBOÇANDO ROTEIRO...',
                'ARQUITETANDO ESTRATÉGIA...',
                'POLINDO ARTE...',
                'FINALIZANDO POST...',
              ]}
              statusMessage={generationProgress?.message || null}
              progressPercent={generationProgress?.percent ?? null}
              size={84}
            />
          </div>
        )}

        {/* Painel Lateral de Edição (Responsivo no mobile, redimensionável e ocultável no desktop) */}
        <aside
          style={{ ['--studio-panel-width' as any]: `${panelWidth}px` }}
          className={`no-print border-b-[1.5px] md:border-b-0 md:border-r-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface flex flex-col overflow-y-auto shrink-0 relative transition-all duration-300 ease-atelier ${
            isPanelCollapsed
              ? 'h-0 md:h-auto w-0 opacity-0 overflow-hidden border-none pointer-events-none'
              : 'w-full max-h-[55vh] md:max-h-none md:w-[var(--studio-panel-width)] opacity-100'
          }`}
        >
          {step === 'inicio' && (
            <div className="p-7 sm:p-9 space-y-10 page-unfold">
               <div className="space-y-3">
                 <div className="flex items-center justify-between gap-2">
                   <span className="font-mono text-[10px] font-medium uppercase tracking-[0.24em] text-ink-muted dark:text-paper/45 block">
                     ATELIÊ DE CRIAÇÃO
                   </span>
                   <RunaTourTrigger onClick={() => setNewProjectTourOpen(true)} label="Tour" />
                 </div>
                 <h2 className="font-display text-5xl sm:text-6xl font-normal italic text-ink-primary dark:text-paper leading-[1.04]">
                   Seja bem-vindo.
                 </h2>
                 <p className="font-sans text-xs text-ink-secondary dark:text-paper/60 leading-relaxed">
                   Transforme estratégia bruta em design irrefutável.
                 </p>
               </div>

               {history.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                    PROJETOS RECENTES
                  </h3>
                  <div className="space-y-2.5">
                    {history.map(project => (
                      <div
                        key={project.id}
                        onClick={() => loadFromHistory(project)}
                        className={`ui-card ui-card-hover rounded-[14px] p-4 bg-paper dark:bg-charcoal-bg/70 cursor-pointer flex justify-between items-center gap-3 group ${
                          currentProjectId === String(project.id)
                            ? 'border-[2px] border-ink-primary dark:border-paper shadow-ink-sm dark:shadow-ink-sm-dark'
                            : ''
                        }`}
                      >
                         <div className="space-y-1 min-w-0">
                           <p className="font-sans text-xs font-bold uppercase tracking-wider group-hover:underline text-ink-primary dark:text-paper truncate">
                             {project.name}
                           </p>
                           <p className="font-mono text-[10px] text-ink-muted dark:text-paper/45">
                             {new Date(project.updatedAt).toLocaleString('pt-BR')}
                           </p>
                         </div>
                         <div className="flex items-center gap-3 shrink-0">
                           <button
                             onClick={(e) => handleOpenDeleteDialog(e, project)}
                             className="font-mono text-[10px] font-semibold uppercase tracking-wider text-semantic-danger opacity-0 group-hover:opacity-100 transition-opacity hover:underline cursor-pointer"
                           >
                             EXCLUIR
                           </button>
                           <span className="font-mono text-[10px] font-semibold text-ink-primary dark:text-paper opacity-0 group-hover:opacity-100 transition-opacity">
                             ABRIR →
                           </span>
                         </div>
                       </div>
                    ))}
                  </div>
                </div>
               )}

               {/* Seletor Rápido do Cofre de Clientes */}
               {clients.length > 0 && (
                 <div className="p-4 rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg/70 space-y-2.5">
                   <div className="flex items-center justify-between gap-2">
                     <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-secondary dark:text-paper/65 inline-flex items-center gap-1.5">
                       <Briefcase size={12} /> CARREGAR DO COFRE DE CLIENTES
                     </span>
                     <Link
                       to="/elite/clientes"
                       className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted hover:text-ink-primary dark:hover:text-paper underline"
                     >
                       Gerenciar
                     </Link>
                   </div>
                   <div className="flex flex-wrap gap-2">
                     {clients.map((client) => {
                       const active = selectedClientId === client.id;
                       return (
                         <button
                           key={client.id}
                           type="button"
                           onClick={() => applyClientBrandKit(client)}
                           className={`px-3 py-1.5 rounded-[8px] border-[1.5px] text-[11px] font-semibold inline-flex items-center gap-2 transition-all cursor-pointer ${
                             active
                               ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary border-ink-primary dark:border-paper shadow-ink-sm'
                               : 'bg-paper-elevated dark:bg-charcoal-surface border-border-subtle dark:border-charcoal-border text-ink-primary dark:text-paper hover:border-ink-primary'
                           }`}
                         >
                           <span
                             className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                             style={{ backgroundColor: client.colorTitle }}
                           />
                           <span>{client.name}</span>
                         </button>
                       );
                     })}
                   </div>
                 </div>
               )}

              <div data-tour="create-flows" className="grid grid-cols-1 gap-4 pb-16">
                {[
                    { id: 'entrada-guiada', label: '01 · FLUXO GUIADO', title: 'FORMULÁRIO ESTRATÉGICO', desc: 'Preencha o briefing estratégico guiado e deixe a engenharia de prompt invisível agir.' },
                    { id: 'entrada-livre', label: '02 · FLUXO CRIATIVO', title: 'GERAR COM TEXTO LIVRE', desc: 'Explique sua ideia em um texto solto e a IA arquiteta o plano.' },
                ].map(flow => (
                    <button
                      key={flow.id}
                      onClick={() => setStep(flow.id as WorkflowStep)}
                      className="ui-card ui-card-hover rounded-[14px] group p-7 text-left cursor-pointer"
                    >
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-muted dark:text-paper/45 group-hover:text-ink-primary dark:group-hover:text-paper mb-4 block transition-colors">
                          {flow.label}
                        </span>
                        <h3 className="font-display text-2xl font-bold italic mb-2.5 text-ink-primary dark:text-paper">
                          {flow.title}
                        </h3>
                        <p className="font-sans text-xs text-ink-secondary dark:text-paper/60 leading-relaxed">
                          {flow.desc}
                        </p>
                    </button>
                ))}

                {/* 03 · Diagnóstico Pré-Venda (Fechar Contratos) */}
                <button
                  data-tour="create-diagnostico"
                  onClick={() => {
                    if (!canUseProFeatures) {
                      showToast('Modo Diagnóstico Pré-Venda disponível nos planos Estrategista e Agência.', 'error');
                      return;
                    }
                    setStep('entrada-diagnostico');
                  }}
                  className="ui-card ui-card-hover rounded-[14px] group p-7 text-left cursor-pointer relative overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-muted dark:text-paper/45 group-hover:text-ink-primary dark:group-hover:text-paper transition-colors inline-flex items-center gap-1.5">
                      <Target size={12} /> 03 · PROPOSTA COMERCIAL
                    </span>
                    {!canUseProFeatures && (
                      <span className="inline-flex items-center gap-1 font-mono text-[9px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-[6px] bg-semantic-warning-bg text-semantic-warning">
                        <Lock size={9} /> PRO
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-2xl font-bold italic mb-2.5 text-ink-primary dark:text-paper">
                    DIAGNÓSTICO PRÉ-VENDA
                  </h3>
                  <p className="font-sans text-xs text-ink-secondary dark:text-paper/60 leading-relaxed">
                    Gere um mini-dossiê de diagnóstico + 3 pautas demonstrativas para levar na reunião comercial e fechar contratos de alto ticket.
                  </p>
                </button>

                <button
                  data-tour="create-manual"
                  onClick={handleStartManual}
                  className="ui-card-hover rounded-[14px] group p-7 border-[1.5px] border-dashed border-border-input dark:border-charcoal-border bg-paper/70 dark:bg-charcoal-bg/50 text-left cursor-pointer"
                >
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-muted dark:text-paper/45 group-hover:text-ink-primary dark:group-hover:text-paper mb-4 block transition-colors">
                    04 · FLUXO EXPRESSO
                  </span>
                  <h3 className="font-display text-2xl font-bold italic mb-2.5 text-ink-primary dark:text-paper">
                    CRIAR DO ZERO
                  </h3>
                  <p className="font-sans text-xs text-ink-secondary dark:text-paper/60 leading-relaxed">
                    Modo direto. Crie e edite seu planejamento em tempo real.
                  </p>
                </button>
              </div>
            </div>
          )}

          {step === 'studio' && doc && (
            <div className="flex flex-col h-full bg-paper-elevated dark:bg-charcoal-surface transition-colors duration-300">
              <nav data-tour="studio-tabs" className="flex border-b-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-subtle dark:bg-charcoal-bg p-2 gap-2">
                <button
                  onClick={() => setStudioTab('conteudo')}
                  className={`flex-1 py-3 px-3 rounded-[10px] font-mono text-[10px] font-semibold uppercase tracking-[0.16em] transition-all cursor-pointer ${
                    studioTab === 'conteudo'
                      ? 'bg-paper-elevated dark:bg-charcoal-surface text-ink-primary dark:text-paper border-[1.5px] border-ink-primary dark:border-paper shadow-ink-sm dark:shadow-ink-sm-dark'
                      : 'text-ink-secondary dark:text-paper/55 border-[1.5px] border-transparent hover:text-ink-primary dark:hover:text-paper'
                  }`}
                >
                  1. CONTEÚDO
                </button>
                <button
                  onClick={() => setStudioTab('estilo')}
                  className={`flex-1 py-3 px-3 rounded-[10px] font-mono text-[10px] font-semibold uppercase tracking-[0.16em] transition-all cursor-pointer ${
                    studioTab === 'estilo'
                      ? 'bg-paper-elevated dark:bg-charcoal-surface text-ink-primary dark:text-paper border-[1.5px] border-ink-primary dark:border-paper shadow-ink-sm dark:shadow-ink-sm-dark'
                      : 'text-ink-secondary dark:text-paper/55 border-[1.5px] border-transparent hover:text-ink-primary dark:hover:text-paper'
                  }`}
                >
                  2. PERSONALIZAÇÃO
                </button>
              </nav>

              <div className="p-6 sm:p-7 flex-1 overflow-y-auto space-y-10">
                 {studioTab === 'conteudo' && (
                     <div className="space-y-7 page-unfold">
                        {/* Vínculo com Cliente do Cofre */}
                        {clients.length > 0 && (
                          <div className="p-4 rounded-[12px] bg-paper-subtle/60 dark:bg-charcoal-bg/60 border-[1.5px] border-border-subtle dark:border-charcoal-border space-y-2">
                            <label className="flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-ink-secondary dark:text-paper/65">
                              <Briefcase size={12} />
                              <span>CLIENTE VINCULADO (COFRE)</span>
                            </label>
                            <RunaCombobox
                              value={selectedClientId || ''}
                              onValueChange={(val) => setSelectedClientId(val || null)}
                              placeholder="Sem cliente vinculado"
                              searchPlaceholder="Buscar cliente ou nicho..."
                              emptyMessage="Nenhum cliente encontrado no Cofre."
                              allowClear
                              size="sm"
                              aria-label="Cliente vinculado"
                              options={clients.map((c) => ({
                                value: c.id,
                                label: c.name,
                                subtitle: c.niche || undefined,
                                badgeColor: c.colorTitle || c.colorBackground || undefined,
                              }))}
                            />
                          </div>
                        )}

                        {/* Campos Principais do Documento */}
                        <div className="space-y-2">
                            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                              TÍTULO PRINCIPAL
                            </label>
                            <input
                              type="text"
                              value={doc.title}
                              onChange={(e) => updateDoc('title', e.target.value)}
                              className="ui-input w-full px-3.5 py-3 text-xs font-bold uppercase tracking-wider"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                              SUBTÍTULO DE IMPACTO
                            </label>
                            <input
                              type="text"
                              value={doc.subtitle || ''}
                              onChange={(e) => updateDoc('subtitle', e.target.value)}
                              placeholder="Insira o subtítulo estratégico..."
                              className="ui-input w-full px-3.5 py-3 text-xs font-medium"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                              FRASE DE POSICIONAMENTO
                            </label>
                            <input
                              type="text"
                              value={doc.positionPhrase || ''}
                              onChange={(e) => updateDoc('positionPhrase', e.target.value)}
                              placeholder="Insira a frase de impacto ou conceito do acervo..."
                              className="ui-input w-full px-3.5 py-3 text-xs font-display italic"
                            />
                        </div>

                        {/* Arquitetura Estratégica */}
                        <div className="p-5 bg-paper-subtle/60 dark:bg-charcoal-bg/60 space-y-4 rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border">
                           <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                             ARQUITETURA ESTRATÉGICA
                           </label>
                           <div className="space-y-3.5">
                              <div className="space-y-1.5">
                                 <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                   SENSAÇÃO DESEJADA (FEELING)
                                 </label>
                                 <input
                                   type="text"
                                   value={doc.architecture?.feeling || ''}
                                   onChange={(e) => updateDoc('architecture', { ...doc.architecture, feeling: e.target.value })}
                                   className="ui-input w-full px-3.5 py-2.5 text-xs"
                                 />
                              </div>
                              <div className="space-y-1.5">
                                 <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                   DOR ATACADA (PAIN)
                                 </label>
                                 <input
                                   type="text"
                                   value={doc.architecture?.pain || ''}
                                   onChange={(e) => updateDoc('architecture', { ...doc.architecture, pain: e.target.value })}
                                   className="ui-input w-full px-3.5 py-2.5 text-xs"
                                 />
                              </div>
                              <div className="space-y-1.5">
                                 <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                   ELEMENTO DE AUTORIDADE (AUTHORITY)
                                 </label>
                                 <input
                                   type="text"
                                   value={doc.architecture?.authority || ''}
                                   onChange={(e) => updateDoc('architecture', { ...doc.architecture, authority: e.target.value })}
                                   className="ui-input w-full px-3.5 py-2.5 text-xs"
                                 />
                              </div>
                           </div>
                        </div>

                        {/* Editor de Sessões */}
                        <div className="space-y-4">
                            <div className="flex justify-between items-center border-b-[1.5px] border-border-subtle dark:border-charcoal-border pb-3 gap-2">
                                <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                  SESSÕES DO DOCUMENTO ({doc.sessions.length})
                                </label>
                                <button
                                  onClick={addSession}
                                  className="btn-runa-secondary px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] cursor-pointer shrink-0"
                                >
                                    + ADICIONAR SESSÃO
                                </button>
                            </div>

                            {doc.sessions.map((s, idx) => {
                                const isExpanded = editingSessionIdx === idx;
                                const sessionFb = shareInfo.sessionFeedbacks.find((f) => f.sessionIndex === idx);
                                return (
                                  <div
                                    key={idx}
                                    className={`rounded-[14px] overflow-hidden mb-3 bg-paper-elevated dark:bg-charcoal-surface transition-all ${
                                      isExpanded
                                        ? 'border-[2px] border-ink-primary dark:border-paper shadow-ink-sm dark:shadow-ink-sm-dark'
                                        : 'border-[1.5px] border-border-subtle dark:border-charcoal-border ui-card-hover'
                                    }`}
                                  >
                                       <button
                                          onClick={() => setEditingSessionIdx(isExpanded ? null : idx)}
                                          className={`w-full p-4 text-left text-xs font-bold flex justify-between items-center transition-colors cursor-pointer ${
                                            isExpanded
                                              ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary'
                                              : 'bg-paper dark:bg-charcoal-bg/50 text-ink-primary dark:text-paper hover:bg-paper-subtle dark:hover:bg-charcoal-hover'
                                          }`}
                                       >
                                          <div className="flex items-center gap-2.5 min-w-0">
                                            <span className="font-mono text-[10px] tracking-wider uppercase opacity-70 shrink-0">
                                              S{idx + 1}
                                            </span>
                                            <span className="font-display italic text-sm font-medium truncate">
                                              {s.theme || s.session || `SESSÃO 0${idx + 1}`}
                                            </span>
                                            {sessionFb?.status === 'APPROVED' && (
                                              <CheckCircle2 size={13} className="text-semantic-success shrink-0" />
                                            )}
                                            {sessionFb?.status === 'REVISION' && (
                                              <MessageSquareWarning size={13} className="text-semantic-warning shrink-0" />
                                            )}
                                            {s.format && (
                                              <span className={`font-mono text-[9px] font-semibold px-2 py-0.5 rounded-[6px] tracking-wider uppercase shrink-0 ${
                                                isExpanded
                                                  ? 'bg-paper/20 text-paper dark:bg-ink-primary/15 dark:text-ink-primary'
                                                  : 'bg-paper-subtle dark:bg-charcoal-hover text-ink-secondary dark:text-paper/70 border border-border-subtle dark:border-charcoal-border'
                                              }`}>
                                                {s.format}
                                              </span>
                                            )}
                                          </div>
                                          <span className="font-mono text-sm ml-2 shrink-0">{isExpanded ? '−' : '+'}</span>
                                       </button>

                                       {/* Formulário Interno de Edição da Sessão */}
                                       <RunaDisclosurePanel open={isExpanded}>
                                         <div className="p-5 space-y-4 bg-paper-elevated dark:bg-charcoal-surface border-t-[1.5px] border-border-subtle dark:border-charcoal-border">
                                            {sessionFb && (
                                              <div
                                                className={`p-3 rounded-[10px] border text-xs ${
                                                  sessionFb.status === 'APPROVED'
                                                    ? 'bg-semantic-success-bg/70 border-semantic-success/40 text-semantic-success'
                                                    : sessionFb.status === 'REVISION'
                                                    ? 'bg-semantic-warning-bg/70 border-semantic-warning/40 text-semantic-warning'
                                                    : 'bg-paper-subtle border-border-subtle text-ink-secondary'
                                                }`}
                                              >
                                                <strong className="font-mono text-[10px] uppercase tracking-wider block">
                                                  {sessionFb.status === 'APPROVED'
                                                    ? 'APROVADA PELO CLIENTE'
                                                    : sessionFb.status === 'REVISION'
                                                    ? 'AJUSTE SOLICITADO PELO CLIENTE'
                                                    : 'REVISÃO PENDENTE'}
                                                  {sessionFb.reviewerName ? ` · ${sessionFb.reviewerName}` : ''}
                                                </strong>
                                                {sessionFb.comment && <p className="mt-1">{sessionFb.comment}</p>}
                                              </div>
                                            )}

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                               <div className="space-y-1.5">
                                                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                                    IDENTIFICADOR
                                                  </label>
                                                  <input
                                                    type="text"
                                                    value={s.session}
                                                    onChange={(e) => updateSession(idx, 'session', e.target.value)}
                                                    className="ui-input w-full px-3 py-2.5 text-xs font-bold"
                                                  />
                                               </div>
                                               <div className="space-y-1.5">
                                                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                                    FORMATO
                                                  </label>
                                                  <RunaSelect
                                                    value={s.format}
                                                    onValueChange={(val) => updateSession(idx, 'format', val)}
                                                    size="sm"
                                                    className="font-bold uppercase text-xs"
                                                    options={[
                                                      { value: 'REELS', label: 'REELS' },
                                                      { value: 'CARROSSEL', label: 'CARROSSEL' },
                                                      { value: 'POST', label: 'POST' },
                                                      { value: 'FOTO', label: 'FOTO' },
                                                      { value: 'MEME', label: 'MEME' },
                                                      { value: 'STORIES', label: 'STORIES' },
                                                    ]}
                                                  />
                                               </div>
                                            </div>

                                            <div className="space-y-1.5">
                                               <div className="flex items-center justify-between gap-2">
                                                 <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                                   TEMA / TÍTULO DA SESSÃO
                                                 </label>
                                                 <BlockRefinePopover
                                                   fieldType="theme"
                                                   currentText={s.theme}
                                                   canUsePro={canUseProFeatures}
                                                   context={{ projectTitle: doc.title, format: s.format }}
                                                   onRefined={(text) => {
                                                     updateSession(idx, 'theme', text);
                                                     showToast('Tema refinado com IA.');
                                                   }}
                                                   onError={(msg) => showToast(msg, 'error')}
                                                 />
                                               </div>
                                               <input
                                                 type="text"
                                                 value={s.theme}
                                                 onChange={(e) => updateSession(idx, 'theme', e.target.value)}
                                                 placeholder="Ex: O erro clássico de preencher antes de tratar..."
                                                 className="ui-input w-full px-3 py-2.5 text-xs font-medium"
                                               />
                                            </div>

                                            {s.reelsScript && (
                                              <div className="space-y-1.5">
                                                <div className="flex items-center justify-between gap-2">
                                                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                                    GANCHO DO REELS (0-3s)
                                                  </label>
                                                  <BlockRefinePopover
                                                    fieldType="hook"
                                                    currentText={s.reelsScript.hook || ''}
                                                    canUsePro={canUseProFeatures}
                                                    context={{ projectTitle: doc.title, format: s.format, theme: s.theme }}
                                                    onRefined={(text) => {
                                                      updateSession(idx, 'reelsScript', { ...s.reelsScript, hook: text });
                                                      showToast('Gancho de Reels refinado com IA.');
                                                    }}
                                                    onError={(msg) => showToast(msg, 'error')}
                                                  />
                                                </div>
                                                <input
                                                  type="text"
                                                  value={s.reelsScript.hook || ''}
                                                  onChange={(e) =>
                                                    updateSession(idx, 'reelsScript', { ...s.reelsScript, hook: e.target.value })
                                                  }
                                                  className="ui-input w-full px-3 py-2.5 text-xs font-display italic"
                                                />
                                              </div>
                                            )}

                                            <div className="space-y-1.5">
                                               <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                                 INTENÇÃO ESTRATÉGICA
                                               </label>
                                               <input
                                                 type="text"
                                                 value={s.strategicIntent}
                                                 onChange={(e) => updateSession(idx, 'strategicIntent', e.target.value)}
                                                 placeholder="Ex: Conscientizar sobre a firmeza da pele..."
                                                 className="ui-input w-full px-3 py-2.5 text-xs"
                                               />
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                               <div className="space-y-1.5">
                                                  <div className="flex items-center justify-between gap-1">
                                                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                                      DIREÇÃO CRIATIVA
                                                    </label>
                                                    <BlockRefinePopover
                                                      fieldType="creativeDirection"
                                                      currentText={s.creativeDirection}
                                                      canUsePro={canUseProFeatures}
                                                      context={{ projectTitle: doc.title, format: s.format, theme: s.theme }}
                                                      onRefined={(text) => {
                                                        updateSession(idx, 'creativeDirection', text);
                                                        showToast('Direção criativa refinada com IA.');
                                                      }}
                                                      onError={(msg) => showToast(msg, 'error')}
                                                    />
                                                  </div>
                                                  <textarea
                                                    rows={2}
                                                    value={s.creativeDirection}
                                                    onChange={(e) => updateSession(idx, 'creativeDirection', e.target.value)}
                                                    className="ui-input w-full px-3 py-2.5 text-xs"
                                                  />
                                               </div>
                                               <div className="space-y-1.5">
                                                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                                    PSICOLOGIA DO ESPECTADOR
                                                  </label>
                                                  <textarea
                                                    rows={2}
                                                    value={s.viewerPsychology}
                                                    onChange={(e) => updateSession(idx, 'viewerPsychology', e.target.value)}
                                                    className="ui-input w-full px-3 py-2.5 text-xs"
                                                  />
                                               </div>
                                            </div>

                                            <div className="space-y-1.5">
                                               <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                                 ESTRATÉGIA DE ABORDAGEM / GANCHO
                                               </label>
                                               <input
                                                 type="text"
                                                 value={s.approachStrategy}
                                                 onChange={(e) => updateSession(idx, 'approachStrategy', e.target.value)}
                                                 className="ui-input w-full px-3 py-2.5 text-xs font-mono"
                                               />
                                            </div>

                                            <div className="space-y-1.5">
                                               <div className="flex items-center justify-between gap-2">
                                                 <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                                   LEGENDA / COPY COMPLETA
                                                 </label>
                                                 <BlockRefinePopover
                                                   fieldType="caption"
                                                   currentText={s.caption}
                                                   canUsePro={canUseProFeatures}
                                                   context={{ projectTitle: doc.title, format: s.format, theme: s.theme }}
                                                   onRefined={(text) => {
                                                     updateSession(idx, 'caption', text);
                                                     showToast('Legenda refinada com IA.');
                                                   }}
                                                   onError={(msg) => showToast(msg, 'error')}
                                                 />
                                               </div>
                                               <textarea
                                                 rows={4}
                                                 value={s.caption}
                                                 onChange={(e) => updateSession(idx, 'caption', e.target.value)}
                                                 className="ui-input w-full px-3 py-2.5 text-xs font-sans leading-relaxed"
                                               />
                                            </div>

                                            <div className="space-y-1.5">
                                               <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                                 SUGESTÕES DE STORIES (UMA POR LINHA)
                                               </label>
                                               <textarea
                                                 rows={3}
                                                 value={Array.isArray(s.storySuggestions) ? s.storySuggestions.join('\n') : ''}
                                                 onChange={(e) => updateSession(idx, 'storySuggestions', e.target.value.split('\n'))}
                                                 placeholder="Story 01&#10;Story 02&#10;Story 03"
                                                 className="ui-input w-full px-3 py-2.5 text-xs font-mono"
                                               />
                                            </div>

                                            <div className="pt-3 border-t-[1.5px] border-border-subtle dark:border-charcoal-border flex justify-end">
                                               {doc.sessions.length > 1 && (
                                                 <button
                                                   type="button"
                                                   onClick={() => removeSession(idx)}
                                                   className="font-mono text-[10px] font-semibold text-semantic-danger hover:underline tracking-[0.14em] uppercase transition-colors cursor-pointer"
                                                 >
                                                    EXCLUIR SESSÃO
                                                 </button>
                                               )}
                                            </div>
                                         </div>
                                       </RunaDisclosurePanel>
                                  </div>
                                );
                            })}
                        </div>

                        {/* Observações Gerais */}
                        <div className="space-y-2 pt-4 border-t-[1.5px] border-border-subtle dark:border-charcoal-border">
                            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                              OBSERVAÇÕES & NOTAS EDITORIAIS
                            </label>
                            <textarea
                              rows={3}
                              value={doc.observation || ''}
                              onChange={(e) => updateDoc('observation', e.target.value)}
                              placeholder="Notas finais para o designer ou cliente..."
                              className="ui-input w-full px-3.5 py-3 text-xs"
                            />
                        </div>
                     </div>
                 )}

                 {studioTab === 'estilo' && (
                     <div className="space-y-8 pb-20 page-unfold">
                          {/* Presets Curados com Trava por Plano */}
                          <div className="p-5 sm:p-6 rounded-[14px] bg-paper-subtle/75 dark:bg-charcoal-bg border-[1.5px] border-border-subtle dark:border-charcoal-border space-y-5">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                PRESETS CURADOS
                              </h3>
                              {!canUseBranding && (
                                <Link
                                  to="/#planos"
                                  className="btn-runa-secondary font-mono text-[9px] font-semibold tracking-[0.16em] uppercase px-2.5 py-1"
                                >
                                  UPGRADE ELITE
                                </Link>
                              )}
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                {Object.keys(LAYOUT_PRESETS).map(key => {
                                    const presetData = (LAYOUT_PRESETS as any)[key];
                                    const isLocked = !canUseBranding && !BASIC_PRESETS.has(key);
                                    const isSelected = layoutSettings.preset === key;
                                    return (
                                      <button
                                        key={key}
                                        type="button"
                                        onClick={() => applyPreset(key)}
                                        className={`p-3 rounded-[10px] font-sans text-[10px] font-bold uppercase tracking-[0.12em] transition-all relative flex items-center justify-between gap-2 text-left cursor-pointer ${
                                          isSelected
                                            ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary border-[2px] border-ink-primary dark:border-paper shadow-ink-sm dark:shadow-ink-sm-dark'
                                            : isLocked
                                            ? 'bg-paper/60 dark:bg-charcoal-surface/50 border-[1.5px] border-border-subtle dark:border-charcoal-border text-ink-muted dark:text-paper/40 hover:border-ink-secondary'
                                            : 'bg-paper-elevated dark:bg-charcoal-surface border-[1.5px] border-border-subtle dark:border-charcoal-border text-ink-primary dark:text-paper ui-card-hover'
                                        }`}
                                      >
                                          <span className="inline-flex items-center gap-2 min-w-0">
                                            <span
                                              className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/20 flex items-center justify-center overflow-hidden"
                                              style={{ backgroundColor: presetData.colorBackground }}
                                              aria-hidden="true"
                                            >
                                              <span
                                                className="w-1.5 h-1.5 rounded-full"
                                                style={{ backgroundColor: presetData.colorTitle }}
                                              />
                                            </span>
                                            <span className="truncate">{key.replace('_', ' ')}</span>
                                          </span>
                                          {isLocked && (
                                            <span className="inline-flex items-center gap-1 font-mono text-[8px] font-semibold tracking-wider px-1.5 py-0.5 rounded-[6px] bg-semantic-warning-bg text-semantic-warning dark:bg-semantic-warning/20 dark:text-[#E5A758] shrink-0">
                                              <Lock size={9} /> ELITE
                                            </span>
                                          )}
                                      </button>
                                    );
                                })}
                            </div>
                          </div>

                          {/* Formato de Exportação PDF */}
                          <div className="space-y-3 p-5 bg-paper-subtle/60 dark:bg-charcoal-bg/60 rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border">
                            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                              FORMATO DE EXPORTAÇÃO PDF
                            </label>
                            <div className="grid grid-cols-2 gap-2.5">
                              <button
                                type="button"
                                onClick={() => setPdfFormat('a3')}
                                className={`p-3 rounded-[10px] font-sans text-[10px] font-bold uppercase tracking-[0.1em] transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                  pdfFormat === 'a3'
                                    ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary border-[2px] border-ink-primary dark:border-paper shadow-ink-sm dark:shadow-ink-sm-dark'
                                    : 'bg-paper-elevated dark:bg-charcoal-surface border-[1.5px] border-border-subtle dark:border-charcoal-border text-ink-secondary dark:text-paper/70 ui-card-hover'
                                }`}
                              >
                                A3 Estratégico
                              </button>
                              <button
                                type="button"
                                onClick={() => setPdfFormat('mobile')}
                                className={`p-3 rounded-[10px] font-sans text-[10px] font-bold uppercase tracking-[0.1em] transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                  pdfFormat === 'mobile'
                                    ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary border-[2px] border-ink-primary dark:border-paper shadow-ink-sm dark:shadow-ink-sm-dark'
                                    : 'bg-paper-elevated dark:bg-charcoal-surface border-[1.5px] border-border-subtle dark:border-charcoal-border text-ink-secondary dark:text-paper/70 ui-card-hover'
                                }`}
                              >
                                <Smartphone size={11} />
                                Mobile (WhatsApp)
                              </button>
                            </div>
                            <p className="font-sans text-[11px] text-ink-muted dark:text-paper/50 leading-relaxed">
                              {pdfFormat === 'mobile'
                                ? 'Formato vertical Mobile-First (118mm) otimizado para leitura rápida no WhatsApp.'
                                : 'Formato A3 Estratégico (297mm) em alta definição, sem cortes laterais.'}
                            </p>
                          </div>

                          {renderColorPicker('Fundo', 'colorBackground')}
                          {renderFontSelector('Tipografia de Título', 'fontTitle')}
                          {renderFontSelector('Tipografia de Corpo', 'fontBody')}

                          {/* Branding: Marca d'água */}
                          <div className="space-y-4 p-5 bg-paper-subtle/60 dark:bg-charcoal-bg/60 rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                BRANDING · MARCA D'ÁGUA
                              </label>
                              {!canUseBranding && (
                                <span className="inline-flex items-center gap-1 font-mono text-[9px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-[6px] bg-semantic-warning-bg text-semantic-warning dark:bg-semantic-warning/20 dark:text-[#E5A758]">
                                  <Lock size={9} /> ELITE
                                </span>
                              )}
                            </div>

                            {canUseBranding ? (
                              <div className="space-y-4">
                                <div className="flex items-center gap-2">
                                  <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 px-4 py-3 rounded-[10px] border-[1.5px] border-dashed border-border-input dark:border-charcoal-border font-sans text-[11px] font-bold uppercase tracking-[0.12em] text-ink-primary dark:text-paper hover:border-ink-primary dark:hover:border-paper transition-all bg-paper-elevated dark:bg-charcoal-surface">
                                    <Upload size={14} />
                                    <span>Enviar Logo (máx. 1.5MB)</span>
                                    <input
                                      type="file"
                                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                      onChange={handleWatermarkUpload}
                                      className="hidden"
                                    />
                                  </label>
                                  {layoutSettings.watermarkImage && (
                                    <button
                                      type="button"
                                      onClick={() => updateLayout('watermarkImage', '')}
                                      className="p-3 rounded-[10px] border-[1.5px] border-semantic-danger/40 text-semantic-danger bg-semantic-danger-bg/60 dark:bg-semantic-danger/15 hover:bg-semantic-danger hover:text-paper transition-colors cursor-pointer"
                                      title="Remover marca d'água"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  )}
                                </div>

                                <div className="space-y-1.5">
                                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                    OU URL DA IMAGEM (HTTPS)
                                  </label>
                                  <input
                                    type="url"
                                    value={layoutSettings.watermarkImage?.startsWith('data:') ? '' : (layoutSettings.watermarkImage || '')}
                                    onChange={(e) => updateLayout('watermarkImage', e.target.value)}
                                    placeholder="https://suaagencia.com/logo.png"
                                    className="ui-input w-full px-3.5 py-2.5 text-xs"
                                  />
                                </div>

                                <div className="space-y-2">
                                  <div className="flex justify-between items-center text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                    <span>OPACIDADE DA MARCA D'ÁGUA</span>
                                    <span className="font-mono text-ink-primary dark:text-paper inline-flex items-center">
                                      <RunaSlidingNumber number={Math.round((layoutSettings.watermarkOpacity ?? 0.12) * 100)} />%
                                    </span>
                                  </div>
                                  <RunaSlider
                                    min={0.04}
                                    max={0.5}
                                    step={0.02}
                                    value={layoutSettings.watermarkOpacity ?? 0.12}
                                    onValueChange={(val) => updateLayout('watermarkOpacity', val)}
                                    aria-label="Opacidade da marca d'água"
                                  />
                                </div>

                                <label className="flex items-center justify-between font-sans text-xs font-semibold text-ink-primary dark:text-paper cursor-pointer pt-1">
                                  <span>Aplicar escala de cinza (monocromático)</span>
                                  <input
                                    type="checkbox"
                                    checked={layoutSettings.watermarkGrayscale !== false}
                                    onChange={(e) => updateLayout('watermarkGrayscale', e.target.checked)}
                                    className="ui-checkbox"
                                  />
                                </label>
                              </div>
                            ) : (
                              <p className="font-sans text-xs text-ink-secondary dark:text-paper/55 leading-relaxed">
                                Faça upgrade para o plano <strong className="text-ink-primary dark:text-paper">Estrategista</strong> ou <strong className="text-ink-primary dark:text-paper">Agência</strong> para aplicar sua marca d'água personalizada nos documentos.
                              </p>
                            )}
                          </div>

                          {/* Assinatura Tripla */}
                          <div className="space-y-4 p-5 bg-paper-subtle/60 dark:bg-charcoal-bg/60 rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                ASSINATURA TRIPLA NO RODAPÉ
                              </label>
                              {!canUseBranding && (
                                <span className="inline-flex items-center gap-1 font-mono text-[9px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-[6px] bg-semantic-warning-bg text-semantic-warning dark:bg-semantic-warning/20 dark:text-[#E5A758]">
                                  <Lock size={9} /> ELITE
                                </span>
                              )}
                            </div>

                            <div className="space-y-3">
                              <div className="space-y-1.5">
                                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                  SOCIAL MEDIA
                                </label>
                                <input
                                  type="text"
                                  disabled={!canUseBranding}
                                  value={layoutSettings.socialMediaSignature || ''}
                                  onChange={(e) => updateLayout('socialMediaSignature', e.target.value)}
                                  placeholder="Ex: Ana Clara Silva"
                                  className="ui-input w-full px-3.5 py-2.5 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                                />
                              </div>
                              <div className="space-y-1.5">
                                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                  DESIGNER
                                </label>
                                <input
                                  type="text"
                                  disabled={!canUseBranding}
                                  value={layoutSettings.designerSignature || ''}
                                  onChange={(e) => updateLayout('designerSignature', e.target.value)}
                                  placeholder="Ex: Lucas Ferreira"
                                  className="ui-input w-full px-3.5 py-2.5 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                                />
                              </div>
                              <div className="space-y-1.5">
                                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                  AGÊNCIA
                                </label>
                                <input
                                  type="text"
                                  disabled={!canUseBranding}
                                  value={layoutSettings.agencySignature || ''}
                                  onChange={(e) => updateLayout('agencySignature', e.target.value)}
                                  placeholder="Ex: Studio Nord"
                                  className="ui-input w-full px-3.5 py-2.5 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                                />
                              </div>
                            </div>
                          </div>

                          {/* White-Label (Agência / Admin) */}
                          <div className="space-y-3 p-5 bg-paper-subtle/60 dark:bg-charcoal-bg/60 rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                                MODO WHITE-LABEL · NOME DA MARCA
                              </label>
                              {!hasWhiteLabel && (
                                <span className="inline-flex items-center gap-1 font-mono text-[9px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-[6px] bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary">
                                  <Lock size={9} /> AGÊNCIA
                                </span>
                              )}
                            </div>
                            <input
                              type="text"
                              disabled={!hasWhiteLabel}
                              value={hasWhiteLabel ? (layoutSettings.companyName || '') : 'RUNA'}
                              onChange={(e) => updateLayout('companyName', e.target.value)}
                              placeholder="Nome da sua consultoria ou agência"
                              className="ui-input w-full px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                            {!hasWhiteLabel && (
                              <p className="font-sans text-[11px] text-ink-muted dark:text-paper/50 leading-relaxed">
                                A remoção da assinatura RUNA (White-Label) é exclusiva do plano <strong className="text-ink-primary dark:text-paper">Agência</strong>.
                              </p>
                            )}
                          </div>
                     </div>
                 )}
              </div>
            </div>
          )}

          {step === 'entrada-guiada' && (
            <div className="p-7 sm:p-9 space-y-7 page-unfold pb-20 overflow-y-auto">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <button
                  onClick={() => setStep('inicio')}
                  className="btn-runa-secondary px-3.5 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] flex items-center gap-2 cursor-pointer"
                >
                  ← VOLTAR AOS FLUXOS
                </button>
                <span className="font-mono text-[9px] font-medium text-ink-muted dark:text-paper/45 tracking-[0.2em] uppercase">
                  ENGENHARIA DE PROMPT AUTOMÁTICA
                </span>
              </div>

              <div className="space-y-2 border-b-[1.5px] border-border-subtle dark:border-charcoal-border pb-5">
                <h2 className="font-display text-3xl sm:text-4xl italic font-normal text-ink-primary dark:text-paper">
                  Formulário Estratégico.
                </h2>
                <p className="font-sans text-xs text-ink-secondary dark:text-paper/60 leading-relaxed">
                  Responda aos pilares da marca ou clique nos atalhos para preencher em segundos.
                </p>
              </div>

              {renderClientIntelligenceStrip()}

              <div className="space-y-6">
                {/* NICHO */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                      NICHO DE ATUAÇÃO *
                    </label>
                  </div>
                  <input
                    type="text"
                    value={guidedForm.nicho}
                    onChange={(e) => setGuidedForm({ ...guidedForm, nicho: e.target.value })}
                    placeholder="Ex: Arquitetura de Luxo, E-commerce B2B, Dermatologia..."
                    className="ui-input w-full px-3.5 py-3 text-xs font-medium"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {["Arquitetura Luxo", "Dermatologia Estética", "E-commerce B2B", "Mentoria & Cursos"].map((chip) => {
                      const isActive = guidedForm.nicho === chip;
                      return (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setGuidedForm({ ...guidedForm, nicho: chip })}
                          className={`rounded-[6px] border-[1.5px] font-mono text-[10px] font-medium uppercase tracking-[0.08em] px-2.5 py-1 transition-all cursor-pointer ${
                            isActive
                              ? 'bg-ink-primary text-paper border-ink-primary shadow-ink-sm dark:bg-paper dark:text-ink-primary dark:border-paper dark:shadow-ink-sm-dark'
                              : 'bg-paper-subtle/75 dark:bg-charcoal-hover text-ink-secondary dark:text-paper/70 border-border-subtle dark:border-charcoal-border hover:border-ink-primary dark:hover:border-paper hover:text-ink-primary dark:hover:text-paper'
                          }`}
                        >
                          + {chip}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* PÚBLICO ALVO */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                    PÚBLICO-ALVO & DEMOGRAFIA *
                  </label>
                  <input
                    type="text"
                    value={guidedForm.publico}
                    onChange={(e) => setGuidedForm({ ...guidedForm, publico: e.target.value })}
                    placeholder="Ex: Empresários de 30 a 50 anos, mulheres buscando estética natural..."
                    className="ui-input w-full px-3.5 py-3 text-xs font-medium"
                  />
                </div>

                {/* OBJETIVO ESTRATÉGICO */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                    OBJETIVO ESTRATÉGICO DA SEMANA *
                  </label>
                  <input
                    type="text"
                    value={guidedForm.objetivo}
                    onChange={(e) => setGuidedForm({ ...guidedForm, objetivo: e.target.value })}
                    placeholder="Ex: Agendar consultas, vender mentoria, ganhar autoridade..."
                    className="ui-input w-full px-3.5 py-3 text-xs font-medium"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {["Vender Consultoria", "Ganhar Autoridade", "Gerar Leads Qualificados", "Lançamento Mastermind"].map((chip) => {
                      const isActive = guidedForm.objetivo === chip;
                      return (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setGuidedForm({ ...guidedForm, objetivo: chip })}
                          className={`rounded-[6px] border-[1.5px] font-mono text-[10px] font-medium uppercase tracking-[0.08em] px-2.5 py-1 transition-all cursor-pointer ${
                            isActive
                              ? 'bg-ink-primary text-paper border-ink-primary shadow-ink-sm dark:bg-paper dark:text-ink-primary dark:border-paper dark:shadow-ink-sm-dark'
                              : 'bg-paper-subtle/75 dark:bg-charcoal-hover text-ink-secondary dark:text-paper/70 border-border-subtle dark:border-charcoal-border hover:border-ink-primary dark:hover:border-paper hover:text-ink-primary dark:hover:text-paper'
                          }`}
                        >
                          + {chip}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* DORES E DESEJOS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                      DORES PRINCIPAIS DO PÚBLICO
                    </label>
                    <textarea
                      rows={3}
                      value={guidedForm.dores}
                      onChange={(e) => setGuidedForm({ ...guidedForm, dores: e.target.value })}
                      placeholder="Ex: Medo de resultados artificiais, falta de tempo para gestão..."
                      className="ui-input w-full px-3.5 py-2.5 text-xs font-medium"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                      DESEJOS INCONSCIENTES & ASPIRAÇÕES
                    </label>
                    <textarea
                      rows={3}
                      value={guidedForm.desejos}
                      onChange={(e) => setGuidedForm({ ...guidedForm, desejos: e.target.value })}
                      placeholder="Ex: Status social, paz mental, rejuvenescimento discreto..."
                      className="ui-input w-full px-3.5 py-2.5 text-xs font-medium"
                    />
                  </div>
                </div>

                {/* TOM DE VOZ & DIFERENCIAL */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                    TOM DE VOZ & ESTÉTICA DA MARCA
                  </label>
                  <input
                    type="text"
                    value={guidedForm.tomVoz}
                    onChange={(e) => setGuidedForm({ ...guidedForm, tomVoz: e.target.value })}
                    placeholder="Ex: Sofisticado, provocativo, minimalista, técnico..."
                    className="ui-input w-full px-3.5 py-3 text-xs font-medium"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {["Sofisticado & Minimalista", "Provocativo & Direto", "Educativo & Técnico", "Acolhedor & Humano"].map((chip) => {
                      const isActive = guidedForm.tomVoz === chip;
                      return (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setGuidedForm({ ...guidedForm, tomVoz: chip })}
                          className={`rounded-[6px] border-[1.5px] font-mono text-[10px] font-medium uppercase tracking-[0.08em] px-2.5 py-1 transition-all cursor-pointer ${
                            isActive
                              ? 'bg-ink-primary text-paper border-ink-primary shadow-ink-sm dark:bg-paper dark:text-ink-primary dark:border-paper dark:shadow-ink-sm-dark'
                              : 'bg-paper-subtle/75 dark:bg-charcoal-hover text-ink-secondary dark:text-paper/70 border-border-subtle dark:border-charcoal-border hover:border-ink-primary dark:hover:border-paper hover:text-ink-primary dark:hover:text-paper'
                          }`}
                        >
                          + {chip}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                    DIFERENCIAL OU PRODUTO EM DESTAQUE (OPCIONAL)
                  </label>
                  <input
                    type="text"
                    value={guidedForm.diferencial}
                    onChange={(e) => setGuidedForm({ ...guidedForm, diferencial: e.target.value })}
                    placeholder="Ex: Protocolo exclusivo Ultraformer III, Método Autoral..."
                    className="ui-input w-full px-3.5 py-3 text-xs font-medium"
                  />
                </div>

                {renderSeasonalRadarWidget()}
              </div>

              <button
                onClick={handleGenerateGuided}
                disabled={loading || !guidedForm.nicho.trim() || !guidedForm.objetivo.trim()}
                className="btn-runa-primary w-full py-4 px-6 font-sans font-bold uppercase tracking-[0.18em] text-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? 'ARQUITETANDO COM IA...' : 'ARQUITETAR PLANO ESTRATÉGICO'}
              </button>
            </div>
          )}

          {(step === 'entrada-livre' || step === 'entrada-texto') && (
            <div className="p-7 sm:p-9 space-y-7 page-unfold pb-20">
                <button
                  onClick={() => setStep('inicio')}
                  className="btn-runa-secondary px-3.5 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
                >
                  ← VOLTAR
                </button>
                {renderClientIntelligenceStrip()}
                <div className="space-y-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                    BRIEFING LIVRE
                  </label>
                  <textarea
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      className="ui-input w-full h-96 p-5 text-sm leading-relaxed"
                      placeholder="Briefing..."
                  />
                </div>
                {renderSeasonalRadarWidget()}
                <button
                  onClick={() => handleGenerate(step === 'entrada-texto' ? 'structural' : 'generative')}
                  disabled={loading}
                  className="btn-runa-primary w-full py-4 px-6 font-sans font-bold uppercase tracking-[0.18em] text-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                    {loading ? 'ARQUITETANDO...' : 'GERAR'}
                </button>
            </div>
          )}

          {step === 'entrada-diagnostico' && (
            <div className="p-7 sm:p-9 space-y-6 page-unfold pb-20">
              <button
                onClick={() => setStep('inicio')}
                className="btn-runa-secondary px-3.5 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
              >
                ← VOLTAR
              </button>

              <div className="space-y-2 border-b-[1.5px] border-border-subtle dark:border-charcoal-border pb-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted dark:text-paper/50 block">
                  MODO PROPOSTA · FECHAMENTO DE CONTRATO
                </span>
                <h2 className="font-display text-3xl italic font-normal text-ink-primary dark:text-paper">
                  Diagnóstico Pré-Venda
                </h2>
                <p className="font-sans text-xs text-ink-secondary dark:text-paper/65 leading-relaxed">
                  Gere um mini-dossiê executivo (diagnóstico + 3 pautas demonstrativas) para impressionar o prospecto na reunião comercial.
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                    NOME DO PROSPECTO / EMPRESA *
                  </label>
                  <input
                    type="text"
                    value={diagnosticForm.cliente}
                    onChange={(e) => setDiagnosticForm({ ...diagnosticForm, cliente: e.target.value })}
                    placeholder="Ex: Instituto OdontoPrime · Dr. Marcelo"
                    className="ui-input w-full px-3.5 py-2.5 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                    NICHO & POSICIONAMENTO *
                  </label>
                  <input
                    type="text"
                    value={diagnosticForm.nicho}
                    onChange={(e) => setDiagnosticForm({ ...diagnosticForm, nicho: e.target.value })}
                    placeholder="Ex: Odontologia estética de alto padrão em São Paulo"
                    className="ui-input w-full px-3.5 py-2.5 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                    DIAGNÓSTICO DO PERFIL ATUAL (GARGALOS)
                  </label>
                  <textarea
                    rows={3}
                    value={diagnosticForm.perfilAtual}
                    onChange={(e) => setDiagnosticForm({ ...diagnosticForm, perfilAtual: e.target.value })}
                    placeholder="Ex: Posts técnicos demais, sem posicionamento visual claro, baixa conversão de direct..."
                    className="ui-input w-full px-3.5 py-2.5 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                    OBJETIVO COMERCIAL DA PROPOSTA
                  </label>
                  <input
                    type="text"
                    value={diagnosticForm.objetivoComercial}
                    onChange={(e) => setDiagnosticForm({ ...diagnosticForm, objetivoComercial: e.target.value })}
                    placeholder="Ex: Elevar percepção de valor e gerar agendamentos qualificados de lentes"
                    className="ui-input w-full px-3.5 py-2.5 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/65">
                    DIFERENCIAIS & OPORTUNIDADES OCULTAS
                  </label>
                  <textarea
                    rows={2}
                    value={diagnosticForm.diferenciais}
                    onChange={(e) => setDiagnosticForm({ ...diagnosticForm, diferenciais: e.target.value })}
                    placeholder="Ex: 15 anos de experiência, laboratório próprio, atendimento boutique..."
                    className="ui-input w-full px-3.5 py-2.5 text-xs"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleGenerateDiagnostic}
                disabled={loading || !diagnosticForm.cliente.trim() || !diagnosticForm.nicho.trim()}
                className="btn-runa-primary w-full py-4 px-6 font-sans font-bold uppercase tracking-[0.18em] text-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? 'GERANDO MINI-DOSSIÊ...' : 'GERAR DIAGNÓSTICO PRÉ-VENDA'}
              </button>
            </div>
          )}
        </aside>

        {/* Barra de Redimensionamento e Ocultação/Exibição fixa na mesma posição (apenas desktop) */}
        <div
          onMouseDown={!isPanelCollapsed ? handleMouseDownResize : undefined}
          className={`no-print hidden md:flex group relative w-4 bg-paper-subtle/75 dark:bg-charcoal-bg border-r-[1.5px] border-border-subtle dark:border-charcoal-border flex-col items-center justify-center transition-all z-30 select-none ${
            !isPanelCollapsed
              ? `hover:w-5 hover:bg-border-subtle/80 dark:hover:bg-charcoal-hover cursor-col-resize ${
                  isResizing ? 'bg-border-subtle dark:bg-charcoal-hover w-5' : ''
                }`
              : 'w-5 bg-paper-subtle/90 dark:bg-charcoal-surface/90'
          }`}
          title={
            isPanelCollapsed
              ? 'Exibir formulário'
              : 'Arraste para redimensionar a largura do formulário'
          }
        >
          {!isPanelCollapsed && (
            <div className="w-1 h-10 rounded-full bg-border-input dark:bg-charcoal-border group-hover:bg-ink-primary dark:group-hover:bg-paper transition-colors mb-4" />
          )}

          {/* Botão unificado Ocultar / Exibir Formulário (sempre no mesmo lugar) + hint ao passar o mouse */}
          <div className="relative group/toggle flex items-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsPanelCollapsed((prev) => !prev);
              }}
              className="w-7 h-7 rounded-full bg-paper-elevated dark:bg-charcoal-surface border-[1.5px] border-ink-primary dark:border-paper shadow-ink-sm dark:shadow-ink-sm-dark flex items-center justify-center text-ink-primary dark:text-paper transition-transform hover:scale-110 cursor-pointer"
              aria-label={isPanelCollapsed ? 'Exibir formulário' : 'Ocultar formulário'}
            >
              {isPanelCollapsed ? <PanelLeftOpen size={13} /> : <PanelLeftClose size={13} />}
            </button>

            <span
              role="tooltip"
              className="pointer-events-none absolute left-full ml-2.5 whitespace-nowrap px-2.5 py-1 rounded-[7px] bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary font-mono text-[10px] font-semibold tracking-[0.1em] uppercase shadow-ink-sm opacity-0 -translate-x-1 group-hover/toggle:opacity-100 group-hover/toggle:translate-x-0 transition-all duration-150 z-50"
            >
              {isPanelCollapsed ? 'Exibir formulário' : 'Ocultar formulário'}
            </span>
          </div>
        </div>

        {/* Preview Area — Canvas Papel com SketchDotGrid */}
        <section className="flex-1 min-w-0 bg-paper dark:bg-charcoal-bg overflow-y-auto p-3 sm:p-8 md:p-12 transition-colors duration-300 relative scroll-smooth">
            <SketchDotGrid opacity={0.07} />

            {/* Header Flutuante de Projeto — Glass com blur sincronizado ao tema e alto contraste garantido */}
            <div className="sticky top-0 -mt-3 sm:-mt-8 md:-mt-12 -mx-3 sm:-mx-8 md:-mx-12 mb-5 sm:mb-8 px-3 sm:px-6 py-2.5 sm:py-4 z-30 bg-paper/85 dark:bg-charcoal-bg/85 backdrop-blur-md border-b-[1.5px] border-border-subtle dark:border-charcoal-border flex items-center justify-between gap-2 sm:gap-4 transition-colors duration-200">
                <div className="flex items-center gap-2 sm:gap-3.5 min-w-0 flex-1">
                    {/* No mobile: alternar formulário / visualização */}
                    <button
                      type="button"
                      onClick={() => setIsPanelCollapsed((prev) => !prev)}
                      className="md:hidden btn-runa-primary flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[10px] font-semibold tracking-[0.12em] uppercase shrink-0 cursor-pointer"
                      title={isPanelCollapsed ? 'Exibir formulário' : 'Ocultar formulário'}
                    >
                      {isPanelCollapsed ? <PanelLeftOpen size={13} /> : <PanelLeftClose size={13} />}
                      <span>{isPanelCollapsed ? 'FORM' : 'DOC'}</span>
                    </button>
                    <span className="hidden sm:inline font-mono text-[10px] font-semibold tracking-[0.22em] uppercase shrink-0 text-ink-secondary dark:text-paper/65">
                      PROJETO ATIVO
                    </span>
                    {doc && (
                      <h3
                        className="font-display text-sm sm:text-lg italic font-semibold text-ink-primary dark:text-paper truncate min-w-0"
                        title={doc.title}
                      >
                        {doc.title}
                      </h3>
                    )}
                </div>
                {doc && (
                  <>
                    {/* Ações compactas no mobile (1 linha limpa sem ocupar 1/3 da tela) */}
                    <div data-tour="studio-actions" className="flex md:hidden items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => saveToBackend(doc, layoutSettings)}
                        className="btn-runa-secondary p-2 cursor-pointer"
                        title="Salvar projeto"
                        aria-label="Salvar projeto"
                      >
                        <Save size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={exportAsPDF}
                        disabled={exporting}
                        className="btn-runa-primary inline-flex items-center gap-1.5 px-3 py-2 font-sans text-[10px] font-bold uppercase tracking-[0.12em] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {exporting && <Loader2 size={12} className="animate-spin shrink-0" />}
                        <span>{exporting ? 'PDF...' : 'PDF'}</span>
                      </button>
                      <RunaDropdownMenu>
                        <RunaDropdownMenuTrigger asChild>
                          <button
                            type="button"
                            className="btn-runa-secondary p-2 cursor-pointer"
                            aria-label="Mais ações do projeto"
                            title="Mais ações do projeto"
                          >
                            <MoreHorizontal size={15} />
                          </button>
                        </RunaDropdownMenuTrigger>
                        <RunaDropdownMenuContent align="end">
                          <RunaDropdownMenuLabel>AÇÕES DO PROJETO</RunaDropdownMenuLabel>
                          <RunaDropdownMenuItem onSelect={() => setTeleprompterOpen(true)}>
                            <Film size={13} />
                            <span>Teleprompter</span>
                          </RunaDropdownMenuItem>
                          {canUseProFeatures && (
                            <>
                              <RunaDropdownMenuItem
                                onSelect={() => {
                                  setShareModalOpen(true);
                                  refreshActiveProjectMeta();
                                }}
                              >
                                <Share2 size={13} />
                                <span>Aprovação do cliente</span>
                              </RunaDropdownMenuItem>
                              <RunaDropdownMenuItem
                                onSelect={() => {
                                  setProposalModalOpen(true);
                                  refreshActiveProjectMeta();
                                }}
                              >
                                <Award size={13} />
                                <span>Proposta comercial</span>
                              </RunaDropdownMenuItem>
                              <RunaDropdownMenuItem
                                onSelect={() => {
                                  setProductionModalOpen(true);
                                  refreshActiveProjectMeta();
                                }}
                              >
                                <Layers size={13} />
                                <span>Modo produção</span>
                              </RunaDropdownMenuItem>
                            </>
                          )}
                          <RunaDropdownMenuSeparator />
                          <RunaDropdownMenuItem onSelect={() => setStudioTourOpen(true)}>
                            <Compass size={13} />
                            <span>Tour guiado</span>
                          </RunaDropdownMenuItem>
                          <RunaDropdownMenuItem onSelect={resetAll}>
                            <FilePlus2 size={13} />
                            <span>Novo projeto</span>
                          </RunaDropdownMenuItem>
                        </RunaDropdownMenuContent>
                      </RunaDropdownMenu>
                    </div>

                    {/* Ações completas no desktop */}
                    <div data-tour="studio-actions" className="hidden md:flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
                        <RunaTourTrigger onClick={() => setStudioTourOpen(true)} label="Tour" />
                        <button
                            onClick={resetAll}
                            className="btn-runa-secondary px-3.5 py-2 font-sans text-[10px] font-bold uppercase tracking-[0.14em] cursor-pointer"
                        >
                            NOVO
                        </button>
                        <button
                            onClick={() => setTeleprompterOpen(true)}
                            className="btn-runa-secondary px-3.5 py-2 font-sans text-[10px] font-bold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer"
                            title="Abrir Modo Teleprompter e Folha de Gravação de Reels"
                        >
                            <Film size={12} />
                            <span>TELEPROMPTER</span>
                        </button>
                        {canUseProFeatures && (
                          <>
                            <button
                                onClick={() => {
                                  setShareModalOpen(true);
                                  refreshActiveProjectMeta();
                                }}
                                className="btn-runa-secondary px-3.5 py-2 font-sans text-[10px] font-bold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer"
                                title="Link Interativo de Aprovação de Pauta"
                            >
                                <Share2 size={12} />
                                <span>APROVAÇÃO</span>
                                {shareInfo.shareEnabled && (
                                  <span
                                    className={`w-2 h-2 rounded-full ${
                                      shareInfo.approvalStatus === 'APPROVED'
                                        ? 'bg-semantic-success'
                                        : shareInfo.approvalStatus === 'CHANGES_REQUESTED'
                                        ? 'bg-semantic-warning'
                                        : 'bg-ink-primary dark:bg-paper'
                                    }`}
                                  />
                                )}
                            </button>
                            <button
                                onClick={() => {
                                  setProposalModalOpen(true);
                                  refreshActiveProjectMeta();
                                }}
                                className="btn-runa-secondary px-3.5 py-2 font-sans text-[10px] font-bold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer"
                                title="Proposta Comercial Interativa com Read Receipt"
                            >
                                <Award size={12} />
                                <span>PROPOSTA</span>
                                {proposalInfo.proposalEnabled && (
                                  <span
                                    className={`w-2 h-2 rounded-full ${
                                      proposalInfo.proposalStatus === 'ACCEPTED'
                                        ? 'bg-semantic-success'
                                        : 'bg-ink-primary dark:bg-paper'
                                    }`}
                                  />
                                )}
                            </button>
                            <button
                                onClick={() => {
                                  setProductionModalOpen(true);
                                  refreshActiveProjectMeta();
                                }}
                                className="btn-runa-secondary px-3.5 py-2 font-sans text-[10px] font-bold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer"
                                title="Modo Produção / Handoff para Designer e Editor"
                            >
                                <Layers size={12} />
                                <span>PRODUÇÃO</span>
                                {productionInfo.productionEnabled && (
                                  <span className="w-2 h-2 rounded-full bg-ink-primary dark:bg-paper" />
                                )}
                            </button>
                          </>
                        )}
                        <button
                            onClick={() => saveToBackend(doc, layoutSettings)}
                            className="btn-runa-secondary px-3.5 py-2 font-sans text-[10px] font-bold uppercase tracking-[0.14em] cursor-pointer"
                        >
                            SALVAR
                        </button>
                        <button
                            onClick={exportAsPDF}
                            disabled={exporting}
                            className="btn-runa-primary inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 font-sans text-[10px] font-bold uppercase tracking-[0.16em] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                        >
                            {exporting && <Loader2 size={12} className="animate-spin shrink-0" />}
                            <span>
                              {exporting
                                ? 'GERANDO PDF...'
                                : `EXPORTAR ${pdfFormat === 'mobile' ? 'MOBILE' : 'A3'}`}
                            </span>
                        </button>
                    </div>
                  </>
                )}
            </div>

            {doc ? (
                <>
                <div
                  className={`relative z-10 mx-auto shadow-ink-lg dark:shadow-ink-lg-dark border-[1.5px] border-border-subtle dark:border-charcoal-border bg-white rounded-[6px] ${
                    exporting ? 'max-w-none overflow-visible w-fit' : 'max-w-4xl overflow-hidden'
                  }`}
                  data-tour="studio-preview"
                >
                    <DocumentPreview
                      doc={doc}
                      settings={layoutSettings}
                      exportMode={exporting ? pdfFormat : null}
                      interactiveCanvas={!exporting}
                      isEdited={isDocEdited}
                      editedAt={docEditedAt}
                      onUpdateDoc={updateDoc}
                      onUpdateSession={updateSession}
                      onDuplicateSession={(idx) => {
                        if (!doc) return;
                        const source = doc.sessions[idx];
                        if (!source) return;
                        const copy: SessionPlan = JSON.parse(JSON.stringify(source));
                        copy.session = `${layoutSettings.sessionLabelType.toUpperCase()} ${String(doc.sessions.length + 1).padStart(2, '0')}`;
                        const next = [...doc.sessions];
                        next.splice(idx + 1, 0, copy);
                        setDoc({ ...doc, sessions: next });
                        setIsDocEdited(true);
                        setDocEditedAt(new Date().toISOString());
                        showToast('Sessão duplicada com sucesso.');
                      }}
                      onRemoveSession={removeSession}
                      onNotify={(msg, type = 'success') => showToast(msg, type)}
                      canUsePro={canUseProFeatures}
                      clientId={selectedClientId}
                      toneOfVoice={activeClient?.toneOfVoice || guidedForm.tomVoz || undefined}
                    />
                </div>
                {!canUseProFeatures && !exporting && (
                  <div className="no-print relative z-10 max-w-4xl mx-auto mt-6 p-4 sm:p-5 rounded-[14px] border-[1.5px] border-dashed border-border-subtle dark:border-charcoal-border bg-paper-elevated/85 dark:bg-charcoal-surface/85 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Lock size={13} className="text-ink-muted dark:text-paper/55 shrink-0" />
                        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-primary dark:text-paper">
                          Recursos indisponíveis no seu plano atual
                        </span>
                        <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] px-2 py-0.5 rounded-full bg-ink-primary/10 dark:bg-paper/10 text-ink-secondary dark:text-paper/75">
                          Estrategista & Agência
                        </span>
                      </div>
                      <p className="text-xs text-ink-secondary dark:text-paper/70 leading-relaxed">
                        <strong>Link de Aprovação sem login</strong>, <strong>Proposta Comercial interativa</strong>, <strong>Modo Produção (handoff)</strong>, <strong>Edição cirúrgica com IA</strong> e <strong>Diagnóstico Pré-Venda</strong> não estão inclusos no plano atual.
                      </p>
                    </div>
                    <Link
                      to="/#planos"
                      className="btn-runa-primary shrink-0 inline-flex items-center justify-center px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.14em]"
                    >
                      Conhecer planos
                    </Link>
                  </div>
                )}
                </>
            ) : (
                <div className="relative z-10 min-h-[70vh] h-full flex flex-col items-center justify-center text-center space-y-7 page-unfold">
                    <RunaLogo variant="icon" size={96} className="opacity-[0.10]" />
                    <div className="space-y-3">
                        <h3 className="font-display text-4xl sm:text-5xl italic font-normal text-ink-primary/40 dark:text-paper/35 tracking-tight">
                          Runa Studio
                        </h3>
                        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.28em] text-ink-muted dark:text-paper/45">
                          SELECIONE UM FLUXO PARA COMEÇAR
                        </p>
                    </div>

                    <div className="flex flex-wrap justify-center gap-10 sm:gap-12 pt-6 opacity-55">
                        <div className="flex flex-col items-center gap-2.5">
                            <span className="font-mono text-xs font-semibold border-[1.5px] border-ink-primary dark:border-paper rounded-full w-9 h-9 flex items-center justify-center text-ink-primary dark:text-paper">
                              01
                            </span>
                            <span className="font-mono text-[9px] font-medium tracking-[0.18em] uppercase text-ink-secondary dark:text-paper/75">
                              INTELIGÊNCIA
                            </span>
                        </div>
                        <div className="flex flex-col items-center gap-2.5">
                            <span className="font-mono text-xs font-semibold border-[1.5px] border-ink-primary dark:border-paper rounded-full w-9 h-9 flex items-center justify-center text-ink-primary dark:text-paper">
                              02
                            </span>
                            <span className="font-mono text-[9px] font-medium tracking-[0.18em] uppercase text-ink-secondary dark:text-paper/75">
                              ESTRUTURA
                            </span>
                        </div>
                        <div className="flex flex-col items-center gap-2.5">
                            <span className="font-mono text-xs font-semibold border-[1.5px] border-ink-primary dark:border-paper rounded-full w-9 h-9 flex items-center justify-center text-ink-primary dark:text-paper">
                              03
                            </span>
                            <span className="font-mono text-[9px] font-medium tracking-[0.18em] uppercase text-ink-secondary dark:text-paper/75">
                              REDAÇÃO
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </section>
      </main>

      {doc && (
        <TeleprompterModal
          isOpen={teleprompterOpen}
          onClose={() => setTeleprompterOpen(false)}
          doc={doc}
        />
      )}

      {/* Modal Link Interativo de Aprovação de Pauta via Portal */}
      {shareModalOpen &&
        doc &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] bg-[#1A1817]/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShareModalOpen(false);
            }}
          >
            <div className="w-full max-w-lg rounded-[16px] border-[1.5px] border-ink-primary dark:border-paper bg-paper-elevated dark:bg-charcoal-surface shadow-ink-lg overflow-hidden">
            <div className="px-6 py-5 border-b-[1.5px] border-border-subtle dark:border-charcoal-border flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted dark:text-paper/50 block">
                  APROVAÇÃO EM 1 CLIQUE SEM LOGIN
                </span>
                <h3 className="font-display text-2xl font-bold text-ink-primary dark:text-paper">
                  Enviar Pauta ao Cliente
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                className="p-2 rounded-[10px] text-ink-secondary dark:text-paper/70 hover:bg-paper-subtle dark:hover:bg-charcoal-hover cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {!canUseProFeatures ? (
                <div className="p-4 rounded-[12px] bg-semantic-warning-bg/70 border border-semantic-warning/40 space-y-3">
                  <p className="text-xs text-semantic-warning leading-relaxed">
                    O <strong>Link Interativo de Aprovação de Pauta</strong> é exclusivo dos planos <strong>Estrategista</strong> e <strong>Agência</strong>. Seu cliente abre no celular sem login e aprova ou pede ajuste em cada sessão.
                  </p>
                  <Link
                    to="/#planos"
                    className="btn-runa-primary inline-flex items-center px-4 py-2 text-[10px] font-bold uppercase tracking-[0.14em]"
                  >
                    Ver Planos
                  </Link>
                </div>
              ) : (
                <>
                  <p className="text-xs text-ink-secondary dark:text-paper/70 leading-relaxed">
                    Envie este link elegante pelo WhatsApp. Seu cliente visualiza a estratégia completa sem precisar criar conta e clica em <strong>Aprovar</strong> ou <strong>Pedir Ajuste</strong> em cada pauta.
                  </p>

                  {shareInfo.shareEnabled && shareInfo.shareToken ? (
                    <div className="space-y-4">
                      <div className="p-3 rounded-[10px] bg-paper dark:bg-charcoal-bg border border-border-subtle dark:border-charcoal-border flex items-center justify-between gap-2">
                        <code className="font-mono text-[11px] text-ink-primary dark:text-paper truncate">
                          {`${window.location.origin}/aprovar/${shareInfo.shareToken}`}
                        </code>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(
                              `${window.location.origin}/aprovar/${shareInfo.shareToken}`
                            );
                            showToast('Link de aprovação copiado!');
                          }}
                          className="btn-runa-primary px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <Copy size={12} />
                          <span>Copiar</span>
                        </button>
                      </div>

                      {/* WhatsApp 1-Clique */}
                      <div className="p-4 rounded-[12px] bg-paper-subtle/70 dark:bg-charcoal-bg/70 border-[1.5px] border-border-subtle dark:border-charcoal-border space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-primary dark:text-paper inline-flex items-center gap-1.5">
                            <MessageCircle size={12} /> WHATSAPP 1-CLIQUE
                          </span>
                          <span className="font-mono text-[9px] text-ink-muted dark:text-paper/50 uppercase tracking-[0.1em]">
                            {activeClientWhatsapp ? activeClientWhatsapp : 'Abre no WhatsApp'}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <button
                            type="button"
                            disabled={sendingWhatsAppKey !== null}
                            onClick={() => {
                              const url = `${window.location.origin}/aprovar/${shareInfo.shareToken}`;
                              const text = buildApprovalWhatsAppMessage({
                                clientName: activeClient?.name,
                                projectName: doc.title,
                                url,
                              });
                              handleSendWhatsApp('approval', activeClientWhatsapp, text);
                            }}
                            className="btn-runa-secondary px-2.5 py-2 text-[10px] font-bold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                          >
                            <Send size={11} />
                            <span>{sendingWhatsAppKey === 'approval' ? 'Enviando...' : 'Enviar Pauta'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={sendingWhatsAppKey !== null}
                            onClick={() => {
                              const url = `${window.location.origin}/aprovar/${shareInfo.shareToken}`;
                              const text = buildReminderWhatsAppMessage({
                                clientName: activeClient?.name,
                                projectName: doc.title,
                                url,
                              });
                              handleSendWhatsApp('reminder', activeClientWhatsapp, text);
                            }}
                            className="btn-runa-secondary px-2.5 py-2 text-[10px] font-bold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                          >
                            <Clock size={11} />
                            <span>{sendingWhatsAppKey === 'reminder' ? 'Enviando...' : 'Lembrete 48h'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={sendingWhatsAppKey !== null}
                            onClick={() => {
                              const url = `${window.location.origin}/aprovar/${shareInfo.shareToken}`;
                              const reelsCount = doc.sessions.filter(
                                (s) => (s.format || '').toUpperCase().includes('REEL')
                              ).length;
                              const text = buildRecordingDayWhatsAppMessage({
                                clientName: activeClient?.name,
                                projectName: doc.title,
                                reelsCount,
                                url,
                              });
                              handleSendWhatsApp('recording', activeClientWhatsapp, text);
                            }}
                            className="btn-runa-secondary px-2.5 py-2 text-[10px] font-bold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                          >
                            <Film size={11} />
                            <span>{sendingWhatsAppKey === 'recording' ? 'Enviando...' : 'Dia de Gravação'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                        <a
                          href={`/aprovar/${shareInfo.shareToken}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-runa-secondary px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5"
                        >
                          <ExternalLink size={12} />
                          <span>Visualizar como Cliente</span>
                        </a>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={shareLoading}
                            onClick={() => handleToggleShare(true, true)}
                            className="btn-runa-secondary px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1 cursor-pointer"
                            title="Gerar novo link (invalida o anterior)"
                          >
                            <RefreshCw size={11} />
                            <span>Novo Link</span>
                          </button>
                          <button
                            type="button"
                            disabled={shareLoading}
                            onClick={() => handleToggleShare(false)}
                            className="px-3 py-2 rounded-[10px] border border-semantic-danger/40 text-semantic-danger text-[10px] font-bold uppercase tracking-[0.12em] hover:bg-semantic-danger hover:text-white transition-colors cursor-pointer"
                          >
                            Desativar
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={shareLoading}
                      onClick={() => handleToggleShare(true)}
                      className="btn-runa-primary w-full py-3.5 text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      <Share2 size={14} />
                      <span>{shareLoading ? 'Ativando link...' : 'Gerar Link de Aprovação Agora'}</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal Proposta Comercial Interativa via Portal */}
      {proposalModalOpen &&
        doc &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] bg-[#1A1817]/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setProposalModalOpen(false);
            }}
          >
            <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-[16px] border-[1.5px] border-ink-primary dark:border-paper bg-paper-elevated dark:bg-charcoal-surface shadow-ink-lg overflow-hidden">
              <div className="px-6 py-5 border-b-[1.5px] border-border-subtle dark:border-charcoal-border flex items-center justify-between shrink-0">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted dark:text-paper/50 block">
                    FECHAMENTO COMERCIAL &amp; READ RECEIPT
                  </span>
                  <h3 className="font-display text-2xl font-bold text-ink-primary dark:text-paper">
                    Proposta Comercial Interativa
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setProposalModalOpen(false)}
                  className="p-2 rounded-[10px] text-ink-secondary dark:text-paper/70 hover:bg-paper-subtle dark:hover:bg-charcoal-hover cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-5 overflow-y-auto flex-1">
                {!canUseProFeatures ? (
                  <div className="p-4 rounded-[12px] bg-semantic-warning-bg/70 border border-semantic-warning/40 space-y-3">
                    <p className="text-xs text-semantic-warning leading-relaxed">
                      A <strong>Proposta Comercial Interativa</strong> com pacotes de investimento, rastreamento de leitura e aceite em 1 clique é exclusiva dos planos <strong>Estrategista</strong> e <strong>Agência</strong>.
                    </p>
                    <Link
                      to="/#planos"
                      className="btn-runa-primary inline-flex items-center px-4 py-2 text-[10px] font-bold uppercase tracking-[0.14em]"
                    >
                      Ver Planos
                    </Link>
                  </div>
                ) : (
                  <>
                    {/* Barra Live Read Receipt */}
                    {proposalInfo.proposalEnabled && (
                      <div className="p-4 rounded-[12px] bg-paper dark:bg-charcoal-bg border-[1.5px] border-border-subtle dark:border-charcoal-border space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-secondary dark:text-paper/65">
                            TELEMETRIA DE LEITURA (READ RECEIPT)
                          </span>
                          {proposalInfo.proposalStatus === 'ACCEPTED' ? (
                            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] px-2.5 py-1 rounded-[6px] bg-semantic-success-bg text-semantic-success border border-semantic-success/40 dark:bg-semantic-success/20 dark:text-[#7CCBA2]">
                              <CheckCircle2 size={12} />
                              PROPOSTA ACEITA
                            </span>
                          ) : (
                            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] px-2.5 py-0.5 rounded-[6px] bg-paper-subtle dark:bg-charcoal-hover text-ink-secondary dark:text-paper/75 border border-border-subtle dark:border-charcoal-border">
                              LINK ATIVO
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                          <div className="p-3 rounded-[10px] bg-paper-subtle/60 dark:bg-charcoal-surface border border-border-subtle dark:border-charcoal-border">
                            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted dark:text-paper/50 inline-flex items-center gap-1">
                              <Eye size={10} /> VISUALIZAÇÕES
                            </span>
                            <p className="font-display text-2xl font-bold text-ink-primary dark:text-paper mt-1">
                              {proposalInfo.proposalViewsCount}
                            </p>
                          </div>
                          <div className="p-3 rounded-[10px] bg-paper-subtle/60 dark:bg-charcoal-surface border border-border-subtle dark:border-charcoal-border">
                            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted dark:text-paper/50 inline-flex items-center gap-1">
                              <Clock size={10} /> TEMPO LIDO
                            </span>
                            <p className="font-display text-2xl font-bold text-ink-primary dark:text-paper mt-1">
                              {formatReadingSeconds(proposalInfo.proposalTotalSeconds)}
                            </p>
                          </div>
                          <div className="p-3 rounded-[10px] bg-paper-subtle/60 dark:bg-charcoal-surface border border-border-subtle dark:border-charcoal-border">
                            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted dark:text-paper/50 block">
                              ÚLTIMA VISITA
                            </span>
                            <p className="font-mono text-[10px] font-semibold text-ink-primary dark:text-paper mt-2 leading-tight">
                              {proposalInfo.proposalLastViewedAt
                                ? new Date(proposalInfo.proposalLastViewedAt).toLocaleString('pt-BR', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : 'Aguardando'}
                            </p>
                          </div>
                        </div>

                        {proposalInfo.proposalStatus === 'ACCEPTED' && (
                          <div className="p-3.5 rounded-[10px] bg-semantic-success-bg/80 dark:bg-semantic-success/15 border border-semantic-success/40 flex flex-wrap items-center justify-between gap-2">
                            <div className="text-xs text-semantic-success dark:text-[#7CCBA2]">
                              <strong className="font-mono text-[10px] uppercase tracking-[0.14em] block">
                                ACEITE CONFIRMADO PELO CLIENTE
                              </strong>
                              <span className="font-sans text-xs">
                                {proposalInfo.proposalAcceptedBy || 'Cliente'} escolheu{' '}
                                <strong>{proposalInfo.proposalAcceptedPackage || 'Pacote selecionado'}</strong>
                                {proposalInfo.proposalAcceptedAt
                                  ? ` em ${new Date(proposalInfo.proposalAcceptedAt).toLocaleDateString('pt-BR')}`
                                  : ''}
                                .
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Link ativo + ações rápidas */}
                    {proposalInfo.proposalEnabled && proposalInfo.proposalToken && (
                      <div className="space-y-3">
                        <div className="p-3 rounded-[10px] bg-paper dark:bg-charcoal-bg border border-border-subtle dark:border-charcoal-border flex items-center justify-between gap-2">
                          <code className="font-mono text-[11px] text-ink-primary dark:text-paper truncate">
                            {`${window.location.origin}/proposta/${proposalInfo.proposalToken}`}
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(
                                `${window.location.origin}/proposta/${proposalInfo.proposalToken}`
                              );
                              showToast('Link da proposta copiado!');
                            }}
                            className="btn-runa-primary px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                          >
                            <Copy size={12} />
                            <span>Copiar</span>
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={`/proposta/${proposalInfo.proposalToken}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-runa-secondary px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5"
                          >
                            <ExternalLink size={12} />
                            <span>Visualizar</span>
                          </a>
                          <button
                            type="button"
                            disabled={sendingWhatsAppKey !== null}
                            onClick={() => {
                              const url = `${window.location.origin}/proposta/${proposalInfo.proposalToken}`;
                              const text = buildProposalWhatsAppMessage({
                                clientName: activeClient?.name || proposalInfo.proposalAcceptedBy,
                                projectName: doc.title,
                                url,
                              });
                              handleSendWhatsApp('proposal', activeClientWhatsapp, text);
                            }}
                            className="btn-runa-secondary px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <Send size={12} />
                            <span>
                              {sendingWhatsAppKey === 'proposal' ? 'Enviando...' : 'Enviar no WhatsApp'}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={convertingClient}
                            onClick={handleConvertProposalToClient}
                            className="btn-runa-secondary px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <UserPlus size={12} />
                            <span>
                              {convertingClient
                                ? 'Convertendo...'
                                : 'Converter Prospecto em Cliente no Cofre'}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={proposalLoading}
                            onClick={() => handleConfigureProposal(false)}
                            className="px-3 py-2 rounded-[10px] border border-semantic-danger/40 text-semantic-danger text-[10px] font-bold uppercase tracking-[0.12em] hover:bg-semantic-danger hover:text-white transition-colors cursor-pointer"
                          >
                            Desativar
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Editor de Pacotes de Investimento */}
                    <div className="space-y-3 pt-2 border-t-[1.5px] border-border-subtle dark:border-charcoal-border">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-secondary dark:text-paper/65">
                          PACOTES DE INVESTIMENTO ({proposalPackagesDraft.length})
                        </span>
                        {proposalPackagesDraft.length < 4 && (
                          <button
                            type="button"
                            onClick={addProposalPackage}
                            className="btn-runa-secondary px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus size={11} /> Adicionar Pacote
                          </button>
                        )}
                      </div>

                      <div className="space-y-3">
                        {proposalPackagesDraft.map((pkg, idx) => (
                          <div
                            key={idx}
                            className={`p-4 rounded-[12px] border-[1.5px] space-y-3 ${
                              pkg.recommended
                                ? 'border-ink-primary dark:border-paper bg-paper dark:bg-charcoal-bg/80'
                                : 'border-border-subtle dark:border-charcoal-border bg-paper-subtle/40 dark:bg-charcoal-bg/40'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted dark:text-paper/50">
                                PACOTE 0{idx + 1}
                              </span>
                              <div className="flex items-center gap-3">
                                <label className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-primary dark:text-paper cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(pkg.recommended)}
                                    onChange={(e) =>
                                      updateProposalPackage(idx, { recommended: e.target.checked })
                                    }
                                    className="ui-checkbox"
                                  />
                                  <span>Recomendado</span>
                                </label>
                                {proposalPackagesDraft.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeProposalPackage(idx)}
                                    className="text-semantic-danger hover:underline font-mono text-[10px] uppercase tracking-wider cursor-pointer"
                                  >
                                    Remover
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <input
                                type="text"
                                value={pkg.name}
                                onChange={(e) => updateProposalPackage(idx, { name: e.target.value })}
                                placeholder="Nome do pacote"
                                className="ui-input px-3 py-2 text-xs font-semibold"
                              />
                              <input
                                type="text"
                                value={pkg.price}
                                onChange={(e) => updateProposalPackage(idx, { price: e.target.value })}
                                placeholder="Ex: R$ 4.200"
                                className="ui-input px-3 py-2 text-xs font-mono font-semibold"
                              />
                              <input
                                type="text"
                                value={pkg.period}
                                onChange={(e) => updateProposalPackage(idx, { period: e.target.value })}
                                placeholder="Ex: /mês"
                                className="ui-input px-3 py-2 text-xs font-mono"
                              />
                            </div>

                            <input
                              type="text"
                              value={pkg.description}
                              onChange={(e) =>
                                updateProposalPackage(idx, { description: e.target.value })
                              }
                              placeholder="Resumo do escopo e valor entregue..."
                              className="ui-input w-full px-3 py-2 text-xs"
                            />

                            <div className="space-y-1">
                              <label className="block font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted dark:text-paper/50">
                                ENTREGÁVEIS (1 POR LINHA)
                              </label>
                              <textarea
                                rows={3}
                                value={(pkg.features || []).join('\n')}
                                onChange={(e) =>
                                  updateProposalPackage(idx, {
                                    features: e.target.value.split('\n'),
                                  })
                                }
                                placeholder="Um entregável por linha..."
                                className="ui-input w-full px-3 py-2 text-xs leading-relaxed"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                      {!proposalInfo.proposalEnabled && (
                        <button
                          type="button"
                          disabled={convertingClient}
                          onClick={handleConvertProposalToClient}
                          className="btn-runa-secondary px-3.5 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <UserPlus size={12} />
                          <span>
                            {convertingClient ? 'Convertendo...' : 'Converter em Cliente no Cofre'}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={proposalLoading}
                        onClick={() => handleConfigureProposal(true)}
                        className="btn-runa-primary flex-1 py-3.5 px-5 text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                      >
                        <Award size={14} />
                        <span>
                          {proposalLoading
                            ? 'Salvando proposta...'
                            : proposalInfo.proposalEnabled
                            ? 'Atualizar Link da Proposta'
                            : 'Ativar Link da Proposta'}
                        </span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Modal Modo Produção / Handoff via Portal */}
      {productionModalOpen &&
        doc &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] bg-[#1A1817]/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setProductionModalOpen(false);
            }}
          >
            <div className="w-full max-w-lg rounded-[16px] border-[1.5px] border-ink-primary dark:border-paper bg-paper-elevated dark:bg-charcoal-surface shadow-ink-lg overflow-hidden">
              <div className="px-6 py-5 border-b-[1.5px] border-border-subtle dark:border-charcoal-border flex items-center justify-between">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted dark:text-paper/50 block">
                    HANDOFF PARA DESIGNER &amp; EDITOR DE VÍDEO
                  </span>
                  <h3 className="font-display text-2xl font-bold text-ink-primary dark:text-paper">
                    Modo Produção &amp; Exportação
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setProductionModalOpen(false)}
                  className="p-2 rounded-[10px] text-ink-secondary dark:text-paper/70 hover:bg-paper-subtle dark:hover:bg-charcoal-hover cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-5">
                {/* Resumo compacto do status de produção */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-[10px] bg-paper-subtle/70 dark:bg-charcoal-bg border border-border-subtle dark:border-charcoal-border text-center">
                    <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted dark:text-paper/50 block">
                      A FAZER
                    </span>
                    <span className="font-display text-2xl font-bold text-ink-primary dark:text-paper">
                      {productionSummary.todo}
                    </span>
                  </div>
                  <div className="p-3 rounded-[10px] bg-semantic-warning-bg/50 dark:bg-semantic-warning/15 border border-semantic-warning/30 text-center">
                    <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-semantic-warning block">
                      EM EDIÇÃO
                    </span>
                    <span className="font-display text-2xl font-bold text-semantic-warning">
                      {productionSummary.inProgress}
                    </span>
                  </div>
                  <div className="p-3 rounded-[10px] bg-semantic-success-bg/60 dark:bg-semantic-success/15 border border-semantic-success/35 text-center">
                    <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-semantic-success dark:text-[#7CCBA2] block">
                      PRONTAS
                    </span>
                    <span className="font-display text-2xl font-bold text-semantic-success dark:text-[#7CCBA2]">
                      {productionSummary.ready}
                    </span>
                  </div>
                </div>

                {!canUseProFeatures ? (
                  <div className="p-4 rounded-[12px] bg-semantic-warning-bg/70 border border-semantic-warning/40 space-y-3">
                    <p className="text-xs text-semantic-warning leading-relaxed">
                      O link dedicado de <strong>Modo Produção</strong> (sem dados comerciais, com cópia em 1 clique e checklist de status) está disponível nos planos <strong>Estrategista</strong> e <strong>Agência</strong>.
                    </p>
                    <Link
                      to="/#planos"
                      className="btn-runa-primary inline-flex items-center px-4 py-2 text-[10px] font-bold uppercase tracking-[0.14em]"
                    >
                      Ver Planos
                    </Link>
                  </div>
                ) : productionInfo.productionEnabled && productionInfo.productionToken ? (
                  <div className="space-y-3">
                    <div className="p-3 rounded-[10px] bg-paper dark:bg-charcoal-bg border border-border-subtle dark:border-charcoal-border flex items-center justify-between gap-2">
                      <code className="font-mono text-[11px] text-ink-primary dark:text-paper truncate">
                        {`${window.location.origin}/producao/${productionInfo.productionToken}`}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(
                            `${window.location.origin}/producao/${productionInfo.productionToken}`
                          );
                          showToast('Link de produção copiado!');
                        }}
                        className="btn-runa-primary px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <Copy size={12} />
                        <span>Copiar</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <a
                        href={`/producao/${productionInfo.productionToken}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-runa-secondary px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5"
                      >
                        <ExternalLink size={12} />
                        <span>Abrir Página</span>
                      </a>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={productionLoading}
                          onClick={() => handleToggleProduction(true, true)}
                          className="btn-runa-secondary px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1 cursor-pointer"
                          title="Gerar novo link (invalida o anterior)"
                        >
                          <RefreshCw size={11} />
                          <span>Novo Link</span>
                        </button>
                        <button
                          type="button"
                          disabled={productionLoading}
                          onClick={() => handleToggleProduction(false)}
                          className="px-3 py-2 rounded-[10px] border border-semantic-danger/40 text-semantic-danger text-[10px] font-bold uppercase tracking-[0.12em] hover:bg-semantic-danger hover:text-white transition-colors cursor-pointer"
                        >
                          Desativar
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={sendingWhatsAppKey !== null}
                      onClick={() => {
                        const url = `${window.location.origin}/producao/${productionInfo.productionToken}`;
                        const text = buildProductionWhatsAppMessage({
                          projectName: doc.title,
                          url,
                        });
                        handleSendWhatsApp('production', null, text);
                      }}
                      className="btn-runa-secondary w-full py-2.5 px-4 text-[10px] font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Send size={12} />
                      <span>
                        {sendingWhatsAppKey === 'production'
                          ? 'Preparando WhatsApp...'
                          : 'Enviar Link para Designer/Editor no WhatsApp'}
                      </span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={productionLoading}
                    onClick={() => handleToggleProduction(true)}
                    className="btn-runa-primary w-full py-3.5 text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <Layers size={14} />
                    <span>
                      {productionLoading
                        ? 'Ativando Modo Produção...'
                        : 'Ativar Link do Modo Produção'}
                    </span>
                  </button>
                )}

                {/* Exportação CSV Universal */}
                <div className="pt-4 border-t-[1.5px] border-border-subtle dark:border-charcoal-border space-y-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-secondary dark:text-paper/65 block">
                    EXPORTAÇÃO DE PLANILHA / CRONOGRAMA
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      exportEditorialToCsv(doc, doc.title);
                      showToast('CSV editorial exportado com sucesso!');
                    }}
                    className="btn-runa-secondary w-full py-3 px-4 text-[10px] font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download size={13} />
                    <span>Exportar CSV (Notion / ClickUp / Trello / mLabs)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      <ConfirmDialog
        isOpen={deleteConfirmState.isOpen}
        onClose={() => setDeleteConfirmState({ isOpen: false, projectId: null, projectName: '' })}
        onConfirm={handleConfirmDeleteProject}
        title="EXCLUIR MANUSCRITO"
        confirmationQuestion={`Tem certeza que deseja excluir o manuscrito "${deleteConfirmState.projectName}"?`}
        confirmTitle="Manuscrito Excluído"
        confirmMsg="O projeto foi removido permanentemente da sua biblioteca."
      />

      <RunaToast
        toast={
          error
            ? { id: `err-${error}`, message: error, tone: 'error' }
            : toast
            ? { id: `toast-${toast.type}-${toast.message}`, message: toast.message, tone: toast.type }
            : null
        }
        onClose={() => {
          if (error) setError(null);
          if (toast) setToast(null);
        }}
        position="bottom-center"
      />
        <RunaTour
          tourId="new-project"
          steps={NEW_PROJECT_TOUR_STEPS}
          ready={step === 'inicio' && !loading}
          open={newProjectTourOpen}
          onOpenChange={setNewProjectTourOpen}
        />

        <RunaTour
          tourId="project-studio"
          steps={PROJECT_STUDIO_TOUR_STEPS}
          ready={step === 'studio' && Boolean(doc) && !loading}
          open={studioTourOpen}
          onOpenChange={setStudioTourOpen}
        />

        {/* Overlay de carregamento durante a geração do PDF */}
        {exporting &&
          createPortal(
            <div
              role="status"
              aria-live="polite"
              className="no-print fixed inset-0 z-[9996] flex items-center justify-center p-4 bg-ink-primary/50 dark:bg-black/70 backdrop-blur-[4px]"
            >
              <div className="w-full max-w-sm rounded-[18px] border-[1.5px] border-ink-primary dark:border-paper/30 bg-paper-elevated dark:bg-charcoal-surface text-ink-primary dark:text-paper shadow-2xl p-6 sm:p-7 text-center space-y-4">
                <div className="mx-auto w-12 h-12 rounded-full border-[1.5px] border-ink-primary/20 dark:border-paper/20 bg-paper-subtle dark:bg-charcoal-hover flex items-center justify-center">
                  <Loader2 size={22} className="animate-spin text-ink-primary dark:text-paper" />
                </div>

                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-muted dark:text-paper/55">
                    DOSSIÊ RUNA · EXPORTAÇÃO
                  </p>
                  <h3 className="font-display italic text-xl sm:text-2xl font-medium">
                    Gerando seu PDF {pdfFormat === 'mobile' ? 'Mobile' : 'A3'}...
                  </h3>
                  <p className="text-xs text-ink-secondary dark:text-paper/70 leading-relaxed">
                    Montando as páginas em alta resolução. No celular isso pode levar alguns segundos — aguarde nesta tela.
                  </p>
                </div>

                <div className="h-1.5 w-full rounded-full bg-ink-primary/10 dark:bg-paper/10 overflow-hidden">
                  <div className="h-full w-2/3 rounded-full bg-ink-primary dark:bg-paper animate-pulse" />
                </div>
              </div>
            </div>,
            document.body
          )}
    </div>
  );
};

export default CreateProject;
