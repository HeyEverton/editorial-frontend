import axios from 'axios';
import { EditorialDocument, LayoutSettings } from '../types';
import { ApprovalStatus, SessionFeedback, SessionFeedbackStatus } from './projectService';

const API_BASE =
  (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';

const publicApi = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

export interface PublicReviewProject {
  name: string;
  shortDescription?: string;
  clientName?: string | null;
  approvalStatus: ApprovalStatus;
  approvalUpdatedAt?: string | null;
  updatedAt: string;
  isWhiteLabel: boolean;
  doc: EditorialDocument;
  settings: LayoutSettings;
  sessionFeedbacks: SessionFeedback[];
}

export async function getPublicReview(shareToken: string): Promise<PublicReviewProject> {
  try {
    const response = await publicApi.get<{ project: PublicReviewProject }>(
      `/public/review/${encodeURIComponent(shareToken)}`
    );
    return response.data.project;
  } catch (error: any) {
    throw error.response?.data || { message: 'Link de aprovação indisponível ou expirado.' };
  }
}

export async function submitPublicFeedback(
  shareToken: string,
  payload: {
    sessionIndex: number;
    status: SessionFeedbackStatus;
    comment?: string;
    reviewerName?: string;
  }
): Promise<{
  approvalStatus: ApprovalStatus;
  sessionFeedbacks: SessionFeedback[];
  message?: string;
}> {
  try {
    const response = await publicApi.post(
      `/public/review/${encodeURIComponent(shareToken)}/feedback`,
      payload
    );
    return response.data;
  } catch (error: any) {
    throw error.response?.data || { message: 'Não foi possível enviar sua avaliação.' };
  }
}
