import api from './authService';

export interface ClientBrandKit {
  id: string;
  userId?: string;
  name: string;
  niche: string;
  targetAudience: string;
  pains: string;
  desires: string;
  toneOfVoice: string;
  differential: string;
  preset: string;
  colorBackground: string;
  colorTitle: string;
  colorText: string;
  colorCard: string;
  colorCardText: string;
  colorCardAccent: string;
  fontStyle: 'classic' | 'modern' | 'minimal';
  fontTitle: 'playfair' | 'inter' | 'syne' | 'montserrat' | 'caveat' | 'cormorant' | 'jetbrains';
  fontBody: 'playfair' | 'inter' | 'syne' | 'montserrat' | 'caveat' | 'cormorant' | 'jetbrains';
  backgroundPattern: string;
  watermarkImage?: string | null;
  watermarkOpacity?: number;
  watermarkGrayscale?: boolean;
  socialMediaSignature?: string | null;
  designerSignature?: string | null;
  agencySignature?: string | null;
  companyName?: string | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
  _count?: {
    projects: number;
  };
}

export interface ClientsListResponse {
  clients: ClientBrandKit[];
  limits: {
    maxClients: number;
    currentCount: number;
    planName: string;
  };
}

export async function getClients(): Promise<ClientsListResponse> {
  try {
    const response = await api.get<ClientsListResponse>('/clients');
    return response.data;
  } catch (error: any) {
    throw error.response?.data || { message: 'Erro ao carregar Cofre de Clientes' };
  }
}

export async function getClientById(id: string): Promise<ClientBrandKit> {
  try {
    const response = await api.get<{ client: ClientBrandKit }>(`/clients/${id}`);
    return response.data.client;
  } catch (error: any) {
    throw error.response?.data || { message: 'Erro ao buscar cliente no Cofre' };
  }
}

export async function createClient(payload: Partial<ClientBrandKit>): Promise<ClientBrandKit> {
  try {
    const response = await api.post<{ client: ClientBrandKit }>('/clients', payload);
    return response.data.client;
  } catch (error: any) {
    throw error.response?.data || { message: 'Erro ao salvar cliente no Cofre' };
  }
}

export async function updateClient(
  id: string,
  payload: Partial<ClientBrandKit>
): Promise<ClientBrandKit> {
  try {
    const response = await api.put<{ client: ClientBrandKit }>(`/clients/${id}`, payload);
    return response.data.client;
  } catch (error: any) {
    throw error.response?.data || { message: 'Erro ao atualizar cliente no Cofre' };
  }
}

export async function deleteClient(id: string): Promise<void> {
  try {
    await api.delete(`/clients/${id}`);
  } catch (error: any) {
    throw error.response?.data || { message: 'Erro ao excluir cliente do Cofre' };
  }
}
