import axios from 'axios';
import api from '../auth/authService';
import { normalizeApiBaseUrl, isUnexpectedHtmlResponse } from '../../utils/apiUrl';

const API_BASE = normalizeApiBaseUrl((import.meta as any).env?.VITE_API_URL);

const publicApi = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

publicApi.interceptors.response.use(
  (response) => {
    if (isUnexpectedHtmlResponse(response.data)) {
      return Promise.reject({
        response: {
          data: {
            message: 'A URL da API está incorreta (retornou HTML). Verifique VITE_API_URL.',
          },
        },
      });
    }
    return response;
  },
  (error) => Promise.reject(error)
);

export type BriefingType = 'ONBOARDING' | 'MONTHLY_CHECKIN';
export type BriefingStatus = 'PENDING' | 'SUBMITTED' | 'CONVERTED';

export interface ClientBriefing {
  id: string;
  userId?: string;
  clientId?: string | null;
  client?: {
    id: string;
    name: string;
    niche?: string;
  } | null;
  token: string;
  type: BriefingType;
  status: BriefingStatus;
  title: string;
  responses?: Record<string, string> | null;
  audioTranscript?: string | null;
  submittedByName?: string | null;
  submittedAt?: string | null;
  convertedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicBriefingData {
  id?: string;
  token: string;
  type: BriefingType;
  status: BriefingStatus;
  title: string;
  clientName?: string | null;
  clientNiche?: string | null;
  agencyName?: string | null;
  agencyBrandLabel?: string | null;
  isWhiteLabel: boolean;
  responses?: Record<string, string> | null;
  audioTranscript?: string | null;
  submittedByName?: string | null;
  submittedAt?: string | null;
}

export interface ConvertBriefingResult {
  message?: string;
  briefing: ClientBriefing;
  syncedClient?: any;
  client?: any;
  strategicContext?: {
    brandName?: string;
    niche?: string;
    targetAudience?: string;
    pains?: string;
    desires?: string;
    toneOfVoice?: string;
    differential?: string;
    notes?: string;
    monthlyFocus?: string;
  };
}

export async function listBriefings(clientId?: string): Promise<ClientBriefing[]> {
  try {
    const response = await api.get<{ briefings?: ClientBriefing[] } | ClientBriefing[]>(
      '/briefings',
      {
        params: clientId ? { clientId } : undefined,
      }
    );
    const data = response.data;
    return Array.isArray(data) ? data : data.briefings || [];
  } catch (error: any) {
    throw error.response?.data || { message: 'Erro ao carregar lista de briefings.' };
  }
}

export async function createBriefingLink(payload: {
  clientId?: string | null;
  type: BriefingType;
  title?: string;
}): Promise<ClientBriefing> {
  try {
    const response = await api.post<{ briefing?: ClientBriefing } & Partial<ClientBriefing>>(
      '/briefings',
      {
        ...(payload.clientId ? { clientId: payload.clientId } : {}),
        type: payload.type,
        ...(payload.title ? { title: payload.title } : {}),
      }
    );
    return (response.data.briefing || response.data) as ClientBriefing;
  } catch (error: any) {
    throw error.response?.data || { message: 'Erro ao criar link de briefing.' };
  }
}

export async function convertBriefing(
  id: string,
  syncToClient: boolean = true
): Promise<ConvertBriefingResult> {
  try {
    const response = await api.post<ConvertBriefingResult>(
      `/briefings/${encodeURIComponent(id)}/convert`,
      { syncClient: syncToClient, syncToClient }
    );
    return response.data;
  } catch (error: any) {
    throw error.response?.data || { message: 'Erro ao converter briefing em contexto estratégico.' };
  }
}

export async function deleteBriefing(id: string): Promise<{ message?: string }> {
  try {
    const response = await api.delete<{ message?: string }>(
      `/briefings/${encodeURIComponent(id)}`
    );
    return response.data;
  } catch (error: any) {
    throw error.response?.data || { message: 'Erro ao excluir briefing.' };
  }
}

export async function getPublicBriefing(token: string): Promise<PublicBriefingData> {
  try {
    const response = await publicApi.get<{ briefing?: PublicBriefingData } & Partial<PublicBriefingData>>(
      `/public/briefing/${encodeURIComponent(token)}`
    );
    const raw = (response.data.briefing || response.data) as PublicBriefingData;
    return {
      ...raw,
      agencyName: raw.agencyName || raw.agencyBrandLabel || null,
    };
  } catch (error: any) {
    throw error.response?.data || { message: 'Link de briefing indisponível ou expirado.' };
  }
}

export async function transcribePublicBriefingAudio(
  token: string,
  audioBase64: string,
  mimeType: string
): Promise<{ transcript: string; message?: string }> {
  try {
    const response = await publicApi.post<{ transcript: string; message?: string }>(
      `/public/briefing/${encodeURIComponent(token)}/transcribe`,
      { audioBase64, mimeType }
    );
    return response.data;
  } catch (error: any) {
    throw (
      error.response?.data || {
        message: 'Não foi possível transcrever o áudio no momento. Você pode digitar diretamente.',
      }
    );
  }
}

export async function submitPublicBriefing(
  token: string,
  payload: {
    responses: Record<string, string>;
    audioTranscript?: string;
    submittedByName?: string;
  }
): Promise<{ message?: string; briefing?: PublicBriefingData }> {
  try {
    const response = await publicApi.post<{ message?: string; briefing?: PublicBriefingData }>(
      `/public/briefing/${encodeURIComponent(token)}/submit`,
      payload
    );
    return response.data;
  } catch (error: any) {
    throw error.response?.data || { message: 'Não foi possível enviar o briefing.' };
  }
}
