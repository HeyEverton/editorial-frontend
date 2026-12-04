/**
 * Utilitários de links e mensagens elegantes para WhatsApp (zero emojis, tom de agência editorial).
 */

export function normalizeBrPhone(phone?: string | null): string {
  if (!phone) return '';
  const digitsOnly = String(phone).replace(/\D/g, '').replace(/^0+/, '');
  if (!digitsOnly) return '';

  // Número brasileiro com DDD (10 ou 11 dígitos) sem DDI 55
  if (digitsOnly.length === 10 || digitsOnly.length === 11) {
    return `55${digitsOnly}`;
  }

  return digitsOnly;
}

export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string {
  const normalizedPhone = normalizeBrPhone(phone);
  const encodedText = encodeURIComponent(message.trim());

  if (normalizedPhone) {
    return `https://wa.me/${normalizedPhone}?text=${encodedText}`;
  }

  return `https://wa.me/?text=${encodedText}`;
}

function greetingFor(clientName?: string | null): string {
  const clean = (clientName || '').trim();
  return clean ? `Olá, ${clean}.` : 'Olá.';
}

export function buildApprovalWhatsAppMessage({
  clientName,
  projectName,
  url,
}: {
  clientName?: string | null;
  projectName: string;
  url: string;
}): string {
  return [
    greetingFor(clientName),
    '',
    `O planejamento editorial "${projectName}" está finalizado e pronto para a sua revisão.`,
    'Pelo link abaixo você consegue aprovar cada pauta em um toque ou registrar pedidos de ajuste diretamente no documento:',
    '',
    url,
    '',
    'Assim que concluir a aprovação, liberamos a produção imediatamente. Fico à disposição.',
  ].join('\n');
}

export function buildReminderWhatsAppMessage({
  clientName,
  projectName,
  url,
}: {
  clientName?: string | null;
  projectName: string;
  url: string;
}): string {
  return [
    greetingFor(clientName),
    '',
    `Passando com gentileza para retomar a aprovação do planejamento "${projectName}", para garantirmos o calendário de produção e publicação no prazo combinado.`,
    'Você pode revisar e aprovar tudo em poucos minutos pelo mesmo link:',
    '',
    url,
    '',
    'Caso prefira ajustar algum ponto antes de seguirmos, pode registrar direto na pauta ou me sinalizar por aqui.',
  ].join('\n');
}

export function buildRecordingDayWhatsAppMessage({
  clientName,
  projectName,
  reelsCount,
  url,
}: {
  clientName?: string | null;
  projectName: string;
  reelsCount?: number;
  url: string;
}): string {
  const countText =
    typeof reelsCount === 'number' && reelsCount > 0
      ? reelsCount === 1
        ? '1 roteiro de Reels preparado'
        : `${reelsCount} roteiros de Reels preparados`
      : 'os roteiros de vídeo preparados';

  return [
    greetingFor(clientName),
    '',
    `Lembrete do nosso dia de gravação para "${projectName}". Já deixamos ${countText} com gancho, cenas e direcionamento prontos para facilitar a captação:`,
    '',
    url,
    '',
    'Dica rápida: priorize boa iluminação natural e ambiente silencioso. Qualquer dúvida na gravação, estou por aqui.',
  ].join('\n');
}

export function buildBriefingWhatsAppMessage({
  clientName,
  type,
  url,
}: {
  clientName?: string | null;
  type?: 'ONBOARDING' | 'MONTHLY_CHECKIN' | string;
  url: string;
}): string {
  const isCheckin = type === 'MONTHLY_CHECKIN';

  if (isCheckin) {
    return [
      greetingFor(clientName),
      '',
      'Para prepararmos o próximo ciclo editorial com precisão, montamos um check-in rápido de 3 minutos.',
      'Você pode responder por texto ou gravar um áudio direto no link abaixo:',
      '',
      url,
      '',
      'Com essas definições, já estruturamos a pauta do próximo mês alinhada às suas prioridades comerciais.',
    ].join('\n');
  }

  return [
    greetingFor(clientName),
    '',
    'Seja bem-vindo ao nosso processo editorial. Para mapearmos com precisão o posicionamento, o tom de voz e os objetivos da marca, preparamos um portal exclusivo de briefing.',
    'Você pode preencher as perguntas ou gravar um áudio diretamente pelo link:',
    '',
    url,
    '',
    'Assim que recebermos suas respostas, iniciamos a arquitetura da estratégia.',
  ].join('\n');
}

export function buildProposalWhatsAppMessage({
  clientName,
  projectName,
  url,
}: {
  clientName?: string | null;
  projectName: string;
  url: string;
}): string {
  return [
    greetingFor(clientName),
    '',
    `Preparei o diagnóstico estratégico e a proposta comercial "${projectName}" com amostras exclusivas de direção editorial para a sua marca.`,
    'Você pode explorar o material completo e escolher o formato ideal de acompanhamento pelo link abaixo:',
    '',
    url,
    '',
    'Fico à disposição para alinharmos os próximos passos assim que você concluir a leitura.',
  ].join('\n');
}

export function buildProductionWhatsAppMessage({
  projectName,
  url,
}: {
  projectName: string;
  url: string;
}): string {
  return [
    'Olá, equipe.',
    '',
    `O Modo Produção de "${projectName}" está liberado com textos prontos para cópia em 1 clique, paleta de cores, tipografia, roteiros técnicos e checklist de status:`,
    '',
    url,
    '',
    'Por favor, atualizem o status de cada sessão conforme forem avançando (A fazer, Em edição e Pronto para agendar).',
  ].join('\n');
}
