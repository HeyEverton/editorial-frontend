import api from '../auth/authService';
import { EditorialDocument, LayoutSettings } from '../../types';

export type ApprovalStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'CHANGES_REQUESTED';
export type SessionFeedbackStatus = 'PENDING' | 'APPROVED' | 'REVISION';

export interface SessionFeedback {
    id?: string;
    sessionIndex: number;
    status: SessionFeedbackStatus;
    comment?: string | null;
    reviewerName?: string | null;
    productionStatus?: 'TODO' | 'IN_PROGRESS' | 'READY';
    rawAssetUrl?: string | null;
    updatedAt?: string;
}

export interface Project {
    id: string;
    userId: string;
    clientId?: string | null;
    client?: {
        id: string;
        name: string;
        niche?: string;
        whatsapp?: string | null;
    } | null;
    name: string;
    shortDescription: string;
    content: {
        doc: EditorialDocument;
        settings: LayoutSettings;
    };
    shareToken?: string | null;
    shareEnabled?: boolean;
    approvalStatus?: ApprovalStatus;
    approvalUpdatedAt?: string | null;
    proposalToken?: string | null;
    proposalEnabled?: boolean;
    proposalStatus?: string;
    proposalPackages?: any[] | null;
    proposalAcceptedPackage?: string | null;
    proposalAcceptedBy?: string | null;
    proposalAcceptedAt?: string | null;
    proposalViewsCount?: number;
    proposalTotalSeconds?: number;
    proposalLastViewedAt?: string | null;
    productionToken?: string | null;
    productionEnabled?: boolean;
    isEdited?: boolean;
    editedAt?: string | null;
    sessionFeedbacks?: SessionFeedback[];
    createdAt: string;
    updatedAt: string;
}

export interface DashboardStats {
    totalProjects: number;
    lastUpdatedProject: Project | null;
}

export async function getProjects(): Promise<Project[]> {
    try {
        const response = await api.get<Project[]>('/projects');
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Erro ao buscar projetos' };
    }
}

export async function getProjectById(id: string): Promise<Project> {
    try {
        const response = await api.get<Project>(`/projects/${id}`);
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Erro ao buscar detalhes do projeto' };
    }
}

export async function createProject(
    name: string,
    doc: EditorialDocument,
    settings: LayoutSettings,
    clientId?: string | null,
    isEdited?: boolean
): Promise<Project> {
    try {
        const response = await api.post<Project>('/projects', {
            name,
            shortDescription: doc.subtitle || '',
            content: { doc, settings },
            clientId: clientId || undefined,
            ...(isEdited !== undefined ? { isEdited } : {}),
        });
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Erro ao criar projeto' };
    }
}

export async function updateProject(
    id: string,
    name: string,
    doc: EditorialDocument,
    settings: LayoutSettings,
    clientId?: string | null,
    isEdited?: boolean
): Promise<Project> {
    try {
        const response = await api.put<Project>(`/projects/${id}`, {
            name,
            shortDescription: doc.subtitle || '',
            content: { doc, settings },
            ...(clientId !== undefined ? { clientId } : {}),
            ...(isEdited !== undefined ? { isEdited } : {}),
        });
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Erro ao atualizar projeto' };
    }
}

export async function deleteProject(id: string): Promise<{ message: string }> {
    try {
        const response = await api.delete<{ message: string }>(`/projects/${id}`);
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Erro ao excluir projeto' };
    }
}

export async function toggleProjectShare(
    id: string,
    options: { enabled?: boolean; regenerate?: boolean } = {}
): Promise<{
    shareToken: string;
    shareEnabled: boolean;
    approvalStatus: ApprovalStatus;
    sessionFeedbacks: SessionFeedback[];
    message?: string;
}> {
    try {
        const response = await api.post(`/projects/${id}/share`, options);
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Erro ao configurar link de aprovação' };
    }
}

export async function getProjectApprovals(id: string): Promise<{
    id: string;
    shareToken?: string | null;
    shareEnabled: boolean;
    approvalStatus: ApprovalStatus;
    approvalUpdatedAt?: string | null;
    sessionFeedbacks: SessionFeedback[];
}> {
    try {
        const response = await api.get(`/projects/${id}/approvals`);
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Erro ao carregar aprovações do projeto' };
    }
}

export async function getDashboardStats(): Promise<DashboardStats> {
    try {
        const response = await api.get<DashboardStats>('/projects/dashboard');
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Erro ao buscar estatísticas' };
    }
}
