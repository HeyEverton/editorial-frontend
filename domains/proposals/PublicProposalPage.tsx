import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Sparkles,
  FileText,
  Film,
  Layers,
  Image as ImageIcon,
  Award,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import {
  acceptPublicProposal,
  getPublicProposal,
  pingPublicProposal,
  ProposalPackage,
  PublicProposalData,
} from './proposalService';
import RunaLogo from '../../shared/brand/RunaLogo';
import { IdeaSparkLoader } from '../projects/IdeaSparkLoader';

const DEFAULT_FALLBACK_PACKAGES: ProposalPackage[] = [
  {
    name: 'Acompanhamento Editorial',
    price: 'Sob consulta',
    period: '/mês',
    description: 'Planejamento mensal completo com direção estratégica, roteiros e aprovação interativa.',
    features: [
      'Arquitetura editorial mensal personalizada',
      'Roteiros de Reels, Carrosséis e Legendas',
      'Portal de aprovação em 1 clique',
    ],
    recommended: true,
  },
];

const PublicProposalPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [proposal, setProposal] = useState<PublicProposalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedPackage, setSelectedPackage] = useState<string>('');
  const [clientName, setClientName] = useState('');
  const [clientWhatsapp, setClientWhatsapp] = useState('');
  const [accepting, setAccepting] = useState(false);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [acceptedInfo, setAcceptedInfo] = useState<{
    packageName: string;
    clientName: string;
    acceptedAt: string;
  } | null>(null);

  const acceptFormRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!token) {
      setError('Link de proposta inválido.');
      setLoading(false);
      return;
    }

    getPublicProposal(token)
      .then((data) => {
        setProposal(data);
        const pkgs = data.packages && data.packages.length > 0 ? data.packages : DEFAULT_FALLBACK_PACKAGES;
        const recommended = pkgs.find((p) => p.recommended) || pkgs[0];
        if (recommended) {
          setSelectedPackage(recommended.name);
        }
        if (data.clientName) {
          setClientName(data.clientName);
        }
        if (data.proposalAcceptedAt && data.proposalAcceptedPackage) {
          setAcceptedInfo({
            packageName: data.proposalAcceptedPackage,
            clientName: data.proposalAcceptedBy || data.clientName || 'Cliente',
            acceptedAt: data.proposalAcceptedAt,
          });
        }
      })
      .catch((err) => {
        setError(err?.message || 'Esta proposta comercial foi desativada ou não existe.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  // Read Receipt automático: envia ping a cada 15s enquanto a aba estiver visível
  useEffect(() => {
    if (!token || !proposal) return;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        pingPublicProposal(token, 15);
      }
    }, 15000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [token, Boolean(proposal)]);

  const handleSelectPackage = (pkgName: string) => {
    setSelectedPackage(pkgName);
    setAcceptError(null);
    acceptFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleAcceptProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setAcceptError(null);

    if (!selectedPackage) {
      setAcceptError('Selecione um pacote antes de confirmar o aceite.');
      return;
    }
    if (!clientName.trim()) {
      setAcceptError('Informe seu nome completo para formalizar o aceite da proposta.');
      return;
    }

    try {
      setAccepting(true);
      const res = await acceptPublicProposal(token, {
        packageName: selectedPackage,
        clientName: clientName.trim(),
        clientWhatsapp: clientWhatsapp.trim() || undefined,
      });

      setAcceptedInfo({
        packageName: res.proposalAcceptedPackage || selectedPackage,
        clientName: res.proposalAcceptedBy || clientName.trim(),
        acceptedAt: res.proposalAcceptedAt || new Date().toISOString(),
      });
    } catch (err: any) {
      setAcceptError(err?.message || 'Não foi possível registrar o aceite agora. Tente novamente.');
    } finally {
      setAccepting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-6">
        <IdeaSparkLoader messages={['CARREGANDO DIAGNÓSTICO E PROPOSTA...']} size={72} />
      </div>
    );
  }

  if (error || !proposal || !proposal.doc) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[16px] border-[1.5px] border-ink-primary bg-paper-elevated p-8 text-center space-y-4 shadow-ink-md">
          <div className="mx-auto w-12 h-12 rounded-[10px] border-[1.5px] border-border-subtle bg-paper flex items-center justify-center">
            <RunaLogo variant="icon" size={26} />
          </div>
          <h1 className="font-display text-2xl font-bold text-ink-primary">Proposta indisponível</h1>
          <p className="text-sm text-ink-secondary leading-relaxed">
            {error || 'Esta proposta comercial não está disponível no momento.'}
          </p>
        </div>
      </div>
    );
  }

  const { doc, settings } = proposal;
  const agencyDisplay = proposal.agencyName || settings?.companyName || '';
  const brandLabel = proposal.isWhiteLabel && agencyDisplay ? agencyDisplay : 'RUNA';
  const showcaseSessions = (doc.sessions || []).slice(0, 3);
  const packages =
    proposal.packages && proposal.packages.length > 0
      ? proposal.packages
      : DEFAULT_FALLBACK_PACKAGES;

  const formattedAcceptedDate = acceptedInfo?.acceptedAt
    ? new Date(acceptedInfo.acceptedAt).toLocaleString('pt-BR', {
        dateStyle: 'long',
        timeStyle: 'short',
      })
    : '';

  return (
    <div className="min-h-screen bg-paper text-ink-primary pb-24">
      {/* Top Sticky Bar */}
      <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur-md border-b-[1.5px] border-border-subtle">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {proposal.isWhiteLabel && agencyDisplay ? (
              <span className="font-display text-lg font-bold tracking-tight text-ink-primary truncate">
                {agencyDisplay}
              </span>
            ) : (
              <RunaLogo variant="horizontal" size={24} />
            )}
            <span className="hidden sm:inline text-border-input">|</span>
            <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              DIAGNÓSTICO & PROPOSTA COMERCIAL
            </span>
          </div>

          {acceptedInfo ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-semantic-success/40 bg-semantic-success-bg text-semantic-success font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
              <CheckCircle2 size={13} /> Proposta Aceita
            </span>
          ) : (
            <button
              type="button"
              onClick={() => acceptFormRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="btn-runa-primary px-4 py-2 text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Ver Investimento</span>
              <ArrowRight size={13} />
            </button>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-8 pt-10 space-y-12">
        {/* 1. Executive Diagnosis Header */}
        <section className="rounded-[16px] border-[1.5px] border-ink-primary bg-paper-elevated p-6 sm:p-10 shadow-ink-md space-y-6">
          <div className="space-y-3 max-w-3xl">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted block">
              {proposal.clientName
                ? `PROPOSTA EXCLUSIVA · ${proposal.clientName}`
                : 'DIAGNÓSTICO ESTRATÉGICO & PROPOSTA'}
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink-primary leading-[1.12]">
              {doc.title}
            </h1>
            {doc.subtitle && (
              <p className="text-sm sm:text-lg text-ink-secondary leading-relaxed">
                {doc.subtitle}
              </p>
            )}
          </div>

          {doc.positionPhrase && (
            <div className="pt-5 border-t border-border-subtle">
              <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.22em] text-ink-muted block mb-1.5">
                TESE DE POSICIONAMENTO
              </span>
              <p className="font-display text-xl sm:text-2xl italic text-ink-primary leading-snug">
                "{doc.positionPhrase}"
              </p>
            </div>
          )}
        </section>

        {/* 2. Strategic Diagnosis Cards */}
        {doc.architecture && (
          <section className="space-y-5">
            <div className="space-y-1">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted block">
                01 · LEITURA ESTRATÉGICA
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-primary">
                Diagnóstico de Posicionamento
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  index: 'A',
                  label: 'Percepção e Atmosfera',
                  value: doc.architecture.feeling,
                },
                {
                  index: 'B',
                  label: 'Gargalos e Dor Central',
                  value: doc.architecture.pain,
                },
                {
                  index: 'C',
                  label: 'Diferenciação e Autoridade',
                  value: doc.architecture.authority,
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-[14px] border-[1.5px] border-border-subtle bg-paper-elevated p-6 shadow-runa-card space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-ink-muted">
                      {card.label}
                    </span>
                    <span className="w-6 h-6 rounded-[6px] border border-border-subtle bg-paper font-mono text-[10px] font-bold flex items-center justify-center text-ink-primary">
                      {card.index}
                    </span>
                  </div>
                  <p className="text-sm text-ink-primary leading-relaxed">{card.value}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. Sample Content Showcase (3 Demonstrative Sessions) */}
        {showcaseSessions.length > 0 && (
          <section className="space-y-5">
            <div className="space-y-1">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted block">
                02 · AMOSTRA DE DIREÇÃO EDITORIAL
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-primary">
                Prévia do Conteúdo sob Medida ({showcaseSessions.length} Pautas Demonstrativas)
              </h2>
              <p className="text-sm text-ink-secondary">
                Um recorte real do nível estratégico, visual e narrativo preparado especificamente para esta marca.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5">
              {showcaseSessions.map((session, idx) => {
                const FormatIcon =
                  session.format === 'REELS'
                    ? Film
                    : session.format === 'CARROSSEL'
                    ? Layers
                    : session.format === 'FOTO'
                    ? ImageIcon
                    : FileText;

                const mainHook =
                  session.reelsScript?.hook ||
                  session.staticPostInfo?.headlineOnCard ||
                  session.carouselSlides?.[0]?.textOnCard;

                return (
                  <article
                    key={idx}
                    className="rounded-[16px] border-[1.5px] border-border-subtle bg-paper-elevated overflow-hidden shadow-runa-card"
                  >
                    <div className="px-6 py-4 bg-paper-subtle/60 border-b border-border-subtle flex flex-wrap items-center justify-between gap-3">
                      <span className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-ink-primary">
                        {session.session || `AMOSTRA 0${idx + 1}`}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-ink-primary text-paper font-mono text-[10px] font-semibold uppercase tracking-[0.14em]">
                        <FormatIcon size={11} />
                        {session.format}
                      </span>
                    </div>

                    <div className="p-6 space-y-4">
                      <div className="space-y-1.5">
                        <h3 className="font-display text-xl sm:text-2xl font-bold text-ink-primary">
                          {session.theme}
                        </h3>
                        {session.strategicIntent && (
                          <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                            <strong className="text-ink-primary">Objetivo estratégico:</strong>{' '}
                            {session.strategicIntent}
                          </p>
                        )}
                      </div>

                      {mainHook && (
                        <div className="border-l-4 border-ink-primary pl-4 py-1">
                          <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-ink-muted block mb-1">
                            ABERTURA / GANCHO PRINCIPAL
                          </span>
                          <p className="font-display text-lg italic text-ink-primary">
                            "{mainHook}"
                          </p>
                        </div>
                      )}

                      {session.carouselSlides && session.carouselSlides.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                          {session.carouselSlides.slice(0, 3).map((slide) => (
                            <div
                              key={slide.slideNumber}
                              className="p-3.5 rounded-[10px] bg-paper border border-border-subtle space-y-1.5"
                            >
                              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-ink-muted block">
                                SLIDE 0{slide.slideNumber}
                              </span>
                              <p className="text-xs font-semibold text-ink-primary leading-snug">
                                {slide.textOnCard}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {session.reelsScript?.scenes && session.reelsScript.scenes.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          {session.reelsScript.scenes.slice(0, 2).map((scene) => (
                            <div
                              key={scene.sceneNumber}
                              className="p-3.5 rounded-[10px] bg-paper border border-border-subtle space-y-1 text-xs"
                            >
                              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-ink-muted block">
                                CENA 0{scene.sceneNumber}
                              </span>
                              <p className="text-ink-secondary">{scene.visualAction}</p>
                              <p className="text-ink-primary italic font-medium pt-1">
                                "{scene.audioSpeech}"
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {session.creativeDirection && (
                        <p className="text-xs text-ink-muted pt-3 border-t border-border-subtle">
                          <strong className="text-ink-secondary font-mono uppercase tracking-wider text-[10px]">
                            Direção Criativa:{' '}
                          </strong>
                          {session.creativeDirection}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. Investment Packages Grid */}
        <section className="space-y-6">
          <div className="space-y-1">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted block">
              03 · ESCOPO & INVESTIMENTO
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-primary">
              Formatos de Acompanhamento
            </h2>
            <p className="text-sm text-ink-secondary">
              Escolha o pacote mais adequado ao ritmo de crescimento da sua marca.
            </p>
          </div>

          <div
            className={`grid grid-cols-1 gap-6 ${
              packages.length === 2
                ? 'md:grid-cols-2'
                : packages.length >= 3
                ? 'md:grid-cols-3'
                : 'max-w-xl'
            }`}
          >
            {packages.map((pkg) => {
              const isSelected = selectedPackage === pkg.name;
              const isRecommended = Boolean(pkg.recommended);

              return (
                <div
                  key={pkg.name}
                  className={`rounded-[16px] border-[1.5px] bg-paper-elevated p-6 sm:p-7 flex flex-col justify-between space-y-6 transition-all ${
                    isSelected
                      ? 'border-ink-primary shadow-ink-md'
                      : isRecommended
                      ? 'border-ink-primary/80 shadow-ink-sm'
                      : 'border-border-subtle shadow-runa-card'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-2xl font-bold text-ink-primary">
                        {pkg.name}
                      </h3>
                      {isRecommended && (
                        <span className="px-2.5 py-1 rounded-full bg-ink-primary text-paper font-mono text-[9px] font-bold uppercase tracking-[0.16em] shrink-0">
                          Recomendado
                        </span>
                      )}
                    </div>

                    <div className="pb-4 border-b border-border-subtle">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-3xl font-bold text-ink-primary">
                          {pkg.price}
                        </span>
                        {pkg.period && (
                          <span className="font-mono text-xs text-ink-muted">{pkg.period}</span>
                        )}
                      </div>
                      {pkg.description && (
                        <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed mt-2">
                          {pkg.description}
                        </p>
                      )}
                    </div>

                    <ul className="space-y-2.5">
                      {(pkg.features || []).map((feat, fIdx) => (
                        <li
                          key={fIdx}
                          className="flex items-start gap-2.5 text-xs sm:text-sm text-ink-primary leading-snug"
                        >
                          <span className="w-4 h-4 rounded-full bg-paper-subtle border border-border-subtle flex items-center justify-center shrink-0 mt-0.5">
                            <Check size={10} className="text-ink-primary" />
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {!acceptedInfo && (
                    <button
                      type="button"
                      onClick={() => handleSelectPackage(pkg.name)}
                      className={`w-full py-3 px-4 text-xs font-bold uppercase tracking-[0.14em] cursor-pointer ${
                        isSelected ? 'btn-runa-primary' : 'btn-runa-secondary'
                      }`}
                    >
                      {isSelected ? 'Pacote Selecionado' : 'Selecionar este Pacote'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. 1-Click Accept Proposal / Confirmation Certificate */}
        <section ref={acceptFormRef}>
          {acceptedInfo ? (
            <div className="rounded-[16px] border-[1.5px] border-ink-primary bg-paper-elevated p-8 sm:p-12 shadow-ink-md space-y-6 text-center page-unfold">
              <div className="mx-auto w-14 h-14 rounded-full bg-semantic-success-bg border border-semantic-success/40 flex items-center justify-center text-semantic-success">
                <Award size={28} />
              </div>

              <div className="space-y-2 max-w-xl mx-auto">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-semantic-success block">
                  CERTIFICADO DE ACEITE COMERCIAL
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink-primary">
                  Proposta Aceita Oficialmente
                </h2>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  Registramos a sua aprovação. Nossa equipe já foi notificada para iniciar o onboarding estratégico.
                </p>
              </div>

              <div className="max-w-lg mx-auto rounded-[12px] border border-border-subtle bg-paper p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
                <div>
                  <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-ink-muted block">
                    PACOTE ESCOLHIDO
                  </span>
                  <p className="font-display text-base font-bold text-ink-primary mt-0.5">
                    {acceptedInfo.packageName}
                  </p>
                </div>
                <div>
                  <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-ink-muted block">
                    APROVADO POR
                  </span>
                  <p className="font-display text-base font-bold text-ink-primary mt-0.5">
                    {acceptedInfo.clientName}
                  </p>
                </div>
                {formattedAcceptedDate && (
                  <div className="sm:col-span-2 pt-3 border-t border-border-subtle">
                    <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-ink-muted block">
                      DATA E HORÁRIO DO REGISTRO
                    </span>
                    <p className="font-mono text-xs text-ink-secondary mt-0.5">
                      {formattedAcceptedDate}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleAcceptProposal}
              className="rounded-[16px] border-[1.5px] border-ink-primary bg-paper-elevated p-6 sm:p-10 shadow-ink-md space-y-6"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-border-subtle">
                <div className="space-y-1.5">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted block">
                    FORMALIZAÇÃO EM 1 CLIQUE
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-primary">
                    Aprovar Proposta e Iniciar Projeto
                  </h2>
                </div>
                {selectedPackage && (
                  <div className="px-4 py-2 rounded-[10px] bg-paper-subtle border border-border-subtle">
                    <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink-muted block">
                      PACOTE SELECIONADO
                    </span>
                    <span className="font-display text-base font-bold text-ink-primary">
                      {selectedPackage}
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label
                    htmlFor="proposal-client-name"
                    className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-primary"
                  >
                    SEU NOME COMPLETO *
                  </label>
                  <input
                    id="proposal-client-name"
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex: Dr. Marcelo Vasconcelos"
                    className="ui-input w-full px-4 py-2.5 text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="proposal-client-whatsapp"
                    className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-secondary"
                  >
                    WHATSAPP PARA CONTATO (OPCIONAL)
                  </label>
                  <input
                    id="proposal-client-whatsapp"
                    type="tel"
                    value={clientWhatsapp}
                    onChange={(e) => setClientWhatsapp(e.target.value)}
                    placeholder="Ex: (11) 99999-9999"
                    className="ui-input w-full px-4 py-2.5 text-sm"
                  />
                </div>
              </div>

              {acceptError && (
                <div className="flex items-start gap-2.5 px-4 py-3 rounded-[10px] bg-semantic-danger-bg border border-semantic-danger/30 text-semantic-danger text-xs font-medium">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{acceptError}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <p className="text-xs text-ink-muted leading-relaxed max-w-md">
                  Ao clicar em Aceitar Proposta, confirmamos sua intenção de iniciar o escopo selecionado e enviamos o link de onboarding imediatamente.
                </p>
                <button
                  type="submit"
                  disabled={accepting}
                  className="btn-runa-primary px-8 py-3.5 text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <CheckCircle2 size={15} />
                  <span>{accepting ? 'Registrando Aceite...' : 'Aceitar Proposta'}</span>
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Nota do Diretor Criativo */}
        {doc.observation && (
          <section className="p-6 sm:p-8 rounded-[16px] border-[1.5px] border-border-subtle bg-paper-elevated space-y-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted block">
              NOTA DO ESTRATEGISTA
            </span>
            <p className="font-display text-xl italic text-ink-primary leading-relaxed">
              "{doc.observation}"
            </p>
          </section>
        )}

        <footer className="text-center pt-6 border-t border-border-subtle space-y-1">
          {proposal.isWhiteLabel ? (
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
              Proposta Estratégica Confidencial · {brandLabel}
            </p>
          ) : (
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted inline-flex items-center gap-1.5">
              <Sparkles size={11} /> Proposta Interativa estruturada com Runa · useruna.com
            </p>
          )}
        </footer>
      </main>
    </div>
  );
};

export default PublicProposalPage;
