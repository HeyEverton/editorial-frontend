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

export interface ProposalPackage {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  recommended?: boolean;
}

export interface PublicProposalData {
  name: string;
  shortDescription?: string;
  clientName?: string | null;
  agencyName?: string | null;
  isWhiteLabel: boolean;
  doc: EditorialDocument;
  settings: LayoutSettings;
  packages: ProposalPackage[];
  proposalStatus?: string;
  proposalAcceptedAt?: string | null;
  proposalAcceptedPackage?: string | null;
  proposalAcceptedBy?: string | null;
  proposalViewsCount?: number;
  proposalTotalSeconds?: number;
  proposalLastViewedAt?: string | null;
  updatedAt?: string;
}

export interface ConfigureProposalResponse {
  id?: string;
  proposalToken: string;
  proposalEnabled: boolean;
  proposalStatus?: string;
  proposalPackages?: ProposalPackage[];
  proposalViewsCount?: number;
  proposalTotalSeconds?: number;
  proposalLastViewedAt?: string | null;
  proposalAcceptedAt?: string | null;
  proposalAcceptedPackage?: string | null;
  proposalAcceptedBy?: string | null;
  message?: string;
}

export async function configureProjectProposal(
  projectId: string,
  options: {
    enabled: boolean;
    packages?: ProposalPackage[];
    regenerate?: boolean;
  }
): Promise<ConfigureProposalResponse> {
  try {
    const response = await api.post<ConfigureProposalResponse>(
      `/projects/${encodeURIComponent(projectId)}/proposal`,
      options
    );
    return response.data;
  } catch (error: any) {
    throw error.response?.data || { message: 'Erro ao configurar link de proposta comercial.' };
  }
}

export async function convertProposalToClient(
  projectId: string
): Promise<{ message?: string; client: any; project?: any }> {
  try {
    const response = await api.post<{ message?: string; client: any; project?: any }>(
      `/projects/${encodeURIComponent(projectId)}/proposal/convert-client`
    );
    return response.data;
  } catch (error: any) {
    throw (
      error.response?.data || {
        message: 'Erro ao converter proposta aceita em cliente no Cofre.',
      }
    );
  }
}

export async function getPublicProposal(token: string): Promise<PublicProposalData> {
  try {
    const response = await publicApi.get<{
      proposal?: PublicProposalData;
      project?: PublicProposalData;
    } & Partial<PublicProposalData>>(`/public/proposal/${encodeURIComponent(token)}`);

    const raw = response.data.proposal || response.data.project || (response.data as any);
    return {
      ...raw,
      packages: Array.isArray(raw.packages)
        ? raw.packages
        : Array.isArray(raw.proposalPackages)
        ? raw.proposalPackages
        : [],
    } as PublicProposalData;
  } catch (error: any) {
    throw error.response?.data || { message: 'Esta proposta comercial está indisponível ou expirou.' };
  }
}

export async function pingPublicProposal(
  token: string,
  seconds: number
): Promise<{ ok?: boolean; proposalTotalSeconds?: number; proposalLastViewedAt?: string }> {
  try {
    const response = await publicApi.post<{
      ok?: boolean;
      proposalTotalSeconds?: number;
      proposalLastViewedAt?: string;
    }>(`/public/proposal/${encodeURIComponent(token)}/ping`, { seconds });
    return response.data;
  } catch {
    // Heartbeat silencioso — nunca interrompe a leitura do prospecto
    return {};
  }
}

export async function acceptPublicProposal(
  token: string,
  payload: {
    packageName: string;
    clientName: string;
    clientWhatsapp?: string;
  }
): Promise<{
  message?: string;
  proposalAcceptedAt?: string;
  proposalAcceptedPackage?: string;
  proposalAcceptedBy?: string;
}> {
  try {
    const response = await publicApi.post(
      `/public/proposal/${encodeURIComponent(token)}/accept`,
      payload
    );
    return response.data;
  } catch (error: any) {
    throw error.response?.data || { message: 'Não foi possível registrar o aceite da proposta.' };
  }
}
