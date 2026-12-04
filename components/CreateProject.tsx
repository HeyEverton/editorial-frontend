import React, { useState, useCallback, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { EditorialDocument, LayoutSettings, SessionPlan } from '../types';
import { structureContent, AIWorkflowMode } from '../services/geminiService';
import { 
  getProjects, 
  createProject, 
  updateProject, 
  deleteProject, 
  Project as BackendProject,
  getProjectById
} from '../services/projectService';
import { getCurrentUser, User } from '../services/authService';
import DocumentPreview from './DocumentPreview';
import { RunaLogo } from './RunaLogo';
import { IdeaSparkLoader } from './IdeaSparkLoader';
import { SketchDotGrid } from './AtelierTextures';
import { ConfirmDialog } from './ConfirmDialog';
import { PanelLeftClose, PanelLeftOpen, Lock, Upload, Trash2, X } from 'lucide-react';

const BASIC_PRESETS = new Set(['standard', 'minimal_sand', 'minimal_gray']);

const html2pdf = (window as any).html2pdf;

type WorkflowStep = 'inicio' | 'entrada-guiada' | 'entrada-livre' | 'entrada-texto' | 'studio';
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
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingSessionIdx, setEditingSessionIdx] = useState<number | null>(null);
  const [history, setHistory] = useState<BackendProject[]>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [pdfFormat, setPdfFormat] = useState<'a4' | 'a3'>('a4');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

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
          planSlug.includes('elite') ||
          planSlug.includes('master')))
  );
  const hasWhiteLabel = Boolean(
    isAdmin ||
      (hasActivePlan &&
        (currentUser?.plan?.hasWhiteLabel || planSlug.includes('master')))
  );
  const canUseBranding = Boolean(
    isAdmin ||
      (hasActivePlan &&
        (currentUser?.plan?.hasA3Export ||
          planSlug.includes('elite') ||
          planSlug.includes('master')))
  );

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

  useEffect(() => {
    const fetchHistoryAndQueryProject = async () => {
      try {
        const projects = await getProjects();
        setHistory(projects);

        const projectIdParam = searchParams.get('id');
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
        }
      } catch (e) {
        console.error("Erro ao carregar histórico do backend", e);
      }
    };
    fetchHistoryAndQueryProject();
  }, [searchParams]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const saveToBackend = useCallback(async (
    newDoc: EditorialDocument,
    settings: LayoutSettings,
    projectIdOverride?: string | null
  ) => {
    const targetId = projectIdOverride !== undefined ? projectIdOverride : currentProjectId;
    try {
      let savedProject: BackendProject;
      if (targetId) {
        savedProject = await updateProject(targetId, newDoc.title, newDoc, settings);
        showToast('Projeto atualizado com sucesso');
      } else {
        savedProject = await createProject(newDoc.title, newDoc, settings);
        setCurrentProjectId(String(savedProject.id));
        showToast('Projeto salvo com sucesso');
      }
      
      // Refresh history
      const updatedHistory = await getProjects();
      setHistory(updatedHistory);
    } catch (e: any) {
      setError(`Erro ao salvar no backend: ${e.message}`);
    }
  }, [currentProjectId]);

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
    setLayoutSettings(project.content.settings);
    setCurrentProjectId(String(project.id));
    setStep('studio');
  };

  const handleGenerate = useCallback(async (mode: AIWorkflowMode, customInput?: string) => {
    const textToProcess = customInput || input;
    if (!textToProcess.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const structuredDoc = await structureContent(textToProcess, reference, mode);
      setDoc(structuredDoc);
      await saveToBackend(structuredDoc, layoutSettings, currentProjectId);
      setStep('studio');
    } catch (err: any) {
      setError(`Erro no processamento: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [input, reference, layoutSettings, currentProjectId, saveToBackend]);

  const updateLayout = (key: keyof LayoutSettings, value: any) => {
    setLayoutSettings(prev => ({ ...prev, [key]: value }));
  };

  const applyPreset = (presetKey: string) => {
    if (!canUseBranding && !BASIC_PRESETS.has(presetKey)) {
      showToast('Preset exclusivo dos planos Elite e Master Black.', 'error');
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
      showToast('Marca d\'água disponível nos planos Elite e Master Black.', 'error');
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
  };

  const updateSession = (idx: number, key: keyof SessionPlan, value: any) => {
    if (!doc) return;
    const newSessions = [...doc.sessions];
    newSessions[idx] = { ...newSessions[idx], [key]: value };
    setDoc({ ...doc, sessions: newSessions });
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
  };

  const removeSession = (idx: number) => {
    if (!doc || doc.sessions.length <= 1) return;
    const newSessions = doc.sessions.filter((_, i) => i !== idx);
    setDoc({ ...doc, sessions: newSessions });
    if (editingSessionIdx === idx) setEditingSessionIdx(null);
  };

  const exportAsPDF = async () => {
    const element = document.getElementById('editorial-doc');
    if (!element || !doc) return;
    const activeFormat: 'a4' | 'a3' = pdfFormat === 'a3' && hasA3Export ? 'a3' : 'a4';
    const modeClass = activeFormat === 'a3' ? 'pdf-mode-a3' : 'pdf-mode-a4';

    setExporting(true);
    try {
      element.classList.add('pdf-export-mode', modeClass);
      await new Promise(resolve => setTimeout(resolve, 600));

      const opt = {
        margin: [10, 10, 10, 10], // Margem de segurança em milímetros
        filename: `${doc.title.toLowerCase().replace(/\s+/g, '-')}-${activeFormat}-runa.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          scrollX: 0,
          scrollY: 0,
          x: 0,
          y: 0,
          windowWidth: activeFormat === 'a3' ? 1200 : 900,
          letterRendering: true
        },
        jsPDF: { unit: 'mm', format: activeFormat, orientation: 'portrait' },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
      };

      await html2pdf().set(opt).from(element).save();
      showToast(`PDF ${activeFormat.toUpperCase()} exportado com sucesso`);
    } catch (err) {
      setError('Erro ao exportar PDF.');
    } finally {
      element.classList.remove('pdf-export-mode', 'pdf-mode-a3', 'pdf-mode-a4');
      setExporting(false);
    }
  };

  const resetAll = () => {
    setDoc(null);
    setCurrentProjectId(null);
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

  const renderColorPicker = (label: string, key: keyof LayoutSettings) => (
    <div className="space-y-4">
      <label className="text-[9px] font-bold uppercase tracking-[0.2em] text-gray-400">{label}</label>
      <div className="flex flex-wrap gap-2">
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
            className={`w-8 h-8 rounded-full border transition-all ${layoutSettings[key] === color.hex ? 'ring-2 ring-black ring-offset-2 scale-110' : 'border-gray-100'}`}
            style={{ backgroundColor: color.hex }}
            title={color.name}
          />
        ))}
      </div>
    </div>
  );

  const renderFontSelector = (label: string, key: keyof LayoutSettings) => (
    <div className="space-y-4">
      <label className="text-[9px] font-bold uppercase tracking-[0.2em] text-gray-400">{label}</label>
      <select 
        value={layoutSettings[key] as string} 
        onChange={(e) => updateLayout(key, e.target.value)}
        className="w-full p-4 text-[10px] font-bold uppercase tracking-widest border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 text-black dark:text-white outline-none"
      >
        <option value="playfair">Playfair Display (Serif)</option>
        <option value="syne">Syne (Modern)</option>
        <option value="inter">Inter (Sans)</option>
        <option value="montserrat">Montserrat</option>
        <option value="caveat">Caveat (Handwriting)</option>
        <option value="cormorant">Cormorant Garamond</option>
        <option value="jetbrains">JetBrains Mono</option>
      </select>
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-[#fcfcfc] dark:bg-elite-black transition-colors duration-500 overflow-hidden relative">
      <main className="flex flex-col md:flex-row flex-1 overflow-hidden h-full relative">
        {loading && (
          <div className="absolute inset-0 z-40 backdrop-blur-md bg-white/70 dark:bg-elite-black/80 flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300">
            <div className="flex flex-col items-center justify-center space-y-6 max-w-lg">
              <p className="text-[9px] font-black tracking-[0.5em] text-gray-400 dark:text-white/40 uppercase">
                RUNA STUDIO · ARQUITETURA EDITORIAL
              </p>

              <RotatingText
                texts={[
                  'ARQUITETANDO ESTRATÉGIA',
                  'ESTRUTURANDO CONTEÚDO',
                  'APLICANDO DESIGN DE ELITE',
                  'GERANDO GANCHOS MAGNÉTICOS',
                  'REFINANDO DIREÇÃO CRIATIVA',
                  'FINALIZANDO MANUSCRITO'
                ]}
                mainClassName="px-4 py-2 sm:px-5 sm:py-2.5 bg-black dark:bg-white text-white dark:text-black font-mono text-xs sm:text-sm uppercase tracking-[0.25em] font-bold shadow-2xl justify-center"
                staggerFrom="last"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "-120%" }}
                staggerDuration={0.025}
                splitLevelClassName="overflow-hidden pb-0.5 sm:pb-1"
                transition={{ type: "spring", damping: 30, stiffness: 400 }}
                rotationInterval={2000}
                splitBy="characters"
                auto
                loop
              />

              <p className="text-[10px] text-gray-500 dark:text-white/50 tracking-[0.2em] uppercase font-light leading-relaxed">
                Sintetizando inteligência em um planejamento irrefutável...
              </p>
            </div>
          </div>
        )}
        {/* Painel Lateral de Edição (Responsivo no mobile, redimensionável e ocultável no desktop) */}
        <aside 
          style={{ ['--studio-panel-width' as any]: `${panelWidth}px` }}
          className={`no-print border-b md:border-b-0 md:border-r border-gray-100 dark:border-white/5 bg-white dark:bg-elite-dark flex flex-col overflow-y-auto shrink-0 relative transition-all duration-300 ease-out ${
            isPanelCollapsed
              ? 'h-0 md:h-auto w-0 opacity-0 overflow-hidden border-none pointer-events-none'
              : 'w-full max-h-[55vh] md:max-h-none md:w-[var(--studio-panel-width)] opacity-100'
          }`}
        >
          {step === 'inicio' && (
            <div className="p-10 space-y-12 animate-in fade-in duration-500">
               <div className="space-y-4">
                 <h2 className="serif text-6xl font-light italic text-black dark:text-white leading-tight">Seja bem-vindo.</h2>
                 <p className="text-[10px] text-gray-400 dark:text-white/40 uppercase tracking-[0.2em] leading-relaxed">
                   Transforme estratégia bruta em design irrefutável.
                 </p>
               </div>
               
               {history.length > 0 && (
                <div className="space-y-5">
                  <h3 className="text-[9px] font-bold uppercase tracking-[0.4em] text-gray-300">PROJETOS RECENTES</h3>
                  <div className="space-y-3">
                    {history.map(project => (
                      <div 
                        key={project.id} 
                        onClick={() => loadFromHistory(project)}
                        className="p-5 border border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-white/5 hover:border-black dark:hover:border-white/20 cursor-pointer transition-all flex justify-between items-center group"
                      >
                         <div className="space-y-1">
                           <p className="text-[10px] font-bold uppercase tracking-widest group-hover:underline text-black dark:text-white">{project.name}</p>
                           <p className="text-[8px] text-gray-400 uppercase font-bold">{new Date(project.updatedAt).toLocaleString('pt-BR')}</p>
                         </div>
                         <div className="flex items-center gap-3">
                           <button 
                             onClick={(e) => handleOpenDeleteDialog(e, project)}
                             className="text-[9px] text-red-500 opacity-0 group-hover:opacity-100 transition-all hover:underline"
                           >
                             EXCLUIR
                           </button>
                           <span className="text-[9px] text-black dark:text-white opacity-0 group-hover:opacity-100 transition-all">ABRIR →</span>
                         </div>
                       </div>
                    ))}
                  </div>
                </div>
               )}

              <div className="grid grid-cols-1 gap-5 pb-20">
                {[
                    { id: 'entrada-guiada', label: 'FLUXO GUIADO', title: 'FORMULÁRIO ESTRATÉGICO', desc: 'Preencha o briefing estratégico guiado e deixe a engenharia de prompt invisível agir.' },
                    { id: 'entrada-livre', label: 'FLUXO CRIATIVO', title: 'GERAR COM TEXTO LIVRE', desc: 'Explique sua ideia em um texto solto e a IA arquiteta o plano.' },
                ].map(flow => (
                    <button key={flow.id} onClick={() => setStep(flow.id as WorkflowStep)} className="group p-10 border border-gray-100 dark:border-white/5 text-left hover:border-black dark:hover:border-white/20 transition-all hover:shadow-2xl bg-gray-50/50 dark:bg-white/5">
                        <span className="text-[9px] font-bold uppercase tracking-[0.4em] text-gray-300 dark:text-white/30 group-hover:text-black dark:group-hover:text-white mb-6 block">{flow.label}</span>
                        <h3 className="serif text-2xl font-bold italic mb-3 text-black dark:text-white">{flow.title}</h3>
                        <p className="text-xs font-light text-gray-500 dark:text-white/40 leading-relaxed">{flow.desc}</p>
                    </button>
                ))}
                
                <button onClick={handleStartManual} className="group p-10 border-2 border-dashed border-gray-200 dark:border-white/10 text-left hover:border-black dark:hover:border-white/30 hover:bg-black/5 dark:hover:bg-white/5 transition-all">
                  <span className="text-[9px] font-bold uppercase tracking-[0.4em] text-black/40 dark:text-white/30 group-hover:text-black dark:group-hover:text-white mb-6 block">FLUXO EXPRESSO</span>
                  <h3 className="serif text-2xl font-bold italic mb-3 text-black dark:text-white">CRIAR DO ZERO</h3>
                  <p className="text-xs font-light text-gray-400 dark:text-white/40 leading-relaxed">Modo direto. Crie e edite seu planejamento em tempo real.</p>
                </button>
              </div>
            </div>
          )}

          {step === 'studio' && doc && (
            <div className="flex flex-col h-full bg-white dark:bg-elite-dark transition-colors duration-500">
              <nav className="flex border-b border-gray-100 dark:border-white/5 bg-gray-50 dark:bg-elite-gray">
                <button onClick={() => setStudioTab('conteudo')} className={`flex-1 py-6 text-[10px] font-bold uppercase tracking-[0.2em] relative transition-colors ${studioTab === 'conteudo' ? 'bg-white dark:bg-white/5 text-black dark:text-white' : 'text-gray-400'}`}>
                  1. CONTEÚDO
                </button>
                <button onClick={() => setStudioTab('estilo')} className={`flex-1 py-6 text-[10px] font-bold uppercase tracking-[0.2em] relative transition-colors ${studioTab === 'estilo' ? 'bg-white dark:bg-white/5 text-black dark:text-white' : 'text-gray-400'}`}>
                  2. PERSONALIZAÇÃO
                </button>
              </nav>

              <div className="p-8 flex-1 overflow-y-auto space-y-12">
                 {studioTab === 'conteudo' && (
                     <div className="space-y-8 animate-in fade-in duration-300">
                        {/* Campos Principais do Documento */}
                        <div className="space-y-4">
                            <label className="text-[9px] font-black uppercase tracking-[0.4em] text-gray-400 dark:text-white/40">TÍTULO PRINCIPAL</label>
                            <input 
                              type="text" 
                              value={doc.title} 
                              onChange={(e) => updateDoc('title', e.target.value)} 
                              className="w-full p-4 text-xs border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 dark:text-white font-bold uppercase tracking-widest outline-none focus:border-black dark:focus:border-white" 
                            />
                        </div>

                        <div className="space-y-4">
                            <label className="text-[9px] font-black uppercase tracking-[0.4em] text-gray-400 dark:text-white/40">SUBTÍTULO DE IMPACTO</label>
                            <input 
                              type="text" 
                              value={doc.subtitle || ''} 
                              onChange={(e) => updateDoc('subtitle', e.target.value)} 
                              placeholder="Insira o subtítulo estratégico..."
                              className="w-full p-4 text-xs border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 dark:text-white font-medium outline-none focus:border-black dark:focus:border-white" 
                            />
                        </div>

                        <div className="space-y-4">
                            <label className="text-[9px] font-black uppercase tracking-[0.4em] text-gray-400 dark:text-white/40">FRASE DE POSICIONAMENTO</label>
                            <input 
                              type="text" 
                              value={doc.positionPhrase || ''} 
                              onChange={(e) => updateDoc('positionPhrase', e.target.value)} 
                              placeholder="Insira a frase de impacto ou conceito do acervo..."
                              className="w-full p-4 text-xs border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 dark:text-white font-serif italic outline-none focus:border-black dark:focus:border-white" 
                            />
                        </div>

                        {/* Arquitetura Estratégica */}
                        <div className="p-6 bg-gray-50 dark:bg-white/5 space-y-6 border border-gray-100 dark:border-white/10">
                           <label className="text-[9px] font-black uppercase tracking-[0.4em] text-gray-400 dark:text-white/40 block">ARQUITETURA ESTRATÉGICA</label>
                           <div className="space-y-4">
                              <div className="space-y-1">
                                 <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">SENSAÇÃO DESEJADA (FEELING)</label>
                                 <input type="text" value={doc.architecture?.feeling || ''} onChange={(e) => updateDoc('architecture', { ...doc.architecture, feeling: e.target.value })} className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-white dark:bg-elite-dark dark:text-white outline-none" />
                              </div>
                              <div className="space-y-1">
                                 <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">DOR ATACADA (PAIN)</label>
                                 <input type="text" value={doc.architecture?.pain || ''} onChange={(e) => updateDoc('architecture', { ...doc.architecture, pain: e.target.value })} className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-white dark:bg-elite-dark dark:text-white outline-none" />
                              </div>
                              <div className="space-y-1">
                                 <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">ELEMENTO DE AUTORIDADE (AUTHORITY)</label>
                                 <input type="text" value={doc.architecture?.authority || ''} onChange={(e) => updateDoc('architecture', { ...doc.architecture, authority: e.target.value })} className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-white dark:bg-elite-dark dark:text-white outline-none" />
                              </div>
                           </div>
                        </div>
                        
                        {/* Editor de Sessões */}
                        <div className="space-y-5">
                            <div className="flex justify-between items-center border-b border-gray-100 dark:border-white/5 pb-3">
                                <label className="text-[9px] font-black uppercase tracking-[0.4em] text-gray-400 dark:text-white/40">
                                  SESSÕES DO DOCUMENTO ({doc.sessions.length})
                                </label>
                                <button onClick={addSession} className="text-[9px] font-bold uppercase tracking-widest text-black dark:text-white border border-black dark:border-white px-3 py-1.5 hover:bg-black dark:hover:bg-white hover:text-white dark:hover:text-black transition-all">
                                    + ADICIONAR SESSÃO
                                </button>
                            </div>
                            
                            {doc.sessions.map((s, idx) => {
                                const isExpanded = editingSessionIdx === idx;
                                return (
                                  <div key={idx} className="border border-gray-200 dark:border-white/10 overflow-hidden mb-3 bg-white dark:bg-elite-dark transition-all">
                                       <button 
                                          onClick={() => setEditingSessionIdx(isExpanded ? null : idx)} 
                                          className={`w-full p-4 text-left text-xs font-bold flex justify-between items-center transition-all ${
                                            isExpanded ? 'bg-black text-white dark:bg-white dark:text-black' : 'bg-gray-50/80 dark:bg-white/5 text-black dark:text-white hover:bg-gray-100 dark:hover:bg-white/10'
                                          }`}
                                       >
                                          <div className="flex items-center gap-3">
                                            <span className="font-mono text-[10px] tracking-wider uppercase opacity-70">
                                              S{idx + 1}
                                            </span>
                                            <span className="serif italic text-sm">{s.theme || s.session || `SESSÃO 0${idx + 1}`}</span>
                                            {s.format && (
                                              <span className={`text-[8px] font-black px-2 py-0.5 tracking-widest uppercase ${
                                                isExpanded ? 'bg-white/20 text-white dark:bg-black/20 dark:text-black' : 'bg-gray-200 dark:bg-white/10 text-gray-700 dark:text-white/70'
                                              }`}>
                                                {s.format}
                                              </span>
                                            )}
                                          </div>
                                          <span className="font-mono text-sm">{isExpanded ? '−' : '+'}</span>
                                       </button>

                                       {/* Formulário Interno de Edição da Sessão */}
                                       {isExpanded && (
                                         <div className="p-6 space-y-5 bg-white dark:bg-elite-dark border-t border-gray-100 dark:border-white/5 animate-in fade-in duration-200">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                               <div className="space-y-1">
                                                  <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">IDENTIFICADOR</label>
                                                  <input 
                                                    type="text" 
                                                    value={s.session} 
                                                    onChange={(e) => updateSession(idx, 'session', e.target.value)} 
                                                    className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 text-black dark:text-white font-bold"
                                                  />
                                               </div>
                                               <div className="space-y-1">
                                                  <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">FORMATO</label>
                                                  <select 
                                                    value={s.format} 
                                                    onChange={(e) => updateSession(idx, 'format', e.target.value)} 
                                                    className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 text-black dark:text-white font-bold uppercase"
                                                  >
                                                     <option value="REELS">REELS</option>
                                                     <option value="CARROSSEL">CARROSSEL</option>
                                                     <option value="POST">POST</option>
                                                     <option value="FOTO">FOTO</option>
                                                     <option value="MEME">MEME</option>
                                                     <option value="STORIES">STORIES</option>
                                                  </select>
                                               </div>
                                            </div>

                                            <div className="space-y-1">
                                               <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">TEMA / TÍTULO DA SESSÃO</label>
                                               <input 
                                                 type="text" 
                                                 value={s.theme} 
                                                 onChange={(e) => updateSession(idx, 'theme', e.target.value)} 
                                                 placeholder="Ex: O erro clássico de preencher antes de tratar..."
                                                 className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 text-black dark:text-white font-medium"
                                               />
                                            </div>

                                            <div className="space-y-1">
                                               <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">INTENÇÃO ESTRATÉGICA</label>
                                               <input 
                                                 type="text" 
                                                 value={s.strategicIntent} 
                                                 onChange={(e) => updateSession(idx, 'strategicIntent', e.target.value)} 
                                                 placeholder="Ex: Conscientizar sobre a firmeza da pele..."
                                                 className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 text-black dark:text-white"
                                               />
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                               <div className="space-y-1">
                                                  <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">DIREÇÃO CRIATIVA / VISUAL</label>
                                                  <textarea 
                                                    rows={2}
                                                    value={s.creativeDirection} 
                                                    onChange={(e) => updateSession(idx, 'creativeDirection', e.target.value)} 
                                                    className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 text-black dark:text-white"
                                                  />
                                               </div>
                                               <div className="space-y-1">
                                                  <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">PSICOLOGIA DO ESPECTADOR</label>
                                                  <textarea 
                                                    rows={2}
                                                    value={s.viewerPsychology} 
                                                    onChange={(e) => updateSession(idx, 'viewerPsychology', e.target.value)} 
                                                    className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 text-black dark:text-white"
                                                  />
                                               </div>
                                            </div>

                                            <div className="space-y-1">
                                               <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">ESTRATÉGIA DE ABORDAGEM / GANCHO</label>
                                               <input 
                                                 type="text" 
                                                 value={s.approachStrategy} 
                                                 onChange={(e) => updateSession(idx, 'approachStrategy', e.target.value)} 
                                                 className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 text-black dark:text-white font-mono"
                                               />
                                            </div>

                                            <div className="space-y-1">
                                               <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">LEGENDA / COPY COMPLETA</label>
                                               <textarea 
                                                 rows={4}
                                                 value={s.caption} 
                                                 onChange={(e) => updateSession(idx, 'caption', e.target.value)} 
                                                 className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 text-black dark:text-white font-sans leading-relaxed"
                                               />
                                            </div>

                                            <div className="space-y-1">
                                               <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">SUGESTÕES DE STORIES (UMA POR LINHA)</label>
                                               <textarea 
                                                 rows={3}
                                                 value={Array.isArray(s.storySuggestions) ? s.storySuggestions.join('\n') : ''} 
                                                 onChange={(e) => updateSession(idx, 'storySuggestions', e.target.value.split('\n'))} 
                                                 placeholder="Story 01&#10;Story 02&#10;Story 03"
                                                 className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 text-black dark:text-white font-mono"
                                               />
                                            </div>

                                            <div className="pt-3 border-t border-gray-100 dark:border-white/5 flex justify-end">
                                               {doc.sessions.length > 1 && (
                                                 <button 
                                                   type="button"
                                                   onClick={() => removeSession(idx)} 
                                                   className="text-[9px] font-bold text-red-500 hover:text-red-700 tracking-widest uppercase transition-colors"
                                                 >
                                                    EXCLUIR SESSÃO
                                                 </button>
                                               )}
                                            </div>
                                         </div>
                                       )}
                                  </div>
                                );
                            })}
                        </div>

                        {/* Observações Gerais */}
                        <div className="space-y-2 pt-4 border-t border-gray-100 dark:border-white/10">
                            <label className="text-[9px] font-black uppercase tracking-[0.4em] text-gray-400 dark:text-white/40">OBSERVAÇÕES & NOTAS EDITORIAIS</label>
                            <textarea 
                              rows={3}
                              value={doc.observation || ''} 
                              onChange={(e) => updateDoc('observation', e.target.value)} 
                              placeholder="Notas finais para o designer ou cliente..."
                              className="w-full p-4 text-xs border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 dark:text-white outline-none" 
                            />
                        </div>
                     </div>
                 )}

                 {studioTab === 'estilo' && (
                     <div className="space-y-10 pb-20">
                          {/* Presets Curados com Trava por Plano */}
                          <div className="p-6 sm:p-8 bg-black dark:bg-white/5 text-white space-y-5">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="text-[10px] font-bold uppercase tracking-[0.4em]">PRESETS CURADOS</h3>
                              {!canUseBranding && (
                                <Link
                                  to="/#planos"
                                  className="text-[8px] font-black tracking-[0.25em] uppercase px-2.5 py-1 border border-white/30 text-white/80 hover:bg-white hover:text-black transition-all"
                                >
                                  UPGRADE ELITE
                                </Link>
                              )}
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                {Object.keys(LAYOUT_PRESETS).map(key => {
                                    const isLocked = !canUseBranding && !BASIC_PRESETS.has(key);
                                    return (
                                      <button
                                        key={key}
                                        type="button"
                                        onClick={() => applyPreset(key)}
                                        className={`p-3.5 border text-[9px] font-bold uppercase tracking-widest transition-all relative flex items-center justify-between gap-2 text-left ${
                                          layoutSettings.preset === key
                                            ? 'bg-white text-black border-white'
                                            : isLocked
                                            ? 'border-white/10 text-white/40 hover:border-white/30'
                                            : 'border-white/20 hover:border-white'
                                        }`}
                                      >
                                          <span className="truncate">{key.replace('_', ' ')}</span>
                                          {isLocked && (
                                            <span className="inline-flex items-center gap-1 text-[7px] font-black tracking-widest px-1.5 py-0.5 bg-white/10 text-amber-300 shrink-0">
                                              <Lock size={9} /> ELITE
                                            </span>
                                          )}
                                      </button>
                                    );
                                })}
                            </div>
                          </div>

                          {/* Formato de Exportação PDF */}
                          <div className="space-y-3 p-6 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10">
                            <label className="text-[9px] font-black uppercase tracking-[0.3em] text-gray-400 dark:text-white/40 block">
                              FORMATO DE EXPORTAÇÃO PDF
                            </label>
                            <div className="grid grid-cols-2 gap-3">
                              <button
                                type="button"
                                onClick={() => setPdfFormat('a4')}
                                className={`p-3.5 border text-[9px] font-bold uppercase tracking-widest transition-all ${
                                  pdfFormat === 'a4'
                                    ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
                                    : 'border-gray-200 dark:border-white/10 text-gray-600 dark:text-white/60 hover:border-black dark:hover:border-white'
                                }`}
                              >
                                A4 (Padrão)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!hasA3Export) {
                                    showToast('Exportação A3 Estratégico disponível a partir do plano Elite.', 'error');
                                    return;
                                  }
                                  setPdfFormat('a3');
                                }}
                                className={`p-3.5 border text-[9px] font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-1.5 ${
                                  pdfFormat === 'a3' && hasA3Export
                                    ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
                                    : hasA3Export
                                    ? 'border-gray-200 dark:border-white/10 text-gray-600 dark:text-white/60 hover:border-black dark:hover:border-white'
                                    : 'border-gray-200 dark:border-white/10 text-gray-400 dark:text-white/30 cursor-not-allowed'
                                }`}
                              >
                                {!hasA3Export && <Lock size={11} />}
                                A3 Estratégico
                              </button>
                            </div>
                            {!hasA3Export && (
                              <p className="text-[10px] text-gray-400 dark:text-white/40 leading-relaxed">
                                O formato A3 (297mm) está disponível nos planos Elite e Master Black.
                              </p>
                            )}
                          </div>

                          {renderColorPicker('Fundo', 'colorBackground')}
                          {renderFontSelector('Tipografia de Título', 'fontTitle')}
                          {renderFontSelector('Tipografia de Corpo', 'fontBody')}

                          {/* Branding: Marca d'água */}
                          <div className="space-y-4 p-6 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10">
                            <div className="flex items-center justify-between">
                              <label className="text-[9px] font-black uppercase tracking-[0.3em] text-gray-400 dark:text-white/40">
                                BRANDING · MARCA D'ÁGUA
                              </label>
                              {!canUseBranding && (
                                <span className="inline-flex items-center gap-1 text-[8px] font-black tracking-widest uppercase px-2 py-0.5 bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                                  <Lock size={9} /> ELITE
                                </span>
                              )}
                            </div>

                            {canUseBranding ? (
                              <div className="space-y-4">
                                <div className="flex items-center gap-2">
                                  <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-gray-300 dark:border-white/20 text-[10px] font-bold uppercase tracking-widest text-black dark:text-white hover:border-black dark:hover:border-white transition-all bg-white dark:bg-elite-dark">
                                    <Upload size={13} />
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
                                      className="p-3 border border-red-200 dark:border-red-900/40 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                      title="Remover marca d'água"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  )}
                                </div>

                                <div className="space-y-1">
                                  <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">
                                    OU URL DA IMAGEM (HTTPS)
                                  </label>
                                  <input
                                    type="url"
                                    value={layoutSettings.watermarkImage?.startsWith('data:') ? '' : (layoutSettings.watermarkImage || '')}
                                    onChange={(e) => updateLayout('watermarkImage', e.target.value)}
                                    placeholder="https://suaagencia.com/logo.png"
                                    className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-white dark:bg-elite-dark text-black dark:text-white outline-none focus:border-black dark:focus:border-white"
                                  />
                                </div>

                                <div className="space-y-1">
                                  <div className="flex justify-between items-center text-[8px] font-black text-gray-400 uppercase tracking-wider">
                                    <span>OPACIDADE DA MARCA D'ÁGUA</span>
                                    <span>{Math.round((layoutSettings.watermarkOpacity ?? 0.12) * 100)}%</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={0.04}
                                    max={0.5}
                                    step={0.02}
                                    value={layoutSettings.watermarkOpacity ?? 0.12}
                                    onChange={(e) => updateLayout('watermarkOpacity', parseFloat(e.target.value))}
                                    className="w-full accent-black dark:accent-white"
                                  />
                                </div>

                                <label className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-black dark:text-white cursor-pointer pt-1">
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
                              <p className="text-[11px] text-gray-500 dark:text-white/40 leading-relaxed">
                                Faça upgrade para o plano <strong>Elite</strong> ou <strong>Master Black</strong> para aplicar sua marca d'água personalizada nos documentos.
                              </p>
                            )}
                          </div>

                          {/* Assinatura Tripla */}
                          <div className="space-y-4 p-6 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10">
                            <div className="flex items-center justify-between">
                              <label className="text-[9px] font-black uppercase tracking-[0.3em] text-gray-400 dark:text-white/40">
                                ASSINATURA TRIPLA NO RODAPÉ
                              </label>
                              {!canUseBranding && (
                                <span className="inline-flex items-center gap-1 text-[8px] font-black tracking-widest uppercase px-2 py-0.5 bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                                  <Lock size={9} /> ELITE
                                </span>
                              )}
                            </div>

                            <div className="space-y-3">
                              <div className="space-y-1">
                                <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">SOCIAL MEDIA</label>
                                <input
                                  type="text"
                                  disabled={!canUseBranding}
                                  value={layoutSettings.socialMediaSignature || ''}
                                  onChange={(e) => updateLayout('socialMediaSignature', e.target.value)}
                                  placeholder="Ex: Ana Clara Silva"
                                  className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-white dark:bg-elite-dark text-black dark:text-white outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">DESIGNER</label>
                                <input
                                  type="text"
                                  disabled={!canUseBranding}
                                  value={layoutSettings.designerSignature || ''}
                                  onChange={(e) => updateLayout('designerSignature', e.target.value)}
                                  placeholder="Ex: Lucas Ferreira"
                                  className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-white dark:bg-elite-dark text-black dark:text-white outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[8px] font-black text-gray-400 uppercase tracking-wider">AGÊNCIA</label>
                                <input
                                  type="text"
                                  disabled={!canUseBranding}
                                  value={layoutSettings.agencySignature || ''}
                                  onChange={(e) => updateLayout('agencySignature', e.target.value)}
                                  placeholder="Ex: Studio Nord"
                                  className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-white dark:bg-elite-dark text-black dark:text-white outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                                />
                              </div>
                            </div>
                          </div>

                          {/* White-Label (Master Black / Admin) */}
                          <div className="space-y-3 p-6 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10">
                            <div className="flex items-center justify-between">
                              <label className="text-[9px] font-black uppercase tracking-[0.3em] text-gray-400 dark:text-white/40">
                                MODO WHITE-LABEL · NOME DA MARCA
                              </label>
                              {!hasWhiteLabel && (
                                <span className="inline-flex items-center gap-1 text-[8px] font-black tracking-widest uppercase px-2 py-0.5 bg-black text-white dark:bg-white dark:text-black">
                                  <Lock size={9} /> MASTER BLACK
                                </span>
                              )}
                            </div>
                            <input
                              type="text"
                              disabled={!hasWhiteLabel}
                              value={hasWhiteLabel ? (layoutSettings.companyName || '') : 'RUNA'}
                              onChange={(e) => updateLayout('companyName', e.target.value)}
                              placeholder="Nome da sua consultoria ou agência"
                              className="w-full p-3 text-xs border border-gray-200 dark:border-white/10 bg-white dark:bg-elite-dark text-black dark:text-white font-bold uppercase tracking-widest outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                            {!hasWhiteLabel && (
                              <p className="text-[10px] text-gray-400 dark:text-white/40 leading-relaxed">
                                A remoção da assinatura RUNA (White-Label) é exclusiva do plano <strong>Master Black</strong>.
                              </p>
                            )}
                          </div>
                     </div>
                 )}
              </div>
            </div>
          )}
          
          {step === 'entrada-guiada' && (
            <div className="p-8 sm:p-10 space-y-8 animate-in slide-in-from-left duration-500 pb-20 overflow-y-auto">
              <div className="flex items-center justify-between">
                <button onClick={() => setStep('inicio')} className="text-[10px] font-black uppercase text-gray-400 hover:text-black dark:hover:text-white flex items-center gap-2 tracking-widest">
                  ← VOLTAR AOS FLUXOS
                </button>
                <span className="text-[8px] font-black text-gray-300 dark:text-white/30 tracking-[0.3em] uppercase">
                  ENGENHARIA DE PROMPT AUTOMÁTICA
                </span>
              </div>

              <div className="space-y-2 border-b border-gray-100 dark:border-white/10 pb-6">
                <h2 className="serif text-3xl italic font-light text-black dark:text-white">
                  Formulário Estratégico.
                </h2>
                <p className="text-[10px] font-bold text-gray-400 dark:text-white/40 uppercase tracking-[0.2em]">
                  Responda aos pilares da marca ou clique nos atalhos para preencher em segundos.
                </p>
              </div>

              <div className="space-y-6">
                {/* NICHO */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[9px] font-black text-gray-400 dark:text-white/40 tracking-[0.3em] uppercase">
                      NICHO DE ATUAÇÃO *
                    </label>
                  </div>
                  <input
                    type="text"
                    value={guidedForm.nicho}
                    onChange={(e) => setGuidedForm({ ...guidedForm, nicho: e.target.value })}
                    placeholder="Ex: Arquitetura de Luxo, E-commerce B2B, Dermatologia..."
                    className="w-full p-4 text-xs bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 text-black dark:text-white font-medium focus:outline-none focus:border-black dark:focus:border-white"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {["Arquitetura Luxo", "Dermatologia Estética", "E-commerce B2B", "Mentoria & Cursos"].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setGuidedForm({ ...guidedForm, nicho: chip })}
                        className="text-[8px] font-bold uppercase tracking-wider px-2.5 py-1 bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-white/70 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-all"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                </div>

                {/* PÚBLICO ALVO */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-gray-400 dark:text-white/40 tracking-[0.3em] uppercase">
                    PÚBLICO-ALVO & DEMOGRAFIA *
                  </label>
                  <input
                    type="text"
                    value={guidedForm.publico}
                    onChange={(e) => setGuidedForm({ ...guidedForm, publico: e.target.value })}
                    placeholder="Ex: Empresários de 30 a 50 anos, mulheres buscando estética natural..."
                    className="w-full p-4 text-xs bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 text-black dark:text-white font-medium focus:outline-none focus:border-black dark:focus:border-white"
                  />
                </div>

                {/* OBJETIVO ESTRATÉGICO */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-gray-400 dark:text-white/40 tracking-[0.3em] uppercase">
                    OBJETIVO ESTRATÉGICO DA SEMANA *
                  </label>
                  <input
                    type="text"
                    value={guidedForm.objetivo}
                    onChange={(e) => setGuidedForm({ ...guidedForm, objetivo: e.target.value })}
                    placeholder="Ex: Agendar consultas, vender mentoria, ganhar autoridade..."
                    className="w-full p-4 text-xs bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 text-black dark:text-white font-medium focus:outline-none focus:border-black dark:focus:border-white"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {["Vender Consultoria", "Ganhar Autoridade", "Gerar Leads Qualificados", "Lançamento Mastermind"].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setGuidedForm({ ...guidedForm, objetivo: chip })}
                        className="text-[8px] font-bold uppercase tracking-wider px-2.5 py-1 bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-white/70 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-all"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                </div>

                {/* DORES E DESEJOS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-gray-400 dark:text-white/40 tracking-[0.3em] uppercase">
                      DORES PRINCIPAIS DO PÚBLICO
                    </label>
                    <textarea
                      rows={3}
                      value={guidedForm.dores}
                      onChange={(e) => setGuidedForm({ ...guidedForm, dores: e.target.value })}
                      placeholder="Ex: Medo de resultados artificiais, falta de tempo para gestão..."
                      className="w-full p-3 text-xs bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 text-black dark:text-white font-medium focus:outline-none focus:border-black dark:focus:border-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-gray-400 dark:text-white/40 tracking-[0.3em] uppercase">
                      DESEJOS INCONSCIENTES & ASPIRAÇÕES
                    </label>
                    <textarea
                      rows={3}
                      value={guidedForm.desejos}
                      onChange={(e) => setGuidedForm({ ...guidedForm, desejos: e.target.value })}
                      placeholder="Ex: Status social, paz mental, rejuvenescimento discreto..."
                      className="w-full p-3 text-xs bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 text-black dark:text-white font-medium focus:outline-none focus:border-black dark:focus:border-white"
                    />
                  </div>
                </div>

                {/* TOM DE VOZ & DIFERENCIAL */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-gray-400 dark:text-white/40 tracking-[0.3em] uppercase">
                    TOM DE VOZ & ESTÉTICA DA MARCA
                  </label>
                  <input
                    type="text"
                    value={guidedForm.tomVoz}
                    onChange={(e) => setGuidedForm({ ...guidedForm, tomVoz: e.target.value })}
                    placeholder="Ex: Sofisticado, provocativo, minimalista, técnico..."
                    className="w-full p-4 text-xs bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 text-black dark:text-white font-medium focus:outline-none focus:border-black dark:focus:border-white"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {["Sofisticado & Minimalista", "Provocativo & Direto", "Educativo & Técnico", "Acolhedor & Humano"].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setGuidedForm({ ...guidedForm, tomVoz: chip })}
                        className="text-[8px] font-bold uppercase tracking-wider px-2.5 py-1 bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-white/70 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-all"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] font-black text-gray-400 dark:text-white/40 tracking-[0.3em] uppercase">
                    DIFERENCIAL OU PRODUTO EM DESTAQUE (OPCIONAL)
                  </label>
                  <input
                    type="text"
                    value={guidedForm.diferencial}
                    onChange={(e) => setGuidedForm({ ...guidedForm, diferencial: e.target.value })}
                    placeholder="Ex: Protocolo exclusivo Ultraformer III, Método Autoral..."
                    className="w-full p-4 text-xs bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 text-black dark:text-white font-medium focus:outline-none focus:border-black dark:focus:border-white"
                  />
                </div>
              </div>

              <button
                onClick={handleGenerateGuided}
                disabled={loading || !guidedForm.nicho.trim() || !guidedForm.objetivo.trim()}
                className="w-full py-6 bg-black dark:bg-white text-white dark:text-black font-black uppercase tracking-[0.3em] text-xs shadow-2xl disabled:opacity-30 transition-all hover:bg-gray-900 dark:hover:bg-gray-200"
              >
                {loading ? 'ARQUITETANDO COM IA...' : 'ARQUITETAR PLANO ESTRATÉGICO'}
              </button>
            </div>
          )}

          {(step === 'entrada-livre' || step === 'entrada-texto') && (
            <div className="p-10 space-y-10 animate-in slide-in-from-left duration-500 pb-20">
                <button onClick={() => setStep('inicio')} className="text-[10px] font-black uppercase text-gray-400 hover:text-black dark:hover:text-white flex items-center gap-2 tracking-widest">← VOLTAR</button>
                <textarea 
                    value={input} 
                    onChange={e => setInput(e.target.value)} 
                    className="w-full h-96 p-8 bg-gray-50 dark:bg-white/5 dark:text-white border border-gray-100 dark:border-white/10 outline-none"
                    placeholder="Briefing..."
                />
                <button onClick={() => handleGenerate(step === 'entrada-texto' ? 'structural' : 'generative')} disabled={loading} className="w-full py-6 bg-black dark:bg-white text-white dark:text-black font-black uppercase tracking-widest shadow-2xl disabled:opacity-30 transition-all">
                    {loading ? 'ARQUITETANDO...' : 'GERAR'}
                </button>
            </div>
          )}
        </aside>

        {/* Barra de Redimensionamento e Ocultação entre o Formulário e a Preview (apenas desktop) */}
        {!isPanelCollapsed && (
          <div
            onMouseDown={handleMouseDownResize}
            className={`no-print hidden md:flex group relative w-3.5 hover:w-5 bg-gray-100/50 dark:bg-white/[0.02] hover:bg-black/10 dark:hover:bg-white/10 border-r border-gray-200 dark:border-white/10 cursor-col-resize flex-col items-center justify-center transition-all z-30 select-none ${
              isResizing ? 'bg-black/20 dark:bg-white/20 w-5' : ''
            }`}
            title="Arraste para redimensionar a largura do formulário"
          >
            <div className="w-1 h-10 rounded-full bg-gray-300 dark:bg-white/20 group-hover:bg-black dark:group-hover:bg-white transition-colors mb-4" />
            
            {/* Botão para Ocultar Painel */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsPanelCollapsed(true);
              }}
              className="w-6 h-6 rounded-full bg-white dark:bg-elite-gray border border-gray-200 dark:border-white/20 shadow-md flex items-center justify-center text-gray-500 hover:text-black dark:text-white/70 dark:hover:text-white transition-all transform hover:scale-110"
              title="Ocultar Painel do Formulário"
            >
              <PanelLeftClose size={13} />
            </button>
          </div>
        )}

        {/* Preview Area */}
        <section className="flex-1 bg-[#f0f0f0] dark:bg-elite-black overflow-y-auto p-12 transition-colors duration-500 relative scroll-smooth">
            {/* Header Flutuante de Projeto */}
            <div className="sticky top-0 -mt-12 -mx-12 mb-8 p-6 z-30 bg-[#f0f0f0]/95 dark:bg-elite-black/95 backdrop-blur-md border-b border-black/10 dark:border-white/10 shadow-sm flex flex-wrap justify-between items-center gap-4">
                <div className="flex items-center gap-4 min-w-0">
                    {/* Botão de Expandir Painel quando estiver Oculto */}
                    {isPanelCollapsed && (
                      <button
                        onClick={() => setIsPanelCollapsed(false)}
                        className="flex items-center gap-2 px-4 py-2.5 bg-black text-white dark:bg-white dark:text-black text-[9px] font-black tracking-[0.3em] uppercase transition-all shadow-md hover:opacity-80 shrink-0"
                        title="Expandir Formulário"
                      >
                        <PanelLeftOpen size={14} />
                        <span>EXIBIR FORMULÁRIO</span>
                      </button>
                    )}
                    <span className="text-[9px] font-black text-black/40 dark:text-white/40 tracking-[0.4em] uppercase shrink-0">PROJETO ATIVO</span>
                    {doc && <h3 className="serif text-lg italic text-black dark:text-white font-medium truncate max-w-xs md:max-w-md">{doc.title}</h3>}
                </div>
                {doc && (
                    <div className="flex items-center gap-3 shrink-0">
                        <button
                            onClick={resetAll}
                            className="text-[10px] font-bold uppercase tracking-widest text-black dark:text-white border border-black/10 dark:border-white/10 px-5 py-2.5 hover:bg-white dark:hover:bg-white/10 transition-all bg-white/80 dark:bg-white/5"
                        >
                            NOVO PROJETO
                        </button>
                        <button
                            onClick={() => saveToBackend(doc, layoutSettings)}
                            className="text-[10px] font-bold uppercase tracking-widest text-black dark:text-white border border-black/10 dark:border-white/10 px-5 py-2.5 hover:bg-white dark:hover:bg-white/10 transition-all bg-white/80 dark:bg-white/5"
                        >
                            SALVAR
                        </button>
                        <button
                            onClick={exportAsPDF}
                            disabled={exporting}
                            className="px-6 sm:px-8 py-2.5 bg-black dark:bg-white text-white dark:text-black text-[10px] font-bold uppercase tracking-[0.3em] hover:opacity-80 transition-all shadow-xl disabled:opacity-30"
                        >
                            {exporting ? 'GERANDO PDF...' : `EXPORTAR ${(pdfFormat === 'a3' && hasA3Export) ? 'A3' : 'A4'}`}
                        </button>
                    </div>
                )}
            </div>

            {doc ? (
                <div className="max-w-4xl mx-auto shadow-2xl dark:shadow-none bg-white">
                    <DocumentPreview doc={doc} settings={layoutSettings} />
                </div>
            ) : (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-8 animate-in fade-in duration-1000">
                    <div className="serif text-[200px] italic text-black/5 dark:text-white/5">R</div>
                    <div className="space-y-4">
                        <h3 className="serif text-4xl italic text-black/10 dark:text-white/10 tracking-widest">Runa Studio</h3>
                        <p className="text-[10px] font-black uppercase tracking-[0.5em] text-black/20 dark:text-white/10">SELECIONE UM FLUXO PARA COMEÇAR</p>
                    </div>
                    
                    <div className="flex gap-12 pt-10 opacity-30 dark:opacity-20">
                        <div className="flex flex-col items-center gap-2">
                            <span className="text-xs font-black border border-black dark:border-white rounded-full w-8 h-8 flex items-center justify-center">01</span>
                            <span className="text-[8px] font-black tracking-widest uppercase text-black dark:text-white">INTELIGÊNCIA</span>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                            <span className="text-xs font-black border border-black dark:border-white rounded-full w-8 h-8 flex items-center justify-center">02</span>
                            <span className="text-[8px] font-black tracking-widest uppercase text-black dark:text-white">ESTRUTURA</span>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                            <span className="text-xs font-black border border-black dark:border-white rounded-full w-8 h-8 flex items-center justify-center">03</span>
                            <span className="text-[8px] font-black tracking-widest uppercase text-black dark:text-white">REDAÇÃO</span>
                        </div>
                    </div>
                </div>
            )}
        </section>
      </main>

      <ConfirmDialog
        isOpen={deleteConfirmState.isOpen}
        onClose={() => setDeleteConfirmState({ isOpen: false, projectId: null, projectName: '' })}
        onConfirm={handleConfirmDeleteProject}
        title="EXCLUIR MANUSCRITO"
        confirmationQuestion={`Tem certeza que deseja excluir o manuscrito "${deleteConfirmState.projectName}"?`}
        confirmTitle="Manuscrito Excluído"
        confirmMsg="O projeto foi removido permanentemente da sua biblioteca."
      />

      {error && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-red-100 text-red-600 px-8 py-4 border border-red-200 text-[10px] font-bold uppercase tracking-widest z-[100] shadow-2xl">
           {error}
           <button onClick={() => setError(null)} className="ml-4 font-black">✕</button>
        </div>
      )}

      {toast && (
        <div className={`fixed bottom-10 left-1/2 -translate-x-1/2 px-8 py-4 text-[10px] font-bold uppercase tracking-widest z-[100] shadow-2xl animate-in slide-in-from-bottom duration-300 ${
          toast.type === 'success' ? 'bg-black text-white dark:bg-white dark:text-black' : 'bg-red-500 text-white'
        }`}>
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default CreateProject;
