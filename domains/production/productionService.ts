import axios from 'axios';
import api from '../auth/authService';
import { EditorialDocument, LayoutSettings } from '../../types';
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

export type ProductionStatus = 'TODO' | 'IN_PROGRESS' | 'READY';

export interface ProductionSessionState {
  sessionIndex: number;
  productionStatus: ProductionStatus;
  rawAssetUrl?: string | null;
  updatedAt?: string;
}

export interface PublicProductionData {
  name: string;
  shortDescription?: string;
  clientName?: string | null;
  clientNiche?: string | null;
  agencyName?: string | null;
  isWhiteLabel: boolean;
  doc: EditorialDocument;
  settings: LayoutSettings;
  sessionStates: ProductionSessionState[];
  updatedAt?: string;
}

export interface ConfigureProductionResponse {
  productionToken: string;
  productionEnabled: boolean;
  message?: string;
}

export async function configureProjectProduction(
  projectId: string,
  options: {
    enabled: boolean;
    regenerate?: boolean;
  }
): Promise<ConfigureProductionResponse> {
  try {
    const response = await api.post<ConfigureProductionResponse>(
      `/projects/${encodeURIComponent(projectId)}/production`,
      options
    );
    return response.data;
  } catch (error: any) {
    throw error.response?.data || { message: 'Erro ao configurar link do Modo Produção.' };
  }
}

export async function getPublicProduction(token: string): Promise<PublicProductionData> {
  try {
    const response = await publicApi.get<{
      project?: any;
      production?: any;
    }>(`/public/production/${encodeURIComponent(token)}`);

    const raw = response.data.production || response.data.project || (response.data as any);
    const rawItems: any[] = Array.isArray(raw.sessionStates)
      ? raw.sessionStates
      : Array.isArray(raw.productionStates)
      ? raw.productionStates
      : Array.isArray(raw.sessionFeedbacks)
      ? raw.sessionFeedbacks
      : [];

    const sessionStates: ProductionSessionState[] = rawItems.map((item) => ({
      sessionIndex: Number(item.sessionIndex),
      productionStatus:
        item.productionStatus === 'IN_PROGRESS' || item.productionStatus === 'READY'
          ? item.productionStatus
          : 'TODO',
      rawAssetUrl: item.rawAssetUrl ?? null,
      updatedAt: item.updatedAt,
    }));

    const normalizedDoc: EditorialDocument = raw.doc
      ? raw.doc
      : {
          title: raw.name || 'Modo Produção',
          subtitle: raw.clientNiche || '',
          positionPhrase: '',
          architecture: { feeling: '', pain: '', authority: '' },
          sessions: Array.isArray(raw.sessions) ? raw.sessions : [],
          observation: '',
        };

    const normalizedSettings: LayoutSettings = {
      ...(raw.palette || {}),
      ...(raw.settings || {}),
    } as LayoutSettings;

    return {
      name: raw.name || normalizedDoc.title || 'Modo Produção',
      shortDescription: raw.shortDescription,
      clientName: raw.clientName ?? null,
      clientNiche: raw.clientNiche ?? null,
      agencyName: raw.agencyName ?? null,
      isWhiteLabel: Boolean(raw.isWhiteLabel),
      doc: normalizedDoc,
      settings: normalizedSettings,
      sessionStates,
      updatedAt: raw.updatedAt,
    };
  } catch (error: any) {
    throw error.response?.data || { message: 'Link de produção indisponível ou desativado.' };
  }
}

export async function updatePublicProductionStatus(
  token: string,
  payload: {
    sessionIndex: number;
    productionStatus: ProductionStatus;
    rawAssetUrl?: string;
  }
): Promise<{
  message?: string;
  sessionStates?: ProductionSessionState[];
  item?: ProductionSessionState;
}> {
  try {
    const response = await publicApi.post(
      `/public/production/${encodeURIComponent(token)}/session-status`,
      payload
    );
    const data = response.data || {};
    const list: any[] | undefined = Array.isArray(data.sessionStates)
      ? data.sessionStates
      : Array.isArray(data.productionStates)
      ? data.productionStates
      : Array.isArray(data.sessionFeedbacks)
      ? data.sessionFeedbacks
      : undefined;

    return {
      message: data.message,
      item: data.feedback || data.item,
      sessionStates: list?.map((item) => ({
        sessionIndex: Number(item.sessionIndex),
        productionStatus:
          item.productionStatus === 'IN_PROGRESS' || item.productionStatus === 'READY'
            ? item.productionStatus
            : 'TODO',
        rawAssetUrl: item.rawAssetUrl ?? null,
        updatedAt: item.updatedAt,
      })),
    };
  } catch (error: any) {
    throw error.response?.data || { message: 'Erro ao atualizar status de produção.' };
  }
}
