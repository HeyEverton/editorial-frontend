import api, { getToken } from "../auth/authService";
import { EditorialDocument } from "../../types";
import { normalizeApiBaseUrl } from "../../utils/apiUrl";

export type AIWorkflowMode = 'generative' | 'structural' | 'diagnostic';

export type RefineFieldType =
  | 'hook'
  | 'caption'
  | 'theme'
  | 'creativeDirection'
  | 'strategicIntent'
  | 'sceneSpeech'
  | 'headline'
  | 'observation'
  | 'story';

export interface StructureContentOptions {
  clientId?: string | null;
  avoidThemes?: string[];
  seasonalDates?: string[];
}

export interface AIGenerationProgress {
  stage: string;
  message: string;
  percent: number;
  sessionCount?: number;
}

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);

function buildAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'text/event-stream',
  };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function consumeSsePost(
  path: string,
  body: Record<string, unknown>,
  onEvent: (event: string, data: any) => void
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: buildAuthHeaders(),
    body: JSON.stringify(body),
    credentials: 'include',
  });

  const contentType = response.headers.get('content-type') || '';

  if (!response.ok) {
    let message = `Erro HTTP ${response.status}`;
    if (contentType.includes('application/json')) {
      const errJson = await response.json().catch(() => null);
      message = errJson?.message || errJson?.error || message;
    }
    throw new Error(message);
  }

  if (!contentType.includes('text/event-stream') || !response.body) {
    throw new Error('SSE_UNAVAILABLE');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const flushFrame = (frame: string) => {
    const lines = frame.split(/\r?\n/);
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    const rawData = dataLines.join('\n');
    try {
      onEvent(eventName, JSON.parse(rawData));
    } catch {
      onEvent(eventName, rawData);
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sepIndex = buffer.indexOf('\n\n');
    while (sepIndex !== -1) {
      const frame = buffer.slice(0, sepIndex).trim();
      buffer = buffer.slice(sepIndex + 2);
      if (frame) flushFrame(frame);
      sepIndex = buffer.indexOf('\n\n');
    }
  }

  if (buffer.trim()) {
    flushFrame(buffer.trim());
  }
}

export const structureContent = async (
  rawText: string,
  referenceContext?: string,
  workflow: AIWorkflowMode = 'generative',
  options?: StructureContentOptions
): Promise<EditorialDocument> => {
  try {
    const response = await api.post<EditorialDocument>('/ai/generate', {
      rawText,
      referenceContext,
      workflow,
      ...(options?.clientId ? { clientId: options.clientId } : {}),
      ...(options?.avoidThemes && options.avoidThemes.length > 0
        ? { avoidThemes: options.avoidThemes }
        : {}),
      ...(options?.seasonalDates && options.seasonalDates.length > 0
        ? { seasonalDates: options.seasonalDates }
        : {}),
    });

    if (!response.data) {
      throw new Error("A API do backend retornou uma resposta vazia.");
    }

    return response.data;
  } catch (error: any) {
    console.error("Erro ao solicitar geração de conteúdo ao backend:", error);
    const message = error.response?.data?.message || error.response?.data?.error || error.message;
    throw new Error(message || "Falha ao gerar o planejamento editorial.");
  }
};

/**
 * Gera o documento editorial usando SSE para exibir progresso real no loader.
 * Faz fallback transparente para `structureContent` se SSE não estiver disponível.
 */
export const structureContentStream = async (
  rawText: string,
  referenceContext?: string,
  workflow: AIWorkflowMode = 'generative',
  options?: StructureContentOptions,
  onProgress?: (progress: AIGenerationProgress) => void
): Promise<EditorialDocument> => {
  const payload: Record<string, unknown> = {
    rawText,
    referenceContext,
    workflow,
    ...(options?.clientId ? { clientId: options.clientId } : {}),
    ...(options?.avoidThemes && options.avoidThemes.length > 0
      ? { avoidThemes: options.avoidThemes }
      : {}),
    ...(options?.seasonalDates && options.seasonalDates.length > 0
      ? { seasonalDates: options.seasonalDates }
      : {}),
  };

  let finalDoc: EditorialDocument | null = null;
  let streamError: string | null = null;

  try {
    await consumeSsePost('/ai/generate/stream', payload, (event, data) => {
      if (event === 'progress' && data && typeof data === 'object') {
        onProgress?.({
          stage: String(data.stage || 'working'),
          message: String(data.message || 'GERANDO CONTEÚDO...'),
          percent: Number(data.percent || 10),
          sessionCount: typeof data.sessionCount === 'number' ? data.sessionCount : undefined,
        });
      } else if (event === 'done' && data?.document) {
        finalDoc = data.document as EditorialDocument;
      } else if (event === 'error') {
        streamError = data?.message || 'Erro durante geração em tempo real.';
      }
    });

    if (streamError) {
      throw new Error(streamError);
    }
    if (!finalDoc) {
      throw new Error('SSE_INCOMPLETE');
    }
    return finalDoc;
  } catch (err: any) {
    if (err?.message === 'SSE_UNAVAILABLE' || err?.message === 'SSE_INCOMPLETE') {
      return structureContent(rawText, referenceContext, workflow, options);
    }
    throw err;
  }
};

export const refineEditorialBlock = async (params: {
  fieldType: RefineFieldType;
  currentText: string;
  instruction: string;
  clientId?: string | null;
  context?: {
    projectTitle?: string;
    format?: string;
    theme?: string;
    toneOfVoice?: string;
  };
}): Promise<string> => {
  try {
    const response = await api.post<{ refinedText: string }>('/ai/refine-block', params);
    if (!response.data?.refinedText) {
      throw new Error("A IA não retornou um texto refinado.");
    }
    return response.data.refinedText;
  } catch (error: any) {
    console.error("Erro ao refinar bloco com IA:", error);
    const message = error.response?.data?.message || error.response?.data?.error || error.message;
    throw new Error(message || "Falha ao refinar o bloco com IA.");
  }
};

/**
 * Refina um bloco com streaming SSE em tempo real (com fallback automático para POST JSON).
 */
export const refineEditorialBlockStream = async (
  params: {
    fieldType: RefineFieldType;
    currentText: string;
    instruction: string;
    clientId?: string | null;
    context?: {
      projectTitle?: string;
      format?: string;
      theme?: string;
      toneOfVoice?: string;
    };
  },
  onDelta?: (partialText: string) => void
): Promise<string> => {
  let accumulated = '';
  let finalText = '';
  let streamError = '';

  try {
    await consumeSsePost('/ai/refine-block/stream', params as Record<string, unknown>, (event, data) => {
      if (event === 'delta' && typeof data?.delta === 'string') {
        accumulated += data.delta;
        onDelta?.(accumulated);
      } else if (event === 'done' && typeof data?.refinedText === 'string') {
        finalText = data.refinedText;
      } else if (event === 'error') {
        streamError = data?.message || 'Erro ao refinar bloco com IA.';
      }
    });

    if (streamError) {
      throw new Error(streamError);
    }
    if (finalText.trim()) {
      return finalText.trim();
    }
    if (accumulated.trim()) {
      return accumulated.trim();
    }
    throw new Error('SSE_INCOMPLETE');
  } catch (err: any) {
    if (err?.message === 'SSE_UNAVAILABLE' || err?.message === 'SSE_INCOMPLETE') {
      return refineEditorialBlock(params);
    }
    throw err;
  }
};
