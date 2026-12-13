import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Mic,
  Square,
  Send,
  CheckCircle2,
  Sparkles,
  FileText,
  Clock,
  AlertCircle,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  getPublicBriefing,
  submitPublicBriefing,
  transcribePublicBriefingAudio,
  PublicBriefingData,
} from './briefingService';
import RunaLogo from '../../shared/brand/RunaLogo';
import { IdeaSparkLoader } from '../projects/IdeaSparkLoader';

interface QuestionField {
  key: string;
  label: string;
  placeholder: string;
  helper?: string;
  multiline?: boolean;
  rows?: number;
  required?: boolean;
}

const ONBOARDING_QUESTIONS: QuestionField[] = [
  {
    key: 'companyName',
    label: 'Nome da Marca ou Empresa',
    placeholder: 'Ex: Clínica Aurum Dermatologia',
    required: true,
  },
  {
    key: 'niche',
    label: 'Nicho e Especialidade',
    placeholder: 'Ex: Dermatologia estética e longevidade cutânea de alto padrão',
    required: true,
  },
  {
    key: 'targetAudience',
    label: 'Público-Alvo Ideal',
    placeholder: 'Quem são os clientes que você mais deseja atrair? Faixa etária, momento de vida, perfil de consumo...',
    multiline: true,
    rows: 3,
    required: true,
  },
  {
    key: 'pains',
    label: 'Principais Dores e Objeções do Público',
    placeholder: 'Quais inseguranças, dúvidas recorrentes ou frustrações impedem o cliente de fechar hoje?',
    multiline: true,
    rows: 3,
  },
  {
    key: 'desires',
    label: 'Desejos e Transformações Buscadas',
    placeholder: 'O que o seu cliente realmente deseja sentir ou conquistar ao escolher a sua marca?',
    multiline: true,
    rows: 3,
  },
  {
    key: 'toneOfVoice',
    label: 'Tom de Voz e Personalidade',
    placeholder: 'Ex: Elegante, direto, acolhedor, técnico sem ser frio. Evitar gírias e promessas exageradas.',
    multiline: true,
    rows: 2,
  },
  {
    key: 'differential',
    label: 'Diferencial e Oferta Principal',
    placeholder: 'O que torna seu atendimento, método ou produto impossível de comparar apenas por preço?',
    multiline: true,
    rows: 3,
  },
  {
    key: 'references',
    label: 'Links, Perfis e Referências',
    placeholder: 'Cole seu @ do Instagram, site e 2 ou 3 referências estéticas/editoriais que você admira.',
    multiline: true,
    rows: 2,
  },
];

const CHECKIN_QUESTIONS: QuestionField[] = [
  {
    key: 'focusProduct',
    label: '1. Qual produto ou serviço quer impulsionar neste mês?',
    placeholder: 'Ex: Protocolo de bioestimulador de colágeno e consultas de avaliação para novos pacientes.',
    helper: 'Defina 1 ou 2 prioridades comerciais para direcionarmos a força da pauta.',
    multiline: true,
    rows: 3,
    required: true,
  },
  {
    key: 'eventsOrPromos',
    label: '2. Algum evento, data especial ou ação comercial?',
    placeholder: 'Ex: Lançamento de nova unidade dia 18, condição especial de Dia das Mães, palestra ou live...',
    multiline: true,
    rows: 3,
  },
  {
    key: 'newObjections',
    label: '3. Quais novas objeções ou dúvidas surgiram nos clientes recentemente?',
    placeholder: 'O que os clientes perguntaram no WhatsApp, no balcão ou nas reuniões nas últimas semanas?',
    multiline: true,
    rows: 3,
  },
  {
    key: 'extraNotes',
    label: '4. Observações extras para a equipe editorial',
    placeholder: 'Algum tema que deseja evitar, bastidor interessante para gravar ou recado importante?',
    multiline: true,
    rows: 3,
  },
];

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function pickSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo de áudio gravado.'));
    reader.readAsDataURL(blob);
  });
}

const PublicBriefingPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [briefing, setBriefing] = useState<PublicBriefingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [submittedByName, setSubmittedByName] = useState('');
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [audioTranscript, setAudioTranscript] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Estado do gravador de áudio no navegador
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioStatus, setAudioStatus] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const micSupported =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

  useEffect(() => {
    if (!token) {
      setError('Link de briefing inválido.');
      setLoading(false);
      return;
    }

    getPublicBriefing(token)
      .then((data) => {
        setBriefing(data);
        if (data.responses && typeof data.responses === 'object') {
          setResponses(data.responses);
        }
        if (data.audioTranscript) {
          setAudioTranscript(data.audioTranscript);
        }
        if (data.submittedByName) {
          setSubmittedByName(data.submittedByName);
        } else if (data.clientName) {
          setSubmittedByName(data.clientName);
        }
        if (data.status === 'SUBMITTED' || data.status === 'CONVERTED') {
          setSubmittedSuccess(true);
        }
      })
      .catch((err) => {
        setError(err?.message || 'Este link de briefing foi desativado ou não existe.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // noop
        }
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const stopTimerAndStream = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  };

  const handleStartRecording = async () => {
    if (!token) return;
    setAudioError(null);
    setAudioStatus(null);

    if (!micSupported) {
      setAudioError(
        'Seu navegador não suporta gravação de microfone. Você pode digitar diretamente nos campos abaixo.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      chunksRef.current = [];

      const mimeType = pickSupportedAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stopTimerAndStream();
        setIsRecording(false);

        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalMime });
        chunksRef.current = [];

        if (blob.size < 256) {
          setAudioError('Gravação muito curta. Tente gravar novamente falando próximo ao microfone.');
          return;
        }

        try {
          setIsTranscribing(true);
          setAudioStatus('Transcrevendo seu áudio automaticamente...');
          const audioBase64 = await blobToBase64(blob);
          const result = await transcribePublicBriefingAudio(token, audioBase64, finalMime);
          const cleanTranscript = (result.transcript || '').trim();

          if (cleanTranscript) {
            setAudioTranscript((prev) =>
              prev.trim() ? `${prev.trim()}\n\n${cleanTranscript}` : cleanTranscript
            );
            setAudioStatus('Áudio transcrito com sucesso. Revise o texto abaixo se desejar.');
          } else {
            setAudioStatus('Áudio processado, mas nenhuma fala clara foi detectada.');
          }
        } catch (err: any) {
          setAudioError(
            err?.message || 'Não foi possível transcrever o áudio. Você pode digitar no campo abaixo.'
          );
          setAudioStatus(null);
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.onerror = () => {
        stopTimerAndStream();
        setIsRecording(false);
        setAudioError('Ocorreu um erro durante a gravação do microfone.');
      };

      recorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);
      setAudioStatus('Gravando áudio... fale livremente sobre sua marca e objetivos.');

      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      stopTimerAndStream();
      setIsRecording(false);
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setAudioError(
          'Permissão do microfone negada. Libere o acesso ao microfone no navegador ou preencha por texto.'
        );
      } else if (err?.name === 'NotFoundError') {
        setAudioError('Nenhum microfone foi detectado neste dispositivo.');
      } else {
        setAudioError('Não foi possível iniciar a gravação de áudio neste navegador.');
      }
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      stopTimerAndStream();
      setIsRecording(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !briefing) return;

    setFormError(null);
    const hasAnyAnswer =
      Object.values(responses).some((val) => (val || '').trim().length > 0) ||
      audioTranscript.trim().length > 0;

    if (!hasAnyAnswer) {
      setFormError('Preencha ao menos uma resposta ou grave um áudio antes de enviar o briefing.');
      return;
    }

    try {
      setSubmitting(true);
      await submitPublicBriefing(token, {
        responses,
        audioTranscript: audioTranscript.trim() || undefined,
        submittedByName: submittedByName.trim() || undefined,
      });
      setSubmittedSuccess(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setFormError(err?.message || 'Erro ao enviar seu briefing. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-6">
        <IdeaSparkLoader messages={['PREPARANDO PORTAL DE BRIEFING...']} size={72} />
      </div>
    );
  }

  if (error || !briefing) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[16px] border-[1.5px] border-ink-primary bg-paper-elevated p-8 text-center space-y-4 shadow-ink-md">
          <div className="mx-auto w-12 h-12 rounded-[10px] border-[1.5px] border-border-subtle bg-paper flex items-center justify-center">
            <RunaLogo variant="icon" size={26} />
          </div>
          <h1 className="font-display text-2xl font-bold text-ink-primary">Link indisponível</h1>
          <p className="text-sm text-ink-secondary leading-relaxed">
            {error || 'Este portal de briefing não está disponível no momento.'}
          </p>
        </div>
      </div>
    );
  }

  const isCheckin = briefing.type === 'MONTHLY_CHECKIN';
  const questions = isCheckin ? CHECKIN_QUESTIONS : ONBOARDING_QUESTIONS;
  const brandLabel = briefing.isWhiteLabel && briefing.agencyName ? briefing.agencyName : 'RUNA';

  return (
    <div className="min-h-screen bg-paper text-ink-primary pb-24">
      {/* Top Sticky Bar */}
      <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur-md border-b-[1.5px] border-border-subtle">
        <div className="max-w-4xl mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {briefing.isWhiteLabel && briefing.agencyName ? (
              <span className="font-display text-lg font-bold tracking-tight text-ink-primary truncate">
                {briefing.agencyName}
              </span>
            ) : (
              <RunaLogo variant="horizontal" size={24} />
            )}
            <span className="hidden sm:inline text-border-input">|</span>
            <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              {isCheckin ? 'CHECK-IN MENSAL EDITORIAL' : 'PORTAL DE BRIEFING ESTRATÉGICO'}
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-border-subtle bg-paper-subtle font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-secondary">
            <Clock size={12} />
            {isCheckin ? '3 minutos' : 'Onboarding Guiado'}
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-8 pt-10 space-y-8">
        {submittedSuccess ? (
          <section className="rounded-[16px] border-[1.5px] border-ink-primary bg-paper-elevated p-8 sm:p-12 text-center space-y-6 shadow-ink-md page-unfold">
            <div className="mx-auto w-14 h-14 rounded-full bg-semantic-success-bg border border-semantic-success/40 flex items-center justify-center text-semantic-success">
              <CheckCircle2 size={28} />
            </div>
            <div className="space-y-2 max-w-xl mx-auto">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-semantic-success block">
                BRIEFING REGISTRADO COM SUCESSO
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink-primary leading-tight">
                Obrigado pelas suas respostas{submittedByName ? `, ${submittedByName}` : ''}.
              </h1>
              <p className="text-sm sm:text-base text-ink-secondary leading-relaxed pt-1">
                {isCheckin
                  ? 'Recebemos as prioridades do próximo ciclo. Sua equipe editorial já tem o direcionamento completo para estruturar a próxima pauta sem repetir temas anteriores.'
                  : 'Suas respostas e observações já foram enviadas para a equipe estratégica. A partir deste material, construiremos a arquitetura editorial e o posicionamento da marca.'}
              </p>
            </div>
            <div className="pt-4 border-t border-border-subtle max-w-md mx-auto">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
                Você já pode fechar esta página com segurança.
              </p>
            </div>
          </section>
        ) : (
          <>
            {/* Cabeçalho Editorial */}
            <section className="rounded-[16px] border-[1.5px] border-ink-primary bg-paper-elevated p-6 sm:p-10 shadow-ink-md space-y-4">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted block">
                {briefing.clientName
                  ? `CLIENTE · ${briefing.clientName}`
                  : isCheckin
                  ? 'CHECK-IN MÊS 2 · 3 MINUTOS'
                  : 'ONBOARDING ESTRATÉGICO'}
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink-primary leading-tight">
                {briefing.title ||
                  (isCheckin ? 'Check-in Mês 2 — 3 minutos' : 'Briefing Editorial de Posicionamento')}
              </h1>
              <p className="text-sm sm:text-base text-ink-secondary leading-relaxed max-w-2xl">
                {isCheckin
                  ? 'Responda às 4 perguntas rápidas abaixo (ou grave um áudio explicando com suas próprias palavras) para calibrarmos o foco comercial e criativo do próximo mês.'
                  : 'Preencha as perguntas essenciais sobre a marca ou utilize o gravador de áudio abaixo para falar naturalmente. Nossa equipe converte suas ideias em uma arquitetura editorial sob medida.'}
              </p>
            </section>

            {/* Gravador de Áudio com Transcrição Automática */}
            <section className="rounded-[16px] border-[1.5px] border-border-subtle bg-paper-elevated p-6 sm:p-8 shadow-runa-card space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-muted block">
                    PREFERE FALAR EM VEZ DE DIGITAR?
                  </span>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-ink-primary">
                    Gravar Áudio com Transcrição Automática
                  </h2>
                  <p className="text-xs sm:text-sm text-ink-secondary">
                    Grave um áudio explicando suas prioridades. O texto será transcrito automaticamente no campo abaixo.
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {!isRecording ? (
                    <button
                      type="button"
                      disabled={isTranscribing || !micSupported}
                      onClick={handleStartRecording}
                      className="btn-runa-primary px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2 disabled:opacity-40 cursor-pointer"
                    >
                      <Mic size={15} />
                      <span>Gravar Áudio</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStopRecording}
                      className="px-5 py-2.5 rounded-[10px] border-[1.5px] border-semantic-danger bg-semantic-danger text-white text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2 shadow-ink-sm cursor-pointer"
                    >
                      <Square size={13} fill="currentColor" />
                      <span>Parar ({formatTimer(recordingSeconds)})</span>
                    </button>
                  )}
                </div>
              </div>

              {isRecording && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-[10px] bg-semantic-danger-bg border border-semantic-danger/30 text-semantic-danger text-xs font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-semantic-danger animate-pulse shrink-0" />
                  <span className="font-mono font-semibold uppercase tracking-[0.12em]">
                    GRAVANDO · {formatTimer(recordingSeconds)}
                  </span>
                  <span className="text-ink-secondary">
                    Clique em "Parar" quando concluir sua explicação.
                  </span>
                </div>
              )}

              {isTranscribing && (
                <div className="flex items-center gap-2.5 px-4 py-3 rounded-[10px] bg-paper-subtle border border-border-subtle text-ink-primary text-xs font-medium">
                  <Loader2 size={15} className="animate-spin shrink-0" />
                  <span>Transcrevendo áudio e estruturando o texto...</span>
                </div>
              )}

              {audioStatus && !isRecording && !isTranscribing && (
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-semantic-success-bg border border-semantic-success/30 text-semantic-success text-xs font-medium">
                  <CheckCircle2 size={14} className="shrink-0" />
                  <span>{audioStatus}</span>
                </div>
              )}

              {audioError && (
                <div className="flex items-start gap-2.5 px-4 py-3 rounded-[10px] bg-semantic-warning-bg border border-semantic-warning/40 text-semantic-warning text-xs leading-relaxed">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{audioError}</span>
                </div>
              )}

              {!micSupported && !audioError && (
                <div className="px-4 py-3 rounded-[10px] bg-paper-subtle border border-border-subtle text-ink-secondary text-xs">
                  A gravação de áudio não está disponível neste navegador. Preencha os campos de texto normalmente ou cole sua anotação abaixo.
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="briefing-audio-transcript"
                    className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-secondary"
                  >
                    TRANSCRIÇÃO DE ÁUDIO / RELATO LIVRE (OPCIONAL)
                  </label>
                  {audioTranscript.trim() && (
                    <button
                      type="button"
                      onClick={() => setAudioTranscript('')}
                      className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted hover:text-semantic-danger cursor-pointer"
                    >
                      <Trash2 size={12} /> Limpar
                    </button>
                  )}
                </div>
                <textarea
                  id="briefing-audio-transcript"
                  rows={4}
                  value={audioTranscript}
                  onChange={(e) => setAudioTranscript(e.target.value)}
                  placeholder="O texto transcrito do seu áudio aparecerá aqui automaticamente. Você também pode editar ou digitar observações livres..."
                  className="ui-input w-full px-4 py-3 text-sm leading-relaxed"
                />
              </div>
            </section>

            {/* Formulário Estruturado */}
            <form onSubmit={handleSubmit} className="space-y-6">
              <section className="rounded-[16px] border-[1.5px] border-border-subtle bg-paper-elevated p-6 sm:p-8 shadow-runa-card space-y-6">
                <div className="flex items-center gap-2.5 pb-4 border-b border-border-subtle">
                  <FileText size={18} className="text-ink-primary" />
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-ink-primary">
                    {isCheckin ? 'Direcionamento do Próximo Mês' : 'Perguntas Guiadas'}
                  </h2>
                </div>

                {/* Identificação de quem está respondendo */}
                <div className="space-y-2">
                  <label
                    htmlFor="submitted-by-name"
                    className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-secondary"
                  >
                    SEU NOME
                  </label>
                  <input
                    id="submitted-by-name"
                    type="text"
                    value={submittedByName}
                    onChange={(e) => setSubmittedByName(e.target.value)}
                    placeholder="Ex: Dra. Camila Mendes"
                    className="ui-input w-full px-4 py-2.5 text-sm"
                  />
                </div>

                <div className="space-y-5">
                  {questions.map((field) => (
                    <div key={field.key} className="space-y-2">
                      <label
                        htmlFor={`field-${field.key}`}
                        className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-primary"
                      >
                        {field.label}
                      </label>
                      {field.helper && (
                        <p className="text-xs text-ink-muted">{field.helper}</p>
                      )}
                      {field.multiline ? (
                        <textarea
                          id={`field-${field.key}`}
                          rows={field.rows || 3}
                          value={responses[field.key] || ''}
                          onChange={(e) =>
                            setResponses((prev) => ({ ...prev, [field.key]: e.target.value }))
                          }
                          placeholder={field.placeholder}
                          className="ui-input w-full px-4 py-3 text-sm leading-relaxed"
                        />
                      ) : (
                        <input
                          id={`field-${field.key}`}
                          type="text"
                          value={responses[field.key] || ''}
                          onChange={(e) =>
                            setResponses((prev) => ({ ...prev, [field.key]: e.target.value }))
                          }
                          placeholder={field.placeholder}
                          className="ui-input w-full px-4 py-2.5 text-sm"
                        />
                      )}
                    </div>
                  ))}
                </div>

                {formError && (
                  <div className="flex items-start gap-2.5 px-4 py-3 rounded-[10px] bg-semantic-danger-bg border border-semantic-danger/30 text-semantic-danger text-xs font-medium">
                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="pt-4 border-t border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-xs text-ink-muted">
                    Suas informações são confidenciais e utilizadas exclusivamente no seu planejamento editorial.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting || isRecording || isTranscribing}
                    className="btn-runa-primary px-7 py-3 text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    <Send size={14} />
                    <span>{submitting ? 'Enviando...' : 'Enviar Briefing'}</span>
                  </button>
                </div>
              </section>
            </form>
          </>
        )}

        <footer className="text-center pt-6 border-t border-border-subtle space-y-1">
          {briefing.isWhiteLabel ? (
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
              Portal Exclusivo de Briefing · {brandLabel}
            </p>
          ) : (
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted inline-flex items-center gap-1.5">
              <Sparkles size={11} /> Briefing Inteligente via Runa · useruna.com
            </p>
          )}
        </footer>
      </main>
    </div>
  );
};

export default PublicBriefingPage;
